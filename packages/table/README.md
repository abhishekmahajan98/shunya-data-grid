# @shunya/table

A React table on TanStack Table. `rowData` is an array of objects, and each column `field` is a key on those objects. The grid inserts its own styles. Sorting, filtering, and resizing are on unless a column turns them off.

## Usage

```tsx
import { ShunyaTable, type ColDef } from '@shunya/table'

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
  return <ShunyaTable rowData={people} columnDefs={columnDefs} />
}
```

Each column's data type is read from its first non-empty value, or set with `cellDataType`. The type picks the filter: text, number, date, or boolean. The docs app in `apps/docs` has a page and a live grid for each feature.

## Column width

The grid takes the width of its container. A column uses `width`, or 220px when that is unset. `minWidth` and `maxWidth` bound it. Set `flex` to share the space left over: a column with `flex: 2` gets twice the spare width of one with `flex: 1`. `width` is ignored on a flex column. Dragging a column's edge turns flex off for that column.

## Height

`height` is the grid. A number is pixels. A string is a CSS length, such as `'40vh'` or `'calc(100vh - 80px)'`. The header stays put and the rows scroll inside it. Only the rows in view are drawn. Pass `suppressRowVirtualization` to draw every row. Leave `height` off and the grid grows with the rows, up to 1,000. A page taller than `height` scrolls too.

```tsx
<ShunyaTable rowData={people} columnDefs={columnDefs} height="40vh" />
```

## Compact

`compact` tightens the padding and margins in the rows, the header, and the menus. Text and icons stay the same size.

```tsx
<ShunyaTable rowData={people} columnDefs={columnDefs} compact />
```

## Copying

Highlight the letters in a cell and copy them as usual. Right-click a cell for Copy cell and Copy row, which copy the text the cell shows. Pass `contextMenuItems` and that list is the whole menu. Include `'copyCell'` and `'copyRow'` to keep those. A custom action receives the row and cell under the pointer. `cellSelection` is ignored when `rowSelection` is set, so a grid selects rows or cells.

```tsx
<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  cellSelection
  contextMenuItems={[
    'copyCell',
    'copyRow',
    { name: 'Log name', action: ({ data }) => console.log(data?.name) },
  ]}
/>
```

## Themes

Three themes are built in: `themePrakash` ("light", the default, plum accent), `themeRatri` ("night", neutral black, light accent), and `themeJamuni` (jamun purple: plum-black, lighter plum accent). Pass `theme={themeRatri}`, adjust one with `themePrakash.withParams({ accentColor: '#22c55e' })`, or make your own with `createTheme`. Any `--st-*` variable set in your CSS, such as `--st-accent-color`, wins over the theme.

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
