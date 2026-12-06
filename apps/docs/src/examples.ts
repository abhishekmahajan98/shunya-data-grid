export const examples = [
  {
    id: 'start',
    name: 'Getting started',
    title: 'Getting started',
    text: 'Import the styles once, then pass row data and column definitions. Sorting, filtering, and resizing are on unless a column turns them off.',
    code: `import { ShunyaTable } from '@shunya/table'
import '@shunya/table/styles.css'

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

export function PeopleGrid() {
  return <ShunyaTable rowData={people} columnDefs={columnDefs} />
}`,
  },
  {
    id: 'sorting',
    name: 'Sorting',
    title: 'Sorting',
    text: 'Click a column title to sort. Click again to reverse it. Role does not sort.',
    code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role', sortable: false },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable rowData={people} columnDefs={columnDefs} />`,
  },
  {
    id: 'filter',
    name: 'Column filter',
    title: 'Column filter',
    text: 'Open the funnel on a column and type. The grid keeps rows whose cell contains that text.',
    code: `<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ filter: true }}
/>`,
  },
  {
    id: 'pagination',
    name: 'Pagination',
    title: 'Pagination',
    text: 'Two rows per page. Change the page size to see the rest.',
    code: `<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  pagination
  paginationPageSize={2}
/>`,
  },
  {
    id: 'selection',
    name: 'Row selection',
    title: 'Row selection',
    text: 'Click a row to select it. Ctrl-click adds another. The checkbox belongs to your app and reads the grid.',
    code: `const [names, setNames] = useState('')

const columnDefs = [
  {
    colId: 'tick',
    headerName: '',
    width: 48,
    cellRenderer: ({ node }) => (
      <input
        type="checkbox"
        checked={node.isSelected()}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onChange={() => node.setSelected(!node.isSelected())}
      />
    ),
  },
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  onSelectionChanged={({ api }) => {
    setNames(api.getSelectedRows().map((row) => row.name).join(', '))
  }}
/>`,
  },
  {
    id: 'columns',
    name: 'Columns',
    title: 'Columns',
    text: 'Name is pinned to the left. Use the checklist to hide a column, the menu to pin another, and the header edge to resize.',
    code: `const columnDefs = [
  { field: 'name', headerName: 'Name', pinned: 'left' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable rowData={people} columnDefs={columnDefs} columnPanel />`,
  },
  {
    id: 'grouping',
    name: 'Row grouping',
    title: 'Row grouping',
    text: 'Department is grouped. The chevron opens the people in that group. Name shows a count and Years shows a sum.',
    code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaTable rowData={people} columnDefs={columnDefs} />`,
  },
  {
    id: 'cells',
    name: 'Cell selection',
    title: 'Cell selection',
    text: 'Click a cell, then shift-click another to select the range.',
    code: `<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  cellSelection
/>`,
  },
  {
    id: 'themes',
    name: 'Themes',
    title: 'Themes',
    text: 'Pass a theme to the grid. Use a built-in one, adjust it with withParams, or build your own from three colors. The Theme builder page makes one for you and saves it as a file. Click rows to see the selection color.',
    code: `import { ShunyaTable, createTheme, themeDark, themeLight } from '@shunya/table'

// Built-in themes. themeLight is the default.
<ShunyaTable theme={themeDark} rowData={rows} columnDefs={columnDefs} />

// Adjust a built-in theme.
const darkGreen = themeDark.withParams({ accentColor: '#22c55e' })

// Your own theme. The three colors are enough: every other color is mixed
// from them. The commented lines show each default. Uncomment to change one.
export const myTheme = createTheme({
  backgroundColor: '#ffffff',
  foregroundColor: '#181d1f',
  accentColor: '#2563eb',

  // borderColor: { ref: 'foregroundColor', mix: 0.15, onto: 'backgroundColor' },
  // headerBackgroundColor: { ref: 'foregroundColor', mix: 0.03, onto: 'backgroundColor' },
  // headerTextColor: { ref: 'foregroundColor' },
  // cellTextColor: { ref: 'foregroundColor' },
  // mutedTextColor: { ref: 'foregroundColor', mix: 0.62, onto: 'backgroundColor' },
  // oddRowBackgroundColor: { ref: 'backgroundColor' },
  // rowHoverColor: { ref: 'accentColor', mix: 0.07, onto: 'backgroundColor' },
  // selectedRowBackgroundColor: { ref: 'accentColor', mix: 0.16, onto: 'backgroundColor' },
  // selectedCellBackgroundColor: { ref: 'accentColor', mix: 0.28, onto: 'backgroundColor' },
  // fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  // fontSize: 14,
  // headerFontSize: 14,
  // headerFontWeight: 600,
  // spacing: 8,
  // borderRadius: 8,
  // wrapperBorder: true,
  // rowBorder: true,
  // columnBorder: false,
  // browserColorScheme: 'light', // inferred from a hex backgroundColor
})`,
  },
  {
    id: 'builder',
    name: 'Theme builder',
    title: 'Theme builder',
    text: 'Name your theme, pick colors, type, and borders, and check the grid as you go. Export saves a .theme.json file. Import loads one you saved so you can keep editing.',
    code: `// A .theme.json file is plain data, so it works in JavaScript, TypeScript, and Node.
import { ShunyaTable, loadTheme } from '@shunya/table'
import myThemeFile from './my-theme.theme.json'

const myTheme = loadTheme(myThemeFile)

<ShunyaTable theme={myTheme} rowData={rows} columnDefs={columnDefs} />

// A loaded theme takes withParams like any other.
const compact = myTheme.withParams({ spacing: 5 })

// TypeScript: turn on "resolveJsonModule" (Vite and Next.js set it already).
// Node without a bundler:
//   import myThemeFile from './my-theme.theme.json' with { type: 'json' }
// Or load it at runtime:
//   const myTheme = loadTheme(await (await fetch('/themes/my-theme.theme.json')).json())

// Your CSS beats the theme, whether the file sets a param or leaves it out.
// Set --st-<param-in-kebab-case> on the grid or any ancestor:
//   body { --st-font-family: var(--app-font); }
//   .orders .st-root { --st-accent-color: #e11d48; }`,
  },
] as const

export type ExampleId = (typeof examples)[number]['id']
