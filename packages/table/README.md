# @shunya/table

A React data grid on TanStack Table. Pass row data and column definitions; sorting, filtering, and resizing are on unless a column turns them off.

## Usage

```tsx
import { ShunyaTable, type ColDef } from '@shunya/table'
import '@shunya/table/styles.css'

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

## Themes

Three themes are built in: `themePrakash` ("light", the default), `themeRatri` ("night", dark), and `themeBindu` (the dot that was the first written zero: white, with a plum accent). Pass `theme={themeRatri}`, adjust one with `themePrakash.withParams({ accentColor: '#22c55e' })`, or make your own with `createTheme`. Any `--st-*` variable set in your CSS, such as `--st-accent-color`, wins over the theme.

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
