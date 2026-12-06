export const examples = [
  {
    id: 'start',
    name: 'Getting started',
    title: 'Getting started',
    text: 'rowData is an array of objects. A column field is a key on each object. The grid inserts its own styles. Sorting, filtering, and resizing are on unless a column turns them off. flex: 1 on defaultColDef lets these columns share the width of the grid. The grids on this site take the theme chosen in the top bar.',
    code: `import { ShunyaTable } from '@shunya/table'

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
    <ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
  rowData={products}
  columnDefs={columnDefs}
  dataTypeDefinitions={dataTypeDefinitions}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
    ],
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

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  pagination
  paginationPageSize={2}
/>`,
      },
      {
        title: 'Scroll the rows',
        text: 'height is the grid. A number is pixels, and a string is a length such as 40vh. The header stays put. Only the rows in view are drawn, so this list of 400 stays light. suppressRowVirtualization draws every row instead. Leave height off and the grid grows with the rows.',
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

<ShunyaTable
  rowData={rows}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false, resizable: false, suppressHeaderMenuButton: true }}
  height="40vh"
/>`,
      },
    ],
  },
  {
    id: 'selection',
    name: 'Selecting rows',
    title: 'Selecting rows',
    text: 'Turn on row selection with a click. Add a checkbox column when you want one. Cell selection stays off while this is on.',
    sections: [
      {
        title: 'Click a row',
        text: 'Click selects the row. Ctrl-click adds another. The names under the grid come from the selection.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

const [names, setNames] = useState('No rows selected')

<ShunyaTable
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

<ShunyaTable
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
    ],
  },
  {
    id: 'columns',
    name: 'Columns',
    title: 'Columns',
    text: 'Set a column’s width first. Then let columns fill the grid, or pin and hide them.',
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

<ShunyaTable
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

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false }}
/>`,
      },
      {
        title: 'Pin and hide',
        text: 'Name stays pinned on the left while you scroll. The checklist hides a column. The menu on a header pins a column, or choose columns to show and hide several.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', pinned: 'left' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ filter: false }}
  columnPanel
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

<ShunyaTable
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

<ShunyaTable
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

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Your own function',
        text: 'Put a function on the table as aggFuncs and name it from the column. Or set aggFunc to the function itself. values is the cells in the group. A group that contains groups passes each inner result. headerValueGetter replaces spread (Years).',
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

<ShunyaTable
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
        text: 'pinnedBottom stays under the rows. bottom is the last row and scrolls with them. top and pinnedTop sit above the rows. alwaysShowGrandTotalRow keeps the row when the grid is empty.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaTable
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

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  grandTotalRow="pinnedBottom"
  totalValueGetter={({ level }) => (level < 0 ? 'Grand Total' : 'Total')}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Inside each group',
        text: 'groupTotalRow="bottom" adds the total when the group is open, and the group row hides those values. groupSuppressBlankHeader keeps them on the group row as well. top puts the total first inside the group. A function can return a position for some groups only. It uses the same colors as the grand total.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', aggFunc: 'count' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', aggFunc: 'sum' },
]

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  groupTotalRow="bottom"
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'cells',
    name: 'Selecting cells',
    title: 'Selecting cells',
    text: 'Click a cell, then shift-click another to select the range. This stays off while row selection is on. You can still highlight the letters in a cell and copy them.',
    code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  cellSelection
/>`,
  },
  {
    id: 'menu',
    name: 'Context menu',
    title: 'Context menu',
    text: 'Right-click a cell. The menu is there when the grid selects rows, when it selects cells, or when it selects neither.',
    sections: [
      {
        title: 'Copy cell and Copy row',
        text: 'Leave contextMenuItems unset and the menu is Copy cell and Copy row. This grid selects rows.',
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
/>`,
      },
      {
        title: 'Your own menu',
        text: 'Pass contextMenuItems and that list is the whole menu. Include \'copyCell\' and \'copyRow\' to keep those. A custom action receives the row and cell under the pointer, and it can do whatever you write.',
        code: `const [note, setNote] = useState('')

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  contextMenuItems={[
    'copyCell',
    'copyRow',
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
        code: `import { ShunyaTable, themeJamuni } from '@shunya/table'

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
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

<ShunyaTable
  theme={green}
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1 }}
/>`,
      },
      {
        title: 'Three colors',
        text: 'backgroundColor, foregroundColor, and accentColor are enough. Every other color is mixed from them. The commented lines are the defaults.',
        code: `import { createTheme } from '@shunya/table'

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

<ShunyaTable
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
import { ShunyaTable, loadTheme } from '@shunya/table'
import myThemeFile from './my-theme.theme.json'

const myTheme = loadTheme(myThemeFile)

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<ShunyaTable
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

export type ExampleId = (typeof examples)[number]['id']

export const docGroups: { label: string; ids: ExampleId[] }[] = [
  { label: 'Start', ids: ['start'] },
  { label: 'Rows', ids: ['sorting', 'filter', 'pagination', 'selection', 'cells', 'menu', 'grouping', 'totals'] },
  { label: 'Columns', ids: ['columns', 'types'] },
  { label: 'Themes', ids: ['themes', 'builder'] },
]
