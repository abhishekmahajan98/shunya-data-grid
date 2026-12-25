import { useRef, useState } from 'react'
import {
  ShunyaDataGrid,
  createTheme,
  themeJamuni,
  themePrakash,
  type ColDef,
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
    { field: 'owner', headerName: 'Owner', format: ownerName, filter: false },
  ],
  'types:0': [
    { field: 'name', headerName: 'Name' },
    { field: 'price', headerName: 'Price' },
    { field: 'inStock', headerName: 'In stock' },
    { field: 'launched', headerName: 'Launched' },
    { field: 'owner', headerName: 'Owner', format: ownerName },
  ],
  'types:1': [
    { field: 'sku', headerName: 'SKU', cellDataType: 'text' },
    { field: 'name', headerName: 'Name', cellDataType: 'text' },
    { colId: 'value', headerName: 'Stock value', value: stockValue, cellDataType: 'number' },
    { field: 'launched', headerName: 'Launched', cellDataType: 'date' },
    { field: 'stock', headerName: 'Stock', cellDataType: false },
  ],
  'types:2': [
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
      format: ({ value }) => (typeof value === 'number' ? `${Math.round(value * 100)}%` : ''),
    },
    {
      field: 'launched',
      headerName: 'Launched',
      cellDataType: 'date',
      format: ({ value }) => (value ? day.format(new Date(`${value}T00:00`)) : ''),
    },
  ],
}

const scrollColumns: ColDef<Mathematician>[] = [
  { field: 'name', headerName: 'Name', flex: 1 },
  { field: 'field', headerName: 'Field', flex: 1 },
  { field: 'origin', headerName: 'Origin', flex: 1 },
  { field: 'born', headerName: 'Born', width: 90 },
  { field: 'knownFor', headerName: 'Known for', flex: 2 },
]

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
        defaultColDef={{ resizable: false, suppressHeaderMenuButton: true, flex: 1 }}
      />
    )
  }

  if (id === 'start') {
    return (
      <ShunyaDataGrid key={id} rowData={people} theme={grid} columnDefs={columns} defaultColDef={{ flex: 1 }} />
    )
  }

  if (id === 'keyboard') return <KeyboardDemo />

  if (id === 'sorting') return <SortingDemo section={section} />

  if (id === 'filter' && section >= 2) return <FilterCodeDemo section={section} />

  if (id === 'loading') return <LoadingDemo section={section} />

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
    if (section === 3) {
      return (
        <ShunyaDataGrid
          key="empty"
          rowData={[]}
          theme={grid}
          columnDefs={columns}
          defaultColDef={quiet}
          noRowsMessage="Nobody matches."
        />
      )
    }
    if (section === 4) return <PageDemo />
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people} theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        pagination
        pageSize={2}
        pageSizeOptions={[2, 5]}
      />
    )
  }

  if (id === 'selection') return <SelectionDemo key={`${id}:${section}`} section={section} />

  if (id === 'row-events') return <RowEventsDemo key={`${id}:${section}`} section={section} />

  if (id === 'cells') {
    return (
      <ShunyaDataGrid
        key={id}
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        rowSelection={{ mode: 'multi' }}
        cellSelection={section === 1 ? { range: false } : true}
      />
    )
  }

  if (id === 'editing') return <EditingDemo key={`${id}:${section}`} section={section} />

  if (id === 'copying') return <CopyDemo section={section} />

  if (id === 'column-state') return <ColumnStateDemo section={section} />

  if (id === 'styles') return <StylesDemo section={section} />

  if (id === 'menu') return <MenuDemo key={`${id}:${section}`} section={section} />

  if (id === 'alignment') {
    const columnDefs =
      section === 0
        ? [
            { field: 'name' as const, headerName: 'Name' },
            { field: 'department' as const, headerName: 'Department', align: 'right' as const },
            { field: 'role' as const, headerName: 'Role', align: 'center' as const },
            { field: 'years' as const, headerName: 'Years' },
          ]
        : [
            {
              headerName: 'Person',
              align: 'center' as const,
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
        rowData={people}
        grandTotalRow={section === 2 || section === 4 ? undefined : section === 3 ? 'pinnedTop' : 'pinnedBottom'}
        totalValueGetter={section === 1 ? ({ level }) => (level < 0 ? 'Grand Total' : 'Total') : undefined}
        groupTotalRow={
          section === 2 ? 'bottom' : section === 4 ? ({ key }) => (key === 'Engineering' ? 'bottom' : undefined) : undefined
        }
        defaultColDef={{ filter: false, resizable: false, flex: 1 }}
      />
    )
  }

  if (id === 'grouping') return <GroupingDemo section={section} />

  return (
    <ShunyaDataGrid key={id} rowData={people} theme={grid} columnDefs={columns} defaultColDef={quiet} />
  )
}

