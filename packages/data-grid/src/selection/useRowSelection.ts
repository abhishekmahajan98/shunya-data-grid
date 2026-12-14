import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react'
import type { Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { toRowNode } from '../core/rowNode'
import type { RowSelectionOptions, SelectionMap, SelectionSource, ShunyaGridApi } from '../core/api'
import { changedSelectionIds, sameSelection, selectionFromRowClick, selectionMap } from './rowSelection'
import { groupLeaves, rowDataOf } from '../grid/gridHelpers'
import type { SelectionHandlers } from './SelectionColumn'
import type { ShunyaDataGridProps } from '../grid/ShunyaDataGrid'

type Ref<T> = { current: T }

/** Row clicks and checkboxes select rows; each change fires `onRowSelected` and `onSelectionChanged`. */
export function useRowSelection<TData extends RowData>({
  dataGrid,
  tableRef,
  api,
  rowSelection,
  rowSelectionRef,
  selectedRowIds,
  sourceRef,
  selectionHandlers,
  onRowSelected,
  onSelectionChanged,
}: Pick<ShunyaDataGridProps<TData>, 'rowSelection' | 'selectedRowIds' | 'onRowSelected' | 'onSelectionChanged'> & {
  dataGrid: ShunyaTable<TData>
  tableRef: Ref<ShunyaTable<TData>>
  api: ShunyaGridApi<TData>
  rowSelectionRef: Ref<RowSelectionOptions<TData> | undefined>
  /** What caused the next selection change. */
  sourceRef: Ref<SelectionSource>
  /** What the checkbox column calls. */
  selectionHandlers: Ref<SelectionHandlers<TData>>
}) {
  const anchorRef = useRef<string | null>(null)
  const prevSelection = useRef<SelectionMap>(selectedRowIds != null ? selectionMap(selectedRowIds) : {})
  const selectionOn = rowSelection != null
  useLayoutEffect(() => {
    if (selectedRowIds == null || !selectionOn) return
    const next = selectionMap(selectedRowIds)
    const current = tableRef.current
    if (sameSelection(current.state.rowSelection, next)) return
    sourceRef.current = 'api'
    current.setRowSelection(next)
  }, [selectedRowIds, selectionOn])
  selectionHandlers.current = {
    header: () => {
      const options = rowSelectionRef.current
      if (options?.mode !== 'multi' || options.headerCheckbox === false) return null
      const rows = tableRef.current
        .getCoreRowModel()
        .flatRows.filter((row) => !row.getIsGrouped() && row.getCanSelect())
      const on = rows.filter((row) => row.getIsSelected()).length
      const checked = rows.length > 0 && on === rows.length
      return {
        checked,
        mixed: on > 0 && !checked,
        toggle: () => {
          if (checked) api.deselectAll()
          else api.selectAll()
          sourceRef.current = 'checkboxSelected'
        },
      }
    },
    toggle: (row, shiftKey) => {
      const options = rowSelectionRef.current
      if (!options || !row.getCanSelect()) return
      const current = tableRef.current
      if (options.mode !== 'multi') {
        sourceRef.current = 'checkboxSelected'
        anchorRef.current = row.id
        current.setRowSelection(row.getIsSelected() ? {} : { [row.id]: true })
        return
      }
      const ordered = current.getRowsInDisplayOrder()
      const result = selectionFromRowClick({
        mode: 'multi',
        toggle: true,
        current: current.state.rowSelection,
        rowId: row.id,
        orderedIds: ordered.map((item) => item.id),
        selectableIds: new Set(ordered.filter((item) => item.getCanSelect()).map((item) => item.id)),
        anchorId: anchorRef.current,
        ctrlKey: false,
        metaKey: false,
        shiftKey,
      })
      if (!result) return
      sourceRef.current = 'checkboxSelected'
      anchorRef.current = result.anchorId
      current.setRowSelection(result.next)
    },
    group: (row) => {
      const options = rowSelectionRef.current
      const mode = options?.groupSelects
      if (options?.mode !== 'multi' || !mode || mode === 'self') return null
      const leaves = groupLeaves(tableRef.current, row, mode).filter((item) => item.getCanSelect())
      const on = leaves.filter((item) => item.getIsSelected()).length
      const checked = leaves.length > 0 && on === leaves.length
      return {
        checked,
        mixed: on > 0 && !checked,
        toggle: () => {
          sourceRef.current = 'checkboxSelected'
          tableRef.current.setRowSelection((old) => {
            const next: SelectionMap = { ...old }
            for (const item of leaves) {
              if (checked) delete next[item.id]
              else next[item.id] = true
            }
            return next
          })
        },
      }
    },
  }

  const selection = dataGrid.state.rowSelection
  useEffect(() => {
    const ids = changedSelectionIds(prevSelection.current, selection)
    const source = sourceRef.current
    sourceRef.current = 'api'
    if (ids.length === 0) return
    prevSelection.current = selection
    const current = tableRef.current
    for (const id of ids) {
      const row = current.getCoreRowModel().rowsById[id]
      if (!row || !onRowSelected) continue
      onRowSelected({
        type: 'rowSelected',
        data: rowDataOf(row),
        rowIndex: row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index,
        node: toRowNode(row, () => {
          sourceRef.current = 'api'
        }),
        source,
        api,
      })
    }
    onSelectionChanged?.({ type: 'selectionChanged', source, api })
  }, [selection, onRowSelected, onSelectionChanged, api])

  function selectFromClick(event: MouseEvent<HTMLTableRowElement>, row: Row<ShunyaFeatures, TData>) {
    if (!rowSelection || !row.getCanSelect()) return
    const ordered = dataGrid.getRowsInDisplayOrder()
    const result = selectionFromRowClick({
      mode: rowSelection.mode,
      current: dataGrid.state.rowSelection,
      rowId: row.id,
      orderedIds: ordered.map((item) => item.id),
      selectableIds: new Set(
        ordered.filter((item) => item.getCanSelect()).map((item) => item.id),
      ),
      anchorId: anchorRef.current,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
    })
    if (!result) return
    sourceRef.current = 'rowClicked'
    anchorRef.current = result.anchorId
    dataGrid.setRowSelection(result.next)
  }

  return { selectFromClick }
}
