/**
 * Row selection and the grid api.
 * `checkboxes: true` adds a checkbox column. A project can also draw its own from `node.isSelected`.
 */

import type { AggFunc } from './columnDefs'

export type SelectAllMode = 'all' | 'filtered' | 'currentPage'

export type RowSelectionOptions<TData> = {
  mode: 'singleRow' | 'multiRow'
  /** Default false. `true` selects on click and deselects on Ctrl-click. */
  enableClickSelection?: boolean | 'enableSelection' | 'enableDeselection'
  /** Plain click toggles a row instead of replacing the selection. Multi-row only. */
  enableSelectionWithoutKeys?: boolean
  isRowSelectable?: (params: { data: TData | undefined }) => boolean
  /** A first column of checkboxes. Shift-click a checkbox to select the rows between. */
  checkboxes?: boolean
  /** A select-all checkbox in that column's header. Multi-row only. Defaults to true. */
  headerCheckbox?: boolean
  /** The rows the header checkbox selects. Defaults to `'all'`. */
  selectAll?: SelectAllMode
}

export type SelectionSource = 'rowClicked' | 'checkboxSelected' | 'api'

/** One sorted column. The first item sorts first. */
export type SortModelItem = { colId: string; sort: 'asc' | 'desc' }

/** Each filtered column's filter value, by column id. */
export type FilterModel = Record<string, unknown>

/**
 * One column's layout, sort, and grouping. In `applyColumnState`, a field left out stays as it is
 * and `null` clears it.
 */
export type ColumnState = {
  colId: string
  width?: number
  /** A share of the free width. Takes precedence over `width`. */
  flex?: number | null
  hide?: boolean | null
  pinned?: 'left' | 'right' | null
  sort?: 'asc' | 'desc' | null
  /** Order among sorted columns, first sort first. */
  sortIndex?: number | null
  rowGroup?: boolean | null
  /** Order among grouped columns, outer group first. */
  rowGroupIndex?: number | null
  /** A built-in name, a name from `aggFuncs`, or a function. `null` turns aggregation off. */
  aggFunc?: string | AggFunc | null
}

/** `ui` is a click or drag in the grid. `flex` is the grid fitting flex columns to its width. */
export type ColumnEventSource = 'ui' | 'api' | 'flex'

/** `columns` holds the state of each column the change touched. */
export type ColumnEvent<TType extends string, TData> = {
  type: TType
  columns: ColumnState[]
  source: ColumnEventSource
  api: ShunyaGridApi<TData>
}

/** Fires while a column edge is dragged, then once more with `finished: true`. */
export type ColumnResizedEvent<TData> = ColumnEvent<'columnResized', TData> & { finished: boolean }
export type ColumnMovedEvent<TData> = ColumnEvent<'columnMoved', TData>
export type ColumnVisibleEvent<TData> = ColumnEvent<'columnVisible', TData>
export type ColumnPinnedEvent<TData> = ColumnEvent<'columnPinned', TData>
/** `columns` is every grouped column, outer group first. */
export type ColumnRowGroupChangedEvent<TData> = ColumnEvent<'columnRowGroupChanged', TData>
/** A column's `aggFunc` changed. */
export type ColumnValueChangedEvent<TData> = ColumnEvent<'columnValueChanged', TData>

/** Whether a column group shows its collapsed columns or all of them. */
export type ColumnGroupState = { groupId: string; open: boolean }

/** `columnGroups` holds each group that opened or closed. */
export type ColumnGroupOpenedEvent<TData> = {
  type: 'columnGroupOpened'
  columnGroups: ColumnGroupState[]
  source: 'ui' | 'api'
  api: ShunyaGridApi<TData>
}

export type ApplyColumnStateParams = {
  state?: ColumnState[]
  /** Applied to every column that `state` leaves out. */
  defaultState?: Omit<ColumnState, 'colId'>
  /** Puts the columns in `state` order. Columns it leaves out follow, in their current order. */
  applyOrder?: boolean
}

export type RowNode<TData> = {
  id: string
  data: TData | undefined
  rowIndex: number | null
  isSelected: () => boolean
  setSelected: (selected: boolean) => void
}

export type ShunyaGridApi<TData> = {
  getSelectedRows: () => TData[]
  getSelectedNodes: () => RowNode<TData>[]
  setNodesSelected: (params: { nodes: Array<{ id: string }>; newValue: boolean }) => void
  selectAll: (mode?: SelectAllMode) => void
  deselectAll: (mode?: SelectAllMode) => void
  /** Every column, in display order. The checkbox and group columns are left out. */
  getColumnState: () => ColumnState[]
  /** Returns false when a `colId` in `state` matches no column. The other columns still apply. */
  applyColumnState: (params: ApplyColumnStateParams) => boolean
  /** Back to the column defs: width, order, hide, pin, sort, grouping, and open column groups. */
  resetColumnState: () => void
  /** Every column group, open or closed. A group's id is its `groupId`. */
  getColumnGroupState: () => ColumnGroupState[]
  /** Opens or closes the listed groups. The others stay as they are. */
  setColumnGroupState: (state: ColumnGroupState[]) => void
  setColumnGroupOpened: (groupId: string, open: boolean) => void
  getSortModel: () => SortModelItem[]
  /** Replaces the sort. An empty list clears it. */
  setSortModel: (model: SortModelItem[]) => void
  getFilterModel: () => FilterModel
  /** Replaces every column filter. `null` clears them. The quick filter stays. */
  setFilterModel: (model: FilterModel | null) => void
  /** Zero-based. */
  paginationGetCurrentPage: () => number
  paginationGetTotalPages: () => number
  paginationGetPageSize: () => number
  /** Zero-based. Kept inside the pages there are. */
  paginationGoToPage: (page: number) => void
  paginationGoToNextPage: () => void
  paginationGoToPreviousPage: () => void
  paginationGoToFirstPage: () => void
  paginationGoToLastPage: () => void
}

