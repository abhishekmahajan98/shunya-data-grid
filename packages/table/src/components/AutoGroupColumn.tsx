import type { ColumnDef, Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../features'

/** Generated group column id. */
export const AUTO_GROUP_COLUMN_ID = 'st-auto-group'

/**
 * One group column for every grouped field, the default
 * `groupDisplayType: 'singleColumn'`. The grouped source columns are hidden.
 */
export function createAutoGroupColumn<TData extends RowData>(): ColumnDef<
  ShunyaFeatures,
  TData
> {
  return {
    id: AUTO_GROUP_COLUMN_ID,
    header: 'Group',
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
  const count = row.getLeafRows().length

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
