import type { ColumnDef, Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../features'

/** Id of the generated group column. */
export const AUTO_GROUP_COLUMN_ID = 'st-auto-group'

/**
 * One group column for every grouped field (`groupDisplayType: 'singleColumn'`).
 * The grouped source columns are hidden.
 */
export function createAutoGroupColumn<TData extends RowData>(): ColumnDef<
  ShunyaFeatures,
  TData
> {
  return {
    id: AUTO_GROUP_COLUMN_ID,
    header: ({ table: dataGrid }) => {
      const labels = dataGrid.store.state.grouping.map((id) => {
        const name = dataGrid.getColumn(id)?.columnDef.header
        return typeof name === 'string' ? name : id
      })
      return labels.length ? labels.join(' / ') : 'Group'
    },
    cell: ({ row }) => <GroupCell row={row} />,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableGrouping: false,
    enableHiding: false,
    enablePinning: false,
    enableResizing: true,
    size: 240,
  }
}

function GroupCell<TData extends RowData>({ row }: { row: Row<ShunyaFeatures, TData> }) {
  if (!row.getIsGrouped()) {
    return <div style={{ paddingLeft: row.depth * 16 }} />
  }

  const open = row.getIsExpanded()
  const value = row.groupingValue
  // getLeafRows also includes the group rows between levels.
  const count = row.getLeafRows().filter((item) => !item.getIsGrouped()).length

  return (
    <div className="st-group" style={{ paddingLeft: row.depth * 16 }}>
      <button
        type="button"
        className="st-expand"
        aria-expanded={open}
        aria-label={open ? 'Collapse group' : 'Expand group'}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          row.getToggleExpandedHandler()()
        }}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        <span className={open ? 'st-chevron st-chevron-open' : 'st-chevron'} />
      </button>
      <span>
        {value == null ? '' : String(value)} ({count})
      </span>
    </div>
  )
}
