import {
  createElement,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import type { ColumnDef, Row, RowData } from '@tanstack/react-table'
import {
  columnBehavior,
  inferDataType,
  parseForType,
  toBoolean,
  type BaseCellDataType,
  type FilterType,
} from './dataTypes'
import type { ShunyaFeatures } from './features'
import { rootRowNode, toRowNode } from './rowNode'
import type { CellChangeSource, RowNode, ShunyaGridApi } from './api'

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
  /** Sorted this way when the grid opens. */
  sort?: 'asc' | 'desc' | null
  /** Order among several `sort` columns, first sort first. */
  sortIndex?: number
  /**
   * Orders two values, like `Array.prototype.sort`. Write it for ascending: the grid
   * reverses it for a descending sort.
   */
  comparator?: (valueA: unknown, valueB: unknown) => number
  /**
   * `true` picks the filter for the column's data type: text contains, a number or date range, or yes / no.
   * A filter name picks that filter whatever the data type. `'set'` lists the column's values.
   * `false` turns filtering off.
   */
  filter?: boolean | FilterType
  /** The set filter's checklist. Defaults to the values in the column. */
  filterValues?: unknown[]
  resizable?: boolean
  hide?: boolean
  pinned?: 'left' | 'right' | null
  /** Group by this column. Several columns nest. `rowGroupIndex` sets the order, outer group first. */
  rowGroup?: boolean
  rowGroupIndex?: number
  /** `false` keeps Group off the column menu. */
  enableRowGroup?: boolean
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
   * `'text'`, `'number'`, `'boolean'`, or `'date'`. Inferred from the first non-empty value
   * when unset and the column has a `field` and no `value`. A `YYYY-MM-DD` string is a date.
   * `false` turns inference off.
   */
  cellDataType?: BaseCellDataType | false
  /** The cell value when it is not `row[field]`. */
  value?: (params: { data: TData | undefined }) => unknown
  /** The string on screen. Sorting and filtering still use the stored value. */
  format?: (params: { value: unknown; data: TData | undefined }) => string
  /**
   * The value to store from an edit or a paste. Without it, text is read for the column's data type.
   */
  parse?: (params: { value: unknown; data: TData | undefined; context: unknown }) => unknown
  /** Hides the pin / group / hide menu. */
  suppressHeaderMenuButton?: boolean
  /** Header and cell text. Left unless set. A number stays right until this is set. */
  align?: 'left' | 'center' | 'right'
  /** Flashes a cell when its value changes, from new row data, an edit, or `refreshCells`. */
  enableCellChangeFlash?: boolean
  /** Inline style on each cell. A function decides per cell. */
  cellStyle?: CSSProperties | ((params: CellClassParams<TData>) => CSSProperties | null | undefined)
  /** A class name on each cell. A function decides per cell. */
  cellClass?: string | ((params: CellClassParams<TData>) => string | null | undefined)
  /** Draws the cell. It receives the cell, including `value`, `data`, and `setValue`. */
  cellRenderer?: CellRenderer<TData>
  /**
   * On the group column, hides the child count.
   */
  suppressCount?: boolean
  /**
   * Double-click, Enter, F2, or typing opens an editor. `singleClickEdit` opens it on one click.
   * A function decides for each row.
   */
  editable?: boolean | ((params: CellProbe<TData>) => boolean)
  /** This column opens on one click. Overrides the data grid's `singleClickEdit`. */
  singleClickEdit?: boolean
  /**
   * Draws the cell while it is being edited. A built-in name, or a component.
   * Defaults to the editor for the column's data type: `number`, `date`, `checkbox` for booleans, and `text` for the rest.
   * A component's `onValueChange` keeps the draft. `stopEditing` writes it onto the row. `stopEditing(true)` restores the old value.
   */
  cellEditor?: CellEditorName | CellEditor<TData>
  /**
   * Props for the editor. A function runs when the editor opens.
   * `select` takes `values`. `number` takes `min`, `max`, `precision`, and `step`. `date` takes `min` and `max`.
   */
  cellEditorParams?: object | ((params: CellProbe<TData>) => object)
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
  align?: 'left' | 'center' | 'right'
}

