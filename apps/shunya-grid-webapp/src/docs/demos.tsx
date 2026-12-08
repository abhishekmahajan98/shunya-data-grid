import { useRef, useState } from 'react'
import {
  ShunyaDataGrid,
  createTheme,
  themeJamuni,
  themePrakash,
  type ColDef,
  type DataTypeDefinitions,
  type ShunyaGridApi,
} from '@shunyadev/data-grid'
import {
  columns,
  mathematicians,
  people,
  products,
  quiet,
  type Mathematician,
  type Person,
  type Product,
} from './data'
import type { ExampleId } from './examples'
import { ThemeBuilder } from '../components/ThemeBuilder'
import { useSiteTheme } from '../theme/themes'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })
const ownerName = ({ value }: { value: unknown }) => (value as Product['owner'] | undefined)?.name ?? ''
const stockValue = ({ data }: { data: Product | undefined }) => (data ? data.price * data.stock : null)

const productGrids: Record<string, ColDef<Product>[]> = {
  'filter:0': [
    { field: 'name', headerName: 'Name' },
    { field: 'price', headerName: 'Price' },
    { field: 'launched', headerName: 'Launched' },
    { field: 'inStock', headerName: 'In stock' },
  ],
  'filter:1': [
    { field: 'sku', headerName: 'SKU', filter: 'number' },
    { field: 'name', headerName: 'Name', filter: 'text' },
    { field: 'stock', headerName: 'Stock' },
    { field: 'owner', headerName: 'Owner', valueFormatter: ownerName, filter: false },
  ],
  'filter:2': [
    {
      field: 'name',
      headerName: 'Name',
      filterParams: { filterOptions: ['startsWith', 'contains'], defaultOption: 'startsWith' },
    },
    { field: 'price', headerName: 'Price', filterParams: { filterOptions: ['lessThan', 'greaterThan', 'inRange'] } },
    { field: 'launched', headerName: 'Launched', filterParams: { filterOptions: ['greaterThan'] } },
    { field: 'featured', headerName: 'Featured', cellDataType: 'boolean' },
  ],
  'filter:3': [
    {
      field: 'name',
      headerName: 'Name',
      filterParams: { filterPlaceholder: ({ filterOption }) => `${filterOption}…` },
    },
    { field: 'price', headerName: 'Price', filterParams: { defaultJoinOperator: 'OR' } },
  ],
  'filter:4': [
    {
      field: 'name',
      headerName: 'Name',
    },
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
  ],
  'types:0': [
    { field: 'name', headerName: 'Name' },
    { field: 'price', headerName: 'Price' },
    { field: 'inStock', headerName: 'In stock' },
    { field: 'launched', headerName: 'Launched' },
    { field: 'owner', headerName: 'Owner', valueFormatter: ownerName },
  ],
  'types:1': [
    { field: 'sku', headerName: 'SKU', cellDataType: 'text' },
    { field: 'name', headerName: 'Name', cellDataType: 'text' },
    { colId: 'value', headerName: 'Stock value', valueGetter: stockValue, cellDataType: 'number' },
    { field: 'launched', headerName: 'Launched', cellDataType: 'dateString' },
    { field: 'stock', headerName: 'Stock', cellDataType: false },
  ],
  'types:2': [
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
      valueFormatter: ({ value }) => (typeof value === 'number' ? `${Math.round(value * 100)}%` : ''),
    },
    {
      field: 'launched',
      headerName: 'Launched',
      cellDataType: 'dateString',
      valueFormatter: ({ value }) => (value ? day.format(new Date(`${value}T00:00`)) : ''),
    },
  ],
  'types:3': [
    { field: 'name', headerName: 'Name' },
    { field: 'price', headerName: 'Price', cellDataType: 'currency' },
    { colId: 'value', headerName: 'Stock value', valueGetter: stockValue, cellDataType: 'currency' },
  ],
}

