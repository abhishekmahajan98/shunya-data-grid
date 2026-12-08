/// <reference path="../css.d.ts" />
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  Fragment,
  type CSSProperties,
  type ReactNode,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import baseCss from '../styles.css?inline'
import type { Column, Row, RowData } from '@tanstack/react-table'
import {
  applyCellWrite,
  classesOf,
  columnMeta,
  createColumns,
  CustomCell,
  isEditable,
  resolveDataTypes,
  shareColumnWidths,
  textOf,
  type AggFunc,
  type CellEditor,
  type CellProbe,
  type CellRenderer,
  type CellRuntime,
  type CellValueCommit,
  type ClassRules,
  type ColDef,
  type RowClassParams,
  type ColumnInput,
  type RowClickedEvent,
  type RowDragEndEvent,
  type SortDirection,
} from '../columnDefs'
import { joinCells, splitCells } from '../clipboard'
import { toFilterModel, type DataTypeDefinitions, type FilterType } from '../dataTypes'
import { useShunyaDataGrid } from '../create-shunya-data-grid'
import type { ShunyaFeatures } from '../features'
import { toRowNode } from '../rowNode'
import {
  changedSelectionIds,
  selectionFromRowClick,
  type CellChangeSource,
  type CellEditingStartedEvent,
  type CellEditingStoppedEvent,
  type CellEditRequestEvent,
  type CellPosition,
  type ClipboardCopyParams,
  type CutEndEvent,
  type CutStartEvent,
  type PasteEndEvent,
  type PasteStartEvent,
  type RowEditingStartedEvent,
  type RowEditingStoppedEvent,
  type RowGroupOpenedEvent,
  type RowValueChangedEvent,
  type ColumnGroupOpenedEvent,
  type ColumnMovedEvent,
  type ColumnPinnedEvent,
  type ColumnResizedEvent,
  type ColumnRowGroupChangedEvent,
  type ColumnState,
  type ColumnValueChangedEvent,
  type ColumnVisibleEvent,
  type FilterChangedEvent,
  type FilterModel,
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
import {
  AUTO_GROUP_COLUMN_ID,
  autoGroupLevelColumn,
  createAutoGroupColumn,
  GroupCell,
  isAutoGroupColumn,
} from './AutoGroupColumn'
import { CellEditorHost, editorComponent, typedStart } from './CellEditors'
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

/** Fired after a cell is written. The row object already has the new value when `field` is set. */
export type CellValueChangedEvent<TData> = {
  type: 'cellValueChanged'
  data: TData | undefined
  field: string | undefined
  colId: string
  oldValue: unknown
  newValue: unknown
  rowIndex: number
  node: RowNode<TData>
  source: CellChangeSource
  api: ShunyaGridApi<TData>
}

/** A cell on its way to or from the clipboard. */
export type ClipboardCellParams<TData> = {
  value: unknown
  node: RowNode<TData>
  column: { id: string; field?: string }
  colDef: ColDef<TData>
  api: ShunyaGridApi<TData>
  context: unknown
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
  /** As many rows per page as fit in `height`. Hides the page size list. */
  paginationAutoPageSize?: boolean
  /** The page size list. `false` hides it. Defaults to 20, 50, and 100, plus `paginationPageSize`. */
  paginationPageSizeSelector?: number[] | boolean
  /** Hides the built-in page controls, so you can draw your own with the api and `onPaginationChanged`. */
  suppressPaginationPanel?: boolean
  /** The order a header click steps through. Defaults to `['asc', 'desc', null]`. */
  sortingOrder?: SortDirection[]
  /**
   * How grouped rows show. `singleColumn`, the default, puts every level in one group column.
   * `multipleColumns` gives each level a column. `groupRows` draws each group as a row across the grid.
   * `custom` adds no group column: give a column `showRowGroup`.
   */
  groupDisplayType?: 'singleColumn' | 'multipleColumns' | 'groupRows' | 'custom'
  /**
   * The group column: `headerName`, `width`, `minWidth`, `maxWidth`, `resizable`, `pinned`,
   * `field` to show on data rows, and `cellRendererParams: { suppressCount }`.
   */
  autoGroupColumnDef?: Partial<ColDef<TData>>
  /** How many levels of groups start open. -1 opens all of them. Defaults to 0. */
  groupDefaultExpanded?: number
  /** Decides whether each group starts open. Wins over `groupDefaultExpanded`. */
  isGroupOpenByDefault?: (params: { key: unknown; level: number; field: string | undefined; rowNode: RowNode<TData> }) => boolean
  /**
   * A bar above the grid listing the grouped columns. Drag a header into it to group, drag
   * chips to reorder, and press × to ungroup. Defaults to `'onlyWhenGrouping'`.
   */
  rowGroupPanelShow?: 'always' | 'onlyWhenGrouping' | 'never'
  /** For `groupRows`: `suppressCount` hides the row count. */
  groupRowRendererParams?: { suppressCount?: boolean }
  onRowGroupOpened?: (event: RowGroupOpenedEvent<TData>) => void
  /** Height of the grid. A number is pixels. A string is a CSS length, such as '40vh'. The header stays put and the rows scroll. Omit it and the grid grows with the rows. */
  height?: number | string
  /** Draw every row. A grid with `height` otherwise draws only the rows in view. */
  suppressRowVirtualization?: boolean
  /** Search box above the grid. */
  quickFilter?: boolean
  /** The quick filter's text. Set it to search from your own input. The search box shows it and can still change it. */
  quickFilterText?: string
  /**
   * Splits the quick filter text into parts. Defaults to splitting on spaces.
   * The text arrives lowercase.
   */
  quickFilterParser?: (quickFilter: string) => string[]
  /**
   * Decides whether a row matches. `rowText` is the row's columns joined by new lines, lowercase.
   * Defaults to every part appearing in `rowText`.
   */
  quickFilterMatcher?: (quickFilterParts: string[], rowText: string) => boolean
  /** Hidden columns are searched too. */
  includeHiddenColumnsInQuickFilter?: boolean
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
  /** Separators for copied and pasted cells. */
  clipboard?: ClipboardOptions
  /** Ctrl+C adds a line of column names. */
  copyHeadersToClipboard?: boolean
  /** Ctrl+C copies only selected cells, never selected rows. */
  suppressCopyRowsToClipboard?: boolean
  suppressClipboardPaste?: boolean
  suppressCutToClipboard?: boolean
  /** The text copied for one cell. Defaults to the shown value. */
  processCellForClipboard?: (params: ClipboardCellParams<TData>) => string
  /** The text copied for a header. */
  processHeaderForClipboard?: (params: { column: { id: string; field?: string }; colDef: ColDef<TData> | undefined }) => string
  /** The value pasted into one cell. Runs before `valueParser`. */
  processCellFromClipboard?: (params: ClipboardCellParams<TData>) => unknown
  /** Reshapes all pasted rows first. Return null to paste nothing. */
  processDataFromClipboard?: (params: { data: string[][] }) => string[][] | null
  /** Receives the copied text instead of the system clipboard. */
  sendToClipboard?: (params: { data: string }) => void
  onPasteStart?: (event: PasteStartEvent<TData>) => void
  onPasteEnd?: (event: PasteEndEvent<TData>) => void
  onCutStart?: (event: CutStartEvent<TData>) => void
  onCutEnd?: (event: CutEndEvent<TData>) => void
  /** One click opens an editor. A double-click opens it until this is set. A column's `singleClickEdit` wins. */
  singleClickEdit?: boolean
  /** Clicks open no editor. Enter, F2, typing, and the api still do. */
  suppressClickEdit?: boolean
  /** `'fullRow'` edits every editable cell of the row at once. Enter keeps them all. */
  editType?: 'fullRow'
  /** The grid writes nothing. Each change arrives as `onCellEditRequest` for you to apply to `rowData`. */
  readOnlyEdit?: boolean
  onCellEditRequest?: (event: CellEditRequestEvent<TData>) => void
  /** Ctrl+Z undoes edits, pastes, and cuts. Ctrl+Shift+Z or Ctrl+Y redoes them. */
  undoRedoCellEditing?: boolean
  /** How many changes undo remembers. Defaults to 10. */
  undoRedoCellEditingLimit?: number
  /** Enter after an edit moves to the cell below. */
  enterNavigatesVerticallyAfterEdit?: boolean
  onCellEditingStarted?: (event: CellEditingStartedEvent<TData>) => void
  onCellEditingStopped?: (event: CellEditingStoppedEvent<TData>) => void
  onRowEditingStarted?: (event: RowEditingStartedEvent<TData>) => void
  onRowEditingStopped?: (event: RowEditingStoppedEvent<TData>) => void
  onRowValueChanged?: (event: RowValueChangedEvent<TData>) => void
  /** Passed to every custom cell as `context`. */
  context?: unknown
  /** Named renderers and editors. A column sets `cellRenderer` or `cellEditor` to a key. */
  components?: Record<string, CellRenderer<TData> | CellEditor<TData>>
  /** How long a changed cell stays lit, in ms. 500 unless set. */
  cellFlashDuration?: number
  /** How long a lit cell takes to fade, in ms. 1000 unless set. */
  cellFadeDuration?: number
  /** Flashes values that changed because a filter changed, such as group totals. */
  allowShowChangeAfterFilter?: boolean
  /** Inline style on every row. */
  rowStyle?: CSSProperties
  /** Inline style per row. Merged over `rowStyle`. */
  getRowStyle?: (params: RowClassParams<TData>) => CSSProperties | null | undefined
  /** Class names on every row. */
  rowClass?: string | string[]
  /** Class names per row. Added to `rowClass`. */
  getRowClass?: (params: RowClassParams<TData>) => string | string[] | null | undefined
  /** Each class is on the row while its rule returns true. */
  rowClassRules?: ClassRules<RowClassParams<TData>>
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

function suppressesMouse<TData>(column: { columnDef: object }, value: unknown, data: TData | undefined) {
  const flag = columnMeta<TData>(column)?.colDef.suppressMouseEventHandling
  if (typeof flag === 'function') return flag({ value, data }) === true
  return flag === true
}

const defaultSortingOrder: SortDirection[] = ['asc', 'desc', null]

/** The next step of a header click from `current`. */
function nextSort(order: SortDirection[], current: SortDirection) {
  const steps = order.length > 0 ? order : defaultSortingOrder
  const at = steps.indexOf(current)
  return steps[(at + 1) % steps.length] ?? null
}

type EditSession = {
  rowId: string
  /** The cell the caret is in. */
  colId: string
  /** The cells being edited: one, or every editable cell of the row. */
  colIds: string[]
  startColId: string
  key: string | null
}

type CellChange = { rowId: string; colId: string; oldValue: unknown; newValue: unknown }

/** A printable key with no Ctrl or Command opens the editor with that key. */
function isTypingKey(event: ReactKeyboardEvent) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
}

function pressedInsideControl(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest('input, textarea, select, button, a[href], [contenteditable="true"]'))
  )
}