export type SelectionChangedEvent<TData> = {
  type: 'selectionChanged'
  source: SelectionSource
  api: ShunyaGridApi<TData>
}

export type RowSelectedEvent<TData> = {
  type: 'rowSelected'
  data: TData | undefined
  rowIndex: number | null
  node: RowNode<TData>
  source: SelectionSource
  api: ShunyaGridApi<TData>
}

export type SortChangedEvent<TData> = { type: 'sortChanged'; api: ShunyaGridApi<TData> }

/** Fired when a column filter or the quick filter changes. */
export type FilterChangedEvent<TData> = { type: 'filterChanged'; api: ShunyaGridApi<TData> }

/** Fired when the page or the page size changes. */
export type PaginationChangedEvent<TData> = { type: 'paginationChanged'; api: ShunyaGridApi<TData> }

export type GridReadyEvent<TData> = {
  type: 'gridReady'
  api: ShunyaGridApi<TData>
}

export type SelectionMap = Record<string, true>

export function changedSelectionIds(prev: SelectionMap, next: SelectionMap) {
  const ids: string[] = []
  const seen = new Set<string>()
  for (const id of [...Object.keys(prev), ...Object.keys(next)]) {
    if (seen.has(id)) continue
    seen.add(id)
    if (Boolean(prev[id]) !== Boolean(next[id])) ids.push(id)
  }
  return ids
}

/**
 * Click rules for row selection.
 * Returns null when the click should leave the selection alone.
 */
export function selectionFromRowClick(input: {
  mode: 'singleRow' | 'multiRow'
  enableClickSelection?: boolean | 'enableSelection' | 'enableDeselection'
  enableSelectionWithoutKeys?: boolean
  current: SelectionMap
  rowId: string
  orderedIds: string[]
  selectableIds: Set<string>
  anchorId: string | null
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}): { next: SelectionMap; anchorId: string | null } | null {
  if (!input.selectableIds.has(input.rowId)) return null

  const click = input.enableClickSelection
  const selectByClick = click === true || click === 'enableSelection'
  const deselectByCtrl = click === true || click === 'enableDeselection'
  const modifier = input.ctrlKey || input.metaKey
  const multi = input.mode === 'multiRow'
  const selected = input.current[input.rowId] === true
  const withoutKeys = multi && input.enableSelectionWithoutKeys === true

  if (multi && input.shiftKey && (selectByClick || withoutKeys)) {
    if (!input.anchorId) return { next: only(input.rowId), anchorId: input.rowId }
    return {
      next: addRange(
        input.current,
        input.orderedIds,
        input.anchorId,
        input.rowId,
        input.selectableIds,
      ),
      anchorId: input.anchorId,
    }
  }

  if (modifier) {
    if (selected && (deselectByCtrl || withoutKeys)) {
      return { next: remove(input.current, input.rowId), anchorId: input.rowId }
    }
    if (!selected && (selectByClick || withoutKeys)) {
      return {
        next: multi ? add(input.current, input.rowId) : only(input.rowId),
        anchorId: input.rowId,
      }
    }
    return null
  }

  if (withoutKeys) {
    return {
      next: selected ? remove(input.current, input.rowId) : add(input.current, input.rowId),
      anchorId: input.rowId,
    }
  }

  if (selectByClick) return { next: only(input.rowId), anchorId: input.rowId }
  return null
}

function only(id: string): SelectionMap {
  return { [id]: true }
}

function add(current: SelectionMap, id: string): SelectionMap {
  return { ...current, [id]: true }
}

function remove(current: SelectionMap, id: string): SelectionMap {
  const next = { ...current }
  delete next[id]
  return next
}

function addRange(
  current: SelectionMap,
  orderedIds: string[],
  anchorId: string,
  rowId: string,
  selectableIds: Set<string>,
): SelectionMap {
  const start = orderedIds.indexOf(anchorId)
  const end = orderedIds.indexOf(rowId)
  if (start < 0 || end < 0) return add(current, rowId)
  const next = { ...current }
  const from = Math.min(start, end)
  const to = Math.max(start, end)
  for (let index = from; index <= to; index++) {
    const id = orderedIds[index]
    if (id && selectableIds.has(id)) next[id] = true
  }
  return next
}
