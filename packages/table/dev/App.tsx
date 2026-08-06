import { BasicTable } from '../src/components/BasicTable'
import { columns, people } from './columns'

export function App() {
  return (
    <div style={{ padding: '24px', maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'system-ui, sans-serif', fontSize: '20px' }}>
        Shunya Table — Step 4
      </h1>
      <p style={{ fontFamily: 'system-ui, sans-serif', color: '#555' }}>
        Type in a column filter or click a header to sort. Console shows{' '}
        <code>columnFilters</code> and how many rows survive filtering.
      </p>
      <BasicTable data={people} columns={columns} />
    </div>
  )
}
