import type { Dispatch, SetStateAction } from 'react'
import type { Row, RowData } from '@tanstack/react-table'
import type { ColDef, PreparedColumns } from '../core/columnDefs'
import { toFilterModel, type FilterType } from '../core/dataTypes'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { toRowNode } from '../core/rowNode'
import type {
  FilterModel,
  RowNode,
  RowSelectionOptions,
  SelectAllMode,
  SelectionMap,
  SelectionSource,
  ShunyaGridApi,
} from '../core/api'
import { AUTO_GROUP_COLUMN_ID } from '../grouping/AutoGroupColumn'
import {
  allExpanded,
  findRow,
  isInternalColumn,
  leafColumns,
  pinningWith,
  placeAll,
  rowDataOf,
  rowsForMode,
  type CellChange,
  type EditSession,
  type GridActions,
} from './gridHelpers'
import { SELECTION_COLUMN_ID } from '../selection/SelectionColumn'

type Ref<T> = { current: T }

/** What the api reads and writes. All refs, so the api object is built once. */
export type GridApiContext<TData extends RowData> = {
  tableRef: Ref<ShunyaTable<TData>>
  preparedRef: Ref<PreparedColumns<TData>>
  rowSelectionRef: Ref<RowSelectionOptions<TData> | undefined>
  sourceRef: Ref<SelectionSource>
  openGroupsRef: Ref<Record<string, boolean>>
  groupSource: Ref<'api' | null>
  setOpenGroups: Dispatch<SetStateAction<Record<string, boolean>>>
  markColumnsFromApi: () => void
  flexOff: Ref<Set<string>>
  flexSet: Ref<Record<string, number>>
  userHidden: Ref<Set<string>>
  setAggSet: Dispatch<SetStateAction<Record<string, ColDef<TData>['aggFunc'] | null>>>
  actions: Ref<GridActions<TData>>
  editingRef: Ref<EditSession | null>
  undoStack: Ref<CellChange[][]>
  redoStack: Ref<CellChange[][]>
  refresh: ShunyaGridApi<TData>['refreshCells']
  flashCells: ShunyaGridApi<TData>['flashCells']
}

