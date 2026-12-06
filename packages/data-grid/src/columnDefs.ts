import { createElement, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import type { ColumnDef, RowData } from '@tanstack/react-table'
import {
  columnBehavior,
  inferDataType,
  toBoolean,
  type BaseCellDataType,
  type DataTypeDefinitions,
  type FilterParams,
  type FilterType,
} from './dataTypes'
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
  /**
   * Share of the free width in the grid. Columns with `flex` divide the space
   * left after the others, in proportion to these numbers, and stay inside
   * `minWidth` and `maxWidth`. `width` is ignored while `flex` is set.
   * Dragging the column edge turns flex off and keeps the dragged width.
   */
  flex?: number
  sortable?: boolean
  /**
   * `true` picks the filter for the column's data type: text, number, date, or boolean.
   * A filter name picks that filter whatever the data type. `false` turns filtering off.
   */
  filter?: boolean | FilterType
  /** Conditions, custom conditions, AND / OR, and placeholder for the text, number, or date filter. */
  filterParams?: FilterParams
  resizable?: boolean
  hide?: boolean
  pinned?: 'left' | 'right' | null
  /** Group by this column. Several columns nest. `rowGroupIndex` sets the order, outer group first. */
  rowGroup?: boolean
  rowGroupIndex?: number
  /**
   * `sum`, `min`, `max`, `count`, `mean`, `median`, `mode`, `first`, `last`, or `none`.
   * `none` leaves the column alone. A number column is otherwise summed while rows are grouped.
   * A function receives `{ values }`: the cells in the group, or each inner group's result when this group contains groups.
   * A string that is not a built-in name looks up `aggFuncs` on the data grid.
   * The header becomes `sum (Years)`. `headerValueGetter` replaces that.
   */
  aggFunc?:
    | 'sum'
    | 'min'
    | 'max'
    | 'count'
    | 'mean'
    | 'median'
    | 'mode'
    | 'first'
    | 'last'
    | 'none'
    | AggFunc
    | (string & {})
  /** Replaces the header `sum (Years)`. */
  headerValueGetter?: (params: { aggFunc: string; headerName: string }) => string
  /**
   * `'text'`, `'number'`, `'boolean'`, `'date'`, `'dateString'`, `'object'`, or a key of
   * `dataTypeDefinitions`. Inferred from the first non-empty value when unset and the
   * column has a `field` and no `valueGetter`. `false` turns it off.
   */
  cellDataType?: BaseCellDataType | (string & {}) | false
  valueGetter?: (params: { data: TData | undefined }) => unknown
  valueFormatter?: (params: { value: unknown; data: TData | undefined }) => string
  /** Hides the pin / group / hide menu. */
  suppressHeaderMenuButton?: boolean
  /** Header text. Left unless set. A number header stays right until this is set. */
  headerAlign?: 'left' | 'center' | 'right'
  /** Cell text. Left unless set. A number stays right until this is set. */
  cellAlign?: 'left' | 'center' | 'right'
  cellRenderer?: (params: {
    value: unknown
    data: TData | undefined
    node: RowNode<TData>
  }) => ReactNode
  /** Double-click opens an editor. `singleClickEdit` opens it on one click. */
  editable?: boolean
  /** This column opens on one click. Overrides the data grid's `singleClickEdit`. */
  singleClickEdit?: boolean
  /**
   * Draws the cell while it is being edited. A text or number input is used when this is omitted.
   * `onValueChange` keeps the draft. `stopEditing` writes it onto the row. `stopEditing(true)` restores the old value.
   */
  cellEditor?: (params: CellEditorParams<TData>) => ReactNode
  /**
   * Stays on screen while its column group is collapsed.
   * The other columns in that group appear when the group opens.
   */
  showOnColumnGroupCollapsed?: boolean
}

/** A header that spans `children`. Mark the columns that stay when the group is collapsed. */
export type ColGroupDef<TData> = {
  headerName?: string
  groupId?: string
  children: ColumnInput<TData>[]
  /** Starts expanded. Shut until set. */
  openByDefault?: boolean
  /** Stays on screen while the parent group is collapsed. */
  showOnColumnGroupCollapsed?: boolean
  /** Group header text. Left unless set. */
  headerAlign?: 'left' | 'center' | 'right'
}

export type ColumnInput<TData> = ColDef<TData> | ColGroupDef<TData>

/** Props for the component shown while a cell is edited. */
export type CellEditorParams<TData> = {
  value: unknown
  data: TData | undefined
  onValueChange: (value: unknown) => void
  /** Writes the draft onto the row. Pass `true` to restore the old value. */
  stopEditing: (cancel?: boolean) => void
}

export function isColumnGroup<TData>(def: ColumnInput<TData>): def is ColGroupDef<TData> {
  return Array.isArray((def as ColGroupDef<TData>).children)
}

/** Arguments for a custom aggregation. */
export type AggFuncParams<TValue = unknown> = {
  values: TValue[]
}

/** Returns the value to show for one group. */
export type AggFunc<TValue = unknown> = (params: AggFuncParams<TValue>) => unknown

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

