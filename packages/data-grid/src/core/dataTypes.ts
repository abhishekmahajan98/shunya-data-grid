import type { Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from './features'

/** Built-in cell data types. */
export type BaseCellDataType = 'text' | 'number' | 'boolean' | 'date' | 'dateString' | 'object'

export type ValueFormatter<TData> = (params: { value: unknown; data: TData | undefined }) => string

/**
 * A custom data type, such as `currency` or `percentage`, built on a base type.
 * It sorts and filters like its base type and shows values with its formatter.
 */
export type DataTypeDefinition<TData> = {
  baseDataType: BaseCellDataType
  valueFormatter?: ValueFormatter<TData>
  /** Lets inference pick this type. Checked before the built-in types. */
  dataTypeMatcher?: (value: unknown) => boolean
  /** Turns edited or pasted text into this type's value. Used when the column has no `valueParser`. */
  valueParser?: (params: { value: string; data: TData | undefined }) => unknown
}

export type DataTypeDefinitions<TData> = Record<string, DataTypeDefinition<TData>>

type TextOption = 'contains' | 'notContains' | 'equals' | 'notEqual' | 'startsWith' | 'endsWith'
type NumberOption = 'equals' | 'notEqual' | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual' | 'inRange'
type DateOption = 'equals' | 'notEqual' | 'lessThan' | 'greaterThan' | 'inRange'

/**
 * Filter value for a text column. `type` may be a custom option key.
 * A boolean column uses this shape with `type: 'true'` or `'false'`.
 */
export type TextFilterModel = {
  filterType: 'text'
  type: TextOption | (string & {})
  filter?: string | null
  filterTo?: string | null
}

/** Filter value for a number column. `type` may be a custom option key. */
export type NumberFilterModel = {
  filterType: 'number'
  type: NumberOption | (string & {})
  filter?: number | null
  filterTo?: number | null
}

/** Filter value for a date column. Dates are `YYYY-MM-DD hh:mm:ss`. `type` may be a custom option key. */
export type DateFilterModel = {
  filterType: 'date'
  type: DateOption | (string & {})
  dateFrom: string | null
  dateTo: string | null
}

export type JoinOperator = 'AND' | 'OR'

/** Two or more conditions on one column, joined by `operator`. */
export type CombinedFilterModel<TModel extends { filterType: string }> = {
  filterType: TModel['filterType']
  operator: JoinOperator
  conditions: TModel[]
}

/** Filter value for a set filter: the cell values to keep, as text. `null` keeps empty cells. An empty list keeps no rows. */
export type SetFilterModel = { filterType: 'set'; values: (string | null)[] }

/** One column's filter value, as `getFilterModel` returns it. */
export type ColumnFilterModel =
  | TextFilterModel
  | NumberFilterModel
  | DateFilterModel
  | CombinedFilterModel<TextFilterModel>
  | CombinedFilterModel<NumberFilterModel>
  | CombinedFilterModel<DateFilterModel>
  | SetFilterModel

/** A built-in condition key. */
export type FilterOption = TextOption | NumberOption | DateOption

/** A condition of your own, offered next to the built-in ones. */
export type FilterOptionDef = {
  /** Unique key, stored as the condition's `type`. */
  displayKey: string
  displayName: string
  /** Gets the typed values (`Date`s for a date filter) and the raw cell value. */
  predicate: (filterValues: unknown[], cellValue: unknown) => boolean
  /** How many inputs to show. Defaults to 1. With 0 the condition applies as soon as it is picked. */
  numberOfInputs?: 0 | 1 | 2
}

/** Shapes a column's text, number, or date filter. */
export type FilterParams = {
  /** The conditions to offer, in this order. Built-in keys the filter lacks are ignored. */
  filterOptions?: (FilterOption | FilterOptionDef)[]
  /** The condition selected when the filter opens. Defaults to the first option that takes an input. */
  defaultOption?: string
  /** How many conditions can be joined. Defaults to 2. The next one shows when the last is filled. */
  maxNumConditions?: number
  /** Defaults to `'AND'`. */
  defaultJoinOperator?: JoinOperator
  /** Input placeholder. A function gets the condition's key and name and the default text. */
  filterPlaceholder?:
    | string
    | ((params: { filterOptionKey: string; filterOption: string; placeholder: string }) => string)
  /** The set filter's list. Defaults to the values in the column. */
  values?: unknown[]
}

/** How many inputs a condition shows. */
export function optionInputs(type: string, params: FilterParams | undefined): 0 | 1 | 2 {
  const custom = params?.filterOptions?.find(
    (option): option is FilterOptionDef => typeof option === 'object' && option.displayKey === type,
  )
  if (custom) return custom.numberOfInputs ?? 1
  return type === 'inRange' ? 2 : 1
}

/** `true`/`false`, also from the strings `'true'` and `'false'`. Anything else is `null`. */
export function toBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase()
    if (text === 'true') return true
    if (text === 'false') return false
  }
  return null
}

