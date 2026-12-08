# @shunyadev/data-grid

Shunya Grid is a React data grid from Shunya, built on TanStack Table. `rowData` is an array of objects, and each column `field` is a key on those objects. The grid inserts its own styles. Sorting, filtering, and resizing are on unless a column turns them off.

## Install

React 18 or newer is required.

```sh
pnpm add @shunyadev/data-grid
npm install @shunyadev/data-grid
```

## Usage

```tsx
import { ShunyaDataGrid, type ColDef } from '@shunyadev/data-grid'

type Person = { name: string; joined: string; salary: number }

const people = [
  { name: 'Ada Lovelace', joined: '1843-01-01', salary: 120000 },
  { name: 'Grace Hopper', joined: '1952-01-01', salary: 140000 },
]

const columnDefs: ColDef<Person>[] = [
  { field: 'name' },
  { field: 'joined', cellDataType: 'dateString' },
  { field: 'salary', filterParams: { filterOptions: ['greaterThan', 'lessThan', 'inRange'] } },
]

export function PeopleGrid() {
  return <ShunyaDataGrid rowData={people} columnDefs={columnDefs} />
}
```

Each column's data type is read from its first non-empty value, or set with `cellDataType`. The type picks the filter: text, number, date, or boolean. The Shunya Grid web app in `apps/shunya-grid-webapp` has a page and a live grid for each feature.

## Column width

The grid takes the width of its container. A column uses `width`, or 220px when that is unset. `minWidth` and `maxWidth` bound it. Set `flex` to share the space left over: a column with `flex: 2` gets twice the spare width of one with `flex: 1`. `width` is ignored on a flex column. Dragging a column's edge turns flex off for that column.

## Height

`height` is the grid. A number is pixels. A string is a CSS length, such as `'40vh'` or `'calc(100vh - 80px)'`. The header stays put and the rows scroll inside it. Only the rows in view are drawn. Pass `suppressRowVirtualization` to draw every row. Leave `height` off and the grid grows with the rows, up to 1,000. A page taller than `height` scrolls too.

```tsx
<ShunyaDataGrid rowData={people} columnDefs={columnDefs} height="40vh" />
```

## Sort, filter, and pages from code

A column with `sort: 'asc'` or `'desc'` starts sorted. `sortIndex` orders several. `filter: 'set'` gives a column a checkbox list of its values, with a search box. Empty cells show as (Blanks). `filterParams.values` replaces the list. `floatingFilter: true` puts an input for that column's filter in a row under the header. It edits a filter with one input, and shows any other filter as text. `quickFilterText` is the quick filter's search text, so your own input can drive it. `quickFilter` still shows the built-in box.

`onGridReady` hands you the api. `getColumnState` returns each column's `width`, `flex`, `hide`, `pinned`, `sort`, `sortIndex`, `rowGroup`, `rowGroupIndex`, and `aggFunc`, in display order. `aggFunc: null` turns aggregation off. Save it and pass it back to `applyColumnState({ state, applyOrder: true })` to restore a layout. In `applyColumnState`, a field left out stays as it is and `null` clears it. `defaultState` applies to every column `state` leaves out, so `{ defaultState: { sort: null } }` clears every sort. It returns false when a `colId` matches no column. `resetColumnState` goes back to the column defs. `getSortModel` / `setSortModel` read and replace only the sort, as `[{ colId, sort }]`. `getFilterModel` / `setFilterModel` read and replace every column filter as `{ [colId]: filterValue }`. `null` clears them. `paginationGetCurrentPage`, `paginationGetTotalPages`, `paginationGetPageSize`, `paginationGoToPage`, and the next, previous, first, and last moves run the pages. Pages count from 0. `onSortChanged`, `onFilterChanged`, and `onPaginationChanged` fire after each change, from a click or from the api. `onColumnResized`, `onColumnMoved`, `onColumnVisible`, `onColumnPinned`, `onColumnRowGroupChanged`, and `onColumnValueChanged` (an `aggFunc` change) receive the changed columns' state and a `source`: `'ui'`, `'api'`, or `'flex'` when the grid fits flex columns to its width. A resize fires while the edge is dragged, then once with `finished: true`. Save `getColumnState` there to keep a user's layout. Column groups are kept apart: `getColumnGroupState` returns `[{ groupId, open }]`, `setColumnGroupState` and `setColumnGroupOpened` open or close groups, and `onColumnGroupOpened` fires with the groups that changed.

```tsx
<ShunyaDataGrid
  rowData={people}
  columnDefs={[{ field: 'name', sort: 'asc', floatingFilter: true }, { field: 'team', filter: 'set' }]}
  pagination
  quickFilterText={search}
  onGridReady={({ api }) => api.setFilterModel({ team: { filterType: 'set', values: ['Ops'] } })}
  onFilterChanged={({ api }) => save(api.getFilterModel())}
/>
```

