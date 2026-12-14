import type { Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from './features'

/** Built-in cell data types. */
export type BaseCellDataType = 'text' | 'number' | 'boolean' | 'date'

export type ValueFormatter<TData> = (params: { value: unknown; data: TData | undefined }) => string

/** A text column keeps rows whose shown text contains `filter`. The match ignores case. */
export type TextFilterModel = { filterType: 'text'; filter: string }

/** A number column keeps rows from `filter` through `filterTo`. Either bound may be left out. */
export type NumberFilterModel = { filterType: 'number'; filter?: number | null; filterTo?: number | null }

/** A date column keeps rows from `dateFrom` through `dateTo`. Dates are `YYYY-MM-DD hh:mm:ss`. Either bound may be null. */
export type DateFilterModel = { filterType: 'date'; dateFrom: string | null; dateTo: string | null }

/** A boolean column keeps rows that are `value`. */
export type BooleanFilterModel = { filterType: 'boolean'; value: boolean }

/** Filter value for a set filter: the cell values to keep, as text. `null` keeps empty cells. An empty list keeps no rows. */
export type SetFilterModel = { filterType: 'set'; values: (string | null)[] }

/** One column's filter value, as `getFilterModel` returns it. */
export type ColumnFilterModel = TextFilterModel | NumberFilterModel | DateFilterModel | BooleanFilterModel | SetFilterModel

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

/** The base type for a value, used when a column has no `cellDataType`. A `YYYY-MM-DD` string is a date. */
export function inferDataType(value: unknown): BaseCellDataType {
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return 'number'
  if (value instanceof Date || (typeof value === 'string' && isoDate.test(value))) return 'date'
  return 'text'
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
  date: ({ value }) => {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
    }
    if (typeof value === 'string' && isoDate.test(value)) return value.slice(0, 10)
    return ''
  },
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

function toNumber(raw: unknown) {
  return typeof raw === 'number' ? raw : raw == null || raw === '' ? NaN : Number(raw)
}

/** A finite number, or null when the bound was left empty. */
function bound(value: unknown): number | null {
  const number = toNumber(value)
  return Number.isFinite(number) ? number : null
}

/** Text contains, matched against the shown text. */
function textFilter<TData extends RowData>(
  format: (value: unknown, row: Row<ShunyaFeatures, TData>) => string,
): Filter<TData> {
  const filter = (row: Row<ShunyaFeatures, TData>, columnId: string, model: TextFilterModel) => {
    const raw = row.getValue(columnId)
    return format(raw, row).toLowerCase().includes(String(model.filter).toLowerCase())
  }
  return Object.assign(filter as Filter<TData>, {
    autoRemove: (model: TextFilterModel) => model?.filter == null || model.filter === '',
  })
}

/** Inclusive from / to. A missing bound is open. */
function numberFilter<TData extends RowData>(): Filter<TData> {
  const filter = (row: Row<ShunyaFeatures, TData>, columnId: string, model: NumberFilterModel) => {
    const value = toNumber(row.getValue(columnId))
    if (Number.isNaN(value)) return false
    const from = bound(model.filter)
    const to = bound(model.filterTo)
    return (from == null || value >= from) && (to == null || value <= to)
  }
  return Object.assign(filter as Filter<TData>, {
    autoRemove: (model: NumberFilterModel) => bound(model?.filter) == null && bound(model?.filterTo) == null,
  })
}

/** Inclusive from / to, compared as calendar days. A missing bound is open. */
function dateFilter<TData extends RowData>(): Filter<TData> {
  const filter = (row: Row<ShunyaFeatures, TData>, columnId: string, model: DateFilterModel) => {
    const value = toDay(row.getValue(columnId))
    if (value == null) return false
    const from = toDay(model.dateFrom)
    const to = toDay(model.dateTo)
    return (from == null || value >= from) && (to == null || value <= to)
  }
  return Object.assign(filter as Filter<TData>, {
    autoRemove: (model: DateFilterModel) => toDay(model?.dateFrom) == null && toDay(model?.dateTo) == null,
  })
}

/** `true` or `false` from a boolean or `{ value }`. */
function wantedBoolean(model: unknown): boolean | null {
  if (typeof model === 'boolean') return model
  const value = (model as { value?: unknown } | null | undefined)?.value
  return typeof value === 'boolean' ? value : null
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

/** A filter value in the shape `getFilterModel` returns. A string is a text contains. A boolean is a yes/no filter. */
export function toFilterModel(type: FilterType | undefined, value: unknown): unknown {
  if (value == null) return undefined
  if (type === 'boolean') {
    const wanted = wantedBoolean(value)
    return wanted === null ? undefined : { filterType: 'boolean', value: wanted }
  }
  if (type === 'set') {
    const values = (value as { values?: unknown[] }).values
    return Array.isArray(values) ? { filterType: 'set', values: values.map(setKey) } : undefined
  }
  if (type === 'number') {
    const raw = value as { filter?: unknown; filterTo?: unknown }
    const filter = bound(raw.filter)
    const filterTo = bound(raw.filterTo)
    if (filter == null && filterTo == null) return undefined
    return { filterType: 'number', filter, filterTo }
  }
  if (type === 'date') {
    const raw = value as { dateFrom?: unknown; dateTo?: unknown }
    const dateFrom = dateTimeText(raw.dateFrom)
    const dateTo = dateTimeText(raw.dateTo)
    if (dateFrom == null && dateTo == null) return undefined
    return { filterType: 'date', dateFrom, dateTo }
  }
  const filter = typeof value === 'string' ? value : (value as { filter?: unknown }).filter
  return filter == null || filter === '' ? undefined : { filterType: 'text', filter: String(filter) }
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
  return text
}

/** The built-in column filters. `set` is a checkbox list of the column's values. */
export type FilterType = 'text' | 'number' | 'date' | 'boolean' | 'set'

const filterForType: Record<BaseCellDataType, FilterType> = {
  text: 'text',
  number: 'number',
  boolean: 'boolean',
  date: 'date',
}

const baseTypes = new Set<string>(['text', 'number', 'boolean', 'date'])

/**
 * How a column shows, sorts, and filters, from its data type and its `filter`.
 * `filter: true` picks the filter for the data type. A filter name picks that filter.
 * A column's own `format` wins over the type's.
 */
export function columnBehavior<TData extends RowData>(
  typeName: string,
  ownFormatter: ValueFormatter<TData> | undefined,
  filter: boolean | FilterType | undefined,
) {
  const base = baseTypes.has(typeName) ? (typeName as BaseCellDataType) : undefined
  const formatter = ownFormatter ?? (base ? (builtinFormatters[base] as ValueFormatter<TData> | undefined) : undefined)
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
        : base === 'date'
          ? compareBy<TData>((value) => toDay(value) ?? -Infinity)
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
        : filterType === 'number'
          ? numberFilter<TData>()
          : filterType === 'date'
            ? dateFilter<TData>()
            : filterType === 'text'
              ? textFilter<TData>(formatted)
              : undefined

  return { base, formatter, sortFn, filterType, filterFn }
}
