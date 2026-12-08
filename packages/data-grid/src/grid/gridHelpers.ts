import { useEffect, useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { Column, Row, RowData } from '@tanstack/react-table'
import { columnMeta, type ColDef, type SortDirection } from '../core/columnDefs'
import type { ShunyaFeatures } from '../core/features'
import type { CellPosition, ClipboardCopyParams, SelectAllMode } from '../core/api'
import { isAutoGroupColumn } from '../grouping/AutoGroupColumn'
import { SELECTION_COLUMN_ID } from '../selection/SelectionColumn'
import type { ShunyaDataGridProps } from './ShunyaDataGrid'

/** Calls `fire` after a render where `key` changed. Not on the first render. */
export function useChangeEvent(key: unknown, fire: () => void) {
  const prev = useRef(key)
  const fireRef = useRef(fire)
  fireRef.current = fire
  useEffect(() => {
    if (Object.is(prev.current, key)) return
    prev.current = key
    fireRef.current()
  }, [key])
}

export function shownHeader(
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

export function sortIndicator(sorted: false | 'asc' | 'desc') {
  if (sorted === 'asc') return ' ↑'
  if (sorted === 'desc') return ' ↓'
  return ''
}

export function defaultGetRowId<TData>(row: TData, index: number) {
  if (typeof row === 'object' && row !== null && 'id' in row) {
    const id = (row as { id?: unknown }).id
    if (id != null && id !== '') return String(id)
  }
  return String(index)
}

export function pinClass(pinned: false | 'start' | 'end') {
  if (pinned === 'start') return 'st-pin-start'
  if (pinned === 'end') return 'st-pin-end'
  return ''
}

export function pinOffset(px: number): CSSProperties {
  return { '--st-pin-offset': `${px}px` } as CSSProperties
}

export function numClass(column: { columnDef: object }) {
  return (column.columnDef as { cellDataType?: string }).cellDataType === 'number' ? 'st-num' : ''
}

export function alignClass(column: { columnDef: object }, which: 'headerAlign' | 'cellAlign') {
  const align = (column.columnDef as { meta?: { headerAlign?: string; cellAlign?: string } }).meta?.[which]
  return align === 'left' || align === 'center' || align === 'right' ? `st-align-${align}` : ''
}

export function suppressesMouse<TData>(column: { columnDef: object }, value: unknown, data: TData | undefined) {
  const flag = columnMeta<TData>(column)?.colDef.suppressMouseEventHandling
  if (typeof flag === 'function') return flag({ value, data }) === true
  return flag === true
}

export const defaultSortingOrder: SortDirection[] = ['asc', 'desc', null]

/** The next step of a header click from `current`. */
export function nextSort(order: SortDirection[], current: SortDirection) {
  const steps = order.length > 0 ? order : defaultSortingOrder
  const at = steps.indexOf(current)
  return steps[(at + 1) % steps.length] ?? null
}

/** The cell being edited, and the key that opened it. */
export type EditSession = { rowId: string; colId: string; key: string | null }

export type CellChange = { rowId: string; colId: string; oldValue: unknown; newValue: unknown }

/** A printable key with no Ctrl or Command opens the editor with that key. */
export function isTypingKey(event: ReactKeyboardEvent) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
}

export function pressedInsideControl(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest('input, textarea, select, button, a[href], [contenteditable="true"]'))
  )
}

/** The editor a column gets when it names none. */
export function defaultEditor(base: string | undefined) {
  if (base === 'number' || base === 'date' || base === 'dateString') return base
  if (base === 'boolean') return 'checkbox'
  return 'text'
}

export function cellIdOf(cell: { rowId: string; colId: string }) {
  return `${cell.rowId}_${cell.colId}`
}

export function rowClickSuppressed<TData>(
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
export function pinningWith(pinning: { start: string[]; end: string[] }, checkboxes: boolean) {
  const start = pinning.start.filter((id) => id !== SELECTION_COLUMN_ID)
  return { start: checkboxes && start.length > 0 ? [SELECTION_COLUMN_ID, ...start] : start, end: pinning.end }
}

/**
 * The new order of a sort or grouping list. `on` false or null drops a column, true adds it at the end.
 * An `index` puts that column ahead of the ones without one.
 */
export function placeAll(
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

export function isInternalColumn(id: string) {
  return isAutoGroupColumn(id) || id === SELECTION_COLUMN_ID
}

/** Every leaf column in display order, grouped ones included. The table's leaf list drops a grouped column. */
export function leafColumns<TData extends RowData>(dataGrid: {
  getAllFlatColumns: () => Column<ShunyaFeatures, TData>[]
  state: { columnOrder: string[] }
}) {
  const leaves = dataGrid.getAllFlatColumns().filter((column) => column.columns.length === 0)
  const byId = new Map(leaves.map((column) => [column.id, column]))
  const first = dataGrid.state.columnOrder.flatMap((id) => byId.get(id) ?? [])
  return [...first, ...leaves.filter((column) => !first.includes(column))]
}

export function hasFloatingFilter(column: { columnDef: object; getCanFilter: () => boolean }) {
  return (column.columnDef as { floatingFilter?: boolean }).floatingFilter === true && column.getCanFilter()
}

export function rowDataOf<TData extends RowData>(row: Row<ShunyaFeatures, TData>) {
  return row.getIsGrouped() ? undefined : row.original
}

export type GridTable<TData extends RowData> = {
  getCoreRowModel: () => { rowsById: Record<string, Row<ShunyaFeatures, TData>> }
  getPrePaginatedRowModel: () => { rowsById: Record<string, Row<ShunyaFeatures, TData>> }
  getGroupedRowModel: () => { flatRows: Row<ShunyaFeatures, TData>[] }
}

/** A data row or a group row by id, or undefined. */
export function findRow<TData extends RowData>(dataGrid: GridTable<TData>, id: string) {
  return dataGrid.getPrePaginatedRowModel().rowsById[id] ?? dataGrid.getCoreRowModel().rowsById[id]
}

/** Every group row open, as a map, so one of them can then close. */
export function allExpanded<TData extends RowData>(dataGrid: GridTable<TData>) {
  const open: Record<string, boolean> = {}
  for (const row of dataGrid.getGroupedRowModel().flatRows) if (row.getIsGrouped()) open[row.id] = true
  return open
}

/** Grid work the api calls into. Set on each render. */
export type GridActions<TData extends RowData> = {
  focusedPosition: () => CellPosition | null
  focus: (cell: { rowId: string; colId: string }) => void
  startEdit: (row: Row<ShunyaFeatures, TData>, colId: string, key: string | null) => void
  stopEdit: (cancel: boolean, refocus: boolean) => void
  undo: () => void
  redo: () => void
  copy: (params: ClipboardCopyParams | undefined) => void
  cut: () => void
  paste: (text: string) => void
}

export function groupTotalPlace<TData extends RowData>(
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
export function withGroupTotals<TData extends RowData>(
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

/** The data rows a group row's checkbox selects. `descendants` includes rows the filters hide. */
export function groupLeaves<TData extends RowData>(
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

export function rowsForMode<TData extends RowData>(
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

/** The column as handlers see it: the id, and `field` when the column has one. */
export function columnRef<TData>(id: string, def: ColDef<TData>) {
  return { id, ...(def.field != null ? { field: def.field } : {}) }
}

/** Rows down and columns right for each arrow key. */
export const arrowSteps: Partial<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}
