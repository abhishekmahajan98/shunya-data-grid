/// <reference path="../css.d.ts" />
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import baseCss from '../styles.css?inline'
import type { Column, Row, RowData } from '@tanstack/react-table'
import {
  applyCellWrite,
  createColumns,
  CustomCell,
  resolveDataTypes,
  shareColumnWidths,
  type AggFunc,
  type CellEditorParams,
  type CellRenderer,
  type CellRuntime,
  type CellValueCommit,
  type ColDef,
  type ColumnInput,
  type RowClickedEvent,
  type RowDragEndEvent,
} from '../columnDefs'
import type { DataTypeDefinitions } from '../dataTypes'
import { useShunyaDataGrid } from '../create-shunya-data-grid'
import type { ShunyaFeatures } from '../features'
import {
  changedSelectionIds,
  selectionFromRowClick,
  type ColumnGroupOpenedEvent,
  type ColumnMovedEvent,
  type ColumnPinnedEvent,
  type ColumnResizedEvent,
  type ColumnRowGroupChangedEvent,
  type ColumnState,
  type ColumnValueChangedEvent,
  type ColumnVisibleEvent,
  type FilterChangedEvent,
  type GridReadyEvent,
  type PaginationChangedEvent,
  type RowNode,
  type RowSelectedEvent,
  type RowSelectionOptions,
  type SelectionChangedEvent,
  type SelectionMap,
  type SelectionSource,
  type SelectAllMode,
  type ShunyaGridApi,
  type SortChangedEvent,
} from '../rowSelection'
import { AUTO_GROUP_COLUMN_ID, createAutoGroupColumn } from './AutoGroupColumn'
import { ColumnFilter, ColumnMenu, FloatingFilter } from './ColumnMenu'
import { createSelectionColumn, SELECTION_COLUMN_ID, type SelectionHandlers } from './SelectionColumn'
import { themePrakash, themeStyle, type Theme } from '../theme'
import { ColumnVisibility } from './ColumnVisibility'
import { GlobalFilter } from './GlobalFilter'