const isoDate = /^\d{4}-\d{2}-\d{2}/

/** The base type for a value, used when a column has no `cellDataType`. */
export function inferDataType<TData>(
  value: unknown,
  definitions: DataTypeDefinitions<TData> | undefined,
): string {
  for (const [name, definition] of Object.entries(definitions ?? {})) {
    if (definition.dataTypeMatcher?.(value)) return name
  }
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return 'number'
  if (value instanceof Date) return 'date'
  if (typeof value === 'string') return isoDate.test(value) ? 'dateString' : 'text'
  return 'object'
}

/** Local midnight for a `Date` or a `YYYY-MM-DD…` string. */
function toDay(value: unknown): number | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  }
  if (typeof value === 'string' && isoDate.test(value)) {
    const [y, m, d] = value.slice(0, 10).split('-').map(Number)
    return new Date(y!, m! - 1, d!).getTime()
  }
  return null
}

function pad(number: number) {
  return String(number).padStart(2, '0')
}

const builtinFormatters: Partial<Record<BaseCellDataType, ValueFormatter<unknown>>> = {
  date: ({ value }) =>
    value instanceof Date && !Number.isNaN(value.getTime())
      ? `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
      : '',
  object: ({ value }) => (value == null ? '' : String(value)),
}

type Compare<TData extends RowData> = (
  rowA: Row<ShunyaFeatures, TData>,
  rowB: Row<ShunyaFeatures, TData>,
  columnId: string,
) => number

type Filter<TData extends RowData> = ((
  row: Row<ShunyaFeatures, TData>,
  columnId: string,
  filterValue: never,
) => boolean) & { autoRemove?: (filterValue: unknown) => boolean }

function compareBy<TData extends RowData>(key: (value: unknown, row: Row<ShunyaFeatures, TData>) => number | string): Compare<TData> {
  return (rowA, rowB, columnId) => {
    const a = key(rowA.getValue(columnId), rowA)
    const b = key(rowB.getValue(columnId), rowB)
    return a < b ? -1 : a > b ? 1 : 0
  }
}

type ConditionKind = 'text' | 'number' | 'date'
type AnyCondition = TextFilterModel | NumberFilterModel | DateFilterModel

function toNumber(raw: unknown) {
  return typeof raw === 'number' ? raw : raw == null || raw === '' ? NaN : Number(raw)
}

/** The condition's entered values, in input order. */
function conditionValues(kind: ConditionKind, model: AnyCondition): unknown[] {
  if (kind === 'date') {
    const { dateFrom, dateTo } = model as DateFilterModel
    return [dateFrom, dateTo]
  }
  const { filter, filterTo } = model as TextFilterModel | NumberFilterModel
  return [filter, filterTo]
}

function hasValue(kind: ConditionKind, value: unknown) {
  if (kind === 'number') return Number.isFinite(toNumber(value))
  if (kind === 'date') return toDay(value) != null
  return value != null && value !== ''
}

const builtinTests: Record<ConditionKind, (model: AnyCondition, raw: unknown, text: () => string) => boolean> = {
  text: (model, _raw, text) => {
    const value = text().toLowerCase()
    const search = String((model as TextFilterModel).filter).toLowerCase()
    switch (model.type) {
      case 'contains': return value.includes(search)
      case 'notContains': return !value.includes(search)
      case 'equals': return value === search
      case 'notEqual': return value !== search
      case 'startsWith': return value.startsWith(search)
      case 'endsWith': return value.endsWith(search)
      default: return false
    }
  },
  number: (model, raw) => {
    const { filterTo } = model as NumberFilterModel
    const filter = toNumber((model as NumberFilterModel).filter)
    const value = toNumber(raw)
    if (Number.isNaN(value)) return false
    switch (model.type) {
      case 'equals': return value === filter
      case 'notEqual': return value !== filter
      case 'greaterThan': return value > filter
      case 'greaterThanOrEqual': return value >= filter
      case 'lessThan': return value < filter
      case 'lessThanOrEqual': return value <= filter
      case 'inRange': return value >= filter && value <= (filterTo ?? Infinity)
      default: return false
    }
  },
  date: (model, raw) => {
    const { dateFrom, dateTo } = model as DateFilterModel
    const value = toDay(raw)
    const from = toDay(dateFrom)
    if (value == null || from == null) return false
    switch (model.type) {
      case 'equals': return value === from
      case 'notEqual': return value !== from
      case 'lessThan': return value < from
      case 'greaterThan': return value > from
      case 'inRange': return value >= from && value <= (toDay(dateTo) ?? Infinity)
      default: return false
    }
  },
}

/** Text, number, or date filter: built-in and custom conditions, alone or joined with AND / OR. */
function conditionFilter<TData extends RowData>(
  kind: ConditionKind,
  params: FilterParams | undefined,
  format: (value: unknown, row: Row<ShunyaFeatures, TData>) => string,
): Filter<TData> {
  const custom = new Map(
    (params?.filterOptions ?? [])
      .filter((option): option is FilterOptionDef => typeof option === 'object')
      .map((option) => [option.displayKey, option]),
  )
  const active = (model: AnyCondition) => {
    const inputs = optionInputs(model.type, params)
    return inputs === 0 || hasValue(kind, conditionValues(kind, model)[0])
  }
  const test = (model: AnyCondition, row: Row<ShunyaFeatures, TData>, columnId: string) => {
    const raw = row.getValue(columnId)
    const option = custom.get(model.type)
    if (!option) return builtinTests[kind](model, raw, () => format(raw, row))
    const values = conditionValues(kind, model).slice(0, option.numberOfInputs ?? 1)
    return option.predicate(
      kind === 'date'
        ? values.map((value) => {
            const day = toDay(value)
            return day == null ? null : new Date(day)
          })
        : kind === 'number'
          ? values.map(toNumber)
          : values,
      raw,
    )
  }
  const normalize = (model: unknown): AnyCondition | CombinedFilterModel<AnyCondition> | undefined =>
    typeof model === 'string'
      ? { filterType: 'text', type: 'contains', filter: model }
      : (model as AnyCondition | undefined) ?? undefined

  const filter = (row: Row<ShunyaFeatures, TData>, columnId: string, raw: unknown) => {
    const model = normalize(raw)!
    if ('conditions' in model) {
      const live = model.conditions.filter(active)
      return model.operator === 'OR'
        ? live.some((condition) => test(condition, row, columnId))
        : live.every((condition) => test(condition, row, columnId))
    }
    return test(model, row, columnId)
  }
  return Object.assign(filter as Filter<TData>, {
    autoRemove: (raw: unknown) => {
      const model = normalize(raw)
      if (!model) return true
      return 'conditions' in model ? !model.conditions.some(active) : !active(model)
    },
  })
}

/** The wanted value of a boolean filter: `{ type: 'true' }`, or a plain boolean. */
function wantedBoolean(model: unknown) {
  if (typeof model === 'boolean') return model
  const type = (model as { type?: unknown } | null | undefined)?.type
  return type === 'true' ? true : type === 'false' ? false : null
}

function booleanFilter<TData extends RowData>(): Filter<TData> {
  const filter = (row: Row<ShunyaFeatures, TData>, columnId: string, model: unknown) =>
    toBoolean(row.getValue(columnId)) === wantedBoolean(model)
  return Object.assign(filter as Filter<TData>, {
    autoRemove: (model: unknown) => wantedBoolean(model) === null,
  })
}

/** A cell's key in a set filter: its text, or `null` when empty. */
export function setKey(value: unknown): string | null {
  if (value == null || value === '') return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : builtinFormatters.date!({ value, data: undefined })
  return String(value)
}

function setFilter<TData extends RowData>(): Filter<TData> {
  const filter = (row: Row<ShunyaFeatures, TData>, columnId: string, keys: Set<string | null>) =>
    keys.has(setKey(row.getValue(columnId)))
  return Object.assign(filter as Filter<TData>, {
    resolveFilterValue: (model: SetFilterModel) =>
      new Set(model.values.map((value) => (value == null ? null : setKey(value)))),
    autoRemove: (model: unknown) => !Array.isArray((model as SetFilterModel | undefined)?.values),
  })
}

/**
 * A filter value in the shape `getFilterModel` returns. Accepts the older shapes too:
 * a string for `contains`, a boolean, and models without `filterType`.
 */
export function toFilterModel(type: FilterType | undefined, value: unknown): unknown {
  if (value == null) return value
  if (type === 'boolean') {
    const wanted = wantedBoolean(value)
    return wanted === null ? undefined : { filterType: 'text', type: String(wanted) }
  }
  if (type === 'set') {
    const values = (value as { values?: unknown[] }).values
    return Array.isArray(values) ? { filterType: 'set', values: values.map(setKey) } : undefined
  }
  const filterType = type === 'number' || type === 'date' ? type : 'text'
  const one = (model: unknown) => {
    if (typeof model === 'string') return { filterType, type: 'contains', filter: model }
    const shaped = { ...(model as object), filterType } as Record<string, unknown>
    if (filterType === 'date') {
      shaped.dateFrom = dateTimeText(shaped.dateFrom)
      shaped.dateTo = dateTimeText(shaped.dateTo)
    }
    return shaped
  }
  const combined = value as { operator?: JoinOperator; conditions?: unknown[] }
  if (Array.isArray(combined.conditions)) {
    return { filterType, operator: combined.operator ?? 'AND', conditions: combined.conditions.map(one) }
  }
  return one(value)
}

/** `YYYY-MM-DD hh:mm:ss` from a date or a `YYYY-MM-DD…` string. `null` when there is no date. */
export function dateTimeText(value: unknown): string | null {
  const day = toDay(value)
  if (day == null) return null
  const date = new Date(day)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} 00:00:00`
}

