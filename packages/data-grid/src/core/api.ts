/** The grid api, its events, and the row selection options. */

import type { AggFunc } from './columnDefs'
import type { ColumnFilterModel } from './dataTypes'

export type RowSelectionOptions<TData> = {
  /** `'single'` keeps one row. `'multi'` keeps many. A click selects, Ctrl toggles, Shift extends. */
  mode: 'single' | 'multi'
  isRowSelectable?: (params: { data: TData | undefined }) => boolean
  /** A first column of checkboxes. Shift-click a checkbox to select the rows between. */
  checkboxes?: boolean
  /** A select-all checkbox in that column's header. Multi only. Defaults to true. */
  headerCheckbox?: boolean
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
 * One column's layout, sort, and grouping. `getColumnState` includes a field only when it is set.
 * In `applyColumnState`, each object replaces that column: a field left off is turned off.
 * A column left out of the list stays as it is.
 */
export type ColumnState = {
  colId: string
  width?: number
  /** A share of the free width. Takes precedence over `width`. */
  flex?: number
  /** Present when the column is hidden. */
  hide?: boolean
  pinned?: 'left' | 'right'
  sort?: 'asc' | 'desc'
  /** Order among sorted columns, first sort first. */
  sortIndex?: number
  /** Present when the column is grouped. */
  rowGroup?: boolean
  /** Order among grouped columns, outer group first. */
  rowGroupIndex?: number
  /** A built-in name, a name from `aggFuncs`, or a function. Leave it off to turn aggregation off. */
  aggFunc?: string | AggFunc
}

/**
 * Fires after a column change: width, order, visibility, pin, sort, grouping, or `aggFunc`.
 * `columns` holds each column that changed. `state` is every column, as `getColumnState` returns it.
 * `source` is `ui` for a click or a finished drag, `api` for an api call, `flex` for the grid fitting flex columns to its width.
 * A resize fires once, when the drag ends.
 */
export type ColumnStateChangedEvent<TData> = {
  type: 'columnStateChanged'
  columns: ColumnState[]
  state: ColumnState[]
  source: 'ui' | 'api' | 'flex'
  api: ShunyaGridApi<TData>
}

/** Whether a column group shows its collapsed columns or all of them. */
export type ColumnGroupState = { groupId: string; open: boolean }

export type ApplyColumnStateParams = {
  state?: ColumnState[]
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
  /**
   * The cell value for a column id, or for a `field` when no column has that id.
   * A group row returns the aggregate. An unknown column returns `undefined`.
   */
  getValue: (colKey: string) => unknown
}

/** A cell, by the row's display index and the column id. */
export type CellPosition = { rowIndex: number; colId: string }

export type ClipboardCopyParams = { includeHeaders?: boolean }

export type ShunyaGridApi<TData> = {
  getSelectedRows: () => TData[]
  getSelectedNodes: () => RowNode<TData>[]
  setNodesSelected: (params: { nodes: Array<{ id: string }>; newValue: boolean }) => void
  /** Selects every row. In `'single'` mode, selects the first row. */
  selectAll: () => void
  deselectAll: () => void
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
  /** The current page. `page` is zero-based. */
  page: () => Page
  /** Moves to a page, kept inside the pages there are. `page` is zero-based. */
  setPage: (page: number) => void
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
  /**
   * Draws every row again from its data. Use it after changing row objects in place, or when a
   * `value` or style reads something outside the row. Changed cells in `enableCellChangeFlash`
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

/** The current page. `page` is zero-based. `rowCount` counts rows on every page, after filtering. */
export type Page = {
  page: number
  pageCount: number
  pageSize: number
  rowCount: number
}

/** Fired when the page changes. */
export type PageChangeEvent<TData> = Page & { api: ShunyaGridApi<TData> }

/** A group row opened or closed. */
export type RowGroupOpenedEvent<TData> = {
  type: 'rowGroupOpened'
  node: RowNode<TData>
  expanded: boolean
  api: ShunyaGridApi<TData>
}

/** What wrote a cell. `api` is a renderer's `setValue`. */
export type CellChangeSource = 'edit' | 'paste' | 'cut' | 'delete' | 'api'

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

export type GridReadyEvent<TData> = {
  type: 'gridReady'
  api: ShunyaGridApi<TData>
}

export type SelectionMap = Record<string, true>