/** The editor a column gets when it names none. */
function defaultEditor(base: string | undefined) {
  if (base === 'number' || base === 'date' || base === 'dateString') return base
  if (base === 'boolean') return 'checkbox'
  return 'text'
}

function cellIdOf(cell: { rowId: string; colId: string }) {
  return `${cell.rowId}_${cell.colId}`
}

/** A value drawn in a flashing column, with the row data it came from. */
type ShownValue = { value: unknown; data: unknown }

/** Lights a cell, holds for `flash` ms, then fades over `fade` ms. */
function lightCell(cell: HTMLElement, flash: number, fade: number) {
  if (flash + fade <= 0 || typeof cell.animate !== 'function') return
  const color = getComputedStyle(cell).getPropertyValue('--_st-cell-flash-background-color').trim()
  const lit = `inset 0 0 0 999px ${color}`
  cell.animate(
    [{ boxShadow: lit }, { boxShadow: lit, offset: flash / (flash + fade) }, { boxShadow: 'inset 0 0 0 999px transparent' }],
    { duration: flash + fade },
  )
}

function forgetValues(row: object) {
  const cached = row as { _valuesCache?: object; _groupingValuesCache?: object }
  cached._valuesCache = Object.create(null)
  cached._groupingValuesCache = Object.create(null)
}

/** Drops some remembered values. `keep` stays, so a cell being edited still has its old value. */
function dropCached(row: object, columns: Set<string> | null, keep: ReadonlySet<string> | null) {
  if (!columns && (keep == null || keep.size === 0)) {
    forgetValues(row)
    return
  }
  const cache = (row as { _valuesCache?: Record<string, unknown> })._valuesCache
  if (!cache) return
  for (const id of columns ?? Object.keys(cache)) if (!keep?.has(id)) delete cache[id]
}

function readCell(row: { getValue: (id: string) => unknown }, colId: string) {
  try {
    return { ok: true as const, value: row.getValue(colId) }
  } catch {
    return { ok: false as const, value: undefined }
  }
}

function markedList(el: HTMLElement, marker: string, split: string) {
  return (el.getAttribute(marker) ?? '').split(split).filter(Boolean)
}

/** Replaces the classes this marker owns, and leaves the cell's own classes in place. */
function swapMarkedClasses(el: HTMLElement, marker: string, next: string) {
  for (const name of markedList(el, marker, ' ')) el.classList.remove(name)
  const names = next.split(' ').filter(Boolean)
  for (const name of names) el.classList.add(name)
  el.setAttribute(marker, names.join(' '))
}

function clearMarkedStyle(el: HTMLElement, marker: string) {
  const style = el.style as CSSStyleDeclaration & Record<string, string>
  for (const key of markedList(el, marker, ',')) style[key] = ''
}

function writeMarkedStyle(el: HTMLElement, marker: string, next: CSSProperties | null | undefined) {
  const style = el.style as CSSStyleDeclaration & Record<string, string>
  const keys: string[] = []
  for (const [key, value] of Object.entries(next ?? {})) {
    if (value == null || value === '' || typeof value === 'object') continue
    style[key] = String(value)
    keys.push(key)
  }
  el.setAttribute(marker, keys.join(','))
}

type SlotHandle = { refresh: () => void; remount: () => void }

type CellRefresh = {
  rowNodes?: { id: string }[]
  columns?: string[]
  force?: boolean
  suppressFlash?: boolean
  /** Mounts the cells fresh instead of drawing them again. */
  remount?: boolean
}

/**
 * Draws one cell. `refresh` draws it again from the current row value; `remount` starts it fresh.
 * The grid itself does not re-render.
 */
function CellSlot({
  cellId,
  slots,
  draw,
}: {
  cellId: string
  slots: { readonly current: Map<string, SlotHandle> }
  draw: () => ReactNode
}) {
  const drawRef = useRef(draw)
  drawRef.current = draw
  const [version, setVersion] = useState(0)
  const [mount, setMount] = useState(0)
  useLayoutEffect(() => {
    const handle: SlotHandle = {
      refresh: () => setVersion((n) => n + 1),
      remount: () => setMount((n) => n + 1),
    }
    slots.current.set(cellId, handle)
    return () => {
      if (slots.current.get(cellId) === handle) slots.current.delete(cellId)
    }
  }, [cellId, slots])
  void version
  return <Fragment key={mount}>{drawRef.current()}</Fragment>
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
  return isAutoGroupColumn(id) || id === SELECTION_COLUMN_ID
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

function rowDataOf<TData extends RowData>(row: Row<ShunyaFeatures, TData>) {
  return row.getIsGrouped() ? undefined : row.original
}

type GridTable<TData extends RowData> = {
  getCoreRowModel: () => { rowsById: Record<string, Row<ShunyaFeatures, TData>> }
  getPrePaginatedRowModel: () => { rowsById: Record<string, Row<ShunyaFeatures, TData>> }
  getGroupedRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] }
}

/** A data row or a group row by id, or undefined. */
function findRow<TData extends RowData>(dataGrid: GridTable<TData>, id: string) {
  return dataGrid.getPrePaginatedRowModel().rowsById[id] ?? dataGrid.getCoreRowModel().rowsById[id]
}

/** Every group row open, as a map, so one of them can then close. */
function allExpanded<TData extends RowData>(dataGrid: GridTable<TData>) {
  const open: Record<string, boolean> = {}
  for (const row of dataGrid.getGroupedRowModel().flatRows) if (row.getIsGrouped()) open[row.id] = true
  return open
}

