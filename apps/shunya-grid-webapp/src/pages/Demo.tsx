import { useState } from 'react'
import { ShunyaDataGrid, type ColDef } from '../../../../packages/data-grid/src'
import { useSiteTheme } from '../theme/themes'

type Person = {
  id: string
  name: string
  team: string
  role: string
  age: number
  joined: string
  active: boolean
}

const staff = (): Person[] => [
  { id: '1', name: 'Grace', team: 'Eng', role: 'Compiler', age: 85, joined: '1952-06-01', active: true },
  { id: '2', name: 'Ada', team: 'Eng', role: 'Engine', age: 36, joined: '1843-01-01', active: true },
  { id: '3', name: 'Katherine', team: 'Research', role: 'Orbit', age: 101, joined: '1962-02-20', active: false },
  { id: '4', name: 'Margaret', team: 'Research', role: 'Compiler', age: 84, joined: '1952-03-01', active: true },
  { id: '5', name: 'Dorothy', team: 'Eng', role: 'Navy', age: 76, joined: '1944-01-01', active: false },
  { id: '6', name: 'Annie', team: 'Research', role: 'Star', age: 88, joined: '1896-01-01', active: true },
  { id: '7', name: 'Mary', team: 'Eng', role: 'COBOL', age: 79, joined: '1959-01-01', active: true },
  { id: '8', name: 'Barbara', team: 'Research', role: 'Search', age: 92, joined: '1957-01-01', active: true },
]

const columns: ColDef<Person>[] = [
  { field: 'name', editable: true, flex: 1.2, minWidth: 140 },
  {
    field: 'team',
    editable: true,
    cellEditor: 'select',
    cellEditorParams: { values: ['Eng', 'Research'] },
    filter: 'set',
    flex: 1,
    minWidth: 120,
  },
  { field: 'role', flex: 1, minWidth: 120 },
  {
    field: 'age',
    editable: true,
    cellDataType: 'number',
    cellStyle: ({ value }) => (Number(value) < 40 ? { color: '#b42318' } : undefined),
    width: 90,
  },
  { field: 'joined', cellDataType: 'date', editable: true, flex: 1, minWidth: 140 },
  { field: 'active', editable: true, width: 100 },
]

const grouped: ColDef<Person>[] = [
  { field: 'name', flex: 1 },
  { field: 'team', rowGroup: true },
  { field: 'age', aggFunc: 'sum', width: 120 },
]

/** A live grid on the current source, for checking the features that stayed. */
export function Demo() {
  const [rows, setRows] = useState(staff)
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [note, setNote] = useState('Edit a cell, then turn the page.')
  const { grid } = useSiteTheme()

  return (
    <main className="demo">
      <h1>Demo</h1>
      <p className="demo-note">{note}</p>
      <p className="demo-actions">
        <button type="button" onClick={() => setLoading((on) => !on)}>
          {loading ? 'Hide loading' : 'Show loading'}
        </button>
        <span>{selected.length} selected</span>
      </p>
      <div className="demo-card">
        <ShunyaDataGrid
          rowData={rows}
          columnDefs={columns}
          getRowId={({ data }) => data.id}
          theme={grid}
          pagination
          pageSize={5}
          loading={loading}
          rowSelection={{ mode: 'multi', checkboxes: true }}
          selectedRowIds={selected}
          onSelectionChanged={({ api }) => setSelected(api.getSelectedNodes().map((node) => node.id))}
          cellSelection
          rowStyle={({ data }) => (data?.team === 'Research' ? { background: '#f3e8ff' } : undefined)}
          onCellValueChanged={({ data, colId, newValue }) => {
            if (!data) return
            setRows((current) => current.map((row) => (row.id === data.id ? data : row)))
            setNote(`${colId} is now ${String(newValue)}`)
          }}
        />
      </div>
      <h2>Groups</h2>
      <div className="demo-card demo-groups">
        <ShunyaDataGrid
          rowData={rows}
          columnDefs={grouped}
          getRowId={({ data }) => data.id}
          theme={grid}
          groupDefaultExpanded={1}
        />
      </div>
    </main>
  )
}