/** The data type name for each column, keyed by column id. Empty when none applies. */
export function resolveDataTypes<TData extends RowData>(
  columnDefs: ColumnInput<TData>[],
  defaultColDef: Partial<ColDef<TData>> | undefined,
  rowData: TData[],
  definitions: DataTypeDefinitions<TData> | undefined,
) {
  const types: string[] = []
  const walk = (defs: ColumnInput<TData>[]) => {
    for (const raw of defs) {
      if (isColumnGroup(raw)) {
        walk(raw.children)
        continue
      }
      const def = { ...defaultColDef, ...raw }
      if (def.cellDataType === false) types.push('')
      else if (def.cellDataType) types.push(def.cellDataType)
      else if (!def.field || def.valueGetter) types.push('')
      else {
        const field = def.field
        const sample = rowData.find((row) => row[field] != null)
        types.push(sample ? inferDataType(sample[field], definitions) : '')
      }
    }
  }
  walk(columnDefs)
  return types
}

/** Leaf columns hidden until each listed group is open. */
export type ColumnGroupRule = { id: string; gates: string[] }

export function createColumns<TData extends RowData>(
  columnDefs: ColumnInput<TData>[],
  defaultColDef?: Partial<ColDef<TData>>,
  dataTypes: string[] = [],
  definitions?: DataTypeDefinitions<TData>,
  aggFuncs?: Record<string, AggFunc>,
) {
  const hiddenByDef: Record<string, boolean> = {}
  const columnVisibility: Record<string, boolean> = {}
  const start: string[] = []
  const end: string[] = []
  const grouping: { id: string; order: number }[] = []
  const flex: Record<string, number> = {}
  const groupOpen: Record<string, boolean> = {}
  const expandableGroups: string[] = []
  const groupRules: ColumnGroupRule[] = []
  let leafIndex = 0
  let leafOrder = 0

  const passes = (gates: string[]) => gates.every((groupId) => groupOpen[groupId])
  const collapses = (children: ColumnInput<TData>[]) =>
    children.some((child) => child.showOnColumnGroupCollapsed === true) &&
    children.some((child) => child.showOnColumnGroupCollapsed !== true)

  const walk = (
    defs: ColumnInput<TData>[],
    parentId: string | null,
    gates: string[],
    path: string,
    hideUntilOpen: boolean,
  ): ColumnDef<ShunyaFeatures, TData>[] =>
    defs.map((raw, index) => {
      const gatesHere =
        hideUntilOpen && parentId && raw.showOnColumnGroupCollapsed !== true ? [...gates, parentId] : gates
      if (isColumnGroup(raw)) {
        const id = raw.groupId ?? `${path}g${index}`
        groupOpen[id] = raw.openByDefault === true
        if (collapses(raw.children)) expandableGroups.push(id)
        const headerAlign = raw.headerAlign ?? defaultColDef?.headerAlign
        return {
          id,
          header: raw.headerName ?? '',
          columns: walk(raw.children, id, gatesHere, `${path}${index}.`, collapses(raw.children)),
          ...(headerAlign ? { meta: { headerAlign } } : {}),
          enableSorting: false,
          enableColumnFilter: false,
          enableResizing: false,
          enableHiding: false,
          enablePinning: false,
          enableGrouping: false,
        } as ColumnDef<ShunyaFeatures, TData>
      }
      const def = { ...builtinDefault, ...defaultColDef, ...raw }
      const id = def.colId ?? (def.field == null ? `col_${path}${index}` : String(def.field))
      const order = leafOrder++
      if (def.hide) hiddenByDef[id] = false
      if (def.pinned === 'left') start.push(id)
      if (def.pinned === 'right') end.push(id)
      if (def.rowGroup) grouping.push({ id, order: def.rowGroupIndex ?? order })
      if (typeof def.flex === 'number' && def.flex > 0) flex[id] = def.flex
      if (gatesHere.length > 0) groupRules.push({ id, gates: gatesHere })
      if (def.hide || !passes(gatesHere)) columnVisibility[id] = false
      return toColumn(def, id, dataTypes[leafIndex++] ?? '', definitions, aggFuncs)
    })

  return {
    columns: walk(columnDefs, null, [], '', false),
    columnVisibility,
    hiddenByDef,
    columnPinning: { start, end },
    grouping: grouping.sort((a, b) => a.order - b.order).map((item) => item.id),
    flex,
    groupOpen,
    expandableGroups,
    groupRules,
  }
}

function columnHeader<TData>(def: ColDef<TData>, id: string) {
  const headerName = def.headerName ?? (def.field == null ? id : String(def.field))
  if (def.aggFunc == null || def.aggFunc === 'none') return headerName
  const aggFunc = typeof def.aggFunc === 'string' ? def.aggFunc : def.aggFunc.name || 'agg'
  if (def.headerValueGetter) return def.headerValueGetter({ aggFunc, headerName })
  return `${aggFunc} (${headerName})`
}

