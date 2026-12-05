import type { ReactTable, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../features'

/** One query applied across filterable columns by the filtered row model. */
export function GlobalFilter<TData extends RowData>({
  table,
}: {
  table: ReactTable<ShunyaFeatures, TData>
}) {
  const value = table.state.globalFilter ?? ''

  return (
    <input
      type="search"
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => table.setGlobalFilter(event.target.value)}
      placeholder="Search all columns"
      aria-label="Search all columns"
      className="st-search"
    />
  )
}
