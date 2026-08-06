import { BasicTable } from '../src/components/BasicTable'
import { columns, people } from './columns'

export function App() {
  return (
    <div style={{ padding: '24px', maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'system-ui, sans-serif', fontSize: '20px' }}>
        Shunya Table — Step 3
      </h1>
      <p style={{ fontFamily: 'system-ui, sans-serif', color: '#555' }}>
        Click a column header to sort. Open the console to compare{' '}
        <code>raw data order</code> vs <code>getRowModel()</code> after sorting.
      </p>
      <BasicTable data={people} columns={columns} />
    </div>
  )
}
