import { useState } from 'react'
import { ShunyaTable, type ColDef } from '@shunya/table'
import { columns, people, quiet, type Person } from './data'
import type { ExampleId } from './examples'
import { ThemeBuilder } from './ThemeBuilder'
import { siteDark, siteLight } from './themes'

export function Demo({ id }: { id: ExampleId }) {
  if (id === 'themes') return <ThemesDemo key={id} />
  if (id === 'builder') return <ThemeBuilder key={id} />

  if (id === 'start') {
    return (
      <ShunyaTable key={id} rowData={people} theme={siteLight} columnDefs={columns} defaultColDef={{ width: 155 }} />
    )
  }

  if (id === 'sorting') {
    const columnDefs: ColDef<Person>[] = columns.map((column) =>
      column.field === 'role' ? { ...column, sortable: false } : column,
    )
    return <ShunyaTable key={id} rowData={people} theme={siteLight} columnDefs={columnDefs} defaultColDef={quiet} />
  }

  if (id === 'filter') {
    return (
      <ShunyaTable
        key={id}
        rowData={people} theme={siteLight}
        columnDefs={columns}
        defaultColDef={{ resizable: false, suppressHeaderMenuButton: true, width: 150 }}
      />
    )
  }

  if (id === 'pagination') {
    return (
      <ShunyaTable
        key={id}
        rowData={people} theme={siteLight}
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
        rowData={people} theme={siteLight}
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
        rowData={people} theme={siteLight}
        columnDefs={columnDefs}
        defaultColDef={{ filter: false, resizable: false, width: 140 }}
      />
    )
  }

  return (
    <ShunyaTable key={id} rowData={people} theme={siteLight} columnDefs={columns} defaultColDef={quiet} cellSelection />
  )
}

function ThemesDemo() {
  const [dark, setDark] = useState(false)

  return (
    <>
      <div className="theme-bar">
        <div className="segmented" role="group" aria-label="Theme">
          <button type="button" aria-pressed={!dark} onClick={() => setDark(false)}>
            Light
          </button>
          <button type="button" aria-pressed={dark} onClick={() => setDark(true)}>
            Dark
          </button>
        </div>
        <a href="#/docs/builder">Build your own theme</a>
      </div>
      <ShunyaTable
        rowData={people}
        columnDefs={columns}
        theme={dark ? siteDark : siteLight}
        defaultColDef={{ width: 155 }}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
      />
    </>
  )
}

function SelectionDemo() {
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
        rowData={people} theme={siteLight}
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