export type ColumnInput<TData> = ColDef<TData> | ColGroupDef<TData>

/** The editors the grid ships. */
export type CellEditorName = 'text' | 'select' | 'number' | 'date' | 'checkbox'

/** Props for the component shown while a cell is edited. Extra keys come from `cellEditorParams`. */
export type CellEditorParams<TData> = CellProbe<TData> & {
  column: { id: string; field?: string }
  /** The key that opened the editor, such as a typed letter. `null` for a click or the api. */
  eventKey: string | null
  onValueChange: (value: unknown) => void
  /** Writes the draft onto the row. Pass `true` to restore the old value. */
  stopEditing: (cancel?: boolean) => void
  /** Text as the column reads it: `parse`, or the data type. */
  parseValue: (text: string) => unknown
  formatValue: (value: unknown) => string
}

export type CellEditor<TData> = (params: CellEditorParams<TData>) => ReactNode

export function isColumnGroup<TData>(def: ColumnInput<TData>): def is ColGroupDef<TData> {
  return Array.isArray((def as ColGroupDef<TData>).children)
}

/**
 * Arguments for a custom aggregation. `rowNode` is the group, with every data row in
 * `rowNode.allLeafChildren`, so a result can use other columns, such as a weighted average.
 * For the grand total `rowNode.level` is -1.
 */
export type AggFuncParams<TValue = unknown, TData = any> = {
  values: TValue[]
  rowNode: RowNode<TData>
  colDef: ColDef<TData>
  column: { id: string; field?: string }
  api: ShunyaGridApi<TData> | undefined
  context: unknown
}

/** Returns the value to show for one group. */
export type AggFunc<TValue = unknown, TData = any> = (params: AggFuncParams<TValue, TData>) => unknown

export type RowClickedEvent<TData> = {
  type: 'rowClicked' | 'rowDoubleClicked'
  data: TData | undefined
  rowIndex: number
  node: RowNode<TData>
  event: ReactMouseEvent<HTMLTableRowElement>
}

/** The row, the cell, and the grid, before a renderer is chosen. */
export type CellProbe<TData> = {
  value: unknown
  data: TData | undefined
  node: RowNode<TData>
  colDef: ColDef<TData>
  api: ShunyaGridApi<TData> | undefined
  context: unknown
}

/** Passed to `cellStyle` and `cellClass`. */
export type CellClassParams<TData> = CellProbe<TData> & {
  column: { id: string; field?: string }
  rowIndex: number | null
}

/** Passed to `rowStyle` and `rowClass`. */
export type RowClassParams<TData> = {
  data: TData | undefined
  node: RowNode<TData>
  rowIndex: number | null
  api: ShunyaGridApi<TData> | undefined
  context: unknown
}

/** A class name, or nothing when the function declines. */
export function classNameOf<TParams>(
  value: string | ((params: TParams) => string | null | undefined) | undefined,
  params: TParams | null,
): string {
  if (typeof value === 'function') return (params && value(params)) || ''
  return value ?? ''
}

/** Props for `cellRenderer`. */
export type CellRendererParams<TData> = CellProbe<TData> & {
  /** Formatter result. Null when the column has no formatter. */
  valueFormatted: string | null
  /** Column id, and `field` when the column has one. */
  column: { id: string; field?: string }
  /** Left or right when the column is pinned. */
  pinned: 'left' | 'right' | null
  getValue: () => unknown
  /** Writes `field` on the grid's copy of the row. Fires `onCellValueChanged`. The same value again does nothing. */
  setValue: (value: unknown) => void
  formatValue: (value: unknown) => string
}

export type CellRenderer<TData> = (params: CellRendererParams<TData>) => ReactNode