A filter model names its kind in `filterType`. Text and number filters are `{ filterType: 'text', type: 'contains', filter: 'ann' }` and `{ filterType: 'number', type: 'inRange', filter: 1, filterTo: 9 }`. Date filters are `{ filterType: 'date', type: 'equals', dateFrom: '2024-05-01 00:00:00', dateTo: null }`. Two conditions are `{ filterType, operator: 'AND', conditions: [a, b] }`. A set filter is `{ filterType: 'set', values: ['Ops', null] }`, with dates as `YYYY-MM-DD` and `null` for blanks. A boolean filter is `{ filterType: 'text', type: 'true' }`. `setFilterModel` also reads the older shapes without `filterType`.

`getQuickFilterText` on a column returns the text the quick filter searches for that cell. `quickFilterParser` splits the search text into words, and `quickFilterMatcher(words, rowText)` decides a match. By default every word must appear somewhere in the row. `includeHiddenColumnsInQuickFilter` searches hidden columns too.

`sortingOrder: ['desc', 'asc', null]`, on the data grid or a column, sets the order a header click steps through. `comparator(a, b, nodeA, nodeB, isDescending)` on a column sorts it your way.

`paginationAutoPageSize` fits as many rows per page as the grid's `height` holds. `paginationPageSizeSelector` lists the page sizes to offer. `true` gives 20, 50, and 100, and `false` hides the list. `suppressPaginationPanel` hides the built-in panel, so your own controls can call `paginationGoToPage` and `paginationSetPageSize`.

## Row grouping

`rowGroup: true` on a column groups by it. `rowGroupPanelShow: 'always'` shows a bar above the header. Drag a header onto it to group, drag a chip to reorder, and press × to ungroup. `enableRowGroup: false` keeps a column out of it. `groupDisplayType` picks the layout: `'singleColumn'` puts every level in one group column, `'multipleColumns'` gives each level its own, `'groupRows'` draws each group as a full-width row, and `'custom'` draws the group in columns with `showRowGroup: true` or `showRowGroup: 'country'`. `autoGroupColumnDef` sets the group column's `headerName`, `width`, `pinned`, and `cellRendererParams: { suppressCount: true }`. `groupDefaultExpanded: 1` opens the first level, and `-1` opens all. `isGroupOpenByDefault` decides per group. `api.expandAll`, `collapseAll`, and `setRowNodeExpanded` open groups from code, and `onRowGroupOpened` fires for each change. `rowSelection.groupSelects: 'descendants'` gives group rows a checkbox that selects their rows, and `'filteredDescendants'` selects only the rows that pass the filters.

`aggFunc` receives `{ values, rowNode, colDef, column, api, context }`. `rowNode.allLeafChildren` holds the group's rows, so a weighted average can read other fields:

```tsx
aggFunc: ({ rowNode }) => {
  const rows = rowNode.allLeafChildren.map((node) => node.data!)
  const units = rows.reduce((sum, row) => sum + row.units, 0)
  return rows.reduce((sum, row) => sum + row.price * row.units, 0) / units
}
```

## Checkbox column

`rowSelection={{ mode: 'multiRow', checkboxes: true }}` adds a first column of checkboxes. Shift-click a checkbox to select the rows between. The header checkbox selects every row, or the rows `selectAll` names: `'filtered'` or `'currentPage'`. `headerCheckbox: false` removes it. A row `isRowSelectable` turns down has a disabled checkbox. Selection events from a checkbox have `source: 'checkboxSelected'`. Copying leaves the checkbox column out.

## Copying

The letters in a cell do not highlight. With `cellSelection`, press a cell and drag to another to select that rectangle. Copy cells, or Ctrl+C / Command+C while the grid is focused, copies it with a tab between cells and a new line between rows. Set `clipboard` to change those separators, for example `{ columnSeparator: ',', rowSeparator: ';' }`. The copied cells flash. With row selection, Copy row copies every selected row, and those rows flash. Copy cell with headers and Copy row with headers add a line of column names. A right-click on a different row still copies the selection. When nothing is selected, Copy cell and Copy row copy the cell or row under the pointer. Pass `contextMenuItems` and that list is the whole menu. Include `'copyCell'`, `'copyCellWithHeaders'`, `'copyRow'`, and `'copyRowWithHeaders'` to keep those. A custom action receives the row and cell under the pointer. `cellSelection` and `rowSelection` can both be set, and either one can be left unset. A click selects that cell and that row. A drag across cells leaves the selected rows as they are. `cellSelection={{ range: false }}` selects one cell and does not drag a rectangle. Ctrl+C copies the selected cells when any are selected, and the selected rows otherwise, without the header line.

