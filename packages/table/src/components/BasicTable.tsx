import { useEffect, type CSSProperties } from 'react'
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

const inputStyle: CSSProperties = {
  marginTop: '6px',
  width: '100%',
  boxSizing: 'border-box',
  padding: '4px 6px',
  fontSize: '12px',
  border: '1px solid #ccc',
  borderRadius: '4px',
}

/**
 * Step 4: column filtering — TanStack hides non-matching rows; we add filter inputs.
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
    console.group('[Shunya Table — Step 4: Filtering]')
    console.log('raw data count:', data.length)
    console.log('table.state.columnFilters:', table.state.columnFilters)
    console.log('table.state.sorting:', table.state.sorting)
    console.log(
      'getRowModel() rows (filtered + sorted):',
      table.getRowModel().rows.map((row) => row.original),
    )
    console.groupEnd()
  }, [table, data, table.state.columnFilters, table.state.sorting])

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
              const canFilter = header.column.getCanFilter()
              const sorted = header.column.getIsSorted()

              return (
                <th
                  key={header.id}
                  style={{
                    border: '1px solid #ccc',
                    padding: '8px 12px',
                    textAlign: 'left',
                    background: '#f5f5f5',
                    verticalAlign: 'top',
                  }}
                >
                  {header.isPlaceholder ? null : (
                    <>
                      <div
                        onClick={header.column.getToggleSortingHandler()}
                        style={{
                          cursor: canSort ? 'pointer' : 'default',
                          userSelect: 'none',
                        }}
                      >
                        <table.FlexRender header={header} />
                        {sortIndicator(sorted)}
                      </div>
                      {canFilter ? (
                        <input
                          type="text"
                          value={(header.column.getFilterValue() ?? '') as string}
                          onChange={(e) =>
                            header.column.setFilterValue(e.target.value)
                          }
                          onClick={(e) => e.stopPropagation()}
                          placeholder="Filter…"
                          style={inputStyle}
                          aria-label={`Filter ${header.column.id}`}
                        />
                      ) : null}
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