function aggregationOf(aggFunc: NonNullable<ColDef<unknown>['aggFunc']>, aggFuncs?: Record<string, AggFunc>) {
  const fn = typeof aggFunc === 'function' ? aggFunc : aggFuncs?.[aggFunc]
  if (!fn) return aggFunc
  // Inner groups pass their own results, so a sum of groups stays a sum.
  return {
    aggregate: ({
      rows,
      subRows,
      getValue,
    }: {
      rows: readonly unknown[]
      subRows?: readonly unknown[]
      getValue: (row: unknown) => unknown
    }) => fn({ values: (subRows?.length ? subRows : rows).map((row) => getValue(row)) }),
  }
}

function toColumn<TData extends RowData>(
  def: ColDef<TData>,
  id: string,
  dataType: string,
  definitions: DataTypeDefinitions<TData> | undefined,
  aggFuncs: Record<string, AggFunc> | undefined,
): ColumnDef<ShunyaFeatures, TData> {
  const behavior = columnBehavior(dataType, definitions, def.valueFormatter, def.filter, def.filterParams)
  const typed = behavior.base ? behavior : undefined
  const formatter = behavior.formatter
  const column = {
    id,
    ...(behavior.base ? { cellDataType: behavior.base } : {}),
    ...(behavior.sortFn ? { sortFn: behavior.sortFn } : {}),
    ...(behavior.filterFn
      ? { filterFn: behavior.filterFn, filterType: behavior.filterType, filterParams: def.filterParams }
      : {}),
    header: columnHeader(def, id),
    meta: {
      ...(def.headerAlign || def.cellAlign
        ? { headerAlign: def.headerAlign, cellAlign: def.cellAlign }
        : {}),
      ...(def.editable
        ? {
            editable: true,
            field: def.field,
            number: typed?.base === 'number',
            singleClickEdit: def.singleClickEdit,
            cellEditor: def.cellEditor,
          }
        : {}),
    },
    enableSorting: def.sortable !== false,
    enableColumnFilter: def.filter !== false,
    enableGlobalFilter: def.filter !== false,
    enableResizing: def.resizable !== false,
    ...(def.suppressHeaderMenuButton
      ? { enablePinning: false, enableGrouping: false, enableHiding: false }
      : {}),
    ...(def.flex != null && def.flex > 0 ? {} : def.width == null ? {} : { size: def.width }),
    ...(def.minWidth == null ? {} : { minSize: def.minWidth }),
    ...(def.maxWidth == null ? {} : { maxSize: def.maxWidth }),
    ...(def.aggFunc === 'none'
      ? { aggregationFn: undefined }
      : def.aggFunc
        ? { aggregationFn: aggregationOf(def.aggFunc, aggFuncs) }
        : {}),
    ...(def.valueGetter
      ? { accessorFn: (row: TData) => def.valueGetter!({ data: row }) }
      : def.field
        ? { accessorKey: def.field }
        : {}),
    ...(def.cellRenderer || formatter || typed?.base === 'boolean'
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
            if (typed?.base === 'boolean' && !formatter) {
              const checked = toBoolean(value)
              return checked === null
                ? null
                : createElement('input', {
                    type: 'checkbox',
                    checked,
                    readOnly: true,
                    tabIndex: -1,
                    className: 'st-bool',
                    'aria-label': checked ? 'Yes' : 'No',
                  })
            }
            return formatter!({ value, data })
          },
        }
      : {}),
  }

  return column as ColumnDef<ShunyaFeatures, TData>
}

export type SizedColumn = {
  id: string
  /** Missing or 0 keeps `size`. */
  flex?: number
  size: number
  min: number
  max: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)))
}

/**
 * Pixel widths that fill `gridWidth`. Fixed columns keep their size.
 * Flex columns share what is left, then any column outside its min or max
 * is fixed there and the rest is shared again. Returns null when nothing flexes.
 */
export function shareColumnWidths(columns: SizedColumn[], gridWidth: number) {
  const flexible = columns.filter((column) => (column.flex ?? 0) > 0)
  if (gridWidth <= 0 || flexible.length === 0) return null

  const widths: Record<string, number> = {}
  let space = gridWidth
  for (const column of columns) {
    if ((column.flex ?? 0) > 0) continue
    const size = clamp(column.size, column.min, column.max)
    widths[column.id] = size
    space -= size
  }

  let open = flexible
  for (let pass = 0; pass <= flexible.length && open.length > 0; pass++) {
    if (space <= 0) {
      for (const column of open) widths[column.id] = column.min
      break
    }
    const flexSum = open.reduce((sum, column) => sum + (column.flex ?? 0), 0)
    const stay: SizedColumn[] = []
    let taken = 0
    for (const column of open) {
      const raw = (space * (column.flex ?? 0)) / flexSum
      if (raw < column.min) {
        widths[column.id] = column.min
        taken += column.min
      } else if (raw > column.max) {
        widths[column.id] = column.max
        taken += column.max
      } else stay.push(column)
    }
    if (stay.length === open.length) {
      let left = space
      stay.forEach((column, index) => {
        const width = index === stay.length - 1 ? left : (space * (column.flex ?? 0)) / flexSum
        const size = clamp(width, column.min, column.max)
        widths[column.id] = size
        left -= size
      })
      break
    }
    space -= taken
    open = stay
  }

  return widths
}
