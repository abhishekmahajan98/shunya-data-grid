import { describe, expect, it } from 'vitest'
import { columnBehavior, inferDataType, parseForType, toFilterModel, type FilterParams, type FilterType } from './dataTypes'

describe('data types', () => {
  it('infers a type from a value, custom matchers first', () => {
    expect(inferDataType(1, undefined)).toBe('number')
    expect(inferDataType(true, undefined)).toBe('boolean')
    expect(inferDataType(new Date(), undefined)).toBe('date')
    expect(inferDataType('2024-01-02', undefined)).toBe('dateString')
    expect(inferDataType('hello', undefined)).toBe('text')
    expect(inferDataType(5, { money: { baseDataType: 'number', dataTypeMatcher: (v) => v === 5 } })).toBe('money')
  })

  it('reads typed text for each type', () => {
    expect(parseForType('number', '12')).toBe(12)
    expect(parseForType('number', '')).toBeNull()
    expect(parseForType('number', 'abc')).toBeNull()
    expect(parseForType('boolean', 'TRUE')).toBe(true)
    expect(parseForType('dateString', '2024-01-02T10:00')).toBe('2024-01-02')
    expect(parseForType('text', ' a ')).toBe(' a ')
  })
})

/** A filter function and a stand-in row for one cell value. */
function filterFor(type: FilterType, params?: FilterParams) {
  const fn = columnBehavior('', undefined, undefined, type, params).filterFn as unknown as ((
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
  it('text conditions ignore case', () => {
    const { passes } = filterFor('text')
    expect(passes('Grace Hopper', { filterType: 'text', type: 'contains', filter: 'hop' })).toBe(true)
    expect(passes('Grace Hopper', { filterType: 'text', type: 'notContains', filter: 'hop' })).toBe(false)
    expect(passes('Grace', { filterType: 'text', type: 'startsWith', filter: 'gr' })).toBe(true)
  })

  it('number conditions, including a range', () => {
    const { passes } = filterFor('number')
    expect(passes(5, { filterType: 'number', type: 'inRange', filter: 1, filterTo: 9 })).toBe(true)
    expect(passes(10, { filterType: 'number', type: 'inRange', filter: 1, filterTo: 9 })).toBe(false)
    expect(passes(null, { filterType: 'number', type: 'lessThan', filter: 9 })).toBe(false)
  })

  it('date conditions compare days', () => {
    const { passes } = filterFor('date')
    expect(passes('2024-05-01', { filterType: 'date', type: 'lessThan', dateFrom: '2024-06-01 00:00:00', dateTo: null })).toBe(true)
    expect(passes(new Date(2024, 4, 1, 15), { filterType: 'date', type: 'equals', dateFrom: '2024-05-01', dateTo: null })).toBe(true)
  })

  it('joins conditions with OR or AND', () => {
    const { passes } = filterFor('text')
    const either = {
      filterType: 'text',
      operator: 'OR',
      conditions: [
        { filterType: 'text', type: 'startsWith', filter: 'a' },
        { filterType: 'text', type: 'endsWith', filter: 'ine' },
      ],
    }
    expect(passes('Ada', either)).toBe(true)
    expect(passes('Katherine', either)).toBe(true)
    expect(passes('Grace', either)).toBe(false)
    expect(passes('Adeline', { ...either, operator: 'AND' })).toBe(true)
  })

  it('runs a custom condition', () => {
    const { passes } = filterFor('number', {
      filterOptions: [{ displayKey: 'even', displayName: 'Even', numberOfInputs: 0, predicate: (_v, cell) => Number(cell) % 2 === 0 }],
    })
    expect(passes(4, { filterType: 'number', type: 'even' })).toBe(true)
    expect(passes(3, { filterType: 'number', type: 'even' })).toBe(false)
  })

  it('a set filter keeps the listed values, with null for blanks', () => {
    const { passes } = filterFor('set')
    const model = { filterType: 'set', values: ['Ops', null] }
    expect(passes('Ops', model)).toBe(true)
    expect(passes('', model)).toBe(true)
    expect(passes('Sales', model)).toBe(false)
  })

  it('drops a condition with no value', () => {
    const { fn } = filterFor('text')
    expect(fn.autoRemove?.({ filterType: 'text', type: 'contains', filter: '' })).toBe(true)
    expect(fn.autoRemove?.({ filterType: 'text', type: 'contains', filter: 'a' })).toBe(false)
  })
})

describe('filter model shape', () => {
  it('adds filterType and reads the older shapes', () => {
    expect(toFilterModel('text', 'ann')).toEqual({ filterType: 'text', type: 'contains', filter: 'ann' })
    expect(toFilterModel('boolean', true)).toEqual({ filterType: 'text', type: 'true' })
    expect(toFilterModel('date', { type: 'equals', dateFrom: '2024-05-01' })).toEqual({
      filterType: 'date',
      type: 'equals',
      dateFrom: '2024-05-01 00:00:00',
      dateTo: null,
    })
    expect(toFilterModel('number', { operator: 'OR', conditions: [{ type: 'equals', filter: 1 }] })).toEqual({
      filterType: 'number',
      operator: 'OR',
      conditions: [{ filterType: 'number', type: 'equals', filter: 1 }],
    })
  })
})
