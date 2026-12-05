import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import type { ColumnDef, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from './features'
import type { RowNode } from './rowSelection'

/**
 * Column definition.
 * Shunya turns sorting, filtering, and resizing on unless a def says otherwise.
 */
export type ColDef<TData> = {
  field?: keyof TData & string
  colId?: string
  headerName?: string
  width?: number
  minWidth?: number
  maxWidth?: number
  sortable?: boolean
  filter?: boolean
  resizable?: boolean
  hide?: boolean
  pinned?: 'left' | 'right' | null
  rowGroup?: boolean
  aggFunc?: 'sum' | 'count'
  valueGetter?: (params: { data: TData | undefined }) => unknown
  valueFormatter?: (params: { value: unknown; data: TData | undefined }) => string
  /** Hides the pin / group / hide menu. */
  suppressHeaderMenuButton?: boolean
  cellRenderer?: (params: {
    value: unknown
    data: TData | undefined
    node: RowNode<TData>
  }) => ReactNode
}

export type RowClickedEvent<TData> = {
  type: 'rowClicked' | 'rowDoubleClicked'
  data: TData | undefined
  rowIndex: number
  event: ReactMouseEvent<HTMLTableRowElement>
}

const builtinDefault = {
  sortable: true,
  filter: true,
  resizable: true,
} satisfies Partial<ColDef<unknown>>

export function createColumns<TData extends RowData>(
  columnDefs: ColDef<TData>[],
  defaultColDef?: Partial<ColDef<TData>>,
) {
  const columnVisibility: Record<string, boolean> = {}
  const start: string[] = []
  const end: string[] = []
  const grouping: string[] = []

  const columns = columnDefs.map((raw, index) => {
    const def = { ...builtinDefault, ...defaultColDef, ...raw }
    const id = def.colId ?? (def.field == null ? `col_${index}` : String(def.field))
    if (def.hide) columnVisibility[id] = false
    if (def.pinned === 'left') start.push(id)
    if (def.pinned === 'right') end.push(id)
    if (def.rowGroup) grouping.push(id)
    return toColumn(def, id)
  })

  return {
    columns,
    columnVisibility,
    columnPinning: { start, end },
    grouping,
  }
}

function toColumn<TData extends RowData>(
  def: ColDef<TData>,
  id: string,
): ColumnDef<ShunyaFeatures, TData> {
  const column = {
    id,
    header: def.headerName ?? (def.field == null ? id : String(def.field)),
    enableSorting: def.sortable !== false,
    enableColumnFilter: def.filter !== false,
    enableGlobalFilter: def.filter !== false,
    enableResizing: def.resizable !== false,
    ...(def.suppressHeaderMenuButton
      ? { enablePinning: false, enableGrouping: false, enableHiding: false }
      : {}),
    ...(def.width == null ? {} : { size: def.width }),
    ...(def.minWidth == null ? {} : { minSize: def.minWidth }),
    ...(def.maxWidth == null ? {} : { maxSize: def.maxWidth }),
    ...(def.aggFunc
      ? {
          aggregationFn: def.aggFunc,
          footer: ({ column }: { column: { getAggregationValue: () => unknown } }) => {
            const value = column.getAggregationValue()
            return value == null ? '' : String(value)
          },
        }
      : {}),
    ...(def.valueGetter
      ? { accessorFn: (row: TData) => def.valueGetter!({ data: row }) }
      : def.field
        ? { accessorKey: def.field }
        : {}),
    ...(def.cellRenderer || def.valueFormatter
      ? {
          cell: ({
            row,
            getValue,
          }: {
            row: {
              id: string
              index: number
              getIsGrouped: () => boolean
              getIsSelected: () => boolean
              getDisplayIndex: () => number
              toggleSelected: (value?: boolean) => void
              original: TData
            }
            getValue: () => unknown
          }) => {
            const data = row.getIsGrouped() ? undefined : row.original
            const value = getValue()
            if (def.cellRenderer) {
              const rowIndex = row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index
              return def.cellRenderer({
                value,
                data,
                node: {
                  id: row.id,
                  data,
                  rowIndex,
                  isSelected: () => row.getIsSelected(),
                  setSelected: (selected) => row.toggleSelected(selected),
                },
              })
            }
            return def.valueFormatter!({ value, data })
          },
        }
      : {}),
  }

  return column as ColumnDef<ShunyaFeatures, TData>
}
