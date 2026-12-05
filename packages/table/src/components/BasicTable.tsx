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

const footerStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '12px',
  alignItems: 'center',
  marginTop: '12px',
  fontFamily: 'system-ui, sans-serif',
  fontSize: '14px',
}

const buttonStyle: CSSProperties = {
  padding: '6px 12px',
  fontSize: '14px',
  border: '1px solid #ccc',
  borderRadius: '4px',
  background: '#fff',
  cursor: 'pointer',
}

/**
 * Step 5: pagination — TanStack slices rows per page; we add footer controls.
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
      initialState: {
        pagination: { pageIndex: 0, pageSize: 2 },
      },
    },
    (state) => state,
  )

  const { pageIndex, pageSize } = table.state.pagination

  useEffect(() => {
    console.group('[Shunya Table — Step 5: Pagination]')
    console.log('raw data count:', data.length)
    console.log('table.state.pagination:', table.state.pagination)
    console.log('table.getPageCount():', table.getPageCount())
    console.log(
      'getRowModel() rows on this page (filtered + sorted + paginated):',
      table.getRowModel().rows.map((row) => row.original),
    )
    console.groupEnd()
  }, [table, data, pageIndex, pageSize, table.state.columnFilters, table.state.sorting])

  return (
    <>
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

      <div style={footerStyle}>
        <button
          type="button"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          style={{
            ...buttonStyle,
            opacity: table.getCanPreviousPage() ? 1 : 0.5,
            cursor: table.getCanPreviousPage() ? 'pointer' : 'not-allowed',
          }}
        >
          Prev
        </button>
        <span>
          Page {pageIndex + 1} of {table.getPageCount()}
        </span>
        <button
          type="button"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          style={{
            ...buttonStyle,
            opacity: table.getCanNextPage() ? 1 : 0.5,
            cursor: table.getCanNextPage() ? 'pointer' : 'not-allowed',
          }}
        >
          Next
        </button>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          Rows per page
          <select
            value={pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            style={{ padding: '4px 8px', fontSize: '14px' }}
          >
            {[2, 5, 10].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  )
}
