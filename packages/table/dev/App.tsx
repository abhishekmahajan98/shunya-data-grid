import { BasicTable } from '../src/components/BasicTable'
import { columns, people } from './columns'

export function App() {
  return (
    <div style={{ padding: '24px', maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'system-ui, sans-serif', fontSize: '20px' }}>
        Shunya Table — Step 5
      </h1>
      <p style={{ fontFamily: 'system-ui, sans-serif', color: '#555' }}>
        Default page size is 2 (5 rows → 3 pages). Filter, sort, then paginate.
        Console shows <code>pagination</code> state and rows on the current page.
      </p>
      <BasicTable data={people} columns={columns} />
    </div>
  )
}