const scrollColumns: ColDef<Mathematician>[] = [
  { field: 'name', headerName: 'Name', flex: 1 },
  { field: 'field', headerName: 'Field', flex: 1 },
  { field: 'origin', headerName: 'Origin', flex: 1 },
  { field: 'born', headerName: 'Born', width: 90 },
  { field: 'knownFor', headerName: 'Known for', flex: 2 },
]

const currencyTypes: DataTypeDefinitions<Product> = {
  currency: {
    baseDataType: 'number',
    valueFormatter: ({ value }) => (typeof value === 'number' ? usd.format(value) : ''),
  },
}

export function Demo({ id, section = 0 }: { id: ExampleId; section?: number }) {
  const { grid } = useSiteTheme()
  if (id === 'themes') {
    if (section === 1) {
      return (
        <ShunyaDataGrid
          key={id}
          rowData={people}
          theme={themePrakash.withParams({ accentColor: '#15803d' })}
          columnDefs={columns}
          defaultColDef={{ flex: 1 }}
        />
      )
    }
    if (section === 2) {
      return (
        <ShunyaDataGrid
          key={id}
          rowData={people}
          theme={createTheme({
            backgroundColor: '#fffaf3',
            foregroundColor: '#3f2a1d',
            accentColor: '#c2410c',
          })}
          columnDefs={columns}
          defaultColDef={{ flex: 1 }}
        />
      )
    }
    return <ThemesDemo key={id} />
  }
  if (id === 'builder') return <ThemeBuilder key={id} />

  const productColumns = productGrids[`${id}:${section}`]
  if (productColumns) {
    return (
      <ShunyaDataGrid
        key={`${id}:${section}`}
        rowData={products}
        theme={grid}
        columnDefs={productColumns}
        dataTypeDefinitions={currencyTypes}
        defaultColDef={{ resizable: false, suppressHeaderMenuButton: true, flex: 1 }}
      />
    )
  }

  if (id === 'start') {
    return (
      <ShunyaDataGrid key={id} rowData={people} theme={grid} columnDefs={columns} defaultColDef={{ flex: 1 }} />
    )
  }

  if (id === 'sorting') {
    const columnDefs: ColDef<Person>[] = columns.map((column) =>
      column.field === 'role' ? { ...column, sortable: false } : column,
    )
    return <ShunyaDataGrid key={id} rowData={people} theme={grid} columnDefs={columnDefs} defaultColDef={quiet} />
  }

  if (id === 'quick-filter') {
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
        quickFilter
      />
    )
  }

  if (id === 'pagination') {
    if (section === 2) {
      const rows: Mathematician[] = Array.from({ length: 40 }, (_, index) => ({
        id: String(index),
        name: `Row ${index + 1}`,
        field: 'Arithmetic',
        origin: 'India',
        born: index + 1,
        knownFor: 'One row of a long list',
      }))
      return (
        <ShunyaDataGrid
          key="every-row"
          rowData={rows}
          theme={grid}
          columnDefs={scrollColumns}
          defaultColDef={{ filter: false, resizable: false, suppressHeaderMenuButton: true }}
          height="40vh"
          suppressRowVirtualization
        />
      )
    }
    if (section === 1) {
      const rows: Mathematician[] = Array.from({ length: 400 }, (_, index) => ({
        id: String(index),
        name: `Row ${index + 1}`,
        field: 'Arithmetic',
        origin: 'India',
        born: index + 1,
        knownFor: 'One row of a long list',
      }))
      return (
        <ShunyaDataGrid
          key="scroll"
          rowData={rows}
          theme={grid}
          columnDefs={scrollColumns}
          defaultColDef={{ filter: false, resizable: false, suppressHeaderMenuButton: true }}
          height="40vh"
        />
      )
    }
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people} theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        pagination
        paginationPageSize={2}
      />
    )
  }

  if (id === 'selection') return <SelectionDemo key={`${id}:${section}`} section={section} />

  if (id === 'row-events') return <RowEventsDemo key={`${id}:${section}`} ids={section === 1} />

  if (id === 'cells') {
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
        cellSelection={section === 1 ? { range: false } : true}
      />
    )
  }

  if (id === 'editing') return <EditingDemo key={`${id}:${section}`} section={section} />

  if (id === 'copying') {
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
        cellSelection
        clipboard={{ columnSeparator: ',', rowSeparator: ';' }}
      />
    )
  }

  if (id === 'menu') return <MenuDemo key={`${id}:${section}`} section={section} />

  if (id === 'alignment') {
    const columnDefs =
      section === 0
        ? [
            { field: 'name' as const, headerName: 'Name' },
            { field: 'department' as const, headerName: 'Department', headerAlign: 'right' as const },
            { field: 'role' as const, headerName: 'Role', headerAlign: 'center' as const, cellAlign: 'center' as const },
            { field: 'years' as const, headerName: 'Years' },
          ]
        : [
            {
              headerName: 'Person',
              headerAlign: 'center' as const,
              children: [
                { field: 'name' as const, headerName: 'Name' },
                { field: 'department' as const, headerName: 'Department' },
              ],
            },
            { field: 'role' as const, headerName: 'Role' },
            { field: 'years' as const, headerName: 'Years' },
          ]
    return (
      <ShunyaDataGrid
        key={`${id}:${section}`}
        rowData={people}
        theme={grid}
        columnDefs={columnDefs}
        defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
      />
    )
  }

  if (id === 'column-groups') {
    const columnDefs =
      section === 0
        ? [
            {
              headerName: 'Person',
              children: [
                { field: 'name' as const, headerName: 'Name' },
                { field: 'department' as const, headerName: 'Department' },
              ],
            },
            { field: 'role' as const, headerName: 'Role' },
            { field: 'years' as const, headerName: 'Years' },
          ]
        : section === 1
          ? [
              { field: 'name' as const, headerName: 'Name' },
              {
                headerName: 'Work',
                children: [
                  { field: 'department' as const, headerName: 'Department', showOnColumnGroupCollapsed: true },
                  { field: 'role' as const, headerName: 'Role' },
                  { field: 'years' as const, headerName: 'Years' },
                ],
              },
            ]
          : [
              {
                headerName: 'Person',
                groupId: 'person',
                openByDefault: true,
                children: [
                  { field: 'name' as const, headerName: 'Name', showOnColumnGroupCollapsed: true },
                  {
                    headerName: 'Work',
                    groupId: 'work',
                    openByDefault: true,
                    children: [
                      { field: 'department' as const, headerName: 'Department', showOnColumnGroupCollapsed: true },
                      { field: 'role' as const, headerName: 'Role' },
                      { field: 'years' as const, headerName: 'Years' },
                    ],
                  },
                ],
              },
            ]
    return (
      <ShunyaDataGrid
        key={`${id}:${section}`}
        rowData={people}
        theme={grid}
        columnDefs={columnDefs}
        defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
      />
    )
  }

  if (id === 'pin-hide') {
    const columnDefs: ColDef<Person>[] =
      section === 0
        ? [
            { field: 'name', headerName: 'Name', pinned: 'left', width: 160 },
            { field: 'department', headerName: 'Department', width: 420 },
            { field: 'role', headerName: 'Role', width: 420 },
            { field: 'years', headerName: 'Years', pinned: 'right', width: 120 },
          ]
        : section === 1
          ? [
              { field: 'name', headerName: 'Name' },
              { field: 'department', headerName: 'Department' },
              { field: 'role', headerName: 'Role', hide: true },
              { field: 'years', headerName: 'Years' },
            ]
          : [
              { field: 'name', headerName: 'Name' },
              { field: 'department', headerName: 'Department' },
              { field: 'role', headerName: 'Role' },
              { field: 'years', headerName: 'Years' },
            ]
    return (
      <ShunyaDataGrid
        key={`${id}:${section}`}
        rowData={people}
        theme={grid}
        columnDefs={columnDefs}
        defaultColDef={
          section === 0
            ? { filter: false, resizable: false }
            : { flex: 1, filter: false, resizable: false }
        }
        columnPanel={section === 1}
      />
    )
  }

  if (id === 'width') {
    const columnDefs: ColDef<Person>[][] = [
      [
        { field: 'name', headerName: 'Name', flex: 1, minWidth: 160 },
        { field: 'department', headerName: 'Department', width: 180 },
        { field: 'role', headerName: 'Role', width: 160, maxWidth: 200 },
        { field: 'years', headerName: 'Years', width: 100 },
      ],
      [
        { field: 'name', headerName: 'Name', width: 180 },
        { field: 'department', headerName: 'Department', flex: 1 },
        { field: 'role', headerName: 'Role', flex: 2 },
        { field: 'years', headerName: 'Years', width: 100 },
      ],
    ]
    return (
      <ShunyaDataGrid
        key={`${id}:${section}`}
        rowData={people}
        theme={grid}
        columnDefs={columnDefs[section] ?? columnDefs[0]!}
        defaultColDef={{ filter: false }}
      />
    )
  }

  if (id === 'totals') {
    const columnDefs: ColDef<Person>[] = [
      { field: 'name', headerName: 'Name', aggFunc: 'count' },
      { field: 'department', headerName: 'Department', rowGroup: true },
      { field: 'role', headerName: 'Role' },
      { field: 'years', headerName: 'Years', aggFunc: 'sum' },
    ]
    return (
      <ShunyaDataGrid
        key={`${id}:${section}`}
        theme={grid}
        columnDefs={columnDefs}
        rowData={section === 4 ? [] : people}
        grandTotalRow={section === 2 || section === 3 ? undefined : 'pinnedBottom'}
        totalValueGetter={section === 1 ? ({ level }) => (level < 0 ? 'Grand Total' : 'Total') : undefined}
        groupTotalRow={section === 2 || section === 3 ? 'bottom' : undefined}
        groupSuppressBlankHeader={section === 3}
        alwaysShowGrandTotalRow={section === 4}
        defaultColDef={{ filter: false, resizable: false, flex: 1 }}
      />
    )
  }

  if (id === 'grouping') {
    const spread = ({ values }: { values: unknown[] }) => {
      const numbers = values.filter((value): value is number => typeof value === 'number')
      if (numbers.length === 0) return null
      return Math.max(...numbers) - Math.min(...numbers)
    }
    const columnDefs: ColDef<Person>[] =
      section === 3
        ? [
            { field: 'name', headerName: 'Name' },
            { field: 'department', headerName: 'Department', rowGroup: true },
            { field: 'role', headerName: 'Role' },
            { field: 'years', headerName: 'Years', aggFunc: 'spread', headerValueGetter: () => 'Spread' },
          ]
        : section === 2
        ? [
            { field: 'name', headerName: 'Name' },
            { field: 'department', headerName: 'Department', rowGroup: true, rowGroupIndex: 0 },
            { field: 'role', headerName: 'Role', rowGroup: true, rowGroupIndex: 1 },
            { field: 'years', headerName: 'Years' },
          ]
        : section === 0
          ? [
              { field: 'name', headerName: 'Name' },
              { field: 'department', headerName: 'Department', rowGroup: true },
              { field: 'role', headerName: 'Role' },
              { field: 'years', headerName: 'Years' },
            ]
          : [
              { field: 'name', headerName: 'Name', aggFunc: 'count' },
              { field: 'department', headerName: 'Department', rowGroup: true },
              { field: 'role', headerName: 'Role' },
              { field: 'years', headerName: 'Years', aggFunc: 'sum' },
            ]
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people} theme={grid}
        columnDefs={columnDefs}
        aggFuncs={section === 3 ? { spread } : undefined}
        defaultColDef={{ filter: false, resizable: false, flex: 1 }}
      />
    )
  }

  return (
    <ShunyaDataGrid key={id} rowData={people} theme={grid} columnDefs={columns} defaultColDef={quiet} />
  )
}

function EditingDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [rows, setRows] = useState(() => people.map((row) => ({ ...row })))
  const [note, setNote] = useState('Nothing edited')
  const custom = section === 2
  const columnDefs: ColDef<(typeof people)[number]>[] = [
    { field: 'name', headerName: 'Name' },
    custom
      ? {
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
        }
      : { field: 'department', headerName: 'Department' },
    { field: 'role', headerName: 'Role', editable: !custom },
    { field: 'years', headerName: 'Years' },
  ]
  return (
    <>
      <p className="status">{note}</p>
      <ShunyaDataGrid
        rowData={rows}
        theme={grid}
        columnDefs={columnDefs}
        defaultColDef={quiet}
        singleClickEdit={section === 1}
        onCellValueChanged={({ data, field, newValue }) => {
          if (!data || !field) return
          setRows((current) => current.map((row) => (row.id === data.id ? { ...row, [field]: newValue } : row)))
          setNote(`${data.name}: ${field} is ${String(newValue)}`)
        }}
      />
    </>
  )
}

function MenuDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [note, setNote] = useState('')
  const custom = section === 1

  return (
    <>
      {custom ? <p className="status">{note || 'Right-click a cell'}</p> : null}
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
        contextMenuItems={
          custom
            ? [
                'copyCell',
                'copyCellWithHeaders',
                'copyRow',
                'copyRowWithHeaders',
                { name: 'Show name', action: ({ data }) => setNote(data?.name ?? '') },
              ]
            : undefined
        }
      />
    </>
  )
}