/** Values the cell reads when it draws, so a column built earlier still sees the latest grid. */
export type CellRuntime<TData> = {
  api?: ShunyaGridApi<TData>
  context: unknown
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
      else if (!def.field || def.value) types.push('')
      else {
        const field = def.field
        const sample = rowData.find((row) => row[field] != null)
        types.push(sample ? inferDataType(sample[field]) : '')
      }
    }
  }
  walk(columnDefs)
  return types
}

/** Leaf columns hidden until each listed group is open. */
export type ColumnGroupRule = { id: string; gates: string[] }

/** Writes one cell through the grid and fires the events. */
export type CellValueCommit<TData extends RowData> = (input: {
  row: Row<ShunyaFeatures, TData>
  colId: string
  newValue: unknown
  source: CellChangeSource
}) => void

/** The built columns plus the starting state the defs ask for. */
export type PreparedColumns<TData extends RowData> = ReturnType<typeof createColumns<TData>>

export function createColumns<TData extends RowData>(
  columnDefs: ColumnInput<TData>[],
  defaultColDef?: Partial<ColDef<TData>>,
  dataTypes: string[] = [],
  aggFuncs?: Record<string, AggFunc>,
  commit?: { current: CellValueCommit<TData> | undefined },
  runtime?: { current: CellRuntime<TData> },
  /** `aggFunc` by column id, ahead of the defs. `null` turns aggregation off. */
  aggSet?: Record<string, ColDef<TData>['aggFunc'] | null>,
) {
  const hiddenByDef: Record<string, boolean> = {}
  const aggFuncOf: Record<string, ColDef<TData>['aggFunc']> = {}
  const columnVisibility: Record<string, boolean> = {}
  const start: string[] = []
  const end: string[] = []
  const grouping: { id: string; order: number }[] = []
  const flex: Record<string, number> = {}
  const groupOpen: Record<string, boolean> = {}
  const expandableGroups: string[] = []
  const groupRules: ColumnGroupRule[] = []
  const sorting: { id: string; desc: boolean; order: number }[] = []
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
        const align = raw.align ?? defaultColDef?.align
        return {
          id,
          header: raw.headerName ?? '',
          columns: walk(raw.children, id, gatesHere, `${path}${index}.`, collapses(raw.children)),
          ...(align ? { meta: { align } } : {}),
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
      if (aggSet && id in aggSet) def.aggFunc = aggSet[id] ?? 'none'
      aggFuncOf[id] = def.aggFunc
      const order = leafOrder++
      if (def.hide) hiddenByDef[id] = false
      if (def.pinned === 'left') start.push(id)
      if (def.pinned === 'right') end.push(id)
      if (def.rowGroup) grouping.push({ id, order: def.rowGroupIndex ?? order })
      if (def.sort) sorting.push({ id, desc: def.sort === 'desc', order: def.sortIndex ?? order })
      if (typeof def.flex === 'number' && def.flex > 0) flex[id] = def.flex
      if (gatesHere.length > 0) groupRules.push({ id, gates: gatesHere })
      if (def.hide || !passes(gatesHere)) columnVisibility[id] = false
      return toColumn(def, id, dataTypes[leafIndex++] ?? '', aggFuncs, commit, runtime)
    })

  return {
    columns: walk(columnDefs, null, [], '', false),
    columnVisibility,
    hiddenByDef,
    columnPinning: { start, end },
    grouping: grouping.sort((a, b) => a.order - b.order).map((item) => item.id),
    sorting: sorting.sort((a, b) => a.order - b.order).map(({ id, desc }) => ({ id, desc })),
    aggFuncOf,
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

function aggregationOf<TData extends RowData>(
  def: ColDef<TData>,
  id: string,
  aggFuncs: Record<string, AggFunc> | undefined,
  runtime: { current: CellRuntime<TData> } | undefined,
) {
  const aggFunc = def.aggFunc!
  const fn = typeof aggFunc === 'function' ? aggFunc : aggFuncs?.[aggFunc]
  if (!fn) return aggFunc
  // Inner groups pass their own results, so a sum of groups stays a sum.
  return {
    aggregate: ({
      rows,
      subRows,
      groupingRow,
      getValue,
    }: {
      rows: readonly Row<ShunyaFeatures, TData>[]
      subRows?: readonly Row<ShunyaFeatures, TData>[]
      groupingRow?: Row<ShunyaFeatures, TData>
      getValue: (row: Row<ShunyaFeatures, TData>) => unknown
    }) =>
      fn({
        values: (subRows?.length ? subRows : rows).map((row) => getValue(row)),
        rowNode: groupingRow ? toRowNode(groupingRow) : rootRowNode(rows),
        colDef: def,
        column: { id, ...(def.field != null ? { field: def.field } : {}) },
        api: runtime?.current.api,
        context: runtime?.current.context,
      }),
  }
}

export function chooseRenderer<TData>(def: ColDef<TData>): CellRenderer<TData> | undefined {
  return typeof def.cellRenderer === 'function' ? def.cellRenderer : undefined
}

/** What the grid reads from a built column. */
export type ShunyaColumnMeta<TData> = {
  colDef: ColDef<TData>
  base: BaseCellDataType | undefined
  /** The shown text: the formatter, or the value as text. */
  format: (value: unknown, data: TData | undefined) => string
  /** Text read for the data type. */
  parseText: (text: string, data: TData | undefined) => unknown
  align?: 'left' | 'center' | 'right'
}

export function columnMeta<TData>(column: { columnDef: object }): ShunyaColumnMeta<TData> | undefined {
  return (column.columnDef as { meta?: ShunyaColumnMeta<TData> }).meta
}

export function isEditable<TData>(def: ColDef<TData>, probe: CellProbe<TData>) {
  return typeof def.editable === 'function' ? def.editable(probe) === true : def.editable === true
}

export function textOf(value: unknown) {
  if (value == null) return ''
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }
  return String(value)
}

