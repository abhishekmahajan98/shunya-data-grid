import {
  ShunyaDataGrid,
  themeJamuni,
  themePrakash,
  themeRatri,
  type ColDef,
} from '../../../../packages/data-grid/src/index'
import { people, type Person } from '../docs/data'

// Docs columns are typed from the published package. This page uses the local grid.
const columns: ColDef<Person>[] = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]
const quiet: Partial<ColDef<Person>> = {
  filter: false,
  resizable: false,
  suppressHeaderMenuButton: true,
  flex: 1,
}

const saved = localStorage.getItem('hero-theme')
const theme =
  saved === 'Prakash' ? themePrakash : saved === 'Ratri' ? themeRatri : themeJamuni

/** Dev-only. The docs site keeps using the published package. */
export function Preview() {
  return (
    <main style={{ padding: 24, maxWidth: 960 }}>
      <h1 style={{ margin: '0 0 8px', fontSize: 22 }}>Local grid</h1>
      <p style={{ margin: '0 0 16px' }}>
        This page uses the grid source in this repo. The docs site uses the published package.
      </p>
      <ShunyaDataGrid
        rowData={people}
        columnDefs={columns}
        defaultColDef={quiet}
        theme={theme}
        pagination
        pageSize={2}
        pageSizeOptions={[2, 5]}
      />
    </main>
  )
}