function ThemesDemo() {
  return (
    <>
      <div className="theme-bar">
        <a href="#/docs/builder">Build your own theme</a>
      </div>
      <ShunyaDataGrid
        rowData={people}
        columnDefs={columns}
        theme={themeJamuni}
        defaultColDef={{ flex: 1 }}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
      />
    </>
  )
}

function SelectionDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [names, setNames] = useState('No rows selected')
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const fromCode = section === 5
  const tick: ColDef<Person> = {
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
        aria-label={data ? `Select ${data.name}` : 'Select row'}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onChange={() => node.setSelected(!node.isSelected())}
      />
    ),
  }
  const rowSelection =
    section === 2
      ? { mode: 'singleRow' as const, enableClickSelection: true }
      : section === 3
        ? {
            mode: 'multiRow' as const,
            enableClickSelection: true,
            isRowSelectable: ({ data }: { data: Person | undefined }) => data?.department === 'Engineering',
          }
        : section === 4
          ? { mode: 'multiRow' as const, enableSelectionWithoutKeys: true }
          : { mode: 'multiRow' as const, enableClickSelection: true }

  return (
    <>
      <p className="status">{names}</p>
      {fromCode ? (
        <div className="status actions">
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.selectAll('currentPage')}>
            This page
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.selectAll('filtered')}>
            Filtered rows
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.selectAll('all')}>
            Every row
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.deselectAll()}>
            Clear
          </button>
        </div>
      ) : null}
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={section === 1 ? [tick, ...columns] : columns}
        defaultColDef={fromCode ? { flex: 1, resizable: false, suppressHeaderMenuButton: true } : quiet}
        pagination={fromCode}
        paginationPageSize={fromCode ? 2 : undefined}
        rowSelection={rowSelection}
        onGridReady={fromCode ? ({ api }) => { apiRef.current = api } : undefined}
        onSelectionChanged={({ api }) => {
          const selected = api.getSelectedRows().map((row) => row.name)
          setNames(selected.length ? selected.join(', ') : 'No rows selected')
        }}
      />
    </>
  )
}

function RowEventsDemo({ ids }: { ids: boolean }) {
  const { grid } = useSiteTheme()
  const [note, setNote] = useState('Click a row')

  return (
    <>
      {ids ? null : <p className="status">{note}</p>}
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        getRowId={ids ? ({ data }) => data.name : undefined}
        rowSelection={ids ? { mode: 'multiRow', enableClickSelection: true } : undefined}
        onRowClicked={ids ? undefined : ({ data }) => setNote(`Clicked ${data?.name ?? ''}`)}
        onRowDoubleClicked={ids ? undefined : ({ data }) => setNote(`Double-clicked ${data?.name ?? ''}`)}
      />
    </>
  )
}