// shortcut: ?inline lets this repo's site compile the source. build.mjs embeds the same string for publish.
if (typeof document !== 'undefined') {
  const current = document.head.querySelector('style[data-shunya-data-grid]')
  if (current) current.textContent = baseCss
  else {
    const style = document.createElement('style')
    style.dataset.shunyaDataGrid = ''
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

/** `'copyCell'` and `'copyRow'` are the built-in rows. The `WithHeaders` rows add a line of column names. A custom row is the other shape. */
export type ContextMenuEntry<TData extends RowData> =
  | 'copyCell'
  | 'copyRow'
  | 'copyCellWithHeaders'
  | 'copyRowWithHeaders'
  | ContextMenuItem<TData>

const defaultContextMenu = ['copyCell', 'copyCellWithHeaders', 'copyRow', 'copyRowWithHeaders'] as const

/** How copied cells are joined. A tab between cells and a new line between rows, unless set. */
export type ClipboardOptions = {
  /** Between cells on the same row. Default a tab. */
  columnSeparator?: string
  /** Between rows. Default a new line. */
  rowSeparator?: string
}

/** Fired after an edit is kept. The row object already has the new value when `field` is set. */
export type CellValueChangedEvent<TData> = {
  type: 'cellValueChanged'
  data: TData | undefined
  field: string | undefined
  colId: string
  oldValue: unknown
  newValue: unknown
  rowIndex: number
}

export type ShunyaDataGridProps<TData extends RowData> = {
  rowData: TData[]
  columnDefs: ColumnInput<TData>[]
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
  /** The quick filter's text. Set it to search from your own input. The search box shows it and can still change it. */
  quickFilterText?: string
  /** Checkbox list for showing and hiding columns. */
  columnPanel?: boolean
  /**
   * Select cells. Omit it, or pass `false`, and cells are not selected.
   * `true` also drags a rectangle. `{ range: false }` selects one cell.
   */
  cellSelection?: boolean | { range?: boolean }
  /**
   * The right-click menu. Omit it for Copy cell, Copy cell with headers, Copy row, and Copy row with headers.
   * Pass a list and that list is the whole menu: include those names to keep them.
   */
  contextMenuItems?: readonly ContextMenuEntry<TData>[]
  /** Separators for a copied selection. */
  clipboard?: ClipboardOptions
  /** One click opens an editor. A double-click opens it until this is set. A column's `singleClickEdit` wins. */
  singleClickEdit?: boolean
  /** Passed to every custom cell as `context`. */
  context?: unknown
  /** Named renderers. A column sets `cellRenderer` to a key. */
  components?: Record<string, CellRenderer<TData>>
  /** Draws this row as one cell. `fullWidthCellRenderer` draws that cell. */
  isFullWidthRow?: (params: { data: TData | undefined }) => boolean
  /** A function, or a name from `components`. */
  fullWidthCellRenderer?: string | CellRenderer<TData>
  /** Fired when a `registerRowDragger` handle is dropped on a row. */
  onRowDragEnd?: (event: RowDragEndEvent<TData>) => void
  /** Fired when an edit is kept. */
  onCellValueChanged?: (event: CellValueChangedEvent<TData>) => void
  onRowClicked?: (event: RowClickedEvent<TData>) => void
  onRowDoubleClicked?: (event: RowClickedEvent<TData>) => void
  onRowSelected?: (event: RowSelectedEvent<TData>) => void
  onSelectionChanged?: (event: SelectionChangedEvent<TData>) => void
  onSortChanged?: (event: SortChangedEvent<TData>) => void
  onFilterChanged?: (event: FilterChangedEvent<TData>) => void
  /** Fires only while `pagination` is on. */
  onPaginationChanged?: (event: PaginationChangedEvent<TData>) => void
  /** Also fires with `source: 'flex'` when the grid fits flex columns to its width. */
  onColumnResized?: (event: ColumnResizedEvent<TData>) => void
  onColumnMoved?: (event: ColumnMovedEvent<TData>) => void
  onColumnVisible?: (event: ColumnVisibleEvent<TData>) => void
  onColumnPinned?: (event: ColumnPinnedEvent<TData>) => void
  onColumnRowGroupChanged?: (event: ColumnRowGroupChangedEvent<TData>) => void
  /** A column's `aggFunc` changed. */
  onColumnValueChanged?: (event: ColumnValueChangedEvent<TData>) => void
  /** A column group opened or closed. */
  onColumnGroupOpened?: (event: ColumnGroupOpenedEvent<TData>) => void
  onGridReady?: (event: GridReadyEvent<TData>) => void
}

/** Calls `fire` after a render where `key` changed. Not on the first render. */
function useChangeEvent(key: unknown, fire: () => void) {
  const prev = useRef(key)
  const fireRef = useRef(fire)
  fireRef.current = fire
  useEffect(() => {
    if (Object.is(prev.current, key)) return
    prev.current = key
    fireRef.current()
  }, [key])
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

function alignClass(column: { columnDef: object }, which: 'headerAlign' | 'cellAlign') {
  const align = (column.columnDef as { meta?: { headerAlign?: string; cellAlign?: string } }).meta?.[which]
  return align === 'left' || align === 'center' || align === 'right' ? `st-align-${align}` : ''
}

type EditMeta<TData> = {
  editable?: boolean
  field?: string
  number?: boolean
  singleClickEdit?: boolean
  cellEditor?: (params: CellEditorParams<TData>) => ReactNode
  suppressMouseEventHandling?: ColDef<TData>['suppressMouseEventHandling']
}

function suppressesMouse<TData>(column: { columnDef: object }, value: unknown, data: TData | undefined) {
  const flag = (column.columnDef as { meta?: EditMeta<TData> }).meta?.suppressMouseEventHandling
  if (typeof flag === 'function') return flag({ value, data }) === true
  return flag === true
}

function rowClickSuppressed<TData>(
  event: { target: EventTarget | null },
  row: { getIsGrouped: () => boolean; original: TData },
  cells: { id: string; column: { columnDef: object }; getValue: () => unknown }[],
) {
  const td = event.target instanceof Element ? event.target.closest('td') : null
  const id = td?.getAttribute('data-cell')
  const cell = id ? cells.find((item) => item.id === id) : undefined
  if (!cell) return false
  return suppressesMouse(cell.column, cell.getValue(), row.getIsGrouped() ? undefined : row.original)
}

/** The checkbox column stays first when other columns are pinned left. */
function pinningWith(pinning: { start: string[]; end: string[] }, checkboxes: boolean) {
  const start = pinning.start.filter((id) => id !== SELECTION_COLUMN_ID)
  return { start: checkboxes && start.length > 0 ? [SELECTION_COLUMN_ID, ...start] : start, end: pinning.end }
}

/**
 * The new order of a sort or grouping list. `on` false or null drops a column, true adds it at the end.
 * An `index` puts that column ahead of the ones without one.
 */
function placeAll(
  now: string[],
  items: { id: string; on: boolean | null | undefined; index: number | null | undefined }[],
) {
  const rank = new Map(now.map((id, i) => [id, 1e6 + i]))
  items.forEach((item, i) => {
    if (item.on === false || item.on === null) rank.delete(item.id)
    else if (item.on === true && !rank.has(item.id)) rank.set(item.id, 2e6 + i)
    if (item.index != null && rank.has(item.id)) rank.set(item.id, item.index)
  })
  return [...rank.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id)
}

function isInternalColumn(id: string) {
  return id === AUTO_GROUP_COLUMN_ID || id === SELECTION_COLUMN_ID
}

/** Every leaf column in display order, grouped ones included. The table's leaf list drops a grouped column. */
function leafColumns<TData extends RowData>(dataGrid: {
  getAllFlatColumns: () => Column<ShunyaFeatures, TData>[]
  state: { columnOrder: string[] }
}) {
  const leaves = dataGrid.getAllFlatColumns().filter((column) => column.columns.length === 0)
  const byId = new Map(leaves.map((column) => [column.id, column]))
  const first = dataGrid.state.columnOrder.flatMap((id) => byId.get(id) ?? [])
  return [...first, ...leaves.filter((column) => !first.includes(column))]
}

function hasFloatingFilter(column: { columnDef: object; getCanFilter: () => boolean }) {
  return (column.columnDef as { floatingFilter?: boolean }).floatingFilter === true && column.getCanFilter()
}

function columnEdit<TData>(column: { columnDef: object }) {
  return (column.columnDef as { meta?: EditMeta<TData> }).meta ?? {}
}

function readNumber(text: string) {
  if (text.trim() === '') return null
  const value = Number(text)
  return Number.isFinite(value) ? value : text
}

function rowDataOf<TData extends RowData>(row: Row<ShunyaFeatures, TData>) {
  return row.getIsGrouped() ? undefined : row.original
}

function groupTotalPlace<TData extends RowData>(
  row: Row<ShunyaFeatures, TData>,
  groupTotalRow: ShunyaDataGridProps<TData>['groupTotalRow'],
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
  groupTotalRow: ShunyaDataGridProps<TData>['groupTotalRow'],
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
 * The data grid an app renders. Row selection is off until `rowSelection` is set.
 * The grid highlights selected rows. `rowSelection.checkboxes` adds a checkbox column.
 */
export function ShunyaDataGrid<TData extends RowData>({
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
  quickFilterText,
  columnPanel = false,
  cellSelection = false,
  contextMenuItems,
  clipboard,
  singleClickEdit = false,
  context,
  components,
  isFullWidthRow,
  fullWidthCellRenderer,
  onRowDragEnd,
  onCellValueChanged,
  onRowClicked,
  onRowDoubleClicked,
  onRowSelected,
  onSelectionChanged,
  onSortChanged,
  onFilterChanged,
  onPaginationChanged,
  onColumnResized,
  onColumnMoved,
  onColumnVisible,
  onColumnPinned,
  onColumnRowGroupChanged,
  onColumnValueChanged,
  onColumnGroupOpened,
  onGridReady,
}: ShunyaDataGridProps<TData>) {
  const selectCells = cellSelection === true || typeof cellSelection === 'object'
  const rangeCells = selectCells && (cellSelection === true || cellSelection.range !== false)
  const [menu, setMenu] = useState<OpenMenu<TData> | null>(null)
  const [editing, setEditing] = useState<{ rowId: string; colId: string } | null>(null)
  const [copied, setCopied] = useState<{ cells: ReadonlySet<string>; rows: ReadonlySet<string> } | null>(null)
  const flashTimer = useRef(0)
  // Joined into a string so new row data only rebuilds columns when a type changes.
  const dataTypesKey = resolveDataTypes(columnDefs, defaultColDef, rowData, dataTypeDefinitions).join('\0')
  const commitRef = useRef<CellValueCommit<TData> | undefined>(undefined)
  commitRef.current = (event) => {
    onCellValueChanged?.({ type: 'cellValueChanged', ...event })
  }
  const cellRuntime = useRef<CellRuntime<TData>>({ context })
  const [aggSet, setAggSet] = useState<Record<string, ColDef<TData>['aggFunc'] | null>>({})
  const prepared = useMemo(
    () =>
      createColumns(
        columnDefs,
        defaultColDef,
        dataTypesKey.split('\0'),
        dataTypeDefinitions,
        aggFuncs,
        commitRef,
        cellRuntime,
        aggSet,
      ),
    [columnDefs, defaultColDef, dataTypesKey, dataTypeDefinitions, aggFuncs, aggSet],
  )
  const checkboxes = rowSelection?.checkboxes === true
  const selectionHandlers = useRef<SelectionHandlers<TData>>({ header: () => null, toggle: () => {} })
  const columns = useMemo(
    () => [
      ...(checkboxes ? [createSelectionColumn(selectionHandlers)] : []),
      createAutoGroupColumn<TData>(),
      ...prepared.columns,
    ],
    [prepared.columns, checkboxes],
  )
  const [openGroups, setOpenGroups] = useState(prepared.groupOpen)
  const openGroupsRef = useRef(openGroups)
  openGroupsRef.current = openGroups
  // Set while the api is opening or closing column groups.
  const groupSource = useRef<'api' | null>(null)

  const dataGrid = useShunyaDataGrid(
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
      enableCellRangeSelection: rangeCells,
      enableCellSelectionDrag: rangeCells,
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
        columnPinning: pinningWith(prepared.columnPinning, checkboxes),
        grouping: prepared.grouping,
        sorting: prepared.sorting,
        ...(quickFilterText == null ? {} : { globalFilter: quickFilterText }),
      },
    },
    (state) => state,
  )

  const tableRef = useRef(dataGrid)
  tableRef.current = dataGrid
  const preparedRef = useRef(prepared)
  preparedRef.current = prepared
  const groupKey = Object.keys(prepared.groupOpen)
    .sort()
    .map((id) => `${id}:${prepared.groupOpen[id] ? 1 : 0}`)
    .join('|')
  const userHidden = useRef(new Set<string>())
  const wroteVisibility = useRef<Record<string, boolean>>({})
  const writeGen = useRef(0)
  const seenGen = useRef(0)
  const seededHides = useRef('')
  const hideKey = Object.keys(prepared.hiddenByDef)
    .filter((id) => prepared.hiddenByDef[id] === false)
    .sort()
    .join('|')
  if (seededHides.current !== hideKey) {
    seededHides.current = hideKey
    for (const id of hideKey.split('|')) if (id) userHidden.current.add(id)
  }
  useEffect(() => {
    setOpenGroups(prepared.groupOpen)
  }, [groupKey])
  useEffect(() => {
    if (prepared.groupRules.length === 0) return
    const next = { ...tableRef.current.state.columnVisibility }
    const written: Record<string, boolean> = {}
    for (const rule of prepared.groupRules) {
      const allowed = rule.gates.every((groupId) => openGroups[groupId])
      const visible = allowed && !userHidden.current.has(rule.id)
      next[rule.id] = visible
      written[rule.id] = visible
    }
    wroteVisibility.current = written
    writeGen.current += 1
    tableRef.current.setColumnVisibility(next)
  }, [openGroups, prepared])
  useEffect(() => {
    if (seenGen.current !== writeGen.current) {
      seenGen.current = writeGen.current
      return
    }
    const visibility = dataGrid.state.columnVisibility
    for (const rule of prepared.groupRules) {
      const now = visibility[rule.id] !== false
      const ours = wroteVisibility.current[rule.id] !== false
      if (now === ours) continue
      if (now) userHidden.current.delete(rule.id)
      else userHidden.current.add(rule.id)
    }
  }, [dataGrid.state.columnVisibility, prepared])
  const rowSelectionRef = useRef(rowSelection)
  rowSelectionRef.current = rowSelection
  const sourceRef = useRef<SelectionSource>('api')
  // Set while applyColumnState or resetColumnState is changing columns.
  const columnSource = useRef<'api' | null>(null)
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

        columnSource.current = 'api'
        window.setTimeout(() => {
          columnSource.current = null
        }, 0)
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
        columnSource.current = 'api'
        window.setTimeout(() => {
          columnSource.current = null
        }, 0)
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
        const ids = new Set(tableRef.current.getAllLeafColumns().map((column) => column.id))
        tableRef.current.setSorting(
          model.filter((item) => ids.has(item.colId)).map(({ colId, sort }) => ({ id: colId, desc: sort === 'desc' })),
        )
      },
      getFilterModel: () =>
        Object.fromEntries(tableRef.current.state.columnFilters.map(({ id, value }) => [id, value])),
      setFilterModel: (model) => {
        const ids = new Set(tableRef.current.getAllLeafColumns().map((column) => column.id))
        tableRef.current.setColumnFilters(
          Object.entries(model ?? {})
            .filter(([id, value]) => ids.has(id) && value != null)
            .map(([id, value]) => ({ id, value })),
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
    }
  }, [])

  cellRuntime.current = { api, context, components, onRowDragEnd }
  selectionHandlers.current = {
    header: () => {
      const options = rowSelectionRef.current
      if (options?.mode !== 'multiRow' || options.headerCheckbox === false) return null
      const mode = options.selectAll ?? 'all'
      const rows = rowsForMode(tableRef.current, mode).filter((row) => !row.getIsGrouped() && row.getCanSelect())
      const on = rows.filter((row) => row.getIsSelected()).length
      const checked = rows.length > 0 && on === rows.length
      return {
        checked,
        mixed: on > 0 && !checked,
        toggle: () => {
          if (checked) api.deselectAll(mode)
          else api.selectAll(mode)
          sourceRef.current = 'checkboxSelected'
        },
      }
    },
    toggle: (row, shiftKey) => {
      const options = rowSelectionRef.current
      if (!options || !row.getCanSelect()) return
      const current = tableRef.current
      if (options.mode !== 'multiRow') {
        sourceRef.current = 'checkboxSelected'
        anchorRef.current = row.id
        current.setRowSelection(row.getIsSelected() ? {} : { [row.id]: true })
        return
      }
      const ordered = current.getRowsInDisplayOrder()
      const result = selectionFromRowClick({
        mode: 'multiRow',
        enableSelectionWithoutKeys: true,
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
  }

  useEffect(() => {
    if (quickFilterText == null) return
    if (tableRef.current.state.globalFilter !== quickFilterText) tableRef.current.setGlobalFilter(quickFilterText)
  }, [quickFilterText])
  useChangeEvent(dataGrid.state.sorting, () => onSortChanged?.({ type: 'sortChanged', api }))
  useChangeEvent(dataGrid.state.columnFilters, () => onFilterChanged?.({ type: 'filterChanged', api }))
  useChangeEvent(dataGrid.state.globalFilter, () => onFilterChanged?.({ type: 'filterChanged', api }))
  useChangeEvent(
    pagination ? `${dataGrid.state.pagination.pageIndex}:${dataGrid.state.pagination.pageSize}` : '',
    () => onPaginationChanged?.({ type: 'paginationChanged', api }),
  )

  const columnEvents = useRef({
    onColumnResized,
    onColumnMoved,
    onColumnVisible,
    onColumnPinned,
    onColumnRowGroupChanged,
    onColumnValueChanged,
  })
  columnEvents.current = {
    onColumnResized,
    onColumnMoved,
    onColumnVisible,
    onColumnPinned,
    onColumnRowGroupChanged,
    onColumnValueChanged,
  }
  const onGroupOpened = useRef(onColumnGroupOpened)
  onGroupOpened.current = onColumnGroupOpened
  const lastOpenGroups = useRef(openGroups)
  useEffect(() => {
    const prev = lastOpenGroups.current
    lastOpenGroups.current = openGroups
    const source = groupSource.current ?? 'ui'
    groupSource.current = null
    if (source === 'api') {
      // The columns this group shows or hides change next, from the api too.
      columnSource.current = 'api'
      window.setTimeout(() => {
        columnSource.current = null
      }, 0)
    }
    const columnGroups = Object.entries(openGroups)
      .filter(([groupId, open]) => groupId in prev && prev[groupId] !== open)
      .map(([groupId, open]) => ({ groupId, open }))
    if (columnGroups.length > 0) onGroupOpened.current?.({ type: 'columnGroupOpened', columnGroups, source, api })
  }, [openGroups, api])

  const lastColumns = useRef<ColumnState[] | null>(null)
  const lastResizing = useRef<false | string>(false)
  const resizing = dataGrid.state.columnResizing.isResizingColumn
  // Every column event comes from comparing getColumnState before and after a render.
  useEffect(() => {
    const next = api.getColumnState()
    const prev = lastColumns.current
    const wasResizing = lastResizing.current
    const fromApi = columnSource.current === 'api'
    lastColumns.current = next
    lastResizing.current = resizing
    columnSource.current = null
    if (!prev) return
    const before = new Map(prev.map((state, index) => [state.colId, { state, index }]))
    const changed = (differs: (old: ColumnState, now: ColumnState, oldIndex: number, index: number) => boolean) =>
      next.filter((now, index) => {
        const old = before.get(now.colId)
        return old ? differs(old.state, now, old.index, index) : false
      })
    const on = columnEvents.current
    const source = fromApi ? 'api' : 'ui'

    const resized = changed((old, now) => old.width !== now.width)
    if (resized.length > 0 || (wasResizing && !resizing)) {
      on.onColumnResized?.({
        type: 'columnResized',
        columns: resized.length > 0 ? resized : next.filter((state) => state.colId === wasResizing),
        finished: !resizing,
        source: resizing || wasResizing ? 'ui' : fromApi ? 'api' : 'flex',
        api,
      })
    }
    const moved = changed((_old, _now, oldIndex, index) => oldIndex !== index)
    if (moved.length > 0) on.onColumnMoved?.({ type: 'columnMoved', columns: moved, source, api })
    const shown = changed((old, now) => old.hide !== now.hide)
    if (shown.length > 0) on.onColumnVisible?.({ type: 'columnVisible', columns: shown, source, api })
    const pinned = changed((old, now) => old.pinned !== now.pinned)
    if (pinned.length > 0) on.onColumnPinned?.({ type: 'columnPinned', columns: pinned, source, api })
    if (changed((old, now) => old.rowGroupIndex !== now.rowGroupIndex).length > 0) {
      on.onColumnRowGroupChanged?.({
        type: 'columnRowGroupChanged',
        columns: next.filter((state) => state.rowGroup).sort((a, b) => a.rowGroupIndex! - b.rowGroupIndex!),
        source,
        api,
      })
    }
    const valued = changed((old, now) => old.aggFunc !== now.aggFunc)
    if (valued.length > 0) on.onColumnValueChanged?.({ type: 'columnValueChanged', columns: valued, source, api })
  }, [
    api,
    prepared,
    resizing,
    dataGrid.state.columnSizing,
    dataGrid.state.columnOrder,
    dataGrid.state.columnVisibility,
    dataGrid.state.columnPinning,
    dataGrid.state.grouping,
  ])

  const ready = useRef(false)
  useEffect(() => {
    if (ready.current) return
    ready.current = true
    onGridReady?.({ type: 'gridReady', api })
  }, [api, onGridReady])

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
  // 0 idle, 1 button down, 2 the pointer reached another cell. A drag still clicks the row.
  const cellGesture = useRef(0)
  useEffect(() => () => window.clearTimeout(flashTimer.current), [])
  function flash(cells: string[], rows: string[]) {
    window.clearTimeout(flashTimer.current)
    setCopied(null)
    flashTimer.current = window.setTimeout(() => {
      setCopied({ cells: new Set(cells), rows: new Set(rows) })
      flashTimer.current = window.setTimeout(() => setCopied(null), 700)
    }, 0)
  }
  const columnSeparator = clipboard?.columnSeparator ?? '\t'
  const rowSeparator = clipboard?.rowSeparator ?? '\n'
  const groupedHeaders = dataGrid.state.grouping.length > 0
  function copyCells(clickedText: string, clickedId: string, withHeaders: boolean) {
    const selected = selectCells ? selectedCells(dataGrid) : []
    const cells = selected.length > 0 ? selected : cellById(dataGrid, clickedId)
    if (cells.length === 0) {
      copyText(clickedText)
      flash([clickedId], [])
      return
    }
    copyText(gridText(cellLines(cells), rootRef.current, columnSeparator, rowSeparator, withHeaders, groupedHeaders))
    flash(cells.map((cell) => cell.id), [])
  }
  function copyRows(clickedText: string, clickedId: string, withHeaders: boolean) {
    const selected = rowSelection ? selectedDataRows(dataGrid) : []
    const rows = selected.length > 0 ? selected : rowById(dataGrid, clickedId)
    if (rows.length === 0) {
      copyText(clickedText)
      flash([], [clickedId])
      return
    }
    const lines = rows.map((row) => row.getVisibleCells())
    copyText(gridText(lines, rootRef.current, columnSeparator, rowSeparator, withHeaders, groupedHeaders))
    flash([], rows.map((row) => row.id))
  }
  function onRootKeyDown(event: ReactKeyboardEvent) {
    if (event.key !== 'c' || !(event.metaKey || event.ctrlKey)) return
    const target = event.target
    if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return
    if (selectCells && dataGrid.getSelectedCellCount() > 0) {
      event.preventDefault()
      copyCells('', '', false)
      return
    }
    if (!rowSelection) return
    if (selectedDataRows(dataGrid).length === 0) return
    event.preventDefault()
    copyRows('', '', false)
  }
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
  // Flex set by applyColumnState, ahead of the column defs.
  const flexSet = useRef<Record<string, number>>({})
  const flexSignature = Object.entries(prepared.flex)
    .map(([id, flex]) => `${id}:${flex}`)
    .join('|')
  const flexSignatureRef = useRef(flexSignature)
  if (flexSignatureRef.current !== flexSignature) {
    flexSignatureRef.current = flexSignature
    flexOff.current = new Set()
    flexSet.current = {}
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
        flex: flexOff.current.has(column.id) ? undefined : (flexSet.current[column.id] ?? prepared.flex[column.id]),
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
  }, [flexSignature, dataGrid.state.columnSizing, dataGrid.state.columnVisibility, dataGrid.state.columnPinning, height])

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

  const groupingKey = dataGrid.state.grouping.join('\0')
  useEffect(() => {
    const show = dataGrid.state.grouping.length > 0
    const visible = dataGrid.getColumn(AUTO_GROUP_COLUMN_ID)?.getIsVisible() ?? false
    if (visible === show) return
    // enableHiding is false, so toggleVisibility ignores this column.
    dataGrid.setColumnVisibility((old) => ({ ...old, [AUTO_GROUP_COLUMN_ID]: show }))
  }, [groupingKey, dataGrid])

  const { pageIndex, pageSize } = dataGrid.state.pagination
  // A height grid holds every row. The DOM only draws the ones in view.
  const virtual = height != null && !pagination && !suppressRowVirtualization
  useEffect(() => {
    if (pagination) return
    const size = height != null ? 1_000_000 : 1000
    if (tableRef.current.state.pagination.pageSize !== size) tableRef.current.setPageSize(size)
  }, [pagination, height])

  const centerRows = dataGrid.getCenterRows()
  const topCount = dataGrid.getTopRows().length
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
    const visible = dataGrid.getVisibleLeafColumns().map((column) => column.id)
    const from = visible.indexOf(columnId)
    const neighborId = visible[from + direction]
    if (!neighborId) return

    const order = dataGrid.getAllLeafColumns().map((column) => column.id)
    const next = order.filter((id) => id !== columnId)
    const neighborIndex = next.indexOf(neighborId)
    next.splice(direction < 0 ? neighborIndex : neighborIndex + 1, 0, columnId)
    dataGrid.setColumnOrder(next)
  }

  function selectFromClick(event: MouseEvent<HTMLTableRowElement>, row: Row<ShunyaFeatures, TData>) {
    if (!rowSelection || !row.getCanSelect()) return
    const ordered = dataGrid.getRowsInDisplayOrder()
    const result = selectionFromRowClick({
      mode: rowSelection.mode,
      enableClickSelection: rowSelection.enableClickSelection,
      enableSelectionWithoutKeys: rowSelection.enableSelectionWithoutKeys,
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

  const width = dataGrid.getTotalSize()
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
  const leafCount = dataGrid.getVisibleLeafColumns().length
  const floatingRow = dataGrid.getVisibleLeafColumns().some(hasFloatingFilter)
  // shortcut: group total rows are skipped while rows are windowed.
  const listed = virtual
    ? shownCenter.map((row) => ({ key: row.id, row }))
    : withGroupTotals(shownCenter, groupTotalRow)
  const leafTotal = dataGrid.getPreGroupedRowModel().rows.length
  const showGrand = grandTotalRow != null && (alwaysShowGrandTotalRow || leafTotal > 0)
  const grandTop = showGrand && (grandTotalRow === 'top' || grandTotalRow === 'pinnedTop')
  const grandPinned = grandTotalRow === 'pinnedTop' || grandTotalRow === 'pinnedBottom'
  const bodyRows = [
    ...dataGrid.getTopRows().map((row) => ({ key: row.id, row })),
    ...(padTop > 0 ? [{ key: 'pad-top', pad: padTop }] : []),
    ...(showGrand && grandTotalRow === 'top' ? [{ key: 'grand-total', grand: true as const }] : []),
    ...listed,
    ...(showGrand && grandTotalRow === 'bottom' ? [{ key: 'grand-total', grand: true as const }] : []),
    ...(padBottom > 0 ? [{ key: 'pad-bottom', pad: padBottom }] : []),
    ...dataGrid.getBottomRows().map((row) => ({ key: row.id, row })),
  ]

  function totalLabel(level: number, value: unknown) {
    return totalValueGetter ? totalValueGetter({ level, value }) : 'Total'
  }

  function totalCells(source: 'grand' | Row<ShunyaFeatures, TData>) {
    return dataGrid.getVisibleLeafColumns().map((column) => {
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
          className={['st-tf', pinClass(pinned), numClass(column), alignClass(column, 'cellAlign')].filter(Boolean).join(' ')}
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

  const columnCols = (
    <colgroup>
      {dataGrid.getVisibleLeafColumns().map((column) => (
        <col key={column.id} style={{ width: column.getSize() }} />
      ))}
    </colgroup>
  )

  const grandRow = (top: boolean) => (
    <div className="st-foot" ref={footRef}>
      <table className="st-data-grid" style={{ width }}>
        {columnCols}
        <tbody>
          <tr className={top ? 'st-grand-total st-grand-total-top' : 'st-grand-total'}>{totalCells('grand')}</tr>
        </tbody>
      </table>
    </div>
  )

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onKeyDown={onRootKeyDown}
      className={`st-root${height != null ? ' st-fixed' : ''}${virtual ? ' st-virtual' : ''}`}
      style={{ ...themeStyle(theme), ...(height != null ? { height } : null) }}
    >
      {quickFilter || columnPanel || dataGrid.state.grouping.length > 0 ? (
        <div className="st-bar">
          {quickFilter ? <GlobalFilter dataGrid={dataGrid} /> : null}
          {columnPanel ? <ColumnVisibility dataGrid={dataGrid} /> : null}
          {dataGrid.state.grouping.map((id) => {
            const column = dataGrid.getColumn(id)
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
        <table className="st-data-grid" style={{ width }}>
          {columnCols}
          <thead>
            {dataGrid.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  if (header.rowSpan === 0) return null
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  const pinned = header.column.getIsPinned()
                  const group = header.column.columns.length > 0
                  const expandable = prepared.expandableGroups.includes(header.column.id)
                  const open = openGroups[header.column.id] === true

                  return (
                    <th
                      key={header.id}
                      colSpan={header.colSpan}
                      rowSpan={header.rowSpan}
                      className={[
                        'st-th',
                        group ? 'st-th-group' : '',
                        header.rowSpan > 1 ? 'st-th-tall' : '',
                        pinClass(pinned),
                        numClass(header.column),
                        alignClass(header.column, 'headerAlign'),
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={{
                        ...(group ? {} : { width: header.column.getSize() }),
                        ...(pinned === 'start'
                          ? pinOffset(header.column.getStart('start'))
                          : pinned === 'end'
                            ? pinOffset(header.column.getAfter('end'))
                            : null),
                      }}
                    >
                      {group ? (
                        <div className="st-header-top">
                          {expandable ? (
                            <button
                              type="button"
                              className="st-expand st-col-group"
                              aria-expanded={open}
                              onClick={() =>
                                setOpenGroups((current) => ({
                                  ...current,
                                  [header.column.id]: !current[header.column.id],
                                }))
                              }
                            >
                              <span className={open ? 'st-chevron st-chevron-open' : 'st-chevron'} />
                              {typeof header.column.columnDef.header === 'string' ? header.column.columnDef.header : null}
                            </button>
                          ) : (
                            <div className="st-sort">
                              {typeof header.column.columnDef.header === 'string' ? header.column.columnDef.header : null}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="st-header-top">
                            <div
                              onClick={header.column.getToggleSortingHandler()}
                              className={canSort ? 'st-sort st-sort-active' : 'st-sort'}
                            >
                              {shownHeader(header.column, dataGrid.state.grouping.length > 0) ?? (
                                <dataGrid.FlexRender header={header} />
                              )}
                              {sortIndicator(sorted)}
                            </div>
                            <div className="st-header-icons">
                              <ColumnFilter column={header.column} />
                              <ColumnMenu column={header.column} dataGrid={dataGrid} onMove={moveColumn} />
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
            {floatingRow ? (
              <tr className="st-floating-row">
                {dataGrid.getVisibleLeafColumns().map((column) => {
                  const pinned = column.getIsPinned()
                  return (
                    <th
                      key={column.id}
                      className={['st-th', 'st-th-floating', pinClass(pinned)].filter(Boolean).join(' ')}
                      style={{
                        width: column.getSize(),
                        ...(pinned === 'start'
                          ? pinOffset(column.getStart('start'))
                          : pinned === 'end'
                            ? pinOffset(column.getAfter('end'))
                            : null),
                      }}
                    >
                      {hasFloatingFilter(column) ? <FloatingFilter column={column} /> : null}
                    </th>
                  )
                })}
              </tr>
            ) : null}
          </thead>
        </table>
      </div>
      {showGrand && grandPinned && grandTop ? grandRow(true) : null}
      <div className="st-scroll" ref={scrollRef} onScroll={() => syncRef.current()}>
        <table className="st-data-grid" style={{ width }}>
          {columnCols}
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
                const wideData = rowDataOf(row)
                const wide = !row.getIsGrouped() && isFullWidthRow?.({ data: wideData }) === true
                const wideRender =
                  typeof fullWidthCellRenderer === 'string' ? components?.[fullWidthCellRenderer] : fullWidthCellRenderer
                const wideIndex = row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index
                return (
                  <tr
                    key={item.key}
                    data-row={row.id}
                    className={[
                      pinClass(pinned),
                      row.getIsGrouped() ? 'st-group-row' : '',
                      copied?.rows.has(row.id) ? 'st-copied' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={
                      pinned === 'top' || pinned === 'bottom'
                        ? pinOffset(row.getPinnedIndex() * PINNED_ROW_HEIGHT)
                        : undefined
                    }
                    onClick={(event) => {
                      if (cellGesture.current === 2) {
                        cellGesture.current = 0
                        return
                      }
                      const suppressed = rowClickSuppressed(event, row, visibleCells)
                      if (!suppressed) selectFromClick(event, row)
                      onRowClicked?.({
                        type: 'rowClicked',
                        data: rowDataOf(row),
                        rowIndex: row.index,
                        event,
                        isEventHandlingSuppressed: suppressed,
                      })
                    }}
                    onDoubleClick={(event) =>
                      onRowDoubleClicked?.({
                        type: 'rowDoubleClicked',
                        data: rowDataOf(row),
                        rowIndex: row.index,
                        event,
                        isEventHandlingSuppressed: rowClickSuppressed(event, row, visibleCells),
                      })
                    }
                  >
                    {wide ? (
                      <td colSpan={visibleCells.length || 1} className="st-td st-full-width">
                        {wideRender ? (
                          <CustomCell
                            render={wideRender}
                            onDragEnd={onRowDragEnd}
                            params={{
                              value: undefined,
                              valueFormatted: null,
                              data: wideData,
                              node: {
                                id: row.id,
                                data: wideData,
                                rowIndex: wideIndex,
                                isSelected: () => row.getIsSelected(),
                                setSelected: (selected) => row.toggleSelected(selected),
                              },
                              colDef: {} as ColDef<TData>,
                              api,
                              context,
                              column: { id: 'full-width' },
                              pinned: null,
                              fullWidth: true,
                              getValue: () => undefined,
                              setValue: (next) => {
                                const result = applyCellWrite({
                                  data: wideData,
                                  field: undefined,
                                  oldValue: undefined,
                                  newValue: next,
                                  colDef: {} as ColDef<TData>,
                                })
                                if (!result.changed) return
                                onCellValueChanged?.({
                                  type: 'cellValueChanged',
                                  data: wideData,
                                  field: undefined,
                                  colId: 'full-width',
                                  oldValue: result.oldValue,
                                  newValue: next,
                                  rowIndex: row.index,
                                })
                              },
                              formatValue: (next) => (next == null ? '' : String(next)),
                            }}
                          />
                        ) : null}
                      </td>
                    ) : visibleCells.map((cell) => {
                      const columnPinned = cell.column.getIsPinned()
                      const editInfo = columnEdit<TData>(cell.column)
                      const canEdit = editInfo.editable === true && !row.getIsGrouped()
                      const editingThis = editing?.rowId === row.id && editing.colId === cell.column.id
                      const opensOnClick = editInfo.singleClickEdit ?? singleClickEdit
                      const hideAgg =
                        !groupSuppressBlankHeader &&
                        row.getIsGrouped() &&
                        groupTotalPlace(row, groupTotalRow) != null &&
                        cell.column.id !== AUTO_GROUP_COLUMN_ID
                      function keepEdit(next: unknown) {
                        const data = rowDataOf(row)
                        const oldValue = cell.getValue()
                        if (!Object.is(oldValue, next) && data && editInfo.field) {
                          ;(data as Record<string, unknown>)[editInfo.field] = next
                        }
                        setEditing(null)
                        if (Object.is(oldValue, next)) return
                        onCellValueChanged?.({
                          type: 'cellValueChanged',
                          data,
                          field: editInfo.field,
                          colId: cell.column.id,
                          oldValue,
                          newValue: next,
                          rowIndex: row.index,
                        })
                      }
                      function pressedControl(target: EventTarget | null) {
                        return target instanceof Element && Boolean(target.closest('input, textarea, button, select, a'))
                      }
                      const rowData = rowDataOf(row)
                      function blocksMouse() {
                        return suppressesMouse(cell.column, cell.getValue(), rowData)
                      }
                      return (
                        <td
                          key={cell.id}
                          data-cell={cell.id}
                          onMouseDown={(event) => {
                            if (event.button !== 0) return
                            if (blocksMouse()) return
                            const target = event.target
                            if (target instanceof Element && target.closest('input, textarea, button, select, a')) return
                            rootRef.current?.focus({ preventScroll: true })
                            if (!(selectCells && cell.getCanSelect())) return
                            cellGesture.current = 1
                            cell.getSelectionStartHandler()(event)
                            const up = () => {
                              document.removeEventListener('mouseup', up)
                              if (cellGesture.current === 2) {
                                window.setTimeout(() => {
                                  cellGesture.current = 0
                                }, 0)
                                return
                              }
                              cellGesture.current = 0
                            }
                            document.addEventListener('mouseup', up)
                          }}
                          onMouseEnter={
                            selectCells && cell.getCanSelect()
                              ? (event) => {
                                  if (rangeCells && cellGesture.current === 1) cellGesture.current = 2
                                  cell.getSelectionExtendHandler()(event)
                                }
                              : undefined
                          }
                          onClick={(event) => {
                            if (blocksMouse()) return
                            if (!canEdit || !opensOnClick || pressedControl(event.target)) return
                            setEditing({ rowId: row.id, colId: cell.column.id })
                          }}
                          onDoubleClick={(event) => {
                            if (blocksMouse()) return
                            if (!canEdit || opensOnClick || pressedControl(event.target)) return
                            setEditing({ rowId: row.id, colId: cell.column.id })
                          }}
                          onContextMenu={(event) => {
                            event.preventDefault()
                            const entries = contextMenuItems ?? defaultContextMenu
                            if (entries.length === 0) return
                            const value = cell.getValue()
                            const rowEl = event.currentTarget.parentElement
                            setMenu({
                              x: event.clientX,
                              y: event.clientY,
                              cellId: cell.id,
                              rowId: row.id,
                              cell: {
                                data: rowDataOf(row),
                                rowIndex: row.index,
                                colId: cell.column.id,
                                value,
                              },
                              cellText: shownText(event.currentTarget, value),
                              rowText: visibleCells
                                .flatMap((item, index) => {
                                  if (item.column.id === SELECTION_COLUMN_ID) return []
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
                            alignClass(cell.column, 'cellAlign'),
                            selected ? 'st-row-selected' : '',
                            selectCells && cell.getIsSelected() ? 'st-cell-selected' : '',
                            copied?.cells.has(cell.id) ? 'st-copied' : '',
                            canEdit ? 'st-editable' : '',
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
                          {hideAgg ? null : editingThis ? (
                            editInfo.cellEditor ? (
                              <CustomCellEditor
                                editor={editInfo.cellEditor}
                                value={cell.getValue()}
                                data={rowDataOf(row)}
                                onCommit={keepEdit}
                                onCancel={() => setEditing(null)}
                              />
                            ) : (
                              <TextCellEditor
                                value={cell.getValue()}
                                number={editInfo.number === true}
                                onCommit={keepEdit}
                                onCancel={() => setEditing(null)}
                              />
                            )
                          ) : (
                            <dataGrid.FlexRender cell={cell} />
                          )}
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
                onClick={() => dataGrid.previousPage()}
                disabled={!dataGrid.getCanPreviousPage()}
                className="st-button"
              >
                Prev
              </button>
              <span>
                Page {pageIndex + 1} of {dataGrid.getPageCount()}
              </span>
              <button
                type="button"
                onClick={() => dataGrid.nextPage()}
                disabled={!dataGrid.getCanNextPage()}
                className="st-button"
              >
                Next
              </button>
              <label className="st-page-size">
                Rows per page
                <select
                  value={pageSize}
                  onChange={(event) => dataGrid.setPageSize(Number(event.target.value))}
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
          {selectCells ? <span>{dataGrid.getSelectedCellCount()} cells selected</span> : null}
        </div>
      ) : null}
      {menu ? (
        <CellContextMenu
          key={`${menu.x}:${menu.y}:${menu.cell.rowIndex}:${menu.cell.colId}`}
          menu={menu}
          items={contextMenuItems ?? defaultContextMenu}
          cellCount={selectCells ? dataGrid.getSelectedCellCount() : 0}
          rowCount={rowSelection ? selectedDataRows(dataGrid).length : 0}
          onClose={() => setMenu(null)}
          onPick={(item) => {
            if (item === 'copyCell') copyCells(menu.cellText, menu.cellId, false)
            else if (item === 'copyCellWithHeaders') copyCells(menu.cellText, menu.cellId, true)
            else if (item === 'copyRow') copyRows(menu.rowText, menu.rowId, false)
            else if (item === 'copyRowWithHeaders') copyRows(menu.rowText, menu.rowId, true)
            else item.action(menu.cell)
          }}
        />
      ) : null}
    </div>
  )
}

type OpenMenu<TData extends RowData> = {
  x: number
  y: number
  cellId: string
  rowId: string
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

function menuItemName<TData extends RowData>(item: ContextMenuEntry<TData>, cellCount: number, rowCount: number) {
  if (item === 'copyCell') return cellCount > 1 ? 'Copy cells' : 'Copy cell'
  if (item === 'copyCellWithHeaders') return cellCount > 1 ? 'Copy cells with headers' : 'Copy cell with headers'
  if (item === 'copyRow') return rowCount > 1 ? 'Copy rows' : 'Copy row'
  if (item === 'copyRowWithHeaders') return rowCount > 1 ? 'Copy rows with headers' : 'Copy row with headers'
  return item.name
}

type CopyableCell = {
  id: string
  row: { id: string }
  column: { id: string; columnDef: { header?: unknown; aggregationFn?: unknown; cellDataType?: string } }
  getValue: () => unknown
}
type CopyableRow = { id: string; getIsSelected: () => boolean; getVisibleCells: () => CopyableCell[] }

function selectedCells(dataGrid: {
  getSelectedCellIds: () => string[]
  getFilteredRowModel: () => { flatRows: CopyableRow[] }
}) {
  const ids = new Set(dataGrid.getSelectedCellIds())
  const cells: CopyableCell[] = []
  if (ids.size === 0) return cells
  for (const row of dataGrid.getFilteredRowModel().flatRows) {
    for (const cell of row.getVisibleCells()) {
      if (ids.has(cell.id)) cells.push(cell)
    }
  }
  return cells
}

function selectedDataRows(dataGrid: { getFilteredRowModel: () => { flatRows: CopyableRow[] } }) {
  return dataGrid.getFilteredRowModel().flatRows.filter((row) => row.getIsSelected())
}

function displayOf(root: HTMLElement | null, cell: CopyableCell) {
  const el = root?.querySelector(`[data-cell="${CSS.escape(cell.id)}"]`)
  // shortcut: a cell that is not on screen has no element, so this copies the raw value.
  if (el instanceof HTMLElement) return shownText(el, cell.getValue())
  return textOf(cell.getValue())
}

function cellById(
  dataGrid: { getFilteredRowModel: () => { flatRows: CopyableRow[] } },
  id: string,
) {
  for (const row of dataGrid.getFilteredRowModel().flatRows) {
    for (const cell of row.getVisibleCells()) {
      if (cell.id === id) return [cell]
    }
  }
  return []
}

function rowById(
  dataGrid: { getFilteredRowModel: () => { flatRows: CopyableRow[] } },
  id: string,
) {
  const row = dataGrid.getFilteredRowModel().flatRows.find((item) => item.id === id)
  return row ? [row] : []
}

function cellLines(cells: CopyableCell[]) {
  let rowId = ''
  const lines: CopyableCell[][] = []
  for (const cell of cells) {
    if (cell.row.id !== rowId) {
      lines.push([])
      rowId = cell.row.id
    }
    lines[lines.length - 1]!.push(cell)
  }
  return lines
}

function gridText(
  lines: CopyableCell[][],
  root: HTMLElement | null,
  columnSeparator: string,
  rowSeparator: string,
  withHeaders: boolean,
  grouped: boolean,
) {
  lines = lines.map((line) => line.filter((cell) => cell.column.id !== SELECTION_COLUMN_ID))
  const values = lines.map((line) => line.map((cell) => displayOf(root, cell)))
  // shortcut: a value that contains the separator is not quoted. Quote it when a paste target needs real CSV.
  if (withHeaders && lines[0]) {
    values.unshift(lines[0].map((cell) => shownHeader(cell.column, grouped) ?? cell.column.id))
  }
  return values.map((line) => line.join(columnSeparator)).join(rowSeparator)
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
  cellCount,
  rowCount,
  onClose,
  onPick,
}: {
  menu: OpenMenu<TData>
  items: readonly ContextMenuEntry<TData>[]
  cellCount: number
  rowCount: number
  onClose: () => void
  onPick: (item: ContextMenuEntry<TData>) => void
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
          key={`${menuItemName(item, cellCount, rowCount)}:${index}`}
          type="button"
          role="menuitem"
          onClick={() => choose(() => onPick(item))}
        >
          {menuItemName(item, cellCount, rowCount)}
        </button>
      ))}
    </div>
  )
}

function rowsForMode<TData extends RowData>(
  dataGrid: {
    getRowModel: () => { rows: Row<ShunyaFeatures, TData>[] }
    getFilteredRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] }
    getCoreRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] }
  },
  mode: SelectAllMode,
) {
  if (mode === 'currentPage') return dataGrid.getRowModel().rows
  if (mode === 'filtered') return dataGrid.getFilteredRowModel().flatRows
  return dataGrid.getCoreRowModel().flatRows
}

function TextCellEditor({
  value,
  number,
  onCommit,
  onCancel,
}: {
  value: unknown
  number: boolean
  onCommit: (value: unknown) => void
  onCancel: () => void
}) {
  const cancel = useRef(false)
  return (
    <input
      className="st-edit"
      type={number ? 'number' : 'text'}
      aria-label="Edit cell"
      autoFocus
      defaultValue={value == null ? '' : String(value)}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onBlur={(event) => {
        if (cancel.current) return
        onCommit(number ? readNumber(event.target.value) : event.target.value)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          cancel.current = true
          onCancel()
          return
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
    />
  )
}

function CustomCellEditor<TData>({
  editor,
  value,
  data,
  onCommit,
  onCancel,
}: {
  editor: (params: CellEditorParams<TData>) => ReactNode
  value: unknown
  data: TData | undefined
  onCommit: (value: unknown) => void
  onCancel: () => void
}) {
  const draft = useRef(value)
  const cancel = useRef(false)
  const [, setDraft] = useState(value)
  return (
    <div
      className="st-editor"
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onBlur={(event) => {
        if (cancel.current) return
        if (event.currentTarget.contains(event.relatedTarget as Node)) return
        // shortcut: a popup rendered outside this cell blurs the editor and commits. Keep the popup inside the cell, or call stopEditing from the control.
        onCommit(draft.current)
      }}
    >
      {editor({
        value: draft.current,
        data,
        onValueChange: (next) => {
          draft.current = next
          setDraft(next)
        },
        stopEditing: (cancelled) => {
          if (cancelled) {
            cancel.current = true
            onCancel()
            return
          }
          onCommit(draft.current)
        },
      })}
    </div>
  )
}
