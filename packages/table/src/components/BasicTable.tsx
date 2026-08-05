import { useEffect } from 'react'
import { useTable, type ColumnDef, type RowData } from '@tanstack/react-table'
import { coreFeatures, type CoreFeatures } from '../features'

export type BasicTableProps<TData extends RowData> = {
  data: TData[]
  columns: ColumnDef<CoreFeatures, TData>[]
}

/**
 * Step 2: minimal table — core TanStack features only.
 *
 * TanStack (L1): table instance, getHeaderGroups(), getRowModel(), FlexRender
 * Shunya (L3):    <table> markup we write ourselves
 */
export function BasicTable<TData extends RowData>({
  data,
  columns,
}: BasicTableProps<TData>) {
  const table = useTable(
    {
      features: coreFeatures,
      columns,
      data,
    },
    (state) => state,
  )

  useEffect(() => {
    console.group('[Shunya Table — Step 2]')
    console.log('raw data (what you passed in):', data)
    console.log('table.state (TanStack internal state):', table.state)
    console.log(
      'table.getRowModel().rows (what we render — same as data for now):',
      table.getRowModel().rows,
    )
    console.groupEnd()
  }, [table, data])

  return (
    <table
      style={{
        borderCollapse: 'collapse',
        width: '100%',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
      }}
    >
      <thead>
        {table.getHeaderGroups().map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <th
                key={header.id}
                style={{
                  border: '1px solid #ccc',
                  padding: '8px 12px',
                  textAlign: 'left',
                  background: '#f5f5f5',
                }}
              >
                {header.isPlaceholder ? null : (
                  <table.FlexRender header={header} />
                )}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id}>
            {row.getAllCells().map((cell) => (
              <td
                key={cell.id}
                style={{ border: '1px solid #ccc', padding: '8px 12px' }}
              >
                <table.FlexRender cell={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