function EditingDemo({ section }: { section: number }) {
  if (section >= 3) return <EditorExtras section={section} />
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
        rowSelection={{ mode: 'multi' }}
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
        rowSelection={{ mode: 'multi' }}
      />
    </>
  )
}

function SelectionDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [selected, setSelected] = useState<string[]>(['2'])
  const [names, setNames] = useState('No rows selected')
  if (section === 6) {
    return (
      <>
        <p className="status">{selected.length ? selected.join(', ') : 'None'}</p>
        <ShunyaDataGrid
          rowData={people}
          theme={grid}
          columnDefs={columns}
          defaultColDef={quiet}
          getRowId={({ data }) => data.id}
          rowSelection={{ mode: 'multi', checkboxes: true }}
          selectedRowIds={selected}
          onSelectionChanged={({ api }) => setSelected(api.getSelectedNodes().map((node) => node.id))}
        />
      </>
    )
  }
  if (section === 5) {
    return (
      <>
        <p className="status">{names}</p>
        <ShunyaDataGrid
          rowData={people}
          theme={grid}
          columnDefs={columns}
          defaultColDef={quiet}
          rowSelection={{ mode: 'multi', checkboxes: true }}
          onRowSelected={({ data, source }) => setNames(`${source} ${data?.name ?? ''}`)}
          onSelectionChanged={({ api }) => {
            const picked = api.getSelectedRows().map((row) => row.name)
            if (picked.length === 0) setNames('No rows selected')
          }}
        />
      </>
    )
  }
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const fromCode = section === 4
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
      ? { mode: 'single' as const }
      : section === 3
        ? {
            mode: 'multi' as const,
            isRowSelectable: ({ data }: { data: Person | undefined }) => data?.department === 'Engineering',
          }
        : { mode: 'multi' as const }

  return (
    <>
      <p className="status">{names}</p>
      {fromCode ? (
        <div className="status actions">
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.selectAll()}>
            Every row
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.deselectAll()}>
            Clear
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => apiRef.current?.setNodesSelected({ nodes: [{ id: '1' }], newValue: true })}
          >
            Select Ada
          </button>
        </div>
      ) : null}
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={section === 1 ? [tick, ...columns] : columns}
        defaultColDef={fromCode ? { flex: 1, resizable: false, suppressHeaderMenuButton: true } : quiet}
        pagination={fromCode}
        pageSize={fromCode ? 2 : undefined}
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

function RowEventsDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [note, setNote] = useState('Click a row')
  const ids = section === 2
  const values = section === 1

  return (
    <>
      {ids ? null : <p className="status">{note}</p>}
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={
          values
            ? [
                { field: 'name', headerName: 'Name' },
                { field: 'department', headerName: 'Department' },
                { colId: 'label', headerName: 'Label', value: ({ data }) => (data ? `${data.name}, ${data.role}` : '') },
              ]
            : columns
        }
        defaultColDef={quiet}
        getRowId={ids ? ({ data }) => data.name : undefined}
        rowSelection={ids ? { mode: 'multi' } : undefined}
        onRowClicked={
          ids
            ? undefined
            : ({ node }) =>
                setNote(
                  values
                    ? `${node.getValue('name')} · ${node.getValue('label')}`
                    : `Clicked ${node.id}: ${node.getValue('name')}`,
                )
        }
        onRowDoubleClicked={
          ids || values ? undefined : ({ node }) => setNote(`Double-clicked ${node.id}: ${node.getValue('name')}`)
        }
      />
    </>
  )
}

