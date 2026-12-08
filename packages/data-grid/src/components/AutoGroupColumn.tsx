import type { ReactNode } from 'react'
import type { ColumnDef, Row, RowData, Table } from '@tanstack/react-table'
import { columnMeta, textOf, type ColDef } from '../columnDefs'
import type { ShunyaFeatures } from '../features'

/** Id of the generated group column. With `multipleColumns`, each level's column adds `:<colId>`. */
export const AUTO_GROUP_COLUMN_ID = 'st-auto-group'

export function isAutoGroupColumn(id: string) {
  return id === AUTO_GROUP_COLUMN_ID || id.startsWith(`${AUTO_GROUP_COLUMN_ID}:`)
}

/** The grouped column a `multipleColumns` group column stands for. Undefined for the single column. */
export function autoGroupLevelColumn(id: string) {
  return id.startsWith(`${AUTO_GROUP_COLUMN_ID}:`) ? id.slice(AUTO_GROUP_COLUMN_ID.length + 1) : undefined
}

type GroupDef<TData> = Partial<ColDef<TData>>

function suppressCountOf<TData>(def: GroupDef<TData> | undefined) {
  return (def?.cellRendererParams as { suppressCount?: boolean } | undefined)?.suppressCount === true
}

/**
 * A group column. Without `levelColumnId` it is one column for every grouped field
 * (`singleColumn`). With it, it shows only that field's groups (`multipleColumns`).
 */
export function createAutoGroupColumn<TData extends RowData>(
  def?: GroupDef<TData>,
  levelColumnId?: string,
): ColumnDef<ShunyaFeatures, TData> {
  const id = levelColumnId ? `${AUTO_GROUP_COLUMN_ID}:${levelColumnId}` : AUTO_GROUP_COLUMN_ID
  return {
    id,
    header: ({ table: dataGrid }) => {
      if (def?.headerName) return def.headerName
      const ids = levelColumnId ? [levelColumnId] : dataGrid.store.state.grouping
      const labels = ids.map((columnId) => {
        const name = dataGrid.getColumn(columnId)?.columnDef.header
        return typeof name === 'string' ? name : columnId
      })
      return labels.length ? labels.join(' / ') : 'Group'
    },
    cell: ({ row, table }) => (
      <GroupCell
        row={row}
        dataGrid={table}
        levelColumnId={levelColumnId}
        suppressCount={suppressCountOf(def)}
        leafField={def?.field}
      />
    ),
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableGrouping: false,
    enableHiding: false,
    enablePinning: false,
    enableResizing: def?.resizable !== false,
    size: def?.width ?? 240,
    ...(def?.minWidth == null ? {} : { minSize: def.minWidth }),
    ...(def?.maxWidth == null ? {} : { maxSize: def.maxWidth }),
  }
}

/** The group key as the grouped column shows it. */
export function groupKeyText<TData extends RowData>(row: Row<ShunyaFeatures, TData>, dataGrid: Table<ShunyaFeatures, TData>) {
  const column = row.groupingColumnId ? dataGrid.getColumn(row.groupingColumnId) : undefined
  const meta = column ? columnMeta<TData>(column) : undefined
  return meta ? meta.format(row.groupingValue, undefined) : textOf(row.groupingValue)
}

/**
 * The chevron, key, and count of a group row. `levelColumnId` draws only that field's groups.
 * `leafField` shows that field on data rows. `children` replaces the drawing on data rows.
 */
export function GroupCell<TData extends RowData>({
  row,
  dataGrid,
  levelColumnId,
  suppressCount = false,
  leafField,
  indent = true,
  children,
}: {
  row: Row<ShunyaFeatures, TData>
  dataGrid: Table<ShunyaFeatures, TData>
  levelColumnId?: string
  suppressCount?: boolean
  leafField?: string
  indent?: boolean
  children?: ReactNode
}) {
  const pad = indent && !levelColumnId ? row.depth * 16 : 0
  if (!row.getIsGrouped() || (levelColumnId && row.groupingColumnId !== levelColumnId)) {
    if (row.getIsGrouped()) return null
    if (children !== undefined) return <>{children}</>
    const value = leafField ? (row.original as Record<string, unknown>)[leafField] : undefined
    return <div style={{ paddingLeft: pad }}>{leafField ? textOf(value) : null}</div>
  }

  const open = row.getIsExpanded()
  // getLeafRows also includes the group rows between levels.
  const count = row.getLeafRows().filter((item) => !item.getIsGrouped()).length

  return (
    <div className="st-group" style={{ paddingLeft: pad }}>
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
        {groupKeyText(row, dataGrid)}
        {suppressCount ? null : ` (${count})`}
      </span>
    </div>
  )
}
