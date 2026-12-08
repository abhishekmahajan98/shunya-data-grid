import type { ReactTable, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../core/features'

/** One query applied across filterable columns by the filtered row model. */
export function GlobalFilter<TData extends RowData>({
  dataGrid,
}: {
  dataGrid: ReactTable<ShunyaFeatures, TData>
}) {
  const value = dataGrid.state.globalFilter ?? ''

  return (
    <input
      type="search"
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => dataGrid.setGlobalFilter(event.target.value)}
      placeholder="Search all columns"
      aria-label="Search all columns"
      className="st-search"
    />
  )
}
