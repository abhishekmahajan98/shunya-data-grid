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
  onGridReady={({ api }) => api.setFilterModel({ team: { values: ['Ops'] } })}
  onFilterChanged={({ api }) => save(api.getFilterModel())}
/>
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

## Editing

`editable: true` on a column. A double-click opens a text or number input. `singleClickEdit` on the data grid, or on that column, opens it on one click. Enter writes the value onto the row. Escape restores the old one. `onCellValueChanged` receives the row, the field, and the new value. `cellEditor` draws your own control, such as a dropdown: call `onValueChange`, then `stopEditing`. Editable cells use `editableCellBackgroundColor`.

```tsx
<ShunyaDataGrid
  rowData={people}
  columnDefs={[{ field: 'role', headerName: 'Role', editable: true }]}
  onCellValueChanged={({ data, field, newValue }) => console.log(data, field, newValue)}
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