/** A copy of the row with `field` set to the new value. No `field` leaves the row unchanged. */
export function applyCellWrite<TData>(input: {
  data: TData
  field: string | undefined
  oldValue: unknown
  newValue: unknown
}): { changed: false } | { changed: true; data: TData } {
  if (input.field == null) return { changed: false }
  const stored = (input.data as Record<string, unknown>)[input.field]
  if (Object.is(stored, input.newValue)) return { changed: false }
  const data = { ...input.data, [input.field]: input.newValue }
  return { changed: true, data }
}

function moveCellFocus(event: ReactKeyboardEvent<HTMLSpanElement>) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  const target = event.target
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return
  const root = event.currentTarget
  const items = [...root.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')].filter(
    (el) => !el.hasAttribute('disabled'),
  )
  const index = items.indexOf(target as HTMLElement)
  if (index < 0) return
  const next = items[index + (event.key === 'ArrowRight' ? 1 : -1)]
  if (!next) return
  event.preventDefault()
  event.stopPropagation()
  next.focus()
}

export function CustomCell<TData>({ render, params }: { render: CellRenderer<TData>; params: CellRendererParams<TData> }) {
  return createElement('span', { onKeyDown: moveCellFocus }, render(params))
}

function toColumn<TData extends RowData>(
  def: ColDef<TData>,
  id: string,
  dataType: string,
  aggFuncs: Record<string, AggFunc> | undefined,
  commit: { current: CellValueCommit<TData> | undefined } | undefined,
  runtime: { current: CellRuntime<TData> } | undefined,
): ColumnDef<ShunyaFeatures, TData> {
  const behavior = columnBehavior(dataType, def.format, def.filter)
  const typed = behavior.base ? behavior : undefined
  const formatter = behavior.formatter
  const meta: ShunyaColumnMeta<TData> = {
    colDef: def,
    base: behavior.base,
    format: (value, data) => (formatter ? formatter({ value, data }) : textOf(value)),
    parseText: (text, data) => parseForType(behavior.base, text),
    align: def.align,
  }
  const sortFn = def.comparator
    ? (rowA: Row<ShunyaFeatures, TData>, rowB: Row<ShunyaFeatures, TData>, columnId: string) =>
        def.comparator!(rowA.getValue(columnId), rowB.getValue(columnId))
    : behavior.sortFn
  const column = {
    id,
    ...(behavior.base ? { cellDataType: behavior.base } : {}),
    ...(sortFn ? { sortFn } : {}),
    ...(behavior.filterFn
      ? {
          filterFn: behavior.filterFn,
          filterType: behavior.filterType,
          ...(def.filterValues ? { filterValues: def.filterValues } : {}),
          filterLabel: (value: unknown) =>
            formatter ? formatter({ value, data: undefined }) : value == null ? '' : String(value),
        }
      : {}),
    header: columnHeader(def, id),
    meta,
    enableSorting: def.sortable !== false,
    enableColumnFilter: def.filter !== false,
    enableResizing: def.resizable !== false,
    ...(def.suppressHeaderMenuButton
      ? { enablePinning: false, enableGrouping: false, enableHiding: false }
      : def.enableRowGroup === false
        ? { enableGrouping: false }
        : {}),
    ...(def.flex != null && def.flex > 0 ? {} : def.width == null ? {} : { size: def.width }),
    ...(def.minWidth == null ? {} : { minSize: def.minWidth }),
    ...(def.maxWidth == null ? {} : { maxSize: def.maxWidth }),
    ...(def.aggFunc === 'none'
      ? { aggregationFn: undefined }
      : def.aggFunc
        ? { aggregationFn: aggregationOf(def, id, aggFuncs, runtime) }
        : {}),
    ...(def.value
      ? { accessorFn: (row: TData) => def.value!({ data: row }) }
      : def.field
        ? { accessorKey: def.field }
        : {}),
    ...(def.cellRenderer || formatter || typed?.base === 'boolean'
      ? {
          cell: ({
            row,
            column,
            getValue,
          }: {
            row: Row<ShunyaFeatures, TData>
            column: { getIsPinned: () => false | string }
            getValue: () => unknown
          }) => {
            const data = row.getIsGrouped() ? undefined : row.original
            const value = getValue()
            const node = toRowNode(row)
            const pin = column.getIsPinned()
            const live = runtime?.current
            const probe: CellProbe<TData> = {
              value,
              data,
              node,
              colDef: def,
              api: live?.api,
              context: live?.context,
            }
            const chosen = chooseRenderer(def)
            if (chosen) {
              const written = (next: unknown) => commit?.current?.({ row, colId: id, newValue: next, source: 'api' })
              return createElement(CustomCell<TData>, {
                render: chosen,
                params: {
                  ...probe,
                  valueFormatted: formatter ? formatter({ value, data }) : null,
                  column: { id, ...(def.field != null ? { field: def.field } : {}) },
                  pinned: pin === 'left' || pin === 'start' ? 'left' : pin === 'right' || pin === 'end' ? 'right' : null,
                  getValue,
                  setValue: written,
                  formatValue: (next) => (formatter ? formatter({ value: next, data }) : next == null ? '' : String(next)),
                },
              })
            }
            if (typed?.base === 'boolean' && !formatter) {
              const checked = toBoolean(value)
              // An editable boolean toggles on click, without opening an editor.
              const canToggle = data !== undefined && isEditable(def, probe)
              if (checked === null && !canToggle) return null
              return createElement('input', {
                type: 'checkbox',
                checked: checked === true,
                readOnly: !canToggle,
                tabIndex: -1,
                className: canToggle ? 'st-bool st-bool-edit' : 'st-bool',
                'aria-label': checked ? 'Yes' : 'No',
                ...(canToggle
                  ? {
                      onChange: () => commit?.current?.({ row, colId: id, newValue: checked !== true, source: 'edit' }),
                      onDoubleClick: (event: ReactMouseEvent) => event.stopPropagation(),
                    }
                  : {}),
              })
            }
            if (formatter) return formatter({ value, data })
            return value == null ? null : String(value)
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
