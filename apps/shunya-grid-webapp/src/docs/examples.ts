export const examples = [
  {
    id: 'start',
    name: 'Getting started',
    title: 'Getting started',
    install: {
      text: `The package is \`@shunyadev/data-grid\`. It needs React 18 or newer.`,
      code: `pnpm add @shunyadev/data-grid
npm install @shunyadev/data-grid`,
    },
    license: {
      hook: 'This is where a paid grid would stop you and ask for a license key.',
      text: `It is the MIT License. There is no key, and there never will be.`,
      link: 'Generate license key (click just for the funsies)',
      href: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    text: ``,
    points: [
      '`rowData` is an array of objects. `field` is a key on each object.',
      'The grid inserts its own styles.',
      'Sorting, filtering, and resizing are on until a column turns them off.',
      '`flex: 1` on `defaultColDef` shares the width.',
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
      text: `The filter popup and column menu use the browser’s Popover API: Chrome and Edge 114 or later, Safari 17 or later, and Firefox 125 or later.

In older browsers the grid still shows, sorts, and resizes, but those menus do not open.`,
    },
  },
  {
    id: 'keyboard',
    name: 'Keyboard',
    title: 'Keyboard',
    text: `\`Tab\` reaches the grid. The arrow keys move the focused cell.

The grid has the \`grid\` role, so a screen reader announces the rows, the sort, and the focused cell.`,
    sections: [
      {
        title: 'Move and edit',
        text: `Arrows move. \`Enter\`, \`F2\`, or typing opens the editor on an editable cell. Typing replaces the value with that key, and \`Backspace\` starts empty.

\`Enter\` writes the value and moves down. \`Escape\` restores the old value. \`Tab\` moves to the next editable cell.

An editable boolean toggles on click. \`Delete\` clears the selected cells.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', editable: true },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role', editable: true },
  { field: 'years', headerName: 'Years', editable: true },
  { field: 'active', headerName: 'Active', editable: true },
]

<ShunyaDataGrid
  rowData={people}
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
    id: 'sorting',
    name: 'Sorting',
    title: 'Sorting',
    text: `Click a column title to sort. Click again to reverse it. A third click clears it. \`Shift\`-click adds another column.`,
    sections: [
      {
        title: 'Click a title',
        text: `The first click sorts ascending, the next descending, and the next clears it. \`Shift\`-click keeps the sorts you already have and adds this column.

Role has \`sortable: false\`, so its title does nothing.`,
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
        title: 'Sorted when the grid opens',
        text: `\`sort\` is \`asc\` or \`desc\`. \`sortIndex\` orders several, and the lowest index sorts first.

Years sorts first, then Name.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', sort: 'asc', sortIndex: 1 },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years', sort: 'desc', sortIndex: 0 },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Your own order',
        text: `\`comparator\` compares two values for an ascending sort. The grid reverses it for descending.

This one sorts Role by the length of the word.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role', comparator: (a, b) => String(a ?? '').length - String(b ?? '').length },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'Sort from code',
        text: `\`getSortModel\` reads the sort. \`setSortModel\` replaces it, as \`[{ colId, sort }]\`. An empty list clears it.

\`onSortChanged\` fires after a click or after \`setSortModel\`.`,
        code: `<button type="button" onClick={() => api.setSortModel([{ colId: 'years', sort: 'desc' }])}>Years descending</button>
<button type="button" onClick={() => api.setSortModel([])}>Clear</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  onGridReady={({ api }) => { apiRef.current = api }}
  onSortChanged={({ api }) => setNote(api.getSortModel().map((item) => item.colId + ' ' + item.sort).join(', ') || 'Unsorted')}
/>`,
      },
    ],
  },
  {
    id: 'filter',
    name: 'Filtering',
    title: 'Filtering',
    text: `Open the funnel on a column. Text keeps rows that contain what you type. A number or a date keeps rows between two values. A boolean is yes or no.

\`filter: 'set'\` lists each value in the column, and \`filterValues\` replaces that list.`,
    sections: [
      {
        title: 'The matching filter',
        text: `\`filter: true\` is the default, and it picks the filter that fits the column’s data type.

Try Price from 100, or Launched from 2024-06-01. Leave the other box empty to leave that side open.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },           // text: contains
  { field: 'price', headerName: 'Price' },         // number: from / to
  { field: 'launched', headerName: 'Launched' },   // date: from / to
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
        text: `Give \`filter\` a name to choose the filter yourself. SKU holds digits stored as text, so the number filter lets you set a range.

Owner has filtering turned off.`,
        code: `const columnDefs = [
  { field: 'sku', headerName: 'SKU', filter: 'number' },   // '1042' is text, filtered as a number
  { field: 'name', headerName: 'Name', filter: 'text' },
  { field: 'stock', headerName: 'Stock' },                 // number, from the data type
  {
    field: 'owner',
    headerName: 'Owner',
    format: ({ value }) => value?.name ?? '',
    filter: false,
  },
]

// filter: true | false | 'text' | 'number' | 'date' | 'boolean' | 'set'

<ShunyaDataGrid
  rowData={products}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
/>`,
      },
      {
        title: 'A checklist',
        text: `\`filter: 'set'\` lists the values in the column. Empty cells show as (Blanks). \`filterValues\` replaces that list.

Check Research and the Engineering rows go away.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', filter: 'set' },
  { field: 'role', headerName: 'Role', filter: 'set', filterValues: ['Lead', 'Senior', 'Analyst'] },
  { field: 'years', headerName: 'Years' },
]

<ShunyaDataGrid rowData={people} columnDefs={columnDefs} />`,
      },
      {
        title: 'Filter from code',
        text: `\`getFilterModel\` reads every column filter. \`setFilterModel\` replaces them. \`null\` clears them. \`onFilterChanged\` fires after a change.

- A set filter is \`{ filterType: 'set', values }\`. \`null\` in \`values\` is a blank.
- Text is \`{ filterType: 'text', filter }\`.
- A number range is \`{ filterType: 'number', filter, filterTo }\`.
- A date range is \`{ filterType: 'date', dateFrom, dateTo }\`.
- A boolean is \`{ filterType: 'boolean', value }\`.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', filter: 'set' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

<button type="button" onClick={() => api.setFilterModel({ department: { filterType: 'set', values: ['Research'] } })}>Research</button>
<button type="button" onClick={() => api.setFilterModel(null)}>Clear</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  onGridReady={({ api }) => { apiRef.current = api }}
  onFilterChanged={({ api }) => setNote(JSON.stringify(api.getFilterModel()))}
/>`,
      },
    ],
  },
  {
    id: 'types',
    name: 'Data types',
    title: 'Data types',
    text: `A column’s data type sets how it shows, sorts, and filters. It lives on the column as \`cellDataType\`: \`text\`, \`number\`, \`boolean\`, or \`date\`.`,
    sections: [
      {
        title: 'Read from the data',
        text: `Leave \`cellDataType\` out and the grid reads it from the first value that is not empty. Numbers align right and sort by value, true and false show as checkboxes, and \`YYYY-MM-DD\` text is a date. Anything else is text.

\`format\` changes the words on screen.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },          // 'text'
  { field: 'price', headerName: 'Price' },        // 'number'
  { field: 'inStock', headerName: 'In stock' },   // 'boolean'
  { field: 'launched', headerName: 'Launched' },  // 'date', from '2024-03-12'
  {
    field: 'owner',
    headerName: 'Owner',
    format: ({ value }) => value?.name ?? '',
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
        text: `Set \`cellDataType\` when the data cannot say. A \`value\` column is never inferred, so Stock value says it is a number. SKU is digits that are not an amount, so it stays text.

\`cellDataType: false\` gives Stock no type: plain text, left aligned.`,
        code: `const columnDefs = [
  { field: 'sku', headerName: 'SKU', cellDataType: 'text' },
  { field: 'name', headerName: 'Name', cellDataType: 'text' },
  {
    colId: 'value',
    headerName: 'Stock value',
    value: ({ data }) => data.price * data.stock,
    cellDataType: 'number',
  },
  { field: 'launched', headerName: 'Launched', cellDataType: 'date' },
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
        text: `Add \`format\` next to \`cellDataType\` to change how values read. Sorting and filtering still use the real value, so Launched sorts by date and Margin filters on \`0.42\`, not on "42%".`,
        code: `const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  {
    field: 'price',
    headerName: 'Price',
    cellDataType: 'number',
    format: ({ value }) => (typeof value === 'number' ? usd.format(value) : ''),
  },
  {
    field: 'margin',
    headerName: 'Margin',
    cellDataType: 'number',
    format: ({ value }) => (typeof value === 'number' ? \`\${Math.round(value * 100)}%\` : ''),
  },
  {
    field: 'launched',
    headerName: 'Launched',
    cellDataType: 'date',
    format: ({ value }) => (value ? day.format(new Date(\`\${value}T00:00\`)) : ''),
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
    id: 'pagination',
    name: 'Pagination',
    title: 'Pagination',
    text: `Page the rows, or leave \`pagination\` off and scroll them inside the grid.`,
    sections: [
      {
        title: 'Page the rows',
        text: `\`pagination\` shows the footer. \`pageSize\` is the size selected at the start, and the default is 10. This grid starts at 2.

The footer sets the page size, moves with the arrows, and jumps to a page you type. Press Enter, or leave the box, to go there. A page past the last one stays on the last page.

\`pageSizeOptions\` is the list in the footer. The default is 10, 20, 50, and 100. This grid uses 2 and 5. If the current \`pageSize\` is missing from the list, the grid adds it.`,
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
  pageSize={2}
  pageSizeOptions={[2, 5]}
/>`,
      },
      {
        title: 'Scroll the rows',
        text: `\`height\` is the grid. A number is pixels, and a string is a length such as \`40vh\`. The header stays put.

Only the rows in view are drawn, so this list of 400 stays light. Leave \`height\` off and the grid grows with the rows.`,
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
        text: `\`suppressRowVirtualization\` draws every row while \`height\` keeps the frame short. This list is 40 rows, and all 40 are in the page.

Scroll the frame to see them.`,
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
      {
        title: 'No rows',
        text: `With nothing to show, the grid says "No rows to show". \`noRowsMessage\` replaces those words.

Filtering every row away uses the same message.`,
        code: `<ShunyaDataGrid
  rowData={[]}
  columnDefs={columnDefs}
  noRowsMessage="Nobody matches."
/>`,
      },
      {
        title: 'Change the page from code',
        text: `\`page()\` reads the current page. \`page\` is zero-based. \`setPage\` moves to one, and stays inside the pages there are. Changing the page size in the footer also fires \`onPageChange\`.

\`onPageChange\` receives \`page\`, \`pageCount\`, \`pageSize\`, and \`rowCount\`. \`rowCount\` is the rows on every page, after filtering.`,
        code: `<button type="button" onClick={() => api.setPage(1)}>Second page</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  pagination
  pageSize={2}
  pageSizeOptions={[2, 5]}
  onGridReady={({ api }) => { apiRef.current = api }}
  onPageChange={({ page, pageCount, pageSize }) => setNote(\`Page \${page + 1} of \${pageCount}, \${pageSize} rows\`)}
/>`,
      },
    ],
  },
  {
    id: 'loading',
    name: 'Loading',
    title: 'Loading',
    text: `\`loading\` covers the grid and blocks it. The rows stay, blurred.

The veil is a translucent mix of the background, and \`loadingBlur\` is \`8px\`, until the theme sets them.`,
    sections: [
      {
        title: 'The zero ring',
        text: `While \`loading\` is set, the grid shows a ring in the accent color and ignores clicks. Turn it off and the rows are back.`,
        code: `<button type="button" onClick={() => setLoading((on) => !on)}>{loading ? 'Hide loading' : 'Show loading'}</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  loading={loading}
/>`,
      },
      {
        title: 'Your own loader',
        text: `\`loadingOverlay\` replaces the ring. The blur and the veil stay.

\`loadingBackgroundColor\` and \`loadingBlur\` are theme params, and \`--st-loading-background-color\` and \`--st-loading-blur\` in CSS win.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  loading
  loadingOverlay={<span>Fetching</span>}
  theme={theme.withParams({ loadingBlur: 4, loadingBackgroundColor: 'transparent' })}
/>`,
      },
    ],
  },
  {
    id: 'selection',
    name: 'Selecting rows',
    title: 'Selecting rows',
    text: `Turn on row selection with a click. Leave \`rowSelection\` unset and rows are not selected.

Add a checkbox column when you want one. Cell selection can be on at the same time.`,
    sections: [
      {
        title: 'Click a row',
        text: `Click selects the row. Ctrl-click adds another. Shift-click selects every row from the last click to this one. The names under the grid come from the selection.`,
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
  rowSelection={{ mode: 'multi' }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'A checkbox column',
        text: `The checkbox is yours. It reads \`node.isSelected\` and calls \`node.setSelected\`.

Stopping the click keeps the row click from selecting twice.`,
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
  rowSelection={{ mode: 'multi' }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'One row',
        text: `\`mode: 'single'\` keeps one row selected. A click replaces the previous row.`,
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
  rowSelection={{ mode: 'single' }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'Some rows cannot be selected',
        text: `\`isRowSelectable\` returns false for Research, so those rows stay unselected. Engineering can be selected.`,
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
    mode: 'multi',
    isRowSelectable: ({ data }) => data?.department === 'Engineering',
  }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'Select from code',
        text: `\`onGridReady\` hands you the api. Every row selects all five, including rows on other pages. Clear calls \`deselectAll\`.

\`setNodesSelected\` selects the rows you name.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

const apiRef = useRef(null)

<div className="actions">
  <button type="button" onClick={() => apiRef.current?.selectAll()}>Every row</button>
  <button type="button" onClick={() => apiRef.current?.deselectAll()}>Clear</button>
  <button type="button" onClick={() => apiRef.current?.setNodesSelected({ nodes: [{ id: '1' }], newValue: true })}>Select Ada</button>
</div>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
  pagination
  pageSize={2}
  rowSelection={{ mode: 'multi' }}
  onGridReady={({ api }) => { apiRef.current = api }}
  onSelectionChanged={({ api }) => {
    const selected = api.getSelectedRows().map((row) => row.name)
    setNames(selected.length ? selected.join(', ') : 'No rows selected')
  }}
/>`,
      },
      {
        title: 'A built-in checkbox column',
        text: `\`checkboxes\` adds the column. The header checkbox selects every row. \`headerCheckbox: false\` removes it.

\`Shift\`-click a checkbox selects the rows between. \`onRowSelected\` fires for each row, and \`source\` is \`checkboxSelected\` from a checkbox.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  rowSelection={{ mode: 'multi', checkboxes: true }}
  onRowSelected={({ data, source }) => setNote(source + ' ' + (data?.name ?? ''))}
  onSelectionChanged={({ api }) => {
    setNames(api.getSelectedRows().map((row) => row.name).join(', ') || 'No rows selected')
  }}
/>`,
      },
      {
        title: 'The parent owns the selection',
        text: `\`selectedRowIds\` is the selection. Update it from \`onSelectionChanged\`, or the next render puts the old ids back.

\`getSelectedNodes()\` gives the rows, and each \`node.id\` is the row id. Leave \`selectedRowIds\` off and the grid keeps the selection.`,
        code: `const [selected, setSelected] = useState(['2'])

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  getRowId={({ data }) => data.id}
  rowSelection={{ mode: 'multi', checkboxes: true }}
  selectedRowIds={selected}
  onSelectionChanged={({ api }) => setSelected(api.getSelectedNodes().map((node) => node.id))}
/>`,
      },
    ],
  },
  {
    id: 'column-groups',
    name: 'Column groups',
    title: 'Column groups',
    text: `A column definition with \`children\` is a group header over those columns.

\`showOnColumnGroupCollapsed\` marks the columns that stay when that group is shut. The others appear when it opens.`,
    sections: [
      {
        title: 'One header over several columns',
        text: `Name and Department sit under Person. Role and Years stay on their own.

Nothing here expands, because no column sets \`showOnColumnGroupCollapsed\`.`,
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
        text: `Department has \`showOnColumnGroupCollapsed\`, so it stays when Work is shut. Click Work and Role and Years appear beside it. Click Work again and they go away.

\`hide\`, or Hide in the column menu, keeps a column off the grid whether Work is open or shut.`,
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
        text: `Work sits inside Person. \`groupId\` names each group. Leave it out and the grid assigns one. \`openByDefault\` starts both open, so Role and Years are already on screen.

Shut Work and they go away. Department stays. Shut Person and Work goes away. Name stays.`,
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
    text: `\`align\` places the header and the values: \`left\`, \`center\`, or \`right\`. Leave it unset and the text sits on the left. A number stays on the right until you set it.

\`defaultColDef\` sets it for every column. A group header uses \`align\` and leaves its columns where they are.`,
    sections: [
      {
        title: 'Headers and values',
        text: `Name is left, the default. Department is on the right. Role is centered. Years is a number, so it stays on the right.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', align: 'right' },
  { field: 'role', headerName: 'Role', align: 'center' },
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
        text: `Person is centered over Name and Department. Those columns stay on the left. Role stays on the left. Years stays on the right.`,
        code: `const columnDefs = [
  {
    headerName: 'Person',
    align: 'center',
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
    text: `Set a column’s width first. Then let columns fill the grid.`,
    sections: [
      {
        title: 'Set a width',
        text: `\`width\` is the column’s size in pixels. \`minWidth\` and \`maxWidth\` stop a drag from going past them. Try dragging Role past 200.

Name has \`flex: 1\`, so it takes the width the others leave and the grid fills the page.`,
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
        text: `\`flex\` shares the space the fixed columns leave. Role takes twice Department’s share.

\`width\` is ignored on a flex column. Drag an edge and that column keeps the width you give it.`,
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
    text: `\`pinned\` is \`left\` or \`right\`. That column stays put while the others scroll.

\`hide: true\` leaves a column out when the grid loads. The checklist and the column menu bring it back. The same menu moves a column.`,
    sections: [
      {
        title: 'Pin left and right',
        text: `Name stays on the left and Years stays on the right. Scroll and Department and Role move. The menu on a header pins a column or unpins it.`,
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
        text: `Role has \`hide: true\`, so it is missing when the grid loads. Open a column menu, choose Choose columns, and check Role to bring it back.

Hide in that menu takes a column away.`,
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
/>`,
      },
      {
        title: 'Move a column',
        text: `Open the menu on Role and choose Move left. Role swaps with Department. Move right puts it back. The first column cannot move left, and the last cannot move right.`,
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
    id: 'column-state',
    name: 'Column state',
    title: 'Column state',
    text: `\`getColumnState\` returns each column in display order, with \`colId\` and \`width\`, plus any of these the column has:

- \`flex\`, \`hide\`, \`pinned\`
- \`sort\`, \`sortIndex\`
- \`rowGroup\`, \`rowGroupIndex\`, \`aggFunc\`

The checkbox column and the group column are left out.`,
    sections: [
      {
        title: 'Save a layout',
        text: `\`applyColumnState\` puts a saved layout back. Each object replaces that column, so a field left off is turned off, and a column left out of the list stays as it is. \`applyOrder: true\` uses the list order. It returns false when a \`colId\` matches no column.

\`resetColumnState\` goes back to the column defs. \`onColumnStateChanged\` fires after a width, order, visibility, pin, sort, grouping, or \`aggFunc\` change. \`source\` is \`ui\`, \`api\`, or \`flex\`. A resize fires once, when the drag ends.`,
        code: `<button type="button" onClick={() => api.applyColumnState({
  state: [
    { colId: 'years', pinned: 'left' },
    { colId: 'name' },
    { colId: 'role', hide: true },
  ],
  applyOrder: true,
})}>Apply</button>
<button type="button" onClick={() => api.resetColumnState()}>Reset</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  onGridReady={({ api }) => { apiRef.current = api }}
  onColumnStateChanged={({ source }) => setNote(source)}
/>`,
      },
      {
        title: 'Open and close header groups',
        text: `\`getColumnGroupState\` returns \`[{ groupId, open }]\`. \`setColumnGroupState\` and \`setColumnGroupOpened\` open or close groups.

A group’s id is its \`groupId\`.`,
        code: `<button type="button" onClick={() => api.setColumnGroupOpened('work', false)}>Shut Work</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={[
    {
      headerName: 'Work',
      groupId: 'work',
      openByDefault: true,
      children: [
        { field: 'department', showOnColumnGroupCollapsed: true },
        { field: 'role' },
        { field: 'years' },
      ],
    },
  ]}
/>`,
      },
    ],
  },
  {
    id: 'grouping',
    name: 'Grouping rows',
    title: 'Grouping rows',
    text: `Group rows by one column, or by several. The first group is the outer one. Add a count or a sum after that.`,
    sections: [
      {
        title: 'Group by a column',
        text: `Department is grouped. The chevron opens the people in that group.

Years is a number, so the group shows the total and the header reads \`sum (Years)\`. Group row weight in the theme builder bolds these rows.`,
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
        text: `\`aggFunc\` is one of:

- \`sum\`, \`min\`, \`max\`, \`count\`
- \`mean\`, \`median\`, \`mode\`
- \`first\`, \`last\`, \`none\`

\`none\` leaves the column alone, including a number column that would otherwise be summed. The header reads \`count (Name)\` and \`sum (Years)\`. \`headerValueGetter\` replaces that text.`,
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
        text: `Department is the outer group. Open it and Role is the group inside.

\`rowGroupIndex\` sets that order. The column menu can add another group too.`,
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
        text: `Put a function on the data grid as \`aggFuncs\` and name it from the column. Or set \`aggFunc\` to the function itself.

\`values\` is the cells in the group. A group that contains groups passes each inner result. \`headerValueGetter\` replaces \`spread (Years)\`.`,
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
      {
        title: 'A column for each level',
        text: `\`groupDisplayType: 'multipleColumns'\` gives each group level its own column.

\`singleColumn\`, the default, puts every level in one group column.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  groupDisplayType="multipleColumns"
/>`,
      },
      {
        title: 'A group as a row',
        text: `\`groupDisplayType: 'groupRows'\` draws each group as a row across the grid.

\`groupRowRendererParams={{ suppressCount: true }}\` hides the count on that row.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  groupDisplayType="groupRows"
  groupRowRendererParams={{ suppressCount: true }}
/>`,
      },
      {
        title: 'The group column',
        text: `\`autoGroupColumnDef\` sets the group column header, width, and pin. \`suppressCount\` hides the number of rows.

On \`groupRows\`, \`groupRowRendererParams={{ suppressCount: true }}\` does the same.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  autoGroupColumnDef={{ headerName: 'Team', suppressCount: true }}
/>`,
      },
      {
        title: 'Open when the grid loads',
        text: `\`groupDefaultExpanded: 1\` opens the first level, and \`-1\` opens all. \`isGroupOpenByDefault\` decides per group and wins over that number.

\`enableRowGroup: false\` leaves Group off that column’s menu.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={[
    { field: 'name', enableRowGroup: false },
    { field: 'department', rowGroup: true },
    { field: 'role' },
    { field: 'years' },
  ]}
  groupDefaultExpanded={0}
  isGroupOpenByDefault={({ key }) => key === 'Engineering'}
/>`,
      },
      {
        title: 'Open from code',
        text: `\`expandAll\` opens every group. \`collapseAll\` shuts them. \`setRowNodeExpanded\` opens one, and \`expandParents\` opens the groups around it.

\`onRowGroupOpened\` fires for each change.`,
        code: `<button type="button" onClick={() => api.expandAll()}>Expand</button>
<button type="button" onClick={() => api.collapseAll()}>Collapse</button>
<button type="button" onClick={() => {
  const node = api.getDisplayedRowAtIndex(0)
  if (node) api.setRowNodeExpanded(node, true)
}}>Open the first group</button>

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  onGridReady={({ api }) => { apiRef.current = api }}
  onRowGroupOpened={({ node, expanded }) => setNote((node.key ?? '') + (expanded ? ' open' : ' shut'))}
/>`,
      },
      {
        title: 'A group checkbox',
        text: `\`groupSelects: 'descendants'\` gives a group row a checkbox that selects its rows. \`'filteredDescendants'\` selects only the rows that pass the filters.

The default, \`'self'\`, gives group rows no checkbox.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  rowSelection={{ mode: 'multi', checkboxes: true, groupSelects: 'descendants' }}
/>`,
      },
      {
        title: 'Read the rows in the group',
        text: `\`aggFunc\` can be the function itself. \`rowNode.allLeafChildren\` holds the group’s rows, so a mean can read years on each one.

\`values\` is only this column.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department', rowGroup: true },
  { field: 'role', headerName: 'Role' },
  {
    field: 'years',
    headerName: 'Years',
    aggFunc: ({ rowNode }) => {
      const rows = rowNode.allLeafChildren.map((node) => node.data).filter(Boolean)
      if (rows.length === 0) return null
      return Math.round(rows.reduce((sum, row) => sum + row.years, 0) / rows.length)
    },
  },
]

<ShunyaDataGrid rowData={people} columnDefs={columnDefs} />`,
      },
    ],
  },
  {
    id: 'totals',
    name: 'Total rows',
    title: 'Total rows',
    text: `A grand total is one row of each column’s \`aggFunc\` across every row. A group total is that same row inside an open group.

A column with no \`aggFunc\` stays blank. The group column says Total.`,
    sections: [
      {
        title: 'Grand total',
        text: `\`pinnedBottom\` stays under the rows. \`pinnedTop\` sits above them. The total stays put while the rows scroll.`,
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
        text: `\`totalValueGetter\` replaces Total. The grand total is \`level\` -1.

The theme builder sets the row: Total row background, Total row text, Total row weight, and Grand total line (\`footerBackgroundColor\`, \`footerTextColor\`, \`totalRowFontWeight\`, \`grandTotalRowBorder\`).`,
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
        text: `\`groupTotalRow="bottom"\` adds the total when the group is open, and the group row hides those values. \`top\` puts the total first inside the group.

A function can return a position for some groups only. It uses the same colors as the grand total.`,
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
        title: 'Pinned above the rows',
        text: `\`pinnedTop\` stays above the rows. It stays put while they scroll, the same way \`pinnedBottom\` stays under them.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  grandTotalRow="pinnedTop"
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
      {
        title: 'Some groups only',
        text: `\`groupTotalRow\` can be a function. Engineering gets a total at the bottom of the group. Research gets none.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  groupTotalRow={({ key }) => (key === 'Engineering' ? 'bottom' : undefined)}
  defaultColDef={{ flex: 1, filter: false, resizable: false }}
/>`,
      },
    ],
  },
  {
    id: 'row-events',
    name: 'Row events',
    title: 'Row events',
    text: `A click and a double-click each report the row. The event carries \`data\`, the displayed \`rowIndex\`, and \`node\`. \`node.id\` is the row id, and \`node.getValue\` reads a column.`,
    sections: [
      {
        title: 'Click and double-click',
        text: `\`onRowClicked\` runs for a click. \`onRowDoubleClicked\` runs for a double-click, after the click.

\`data\` is the row object. On a group row it is \`undefined\`, and \`node.group\` is true. \`rowIndex\` is the row's place on screen, so sorting, filtering, and paging change it.

The line under the grid shows the row id and the name from the click.`,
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
  onRowClicked={({ node }) => setNote(\`Clicked \${node.id}: \${node.getValue('name')}\`)}
  onRowDoubleClicked={({ node }) => setNote(\`Double-clicked \${node.id}: \${node.getValue('name')}\`)}
/>`,
      },
      {
        title: 'Column values',
        text: `\`node.getValue\` takes the column id. The id is \`field\`, unless the column sets \`colId\`. You can also pass the \`field\` when the column has a different \`colId\`.

A column with \`value\` has no field to read from \`data\`. \`getValue\` still returns that column's value. A hidden column works the same way. An unknown column returns \`undefined\`.

This grid's Label column uses \`colId: 'label'\` and a \`value\` function. Click a row to read it by \`label\`, and to read Name by \`name\`.`,
        code: `const [note, setNote] = useState('Click a row')

const columnDefs = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { colId: 'label', headerName: 'Label', value: ({ data }) => data ? \`\${data.name}, \${data.role}\` : '' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
  onRowClicked={({ node }) => setNote(\`\${node.getValue('name')} · \${node.getValue('label')}\`)}
/>`,
      },
      {
        title: 'The row id',
        text: `\`getRowId\` returns the id for that row. This grid uses the name. Omit \`getRowId\` and the id is the row's index in \`rowData\`: \`"0"\`, \`"1"\`, and so on. A field named \`id\` is not used unless \`getRowId\` returns it.

The index id follows the row's place in the array. Inserting, removing, or reordering rows changes it. Pass \`getRowId\` when selection, or a saved id, must stay with the same row. Each id must be unique. The grid warns once if two rows share an id.

Selection uses this id, so with \`getRowId\` it still points at the same person if the list is reordered.`,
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
  rowSelection={{ mode: 'multi' }}
/>`,
      },
    ],
  },
  {
    id: 'cells',
    name: 'Selecting cells',
    title: 'Selecting cells',
    text: `Leave \`cellSelection\` unset and cells are not selected. Leave \`rowSelection\` unset and rows are not selected. Both can be on.

The letters in a cell do not highlight.`,
    sections: [
      {
        title: 'A rectangle',
        text: `\`cellSelection\` is on, so a press and a drag select that rectangle. \`Shift\`-click does the same from the cell you pressed first. A click also selects that row. A drag leaves those rows as they are.

Right-click and choose Copy cells, or press \`Ctrl+C\` (\`Command+C\` on a Mac). A tab sits between cells and a new line between rows. Those cells flash. Copy row copies the selected rows.`,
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
  rowSelection={{ mode: 'multi' }}
  cellSelection
/>`,
      },
      {
        title: 'One cell',
        text: `\`range: false\` selects the cell you press. A drag does not spread across columns, and \`Shift\`-click does not extend it.

The row click still selects the row.`,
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
  rowSelection={{ mode: 'multi' }}
  cellSelection={{ range: false }}
/>`,
      },
    ],
  },
  {
    id: 'editing',
    name: 'Editing',
    title: 'Editing',
    text: `\`editable\` opens an editor on that column. Those cells are tinted. \`Enter\` keeps the value and moves down. \`Escape\` puts the old value back. \`Tab\` moves to the next editable cell.

\`onCellValueChanged\` reports the row, the field, the new value, and a source such as \`edit\` or \`paste\`. Put that row into your state. The grid does not change the objects you passed in.`,
    sections: [
      {
        title: 'Double-click',
        text: `Double-click Role, type, and press \`Enter\`. The line under the grid is the change.`,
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
        text: `\`singleClickEdit\` opens the editor on one click. Set it on the data grid, or on one column.`,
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
        text: `\`cellEditor\` draws the open cell. This one is a dropdown. \`onValueChange\` keeps the choice. \`stopEditing\` writes it onto the row.`,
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
      {
        title: 'Editors the grid ships',
        text: `Leave \`cellEditor\` off and the editor follows the type: text, number, date, or a checkbox for a boolean. An editable boolean toggles on click and does not open a box.

- \`cellEditor: 'select'\` is a dropdown. \`cellEditorParams\` passes \`values\`.
- A number takes \`min\`, \`max\`, \`precision\`, and \`step\`.
- A date takes \`min\` and \`max\`.`,
        code: `const columnDefs = [
  { field: 'name', headerName: 'Name', editable: true },
  {
    field: 'role',
    headerName: 'Role',
    editable: true,
    cellEditor: 'select',
    cellEditorParams: { values: ['Lead', 'Senior', 'Analyst', 'Director', 'Principal'] },
  },
  {
    field: 'years',
    headerName: 'Years',
    editable: true,
    cellDataType: 'number',
    cellEditorParams: { min: 0, max: 80, precision: 0 },
  },
  { field: 'active', headerName: 'Active', editable: true },
]`,
      },
      {
        title: 'What gets stored',
        text: `\`parse\` turns the edited text into the stored value. Without it, the grid reads the text for the column’s type.

\`editable\` can be a function, so only Engineering can edit Role.`,
        code: `{
  field: 'years',
  editable: true,
  parse: ({ value }) => Number(value),
},
{
  field: 'role',
  editable: ({ data }) => data?.department === 'Engineering',
}`,
      },
      {
        title: 'Clicks stay closed',
        text: `\`suppressClickEdit\` keeps a click from opening the editor. \`Enter\`, \`F2\`, typing, and the api still open it.`,
        code: `<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  suppressClickEdit
/>`,
      },
      {
        title: 'Edit from code',
        text: `\`startEditingCell\` opens a cell. \`key\` is typed in, as if that key had opened it. \`stopEditing()\` keeps the edit, and \`stopEditing(true)\` throws it away.

\`getEditingCells\` lists the open editors. \`onCellEditingStarted\` and \`onCellEditingStopped\` fire around each one.`,
        code: `<button type="button" onClick={() => api.startEditingCell({ rowIndex: 0, colKey: 'role' })}>Edit the first role</button>

<ShunyaDataGrid
  rowData={rows}
  columnDefs={columnDefs}
  onGridReady={({ api }) => { apiRef.current = api }}
  onCellEditingStarted={() => setNote('Editing')}
  onCellEditingStopped={({ valueChanged }) => setNote(valueChanged ? 'Kept' : 'Cancelled')}
/>`,
      },
    ],
  },
  {
    id: 'copying',
    name: 'Copying',
    title: 'Copying',
    text: `Copy writes the selected cells, or the selected rows when no cells are selected.

Paste writes into the editable cells from the focused cell, or from the top-left selected cell.`,
    sections: [
      {
        title: 'Separators',
        text: `\`columnSeparator\` joins cells on a row. A tab is the default. \`rowSeparator\` joins rows. A new line is the default.

This grid uses a comma and a semicolon. \`copyHeadersToClipboard\` adds a line of column names to every copy.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  rowSelection={{ mode: 'multi' }}
  cellSelection
  copyHeadersToClipboard
  clipboard={{ columnSeparator: ',', rowSeparator: ';' }}
/>

// Name,Department;Ada Lovelace,Engineering;Grace Hopper,Engineering`,
      },
      {
        title: 'Paste, cut, and delete',
        text: `The name and role cells are editable. Select some, copy, and \`Ctrl+V\` (\`Command+V\`) pastes them. One copied value fills every selected cell. \`Ctrl+X\` cuts, and \`Delete\` clears.

\`suppressClipboardPaste\` and \`suppressCutToClipboard\` turn those off. \`copyToClipboard\`, \`cutToClipboard\`, and \`pasteFromClipboard\` do the same from code.`,
        code: `<ShunyaDataGrid
  rowData={rows}
  columnDefs={[
    { field: 'name', editable: true },
    { field: 'department' },
    { field: 'role', editable: true },
    { field: 'years' },
  ]}
  cellSelection
  onCellValueChanged={({ data, field, newValue }) => {
    setRows((current) => current.map((row) => (row.id === data?.id ? { ...row, [field!]: newValue } : row)))
  }}
/>`,
      },
      {
        title: 'Change the text',
        text: `\`processCellForClipboard\` changes one copied cell. \`processCellFromClipboard\` changes one pasted cell, and it runs before \`parse\`.`,
        code: `<ShunyaDataGrid
  rowData={rows}
  columnDefs={[
    { field: 'name', editable: true },
    { field: 'department' },
    { field: 'role' },
    { field: 'years' },
  ]}
  cellSelection
  processCellForClipboard={({ value }) => String(value ?? '').toUpperCase()}
  processCellFromClipboard={({ value }) => String(value ?? '').trim()}
  onCellValueChanged={({ data, field, newValue }) => {
    setRows((current) => current.map((row) => (row.id === data?.id ? { ...row, [field!]: newValue } : row)))
  }}
/>`,
      },
    ],
  },
  {
    id: 'menu',
    name: 'Context menu',
    title: 'Context menu',
    text: `Right-click a cell. The menu is there when the grid selects rows, when it selects cells, or when it selects neither.`,
    sections: [
      {
        title: 'Copy cell and Copy row',
        text: `Leave \`contextMenuItems\` unset and the menu is Copy cell, Copy cell with headers, Copy row, and Copy row with headers. This grid selects rows.

Copy row copies every selected row, and those rows flash, so a right-click on a different row still shows what was copied. When no row is selected, Copy row copies the row under the pointer.

\`Ctrl+C\` copies the selected rows while the grid is focused, without the header line.`,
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
  rowSelection={{ mode: 'multi' }}
/>`,
      },
      {
        title: 'Your own menu',
        text: `Pass \`contextMenuItems\` and that list is the whole menu. Include \`'copyCell'\`, \`'copyCellWithHeaders'\`, \`'copyRow'\`, and \`'copyRowWithHeaders'\` to keep those.

A custom action receives the row and cell under the pointer, and it can do whatever you write.`,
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
  rowSelection={{ mode: 'multi' }}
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
    id: 'styles',
    name: 'Styles',
    title: 'Styles',
    text: `\`cellStyle\` and \`cellClass\` style a cell. \`rowStyle\` and \`rowClass\` style a row.

A style is an object or a function. A class is a string or a function.`,
    sections: [
      {
        title: 'Color a cell or a row',
        text: `A function receives the cell or the row and returns a style, or nothing. They run again when the row draws. A background on a row style paints every cell in that row.

For a class, give the cells the color in CSS, such as \`.st-root tr.late > .st-td\`.`,
        code: `<ShunyaDataGrid
  rowData={people}
  columnDefs={[
    { field: 'name' },
    { field: 'department' },
    { field: 'role' },
    {
      field: 'years',
      cellStyle: ({ value }) => (Number(value) < 10 ? { color: '#b42318' } : null),
      cellClass: ({ value }) => (Number(value) < 10 ? 'low' : undefined),
    },
  ]}
  rowStyle={({ data }) => (data?.department === 'Research' ? { background: '#f3e8ff' } : undefined)}
  rowClass={({ data }) => (data?.department === 'Research' ? 'research' : undefined)}
/>`,
      },
      {
        title: 'Flash a change',
        text: `\`enableCellChangeFlash\` flashes a cell when its value changes, from new \`rowData\` matched by \`getRowId\`, an edit, a paste, or \`refreshCells\`.

\`refreshCells\` draws every row again. \`suppressFlash: true\` skips the flash. \`flashCells\` flashes cells now. The theme param \`cellFlashBackgroundColor\` sets the color.`,
        code: `<button type="button" onClick={() => setRows((current) => current.map((row, index) => index === 0 ? { ...row, years: row.years + 1 } : row))}>Add a year</button>
<button type="button" onClick={() => api.flashCells({ columns: ['name'] })}>Flash names</button>
<button type="button" onClick={() => api.refreshCells({ suppressFlash: true })}>Refresh</button>

<ShunyaDataGrid
  rowData={rows}
  getRowId={({ data }) => data.id}
  columnDefs={[
    { field: 'name' },
    { field: 'department' },
    { field: 'role' },
    { field: 'years', editable: true, enableCellChangeFlash: true },
  ]}
  onCellValueChanged={({ data, field, newValue }) => {
    setRows((current) => current.map((row) => (row.id === data?.id ? { ...row, [field!]: newValue } : row)))
  }}
/>`,
      },
    ],
  },
  {
    id: 'themes',
    name: 'Themes',
    title: 'Themes',
    text: `Pass a theme to the grid. Pick a built-in one, change a single value, or start from three colors.`,
    sections: [
      {
        title: 'Pick a theme',
        text: `\`themeJamuni\` is jamun purple: plum-black, with a lighter plum accent. \`themePrakash\` is the plain light theme, with a plum accent. \`themeRatri\` is neutral black, with a light accent.

This grid passes \`themeJamuni\`. Click rows to see the selection color.`,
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
  rowSelection={{ mode: 'multi' }}
/>`,
      },
      {
        title: 'Change one value',
        text: `\`withParams\` returns a new theme. This one keeps Prakash and swaps the accent for green.`,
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
        text: `\`backgroundColor\`, \`foregroundColor\`, and \`accentColor\` are enough. Every other color is mixed from them.

The commented lines are the defaults.`,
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
  // cellFlashBackgroundColor: { ref: 'accentColor', mix: 0.3 },
  // editableCellBackgroundColor mixes #c4a574 onto the background at 28%
  // footerBackgroundColor: { ref: 'backgroundColor' },
  // footerTextColor: { ref: 'foregroundColor' },
  // grandTotalRowBorder: true,
  // loadingBackgroundColor mixes the background at 24% over transparent
  // loadingBlur: 8,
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
      text: `Theme params cover the filter popup and column menu. For anything more, target these classes:

- \`.st-menu\` wraps each menu and gets \`.st-menu-open\` while it is open
- \`.st-menu-button\` is the funnel or ⋮ button
- \`.st-icon-on\` marks a funnel whose column is filtered
- \`.st-menu-panel\` is the popup

The popup opens in the browser’s top layer, so \`z-index\` and \`overflow\` on the grid do not affect it, but selectors such as \`.orders .st-menu-panel\` still match and theme variables still apply.`,
    },
  },
  {
    id: 'builder',
    name: 'Theme builder',
    title: 'Theme builder',
    text: `Name your theme, pick colors, type, and borders, and check the grid as you go. Export saves a \`.theme.json\` file. Import loads one you saved so you can keep editing.`,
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
  rowSelection={{ mode: 'multi' }}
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
  { label: 'Rows', ids: ['sorting', 'filter', 'pagination', 'loading', 'grouping', 'totals', 'row-events'] },
  { label: 'Columns', ids: ['types', 'width', 'alignment', 'pin-hide', 'column-groups', 'column-state'] },
  { label: 'Selection', ids: ['selection', 'cells', 'copying', 'menu'] },
  { label: 'Editing', ids: ['editing', 'keyboard'] },
  { label: 'Themes', ids: ['themes', 'styles', 'builder'] },
]
