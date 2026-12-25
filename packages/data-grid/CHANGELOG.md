# @shunyadev/data-grid

## 0.3.0

### Minor Changes

- ba6c943: A row click includes the row node. `node.getValue` reads a column by id or field. Without `getRowId`, the row id is the index in `rowData`.

### Patch Changes

- ba6c943: The pagination footer picks the page size, jumps to a typed page, and moves with icon buttons.

## 0.2.1

### Patch Changes

- 488ddbb: Point the package README at the docs site.

## 0.2.0

### Minor Changes

- a8b9a80: `suppressMouseEventHandling` and `isEventHandlingSuppressed` are gone. A click on a button, link, or input inside a cell still does not select the row, select cells, or open the editor.
- a8b9a80: `rowStyle` and `rowClass` style a row. `cellStyle` and `cellClass` style a cell. A style is an object or a function. A class is a string or a function. `cellClassRules`, `rowClassRules`, and a list of class names are gone.
- 787c258: Style cells and rows conditionally: `cellStyle`, `cellClass`, and `cellClassRules` on columns, and `getRowStyle`, `getRowClass`, and `rowClassRules` on the data grid.
  
  Add `api.refreshCells` (with `suppressFlash`), which draws every row again from its data, and `api.flashCells`. `enableCellChangeFlash` on a column flashes changed cells, timed by the `--st-cell-flash-duration` and `--st-cell-fade-duration` CSS variables, colored by the `cellFlashBackgroundColor` theme param.
- a8b9a80: A column reads with `value`, shows with `format`, and stores an edit or paste with `parse`. Types are text, number, boolean, and date. One `align` places the header and the cells. `cellRenderer` is a component. `valueSetter`, `dataTypeDefinitions`, and `cellRendererParams` are gone. The group column uses `suppressCount`.
- a8b9a80: Column state no longer uses `null` to clear one field, and `defaultState` is gone. Each object passed to `applyColumnState` replaces that column. A resize reports one `onColumnStateChanged` when the drag ends.
- a8b9a80: Remove `columnPanel`. Show and hide columns from the header menu: Hide, and Choose columns.
- a8b9a80: Remove the bar above the headers. The search box, `quickFilterText`, and the group panel are gone. Group and Ungroup stay on the column menu, and each column keeps its own filter.
- 1c375a4: Edit cells with built-in text, large text, number, date, select, and checkbox editors, popups, Tab and typing to start, `readOnlyEdit`, undo and redo (`undoRedoCellEditing: true` keeps 10 changes, a number keeps that many), and editing events and api. Add `valueParser` on columns and data types.
  
  Paste and cut, with `processCellForClipboard`, `processCellFromClipboard`, and `copyToClipboard`, `cutToClipboard`, and `pasteFromClipboard` on the api. Copy writes formatted values.
  
  Row grouping gets `groupDisplayType` (`singleColumn`, `multipleColumns`, `groupRows`), `autoGroupColumnDef`, `groupDefaultExpanded`, `isGroupOpenByDefault`, a drag-to-group panel, expand api and `onRowGroupOpened`, and group checkboxes with `groupSelects`. `aggFunc` receives `rowNode`, `colDef`, `column`, `api`, and `context`.
  
  Filter models carry `filterType`, set filter values are strings (`YYYY-MM-DD` for dates), and dates use `dateFrom` / `dateTo`. `setFilterModel` still reads the older shapes. Add `getQuickFilterText`, `quickFilterParser`, `quickFilterMatcher`, `sortingOrder`, `comparator`, `paginationAutoPageSize`, `paginationPageSizeSelector` (20, 50, 100 by default), and `suppressPaginationPanel`.
