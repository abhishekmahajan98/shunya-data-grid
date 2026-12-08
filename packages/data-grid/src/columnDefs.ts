import {
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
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
  type DataTypeDefinitions,
  type FilterParams,
  type FilterType,
} from './dataTypes'
import type { ShunyaFeatures } from './features'
import { rootRowNode, toRowNode } from './rowNode'
import type { CellChangeSource, RowNode, ShunyaGridApi } from './rowSelection'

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
  /** The order a header click steps through. Overrides the data grid's `sortingOrder`. */
  sortingOrder?: SortDirection[]
  /**
   * Orders two values, like `Array.prototype.sort`. Write it for ascending: the grid
   * reverses it for a descending sort. `isDescending` says which one is showing.
   */
  comparator?: (
    valueA: unknown,
    valueB: unknown,
    nodeA: RowNode<TData>,
    nodeB: RowNode<TData>,
    isDescending: boolean,
  ) => number
  /** The text the quick filter searches in this column. Defaults to the value. */
  getQuickFilterText?: (params: CellProbe<TData> & { column: { id: string; field?: string } }) => string
  /**
   * `true` picks the filter for the column's data type: text, number, date, or boolean.
   * A filter name picks that filter whatever the data type. `'set'` lists the column's values.
   * `false` turns filtering off.
   */
  filter?: boolean | FilterType
  /** Conditions, custom conditions, AND / OR, and placeholder for the text, number, or date filter. `values` for the set filter. */
  filterParams?: FilterParams
  /** An input for this column's filter in a row under the header. */
  floatingFilter?: boolean
  resizable?: boolean
  hide?: boolean
  pinned?: 'left' | 'right' | null
  /** Group by this column. Several columns nest. `rowGroupIndex` sets the order, outer group first. */
  rowGroup?: boolean
  rowGroupIndex?: number
  /** `false` keeps people from grouping by this column from the menu or the group panel. */
  enableRowGroup?: boolean
  /**
   * With `groupDisplayType: 'custom'`, this column draws the group rows: `true` for every level,
   * or a grouped column's id for that level. Data rows draw the cell as usual.
   */
  showRowGroup?: boolean | string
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
  /**
   * Turns an edited or pasted value into the value to store. `newValue` is the editor's value,
   * or the pasted text. Without it, text is read for the column's data type.
   */
  valueParser?: (params: {
    oldValue: unknown
    newValue: unknown
    data: TData | undefined
    node: RowNode<TData>
    colDef: ColDef<TData>
    column: { id: string; field?: string }
    api: ShunyaGridApi<TData> | undefined
    context: unknown
  }) => unknown
  /** Hides the pin / group / hide menu. */
  suppressHeaderMenuButton?: boolean
  /** Header text. Left unless set. A number header stays right until this is set. */
  headerAlign?: 'left' | 'center' | 'right'
  /** Cell text. Left unless set. A number stays right until this is set. */
  cellAlign?: 'left' | 'center' | 'right'
  /** Flashes a cell when its value changes, from new row data, an edit, or `refreshCells`. */
  enableCellChangeFlash?: boolean
  /** Inline style on each cell. A function decides per cell. */
  cellStyle?: CSSProperties | ((params: CellClassParams<TData>) => CSSProperties | null | undefined)
  /** Class names on each cell. A function decides per cell. */
  cellClass?: string | string[] | ((params: CellClassParams<TData>) => string | string[] | null | undefined)
  /** Each class is on the cell while its rule returns true. */
  cellClassRules?: ClassRules<CellClassParams<TData>>
  /** A function, or a name from the data grid's `components`. */
  cellRenderer?: string | CellRenderer<TData>
  /** Merged into the props passed to `cellRenderer`. A function runs on each draw. */
  cellRendererParams?: object | ((params: CellProbe<TData>) => object)
  /**
   * Picks the renderer for this row. `undefined` uses `cellRenderer`.
   * `params` on the result are merged after `cellRendererParams`.
   */
  cellRendererSelector?: (
    params: CellProbe<TData>,
  ) => { component?: string | CellRenderer<TData>; params?: object } | undefined
  /**
   * Writes the new value. Return false to leave the cell unchanged.
   * When this is set, the grid does not also write `field`.
   */
  valueSetter?: (params: {
    data: TData | undefined
    oldValue: unknown
    newValue: unknown
    colDef: ColDef<TData>
  }) => boolean
  /**
   * A press in this cell does not select the row, select cells, or open the editor.
   * The row click still fires, with `isEventHandlingSuppressed`.
   * A function receives the cell and the row, and returns true to do that for that row.
   */
  suppressMouseEventHandling?:
    | boolean
    | ((params: { value: unknown; data: TData | undefined }) => boolean)
  /**
   * Double-click, Enter, F2, or typing opens an editor. `singleClickEdit` opens it on one click.
   * A function decides for each row.
   */
  editable?: boolean | ((params: CellProbe<TData>) => boolean)
  /** This column opens on one click. Overrides the data grid's `singleClickEdit`. */
  singleClickEdit?: boolean
  /**
   * Draws the cell while it is being edited. A built-in editor name, a name from the data grid's
   * `components`, or a function. Defaults to the editor for the column's data type: `number`,
   * `date`, `dateString`, `checkbox` for booleans, and `text` for the rest.
   * A function's `onValueChange` keeps the draft. `stopEditing` writes it onto the row. `stopEditing(true)` restores the old value.
   */
  cellEditor?: CellEditorName | (string & {}) | CellEditor<TData>
  /**
   * Props for the editor. A function runs when the editor opens.
   * `select` takes `values`. `largeText` takes `maxLength`, `rows`, and `cols`.
   * `number` takes `min`, `max`, `precision`, and `step`. `date` and `dateString` take `min` and `max`.
   */
  cellEditorParams?: object | ((params: CellProbe<TData>) => object)
  /** Picks the editor for one row. `undefined` uses `cellEditor`. */
  cellEditorSelector?: (
    params: CellProbe<TData>,
  ) => { component?: CellEditorName | (string & {}) | CellEditor<TData>; params?: object; popup?: boolean } | undefined
  /** Draws the editor in a panel over the cell, so it can be larger than the cell. `largeText` always does. */
  cellEditorPopup?: boolean
  /** `'over'` covers the cell. `'under'` opens below it. Defaults to `'over'`. */
  cellEditorPopupPosition?: 'over' | 'under'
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

