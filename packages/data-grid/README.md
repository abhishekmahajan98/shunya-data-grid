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
  { field: 'joined', cellDataType: 'date' },
  { field: 'salary' },
]

export function PeopleGrid() {
  return <ShunyaDataGrid rowData={people} columnDefs={columnDefs} />
}
```

Each column's data type is read from its first non-empty value, or set with `cellDataType`: `text`, `number`, `boolean`, or `date`. A `YYYY-MM-DD` string is a date. The type picks the filter. `value` reads a cell that is not `field`. `format` is the string on screen. `parse` is the value stored from an edit or a paste. `align` places the header and the cells: `left`, `center`, or `right`. A number stays on the right until you set it. The Shunya Grid web app in `apps/shunya-grid-webapp` has a page and a live grid for each feature.

Tab reaches the grid, and the arrow keys move the focused cell. The grid has the `grid` role, with `columnheader` cells that carry `aria-sort`, so screen readers announce the rows, the sort, and the focused cell.

## Column width

The grid takes the width of its container. A column uses `width`, or 220px when that is unset. `minWidth` and `maxWidth` bound it. Set `flex` to share the space left over: a column with `flex: 2` gets twice the spare width of one with `flex: 1`. `width` is ignored on a flex column. Dragging a column's edge turns flex off for that column.

## Height

`height` is the grid. A number is pixels. A string is a CSS length, such as `'40vh'` or `'calc(100vh - 80px)'`. The header stays put and the rows scroll inside it. Only the rows in view are drawn. Pass `suppressRowVirtualization` to draw every row. Leave `height` off and the grid grows to fit every row, so set `height` for thousands of rows. A page taller than `height` scrolls too. With no rows to show, the grid says so; `noRowsMessage` sets the words.

```tsx
<ShunyaDataGrid rowData={people} columnDefs={columnDefs} height="40vh" />
```

## Sort, filter, and pages from code

A column with `sort: 'asc'` or `'desc'` starts sorted. `sortIndex` orders several. The funnel on a column filters it: text contains, a number or a date keeps rows between From and To, and a boolean is yes or no. `filter: 'set'` gives a column a checkbox list of its values, with a search box. Empty cells show as (Blanks). `filterValues` replaces that list.

`onGridReady` hands you the api. `getColumnState` returns each column in display order, with `colId` and `width`, plus `flex`, `hide`, `pinned`, `sort`, `sortIndex`, `rowGroup`, `rowGroupIndex`, and `aggFunc` when that column has them. Save it and pass it to `applyColumnState({ state, applyOrder: true })` to restore a layout. Each object replaces that column, so a field left off is turned off, and a column left out of the list stays as it is. To clear every sort, call `setSortModel([])`. It returns false when a `colId` matches no column. `resetColumnState` goes back to the column defs. `getSortModel` / `setSortModel` read and replace only the sort, as `[{ colId, sort }]`. `getFilterModel` / `setFilterModel` read and replace every column filter as `{ [colId]: filterValue }`. `null` clears them. `page` reads the current page, and `setPage` moves to one. Pages count from 0. `onSortChanged`, `onFilterChanged`, and `onPageChange` fire after each change, from a click or from the api. `onPageChange` receives `page`, `pageCount`, `pageSize`, and `rowCount`. `onColumnStateChanged` fires after any column change: width, order, visibility, pin, sort, grouping, or `aggFunc`. It receives `columns`, the state of each column that changed, `state`, every column's state, and a `source`: `'ui'`, `'api'`, or `'flex'` when the grid fits flex columns to its width. A resize fires once, when the drag ends. Save `state` there to keep a user's layout. Column groups are kept apart: `getColumnGroupState` returns `[{ groupId, open }]`, and `setColumnGroupState` and `setColumnGroupOpened` open or close groups.

```tsx
<ShunyaDataGrid
  rowData={people}
  columnDefs={[{ field: 'name', sort: 'asc' }, { field: 'team', filter: 'set' }]}
  pagination
  onGridReady={({ api }) => api.setFilterModel({ team: { filterType: 'set', values: ['Ops'] } })}
  onFilterChanged={({ api }) => save(api.getFilterModel())}