type Staff = Person & { active: boolean }

function staff(): Staff[] {
  return people.map((row) => ({ ...row, active: row.department === 'Engineering' }))
}

function KeyboardDemo() {
  const { grid } = useSiteTheme()
  const [rows, setRows] = useState(staff)
  return (
    <ShunyaDataGrid
      rowData={rows}
      theme={grid}
      columnDefs={[
        { field: 'name', headerName: 'Name', editable: true },
        { field: 'department', headerName: 'Department' },
        { field: 'role', headerName: 'Role', editable: true },
        { field: 'years', headerName: 'Years', editable: true },
        { field: 'active', headerName: 'Active', editable: true },
      ]}
      defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
      onCellValueChanged={({ data, field, newValue }) => {
        if (!data || !field) return
        setRows((current) => current.map((row) => (row.id === data.id ? { ...row, [field]: newValue } : row)))
      }}
    />
  )
}

function SortingDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const [note, setNote] = useState('No sort')
  const columnDefs: ColDef<Person>[] =
    section === 1
      ? [
          { field: 'name', headerName: 'Name', sort: 'asc', sortIndex: 1 },
          { field: 'department', headerName: 'Department' },
          { field: 'role', headerName: 'Role' },
          { field: 'years', headerName: 'Years', sort: 'desc', sortIndex: 0 },
        ]
      : section === 2
        ? [
            { field: 'name', headerName: 'Name' },
            { field: 'department', headerName: 'Department' },
            { field: 'role', headerName: 'Role', comparator: (a, b) => String(a ?? '').length - String(b ?? '').length },
            { field: 'years', headerName: 'Years' },
          ]
        : columns.map((column) => (column.field === 'role' ? { ...column, sortable: false } : column))
  return (
    <>
      {section === 3 ? (
        <div className="status actions">
          <span>{note}</span>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.setSortModel([{ colId: 'years', sort: 'desc' }])}>
            Years descending
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.setSortModel([])}>
            Clear
          </button>
        </div>
      ) : null}
      <ShunyaDataGrid
        key={section}
        rowData={people}
        theme={grid}
        columnDefs={columnDefs}
        defaultColDef={quiet}
        onGridReady={section === 3 ? ({ api }) => { apiRef.current = api } : undefined}
        onSortChanged={
          section === 3
            ? ({ api }) => {
                const model = api.getSortModel()
                setNote(model.length ? model.map((item) => `${item.colId} ${item.sort}`).join(', ') : 'No sort')
              }
            : undefined
        }
      />
    </>
  )
}

function FilterCodeDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const [note, setNote] = useState('No filter')
  const checklist = section === 2
  return (
    <>
      {checklist ? null : (
        <div className="status actions">
          <span>{note}</span>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => apiRef.current?.setFilterModel({ department: { filterType: 'set', values: ['Research'] } })}
          >
            Research
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.setFilterModel(null)}>
            Clear
          </button>
        </div>
      )}
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={
          checklist
            ? [
                { field: 'name', headerName: 'Name' },
                { field: 'department', headerName: 'Department', filter: 'set' },
                { field: 'role', headerName: 'Role', filter: 'set', filterValues: ['Lead', 'Senior', 'Analyst'] },
                { field: 'years', headerName: 'Years' },
              ]
            : [
                { field: 'name', headerName: 'Name' },
                { field: 'department', headerName: 'Department', filter: 'set' },
                { field: 'role', headerName: 'Role' },
                { field: 'years', headerName: 'Years' },
              ]
        }
        defaultColDef={{ flex: 1, resizable: false, suppressHeaderMenuButton: true }}
        onGridReady={checklist ? undefined : ({ api }) => { apiRef.current = api }}
        onFilterChanged={
          checklist
            ? undefined
            : ({ api }) => {
                const model = api.getFilterModel()
                setNote(Object.keys(model).length ? JSON.stringify(model) : 'No filter')
              }
        }
      />
    </>
  )
}

