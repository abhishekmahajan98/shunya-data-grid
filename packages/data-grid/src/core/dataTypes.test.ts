import { describe, expect, it } from 'vitest'
import { columnBehavior, inferDataType, parseForType, toFilterModel, type FilterType } from './dataTypes'

describe('data types', () => {
  it('infers a type from a value', () => {
    expect(inferDataType(1)).toBe('number')
    expect(inferDataType(true)).toBe('boolean')
    expect(inferDataType(new Date())).toBe('date')
    expect(inferDataType('2024-01-02')).toBe('date')
    expect(inferDataType('hello')).toBe('text')
    expect(inferDataType({ name: 'Ada' })).toBe('text')
  })

  it('reads typed text for each type', () => {
    expect(parseForType('number', '12')).toBe(12)
    expect(parseForType('number', '')).toBeNull()
    expect(parseForType('number', 'abc')).toBeNull()
    expect(parseForType('boolean', 'TRUE')).toBe(true)
    expect(parseForType('date', '2024-01-02T10:00')).toEqual(new Date(2024, 0, 2))
    expect(parseForType('text', ' a ')).toBe(' a ')
  })
})

/** A filter function and a stand-in row for one cell value. */
function filterFor(type: FilterType) {
  const fn = columnBehavior('', undefined, type).filterFn as unknown as ((
    row: unknown,
    id: string,
    value: unknown,
  ) => boolean) & { resolveFilterValue?: (value: unknown) => unknown; autoRemove?: (value: unknown) => boolean }
  return {
    fn,
    passes: (value: unknown, model: unknown) =>
      fn({ getValue: () => value, getIsGrouped: () => false, original: {} }, 'col', fn.resolveFilterValue ? fn.resolveFilterValue(model) : model),
  }
}

describe('column filters', () => {
  it('text contains ignores case', () => {
    const { passes } = filterFor('text')
    expect(passes('Grace Hopper', { filterType: 'text', filter: 'hop' })).toBe(true)
    expect(passes('Grace', { filterType: 'text', filter: 'zz' })).toBe(false)
  })

  it('a number range is inclusive and either bound may be open', () => {
    const { passes } = filterFor('number')
    expect(passes(5, { filterType: 'number', filter: 1, filterTo: 9 })).toBe(true)
    expect(passes(10, { filterType: 'number', filter: 1, filterTo: 9 })).toBe(false)
    expect(passes(10, { filterType: 'number', filter: 1, filterTo: null })).toBe(true)
    expect(passes(null, { filterType: 'number', filter: null, filterTo: 9 })).toBe(false)
  })

  it('a date range compares days', () => {
    const { passes } = filterFor('date')
    expect(passes('2024-05-01', { filterType: 'date', dateFrom: '2024-06-01 00:00:00', dateTo: null })).toBe(false)
    expect(passes('2024-07-01', { filterType: 'date', dateFrom: '2024-06-01 00:00:00', dateTo: null })).toBe(true)
    expect(passes(new Date(2024, 4, 1, 15), { filterType: 'date', dateFrom: '2024-05-01', dateTo: '2024-05-01' })).toBe(true)
  })

  it('a boolean filter keeps yes or no', () => {
    const { passes } = filterFor('boolean')
    expect(passes(true, { filterType: 'boolean', value: true })).toBe(true)
    expect(passes(false, { filterType: 'boolean', value: true })).toBe(false)
  })

  it('a set filter keeps the listed values, with null for blanks', () => {
    const { passes } = filterFor('set')
    const model = { filterType: 'set', values: ['Ops', null] }
    expect(passes('Ops', model)).toBe(true)
    expect(passes('', model)).toBe(true)
    expect(passes('Sales', model)).toBe(false)
  })

  it('drops a text filter with no value', () => {
    const { fn } = filterFor('text')
    expect(fn.autoRemove?.({ filterType: 'text', filter: '' })).toBe(true)
    expect(fn.autoRemove?.({ filterType: 'text', filter: 'a' })).toBe(false)
  })
})

describe('filter model shape', () => {
  it('fills filterType and reads a string or a boolean', () => {
    expect(toFilterModel('text', 'ann')).toEqual({ filterType: 'text', filter: 'ann' })
    expect(toFilterModel('boolean', true)).toEqual({ filterType: 'boolean', value: true })
    expect(toFilterModel('date', { dateFrom: '2024-05-01', dateTo: null })).toEqual({
      filterType: 'date',
      dateFrom: '2024-05-01 00:00:00',
      dateTo: null,
    })
    expect(toFilterModel('number', { filter: 1 })).toEqual({ filterType: 'number', filter: 1, filterTo: null })
  })
})