- a8b9a80: Editors fill the cell. `largeText`, `dateString`, popup editors, and `enterNavigatesVerticallyAfterEdit` are gone. Enter commits and moves down. `cellEditor` is a built-in name or a component, not a name from `components`.
- a8b9a80: Full-width rows are gone. `isFullWidthRow`, `fullWidthCellRenderer`, and `components` are removed. A group row still spans the grid.
- 03e5c33: Edits, pastes, and undo leave your row objects as they are. The grid writes an updated copy of the row, and `onCellValueChanged` receives that copy as `data`. Put it into your state to keep the change; a new `rowData` array replaces the grid's copy. `valueSetter` writes onto the copy.
  
  Rows draw again only when their data, selection, focus, or the columns change, so moving focus, selecting cells, and editing no longer redraw every row.
- 03e5c33: Arrow keys move the focused cell, and Tab reaches the grid. The grid has the `grid` role, with `row`, `columnheader` (with `aria-sort`), and `gridcell` roles and `aria-activedescendant` on the focused cell. A grid with no rows shows `No rows to show`, or your `noRowsMessage`. A grid without `height` or pagination now shows every row; it stopped at 1,000 before.
- a8b9a80: Paging is `pagination`, `pageSize`, and a footer with Previous, Next, and the page count. `page` and `setPage` replace the pagination methods. `onPageChange` reports the page, page count, page size, and row count. Auto page size, the page size list, and a hidden footer are gone.
- a8b9a80: `readOnlyEdit` and `onCellEditRequest` are gone. An edit writes the cell, and `onCellValueChanged` receives the updated row.
- a8b9a80: Row selection is `mode: 'single'` or `'multi'`. A click selects, Ctrl toggles, and Shift extends. `selectAll` and `deselectAll` take no mode. `enableClickSelection`, `enableSelectionWithoutKeys`, and `selectAll: 'filtered' | 'currentPage'` are gone.
- d626422: `selectedRowIds` lets the parent own the selected rows. `loading` blurs the rows under a theme-colored veil. `loadingBackgroundColor` and `loadingBlur` set that veil. `loadingOverlay` replaces the zero ring.
- a8b9a80: Column filters are one control each. Text contains, a number or date keeps rows between two values, a boolean is yes or no, and `filter: 'set'` is a checklist (`filterValues` replaces the list). The quick filter matches visible cell text.
  
  Remove the condition menu, AND/OR joins, custom filter predicates, floating filters, `getQuickFilterText`, `quickFilterParser`, `quickFilterMatcher`, and `includeHiddenColumnsInQuickFilter`.
- 03e5c33: Remove features from 0.1 that few grids need, to keep the grid small:
  
  - `grandTotalRow` takes `'pinnedTop'` or `'pinnedBottom'`. The scrolling `'top'` and `'bottom'` positions are gone.
  - `alwaysShowGrandTotalRow` is gone. The grand total shows while there are rows.
  - `groupSuppressBlankHeader` is gone. A group with a total row leaves its own row blank.
  - `useShunyaDataGrid`, `createShunyaColumnHelper`, `shunyaFeatures`, and `coreFeatures` are no longer exported. Use `ShunyaDataGrid`.
  
  `onRowClicked`, `onRowDoubleClicked`, and context menu actions now report the row's display index as `rowIndex`.
- a8b9a80: A header click always steps through ascending, descending, and no sort. `sortingOrder` is gone. `comparator` is `(a, b) => number`.
- a8b9a80: Undo and redo are gone. `undoRedoCellEditing`, Ctrl+Z, and the undo api no longer restore an edit. An edit stays written.

### Patch Changes

- faf099c: Let a custom cell write its value and keep that click from selecting the row.
- a8b9a80: Number and date filters show From and To above the boxes. A date box no longer relies on a placeholder the browser hides.
- 6eb4e19: Read and set column state, sort, filters, and the page from the api, with sort, filter, and page events, and `onColumnStateChanged` for every column change. Add a set filter, floating filters, `quickFilterText`, a starting `sort` on a column, and a built-in checkbox column.

## 0.1.1

### Patch Changes

- 2d7cfc5: Report 0.1.0 from SHUNYA_DATA_GRID_VERSION.

## 0.1.0

### Minor Changes

- First public release.
