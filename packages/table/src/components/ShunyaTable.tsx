/// <reference path="../css.d.ts" />
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import baseCss from '../styles.css?inline'
import type { Row, RowData } from '@tanstack/react-table'
import {
  createColumns,
  resolveDataTypes,
  shareColumnWidths,
  type AggFunc,
  type ColDef,
  type RowClickedEvent,
} from '../columnDefs'
import type { DataTypeDefinitions } from '../dataTypes'
import { useShunyaTable } from '../create-shunya-table'
import type { ShunyaFeatures } from '../features'
import {
  changedSelectionIds,
  selectionFromRowClick,
  type GridReadyEvent,
  type RowNode,
  type RowSelectedEvent,
  type RowSelectionOptions,
  type SelectionChangedEvent,
  type SelectionMap,
  type SelectAllMode,
  type ShunyaGridApi,
} from '../rowSelection'
import { AUTO_GROUP_COLUMN_ID, createAutoGroupColumn } from './AutoGroupColumn'
import { ColumnFilter, ColumnMenu } from './ColumnMenu'
import { themePrakash, themeStyle, type Theme } from '../theme'
import { ColumnVisibility } from './ColumnVisibility'
import { GlobalFilter } from './GlobalFilter'

// shortcut: the bundler inlines the file via ?inline. A published build has to embed this string.
if (typeof document !== 'undefined') {
  const current = document.head.querySelector('style[data-shunya-table]')
  if (current) current.textContent = baseCss
  else {
    const style = document.createElement('style')
    style.dataset.shunyaTable = ''
    style.textContent = baseCss
    document.head.insertBefore(style, document.head.firstChild)
  }
}

/** The row and cell under the pointer when the menu opened. */
export type CellContext<TData extends RowData> = {
  /** Absent on a group row. */
  data: TData | undefined
  rowIndex: number
  /** Column id. The field name, unless the column sets `colId`. */
  colId: string
  value: unknown
}

/** A row in the right-click menu. `action` receives the cell under the pointer. */
export type ContextMenuItem<TData extends RowData> = {
  name: string
  action: (cell: CellContext<TData>) => void
}

/** `'copyCell'` and `'copyRow'` are the built-in rows. A custom row is the other shape. */
export type ContextMenuEntry<TData extends RowData> = 'copyCell' | 'copyRow' | ContextMenuItem<TData>

const defaultContextMenu = ['copyCell', 'copyRow'] as const

export type ShunyaTableProps<TData extends RowData> = {
  rowData: TData[]
  columnDefs: ColDef<TData>[]
  defaultColDef?: Partial<ColDef<TData>>
  /** Custom data types for `cellDataType`, such as `currency` or `percentage`. */
  dataTypeDefinitions?: DataTypeDefinitions<TData>
  /** Named aggregations. A column uses one with `aggFunc: 'name'`. */
  aggFuncs?: Record<string, AggFunc>
  /**
   * One row of each column's `aggFunc` across every row.
   * `top` and `bottom` scroll with the rows. `pinnedTop` and `pinnedBottom` stay put.
   */
  grandTotalRow?: 'top' | 'bottom' | 'pinnedTop' | 'pinnedBottom'
  /** Keep the grand total when every row is filtered out. */
  alwaysShowGrandTotalRow?: boolean
  /**
   * A total row inside each open group, at the top or bottom of that group.
   * A function can return a position for some groups and nothing for the rest.
   */
  groupTotalRow?:
    | 'top'
    | 'bottom'
    | ((params: { key: unknown; level: number }) => 'top' | 'bottom' | undefined)
  /** Keep the aggregate on the group row when that group also has a total row. */
  groupSuppressBlankHeader?: boolean
  /** Replaces the word Total. The grand total is `level` -1. */
  totalValueGetter?: (params: { level: number; value: unknown }) => string
  getRowId?: (params: { data: TData }) => string
  rowSelection?: RowSelectionOptions<TData>
  /** `themePrakash` unless set. Build your own with `createTheme` or `theme.withParams`. */
  theme?: Theme
  /** Page controls. Off until set. */
  pagination?: boolean
  paginationPageSize?: number
  /** Height of the grid. A number is pixels. A string is a CSS length, such as '40vh'. The header stays put and the rows scroll. Omit it and the grid grows with the rows. */
  height?: number | string
  /** Draw every row. A grid with `height` otherwise draws only the rows in view. */
  suppressRowVirtualization?: boolean
  /** Search box above the grid. */
  quickFilter?: boolean
  /** Checkbox list for showing and hiding columns. */
  columnPanel?: boolean
  /** Click and shift-click to select cells. Ignored when `rowSelection` is set. */
  cellSelection?: boolean
  /**
   * The right-click menu. Omit it for Copy cell and Copy row.
   * Pass a list and that list is the whole menu: include `'copyCell'` and `'copyRow'` to keep those.
   */
  contextMenuItems?: readonly ContextMenuEntry<TData>[]
  onRowClicked?: (event: RowClickedEvent<TData>) => void
  onRowDoubleClicked?: (event: RowClickedEvent<TData>) => void
  onRowSelected?: (event: RowSelectedEvent<TData>) => void
  onSelectionChanged?: (event: SelectionChangedEvent<TData>) => void
  onGridReady?: (event: GridReadyEvent<TData>) => void
}

