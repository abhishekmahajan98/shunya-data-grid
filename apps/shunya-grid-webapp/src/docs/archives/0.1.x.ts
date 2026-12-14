import type { DocArchive } from '../versions'

export const examples = [
  {
    id: 'start',
    name: 'Getting started',
    title: 'Getting started',
    install: {
      text: 'The package is @shunyadev/data-grid. It needs React 18 or newer.',
      code: `pnpm add @shunyadev/data-grid
npm install @shunyadev/data-grid`,
    },
    license: {
      hook: 'This is where a paid grid would stop you and ask for a license key.',
      text: 'It is the MIT License. There is no key, and there never will be.',
      link: 'Generate license key (click just for the funsies)',
      href: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    text: '',
    points: [
      'rowData is an array of objects. field is a key on each object.',
      'The grid inserts its own styles.',
      'Sorting, filtering, and resizing are on until a column turns them off.',
      'flex: 1 on defaultColDef shares the width.',
      'The grids on this site use the theme in the top bar.',
    ],
    code: `import { ShunyaDataGrid } from '@shunyadev/data-grid'

const people = [
  { id: '1', name: 'Ada Lovelace', department: 'Engineering', role: 'Lead', years: 8 },
  { id: '2', name: 'Grace Hopper', department: 'Engineering', role: 'Senior', years: 12 },
  { id: '3', name: 'Katherine Johnson', department: 'Research', role: 'Analyst', years: 6 },
  { id: '4', name: 'Margaret Hamilton', department: 'Engineering', role: 'Director', years: 10 },
  { id: '5', name: 'Barbara Liskov', department: 'Research', role: 'Principal', years: 9 },
]

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

export function PeopleGrid() {
  return (
    <ShunyaDataGrid
      rowData={people}
      columnDefs={columnDefs}
      defaultColDef={{ flex: 1 }}
    />
  )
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

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
/>`,
  },
  {
    id: 'filter',
    name: 'Filtering',
    title: 'Filtering',
    text: 'Open the funnel on a column to filter it. Start with the filter that matches the data, then narrow it or write your own.',
    sections: [
      {
        title: 'The matching filter',
        text: 'filter: true is the default, and it picks the filter that fits the column’s data type. Try Price greater than 100, or Launched after 2024-06-01.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },           // text: contains, equals, starts or ends with, and their opposites
  { field: 'price', headerName: 'Price' },         // number: equals, not equal, greater or less than, between
  { field: 'launched', headerName: 'Launched' },   // date: on, not on, before, after, between
  { field: 'inStock', headerName: 'In stock' },    // boolean: any, yes, no
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Choose the filter',
        text: 'Give filter a name to choose the filter yourself. SKU holds digits stored as text, so the number filter lets you ask for SKUs above 1000. Owner has filtering turned off.',
        code: `const columnDefs = [
  { field: 'sku', headerName: 'SKU', filter: 'number' },   // '1042' is text, filtered as a number
  { field: 'name', headerName: 'Name', filter: 'text' },
  { field: 'stock', headerName: 'Stock' },                 // number, from the data type
  {
    field: 'owner',
    headerName: 'Owner',
    valueFormatter: ({ value }) => value?.name ?? '',
    filter: false,
  },
]

// filter: true | false | 'text' | 'number' | 'date' | 'boolean'

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Fewer conditions',
        text: 'filterParams.filterOptions lists the conditions to offer, in order, and defaultOption picks the one that starts selected. With one option, its name shows in place of the list. Featured comes from the server as "true" and "false" strings; cellDataType: \'boolean\' still shows checkboxes and the Yes / No filter.',
        code: `const columnDefs = [
  {
    field: 'name',
    headerName: 'Name',
    filterParams: { filterOptions: ['startsWith', 'contains'], defaultOption: 'startsWith' },
  },
  {
    field: 'price',
    headerName: 'Price',
    filterParams: { filterOptions: ['lessThan', 'greaterThan', 'inRange'] },
  },
  {
    field: 'launched',
    headerName: 'Launched',
    filterParams: { filterOptions: ['greaterThan'] },  // only "After"
  },
  { field: 'featured', headerName: 'Featured', cellDataType: 'boolean' },  // 'true' / 'false' strings
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Two conditions',
        text: 'Fill one condition and a second appears. Join them with AND or OR. Try Price less than 50 OR greater than 400. The placeholder can follow the condition name.',
        code: `const columnDefs = [
  {
    field: 'name',
    headerName: 'Name',
    filterParams: { filterPlaceholder: ({ filterOption }) => \`\${filterOption}…\` },
  },
  {
    field: 'price',
    headerName: 'Price',
    filterParams: { defaultJoinOperator: 'OR' },  // up to 2 conditions by default
  },
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Your own condition',
        text: 'Add a condition with a displayKey, a displayName, and a predicate. numberOfInputs: 0 applies it as soon as it is picked. At least still asks for one number.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  {
    field: 'stock',
    headerName: 'Stock',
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
          predicate: ([min], cellValue) => (cellValue as number) >= (min as number),
        },
        'inRange',
      ],
    },
  },
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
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
        title: 'Read from the data',
        text: 'Leave cellDataType out and the grid reads it from the first value that is not empty. Numbers align right and sort by value, true and false show as checkboxes, YYYY-MM-DD text sorts as dates, and objects sort by their formatted text.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },          // 'text'
  { field: 'price', headerName: 'Price' },        // 'number'
  { field: 'inStock', headerName: 'In stock' },   // 'boolean'
  { field: 'launched', headerName: 'Launched' },  // 'dateString', from '2024-03-12'
  {
    field: 'owner',                               // 'object'
    headerName: 'Owner',
    valueFormatter: ({ value }) => value?.name ?? '',
  },
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Set the type',
        text: 'Set cellDataType when the data cannot say. A valueGetter column is never inferred, so Stock value says it is a number. SKU is digits that are not an amount, so it stays text. cellDataType: false gives Stock no type: plain text, left aligned.',
        code: `const columnDefs = [
  { field: 'sku', headerName: 'SKU', cellDataType: 'text' },
  { field: 'name', headerName: 'Name', cellDataType: 'text' },
  {
    colId: 'value',
    headerName: 'Stock value',
    valueGetter: ({ data }) => data.price * data.stock,
    cellDataType: 'number',
  },
  { field: 'launched', headerName: 'Launched', cellDataType: 'dateString' },
  { field: 'stock', headerName: 'Stock', cellDataType: false },
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Change how it reads',
        text: 'Add a valueFormatter next to cellDataType to change how values read. Sorting and filtering still use the real value, so Launched sorts by date and Margin filters on 0.42, not on "42%".',
        code: `const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  {
    field: 'price',
    headerName: 'Price',
    cellDataType: 'number',
    valueFormatter: ({ value }) => (typeof value === 'number' ? usd.format(value) : ''),
  },
  {
    field: 'margin',
    headerName: 'Margin',
    cellDataType: 'number',
    valueFormatter: ({ value }) => (typeof value === 'number' ? \`\${Math.round(value * 100)}%\` : ''),
  },
  {
    field: 'launched',
    headerName: 'Launched',
    cellDataType: 'dateString',
    valueFormatter: ({ value }) => (value ? day.format(new Date(\`\${value}T00:00\`)) : ''),
  },
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Share a format',
        text: 'When several columns share a format, name it once with dataTypeDefinitions and point cellDataType at the name. Price and Stock value both use currency here.',
        code: `const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const dataTypeDefinitions = {
  currency: {
    baseDataType: 'number',
    valueFormatter: ({ value }) => (typeof value === 'number' ? usd.format(value) : ''),
  },
}

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'price', headerName: 'Price', cellDataType: 'currency' },
  {
    colId: 'value',
    headerName: 'Stock value',
    valueGetter: ({ data }) => data.price * data.stock,
    cellDataType: 'currency',
  },
]

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  dataTypeDefinitions={dataTypeDefinitions}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
    ],
  },
  {
    id: 'quick-filter',
    name: 'Quick filter',
    title: 'Quick filter',
    text: 'quickFilter puts a search box above the grid. It matches every column that can filter. Type Engineering and the Research rows go away.',
    code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
  quickFilter
/>`,
  },
  {
    id: 'pagination',
    name: 'Pagination',
    title: 'Pagination',
    text: 'Page the rows, or leave pagination off and scroll them inside the grid.',
    sections: [
      {
        title: 'Page the rows',
        text: 'Two rows per page. Change the page size to see the rest.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  pagination
  paginationPageSize={2}
/>`,
      },
      {
        title: 'Scroll the rows',
        text: 'height is the grid. A number is pixels, and a string is a length such as 40vh. The header stays put. Only the rows in view are drawn, so this list of 400 stays light. Leave height off and the grid grows with the rows, up to 1,000.',
        code: `const rows = Array.from({ length: 400 }, (_, index) => ({
  id: String(index),
  name: \`Row \${index + 1}\`,
  field: 'Arithmetic',
  origin: 'India',
  born: index + 1,
  knownFor: 'One row of a long list',
}))

const columnDefs = [
  { field: 'name', headerName: 'Name', flex: 1 },
  { field: 'field', headerName: 'Field', flex: 1 },
  { field: 'origin', headerName: 'Origin', flex: 1 },
  { field: 'born', headerName: 'Born', width: 90 },
  { field: 'knownFor', headerName: 'Known for', flex: 2 },
]

<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false, resizable: false, suppressHeaderMenuButton: true }}
  height="40vh"
/>`,
      },
      {
        title: 'Draw every row',
        text: 'suppressRowVirtualization draws every row while height keeps the frame short. This list is 40 rows, and all 40 are in the page. Scroll the frame to see them.',
        code: `const rows = Array.from({ length: 40 }, (_, index) => ({
  id: String(index),
  name: \`Row \${index + 1}\`,
  field: 'Arithmetic',
  origin: 'India',
  born: index + 1,
  knownFor: 'One row of a long list',
}))

const columnDefs = [
  { field: 'name', headerName: 'Name', flex: 1 },
  { field: 'field', headerName: 'Field', flex: 1 },
  { field: 'origin', headerName: 'Origin', flex: 1 },
  { field: 'born', headerName: 'Born', width: 90 },
  { field: 'knownFor', headerName: 'Known for', flex: 2 },
]

<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false, resizable: false, suppressHeaderMenuButton: true }}
  height="40vh"
  suppressRowVirtualization
/>`,
      },
    ],
  },
  {
    id: 'selection',
    name: 'Selecting rows',
    title: 'Selecting rows',
    text: 'Turn on row selection with a click. Leave rowSelection unset and rows are not selected. Add a checkbox column when you want one. Cell selection can be on at the same time.',
    sections: [
      {
        title: 'Click a row',
        text: 'Click selects the row. Ctrl-click adds another. Shift-click selects every row from the last click to this one. The names under the grid come from the selection.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

const [names, setNames] = useState('No rows selected')

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'A checkbox column',
        text: 'The checkbox is yours. It reads node.isSelected and calls node.setSelected. Stopping the click keeps the row click from selecting twice.',
        code: `const columnDefs = [
  {
    colId: 'tick',
    headerName: '',
    width: 48,
    flex: 0,
    sortable: false,
    filter: false,
    resizable: false,
    suppressHeaderMenuButton: true,
    cellRenderer: ({ data, node }) => (
      <input
        type="checkbox"
        checked={node.isSelected()}
        aria-label={data ? \`Select \${data.name}\` : 'Select row'}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onChange={() => node.setSelected(!node.isSelected())}
      />
    ),
  },
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'One row',
        text: 'mode: \'singleRow\' keeps one row selected. A click replaces the previous row.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'singleRow', enableClickSelection: true }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'Some rows cannot be selected',
        text: 'isRowSelectable returns false for Research, so those rows stay unselected. Engineering can be selected.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{
    mode: 'multiRow',
    enableClickSelection: true,
    isRowSelectable: ({ data }) => data?.department === 'Engineering',
  }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'Click to toggle',
        text: 'enableSelectionWithoutKeys makes a plain click toggle that row and leave the others. Shift-click still selects the range.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableSelectionWithoutKeys: true }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'Select from code',
        text: 'onGridReady hands you the api. This page selects the two rows on the page. Filtered rows selects whatever the filters leave, which is every row until you filter. Every row selects all five, including rows on other pages. Clear calls deselectAll.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

const apiRef = useRef(null)

<div className="actions">
  <button type="button" onClick={() => apiRef.current?.selectAll('currentPage')}>This page</button>
  <button type="button" onClick={() => apiRef.current?.selectAll('filtered')}>Filtered rows</button>
  <button type="button" onClick={() => apiRef.current?.selectAll('all')}>Every row</button>
  <button type="button" onClick={() => apiRef.current?.deselectAll()}>Clear</button>
</div>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
  pagination
  paginationPageSize={2}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  onGridReady={({ api }) => { apiRef.current = api }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
    ],
  },
  {
    id: 'column-groups',
    name: 'Column groups',
    title: 'Column groups',
    text: 'A column definition with children is a group header over those columns. showOnColumnGroupCollapsed marks the columns that stay when that group is shut. The others appear when it opens.',
    sections: [
      {
        title: 'One header over several columns',
        text: 'Name and Department sit under Person. Role and Years stay on their own. Nothing here expands, because no column sets showOnColumnGroupCollapsed.',
        code: `const columnDefs = [
  {
    headerName: 'Person',
    children: [
      { field: 'name', headerName: 'Name' },
      { field: 'department', headerName: 'Department' },
    ],
  },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Show more when open',
        text: 'Department has showOnColumnGroupCollapsed, so it stays when Work is shut. Click Work and Role and Years appear beside it. Click Work again and they go away. hide, or Hide in the column menu, keeps a column off the grid whether Work is open or shut.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  {
    headerName: 'Work',
    children: [
      { field: 'department', headerName: 'Department', showOnColumnGroupCollapsed: true },
      { field: 'role', headerName: 'Role' },
      { field: 'years', headerName: 'Years' },
    ],
  },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'A group inside a group',
        text: 'Work sits inside Person. groupId names each group. Leave it out and the grid assigns one. openByDefault starts both open, so Role and Years are already on screen. Shut Work and they go away. Department stays. Shut Person and Work goes away. Name stays.',
        code: `const columnDefs = [
  {
    headerName: 'Person',
    groupId: 'person',
    openByDefault: true,
    children: [
      { field: 'name', headerName: 'Name', showOnColumnGroupCollapsed: true },
      {
        headerName: 'Work',
        groupId: 'work',
        openByDefault: true,
        children: [
          { field: 'department', headerName: 'Department', showOnColumnGroupCollapsed: true },
          { field: 'role', headerName: 'Role' },
          { field: 'years', headerName: 'Years' },
        ],
      },
    ],
  },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'alignment',
    name: 'Alignment',
    title: 'Alignment',
    text: 'headerAlign places the header. cellAlign places the values. Each is left, center, or right. Leave them unset and the text sits on the left. A number header and its values stay on the right until you set one. defaultColDef sets them for every column. A group header uses headerAlign and leaves its columns where they are.',
    sections: [
      {
        title: 'Headers and values',
        text: 'Name is left, the default. Department’s header is on the right and its values stay on the left. Role’s header and values are centered. Years is a number, so both sit on the right.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', headerAlign: 'right' },
  { field: 'role', headerName: 'Role', headerAlign: 'center', cellAlign: 'center' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Group headers',
        text: 'Person is centered over Name and Department. Those columns stay on the left. Role stays on the left. Years stays on the right.',
        code: `const columnDefs = [
  {
    headerName: 'Person',
    headerAlign: 'center',
    children: [
      { field: 'name', headerName: 'Name' },
      { field: 'department', headerName: 'Department' },
    ],
  },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'width',
    name: 'Width',
    title: 'Width',
    text: 'Set a column’s width first. Then let columns fill the grid.',
    sections: [
      {
        title: 'Set a width',
        text: 'width is the column’s size in pixels. minWidth and maxWidth stop a drag from going past them. Try dragging Role past 200. Name has flex: 1, so it takes the width the others leave and the grid fills the page.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', flex: 1, minWidth: 160 },
  { field: 'department', headerName: 'Department', width: 180 },
  { field: 'role', headerName: 'Role', width: 160, maxWidth: 200 },
  { field: 'years', headerName: 'Years', width: 100 },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false }}
/>`,
      },
      {
        title: 'Fill the grid',
        text: 'flex shares the space the fixed columns leave. Role takes twice Department’s share. width is ignored on a flex column. Drag an edge and that column keeps the width you give it.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', width: 180 },
  { field: 'department', headerName: 'Department', flex: 1 },
  { field: 'role', headerName: 'Role', flex: 2 },
  { field: 'years', headerName: 'Years', width: 100 },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false }}
/>`,
      },
    ],
  },
  {
    id: 'pin-hide',
    name: 'Pin and hide',
    title: 'Pin and hide',
    text: 'pinned is left or right. That column stays put while the others scroll. hide: true leaves a column out when the grid loads. The checklist and the column menu bring it back. The same menu moves a column.',
    sections: [
      {
        title: 'Pin left and right',
        text: 'Name stays on the left and Years stays on the right. Scroll and Department and Role move. The menu on a header pins a column or unpins it.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', pinned: 'left', width: 160 },
  { field: 'department', headerName: 'Department', width: 420 },
  { field: 'role', headerName: 'Role', width: 420 },
  { field: 'years', headerName: 'Years', pinned: 'right', width: 120 },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Hidden when the grid loads',
        text: 'Role has hide: true, so it is missing when the grid loads and its checkbox is off. Check Role and the column appears. Hide in the column menu takes a column away, and Choose columns puts it back.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role', hide: true },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
  columnPanel
/>`,
      },
      {
        title: 'Move a column',
        text: 'Open the menu on Role and choose Move left. Role swaps with Department. Move right puts it back. The first column cannot move left, and the last cannot move right.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'grouping',
    name: 'Grouping rows',
    title: 'Grouping rows',
    text: 'Group rows by one column, or by several. The first group is the outer one. Add a count or a sum after that.',
    sections: [
      {
        title: 'Group by a column',
        text: 'Department is grouped. The chevron opens the people in that group. Years is a number, so the group shows the total and the header reads sum (Years). Group row weight in the theme builder bolds these rows.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Count and sum',
        text: 'aggFunc is sum, min, max, count, mean, median, mode, first, last, or none. none leaves the column alone, including a number column that would otherwise be summed. The header reads count (Name) and sum (Years). headerValueGetter replaces that text.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Group by two columns',
        text: 'Department is the outer group. Open it and Role is the group inside. rowGroupIndex sets that order. The column menu can add another group too.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', rowGroup: true, rowGroupIndex: 0 },
  { field: 'role', headerName: 'Role', rowGroup: true, rowGroupIndex: 1 },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Your own function',
        text: 'Put a function on the data grid as aggFuncs and name it from the column. Or set aggFunc to the function itself. values is the cells in the group. A group that contains groups passes each inner result. headerValueGetter replaces spread (Years).',
        code: `const spread = ({ values }) => {
  const numbers = values.filter((value) => typeof value === 'number')
  if (numbers.length === 0) return null
  return Math.max(...numbers) - Math.min(...numbers)
}

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'spread', headerValueGetter: () => 'Spread' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  aggFuncs={{ spread }}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'totals',
    name: 'Total rows',
    title: 'Total rows',
    text: 'A grand total is one row of each column\'s aggFunc across every row. A group total is that same row inside an open group. A column with no aggFunc stays blank. The group column says Total.',
    sections: [
      {
        title: 'Grand total',
        text: 'pinnedBottom stays under the rows. bottom is the last row and scrolls with them. top and pinnedTop sit above the rows.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  grandTotalRow="pinnedBottom"
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'The word on the total',
        text: 'totalValueGetter replaces Total. The grand total is level -1. The theme builder sets the row: Total row background, Total row text, Total row weight, and Grand total line (footerBackgroundColor, footerTextColor, totalRowFontWeight, grandTotalRowBorder).',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  grandTotalRow="pinnedBottom"
  totalValueGetter={({ level }) => (level < 0 ? 'Grand Total' : 'Total')}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Inside each group',
        text: 'groupTotalRow="bottom" adds the total when the group is open, and the group row hides those values. top puts the total first inside the group. A function can return a position for some groups only. It uses the same colors as the grand total.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  groupTotalRow="bottom"
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Keep the numbers on the group',
        text: 'groupSuppressBlankHeader leaves the count and the sum on the group row when that group also has a total row. Open Engineering and both rows show 3 and 30.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  groupTotalRow="bottom"
  groupSuppressBlankHeader
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'A total with no rows',
        text: 'The grid has no rows. alwaysShowGrandTotalRow keeps the grand total on screen. Without it, an empty grid has no total row.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaDataGrid
  rowData={[]}
  columnDefs={columnDefs}
  grandTotalRow="pinnedBottom"
  alwaysShowGrandTotalRow
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'row-events',
    name: 'Row events',
    title: 'Row events',
    text: 'A click and a double-click each report the row. getRowId tells the grid which value identifies that row.',
    sections: [
      {
        title: 'Click and double-click',
        text: 'onRowClicked runs for a click. onRowDoubleClicked runs for a double-click, after the click. The line under the grid shows which one fired.',
        code: `const [note, setNote] = useState('Click a row')

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  onRowClicked={({ data }) => setNote(\`Clicked \${data?.name ?? ''}\`)}
  onRowDoubleClicked={({ data }) => setNote(\`Double-clicked \${data?.name ?? ''}\`)}
/>`,
      },
      {
        title: 'The row id',
        text: 'getRowId returns the id for that row. This grid uses the name. Omit it and the grid uses row.id, then the row index. Selection uses this id, so it still points at the same person if the list is reordered.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  getRowId={({ data }) => data.name}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
/>`,
      },
    ],
  },
  {
    id: 'cells',
    name: 'Selecting cells',
    title: 'Selecting cells',
    text: 'Leave cellSelection unset and cells are not selected. Leave rowSelection unset and rows are not selected. Both can be on. The letters in a cell do not highlight.',
    sections: [
      {
        title: 'A rectangle',
        text: 'cellSelection is on, so a press and a drag select that rectangle. Shift-click does the same from the cell you pressed first. A click also selects that row. A drag leaves those rows as they are. Right-click and choose Copy cells, or press Ctrl+C (Command+C on a Mac). A tab sits between cells and a new line between rows. Those cells flash. Copy row copies the selected rows.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  cellSelection
/>`,
      },
      {
        title: 'One cell',
        text: 'range: false selects the cell you press. A drag does not spread across columns, and shift-click does not extend it. The row click still selects the row.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  cellSelection={{ range: false }}
/>`,
      },
    ],
  },
  {
    id: 'editing',
    name: 'Editing',
    title: 'Editing',
    text: 'editable opens an editor on that column. Those cells are tinted. Enter keeps the value and writes it on the row. Escape puts the old value back. onCellValueChanged reports the row, the field, and the new value.',
    sections: [
      {
        title: 'Double-click',
        text: 'Double-click Role, type, and press Enter. The line under the grid is the change.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role', editable: true },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  onCellValueChanged={({ data, field, newValue }) => {
    setRows((current) => current.map((row) => (row.id === data?.id ? { ...row, [field!]: newValue } : row)))
  }}
/>`,
      },
      {
        title: 'One click',
        text: 'singleClickEdit opens the editor on one click. Set it on the data grid, or on one column.',
        code: `<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  singleClickEdit
  onCellValueChanged={({ data, field, newValue }) => {
    setRows((current) => current.map((row) => (row.id === data?.id ? { ...row, [field!]: newValue } : row)))
  }}
/>`,
      },
      {
        title: 'Your own editor',
        text: 'cellEditor draws the open cell. This one is a dropdown. onValueChange keeps the choice. stopEditing writes it onto the row.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  {
    field: 'department',
    headerName: 'Department',
    editable: true,
    cellEditor: ({ value, onValueChange, stopEditing }) => (
      <select
        autoFocus
        aria-label="Department"
        value={String(value ?? '')}
        onChange={(event) => {
          onValueChange(event.target.value)
          stopEditing()
        }}
      >
        <option value="Engineering">Engineering</option>
        <option value="Research">Research</option>
      </select>
    ),
  },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  onCellValueChanged={({ data, field, newValue }) => {
    setRows((current) => current.map((row) => (row.id === data?.id ? { ...row, [field!]: newValue } : row)))
  }}
/>`,
      },
    ],
  },
  {
    id: 'copying',
    name: 'Copying',
    title: 'Copying',
    text: 'columnSeparator joins cells on a row. A tab is the default. rowSeparator joins rows. \'\\n\' is the default. This grid uses a comma and a semicolon.',
    code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  cellSelection
  clipboard={{ columnSeparator: ',', rowSeparator: ';' }}
/>

// Copy rows with headers
// Name,Department,Role,Years;Ada Lovelace,Engineering,Lead,8;Grace Hopper,Engineering,Senior,12

// Copy cells with headers
// Name,Department;Ada Lovelace,Engineering;Grace Hopper,Engineering`,
  },
  {
    id: 'menu',
    name: 'Context menu',
    title: 'Context menu',
    text: 'Right-click a cell. The menu is there when the grid selects rows, when it selects cells, or when it selects neither.',
    sections: [
      {
        title: 'Copy cell and Copy row',
        text: 'Leave contextMenuItems unset and the menu is Copy cell, Copy cell with headers, Copy row, and Copy row with headers. This grid selects rows. Copy row copies every selected row, and those rows flash, so a right-click on a different row still shows what was copied. When no row is selected, Copy row copies the row under the pointer. Ctrl+C copies the selected rows while the grid is focused, without the header line.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
/>`,
      },
      {
        title: 'Your own menu',
        text: 'Pass contextMenuItems and that list is the whole menu. Include \'copyCell\', \'copyCellWithHeaders\', \'copyRow\', and \'copyRowWithHeaders\' to keep those. A custom action receives the row and cell under the pointer, and it can do whatever you write.',
        code: `const [note, setNote] = useState('')

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  contextMenuItems={[
    'copyCell',
    'copyCellWithHeaders',
    'copyRow',
    'copyRowWithHeaders',
    { name: 'Show name', action: ({ data }) => setNote(data?.name ?? '') },
  ]}
/>`,
      },
    ],
  },
  {
    id: 'themes',
    name: 'Themes',
    title: 'Themes',
    text: 'Pass a theme to the grid. Pick a built-in one, change a single value, or start from three colors.',
    sections: [
      {
        title: 'Pick a theme',
        text: 'themeJamuni is jamun purple: plum-black, with a lighter plum accent. themePrakash is the plain light theme, with a plum accent. themeRatri is neutral black, with a light accent. This grid passes themeJamuni. Click rows to see the selection color.',
        code: `import { ShunyaDataGrid, themeJamuni } from '@shunyadev/data-grid'

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  theme={themeJamuni}
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1 }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
/>`,
      },
      {
        title: 'Change one value',
        text: 'withParams returns a new theme. This one keeps Prakash and swaps the accent for green.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

const green = themePrakash.withParams({ accentColor: '#15803d' })

<ShunyaDataGrid
  theme={green}
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1 }}
/>`,
      },
      {
        title: 'Three colors',
        text: 'backgroundColor, foregroundColor, and accentColor are enough. Every other color is mixed from them. The commented lines are the defaults.',
        code: `import { createTheme } from '@shunyadev/data-grid'

// The three colors are enough. The commented lines are each default.
export const myTheme = createTheme({
  backgroundColor: '#fffaf3',
  foregroundColor: '#3f2a1d',
  accentColor: '#c2410c',

  // borderColor: { ref: 'foregroundColor', mix: 0.15, onto: 'backgroundColor' },
  // headerBackgroundColor: { ref: 'foregroundColor', mix: 0.03, onto: 'backgroundColor' },
  // headerTextColor: { ref: 'foregroundColor' },
  // cellTextColor: { ref: 'foregroundColor' },
  // mutedTextColor: { ref: 'foregroundColor', mix: 0.62, onto: 'backgroundColor' },
  // oddRowBackgroundColor: { ref: 'backgroundColor' },
  // rowHoverColor: { ref: 'accentColor', mix: 0.07, onto: 'backgroundColor' },
  // selectedRowBackgroundColor: { ref: 'accentColor', mix: 0.16, onto: 'backgroundColor' },
  // selectedCellBackgroundColor: { ref: 'accentColor', mix: 0.28, onto: 'backgroundColor' },
  // copiedBackgroundColor: { ref: 'accentColor', mix: 0.4 },
  // editableCellBackgroundColor mixes #c4a574 onto the background at 28%
  // fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  // fontSize: 14,
  // fontWeight: 400,
  // headerFontSize: 14,
  // headerFontWeight: 600,
  // groupRowFontWeight: 400,
  // totalRowFontWeight: 600,
  // spacing: 8,
  // headerSpacing: 8,
  // cellSpacing: 8,
  // borderRadius: 8,
  // wrapperBorder: true,
  // rowBorder: true,
  // columnBorder: false,
  // browserColorScheme: 'light', // inferred from a hex backgroundColor
})

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  theme={myTheme}
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1 }}
/>`,
      },
    ],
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
import { ShunyaDataGrid, loadTheme } from '@shunyadev/data-grid'
import myThemeFile from './my-theme.theme.json'

const myTheme = loadTheme(myThemeFile)

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  theme={myTheme}
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1 }}
  quickFilter
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
/>

// A loaded theme takes withParams like any other.
const dense = myTheme.withParams({ headerSpacing: 4, cellSpacing: 5 })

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


export const docGroups: { label: string; ids: string[] }[] = [
  { label: 'Start', ids: ['start'] },
  { label: 'Rows', ids: ['sorting', 'filter', 'quick-filter', 'pagination', 'grouping', 'totals', 'row-events'] },
  { label: 'Selection', ids: ['selection', 'cells', 'copying', 'menu'] },
  { label: 'Editing', ids: ['editing'] },
  { label: 'Columns', ids: ['types', 'width', 'alignment', 'pin-hide', 'column-groups'] },
  { label: 'Themes', ids: ['themes', 'builder'] },
]

export const archive: DocArchive = {
  version: "0.1.x",
  groups: docGroups,
  pages: examples as unknown as DocArchive['pages'],
}

