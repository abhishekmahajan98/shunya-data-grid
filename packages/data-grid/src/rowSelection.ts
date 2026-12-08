/**
 * Row selection and the grid api.
 * `checkboxes: true` adds a checkbox column. A project can also draw its own from `node.isSelected`.
 */

import type { AggFunc } from './columnDefs'
import type { ColumnFilterModel } from './dataTypes'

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
  /**
   * What a group row's checkbox selects. `'self'`, the default, gives group rows no checkbox.
   * `'descendants'` selects every data row in the group. `'filteredDescendants'` skips rows the filters hide.
   */
  groupSelects?: 'self' | 'descendants' | 'filteredDescendants'
}

export type SelectionSource = 'rowClicked' | 'checkboxSelected' | 'api'

/** One sorted column. The first item sorts first. */
export type SortModelItem = { colId: string; sort: 'asc' | 'desc' }

/** Each filtered column's filter value, by column id. */
export type FilterModel = Record<string, ColumnFilterModel>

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

/**
 * Fires after any column change: width, order, visibility, pin, sort, grouping, or `aggFunc`.
 * `columns` holds each column that changed. `state` is every column, as `getColumnState` returns it.
 * `source` is `ui` for a click or drag, `api` for an api call, `flex` for the grid fitting flex columns to its width.
 * While a column edge is dragged it fires with `finished: false`, then once more with `finished: true`.
 */
export type ColumnStateChangedEvent<TData> = {
  type: 'columnStateChanged'
  columns: ColumnState[]
  state: ColumnState[]
  source: 'ui' | 'api' | 'flex'
  finished: boolean
  api: ShunyaGridApi<TData>
}

/** Whether a column group shows its collapsed columns or all of them. */
export type ColumnGroupState = { groupId: string; open: boolean }

export type ApplyColumnStateParams = {
  state?: ColumnState[]
  /** Applied to every column that `state` leaves out. */
  defaultState?: Omit<ColumnState, 'colId'>
  /** Puts the columns in `state` order. Columns it leaves out follow, in their current order. */
  applyOrder?: boolean
}

export type RowNode<TData> = {
  id: string
  /** Absent on a group row. */
  data: TData | undefined
  rowIndex: number | null
  /** True on a group row. */
  group: boolean
  /** 0 for the outer groups and for rows when nothing is grouped. One more for each level in. */
  level: number
  /** The value this group row stands for. Undefined on a data row. */
  key: unknown
  /** The grouped column's id on a group row. */
  field: string | undefined
  expanded: boolean
  setExpanded: (open: boolean) => void
  /** Every data row inside this group. Empty on a data row. */
  allLeafChildren: RowNode<TData>[]
  /** The rows one level in: groups, or data rows at the last level. */
  childrenAfterGroup: RowNode<TData>[]
  parent: RowNode<TData> | null
  isSelected: () => boolean
  setSelected: (selected: boolean) => void
}

/** A cell, by the row's display index and the column id. */
export type CellPosition = { rowIndex: number; colId: string }

export type ClipboardCopyParams = { includeHeaders?: boolean }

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
  paginationSetPageSize: (size: number) => void
  /** Rows across every page, after filtering. */
  paginationGetRowCount: () => number
  /** The rows drawn now, top to bottom, group rows included. */
  getDisplayedRowCount: () => number
  getDisplayedRowAtIndex: (index: number) => RowNode<TData> | undefined
  /** Opens every group row. */
  expandAll: () => void
  collapseAll: () => void
  /** `expandParents` also opens the groups around it. */
  setRowNodeExpanded: (node: { id: string }, expanded: boolean, expandParents?: boolean) => void
  getFocusedCell: () => CellPosition | null
  setFocusedCell: (rowIndex: number, colKey: string) => void
  /** `key` is typed into the editor, as if that key had opened it. */
  startEditingCell: (params: { rowIndex: number; colKey: string; key?: string }) => void
  /** Keeps the edit. `true` throws it away. */
  stopEditing: (cancel?: boolean) => void
  getEditingCells: () => CellPosition[]
  /** Needs `undoRedoCellEditing`. */
  undoCellEditing: () => void
  redoCellEditing: () => void
  getCurrentUndoSize: () => number
  getCurrentRedoSize: () => number
  /**
   * Draws every row again from its data. Use it after changing row objects in place, or when a
   * `valueGetter` or style reads something outside the row. Changed cells in `enableCellChangeFlash`
   * columns flash unless `suppressFlash`.
   */
  refreshCells: (params?: { suppressFlash?: boolean }) => void
  /** Flashes cells now. Leave out `rowNodes` or `columns` for every drawn row or column. Durations are in ms. */
  flashCells: (params?: {
    rowNodes?: { id: string }[]
    columns?: string[]
    flashDuration?: number
    fadeDuration?: number
  }) => void
  /** The selected cells, or else the selected rows, or else the focused cell. */
  copyToClipboard: (params?: ClipboardCopyParams) => void
  /** Copies the selected cells, then empties the editable ones. */
  cutToClipboard: () => void
  /** Reads the clipboard and pastes at the selected cells or the focused cell. */
  pasteFromClipboard: () => void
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

/** A group row opened or closed. */
export type RowGroupOpenedEvent<TData> = {
  type: 'rowGroupOpened'
  node: RowNode<TData>
  expanded: boolean
  api: ShunyaGridApi<TData>
}

/** What wrote a cell. `api` is a renderer's `setValue`. */
export type CellChangeSource = 'edit' | 'paste' | 'cut' | 'delete' | 'undo' | 'redo' | 'api'

export type CellEditingStartedEvent<TData> = {
  type: 'cellEditingStarted'
  rowIndex: number
  colId: string
  data: TData | undefined
  node: RowNode<TData>
  value: unknown
  api: ShunyaGridApi<TData>
}

export type CellEditingStoppedEvent<TData> = Omit<CellEditingStartedEvent<TData>, 'type'> & {
  type: 'cellEditingStopped'
  oldValue: unknown
  newValue: unknown
  /** False when the edit was cancelled or kept the same value. */
  valueChanged: boolean
}

/** With `readOnlyEdit`, the grid asks for this change instead of writing it. */
export type CellEditRequestEvent<TData> = {
  type: 'cellEditRequest'
  data: TData | undefined
  node: RowNode<TData>
  colId: string
  field: string | undefined
  rowIndex: number
  oldValue: unknown
  newValue: unknown
  source: CellChangeSource
  api: ShunyaGridApi<TData>
}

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