function PageDemo() {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const [note, setNote] = useState('Page 1 of 3, 2 rows')
  return (
    <>
      <div className="status actions">
        <span>{note}</span>
        <button type="button" className="button button-quiet" onClick={() => apiRef.current?.setPage(1)}>
          Second page
        </button>
      </div>
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        pagination
        pageSize={2}
        pageSizeOptions={[2, 5]}
        onGridReady={({ api }) => { apiRef.current = api }}
        onPageChange={({ page, pageCount, pageSize }) => setNote(`Page ${page + 1} of ${pageCount}, ${pageSize} rows`)}
      />
    </>
  )
}

function LoadingDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [loading, setLoading] = useState(section === 1)
  return (
    <>
      {section === 0 ? (
        <div className="status actions">
          <button type="button" className="button button-quiet" onClick={() => setLoading((on) => !on)}>
            {loading ? 'Hide loading' : 'Show loading'}
          </button>
        </div>
      ) : null}
      <ShunyaDataGrid
        rowData={people}
        columnDefs={columns}
        defaultColDef={quiet}
        loading={loading}
        loadingOverlay={section === 1 ? <span>Fetching</span> : undefined}
        theme={section === 1 ? grid.withParams({ loadingBlur: 4, loadingBackgroundColor: 'transparent' }) : grid}
      />
    </>
  )
}

function CopyDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const [rows, setRows] = useState(() => people.map((row) => ({ ...row })))
  const write = ({ data, field, newValue }: { data: Person | undefined; field: string | undefined; newValue: unknown }) => {
    if (!data || !field) return
    setRows((current) => current.map((row) => (row.id === data.id ? { ...row, [field]: newValue } : row)))
  }
  if (section === 0) {
    return (
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        rowSelection={{ mode: 'multi' }}
        cellSelection
        copyHeadersToClipboard
        clipboard={{ columnSeparator: ',', rowSeparator: ';' }}
      />
    )
  }
  return (
    <ShunyaDataGrid
      key={section}
      rowData={rows}
      theme={grid}
      columnDefs={[
        { field: 'name', headerName: 'Name', editable: true },
        { field: 'department', headerName: 'Department' },
        { field: 'role', headerName: 'Role', editable: section === 1 },
        { field: 'years', headerName: 'Years' },
      ]}
      defaultColDef={quiet}
      cellSelection
      processCellForClipboard={section === 2 ? ({ value }) => String(value ?? '').toUpperCase() : undefined}
      processCellFromClipboard={section === 2 ? ({ value }) => String(value ?? '').trim() : undefined}
      onCellValueChanged={write}
    />
  )
}

function ColumnStateDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const [note, setNote] = useState('')
  return (
    <>
      <div className="status actions">
        <span>{note}</span>
        {section === 0 ? (
          <>
            <button
              type="button"
              className="button button-quiet"
              onClick={() =>
                apiRef.current?.applyColumnState({
                  state: [
                    { colId: 'years', pinned: 'left' },
                    { colId: 'name' },
                    { colId: 'role', hide: true },
                  ],
                  applyOrder: true,
                })
              }
            >
              Apply
            </button>
            <button type="button" className="button button-quiet" onClick={() => apiRef.current?.resetColumnState()}>
              Reset
            </button>
          </>
        ) : (
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.setColumnGroupOpened('work', false)}>
            Shut Work
          </button>
        )}
      </div>
      <ShunyaDataGrid
        key={section}
        rowData={people}
        theme={grid}
        columnDefs={
          section === 0
            ? columns
            : [
                { field: 'name', headerName: 'Name' },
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
              ]
        }
        defaultColDef={{ flex: 1, filter: false, resizable: section === 0 }}
        onGridReady={({ api }) => { apiRef.current = api }}
        onColumnStateChanged={({ source }) => setNote(source)}
      />
    </>
  )
}

function StylesDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const [rows, setRows] = useState(() => people.map((row) => ({ ...row })))
  if (section === 0) {
    return (
      <ShunyaDataGrid
        rowData={people}
        theme={grid}
        columnDefs={[
          { field: 'name', headerName: 'Name' },
          { field: 'department', headerName: 'Department' },
          { field: 'role', headerName: 'Role' },
          {
            field: 'years',
            headerName: 'Years',
            cellStyle: ({ value }) => (Number(value) < 10 ? { color: '#b42318' } : null),
            cellClass: ({ value }) => (Number(value) < 10 ? 'low' : undefined),
          },
        ]}
        defaultColDef={quiet}
        rowStyle={({ data }) => (data?.department === 'Research' ? { background: '#f3e8ff' } : undefined)}
        rowClass={({ data }) => (data?.department === 'Research' ? 'research' : undefined)}
      />
    )
  }
  return (
    <>
      <div className="status actions">
        <button
          type="button"
          className="button button-quiet"
          onClick={() => setRows((current) => current.map((row, index) => (index === 0 ? { ...row, years: row.years + 1 } : row)))}
        >
          Add a year
        </button>
        <button type="button" className="button button-quiet" onClick={() => apiRef.current?.flashCells({ columns: ['name'] })}>
          Flash names
        </button>
        <button type="button" className="button button-quiet" onClick={() => apiRef.current?.refreshCells({ suppressFlash: true })}>
          Refresh
        </button>
      </div>
      <ShunyaDataGrid
        rowData={rows}
        theme={grid}
        getRowId={({ data }) => data.id}
        columnDefs={[
          { field: 'name', headerName: 'Name' },
          { field: 'department', headerName: 'Department' },
          { field: 'role', headerName: 'Role' },
          { field: 'years', headerName: 'Years', editable: true, enableCellChangeFlash: true },
        ]}
        defaultColDef={quiet}
        onGridReady={({ api }) => { apiRef.current = api }}
        onCellValueChanged={({ data, field, newValue }) => {
          if (!data || !field) return
          setRows((current) => current.map((row) => (row.id === data.id ? { ...row, [field]: newValue } : row)))
        }}
      />
    </>
  )
}