/>
```

A filter model names its kind in `filterType`. Text is `{ filterType: 'text', filter: 'ann' }`. A number range is `{ filterType: 'number', filter: 1, filterTo: 9 }`, and a date range is `{ filterType: 'date', dateFrom: '2024-05-01 00:00:00', dateTo: null }`. Leave a bound null to leave that side open. A set filter is `{ filterType: 'set', values: ['Ops', null] }`, with dates as `YYYY-MM-DD` and `null` for blanks. A boolean filter is `{ filterType: 'boolean', value: true }`. `setFilterModel` also reads a plain string as text contains, and a plain boolean as yes or no.

A header click steps through ascending, descending, and no sort. Shift-click adds another column to the sort. `comparator(a, b)` on a column orders two values for an ascending sort, and the grid reverses it for descending.

`pagination` shows Previous, Next, and the page count. `pageSize` is how many rows each page holds, and it defaults to 10.

`loading` covers the grid and blocks it. The rows stay, blurred. `loadingBackgroundColor` is a translucent mix of the background until you set it, and `loadingBlur` is the blur, 8px until you set it. Pass `loadingOverlay` to draw your own loader. Otherwise the grid shows a zero, a ring in the accent color.

## Row grouping

`rowGroup: true` on a column groups by it. Group and Ungroup are in the column menu. `enableRowGroup: false` leaves that item off. `rowGroupIndex` sets the order, outer group first. `groupDisplayType` picks the layout: `'singleColumn'` puts every level in one group column, `'multipleColumns'` gives each level its own, and `'groupRows'` draws each group as a full-width row. `autoGroupColumnDef` sets the group column's `headerName`, `width`, `pinned`, and `suppressCount`. `groupDefaultExpanded: 1` opens the first level, and `-1` opens all. `isGroupOpenByDefault` decides per group. `api.expandAll`, `collapseAll`, and `setRowNodeExpanded` open groups from code, and `onRowGroupOpened` fires for each change. `rowSelection.groupSelects: 'descendants'` gives group rows a checkbox that selects their rows, and `'filteredDescendants'` selects only the rows that pass the filters.

`aggFunc` receives `{ values, rowNode, colDef, column, api, context }`. `rowNode.allLeafChildren` holds the group's rows, so a weighted average can read other fields:

```tsx
aggFunc: ({ rowNode }) => {
  const rows = rowNode.allLeafChildren.map((node) => node.data!)
  const units = rows.reduce((sum, row) => sum + row.units, 0)
  return rows.reduce((sum, row) => sum + row.price * row.units, 0) / units
}
```

## Checkbox column

`rowSelection={{ mode: 'multi' }}` selects rows. A click selects that row. Ctrl-click or Command-click toggles it. Shift-click selects the rows from the last click to this one. `mode: 'single'` keeps one row. `checkboxes: true` adds a first column of checkboxes, and Shift-click on a checkbox selects the rows between. The header checkbox selects every row. `headerCheckbox: false` removes it. A row `isRowSelectable` turns down has a disabled checkbox. `selectAll` selects every row, and in `'single'` mode it selects the first. `deselectAll` clears the selection. Selection events from a checkbox have `source: 'checkboxSelected'`. Copying leaves the checkbox column out. `selectedRowIds` makes the selection yours: keep that list in state and set it from `onSelectionChanged` with `api.getSelectedNodes()`. Leave it off and the grid keeps the selection.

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

A click on a cell focuses it. Ctrl+V / Command+V pastes into the editable cells from the focused cell, or from the top-left selected cell, and one copied value fills every selected cell. Ctrl+X / Command+X cuts, and Delete clears the selected cells. `processCellForClipboard` changes copied text and `processCellFromClipboard` changes pasted text, one cell at a time. `copyHeadersToClipboard` adds the header line to every copy. `suppressClipboardPaste` and `suppressCutToClipboard` turn those off. The api has `copyToClipboard`, `cutToClipboard`, and `pasteFromClipboard`.

## Editing

`editable: true` on a column, or a function of the row. A double-click, Enter, F2, or typing on a focused cell opens its editor. Typing replaces the value with the typed key, and Backspace starts empty. `singleClickEdit` on the data grid, or on that column, opens it on one click, and `suppressClickEdit` keeps clicks from opening it. Enter writes the value and moves to the cell below. Escape restores the old one, and Tab moves to the next editable cell. The editor follows the column type: `text`, `number`, `date`, and `checkbox`. An editable boolean column toggles on click. Set `cellEditor` to `'select'` or to your own component. `cellEditorParams` passes `{ values: ['Ops', 'Sales'] }` to a select, or `{ min, max, precision }` to a number. A custom editor calls `onValueChange` with what was entered, and `stopEditing` writes it.

The grid leaves your row objects as they are. An edit or a paste writes an updated copy of the row, and `onCellValueChanged` receives that copy as `data`. Put it into your state to keep it, since a new `rowData` array replaces the grid's copy. `parse` turns an edited or pasted value into the stored value, and the grid writes that onto `field`. `onCellValueChanged` receives the row, the field, the new value, and a `source` such as `'edit'` or `'paste'`. `onCellEditingStarted` and `onCellEditingStopped` fire around each edit. The api has `startEditingCell`, `stopEditing`, `getEditingCells`, `getFocusedCell`, and `setFocusedCell`. Editable cells use `editableCellBackgroundColor`.

```tsx
<ShunyaDataGrid
  rowData={people}
  columnDefs={[
    { field: 'name', editable: true },
    { field: 'role', editable: true, cellEditor: 'select', cellEditorParams: { values: ['Ops', 'Sales'] } },
    { field: 'age', editable: true, cellDataType: 'number', parse: ({ value }) => Number(value) },
  ]}
  onCellValueChanged={({ data, field, newValue, source }) => console.log(data, field, newValue, source)}
