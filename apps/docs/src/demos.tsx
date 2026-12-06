import { useState } from 'react'
import {
  ShunyaTable,
  themeRatri,
  themePrakash,
  themeBindu,
  type ColDef,
  type DataTypeDefinitions,
} from '@shunya/table'
import { columns, people, products, quiet, type Person, type Product } from './data'
import type { ExampleId } from './examples'
import { ThemeBuilder } from './ThemeBuilder'
import { useSiteTheme } from './themes'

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
    { field: 'name', headerName: 'Name', width: 150 },
    { field: 'price', headerName: 'Price', width: 120 },
    { field: 'inStock', headerName: 'In stock', width: 130 },
    { field: 'launched', headerName: 'Launched', width: 150 },
    { field: 'owner', headerName: 'Owner', valueFormatter: ownerName, width: 130 },
  ],
  'types:1': [
    { field: 'sku', headerName: 'SKU', cellDataType: 'text', width: 100 },
    { field: 'name', headerName: 'Name', cellDataType: 'text', width: 150 },
    { colId: 'value', headerName: 'Stock value', valueGetter: stockValue, cellDataType: 'number', width: 150 },
    { field: 'launched', headerName: 'Launched', cellDataType: 'dateString', width: 140 },
    { field: 'stock', headerName: 'Stock', cellDataType: false, width: 140 },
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

const currencyTypes: DataTypeDefinitions<Product> = {
  currency: {
    baseDataType: 'number',
    valueFormatter: ({ value }) => (typeof value === 'number' ? usd.format(value) : ''),
  },
}

export function Demo({ id, section = 0 }: { id: ExampleId; section?: number }) {
  const { grid } = useSiteTheme()
  if (id === 'themes') return <ThemesDemo key={id} />
  if (id === 'builder') return <ThemeBuilder key={id} />

  const productColumns = productGrids[`${id}:${section}`]
  if (productColumns) {
    return (
      <ShunyaTable
        key={`${id}:${section}`}
        rowData={products}
        theme={grid}
        columnDefs={productColumns}
        dataTypeDefinitions={currencyTypes}
        defaultColDef={{ resizable: false, suppressHeaderMenuButton: true, width: 170 }}
      />
    )
  }

  if (id === 'start') {
    return (
      <ShunyaTable key={id} rowData={people} theme={grid} columnDefs={columns} defaultColDef={{ width: 155 }} />
    )
  }

  if (id === 'sorting') {
    const columnDefs: ColDef<Person>[] = columns.map((column) =>
      column.field === 'role' ? { ...column, sortable: false } : column,
    )
    return <ShunyaTable key={id} rowData={people} theme={grid} columnDefs={columnDefs} defaultColDef={quiet} />
  }

  if (id === 'pagination') {
    return (
      <ShunyaTable
        key={id}
        rowData={people} theme={grid}
        columnDefs={columns}
        defaultColDef={quiet}
        pagination
        paginationPageSize={2}
      />
    )
  }

  if (id === 'selection') return <SelectionDemo key={id} />

  if (id === 'columns') {
    return (
      <ShunyaTable
        key={id}
        rowData={people} theme={grid}
        columnDefs={columns.map((column) =>
          column.field === 'name' ? { ...column, pinned: 'left' } : column,
        )}
        defaultColDef={{ filter: false, width: 150 }}
        columnPanel
      />
    )
  }

  if (id === 'grouping') {
    const columnDefs: ColDef<Person>[] = [
      { field: 'name', headerName: 'Name', aggFunc: 'count' },
      { field: 'department', headerName: 'Department', rowGroup: true },
      { field: 'role', headerName: 'Role' },
      { field: 'years', headerName: 'Years', aggFunc: 'sum' },
    ]
    return (
      <ShunyaTable
        key={id}
        rowData={people} theme={grid}
        columnDefs={columnDefs}
        defaultColDef={{ filter: false, resizable: false, width: 140 }}
      />
    )
  }

  return (
    <ShunyaTable key={id} rowData={people} theme={grid} columnDefs={columns} defaultColDef={quiet} cellSelection />
  )
}

const builtInThemes = { Prakash: themePrakash, Ratri: themeRatri, Bindu: themeBindu }

function ThemesDemo() {
  const [name, setName] = useState<keyof typeof builtInThemes>('Bindu')

  return (
    <>
      <div className="theme-bar">
        <div className="segmented" role="group" aria-label="Theme">
          {(Object.keys(builtInThemes) as (keyof typeof builtInThemes)[]).map((option) => (
            <button key={option} type="button" aria-pressed={name === option} onClick={() => setName(option)}>
              {option}
            </button>
          ))}
        </div>
        <a href="#/docs/builder">Build your own theme</a>
      </div>
      <ShunyaTable
        rowData={people}
        columnDefs={columns}
        theme={builtInThemes[name]}
        defaultColDef={{ width: 155 }}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
      />
    </>
  )
}

function SelectionDemo() {
  const { grid } = useSiteTheme()
  const [names, setNames] = useState('No rows selected')
  const columnDefs: ColDef<Person>[] = [
    {
      colId: 'tick',
      headerName: '',
      width: 48,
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
    },
    ...columns,
  ]

  return (
    <>
      <p className="status">{names}</p>
      <ShunyaTable
        rowData={people} theme={grid}
        columnDefs={columnDefs}
        defaultColDef={quiet}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
        onSelectionChanged={({ api }) => {
          const selected = api.getSelectedRows().map((row) => row.name)
          setNames(selected.length ? selected.join(', ') : 'No rows selected')
        }}
      />
    </>
  )
}
