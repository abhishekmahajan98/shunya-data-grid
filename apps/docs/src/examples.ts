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
    note: {
      title: 'Browser support',
      text: 'The filter popup and column menu use the browser’s Popover API: Chrome and Edge 114 or later, Safari 17 or later, and Firefox 125 or later. In older browsers the grid still shows, sorts, and resizes, but those menus do not open.',
    },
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
    text: 'Open the funnel on a column to filter it. There are four filters: text, number, date, and boolean.',
    sections: [
      {
        title: 'A filter for each data type',
        text: 'filter: true is the default, and it picks the filter that fits the column’s data type. Try Price greater than 100, or Launched after 2024-06-01.',
        code: `const columnDefs = [
  { field: 'name' },      // text: contains, equals, starts or ends with, and their opposites
  { field: 'price' },     // number: equals, not equal, greater or less than, between
  { field: 'launched' },  // date: on, not on, before, after, between
  { field: 'inStock' },   // boolean: any, yes, no
]

<ShunyaTable rowData={products} columnDefs={columnDefs} />`,
      },
      {
        title: 'Pick a filter',
        text: 'Give filter a name to choose the filter yourself. SKU holds digits stored as text, so the number filter lets you ask for SKUs above 1000. Owner has filtering turned off.',
        code: `const columnDefs = [
  { field: 'sku', filter: 'number' },   // '1042' is text, filtered as a number
  { field: 'name', filter: 'text' },
  { field: 'stock' },                   // number, from the data type
  {
    field: 'owner',
    valueFormatter: ({ value }) => value?.name ?? '',
    filter: false,
  },
]

// filter: true | false | 'text' | 'number' | 'date' | 'boolean'`,
      },
      {
        title: 'Narrow a filter',
        text: 'filterParams.filterOptions lists the conditions to offer, in order, and defaultOption picks the one that starts selected. With one option, its name shows in place of the list. Featured comes from the server as "true" and "false" strings; cellDataType: \'boolean\' still shows checkboxes and the Yes / No filter.',
        code: `const columnDefs = [
  {
    field: 'name',
    filterParams: { filterOptions: ['startsWith', 'contains'], defaultOption: 'startsWith' },
  },
  {
    field: 'price',
    filterParams: { filterOptions: ['lessThan', 'greaterThan', 'inRange'] },
  },
  {
    field: 'launched',
    filterParams: { filterOptions: ['greaterThan'] },  // only "After"
  },
  { field: 'featured', cellDataType: 'boolean' },     // 'true' / 'false' strings
]`,
      },
      {
        title: 'Your own conditions, AND / OR',
        text: 'Mix your own conditions into filterOptions with a displayKey, a displayName, and a predicate. numberOfInputs: 0 applies the condition as soon as it is picked. Fill one condition and a second appears; join them with AND or OR. Try Price less than 50 OR greater than 400.',
        code: `const columnDefs = [
  {
    field: 'name',
    filterParams: { filterPlaceholder: ({ filterOption }) => \`\${filterOption}…\` },
  },
  {
    field: 'price',
    filterParams: { defaultJoinOperator: 'OR' },      // up to 2 conditions by default
  },
  {
    field: 'stock',
    filterParams: {
      maxNumConditions: 1,
      filterOptions: [
        {
          displayKey: 'outOfStock',
          displayName: 'Out of stock',
          predicate: (_values, cellValue) => cellValue === 0,
          numberOfInputs: 0,
        },
        {
          displayKey: 'atLeast',
          displayName: 'At least',
          predicate: ([min], cellValue) => cellValue >= min,
        },
        'inRange',
      ],
    },
  },
]`,
      },
    ],
  },
  {
    id: 'types',
    name: 'Data types',
    title: 'Data types',
    text: 'A column’s data type sets how it shows, sorts, and filters. It lives on the column as cellDataType: \'text\', \'number\', \'boolean\', \'date\', \'dateString\', or \'object\'.',
    sections: [
      {
        title: 'Inferred from the data',
        text: 'Leave cellDataType out and the grid reads it from the first value that is not empty. Numbers align right and sort by value, true and false show as checkboxes, YYYY-MM-DD text sorts as dates, and objects sort by their formatted text.',
        code: `const columnDefs = [
  { field: 'name' },      // 'text'
  { field: 'price' },     // 'number'
  { field: 'inStock' },   // 'boolean'
  { field: 'launched' },  // 'dateString', from '2024-03-12'
  {
    field: 'owner',       // 'object'
    valueFormatter: ({ value }) => value?.name ?? '',
  },
]

<ShunyaTable rowData={products} columnDefs={columnDefs} />`,
      },
      {
        title: 'Set on the column',
        text: 'Set cellDataType when the data cannot say. A valueGetter column is never inferred, so Stock value says it is a number. SKU is digits that are not an amount, so it stays text. cellDataType: false gives Stock no type: plain text, left aligned.',
        code: `const columnDefs = [
  { field: 'sku', cellDataType: 'text' },
  { field: 'name', cellDataType: 'text' },
  {
    colId: 'value',
    headerName: 'Stock value',
    valueGetter: ({ data }) => data.price * data.stock,
    cellDataType: 'number',
  },
  { field: 'launched', cellDataType: 'dateString' },
  { field: 'stock', cellDataType: false },
]`,
      },
      {
        title: 'Format a type',
        text: 'Add a valueFormatter next to cellDataType to change how values read. Sorting and filtering still use the real value, so Launched sorts by date and Margin filters on 0.42, not on "42%".',
        code: `const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

const columnDefs = [
  { field: 'name' },
  {
    field: 'price',
    cellDataType: 'number',
    valueFormatter: ({ value }) => (value == null ? '' : usd.format(value)),
  },
  {
    field: 'margin',
    cellDataType: 'number',
    valueFormatter: ({ value }) => (value == null ? '' : \`\${Math.round(value * 100)}%\`),
  },
  {
    field: 'launched',
    cellDataType: 'dateString',
    valueFormatter: ({ value }) => (value ? day.format(new Date(\`\${value}T00:00\`)) : ''),
  },
]`,
      },
      {
        title: 'Reuse a format',
        text: 'When several columns share a format, name it once with dataTypeDefinitions and point cellDataType at the name. Price and Stock value both use currency here.',
        code: `const dataTypeDefinitions = {
  currency: {
    baseDataType: 'number',
    valueFormatter: ({ value }) => (value == null ? '' : usd.format(value)),
  },
}

const columnDefs = [
  { field: 'name' },
  { field: 'price', cellDataType: 'currency' },
  {
    colId: 'value',
    headerName: 'Stock value',
    valueGetter: ({ data }) => data.price * data.stock,
    cellDataType: 'currency',
  },
]

<ShunyaTable
  rowData={products}
  columnDefs={columnDefs}
  dataTypeDefinitions={dataTypeDefinitions}
/>`,
      },
    ],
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
    code: `import { ShunyaTable, createTheme, themeRatri, themePrakash, themeBindu } from '@shunya/table'

// Built-in themes: themePrakash (the default), themeRatri, and themeBindu.
<ShunyaTable theme={themeBindu} rowData={rows} columnDefs={columnDefs} />

// Adjust a built-in theme.
const darkGreen = themeRatri.withParams({ accentColor: '#22c55e' })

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
    note: {
      title: 'Styling the menus',
      text: 'Theme params cover the filter popup and column menu. For anything more, target these classes: .st-menu wraps each menu and gets .st-menu-open while it is open, .st-menu-button is the funnel or ⋮ button, .st-icon-on marks a funnel whose column is filtered, and .st-menu-panel is the popup. The popup opens in the browser’s top layer, so z-index and overflow on the grid do not affect it, but selectors such as .orders .st-menu-panel still match and theme variables still apply.',
    },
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