function shownHeader(
  column: { columnDef: { header?: unknown; aggregationFn?: unknown; cellDataType?: string } },
  grouped: boolean,
) {
  const header = column.columnDef.header
  if (typeof header !== 'string') return null
  // A number column is summed on its own. Say so while groups are open.
  if (grouped && column.columnDef.aggregationFn === 'auto' && column.columnDef.cellDataType === 'number') {
    return `sum (${header})`
  }
  return header
}

function sortIndicator(sorted: false | 'asc' | 'desc') {
  if (sorted === 'asc') return ' ↑'
  if (sorted === 'desc') return ' ↓'
  return ''
}

function defaultGetRowId<TData>(row: TData, index: number) {
  if (typeof row === 'object' && row !== null && 'id' in row) {
    const id = (row as { id?: unknown }).id
    if (id != null && id !== '') return String(id)
  }
  return String(index)
}

const PINNED_ROW_HEIGHT = 40

function pinClass(pinned: false | 'start' | 'end' | 'top' | 'bottom') {
  if (pinned === 'start') return 'st-pin-start'
  if (pinned === 'end') return 'st-pin-end'
  if (pinned === 'top') return 'st-pin-top'
  if (pinned === 'bottom') return 'st-pin-bottom'
  return ''
}

function pinOffset(px: number): CSSProperties {
  return { '--st-pin-offset': `${px}px` } as CSSProperties
}

function numClass(column: { columnDef: object }) {
  return (column.columnDef as { cellDataType?: string }).cellDataType === 'number' ? 'st-num' : ''
}

function rowDataOf<TData extends RowData>(row: Row<ShunyaFeatures, TData>) {
  return row.getIsGrouped() ? undefined : row.original
}

function groupTotalPlace<TData extends RowData>(
  row: Row<ShunyaFeatures, TData>,
  groupTotalRow: ShunyaTableProps<TData>['groupTotalRow'],
) {
  if (groupTotalRow == null || !row.getIsGrouped() || !row.getIsExpanded()) return
  if (typeof groupTotalRow === 'function') {
    return groupTotalRow({ key: row.groupingValue, level: row.depth })
  }
  return groupTotalRow
}