/** The built-in reading of edited or pasted text for each base type. */
export function parseForType(base: BaseCellDataType | undefined, text: string): unknown {
  if (base === 'number') {
    if (text.trim() === '') return null
    const value = Number(text)
    return Number.isFinite(value) ? value : null
  }
  if (base === 'boolean') return toBoolean(text)
  if (base === 'date') {
    const day = toDay(text.trim())
    return day == null ? null : new Date(day)
  }
  if (base === 'dateString') {
    const day = toDay(text.trim())
    return day == null ? null : builtinFormatters.date!({ value: new Date(day), data: undefined })
  }
  return text
}

/** The built-in column filters. `set` is a checkbox list of the column's values. */
export type FilterType = 'text' | 'number' | 'date' | 'boolean' | 'set'

const filterForType: Record<BaseCellDataType, FilterType> = {
  text: 'text',
  number: 'number',
  boolean: 'boolean',
  date: 'date',
  dateString: 'date',
  object: 'text',
}

/**
 * How a column shows, sorts, and filters, from its data type and its `filter`.
 * `filter: true` picks the filter for the data type. A filter name picks that filter.
 * A column's own `valueFormatter` wins over the type's.
 */
export function columnBehavior<TData extends RowData>(
  typeName: string,
  definitions: DataTypeDefinitions<TData> | undefined,
  ownFormatter: ValueFormatter<TData> | undefined,
  filter: boolean | FilterType | undefined,
  filterParams?: FilterParams,
) {
  const custom = typeName ? definitions?.[typeName] : undefined
  const base = typeName ? (custom?.baseDataType ?? (typeName as BaseCellDataType)) : undefined
  const formatter =
    ownFormatter ??
    custom?.valueFormatter ??
    (base ? (builtinFormatters[base] as ValueFormatter<TData> | undefined) : undefined)
  const dataOf = (row: Row<ShunyaFeatures, TData>) => (row.getIsGrouped() ? undefined : row.original)
  const formatted = (value: unknown, row: Row<ShunyaFeatures, TData>) =>
    formatter ? formatter({ value, data: dataOf(row) }) : value == null ? '' : String(value)

  const sortFn =
    base === 'number'
      ? compareBy<TData>((value) => (typeof value === 'number' ? value : -Infinity))
      : base === 'boolean'
        ? compareBy<TData>((value) => {
            const bool = toBoolean(value)
            return bool === null ? -1 : Number(bool)
          })
        : base === 'date' || base === 'dateString'
          ? compareBy<TData>((value) => toDay(value) ?? -Infinity)
          : base === 'object'
            ? compareBy<TData>(formatted)
            : undefined

  const filterType: FilterType | undefined =
    filter === false
      ? undefined
      : typeof filter === 'string'
        ? filter
        : base
          ? filterForType[base]
          : undefined
  const filterFn =
    filterType === 'boolean'
      ? booleanFilter<TData>()
      : filterType === 'set'
        ? setFilter<TData>()
        : filterType
        ? conditionFilter<TData>(filterType, filterParams, formatted)
        : undefined

  return { base, formatter, sortFn, filterType, filterFn }
}