```tsx
<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  cellSelection
  clipboard={{ columnSeparator: ',', rowSeparator: '\n' }}
  contextMenuItems={[
    'copyCell',
    'copyCellWithHeaders',
    'copyRow',
    'copyRowWithHeaders',
    { name: 'Log name', action: ({ data }) => console.log(data?.name) },
  ]}
/>
```

A click on a cell focuses it. Ctrl+V / Command+V pastes into the editable cells from the focused cell, or from the top-left selected cell, and one copied value fills every selected cell. Ctrl+X / Command+X cuts, and Delete clears the selected cells. `processCellForClipboard` and `processHeaderForClipboard` change copied text, `processCellFromClipboard` and `processDataFromClipboard` change pasted text, and `sendToClipboard` receives the text in place of the system clipboard. `copyHeadersToClipboard` adds the header line to every copy. `suppressClipboardPaste` and `suppressCutToClipboard` turn those off. The api has `copyToClipboard`, `copySelectedRowsToClipboard`, `copySelectedRangeToClipboard`, `cutToClipboard`, and `pasteFromClipboard`. `onPasteStart`, `onPasteEnd`, `onCutStart`, and `onCutEnd` fire around each one.

## Editing

`editable: true` on a column, or a function of the row. A double-click, Enter, F2, or typing on a focused cell opens its editor. Typing replaces the value with the typed key, and Backspace starts empty. `singleClickEdit` on the data grid, or on that column, opens it on one click, and `suppressClickEdit` keeps clicks from opening it. Enter writes the value, Escape restores the old one, and Tab moves to the next editable cell. `enterNavigatesVerticallyAfterEdit` moves down after Enter. The editor follows the column type: `text`, `number`, `date`, `dateString`, and `checkbox`. An editable boolean column toggles on click. Set `cellEditor` to `'largeText'`, `'select'`, a name in `components`, or your own component, with `cellEditorParams` such as `{ values: ['Ops', 'Sales'] }` for a select or `{ min, max, precision }` for a number. `cellEditorSelector` picks the editor per row. `cellEditorPopup` opens it in a popup, `'over'` or `'under'` the cell. A custom editor calls `onValueChange`, then `stopEditing`.

`valueParser` turns typed or pasted text into the stored value, and `valueSetter` writes it. `editType: 'fullRow'` edits a whole row at once and fires `onRowValueChanged`. `readOnlyEdit` leaves the row as it is and sends `onCellEditRequest`, so your state can apply the change. `undoRedoCellEditing` turns on Ctrl+Z and Ctrl+Shift+Z / Ctrl+Y, and keeps the last `undoRedoCellEditingLimit` changes. `onCellValueChanged` receives the row, the field, the new value, and a `source` such as `'edit'`, `'paste'`, or `'undo'`. `onCellEditingStarted` and `onCellEditingStopped` fire around each edit. The api has `startEditingCell`, `stopEditing`, `getEditingCells`, `getFocusedCell`, `setFocusedCell`, and the undo methods. Editable cells use `editableCellBackgroundColor`.

```tsx
<ShunyaDataGrid
  rowData={people}
  undoRedoCellEditing
  columnDefs={[
    { field: 'name', editable: true },
    { field: 'role', editable: true, cellEditor: 'select', cellEditorParams: { values: ['Ops', 'Sales'] } },
    { field: 'age', editable: true, cellDataType: 'number', valueParser: ({ newValue }) => Number(newValue) },
  ]}
  onCellValueChanged={({ data, field, newValue, source }) => console.log(data, field, newValue, source)}
/>
```

## Styling cells and rows

`cellStyle` on a column is a style object, or a function of the cell that returns one. `cellClass` is a class name, a list, or a function. `cellClassRules` keeps each class on the cell while its rule returns true. Each function receives `{ value, data, node, colDef, column, rowIndex, api, context }`. On the data grid, `rowStyle` and `rowClass` apply to every row, `getRowStyle` and `getRowClass` decide per row, and `rowClassRules` works like `cellClassRules`. They receive `{ data, node, rowIndex, api, context }`. They run again on every draw, so new `rowData`, edits, pastes, and rules that read your component's state update them. When you change a row object in place, call `api.refreshCells()`. It reads those cells again and updates the ones on screen, without redrawing the grid. A custom cell re-renders only when its value changed, unless you pass `force: true`. Pass `rowNodes` and `columns` to limit which cells. `redrawRows` mounts those cells fresh.