export type SortDirection = 'asc' | 'desc' | null

/** The editors the grid ships. */
export type CellEditorName = 'text' | 'largeText' | 'select' | 'number' | 'date' | 'dateString' | 'checkbox'

/** Props for the component shown while a cell is edited. Extra keys come from `cellEditorParams`. */
export type CellEditorParams<TData> = CellProbe<TData> & {
  column: { id: string; field?: string }
  /** The key that opened the editor, such as a typed letter. `null` for a click or the api. */
  eventKey: string | null
  /** True when this cell opened the edit. False for the other cells of a full-row edit. */
  cellStartedEdit: boolean
  onValueChange: (value: unknown) => void
  /** Writes the draft onto the row. Pass `true` to restore the old value. */
  stopEditing: (cancel?: boolean) => void
  /** Text as the column reads it: the `valueParser`, or the data type. */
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
  event: ReactMouseEvent<HTMLTableRowElement>
  /** True when the cell's `suppressMouseEventHandling` skipped selection and editing. */
  isEventHandlingSuppressed: boolean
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

/** Passed to `cellStyle`, `cellClass`, and `cellClassRules`. */
export type CellClassParams<TData> = CellProbe<TData> & {
  column: { id: string; field?: string }
  rowIndex: number | null
}

/** Passed to `getRowStyle`, `getRowClass`, and `rowClassRules`. */
export type RowClassParams<TData> = {
  data: TData | undefined
  node: RowNode<TData>
  rowIndex: number | null
  api: ShunyaGridApi<TData> | undefined
  context: unknown
}

export type ClassRules<TParams> = Record<string, (params: TParams) => boolean>

/** Joins fixed classes, computed classes, and the classes whose rules pass. */
export function classesOf<TParams>(
  fixed: string | string[] | ((params: TParams) => string | string[] | null | undefined) | undefined,
  rules: ClassRules<TParams> | undefined,
  params: TParams,
): string {
  const picked = typeof fixed === 'function' ? fixed(params) : fixed
  const names = picked == null ? [] : Array.isArray(picked) ? [...picked] : [picked]
  for (const [name, rule] of Object.entries(rules ?? {})) if (rule(params)) names.push(name)
  return names.join(' ')
}

/** Props for `cellRenderer`. Extra keys come from `cellRendererParams`. */
export type CellRendererParams<TData> = CellProbe<TData> & {
  /** Formatter result. Null when the column has no formatter. */
  valueFormatted: string | null
  /** Column id, and `field` when the column has one. */
  column: { id: string; field?: string }
  /** Left or right when the column is pinned. */
  pinned: 'left' | 'right' | null
  /** True when this row is one cell across the grid. */
  fullWidth: boolean
  /**
   * The cell element. Null on the first paint, then the `td`.
   * shortcut: the element exists after layout, read it from an effect or a click.
   */
  eGridCell: HTMLElement | null
  getValue: () => unknown
  /** Writes `field`, or calls `valueSetter`. Fires `onCellValueChanged`. The same value again does nothing. */
  setValue: (value: unknown) => void
  formatValue: (value: unknown) => string
  /** Draws this cell again. */
  refreshCell: () => void
  /** Browser tooltip on the cell. An empty string clears it. */
  setTooltip: (value: string) => void
  /**
   * Dragging this element fires `onRowDragEnd` once the pointer has moved.
   * Call once with the handle element.
   */
  registerRowDragger: (element: HTMLElement) => void
}

export type CellRenderer<TData> = (params: CellRendererParams<TData>) => ReactNode

/** Fired after a handle from `registerRowDragger` is dropped on another row. */
export type RowDragEndEvent<TData> = {
  data: TData | undefined
  fromIndex: number
  toIndex: number
  /** `data-row` of the row under the pointer. */
  overId: string
}

/** Values the cell reads when it draws, so a column built earlier still sees the latest grid. */
export type CellRuntime<TData> = {
  api?: ShunyaGridApi<TData>
  context: unknown
  components?: Record<string, CellRenderer<TData>>
  onRowDragEnd?: (event: RowDragEndEvent<TData>) => void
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

/** Writes one cell through the grid, which runs `valueSetter`, `readOnlyEdit`, undo, and the events. */
export type CellValueCommit<TData extends RowData> = (input: {
  row: Row<ShunyaFeatures, TData>
  colId: string
  newValue: unknown
  source: CellChangeSource
}) => void

export function createColumns<TData extends RowData>(
  columnDefs: ColumnInput<TData>[],
  defaultColDef?: Partial<ColDef<TData>>,
  dataTypes: string[] = [],
  definitions?: DataTypeDefinitions<TData>,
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
      return toColumn(def, id, dataTypes[leafIndex++] ?? '', definitions, aggFuncs, commit, runtime)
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

export function chooseRenderer<TData>(
  def: ColDef<TData>,
  probe: CellProbe<TData>,
  components: Record<string, CellRenderer<TData>> | undefined,
): { render: CellRenderer<TData>; extra: object } | undefined {
  const selected = def.cellRendererSelector?.(probe)
  const component = selected?.component ?? def.cellRenderer
  if (component == null) return undefined
  const render = typeof component === 'string' ? components?.[component] : component
  if (!render) return undefined
  const fromColumn = typeof def.cellRendererParams === 'function' ? def.cellRendererParams(probe) : def.cellRendererParams
  return { render, extra: { ...fromColumn, ...selected?.params } }
}

/** What the grid reads from a built column. */
export type ShunyaColumnMeta<TData> = {
  colDef: ColDef<TData>
  base: BaseCellDataType | undefined
  /** The shown text: the formatter, or the value as text. */
  format: (value: unknown, data: TData | undefined) => string
  /** Text read for the data type: the definition's `valueParser`, or the built-in reading. */
  parseText: (text: string, data: TData | undefined) => unknown
  headerAlign?: 'left' | 'center' | 'right'
  cellAlign?: 'left' | 'center' | 'right'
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

/** Writes a cell value. `valueSetter` replaces the `field` write. False from the setter leaves the cell alone. */
export function applyCellWrite<TData>(input: {
  data: TData | undefined
  field: string | undefined
  oldValue: unknown
  newValue: unknown
  colDef: ColDef<TData>
}): { changed: false } | { changed: true; oldValue: unknown } {
  const stored =
    input.data && input.field != null ? (input.data as Record<string, unknown>)[input.field] : input.oldValue
  if (Object.is(stored, input.newValue)) return { changed: false }
  if (input.colDef.valueSetter) {
    if (input.colDef.valueSetter({ data: input.data, oldValue: stored, newValue: input.newValue, colDef: input.colDef }) === false) {
      return { changed: false }
    }
  } else if (input.data && input.field != null) {
    ;(input.data as Record<string, unknown>)[input.field] = input.newValue
  }
  return { changed: true, oldValue: stored }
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

export function CustomCell<TData>({
  render,
  params,
  onDragEnd,
}: {
  render: CellRenderer<TData>
  params: Omit<CellRendererParams<TData>, 'eGridCell' | 'refreshCell' | 'setTooltip' | 'registerRowDragger'>
  onDragEnd?: (event: RowDragEndEvent<TData>) => void
}) {
  const spanRef = useRef<HTMLSpanElement>(null)
  const [cellEl, setCellEl] = useState<HTMLElement | null>(null)
  const [, setTick] = useState(0)
  const dragCleanup = useRef<(() => void) | undefined>(undefined)
  const onDragEndRef = useRef(onDragEnd)
  onDragEndRef.current = onDragEnd
  useLayoutEffect(() => {
    setCellEl(spanRef.current?.parentElement ?? null)
  }, [])
  useEffect(() => () => dragCleanup.current?.(), [])
  function registerRowDragger(element: HTMLElement) {
    if (dragCleanup.current) return
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      const startY = event.clientY
      let moved = false
      const move = (e: PointerEvent) => {
        if (Math.abs(e.clientY - startY) > 4) moved = true
      }
      const up = (e: PointerEvent) => {
        document.removeEventListener('pointermove', move)
        document.removeEventListener('pointerup', up)
        if (!moved) return
        const hit = document.elementFromPoint(e.clientX, e.clientY)
        const tr = hit instanceof Element ? hit.closest('tr[data-row]') : null
        const body = spanRef.current?.closest('tbody')
        const rows = body ? [...body.querySelectorAll('tr[data-row]')] : []
        const toIndex = tr ? rows.indexOf(tr as HTMLTableRowElement) : -1
        const overId = tr?.getAttribute('data-row') ?? ''
        if (toIndex < 0 || !overId) return
        onDragEndRef.current?.({
          data: params.data,
          fromIndex: params.node.rowIndex ?? toIndex,
          toIndex,
          overId,
        })
      }
      document.addEventListener('pointermove', move)
      document.addEventListener('pointerup', up)
    }
    element.addEventListener('pointerdown', down)
    dragCleanup.current = () => element.removeEventListener('pointerdown', down)
  }
  return createElement(
    'span',
    { ref: spanRef, onKeyDown: moveCellFocus },
    render({
      ...params,
      eGridCell: cellEl,
      refreshCell: () => setTick((n) => n + 1),
      setTooltip: (value) => {
        const cell = spanRef.current?.parentElement
        if (cell) cell.title = value
      },
      registerRowDragger,
    }),
  )
}

function toColumn<TData extends RowData>(
  def: ColDef<TData>,
  id: string,
  dataType: string,
  definitions: DataTypeDefinitions<TData> | undefined,
  aggFuncs: Record<string, AggFunc> | undefined,
  commit: { current: CellValueCommit<TData> | undefined } | undefined,
  runtime: { current: CellRuntime<TData> } | undefined,
): ColumnDef<ShunyaFeatures, TData> {
  const behavior = columnBehavior(dataType, definitions, def.valueFormatter, def.filter, def.filterParams)
  const typed = behavior.base ? behavior : undefined
  const formatter = behavior.formatter
  const typeParser = dataType ? definitions?.[dataType]?.valueParser : undefined
  const meta: ShunyaColumnMeta<TData> = {
    colDef: def,
    base: behavior.base,
    format: (value, data) => (formatter ? formatter({ value, data }) : textOf(value)),
    parseText: (text, data) => (typeParser ? typeParser({ value: text, data }) : parseForType(behavior.base, text)),
    headerAlign: def.headerAlign,
    cellAlign: def.cellAlign,
  }
  const sortFn = def.comparator
    ? (rowA: Row<ShunyaFeatures, TData>, rowB: Row<ShunyaFeatures, TData>, columnId: string) =>
        def.comparator!(
          rowA.getValue(columnId),
          rowB.getValue(columnId),
          toRowNode(rowA),
          toRowNode(rowB),
          runtime?.current.api?.getSortModel().some((item) => item.colId === id && item.sort === 'desc') === true,
        )
    : behavior.sortFn
  const column = {
    id,
    ...(behavior.base ? { cellDataType: behavior.base } : {}),
    ...(sortFn ? { sortFn } : {}),
    ...(behavior.filterFn
      ? {
          filterFn: behavior.filterFn,
          filterType: behavior.filterType,
          filterParams: def.filterParams,
          filterLabel: (value: unknown) =>
            formatter ? formatter({ value, data: undefined }) : value == null ? '' : String(value),
          floatingFilter: def.floatingFilter === true,
        }
      : {}),
    header: columnHeader(def, id),
    meta,
    enableSorting: def.sortable !== false,
    enableColumnFilter: def.filter !== false,
    enableGlobalFilter: def.filter !== false,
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
    ...(def.valueGetter
      ? { accessorFn: (row: TData) => def.valueGetter!({ data: row }) }
      : def.field
        ? { accessorKey: def.field }
        : {}),
    ...(def.cellRenderer || def.cellRendererSelector || formatter || typed?.base === 'boolean'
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
            const chosen = chooseRenderer(def, probe, live?.components)
            if (chosen) {
              const written = (next: unknown) => commit?.current?.({ row, colId: id, newValue: next, source: 'api' })
              return createElement(CustomCell<TData>, {
                render: chosen.render,
                onDragEnd: (event) => live?.onRowDragEnd?.(event),
                params: {
                  ...probe,
                  ...chosen.extra,
                  valueFormatted: formatter ? formatter({ value, data }) : null,
                  column: { id, ...(def.field != null ? { field: def.field } : {}) },
                  pinned: pin === 'left' || pin === 'start' ? 'left' : pin === 'right' || pin === 'end' ? 'right' : null,
                  fullWidth: false,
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
