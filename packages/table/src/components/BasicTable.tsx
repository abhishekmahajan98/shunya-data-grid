import { useEffect } from 'react'
import { useTable, type ColumnDef, type RowData } from '@tanstack/react-table'
import { shunyaFeatures, type ShunyaFeatures } from '../features'

export type BasicTableProps<TData extends RowData> = {
  data: TData[]
  columns: ColumnDef<ShunyaFeatures, TData>[]
}

function sortIndicator(sorted: false | 'asc' | 'desc') {
  if (sorted === 'asc') return ' ↑'
  if (sorted === 'desc') return ' ↓'
  return ''
}

/**
 * Step 3: sorting — TanStack reorders rows; we add clickable headers.
 */
export function BasicTable<TData extends RowData>({
  data,
  columns,
}: BasicTableProps<TData>) {
  const table = useTable(
    {
      features: shunyaFeatures,
      columns,
      data,
    },
    (state) => state,
  )

  useEffect(() => {
    console.group('[Shunya Table — Step 3: Sorting]')
    console.log('raw data order:', data.map((row) => row))
    console.log('table.state.sorting:', table.state.sorting)
    console.log(
      'getRowModel() order (what we render — can differ after sort):',
      table.getRowModel().rows.map((row) => row.original),
    )
    console.groupEnd()
  }, [table, data, table.state.sorting])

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
            {headerGroup.headers.map((header) => {
              const canSort = header.column.getCanSort()
              const sorted = header.column.getIsSorted()

              return (
                <th
                  key={header.id}
                  onClick={header.column.getToggleSortingHandler()}
                  style={{
                    border: '1px solid #ccc',
                    padding: '8px 12px',
                    textAlign: 'left',
                    background: '#f5f5f5',
                    cursor: canSort ? 'pointer' : 'default',
                    userSelect: 'none',
                  }}
                >
                  {header.isPlaceholder ? null : (
                    <>
                      <table.FlexRender header={header} />
                      {sortIndicator(sorted)}
                    </>
                  )}
                </th>
              )
            })}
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