export function createGridApi<TData extends RowData>({
  tableRef,
  preparedRef,
  rowSelectionRef,
  sourceRef,
  openGroupsRef,
  groupSource,
  setOpenGroups,
  markColumnsFromApi,
  flexOff,
  flexSet,
  userHidden,
  setAggSet,
  actions,
  editingRef,
  undoStack,
  redoStack,
  refresh,
  flashCells,
}: GridApiContext<TData>): ShunyaGridApi<TData> {
  const toNode = (row: Row<ShunyaFeatures, TData>): RowNode<TData> =>
    toRowNode(row, () => {
      sourceRef.current = 'api'
    })

  const selectedRowList = () => tableRef.current.getSelectedRowModel().flatRows
  // Marked only when a group changes, so the effect that clears it always runs.
  const openFromApi = (next: Record<string, boolean>) => {
    const now = openGroupsRef.current
    if (Object.keys(next).every((id) => now[id] === next[id])) return
    groupSource.current = 'api'
    setOpenGroups((old) => ({ ...old, ...next }))
  }

  return {
    getSelectedRows: () =>
      selectedRowList().flatMap((row) => {
        const data = rowDataOf(row)
        return data === undefined ? [] : [data]
      }),
    getSelectedNodes: () => selectedRowList().map(toNode),
    setNodesSelected: ({ nodes, newValue }) => {
      sourceRef.current = 'api'
      const current = tableRef.current
      const multi = rowSelectionRef.current?.mode === 'multiRow'
      current.setRowSelection((old) => {
        const next: SelectionMap = { ...old }
        const targets = nodes.filter((node) => {
          if (!newValue) return true
          const row = current.getCoreRowModel().rowsById[node.id]
          return row ? row.getCanSelect() : false
        })
        if (!multi && newValue) {
          for (const key of Object.keys(next)) delete next[key]
          const last = targets[targets.length - 1]
          if (last) next[last.id] = true
          return next
        }
        for (const node of targets) {
          if (newValue) next[node.id] = true
          else delete next[node.id]
        }
        return next
      })
    },
    selectAll: (mode: SelectAllMode = 'all') => {
      sourceRef.current = 'api'
      const current = tableRef.current
      const rows = rowsForMode(current, mode).filter((row) => row.getCanSelect())
      if (rowSelectionRef.current?.mode !== 'multiRow') {
        const first = rows[0]
        current.setRowSelection(first ? { [first.id]: true } : {})
        return
      }
      if (mode === 'currentPage') {
        current.toggleAllPageRowsSelected(true)
        return
      }
      if (mode === 'filtered') {
        current.toggleAllRowsSelected(true)
        return
      }
      current.setRowSelection((old) => {
        const next: SelectionMap = { ...old }
        for (const row of rows) next[row.id] = true
        return next
      })
    },
    deselectAll: (mode: SelectAllMode = 'all') => {
      sourceRef.current = 'api'
      const current = tableRef.current
      if (mode === 'all') {
        current.setRowSelection({})
        return
      }
      const drop = new Set(
        rowsForMode(current, mode)
          .filter((row) => row.getCanSelect())
          .map((row) => row.id),
      )
      current.setRowSelection((old) => {
        const next: SelectionMap = { ...old }
        for (const id of drop) delete next[id]
        return next
      })
    },
    getColumnState: () => {
      const current = tableRef.current
      const { sorting, grouping } = current.state
      return leafColumns(current)
        .filter((column) => !isInternalColumn(column.id))
        .map((column) => {
          const pin = column.getIsPinned()
          const sortAt = sorting.findIndex((item) => item.id === column.id)
          const groupAt = grouping.indexOf(column.id)
          const own = preparedRef.current.aggFuncOf[column.id]
          const sums =
            column.columnDef.aggregationFn === 'auto' &&
            (column.columnDef as { cellDataType?: string }).cellDataType === 'number'
          return {
            colId: column.id,
            width: column.getSize(),
            flex: flexOff.current.has(column.id)
              ? null
              : (flexSet.current[column.id] ?? preparedRef.current.flex[column.id] ?? null),
            hide: !column.getIsVisible(),
            pinned: pin === 'start' ? 'left' : pin === 'end' ? 'right' : null,
            sort: sortAt < 0 ? null : sorting[sortAt]!.desc ? 'desc' : 'asc',
            sortIndex: sortAt < 0 ? null : sortAt,
            rowGroup: groupAt >= 0,
            rowGroupIndex: groupAt < 0 ? null : groupAt,
            aggFunc: own === 'none' ? null : (own ?? (sums ? 'sum' : null)),
          }
        })
    },
    applyColumnState: ({ state = [], defaultState, applyOrder = false }) => {
      const current = tableRef.current
      const all = leafColumns(current).map((column) => column.id)
      const ids = all.filter((id) => !isInternalColumn(id))
      const given = new Map(state.map((item) => [item.colId, item]))
      const items = ids.flatMap((id) => {
        const item = given.get(id) ?? (defaultState ? { ...defaultState, colId: id } : undefined)
        return item ? [{ ...item, colId: id }] : []
      })

      markColumnsFromApi()
      const visibility = { ...current.state.columnVisibility }
      const sizing: Record<string, number> = {}
      const aggs: Record<string, ColDef<TData>['aggFunc'] | null> = {}
      let pinning = current.state.columnPinning
      for (const item of items) {
        const id = item.colId
        if (item.aggFunc !== undefined) aggs[id] = item.aggFunc as ColDef<TData>['aggFunc'] | null
        if (item.hide !== undefined) visibility[id] = item.hide !== true
        if (item.pinned !== undefined) {
          const start = pinning.start.filter((other) => other !== id)
          const end = pinning.end.filter((other) => other !== id)
          if (item.pinned === 'left') start.push(id)
          if (item.pinned === 'right') end.push(id)
          pinning = { start, end }
        }
        if (typeof item.flex === 'number' && item.flex > 0) {
          flexSet.current[id] = item.flex
          flexOff.current.delete(id)
        } else {
          if (item.flex === null || (item.flex !== undefined && item.flex <= 0)) {
            delete flexSet.current[id]
            flexOff.current.add(id)
          }
          if (item.width != null) {
            sizing[id] = item.width
            flexOff.current.add(id)
          }
        }
      }

      const sortNow = current.state.sorting
      const desc = new Map(sortNow.map((item) => [item.id, item.desc]))
      for (const item of items) if (item.sort) desc.set(item.colId, item.sort === 'desc')
      const sorted = placeAll(
        sortNow.map((item) => item.id),
        items.map((item) => ({
          id: item.colId,
          on: item.sort === undefined ? undefined : item.sort !== null,
          index: item.sortIndex,
        })),
      )
      const grouped = placeAll(
        current.state.grouping,
        items.map((item) => ({ id: item.colId, on: item.rowGroup, index: item.rowGroupIndex })),
      )

      current.setColumnVisibility(visibility)
      current.setColumnPinning(pinningWith(pinning, all.includes(SELECTION_COLUMN_ID)))
      current.setColumnSizing((old) => ({ ...old, ...sizing }))
      current.setSorting(sorted.map((id) => ({ id, desc: desc.get(id) === true })))
      current.setGrouping(grouped)
      if (Object.keys(aggs).length > 0) setAggSet((old) => ({ ...old, ...aggs }))
      if (applyOrder) {
        const front = state.map((item) => item.colId).filter((id) => ids.includes(id))
        current.setColumnOrder([
          ...all.filter(isInternalColumn),
          ...front,
          ...ids.filter((id) => !front.includes(id)),
        ])
      }
      return state.every((item) => ids.includes(item.colId))
    },
    resetColumnState: () => {
      const current = tableRef.current
      const defs = preparedRef.current
      markColumnsFromApi()
      setAggSet({})
      flexOff.current = new Set()
      flexSet.current = {}
      userHidden.current = new Set(Object.keys(defs.hiddenByDef))
      current.setColumnOrder([])
      current.setColumnSizing({})
      current.setSorting(defs.sorting)
      current.setGrouping(defs.grouping)
      current.setColumnPinning(
        pinningWith(defs.columnPinning, current.getAllLeafColumns().some((column) => column.id === SELECTION_COLUMN_ID)),
      )
      current.setColumnVisibility({
        ...defs.columnVisibility,
        ...(defs.grouping.length === 0 ? { [AUTO_GROUP_COLUMN_ID]: false } : {}),
      })
      openFromApi(defs.groupOpen)
    },
    getColumnGroupState: () =>
      Object.entries(openGroupsRef.current).map(([groupId, open]) => ({ groupId, open })),
    setColumnGroupState: (state) => {
      const known = preparedRef.current.groupOpen
      openFromApi(
        Object.fromEntries(state.filter((item) => item.groupId in known).map((item) => [item.groupId, item.open])),
      )
    },
    setColumnGroupOpened: (groupId, open) => {
      if (groupId in preparedRef.current.groupOpen) openFromApi({ [groupId]: open })
    },
    getSortModel: () =>
      tableRef.current.state.sorting.map(({ id, desc }) => ({ colId: id, sort: desc ? 'desc' : 'asc' })),
    setSortModel: (model) => {
      markColumnsFromApi()
      const ids = new Set(tableRef.current.getAllLeafColumns().map((column) => column.id))
      tableRef.current.setSorting(
        model.filter((item) => ids.has(item.colId)).map(({ colId, sort }) => ({ id: colId, desc: sort === 'desc' })),
      )
    },
    getFilterModel: () =>
      Object.fromEntries(tableRef.current.state.columnFilters.map(({ id, value }) => [id, value])) as FilterModel,
    setFilterModel: (model) => {
      const current = tableRef.current
      const ids = new Set(current.getAllLeafColumns().map((column) => column.id))
      current.setColumnFilters(
        Object.entries(model ?? {}).flatMap(([id, raw]) => {
          if (!ids.has(id)) return []
          const type = (current.getColumn(id)?.columnDef as { filterType?: FilterType } | undefined)?.filterType
          const value = toFilterModel(type, raw)
          return value == null ? [] : [{ id, value }]
        }),
      )
    },
    paginationGetCurrentPage: () => tableRef.current.state.pagination.pageIndex,
    paginationGetTotalPages: () => tableRef.current.getPageCount(),
    paginationGetPageSize: () => tableRef.current.state.pagination.pageSize,
    paginationGoToPage: (page) => {
      const last = Math.max(0, tableRef.current.getPageCount() - 1)
      tableRef.current.setPageIndex(Math.min(Math.max(0, Math.floor(page)), last))
    },
    paginationGoToNextPage: () => {
      if (tableRef.current.getCanNextPage()) tableRef.current.nextPage()
    },
    paginationGoToPreviousPage: () => {
      if (tableRef.current.getCanPreviousPage()) tableRef.current.previousPage()
    },
    paginationGoToFirstPage: () => tableRef.current.firstPage(),
    paginationGoToLastPage: () => tableRef.current.lastPage(),
    paginationSetPageSize: (size) => {
      if (size > 0) tableRef.current.setPageSize(Math.floor(size))
    },
    paginationGetRowCount: () => tableRef.current.getPrePaginatedRowModel().rows.length,
    getDisplayedRowCount: () => tableRef.current.getRowsInDisplayOrder().length,
    getDisplayedRowAtIndex: (index) => {
      const row = tableRef.current.getRowsInDisplayOrder()[index]
      return row ? toNode(row) : undefined
    },
    expandAll: () => tableRef.current.toggleAllRowsExpanded(true),
    collapseAll: () => tableRef.current.toggleAllRowsExpanded(false),
    setRowNodeExpanded: (node, expanded, expandParents = false) => {
      const row = findRow(tableRef.current, node.id)
      if (!row) return
      const open: Record<string, boolean> = { [row.id]: expanded }
      if (expandParents) for (const parent of row.getParentRows()) open[parent.id] = true
      tableRef.current.setExpanded((old) => {
        if (old === true && expanded) return old
        const base = old === true ? allExpanded(tableRef.current) : old
        return { ...base, ...open }
      })
    },
    getFocusedCell: () => actions.current.focusedPosition(),
    setFocusedCell: (rowIndex, colKey) => {
      const row = tableRef.current.getRowsInDisplayOrder()[rowIndex]
      if (row && tableRef.current.getColumn(colKey)) actions.current.focus({ rowId: row.id, colId: colKey })
    },
    startEditingCell: ({ rowIndex, colKey, key }) => {
      const row = tableRef.current.getRowsInDisplayOrder()[rowIndex]
      if (row) actions.current.startEdit(row, colKey, key ?? null)
    },
    stopEditing: (cancel = false) => actions.current.stopEdit(cancel, false),
    getEditingCells: () => {
      const session = editingRef.current
      if (!session) return []
      const row = findRow(tableRef.current, session.rowId)
      return [{ rowIndex: row ? row.getDisplayIndex() : -1, colId: session.colId }]
    },
    undoCellEditing: () => actions.current.undo(),
    redoCellEditing: () => actions.current.redo(),
    getCurrentUndoSize: () => undoStack.current.length,
    getCurrentRedoSize: () => redoStack.current.length,
    refreshCells: (params) => refresh(params),
    flashCells: (params) => flashCells(params),
    copyToClipboard: (params) => actions.current.copy(params),
    cutToClipboard: () => actions.current.cut(),
    pasteFromClipboard: () => {
      const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
      if (!clipboard?.readText) return
      void clipboard.readText().then((text) => actions.current.paste(text), () => {})
    },
  }
}
