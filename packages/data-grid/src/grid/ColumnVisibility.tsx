import type { Column, RowData, Table } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../core/features'

export function columnLabel<TData extends RowData>(
  column: Column<ShunyaFeatures, TData>,
) {
  const header = column.columnDef.header
  return typeof header === 'string' ? header : column.id
}

/** Lists data columns the user can show or hide. The select column cannot hide. */
export function ColumnVisibility<TData extends RowData>({
  dataGrid,
}: {
  dataGrid: Table<ShunyaFeatures, TData>
}) {
  const columns = dataGrid
    .getAllLeafColumns()
    .filter((column) => column.getCanHide() && !column.getIsGrouped())

  return (
    <div className="st-toolbar">
      {columns.map((column) => (
        <label key={column.id} className="st-page-size">
          <input
            type="checkbox"
            checked={column.getIsVisible()}
            onChange={column.getToggleVisibilityHandler()}
          />
          {columnLabel(column)}
        </label>
      ))}
    </div>
  )
}