/>
```

## Styling cells and rows

`cellStyle` on a column is a style object, or a function of the cell that returns one. `cellClass` is a class name, or a function that returns one. Each function receives `{ value, data, node, colDef, column, rowIndex, api, context }`. On the data grid, `rowStyle` and `rowClass` do the same for a row. They receive `{ data, node, rowIndex, api, context }`. They run again when a row draws, so new `rowData`, edits, and pastes update them. A row draws again when its data, its selection, or the columns change. When you change a row object in place, or a function reads something outside the row, call `api.refreshCells()` to draw every row again.

`enableCellChangeFlash: true` on a column flashes a cell when its value changes: from new `rowData` (matched by `getRowId`), an edit, a paste, or `refreshCells`. `suppressFlash: true` on `refreshCells` skips it. A change caused by a filter, such as a group total, does not flash. The CSS variables `--st-cell-flash-duration` (500ms) and `--st-cell-fade-duration` (1000ms) set the timing, and the `cellFlashBackgroundColor` theme param sets the color. `api.flashCells({ rowNodes, columns, flashDuration, fadeDuration })` flashes cells on demand. A background in a row style paints every cell in that row. For a row class, give the cells the color: `.st-root tr.late > .st-td { background: #fde2e2 }`.

```tsx
<ShunyaDataGrid
  rowData={orders}
  columnDefs={[
    { field: 'item' },
    {
      field: 'total',
      cellClass: ({ value }) => (Number(value) < 10 ? 'st-low' : undefined),
      cellStyle: ({ value }) => (Number(value) > 100 ? { color: 'green', fontWeight: 600 } : null),
    },
  ]}
  rowStyle={({ data }) => (data?.status === 'late' ? { background: '#fde2e2' } : undefined)}
  rowClass={({ data }) => (data?.status === 'late' ? 'late' : undefined)}
/>
```

## Custom cells

`cellRenderer` draws the cell. Pass the component. It receives the cell, the row, the column, the grid `api`, and `setValue`. Return a button, a list, or any other element. `setValue` writes `field` on a copy of the row and fires `onCellValueChanged`. Put the new row into your state from `onCellValueChanged`, the same way an edit does. `context` on the data grid is `context` on the cell. Arrow keys move between buttons and links in the cell. A click on a button, link, or input inside the cell does not select the row, select cells, or open the editor. A button column has no `field`. `headerName` is the words in the header. A list that opens only while the cell is edited is `cellEditor`.

```tsx
const columnDefs = [
  {
    field: 'department',
    headerName: 'Department',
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