/** Grid work the api calls into. Set on each render. */
type GridActions<TData extends RowData> = {
  focusedPosition: () => CellPosition | null
  focus: (cell: { rowId: string; colId: string }) => void
  startEdit: (row: Row<ShunyaFeatures, TData>, colId: string, key: string | null) => void
  stopEdit: (cancel: boolean, refocus: boolean) => void
  undo: () => void
  redo: () => void
  copy: (params: ClipboardCopyParams | undefined, what: 'any' | 'rows' | 'cells') => void
  cut: (source: 'clipboard' | 'api') => void
  paste: (text: string, source: 'clipboard' | 'api') => void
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
  paginationAutoPageSize = false,
  paginationPageSizeSelector = true,
  suppressPaginationPanel = false,
  sortingOrder = defaultSortingOrder,
  groupDisplayType = 'singleColumn',
  autoGroupColumnDef,
  groupDefaultExpanded = 0,
  isGroupOpenByDefault,
  rowGroupPanelShow = 'onlyWhenGrouping',
  groupRowRendererParams,
  onRowGroupOpened,
  height,
  suppressRowVirtualization = false,
  quickFilter = false,
  quickFilterText,
  quickFilterParser,
  quickFilterMatcher,
  includeHiddenColumnsInQuickFilter = false,
  columnPanel = false,
  cellSelection = false,
  contextMenuItems,
  clipboard,
  copyHeadersToClipboard = false,
  suppressCopyRowsToClipboard = false,
  suppressClipboardPaste = false,
  suppressCutToClipboard = false,
  processCellForClipboard,
  processHeaderForClipboard,
  processCellFromClipboard,
  processDataFromClipboard,
  sendToClipboard,
  onPasteStart,
  onPasteEnd,
  onCutStart,
  onCutEnd,
  singleClickEdit = false,
  suppressClickEdit = false,
  editType,
  readOnlyEdit = false,
  onCellEditRequest,
  undoRedoCellEditing = false,
  undoRedoCellEditingLimit = 10,
  enterNavigatesVerticallyAfterEdit = false,
  onCellEditingStarted,
  onCellEditingStopped,
  onRowEditingStarted,
  onRowEditingStopped,
  onRowValueChanged,
  context,
  components,
  cellFlashDuration = 500,
  cellFadeDuration = 1000,
  allowShowChangeAfterFilter = false,
  rowStyle,
  getRowStyle,
  rowClass,
  getRowClass,
  rowClassRules,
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
  const [editing, setEditingState] = useState<EditSession | null>(null)
  const editingRef = useRef<EditSession | null>(null)
  function setEditing(next: EditSession | null) {
    editingRef.current = next
    setEditingState(next)
  }
  // The open editors' drafts, by column id.
  const drafts = useRef<Record<string, unknown>>({})
  const [focusCell, setFocusCellState] = useState<{ rowId: string; colId: string } | null>(null)
  const focusRef = useRef(focusCell)
  function setFocusCell(next: { rowId: string; colId: string } | null) {
    focusRef.current = next
    setFocusCellState(next)
  }
  const undoStack = useRef<CellChange[][]>([])
  const redoStack = useRef<CellChange[][]>([])
  // Bumped after the grid writes cells, so they draw again.
  const [, setWriteTick] = useState(0)
  // Values in `enableCellChangeFlash` columns: drawn this render, and as last shown.
  const drawnValues = useRef(new Map<string, ShownValue>())
  const shownValues = useRef(new Map<string, ShownValue>())
  const skipFlash = useRef(false)
  const flashTimes = useRef({ flash: cellFlashDuration, fade: cellFadeDuration })
  flashTimes.current = { flash: cellFlashDuration, fade: cellFadeDuration }
  const cellSlots = useRef(new Map<string, SlotHandle>())
  const refreshRef = useRef<(params?: CellRefresh) => void>(() => {})
  /**
   * Reads the named cells again and updates the ones on screen. The grid does not re-render.
   * Group rows always update, so their totals follow the rows that changed.
   */
  function refreshMounted(params?: CellRefresh) {
    const ids = params?.rowNodes ? new Set(params.rowNodes.map((node) => node.id)) : null
    const columns = params?.columns ? new Set(params.columns) : null
    const current = tableRef.current
    const root = rootRef.current
    const wanted = (row: { id: string; getIsGrouped: () => boolean }) =>
      row.getIsGrouped() || ids == null || ids.has(row.id)
    const session = editingRef.current
    const oldValues = new Map<string, unknown>()
    if (root) {
      for (const tr of root.querySelectorAll<HTMLElement>('tbody tr[data-row]')) {
        const row = findRow(current, tr.dataset.row ?? '')
        if (!row || !wanted(row)) continue
        for (const td of tr.querySelectorAll<HTMLElement>(':scope > td[data-cell]')) {
          const colId = td.dataset.col
          const cellId = td.dataset.cell
          if (!colId || !cellId) continue
          if (!row.getIsGrouped() && columns && !columns.has(colId)) continue
          const read = readCell(row, colId)
          if (read.ok) oldValues.set(cellId, read.value)
        }
      }
    }
    for (const row of [...current.getCoreRowModel().flatRows, ...current.getGroupedRowModel().flatRows]) {
      if (!wanted(row)) continue
      const keep = session?.rowId === row.id ? new Set(session.colIds) : null
      if (row.getIsGrouped()) forgetValues(row)
      else dropCached(row, columns, keep)
    }
    const remember = (row: Row<ShunyaFeatures, TData>, colId: string, cellId: string) => {
      const column = current.getColumn(colId)
      const meta = column ? columnMeta<TData>(column) : undefined
      if (!meta?.colDef.enableCellChangeFlash) return
      const read = readCell(row, colId)
      if (read.ok) shownValues.current.set(cellId, { value: read.value, data: rowDataOf(row) })
    }
    if (root) {
      for (const tr of root.querySelectorAll<HTMLElement>('tbody tr[data-row]')) {
        const row = findRow(current, tr.dataset.row ?? '')
        if (!row || !wanted(row)) continue
        paintRow(tr, row)
        for (const td of tr.querySelectorAll<HTMLElement>(':scope > td[data-col]')) {
          const colId = td.dataset.col ?? ''
          if (!row.getIsGrouped() && columns && !columns.has(colId)) continue
          const editingCell = session?.rowId === row.id && session.colIds.includes(colId)
          const cellId = td.dataset.cell
          const read = readCell(row, colId)
          const changed = cellId != null && oldValues.has(cellId) && read.ok && !Object.is(oldValues.get(cellId), read.value)
          if (!editingCell && cellId) {
            const handle = cellSlots.current.get(cellId)
            if (params?.remount) handle?.remount()
            else if (params?.force || changed) handle?.refresh()
            if (changed) remember(row, colId, cellId)
            if (changed && !params?.suppressFlash && !params?.remount) {
              const column = current.getColumn(colId)
              const meta = column ? columnMeta<TData>(column) : undefined
              if (meta?.colDef.enableCellChangeFlash) lightCell(td, flashTimes.current.flash, flashTimes.current.fade)
            }
          }
        }
        const wide = cellSlots.current.get(`${row.id}__wide`)
        if (params?.remount) wide?.remount()
        else wide?.refresh()
      }
    }
    for (const [cellId, handle] of cellSlots.current) {
      if (!cellId.startsWith('st-total:')) continue
      const colId = cellId.slice(cellId.lastIndexOf(':') + 1)
      if (columns && !columns.has(colId)) continue
      if (params?.remount) handle.remount()
      else handle.refresh()
    }
  }
  refreshRef.current = refreshMounted
  function flashCells(params?: Parameters<ShunyaGridApi<TData>['flashCells']>[0]) {
    const root = rootRef.current
    if (!root) return
    const rowIds = params?.rowNodes ? new Set(params.rowNodes.map((node) => node.id)) : null
    const colIds = params?.columns ? new Set(params.columns) : null
    const flash = params?.flashDuration ?? flashTimes.current.flash
    const fade = params?.fadeDuration ?? flashTimes.current.fade
    for (const tr of root.querySelectorAll<HTMLElement>('tbody tr[data-row]')) {
      if (rowIds && !rowIds.has(tr.dataset.row!)) continue
      for (const td of tr.querySelectorAll<HTMLElement>(':scope > td[data-col]')) {
        if (colIds && !colIds.has(td.dataset.col!)) continue
        if (isInternalColumn(td.dataset.col!)) continue
        lightCell(td, flash, fade)
      }
    }
  }
  const [copied, setCopied] = useState<{ cells: ReadonlySet<string>; rows: ReadonlySet<string> } | null>(null)
  const flashTimer = useRef(0)
  // Joined into a string so new row data only rebuilds columns when a type changes.
  const dataTypesKey = resolveDataTypes(columnDefs, defaultColDef, rowData, dataTypeDefinitions).join('\0')
  const commitRef = useRef<CellValueCommit<TData> | undefined>(undefined)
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
  const selectionHandlers = useRef<SelectionHandlers<TData>>({
    header: () => null,
    toggle: () => {},
    group: () => null,
  })
  // The grouped columns, mirrored from the grid so `multipleColumns` can build a column for each.
  const [groupedIds, setGroupedIds] = useState(prepared.grouping)
  const groupedKey = groupDisplayType === 'multipleColumns' ? groupedIds.join('\0') : ''
  const columns = useMemo(
    () => [
      ...(checkboxes ? [createSelectionColumn(selectionHandlers)] : []),
      ...(groupDisplayType === 'multipleColumns'
        ? groupedIds.map((id) => createAutoGroupColumn<TData>(autoGroupColumnDef, id))
        : [createAutoGroupColumn<TData>(autoGroupColumnDef)]),
      ...prepared.columns,
    ],
    [prepared.columns, checkboxes, groupDisplayType, groupedKey, autoGroupColumnDef],
  )
  const [openGroups, setOpenGroups] = useState(prepared.groupOpen)
  const openGroupsRef = useRef(openGroups)
  openGroupsRef.current = openGroups
  // Set while the api is opening or closing column groups.
  const groupSource = useRef<'api' | null>(null)

  const quickRef = useRef({ quickFilterParser, quickFilterMatcher, includeHiddenColumnsInQuickFilter, context })
  quickRef.current = { quickFilterParser, quickFilterMatcher, includeHiddenColumnsInQuickFilter, context }
  // Called once per column for each row. The row's answer is kept, so later columns reuse it.
  const quickFilterFn = useMemo(() => {
    let lastRow: unknown = null
    let lastRun: unknown = null
    let lastResult = false
    const fn = (row: Row<ShunyaFeatures, TData>, _columnId: string, run: { parts: string[] }) => {
      if (row === lastRow && run === lastRun) return lastResult
      lastRow = row
      lastRun = run
      const { quickFilterMatcher: matcher, includeHiddenColumnsInQuickFilter: hidden } = quickRef.current
      const current = row.table
      const texts: string[] = []
      for (const column of current.getAllFlatColumns()) {
        if (column.columns.length > 0) continue
        if (isInternalColumn(column.id) || !column.accessorFn || column.columnDef.enableGlobalFilter === false) continue
        if (!hidden && !column.getIsVisible() && !column.getIsGrouped()) continue
        const meta = columnMeta<TData>(column)
        const value = row.getValue(column.id)
        const own = meta?.colDef.getQuickFilterText
        texts.push(
          own
            ? own({
                value,
                data: row.original,
                node: toRowNode(row),
                colDef: meta!.colDef,
                column: { id: column.id, ...(meta!.colDef.field != null ? { field: meta!.colDef.field } : {}) },
                api: cellRuntime.current.api,
                context: quickRef.current.context,
              })
            : textOf(value),
        )
      }
      const rowText = texts.join('\n').toLowerCase()
      lastResult = matcher ? matcher(run.parts, rowText) : run.parts.every((part) => rowText.includes(part))
      return lastResult
    }
    return Object.assign(fn, {
      resolveFilterValue: (text: unknown) => {
        const lower = String(text ?? '').toLowerCase()
        const parser = quickRef.current.quickFilterParser
        return { parts: parser ? parser(lower) : lower.split(/\s+/).filter(Boolean) }
      },
    })
  }, [])

  const autoPinned = autoGroupColumnDef?.pinned
  const dataGrid = useShunyaDataGrid(
    {
      columns,
      data: rowData,
      globalFilterFn: quickFilterFn as never,
      autoResetExpanded: false,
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
          ...(prepared.grouping.length === 0 || groupDisplayType !== 'singleColumn'
            ? { [AUTO_GROUP_COLUMN_ID]: false }
            : {}),
        },
        columnPinning: pinningWith(
          {
            start: [...(autoPinned === 'left' ? [AUTO_GROUP_COLUMN_ID] : []), ...prepared.columnPinning.start],
            end: [...prepared.columnPinning.end, ...(autoPinned === 'right' ? [AUTO_GROUP_COLUMN_ID] : [])],
          },
          checkboxes,
        ),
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

  const actions = useRef<GridActions<TData>>(null!)
  const api = useMemo<ShunyaGridApi<TData>>(() => {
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
        const rowIndex = row ? row.getDisplayIndex() : -1
        return session.colIds.map((colId) => ({ rowIndex, colId }))
      },
      undoCellEditing: () => actions.current.undo(),
      redoCellEditing: () => actions.current.redo(),
      getCurrentUndoSize: () => undoStack.current.length,
      getCurrentRedoSize: () => redoStack.current.length,
      refreshCells: (params) => refreshRef.current(params),
      redrawRows: (params) => refreshRef.current({ rowNodes: params?.rowNodes, remount: true, suppressFlash: true }),
      flashCells: (params) => flashCells(params),
      copyToClipboard: (params) => actions.current.copy(params, 'any'),
      copySelectedRowsToClipboard: (params) => actions.current.copy(params, 'rows'),
      copySelectedRangeToClipboard: (params) => actions.current.copy(params, 'cells'),
      cutToClipboard: () => actions.current.cut('api'),
      pasteFromClipboard: () => {
        const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
        if (!clipboard?.readText) return
        void clipboard.readText().then((text) => actions.current.paste(text, 'api'), () => {})
      },
    }
  }, [])

  cellRuntime.current = {
    api,
    context,
    components: components as Record<string, CellRenderer<TData>> | undefined,
    onRowDragEnd,
  }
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
    group: (row) => {
      const options = rowSelectionRef.current
      const mode = options?.groupSelects
      if (options?.mode !== 'multiRow' || !mode || mode === 'self') return null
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
        node: toRowNode(row, () => {
          sourceRef.current = 'api'
        }),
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

  function columnRef(id: string, def: ColDef<TData>) {
    return { id, ...(def.field != null ? { field: def.field } : {}) }
  }
  function probeOf(row: Row<ShunyaFeatures, TData>, colId: string, def: ColDef<TData>): CellProbe<TData> {
    return { value: row.getValue(colId), data: rowDataOf(row), node: toRowNode(row), colDef: def, api, context }
  }
  function rowLook(row: Row<ShunyaFeatures, TData>) {
    const rowIndex = row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index
    const params =
      getRowStyle || getRowClass || rowClassRules
        ? { data: rowDataOf(row), node: toRowNode(row), rowIndex, api, context }
        : null
    const style: CSSProperties = { ...rowStyle, ...(params && getRowStyle?.(params)) }
    const className = [classesOf(rowClass, undefined, params), params ? classesOf(getRowClass, rowClassRules, params) : '']
      .filter(Boolean)
      .join(' ')
    const paint: CSSProperties = {
      ...(style.background != null ? { background: style.background } : null),
      ...(style.backgroundColor != null ? { backgroundColor: style.backgroundColor } : null),
    }
    return { className, style, paint }
  }
  function cellLook(row: Row<ShunyaFeatures, TData>, colId: string) {
    const column = tableRef.current.getColumn(colId)
    const def = column ? columnMeta<TData>(column)?.colDef : undefined
    if (!def || !(def.cellStyle || def.cellClass || def.cellClassRules)) return { className: '', style: {} as CSSProperties }
    const params = {
      ...probeOf(row, colId, def),
      column: columnRef(colId, def),
      rowIndex: row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index,
    }
    const style = typeof def.cellStyle === 'function' ? def.cellStyle(params) : def.cellStyle
    return { className: classesOf(def.cellClass, def.cellClassRules, params), style: style ?? {} }
  }
  /** Writes the row and cell classes and styles onto the elements already on screen. */
  function paintRow(tr: HTMLElement, row: Row<ShunyaFeatures, TData>) {
    const look = rowLook(row)
    swapMarkedClasses(tr, 'data-st-row-class', look.className)
    clearMarkedStyle(tr, 'data-st-row-style')
    writeMarkedStyle(tr, 'data-st-row-style', look.style)
    for (const td of tr.querySelectorAll<HTMLElement>(':scope > td')) {
      clearMarkedStyle(td, 'data-st-row-paint')
      clearMarkedStyle(td, 'data-st-cell-style')
      writeMarkedStyle(td, 'data-st-row-paint', look.paint)
      const colId = td.dataset.col
      if (!colId) {
        writeMarkedStyle(td, 'data-st-cell-style', {})
        continue
      }
      const cell = cellLook(row, colId)
      swapMarkedClasses(td, 'data-st-cell-class', cell.className)
      writeMarkedStyle(td, 'data-st-cell-style', cell.style)
    }
  }
  function canEditCell(row: Row<ShunyaFeatures, TData> | undefined, colId: string) {
    if (!row || row.getIsGrouped()) return false
    const column = tableRef.current.getColumn(colId)
    const meta = column ? columnMeta<TData>(column) : undefined
    return meta ? isEditable(meta.colDef, probeOf(row, colId, meta.colDef)) : false
  }
  /** An edited or pasted value as the column stores it: `valueParser`, or text read for the data type. */
  function parseIncoming(row: Row<ShunyaFeatures, TData>, colId: string, raw: unknown) {
    const column = tableRef.current.getColumn(colId)
    const meta = column ? columnMeta<TData>(column) : undefined
    if (!meta) return raw
    const def = meta.colDef
    if (def.valueParser) {
      return def.valueParser({
        oldValue: row.getValue(colId),
        newValue: raw,
        data: rowDataOf(row),
        node: toRowNode(row),
        colDef: def,
        column: columnRef(colId, def),
        api,
        context,
      })
    }
    return typeof raw === 'string' ? meta.parseText(raw, rowDataOf(row)) : raw
  }

  /** The one path that writes a cell. Returns true when the row changed. */
  function writeCell(
    row: Row<ShunyaFeatures, TData>,
    colId: string,
    newValue: unknown,
    source: CellChangeSource,
    batch?: CellChange[],
  ) {
    const data = rowDataOf(row)
    const column = tableRef.current.getColumn(colId)
    const meta = column ? columnMeta<TData>(column) : undefined
    if (data === undefined || !meta) return false
    const def = meta.colDef
    const oldValue = row.getValue(colId)
    if (Object.is(oldValue, newValue)) return false
    const node = toRowNode(row)
    const rowIndex = node.rowIndex ?? row.index
    if (readOnlyEdit) {
      onCellEditRequest?.({
        type: 'cellEditRequest',
        data,
        node,
        colId,
        field: def.field,
        rowIndex,
        oldValue,
        newValue,
        source,
        api,
      })
      return false
    }
    const result = applyCellWrite({ data, field: def.field, oldValue, newValue, colDef: def })
    if (!result.changed) return false
    forgetValues(row)
    setWriteTick((tick) => tick + 1)
    batch?.push({ rowId: row.id, colId, oldValue, newValue })
    onCellValueChanged?.({
      type: 'cellValueChanged',
      data,
      field: def.field,
      colId,
      oldValue,
      newValue,
      rowIndex,
      node,
      source,
      api,
    })
    return true
  }
  function pushUndo(batch: CellChange[]) {
    if (!undoRedoCellEditing || readOnlyEdit || batch.length === 0) return
    undoStack.current.push(batch)
    while (undoStack.current.length > Math.max(1, undoRedoCellEditingLimit)) undoStack.current.shift()
    redoStack.current = []
  }
  function replay(from: { current: CellChange[][] }, to: { current: CellChange[][] }, undo: boolean) {
    if (!undoRedoCellEditing || readOnlyEdit) return
    if (editingRef.current) stopEdit(false, false)
    const batch = from.current.pop()
    if (!batch) return
    const changes = undo ? [...batch].reverse() : batch
    for (const change of changes) {
      const row = findRow(tableRef.current, change.rowId)
      if (row) writeCell(row, change.colId, undo ? change.oldValue : change.newValue, undo ? 'undo' : 'redo')
    }
    to.current.push(batch)
  }
  commitRef.current = ({ row, colId, newValue, source }) => {
    const batch: CellChange[] = []
    writeCell(row, colId, newValue, source, batch)
    if (source !== 'api') pushUndo(batch)
  }

  /** The editor, its props, and whether it opens in a panel, for one cell. */
  function editorFor(row: Row<ShunyaFeatures, TData>, colId: string) {
    const column = tableRef.current.getColumn(colId)!
    const meta = columnMeta<TData>(column)!
    const def = meta.colDef
    const probe = probeOf(row, colId, def)
    const selected = def.cellEditorSelector?.(probe)
    const editor = selected?.component ?? def.cellEditor ?? defaultEditor(meta.base)
    const fromColumn = typeof def.cellEditorParams === 'function' ? def.cellEditorParams(probe) : def.cellEditorParams
    return {
      editor,
      probe,
      meta,
      extra: { ...fromColumn, ...selected?.params },
      popup: selected?.popup ?? def.cellEditorPopup ?? editor === 'largeText',
      position: def.cellEditorPopupPosition ?? 'over',
    }
  }

  function startEdit(row: Row<ShunyaFeatures, TData>, colId: string, key: string | null) {
    if (editingRef.current) stopEdit(false, false)
    if (!canEditCell(row, colId)) return
    const full = editType === 'fullRow'
    const colIds = full
      ? tableRef.current
          .getVisibleLeafColumns()
          .map((column) => column.id)
          .filter((id) => canEditCell(row, id))
      : [colId]
    drafts.current = {}
    for (const id of colIds) {
      const value = row.getValue(id)
      const typed = id === colId ? typedStart(key) : null
      const editor = editorFor(row, id).editor
      const typeable = editor === 'text' || editor === 'largeText' || editor === 'number'
      drafts.current[id] = typed != null && typeable ? typed : value
    }
    setEditing({ rowId: row.id, colId, colIds, startColId: colId, key })
    setFocusCell({ rowId: row.id, colId })
    const node = toRowNode(row)
    const rowIndex = node.rowIndex ?? row.index
    if (full) onRowEditingStarted?.({ type: 'rowEditingStarted', rowIndex, data: node.data, node, api })
    for (const id of colIds) {
      onCellEditingStarted?.({
        type: 'cellEditingStarted',
        rowIndex,
        colId: id,
        data: node.data,
        node,
        value: row.getValue(id),
        api,
      })
    }
  }

  function stopEdit(cancel: boolean, refocus: boolean) {
    const session = editingRef.current
    if (!session) return
    setEditing(null)
    const row = findRow(tableRef.current, session.rowId)
    const values = drafts.current
    drafts.current = {}
    if (refocus) rootRef.current?.focus({ preventScroll: true })
    if (!row) return
    const batch: CellChange[] = []
    let rowChanged = false
    for (const id of session.colIds) {
      const oldValue = row.getValue(id)
      let newValue = oldValue
      let changed = false
      if (!cancel && !Object.is(values[id], oldValue)) {
        newValue = parseIncoming(row, id, values[id])
        changed = writeCell(row, id, newValue, 'edit', batch)
      }
      rowChanged ||= changed
      const node = toRowNode(row)
      onCellEditingStopped?.({
        type: 'cellEditingStopped',
        rowIndex: node.rowIndex ?? row.index,
        colId: id,
        data: node.data,
        node,
        value: row.getValue(id),
        oldValue,
        newValue,
        valueChanged: changed,
        api,
      })
    }
    pushUndo(batch)
    if (session.colIds.length > 1 || editType === 'fullRow') {
      const node = toRowNode(row)
      const rowIndex = node.rowIndex ?? row.index
      onRowEditingStopped?.({ type: 'rowEditingStopped', rowIndex, data: node.data, node, api })
      if (rowChanged) onRowValueChanged?.({ type: 'rowValueChanged', rowIndex, data: node.data, node, api })
    }
  }

  /** The data rows in display order, and the columns people can reach, left to right. */
  function cellGrid() {
    const rows = tableRef.current.getRowsInDisplayOrder().filter((row) => !row.getIsGrouped())
    const columnIds = tableRef.current
      .getVisibleLeafColumns()
      .map((column) => column.id)
      .filter((id) => !isInternalColumn(id))
    return { rows, columnIds }
  }
  function nextEditableCell(rowId: string, colId: string, backwards: boolean) {
    const { rows, columnIds } = cellGrid()
    let r = rows.findIndex((row) => row.id === rowId)
    let c = columnIds.indexOf(colId)
    if (r < 0 || c < 0) return null
    const step = backwards ? -1 : 1
    for (;;) {
      c += step
      if (c < 0 || c >= columnIds.length) {
        r += step
        if (r < 0 || r >= rows.length) return null
        c = backwards ? columnIds.length - 1 : 0
      }
      if (canEditCell(rows[r], columnIds[c]!)) return { row: rows[r]!, colId: columnIds[c]! }
    }
  }
  function onEditorKey(event: ReactKeyboardEvent, colId: string) {
    const session = editingRef.current
    if (!session) return
    if (event.key === 'Escape') {
      event.preventDefault()
      stopEdit(true, true)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      stopEdit(false, true)
      if (!enterNavigatesVerticallyAfterEdit) return
      const { rows } = cellGrid()
      const below = rows[rows.findIndex((row) => row.id === session.rowId) + 1]
      if (below) setFocusCell({ rowId: below.id, colId })
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      const next = nextEditableCell(session.rowId, colId, event.shiftKey)
      if (!next) {
        stopEdit(false, true)
        return
      }
      if (session.colIds.length > 1 && next.row.id === session.rowId) {
        setEditing({ ...session, colId: next.colId })
        setFocusCell({ rowId: session.rowId, colId: next.colId })
        return
      }
      stopEdit(false, false)
      startEdit(next.row, next.colId, null)
    }
  }
  // In a full-row edit, Tab moves the caret to the next open editor.
  useEffect(() => {
    if (!editing || editing.colIds.length < 2) return
    const cell = rootRef.current?.querySelector(
      `tr[data-row="${CSS.escape(editing.rowId)}"] td[data-col="${CSS.escape(editing.colId)}"]`,
    )
    const control = cell?.querySelector<HTMLElement>('[data-st-editor] input, [data-st-editor] textarea, [data-st-editor] select, [data-st-editor] button')
    if (control && !control.contains(document.activeElement)) control.focus({ preventScroll: true })
  }, [editing])

  function focusedPosition(): CellPosition | null {
    const cell = focusRef.current
    const row = cell ? findRow(tableRef.current, cell.rowId) : undefined
    if (!cell || !row) return null
    return { rowIndex: row.getDisplayIndex(), colId: cell.colId }
  }

  function cellText(cell: CopyableCell) {
    const value = cell.getValue()
    const meta = columnMeta<TData>(cell.column)
    const row = findRow(tableRef.current, cell.row.id)
    if (!meta || !row) return displayOf(rootRef.current, cell)
    if (processCellForClipboard) {
      return processCellForClipboard({
        value,
        node: toRowNode(row),
        column: columnRef(cell.column.id, meta.colDef),
        colDef: meta.colDef,
        api,
        context,
      })
    }
    return meta.format(value, rowDataOf(row))
  }
  function headerText(column: CopyableCell['column']) {
    if (processHeaderForClipboard) {
      const def = columnMeta<TData>(column)?.colDef
      return processHeaderForClipboard({ column: def ? columnRef(column.id, def) : { id: column.id }, colDef: def })
    }
    return shownHeader(column, groupedHeaders) ?? column.id
  }
  function linesText(lines: CopyableCell[][], withHeaders: boolean) {
    const kept = lines.map((line) => line.filter((cell) => cell.column.id !== SELECTION_COLUMN_ID))
    const values = kept.map((line) => line.map(cellText))
    if (withHeaders && kept[0]) values.unshift(kept[0].map((cell) => headerText(cell.column)))
    return joinCells(values, columnSeparator, rowSeparator)
  }
  function writeClipboard(text: string) {
    if (sendToClipboard) sendToClipboard({ data: text })
    else copyText(text)
  }
  /** The selected cells, or else the focused cell, grouped into lines. */
  function targetCells() {
    const selected = selectCells ? selectedCells(dataGrid) : []
    if (selected.length > 0) return selected
    const focus = focusRef.current
    return focus ? cellById(dataGrid, cellIdOf(focus)) : []
  }
  function copyCells(clickedText: string, clickedId: string, withHeaders: boolean) {
    const selected = selectCells ? selectedCells(dataGrid) : []
    const cells = selected.length > 0 ? selected : cellById(dataGrid, clickedId)
    if (cells.length === 0) {
      writeClipboard(clickedText)
      flash([clickedId], [])
      return
    }
    writeClipboard(linesText(cellLines(cells), withHeaders))
    flash(cells.map((cell) => cell.id), [])
  }
  function copyRows(clickedText: string, clickedId: string, withHeaders: boolean) {
    const selected = rowSelection ? selectedDataRows(dataGrid) : []
    const rows = selected.length > 0 ? selected : rowById(dataGrid, clickedId)
    if (rows.length === 0) {
      writeClipboard(clickedText)
      flash([], [clickedId])
      return
    }
    writeClipboard(linesText(rows.map((row) => row.getVisibleCells()), withHeaders))
    flash([], rows.map((row) => row.id))
  }
  /** Returns false when there was nothing to copy. */
  function copy(params: ClipboardCopyParams | undefined, what: 'any' | 'rows' | 'cells') {
    const withHeaders = params?.includeHeaders ?? copyHeadersToClipboard
    const cells = selectCells ? selectedCells(dataGrid) : []
    if (what !== 'rows' && cells.length > 0) {
      copyCells('', '', withHeaders)
      return true
    }
    const rows = rowSelection ? selectedDataRows(dataGrid) : []
    if (what !== 'cells' && rows.length > 0 && (what === 'rows' || !suppressCopyRowsToClipboard)) {
      copyRows('', '', withHeaders)
      return true
    }
    const focus = focusRef.current
    if (what === 'any' && focus) {
      const found = cellById(dataGrid, cellIdOf(focus))
      if (found.length === 0) return false
      writeClipboard(linesText([found], withHeaders))
      flash([found[0]!.id], [])
      return true
    }
    return false
  }
  /** Empties the editable cells among `cells`. */
  function clearCells(cells: CopyableCell[], source: 'cut' | 'delete') {
    const batch: CellChange[] = []
    for (const cell of cells) {
      const row = findRow(tableRef.current, cell.row.id)
      if (!canEditCell(row, cell.column.id)) continue
      writeCell(row!, cell.column.id, parseIncoming(row!, cell.column.id, ''), source, batch)
    }
    pushUndo(batch)
  }
  function cut(source: 'clipboard' | 'api') {
    if (suppressCutToClipboard || editingRef.current) return false
    const cells = targetCells()
    if (cells.length === 0) return false
    onCutStart?.({ type: 'cutStart', source, api })
    writeClipboard(linesText(cellLines(cells), false))
    clearCells(cells, 'cut')
    onCutEnd?.({ type: 'cutEnd', source, api })
    return true
  }
  /** Pastes from the top-left selected cell, or the focused cell. One copied value fills every selected cell. */
  function paste(text: string, source: 'clipboard' | 'api') {
    if (suppressClipboardPaste || editingRef.current) return false
    let data: string[][] | null = splitCells(text, columnSeparator, rowSeparator)
    if (processDataFromClipboard) data = processDataFromClipboard({ data })
    if (!data || data.length === 0) return false
    const selected = selectCells ? selectedCells(dataGrid) : []
    const { rows, columnIds } = cellGrid()
    const rowAt = new Map(rows.map((row, index) => [row.id, index]))
    const targets: { row: Row<ShunyaFeatures, TData>; colId: string; text: string }[] = []
    if (selected.length > 1 && data.length === 1 && data[0]!.length === 1) {
      for (const cell of selected) {
        const index = rowAt.get(cell.row.id)
        if (index != null) targets.push({ row: rows[index]!, colId: cell.column.id, text: data[0]![0]! })
      }
    } else {
      const anchor = selected[0] ? { rowId: selected[0].row.id, colId: selected[0].column.id } : focusRef.current
      const r = anchor ? rowAt.get(anchor.rowId) : undefined
      const c = anchor ? columnIds.indexOf(anchor.colId) : -1
      if (r == null || c < 0) return false
      data.forEach((line, i) => {
        const row = rows[r + i]
        if (!row) return
        line.forEach((value, j) => {
          const colId = columnIds[c + j]
          if (colId) targets.push({ row, colId, text: value })
        })
      })
    }
    onPasteStart?.({ type: 'pasteStart', source, api })
    const batch: CellChange[] = []
    for (const target of targets) {
      if (!canEditCell(target.row, target.colId)) continue
      const meta = columnMeta<TData>(tableRef.current.getColumn(target.colId)!)!
      const raw = processCellFromClipboard
        ? processCellFromClipboard({
            value: target.text,
            node: toRowNode(target.row),
            column: columnRef(target.colId, meta.colDef),
            colDef: meta.colDef,
            api,
            context,
          })
        : target.text
      writeCell(target.row, target.colId, parseIncoming(target.row, target.colId, raw), 'paste', batch)
    }
    pushUndo(batch)
    flash(batch.map((change) => `${change.rowId}_${change.colId}`), [])
    onPasteEnd?.({ type: 'pasteEnd', source, api })
    return true
  }

  actions.current = {
    focusedPosition,
    focus: (cell) => setFocusCell(cell),
    startEdit,
    stopEdit,
    undo: () => replay(undoStack, redoStack, true),
    redo: () => replay(redoStack, undoStack, false),
    copy: (params, what) => {
      copy(params, what)
    },
    cut: (source) => {
      cut(source)
    },
    paste: (text, source) => {
      paste(text, source)
    },
  }

  function onRootKeyDown(event: ReactKeyboardEvent) {
    if (editingRef.current || pressedInsideControl(event.target)) return
    if (event.metaKey || event.ctrlKey) {
      const key = event.key.toLowerCase()
      if (key === 'c' && copy({ includeHeaders: copyHeadersToClipboard }, 'any')) event.preventDefault()
      else if (key === 'x' && cut('clipboard')) event.preventDefault()
      else if ((key === 'z' || key === 'y') && undoRedoCellEditing && !readOnlyEdit) {
        event.preventDefault()
        if (key === 'y' || event.shiftKey) replay(redoStack, undoStack, false)
        else replay(undoStack, redoStack, true)
      }
      return
    }
    const focus = focusRef.current
    const row = focus ? findRow(tableRef.current, focus.rowId) : undefined
    if (!focus || !row) return
    if (event.key === 'Delete') {
      event.preventDefault()
      clearCells(targetCells(), 'delete')
      return
    }
    if (!canEditCell(row, focus.colId)) return
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault()
      startEdit(row, focus.colId, null)
    } else if (event.key === 'Backspace' || isTypingKey(event)) {
      event.preventDefault()
      startEdit(row, focus.colId, event.key)
    }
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
    setGroupedIds((old) => (old.join('\0') === groupingKey ? old : dataGrid.state.grouping))
    const show = dataGrid.state.grouping.length > 0 && groupDisplayType === 'singleColumn'
    const column = dataGrid.getColumn(AUTO_GROUP_COLUMN_ID)
    if (!column || column.getIsVisible() === show) return
    // enableHiding is false, so toggleVisibility ignores this column.
    dataGrid.setColumnVisibility((old) => ({ ...old, [AUTO_GROUP_COLUMN_ID]: show }))
  }, [groupingKey, dataGrid, groupDisplayType])
  useEffect(() => {
    if (groupDisplayType !== 'multipleColumns' || !autoPinned) return
    const ids = groupedIds.map((id) => `${AUTO_GROUP_COLUMN_ID}:${id}`)
    dataGrid.setColumnPinning((old) => {
      const start = old.start.filter((id) => !isAutoGroupColumn(id))
      const end = old.end.filter((id) => !isAutoGroupColumn(id))
      return autoPinned === 'left' ? { start: [...ids, ...start], end } : { start, end: [...end, ...ids] }
    })
  }, [groupedKey, groupDisplayType, autoPinned, dataGrid])

  // Group rows open by `isGroupOpenByDefault` or `groupDefaultExpanded` the first time they appear.
  const seenGroups = useRef(new Set<string>())
  const defaultOpening = useRef(false)
  const groupedModel = dataGrid.getGroupedRowModel()
  useEffect(() => {
    const open: Record<string, boolean> = {}
    for (const row of groupedModel.flatRows) {
      if (!row.getIsGrouped() || seenGroups.current.has(row.id)) continue
      seenGroups.current.add(row.id)
      const opens = isGroupOpenByDefault
        ? isGroupOpenByDefault({ key: row.groupingValue, level: row.depth, field: row.groupingColumnId, rowNode: toRowNode(row) })
        : groupDefaultExpanded === -1 || row.depth < groupDefaultExpanded
      if (opens) open[row.id] = true
    }
    if (Object.keys(open).length === 0) return
    defaultOpening.current = true
    dataGrid.setExpanded((old) => (old === true ? old : { ...old, ...open }))
  }, [groupedModel, groupDefaultExpanded, isGroupOpenByDefault, dataGrid])

  const expanded = dataGrid.state.expanded
  const lastExpanded = useRef(expanded)
  useEffect(() => {
    const prev = lastExpanded.current
    lastExpanded.current = expanded
    if (defaultOpening.current) {
      defaultOpening.current = false
      return
    }
    if (!onRowGroupOpened || prev === expanded) return
    const isOpen = (state: typeof expanded, id: string) => state === true || state[id] === true
    for (const row of tableRef.current.getGroupedRowModel().flatRows) {
      if (!row.getIsGrouped()) continue
      const now = isOpen(expanded, row.id)
      if (now !== isOpen(prev, row.id)) {
        onRowGroupOpened({ type: 'rowGroupOpened', node: toRowNode(row), expanded: now, api })
      }
    }
  }, [expanded, onRowGroupOpened, api])

  const { pageIndex, pageSize } = dataGrid.state.pagination
  const drawnNow = new Map<string, ShownValue>()
  drawnValues.current = drawnNow
  const filterState = dataGrid.state.columnFilters
  const quickState = dataGrid.state.globalFilter
  const lastFilters = useRef({ filterState, quickState })
  // Lights cells in `enableCellChangeFlash` columns whose value changed since they were last drawn.
  // A new row object only counts under `getRowId`, since without it new data means new rows.
  useLayoutEffect(() => {
    const before = shownValues.current
    const now = drawnValues.current
    shownValues.current = now
    const filtered =
      lastFilters.current.filterState !== filterState || lastFilters.current.quickState !== quickState
    lastFilters.current = { filterState, quickState }
    const skip = skipFlash.current || (filtered && !allowShowChangeAfterFilter)
    skipFlash.current = false
    if (skip || before.size === 0) return
    const root = rootRef.current
    for (const [id, shown] of now) {
      const old = before.get(id)
      if (!old || Object.is(old.value, shown.value)) continue
      if (getRowId == null && old.data !== shown.data) continue
      const cell = root?.querySelector<HTMLElement>(`td[data-cell="${CSS.escape(id)}"]`)
      if (cell) lightCell(cell, flashTimes.current.flash, flashTimes.current.fade)
    }
  })
  const showPagePanel = pagination && !suppressPaginationPanel
  const pageSizes =
    paginationPageSizeSelector === false || (pagination && paginationAutoPageSize && height != null)
      ? []
      : [
          ...new Set([
            ...(Array.isArray(paginationPageSizeSelector) ? paginationPageSizeSelector : [20, 50, 100]),
            paginationPageSize,
            pageSize,
          ]),
        ].sort((a, b) => a - b)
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
  const autoPages = pagination && paginationAutoPageSize && height != null
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!(virtual || autoPages) || !root) return
    const next = parseFloat(getComputedStyle(root).getPropertyValue('--_st-row-height'))
    if (next > 0) setRowPx((old) => (old === next ? old : next))
  }, [virtual, autoPages, theme])
  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!autoPages || !viewport) return
    const fit = () => {
      const size = Math.max(1, Math.floor(viewport.clientHeight / rowPx))
      if (tableRef.current.state.pagination.pageSize !== size) tableRef.current.setPageSize(size)
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(fit)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [autoPages, rowPx])

  /** The columns a header click sorts. A group column sorts the columns it groups by. */
  function sortTargets(columnId: string) {
    if (!isAutoGroupColumn(columnId)) return [columnId]
    const level = autoGroupLevelColumn(columnId)
    return level ? [level] : dataGrid.state.grouping
  }
  function canSortHeader(column: Column<ShunyaFeatures, TData>) {
    if (!isAutoGroupColumn(column.id)) return column.getCanSort()
    return autoGroupColumnDef?.sortable !== false && sortTargets(column.id).length > 0
  }
  function sortShown(columnId: string): SortDirection {
    const first = sortTargets(columnId)[0]
    const item = dataGrid.state.sorting.find((sort) => sort.id === first)
    return item ? (item.desc ? 'desc' : 'asc') : null
  }
  function cycleSort(column: Column<ShunyaFeatures, TData>, multi: boolean) {
    if (!canSortHeader(column)) return
    const own = isAutoGroupColumn(column.id) ? autoGroupColumnDef?.sortingOrder : columnMeta<TData>(column)?.colDef.sortingOrder
    const next = nextSort(own ?? sortingOrder, sortShown(column.id))
    const ids = sortTargets(column.id)
    dataGrid.setSorting((old) => {
      const rest = multi ? old : []
      if (next == null) return rest.filter((item) => !ids.includes(item.id))
      const items = ids.map((id) => ({ id, desc: next === 'desc' }))
      if (!rest.some((item) => ids.includes(item.id))) return [...rest, ...items]
      return rest.map((item) => items.find((own) => own.id === item.id) ?? item)
    })
  }

  // Header and chip drags into the group panel.
  const showGroupPanel =
    rowGroupPanelShow === 'always' || (rowGroupPanelShow === 'onlyWhenGrouping' && dataGrid.state.grouping.length > 0)
  const dragKind = 'application/x-st-column'
  function dropOnPanel(event: ReactDragEvent, beforeId: string | null) {
    const id = event.dataTransfer.getData(dragKind)
    const column = id ? dataGrid.getColumn(id) : undefined
    if (!column || !column.getCanGroup()) return
    event.preventDefault()
    event.stopPropagation()
    const rest = dataGrid.state.grouping.filter((item) => item !== id)
    const at = beforeId ? rest.indexOf(beforeId) : -1
    dataGrid.setGrouping(at < 0 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)])
  }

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
          <CellSlot
            cellId={`st-total:${source === 'grand' ? 'grand' : source.id}:${column.id}`}
            slots={cellSlots}
            draw={() => {
              let next = ''
              if (column.id === AUTO_GROUP_COLUMN_ID) {
                next = source === 'grand' ? totalLabel(-1, undefined) : totalLabel(source.depth, source.groupingValue)
              } else if (source === 'grand') {
                const fn = column.columnDef.aggregationFn
                if (fn != null && fn !== 'auto') {
                  const value = column.getAggregationValue()
                  next = value == null ? '' : String(value)
                }
              } else {
                const value = source.getValue(column.id)
                next = value == null ? '' : String(value)
              }
              return column.id === AUTO_GROUP_COLUMN_ID && source !== 'grand' ? (
                <div style={{ paddingLeft: source.depth * 16 }}>{next}</div>
              ) : (
                next
              )
            }}
          />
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
      onPaste={(event) => {
        if (editingRef.current || pressedInsideControl(event.target)) return
        const text = event.clipboardData.getData('text/plain')
        if (text && paste(text, 'clipboard')) event.preventDefault()
      }}
      onBlur={(event) => {
        if (!editingRef.current) return
        const next = event.relatedTarget
        if (next instanceof Element && next.closest('[data-st-editor]') && rootRef.current?.contains(next)) return
        stopEdit(false, false)
      }}
      className={`st-root${height != null ? ' st-fixed' : ''}${virtual ? ' st-virtual' : ''}`}
      style={{ ...themeStyle(theme), ...(height != null ? { height } : null) }}
    >
      {quickFilter || columnPanel || showGroupPanel ? (
        <div className="st-bar">
          {quickFilter ? <GlobalFilter dataGrid={dataGrid} /> : null}
          {columnPanel ? <ColumnVisibility dataGrid={dataGrid} /> : null}
          {showGroupPanel ? (
            <div
              className="st-group-panel"
              aria-label="Row groups"
              onDragOver={(event) => {
                if (event.dataTransfer.types.includes(dragKind)) event.preventDefault()
              }}
              onDrop={(event) => dropOnPanel(event, null)}
            >
              {dataGrid.state.grouping.length === 0 ? (
                <span className="st-group-panel-hint">Drag a column here to group by it</span>
              ) : null}
              {dataGrid.state.grouping.map((id) => {
                const column = dataGrid.getColumn(id)
                const header = column?.columnDef.header
                const label = typeof header === 'string' ? header : id
                return (
                  <span
                    key={id}
                    className="st-group-chip"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData(dragKind, id)
                      event.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragOver={(event) => {
                      if (event.dataTransfer.types.includes(dragKind)) event.preventDefault()
                    }}
                    onDrop={(event) => dropOnPanel(event, id)}
                  >
                    {label}
                    <button
                      type="button"
                      className="st-group-chip-remove"
                      aria-label={`Ungroup ${label}`}
                      onClick={() => column?.toggleGrouping()}
                    >
                      ×
                    </button>
                  </span>
                )
              })}
            </div>
          ) : null}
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
                  const canSort = canSortHeader(header.column)
                  const sorted = sortShown(header.column.id) ?? false
                  const draggable = showGroupPanel && header.column.getCanGroup() && !header.column.getIsGrouped()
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
                              onClick={(event) => cycleSort(header.column, event.shiftKey)}
                              className={canSort ? 'st-sort st-sort-active' : 'st-sort'}
                              draggable={draggable || undefined}
                              onDragStart={
                                draggable
                                  ? (event) => {
                                      event.dataTransfer.setData(dragKind, header.column.id)
                                      event.dataTransfer.effectAllowed = 'move'
                                    }
                                  : undefined
                              }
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
                  typeof fullWidthCellRenderer === 'string'
                    ? (components?.[fullWidthCellRenderer] as CellRenderer<TData> | undefined)
                    : fullWidthCellRenderer
                const wideIndex = row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index
                const groupRowWide = groupDisplayType === 'groupRows' && row.getIsGrouped()
                const rowParams: RowClassParams<TData> | null =
                  getRowStyle || getRowClass || rowClassRules
                    ? { data: wideData, node: toRowNode(row), rowIndex: wideIndex, api, context }
                    : null
                const customRowStyle: CSSProperties = { ...rowStyle, ...(rowParams && getRowStyle?.(rowParams)) }
                const rowClassName = [
                  classesOf(rowClass, undefined, rowParams),
                  rowParams ? classesOf(getRowClass, rowClassRules, rowParams) : '',
                ]
                  .filter(Boolean)
                  .join(' ')
                // Cells paint their own background, so a row background is drawn on each cell.
                const rowPaint: CSSProperties = {
                  ...(customRowStyle.background != null ? { background: customRowStyle.background } : null),
                  ...(customRowStyle.backgroundColor != null
                    ? { backgroundColor: customRowStyle.backgroundColor }
                    : null),
                }
                return (
                  <tr
                    key={item.key}
                    data-row={row.id}
                    data-st-row-class={rowClassName}
                    data-st-row-style={Object.keys(customRowStyle).join(',')}
                    className={[
                      pinClass(pinned),
                      row.getIsGrouped() ? 'st-group-row' : '',
                      copied?.rows.has(row.id) ? 'st-copied' : '',
                      rowClassName,
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      ...customRowStyle,
                      ...(pinned === 'top' || pinned === 'bottom'
                        ? pinOffset(row.getPinnedIndex() * PINNED_ROW_HEIGHT)
                        : null),
                    }}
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
                      <td
                        colSpan={visibleCells.length || 1}
                        className="st-td st-full-width"
                        data-st-row-paint={Object.keys(rowPaint).join(',')}
                      >
                        {wideRender ? (
                          <CellSlot
                            cellId={`${row.id}__wide`}
                            slots={cellSlots}
                            draw={() => (
                          <CustomCell
                            render={wideRender}
                            onDragEnd={onRowDragEnd}
                            params={{
                              value: undefined,
                              valueFormatted: null,
                              data: wideData,
                              node: toRowNode(row),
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
                                  rowIndex: wideIndex,
                                  node: toRowNode(row),
                                  source: 'api',
                                  api,
                                })
                              },
                              formatValue: (next) => (next == null ? '' : String(next)),
                            }}
                          />
                            )}
                          />
                        ) : null}
                      </td>
                    ) : groupRowWide ? (
                      <td
                        colSpan={visibleCells.length || 1}
                        className="st-td st-full-width st-group-row-cell"
                        data-st-row-paint={Object.keys(rowPaint).join(',')}
                      >
                        <CellSlot
                          cellId={`${row.id}__wide`}
                          slots={cellSlots}
                          draw={() => (
                            <GroupCell
                              row={row}
                              dataGrid={dataGrid}
                              suppressCount={groupRowRendererParams?.suppressCount === true}
                            />
                          )}
                        />
                      </td>
                    ) : visibleCells.map((cell) => {
                      const columnPinned = cell.column.getIsPinned()
                      const colId = cell.column.id
                      const meta = columnMeta<TData>(cell.column)
                      const canEdit = canEditCell(row, colId)
                      const editingThis = editing?.rowId === row.id && editing.colIds.includes(colId)
                      const focused = focusCell?.rowId === row.id && focusCell.colId === colId
                      const opensOnClick = meta?.colDef.singleClickEdit ?? singleClickEdit
                      const showGroup = meta?.colDef.showRowGroup
                      const groupHere =
                        groupDisplayType === 'custom' &&
                        row.getIsGrouped() &&
                        showGroup != null &&
                        showGroup !== false &&
                        (showGroup === true || showGroup === row.groupingColumnId)
                      const hideAgg =
                        !groupSuppressBlankHeader &&
                        row.getIsGrouped() &&
                        groupTotalPlace(row, groupTotalRow) != null &&
                        !isAutoGroupColumn(colId) &&
                        !groupHere
                      const rowData = rowDataOf(row)
                      const def = meta?.colDef
                      if (def?.enableCellChangeFlash) drawnNow.set(cell.id, { value: cell.getValue(), data: rowData })
                      const styled = def && (def.cellStyle || def.cellClass || def.cellClassRules)
                      const cellParams =
                        styled && def
                          ? { ...probeOf(row, colId, def), column: columnRef(colId, def), rowIndex: wideIndex }
                          : null
                      const cellClassName =
                        cellParams && def ? classesOf(def.cellClass, def.cellClassRules, cellParams) : ''
                      const customCellStyle =
                        cellParams && def
                          ? typeof def.cellStyle === 'function'
                            ? def.cellStyle(cellParams)
                            : def.cellStyle
                          : undefined
                      function blocksMouse() {
                        return suppressesMouse(cell.column, cell.getValue(), rowData)
                      }
                      function pressedControl(target: EventTarget | null) {
                        return target instanceof Element && Boolean(target.closest('input, textarea, button, select, a'))
                      }
                      return (
                        <td
                          key={cell.id}
                          data-cell={cell.id}
                          data-col={colId}
                          data-st-cell-class={cellClassName}
                          data-st-cell-style={Object.keys(customCellStyle ?? {}).join(',')}
                          data-st-row-paint={Object.keys(rowPaint).join(',')}
                          onMouseDown={(event) => {
                            if (event.button !== 0) return
                            if (blocksMouse()) return
                            if (pressedControl(event.target)) return
                            if (!editingThis) {
                              rootRef.current?.focus({ preventScroll: true })
                              setFocusCell({ rowId: row.id, colId })
                            }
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
                            if (blocksMouse() || suppressClickEdit || editingThis) return
                            if (!canEdit || !opensOnClick || pressedControl(event.target)) return
                            startEdit(row, colId, null)
                          }}
                          onDoubleClick={(event) => {
                            if (blocksMouse() || suppressClickEdit || editingThis) return
                            if (!canEdit || opensOnClick || pressedControl(event.target)) return
                            startEdit(row, colId, null)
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
                            focused ? 'st-cell-focus' : '',
                            editingThis ? 'st-cell-editing' : '',
                            cellClassName,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          style={{
                            ...rowPaint,
                            ...customCellStyle,
                            width: cell.column.getSize(),
                            ...(columnPinned === 'start'
                              ? pinOffset(cell.column.getStart('start'))
                              : columnPinned === 'end'
                                ? pinOffset(cell.column.getAfter('end'))
                                : null),
                          }}
                        >
                          {hideAgg ? null : editingThis && editing ? (
                            (() => {
                              const setup = editorFor(row, colId)
                              const def = setup.meta.colDef
                              return (
                                <CellEditorHost
                                  key={`${editing.rowId}:${colId}`}
                                  component={editorComponent(setup.editor, components)}
                                  initial={drafts.current[colId]}
                                  popup={setup.popup}
                                  position={setup.position}
                                  onDraft={(value) => {
                                    drafts.current[colId] = value
                                  }}
                                  onKey={(event) => onEditorKey(event, colId)}
                                  params={{
                                    ...setup.extra,
                                    ...setup.probe,
                                    column: columnRef(colId, def),
                                    eventKey: editing.startColId === colId ? editing.key : null,
                                    cellStartedEdit: editing.colId === colId,
                                    stopEditing: (cancel?: boolean) => stopEdit(cancel === true, true),
                                    parseValue: (text: string) => parseIncoming(row, colId, text),
                                    formatValue: (value: unknown) => setup.meta.format(value, rowData),
                                  }}
                                />
                              )
                            })()
                          ) : (
                            <CellSlot
                              cellId={cell.id}
                              slots={cellSlots}
                              draw={() =>
                                groupHere ? (
                                  <GroupCell
                                    row={row}
                                    dataGrid={dataGrid}
                                    levelColumnId={typeof showGroup === 'string' ? showGroup : undefined}
                                    suppressCount={
                                      (meta?.colDef.cellRendererParams as { suppressCount?: boolean } | undefined)
                                        ?.suppressCount === true
                                    }
                                  />
                                ) : (
                                  <dataGrid.FlexRender cell={cell} />
                                )
                              }
                            />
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

      {showPagePanel || selectCells ? (
        <div className="st-footer">
          {showPagePanel ? (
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
              {pageSizes.length > 0 ? (
                <label className="st-page-size">
                  Rows per page
                  <select
                    value={pageSize}
                    onChange={(event) => dataGrid.setPageSize(Number(event.target.value))}
                  >
                    {pageSizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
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

/** The data rows a group row's checkbox selects. `descendants` includes rows the filters hide. */
function groupLeaves<TData extends RowData>(
  dataGrid: { getCoreRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] } },
  row: Row<ShunyaFeatures, TData>,
  mode: 'descendants' | 'filteredDescendants',
) {
  if (mode === 'filteredDescendants') return row.getLeafRows().filter((item) => !item.getIsGrouped())
  const path = [...row.getParentRows(), row].filter((item) => item.groupingColumnId)
  return dataGrid
    .getCoreRowModel()
    .flatRows.filter((item) => path.every((group) => Object.is(item.getGroupingValue(group.groupingColumnId!), group.groupingValue)))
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