`enableCellChangeFlash: true` on a column flashes a cell when its value changes: from new `rowData` (matched by `getRowId`), an edit, a paste, or `refreshCells`. `suppressFlash: true` on `refreshCells` skips it. A change caused by a filter, such as a group total, flashes only with `allowShowChangeAfterFilter`. `cellFlashDuration` (500 ms) and `cellFadeDuration` (1000 ms) set the timing, and the `cellFlashBackgroundColor` theme param sets the color. `api.flashCells({ rowNodes, columns, flashDuration, fadeDuration })` flashes cells on demand. `api.redrawRows({ rowNodes })` builds those rows again from scratch, so custom cells mount fresh. A background in a row style paints every cell in that row. For a row class, give the cells the color: `.st-root tr.late > .st-td { background: #fde2e2 }`.

```tsx
<ShunyaDataGrid
  rowData={orders}
  columnDefs={[
    { field: 'item' },
    {
      field: 'total',
      cellClassRules: { 'st-low': ({ value }) => Number(value) < 10 },
      cellStyle: ({ value }) => (Number(value) > 100 ? { color: 'green', fontWeight: 600 } : null),
    },
  ]}
  getRowStyle={({ data }) => (data?.status === 'late' ? { background: '#fde2e2' } : undefined)}
  rowClassRules={{ late: ({ data }) => data?.status === 'late' }}
/>
```

## Custom cells

`cellRenderer` draws the cell. It receives the cell, the row, the column, the grid `api`, and `setValue`. Return a button, a list, or any other element. `setValue` writes `field` on the row and fires `onCellValueChanged`. `valueSetter` writes the value itself and the grid skips `field`. Return false to leave the cell unchanged. Put the new row into your state from `onCellValueChanged`, the same way an edit does. `cellRenderer` may be a name from `components`. `cellRendererParams` adds props, and a function there runs on each draw. `cellRendererSelector` picks a renderer for one row. `context` on the data grid is `context` on the cell. `refreshCell` draws the cell again. `setTooltip` sets the browser tooltip. `eGridCell` is the `td` after the first paint. Arrow keys move between buttons and links in the cell. `suppressMouseEventHandling` skips selecting the row, selecting cells, and editing. The row click still fires, with `isEventHandlingSuppressed`. `isFullWidthRow` draws that row as one cell, using `fullWidthCellRenderer`. `registerRowDragger` on a handle fires `onRowDragEnd` after the pointer moves. A button column has no `field`. `headerName` is the words in the header. A list that opens only while the cell is edited is `cellEditor`.

```tsx
const columnDefs = [
  {
    field: 'department',
    headerName: 'Department',
    suppressMouseEventHandling: true,
    cellRenderer: ({ data, setValue }) => (
      <select
        aria-label="Department"
        value={data?.department ?? ''}
        onChange={(event) => setValue(event.target.value)}
      >
        <option value="Engineering">Engineering</option>
        <option value="Research">Research</option>
      </select>
    ),
  },
  {
    headerName: 'Open',
    sortable: false,
    suppressMouseEventHandling: true,
    cellRenderer: ({ data }) => (
      <button type="button" onClick={() => open(data)}>Open</button>
    ),
  },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  onCellValueChanged={({ data, field, newValue }) => {
    setPeople((current) => current.map((row) => (row === data ? { ...row, [field]: newValue } : row)))
  }}
/>
```

## Themes

Three themes are built in: `themePrakash` ("light", the default, plum accent), `themeRatri` ("night", neutral black, light accent), and `themeJamuni` (jamun purple: plum-black, lighter plum accent). Pass `theme={themeRatri}`, adjust one with `themePrakash.withParams({ accentColor: '#22c55e' })`, or make your own with `createTheme`. `spacing` sets the menus and the default padding. `headerSpacing` is the header. `cellSpacing` is the body and the total rows. Each follows `spacing` when unset. `selectedRowBackgroundColor`, `selectedCellBackgroundColor`, and `copiedBackgroundColor` are the selected row, the selected cell, and the copy flash. Each is mixed from the accent until you set it. `editableCellBackgroundColor` is a muted gold wash on the background, so an editable column stands out. Any `--st-*` variable set in your CSS, such as `--st-accent-color`, wins over the theme.

## Styling the menus

The filter popup and column menu use these classes:

| Class | Element |
| --- | --- |
| `.st-menu` | Wraps a menu. Gets `.st-menu-open` while open. |
| `.st-menu-button` | The funnel or ⋮ button. |
| `.st-icon-on` | A funnel whose column is filtered. |
| `.st-menu-panel` | The popup. |

The popup opens in the browser's top layer, so `z-index` and `overflow` on the grid do not affect it. Selectors like `.orders .st-menu-panel` still match, and theme variables still apply.

Older versions rendered menus with `<details>`. Replace `.st-menu summary` with `.st-menu-button`, and `.st-menu[open]` with `.st-menu-open`.

## Browser support

The filter popup and column menu use the Popover API: Chrome and Edge 114 or later, Safari 17 or later, and Firefox 125 or later. In older browsers the grid still shows, sorts, and resizes, but those menus do not open.

React 18 or later.