function EditorExtras({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Staff> | null>(null)
  const [rows, setRows] = useState(staff)
  const [note, setNote] = useState(section === 5 ? 'Click stays closed. Press Enter on a role.' : '')
  const columnDefs: ColDef<Staff>[] =
    section === 3
      ? [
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
        ]
      : section === 4
        ? [
            { field: 'name', headerName: 'Name' },
            { field: 'department', headerName: 'Department' },
            { field: 'role', headerName: 'Role', editable: ({ data }) => data?.department === 'Engineering' },
            { field: 'years', headerName: 'Years', editable: true, parse: ({ value }) => Number(value) },
          ]
        : [
            { field: 'name', headerName: 'Name' },
            { field: 'department', headerName: 'Department' },
            { field: 'role', headerName: 'Role', editable: true },
            { field: 'years', headerName: 'Years' },
          ]
  return (
    <>
      {section === 6 || section === 5 ? (
        <div className="status actions">
          <span>{note}</span>
          {section === 6 ? (
            <button type="button" className="button button-quiet" onClick={() => apiRef.current?.startEditingCell({ rowIndex: 0, colKey: 'role' })}>
              Edit the first role
            </button>
          ) : null}
        </div>
      ) : null}
      <ShunyaDataGrid
        key={section}
        rowData={rows}
        theme={grid}
        columnDefs={columnDefs}
        defaultColDef={{ flex: 1, filter: false, resizable: false, suppressHeaderMenuButton: true }}
        suppressClickEdit={section === 5}
        onGridReady={section === 6 ? ({ api }) => { apiRef.current = api } : undefined}
        onCellEditingStarted={section === 6 ? () => setNote('Editing') : undefined}
        onCellEditingStopped={section === 6 ? ({ valueChanged }) => setNote(valueChanged ? 'Kept' : 'Cancelled') : undefined}
        onCellValueChanged={({ data, field, newValue }) => {
          if (!data || !field) return
          setRows((current) => current.map((row) => (row.id === data.id ? { ...row, [field]: newValue } : row)))
          if (section !== 6) setNote(`${data.name}: ${field} is ${String(newValue)}`)
        }}
      />
    </>
  )
}

function GroupingDemo({ section }: { section: number }) {
  const { grid } = useSiteTheme()
  const apiRef = useRef<ShunyaGridApi<Person> | null>(null)
  const [note, setNote] = useState('')
  const spread = ({ values }: { values: unknown[] }) => {
    const numbers = values.filter((value): value is number => typeof value === 'number')
    if (numbers.length === 0) return null
    return Math.max(...numbers) - Math.min(...numbers)
  }
  const twoLevels = section === 2 || section === 4 || section === 5
  const columnDefs: ColDef<Person>[] =
    section === 3
      ? [
          { field: 'name', headerName: 'Name' },
          { field: 'department', headerName: 'Department', rowGroup: true },
          { field: 'role', headerName: 'Role' },
          { field: 'years', headerName: 'Years', aggFunc: 'spread', headerValueGetter: () => 'Spread' },
        ]
      : section === 10
        ? [
            { field: 'name', headerName: 'Name' },
            { field: 'department', headerName: 'Department', rowGroup: true },
            { field: 'role', headerName: 'Role' },
            {
              field: 'years',
              headerName: 'Years',
              aggFunc: ({ rowNode }) => {
                const rows = rowNode.allLeafChildren.map((node) => node.data).filter((row): row is Person => row != null)
                if (rows.length === 0) return null
                return Math.round(rows.reduce((sum, row) => sum + row.years, 0) / rows.length)
              },
            },
          ]
        : section === 7
          ? [
              { field: 'name', headerName: 'Name', enableRowGroup: false },
              { field: 'department', headerName: 'Department', rowGroup: true },
              { field: 'role', headerName: 'Role' },
              { field: 'years', headerName: 'Years' },
            ]
          : twoLevels
            ? [
                { field: 'name', headerName: 'Name' },
                { field: 'department', headerName: 'Department', rowGroup: true, rowGroupIndex: 0 },
                { field: 'role', headerName: 'Role', rowGroup: true, rowGroupIndex: 1 },
                { field: 'years', headerName: 'Years' },
              ]
            : section === 0 || section >= 6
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
    <>
      {section === 8 ? (
        <div className="status actions">
          <span>{note}</span>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.expandAll()}>
            Expand
          </button>
          <button type="button" className="button button-quiet" onClick={() => apiRef.current?.collapseAll()}>
            Collapse
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => {
              const node = apiRef.current?.getDisplayedRowAtIndex(0)
              if (node) apiRef.current?.setRowNodeExpanded(node, true)
            }}
          >
            Open the first group
          </button>
        </div>
      ) : null}
      <ShunyaDataGrid
        key={section}
        rowData={people}
        theme={grid}
        columnDefs={columnDefs}
        aggFuncs={section === 3 ? { spread } : undefined}
        defaultColDef={{ filter: false, resizable: false, flex: 1 }}
        groupDisplayType={section === 4 ? 'multipleColumns' : section === 5 ? 'groupRows' : undefined}
        groupRowRendererParams={section === 5 ? { suppressCount: true } : undefined}
        autoGroupColumnDef={section === 6 ? { headerName: 'Team', suppressCount: true } : undefined}
        groupDefaultExpanded={section === 7 ? 0 : section === 10 ? 1 : undefined}
        isGroupOpenByDefault={section === 7 ? ({ key }) => key === 'Engineering' : undefined}
        rowSelection={section === 9 ? { mode: 'multi', checkboxes: true, groupSelects: 'descendants' } : undefined}
        onGridReady={section === 8 ? ({ api }) => { apiRef.current = api } : undefined}
        onRowGroupOpened={
          section === 8
            ? ({ node, expanded }) => setNote(`${String(node.key ?? '')}${expanded ? ' open' : ' shut'}`)
            : undefined
        }
      />
    </>
  )
}
