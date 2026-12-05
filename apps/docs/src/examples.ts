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
] as const

export type ExampleId = (typeof examples)[number]['id']