/** Group totals sit inside the rows we draw. A windowed grid skips them. */
function withGroupTotals<TData extends RowData>(
  rows: Row<ShunyaFeatures, TData>[],
  groupTotalRow: ShunyaTableProps<TData>['groupTotalRow'],
) {
  if (groupTotalRow == null) return rows.map((row) => ({ key: row.id, row }))
  const out: Array<{ key: string; row: Row<ShunyaFeatures, TData> } | { key: string; total: Row<ShunyaFeatures, TData> }> = []
  const walk = (index: number): number => {
    const row = rows[index]
    if (!row) return index
    const place = groupTotalPlace(row, groupTotalRow)
    if (place === 'top') out.push({ key: `${row.id}:total`, total: row })
    out.push({ key: row.id, row })
    let next = index + 1
    if (row.getIsGrouped() && row.getIsExpanded()) {
      while (next < rows.length && rows[next]!.depth > row.depth) next = walk(next)
      if (place === 'bottom') out.push({ key: `${row.id}:total`, total: row })
    }
    return next
  }
  let index = 0
  while (index < rows.length) index = walk(index)
  return out
}

/**
 * The table an app renders. Row selection is off until `rowSelection` is set.
 * The grid highlights selected rows. A project draws its own checkbox from the api.
 */
export function ShunyaTable<TData extends RowData>({
  rowData,
  columnDefs,
  defaultColDef,
  dataTypeDefinitions,
  aggFuncs,
  grandTotalRow,
  alwaysShowGrandTotalRow = false,
  groupTotalRow,
  groupSuppressBlankHeader = false,
  totalValueGetter,
  getRowId,
  rowSelection,
  theme = themePrakash,
  pagination = false,
  paginationPageSize = 10,
  height,
  suppressRowVirtualization = false,
  quickFilter = false,
  columnPanel = false,
  cellSelection = false,
  contextMenuItems,
  onRowClicked,
  onRowDoubleClicked,
  onRowSelected,
  onSelectionChanged,
  onGridReady,
}: ShunyaTableProps<TData>) {
  // A grid selects rows or cells. Row selection wins when both are set.
  const selectCells = cellSelection && rowSelection == null
  const [menu, setMenu] = useState<OpenMenu<TData> | null>(null)
  // Joined into a string so new row data only rebuilds columns when a type changes.
  const dataTypesKey = resolveDataTypes(columnDefs, defaultColDef, rowData, dataTypeDefinitions).join('\0')
  const prepared = useMemo(
    () => createColumns(columnDefs, defaultColDef, dataTypesKey.split('\0'), dataTypeDefinitions, aggFuncs),
    [columnDefs, defaultColDef, dataTypesKey, dataTypeDefinitions, aggFuncs],
  )
  const columns = useMemo(
    () => [createAutoGroupColumn<TData>(), ...prepared.columns],
    [prepared.columns],
  )

  const table = useShunyaTable(
    {
      columns,
      data: rowData,
      getRowId: (row, index) =>
        getRowId ? getRowId({ data: row }) : defaultGetRowId(row, index),
      enableRowSelection: !rowSelection
        ? false
        : rowSelection.isRowSelectable
          ? (row) => rowSelection.isRowSelectable!({ data: rowDataOf(row) })
          : true,
      enableMultiRowSelection: rowSelection?.mode === 'multiRow',
      // groupSelects: 'self' — a selected row does not pull in its children
      enableSubRowSelection: false,
      initialState: {
        pagination: {
          pageIndex: 0,
          pageSize: pagination ? paginationPageSize : height != null ? 1_000_000 : 1000,
        },
        columnVisibility: {
          ...prepared.columnVisibility,
          ...(prepared.grouping.length === 0 ? { [AUTO_GROUP_COLUMN_ID]: false } : {}),
        },
        columnPinning: prepared.columnPinning,
        grouping: prepared.grouping,
      },
    },
    (state) => state,
  )

  const tableRef = useRef(table)
  tableRef.current = table
  const rowSelectionRef = useRef(rowSelection)
  rowSelectionRef.current = rowSelection
  const sourceRef = useRef<'rowClicked' | 'api'>('api')
  const anchorRef = useRef<string | null>(null)
  const prevSelection = useRef<SelectionMap>({})

  const api = useMemo<ShunyaGridApi<TData>>(() => {
    const toNode = (row: Row<ShunyaFeatures, TData>): RowNode<TData> => ({
      id: row.id,
      data: rowDataOf(row),
      rowIndex: row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index,
      isSelected: () => row.getIsSelected(),
      setSelected: (selected) => {
        sourceRef.current = 'api'
        row.toggleSelected(selected)
      },
    })

    const selectedRowList = () => tableRef.current.getSelectedRowModel().flatRows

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
    }
  }, [])

  const ready = useRef(false)
  useEffect(() => {
    if (ready.current) return
    ready.current = true
    onGridReady?.({ type: 'gridReady', api })
  }, [api, onGridReady])

  const selection = table.state.rowSelection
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
        node: {
          id: row.id,
          data: rowDataOf(row),
          rowIndex: row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index,
          isSelected: () => row.getIsSelected(),
          setSelected: (selected) => {
            sourceRef.current = 'api'
            row.toggleSelected(selected)
          },
        },
        source,
        api,
      })
    }
    onSelectionChanged?.({ type: 'selectionChanged', source, api })
  }, [selection, onRowSelected, onSelectionChanged, api])

  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const [rowPx, setRowPx] = useState(42)
  const syncRef = useRef(() => {})
  syncRef.current = () => {
    const body = scrollRef.current
    const head = headRef.current
    if (!body || !head) return
    head.scrollLeft = body.scrollLeft
    head.style.paddingRight = `${body.offsetWidth - body.clientWidth}px`
    const foot = footRef.current
    if (!foot) return
    foot.scrollLeft = body.scrollLeft
    foot.style.paddingRight = `${body.offsetWidth - body.clientWidth}px`
  }
  // A dragged column leaves this set of flex shares and keeps the width it was given.
  const flexOff = useRef(new Set<string>())
  const flexSignature = Object.entries(prepared.flex)
    .map(([id, flex]) => `${id}:${flex}`)
    .join('|')
  const flexSignatureRef = useRef(flexSignature)
  if (flexSignatureRef.current !== flexSignature) {
    flexSignatureRef.current = flexSignature
    flexOff.current = new Set()
  }

  const fitRef = useRef(() => {})
  fitRef.current = () => {
    const viewport = scrollRef.current
    if (!viewport) return
    const current = tableRef.current
    const visible = current.getVisibleLeafColumns()
    const shared = shareColumnWidths(
      visible.map((column) => ({
        id: column.id,
        flex: flexOff.current.has(column.id) ? undefined : prepared.flex[column.id],
        size: column.getSize(),
        min: column.columnDef.minSize ?? 20,
        max: column.columnDef.maxSize ?? Number.MAX_SAFE_INTEGER,
      })),
      viewport.clientWidth,
    )
    if (!shared) return
    if (visible.every((column) => shared[column.id] === column.getSize())) return
    current.setColumnSizing((old) => ({ ...old, ...shared }))
  }

  useLayoutEffect(() => {
    fitRef.current()
    syncRef.current()
  }, [flexSignature, table.state.columnSizing, table.state.columnVisibility, table.state.columnPinning, height])

  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!viewport || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      fitRef.current()
      syncRef.current()
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  const groupingKey = table.state.grouping.join('\0')
  useEffect(() => {
    const show = table.state.grouping.length > 0
    const visible = table.getColumn(AUTO_GROUP_COLUMN_ID)?.getIsVisible() ?? false
    if (visible === show) return
    // enableHiding is false, so toggleVisibility ignores this column.
    table.setColumnVisibility((old) => ({ ...old, [AUTO_GROUP_COLUMN_ID]: show }))
  }, [groupingKey, table])

  const { pageIndex, pageSize } = table.state.pagination
  // A height grid holds every row. The DOM only draws the ones in view.
  const virtual = height != null && !pagination && !suppressRowVirtualization
  useEffect(() => {
    if (pagination) return
    const size = height != null ? 1_000_000 : 1000
    if (tableRef.current.state.pagination.pageSize !== size) tableRef.current.setPageSize(size)
  }, [pagination, height])

  const centerRows = table.getCenterRows()
  const topCount = table.getTopRows().length
  const virtualizer = useVirtualizer({
    count: virtual ? centerRows.length : 0,
    enabled: virtual,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowPx,
    overscan: 8,
    scrollMargin: topCount * rowPx,
  })
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!virtual || !root) return
    const next = parseFloat(getComputedStyle(root).getPropertyValue('--_st-row-height'))
    if (next > 0) setRowPx((old) => (old === next ? old : next))
  }, [virtual, theme])

  function moveColumn(columnId: string, direction: -1 | 1) {
    const visible = table.getVisibleLeafColumns().map((column) => column.id)
    const from = visible.indexOf(columnId)
    const neighborId = visible[from + direction]
    if (!neighborId) return

    const order = table.getAllLeafColumns().map((column) => column.id)
    const next = order.filter((id) => id !== columnId)
    const neighborIndex = next.indexOf(neighborId)
    next.splice(direction < 0 ? neighborIndex : neighborIndex + 1, 0, columnId)
    table.setColumnOrder(next)
  }

  function selectFromClick(event: MouseEvent<HTMLTableRowElement>, row: Row<ShunyaFeatures, TData>) {
    if (!rowSelection || !row.getCanSelect()) return
    const ordered = table.getRowsInDisplayOrder()
    const result = selectionFromRowClick({
      mode: rowSelection.mode,
      enableClickSelection: rowSelection.enableClickSelection,
      enableSelectionWithoutKeys: rowSelection.enableSelectionWithoutKeys,
      current: table.state.rowSelection,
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
    table.setRowSelection(result.next)
  }

  const width = table.getTotalSize()
  const virtualItems = virtual ? virtualizer.getVirtualItems() : []
  const shownCenter = virtual
    ? virtualItems.flatMap((item) => {
        const row = centerRows[item.index]
        return row ? [row] : []
      })
    : centerRows
  const margin = topCount * rowPx
  const padTop = virtualItems.length ? virtualItems[0]!.start - margin : 0
  const padBottom = virtualItems.length
    ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
    : 0
  const leafCount = table.getVisibleLeafColumns().length
  // shortcut: group total rows are skipped while rows are windowed.
  const listed = virtual
    ? shownCenter.map((row) => ({ key: row.id, row }))
    : withGroupTotals(shownCenter, groupTotalRow)
  const leafTotal = table.getPreGroupedRowModel().rows.length
  const showGrand = grandTotalRow != null && (alwaysShowGrandTotalRow || leafTotal > 0)
  const grandTop = showGrand && (grandTotalRow === 'top' || grandTotalRow === 'pinnedTop')
  const grandPinned = grandTotalRow === 'pinnedTop' || grandTotalRow === 'pinnedBottom'
  const bodyRows = [
    ...table.getTopRows().map((row) => ({ key: row.id, row })),
    ...(padTop > 0 ? [{ key: 'pad-top', pad: padTop }] : []),
    ...(showGrand && grandTotalRow === 'top' ? [{ key: 'grand-total', grand: true as const }] : []),
    ...listed,
    ...(showGrand && grandTotalRow === 'bottom' ? [{ key: 'grand-total', grand: true as const }] : []),
    ...(padBottom > 0 ? [{ key: 'pad-bottom', pad: padBottom }] : []),
    ...table.getBottomRows().map((row) => ({ key: row.id, row })),
  ]

  function totalLabel(level: number, value: unknown) {
    return totalValueGetter ? totalValueGetter({ level, value }) : 'Total'
  }

  function totalCells(source: 'grand' | Row<ShunyaFeatures, TData>) {
    return table.getVisibleLeafColumns().map((column) => {
      const pinned = column.getIsPinned()
      let text = ''
      if (column.id === AUTO_GROUP_COLUMN_ID) {
        text = source === 'grand' ? totalLabel(-1, undefined) : totalLabel(source.depth, source.groupingValue)
      } else if (source === 'grand') {
        const fn = column.columnDef.aggregationFn
        if (fn != null && fn !== 'auto') {
          const value = column.getAggregationValue()
          text = value == null ? '' : String(value)
        }
      } else {
        const value = source.getValue(column.id)
        text = value == null ? '' : String(value)
      }
      return (
        <td
          key={column.id}
          className={['st-tf', pinClass(pinned), numClass(column)].filter(Boolean).join(' ')}
          style={{
            width: column.getSize(),
            ...(pinned === 'start'
              ? pinOffset(column.getStart('start'))
              : pinned === 'end'
                ? pinOffset(column.getAfter('end'))
                : null),
          }}
        >
          {column.id === AUTO_GROUP_COLUMN_ID && source !== 'grand' ? (
            <div style={{ paddingLeft: source.depth * 16 }}>{text}</div>
          ) : (
            text
          )}
        </td>
      )
    })
  }

  const grandRow = (top: boolean) => (
    <div className="st-foot" ref={footRef}>
      <table className="st-table" style={{ width }}>
        <tbody>
          <tr className={top ? 'st-grand-total st-grand-total-top' : 'st-grand-total'}>{totalCells('grand')}</tr>
        </tbody>
      </table>
    </div>
  )

  return (
    <div
      ref={rootRef}
      className={`st-root${height != null ? ' st-fixed' : ''}${virtual ? ' st-virtual' : ''}`}
      style={{ ...themeStyle(theme), ...(height != null ? { height } : null) }}
    >
      {quickFilter || columnPanel || table.state.grouping.length > 0 ? (
        <div className="st-bar">
          {quickFilter ? <GlobalFilter table={table} /> : null}
          {columnPanel ? <ColumnVisibility table={table} /> : null}
          {table.state.grouping.map((id) => {
            const column = table.getColumn(id)
            const header = column?.columnDef.header
            const label = typeof header === 'string' ? header : id
            return (
              <button
                key={id}
                type="button"
                className="st-button"
                onClick={() => column?.toggleGrouping()}
              >
                {label} ×
              </button>
            )
          })}
        </div>
      ) : null}
      <div className="st-head" ref={headRef}>
        <table className="st-table" style={{ width }}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  const pinned = header.column.getIsPinned()

                  return (
                    <th
                      key={header.id}
                      className={['st-th', pinClass(pinned), numClass(header.column)]
                        .filter(Boolean)
                        .join(' ')}
                      style={{
                        width: header.getSize(),
                        ...(pinned === 'start'
                          ? pinOffset(header.column.getStart('start'))
                          : pinned === 'end'
                            ? pinOffset(header.column.getAfter('end'))
                            : null),
                      }}
                    >
                      {header.isPlaceholder ? null : (
                        <>
                          <div className="st-header-top">
                            <div
                              onClick={header.column.getToggleSortingHandler()}
                              className={canSort ? 'st-sort st-sort-active' : 'st-sort'}
                            >
                              {shownHeader(header.column, table.state.grouping.length > 0) ?? (
                                <table.FlexRender header={header} />
                              )}
                              {sortIndicator(sorted)}
                            </div>
                            <div className="st-header-icons">
                              <ColumnFilter column={header.column} />
                              <ColumnMenu column={header.column} table={table} onMove={moveColumn} />
                            </div>
                          </div>
                          {header.column.getCanResize() ? (
                            <div
                              onMouseDown={(event) => {
                                flexOff.current.add(header.column.id)
                                header.getResizeHandler()(event)
                              }}
                              onTouchStart={(event) => {
                                flexOff.current.add(header.column.id)
                                header.getResizeHandler()(event)
                              }}
                              onClick={(event) => event.stopPropagation()}
                              className="st-resize"
                            />
                          ) : null}
                        </>
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
        </table>
      </div>
      {showGrand && grandPinned && grandTop ? grandRow(true) : null}
      <div className="st-scroll" ref={scrollRef} onScroll={() => syncRef.current()}>
        <table className="st-table" style={{ width }}>
          <tbody>
            {bodyRows.map((item) => {
              if ('pad' in item) {
                return (
                  <tr key={item.key} className="st-pad" aria-hidden="true">
                    <td colSpan={leafCount} style={{ height: item.pad }} />
                  </tr>
                )
              }
              if ('grand' in item) {
                return (
                  <tr
                    key={item.key}
                    className={grandTotalRow === 'top' ? 'st-grand-total st-grand-total-top' : 'st-grand-total'}
                  >
                    {totalCells('grand')}
                  </tr>
                )
              }
              if ('total' in item) {
                return (
                  <tr key={item.key} className="st-group-total">
                    {totalCells(item.total)}
                  </tr>
                )
              }
              const row = item.row
              const pinned = row.getIsPinned()
                const selected = row.getIsSelected()
                const visibleCells = row.getVisibleCells()
                return (
                  <tr
                    key={item.key}
                    className={[pinClass(pinned), row.getIsGrouped() ? 'st-group-row' : ''].filter(Boolean).join(' ')}
                    style={
                      pinned === 'top' || pinned === 'bottom'
                        ? pinOffset(row.getPinnedIndex() * PINNED_ROW_HEIGHT)
                        : undefined
                    }
                    onClick={(event) => {
                      selectFromClick(event, row)
                      onRowClicked?.({
                        type: 'rowClicked',
                        data: rowDataOf(row),
                        rowIndex: row.index,
                        event,
                      })
                    }}
                    onDoubleClick={(event) =>
                      onRowDoubleClicked?.({
                        type: 'rowDoubleClicked',
                        data: rowDataOf(row),
                        rowIndex: row.index,
                        event,
                      })
                    }
                  >
                    {visibleCells.map((cell) => {
                      const columnPinned = cell.column.getIsPinned()
                      const hideAgg =
                        !groupSuppressBlankHeader &&
                        row.getIsGrouped() &&
                        groupTotalPlace(row, groupTotalRow) != null &&
                        cell.column.id !== AUTO_GROUP_COLUMN_ID
                      return (
                        <td
                          key={cell.id}
                          onMouseDown={
                            selectCells && cell.getCanSelect()
                              ? (event) => {
                                  if (event.button !== 0) return
                                  cell.getSelectionStartHandler()(event)
                                }
                              : undefined
                          }
                          onMouseEnter={
                            selectCells && cell.getCanSelect()
                              ? cell.getSelectionExtendHandler()
                              : undefined
                          }
                          onContextMenu={(event) => {
                            event.preventDefault()
                            const entries = contextMenuItems ?? defaultContextMenu
                            if (entries.length === 0) return
                            const value = cell.getValue()
                            const rowEl = event.currentTarget.parentElement
                            setMenu({
                              x: event.clientX,
                              y: event.clientY,
                              cell: {
                                data: rowDataOf(row),
                                rowIndex: row.index,
                                colId: cell.column.id,
                                value,
                              },
                              cellText: shownText(event.currentTarget, value),
                              rowText: visibleCells
                                .map((item, index) => {
                                  const el = rowEl?.children[index]
                                  return el instanceof HTMLElement
                                    ? shownText(el, item.getValue())
                                    : textOf(item.getValue())
                                })
                                .join('\t'),
                            })
                          }}
                          className={[
                            'st-td',
                            pinClass(columnPinned),
                            numClass(cell.column),
                            selected ? 'st-row-selected' : '',
                            selectCells && cell.getIsSelected() ? 'st-cell-selected' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          style={{
                            width: cell.column.getSize(),
                            ...(columnPinned === 'start'
                              ? pinOffset(cell.column.getStart('start'))
                              : columnPinned === 'end'
                                ? pinOffset(cell.column.getAfter('end'))
                                : null),
                          }}
                        >
                          {hideAgg ? null : <table.FlexRender cell={cell} />}
                        </td>
                      )
                    })}
                  </tr>
                )
            })}
          </tbody>
        </table>
      </div>
      {showGrand && grandPinned && !grandTop ? grandRow(false) : null}

      {pagination || selectCells ? (
        <div className="st-footer">
          {pagination ? (
            <>
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="st-button"
              >
                Prev
              </button>
              <span>
                Page {pageIndex + 1} of {table.getPageCount()}
              </span>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="st-button"
              >
                Next
              </button>
              <label className="st-page-size">
                Rows per page
                <select
                  value={pageSize}
                  onChange={(event) => table.setPageSize(Number(event.target.value))}
                >
                  {[2, 5, 10].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : null}
          {selectCells ? <span>{table.getSelectedCellCount()} cells selected</span> : null}
        </div>
      ) : null}
      {menu ? (
        <CellContextMenu
          key={`${menu.x}:${menu.y}:${menu.cell.rowIndex}:${menu.cell.colId}`}
          menu={menu}
          items={contextMenuItems ?? defaultContextMenu}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </div>
  )
}

type OpenMenu<TData extends RowData> = {
  x: number
  y: number
  cell: CellContext<TData>
  cellText: string
  rowText: string
}

function textOf(value: unknown) {
  if (value == null) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value)
}

function shownText(el: HTMLElement, value: unknown) {
  const text = el.innerText.trim()
  return text || textOf(value)
}

function menuItemName<TData extends RowData>(item: ContextMenuEntry<TData>) {
  if (item === 'copyCell') return 'Copy cell'
  if (item === 'copyRow') return 'Copy row'
  return item.name
}

function runMenuItem<TData extends RowData>(item: ContextMenuEntry<TData>, menu: OpenMenu<TData>) {
  if (item === 'copyCell') copyText(menu.cellText)
  else if (item === 'copyRow') copyText(menu.rowText)
  else item.action(menu.cell)
}

// shortcut: clipboard.writeText needs a secure context. Add a fallback when http pages have to copy.
function copyText(text: string) {
  const clipboard = navigator.clipboard
  if (!clipboard) return
  void clipboard.writeText(text).catch(() => {})
}

function CellContextMenu<TData extends RowData>({
  menu,
  items,
  onClose,
}: {
  menu: OpenMenu<TData>
  items: readonly ContextMenuEntry<TData>[]
  onClose: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useLayoutEffect(() => {
    const el = panel.current
    if (!el) return
    el.showPopover()
    const pad = 4
    el.style.left = `${Math.min(Math.max(pad, menu.x), window.innerWidth - el.offsetWidth - pad)}px`
    el.style.top = `${Math.min(Math.max(pad, menu.y), window.innerHeight - el.offsetHeight - pad)}px`
    // A Mac two-finger tap sends a click just after contextmenu, on this menu.
    el.style.pointerEvents = 'none'
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === 'closed') onCloseRef.current()
    }
    el.addEventListener('toggle', onToggle)
    let stop = false
    // Two turns: that click can be queued behind the first timer.
    const wait = window.setTimeout(() => {
      window.setTimeout(() => {
        if (stop) return
        el.style.pointerEvents = ''
        el.querySelector('button')?.focus()
      }, 0)
    }, 0)
    const onPointerDown = (event: PointerEvent) => {
      if (el.style.pointerEvents === 'none') return
      if (el.contains(event.target as Node)) return
      el.hidePopover()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') el.hidePopover()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      stop = true
      window.clearTimeout(wait)
      el.removeEventListener('toggle', onToggle)
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [menu])

  function choose(run: () => void) {
    run()
    panel.current?.hidePopover()
  }

  return (
    <div ref={panel} popover="manual" className="st-menu-panel" role="menu" aria-label="Cell">
      {items.map((item, index) => (
        <button
          key={`${menuItemName(item)}:${index}`}
          type="button"
          role="menuitem"
          onClick={() => choose(() => runMenuItem(item, menu))}
        >
          {menuItemName(item)}
        </button>
      ))}
    </div>
  )
}

function rowsForMode<TData extends RowData>(
  table: {
    getRowModel: () => { rows: Row<ShunyaFeatures, TData>[] }
    getFilteredRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] }
    getCoreRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] }
  },
  mode: SelectAllMode,
) {
  if (mode === 'currentPage') return table.getRowModel().rows
  if (mode === 'filtered') return table.getFilteredRowModel().flatRows
  return table.getCoreRowModel().flatRows
}
