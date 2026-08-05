import { BasicTable } from '../src/components/BasicTable'
import { columns, people } from './columns'

export function App() {
  return (
    <div style={{ padding: '24px', maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'system-ui, sans-serif', fontSize: '20px' }}>
        Shunya Table — Step 2
      </h1>
      <p style={{ fontFamily: 'system-ui, sans-serif', color: '#555' }}>
        Core only.         Open the browser console to inspect <code>table.state</code> vs{' '}
        <code>getRowModel().rows</code>.
      </p>
      <BasicTable data={people} columns={columns} />
    </div>
  )
}
