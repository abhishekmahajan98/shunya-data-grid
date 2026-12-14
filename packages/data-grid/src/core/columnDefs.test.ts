import { describe, expect, it } from 'vitest'
import { classNameOf, shareColumnWidths } from './columnDefs'

const column = (id: string, extra: { flex?: number; size?: number; min?: number; max?: number } = {}) => ({
  id,
  size: 0,
  min: 20,
  max: Number.MAX_SAFE_INTEGER,
  ...extra,
})

describe('flex widths', () => {
  it('shares the width left after fixed columns, by flex', () => {
    expect(shareColumnWidths([column('a', { size: 100 }), column('b', { flex: 1 }), column('c', { flex: 3 })], 500)).toEqual({
      a: 100,
      b: 100,
      c: 300,
    })
  })

  it('holds a column at its max and shares the rest', () => {
    expect(shareColumnWidths([column('a', { flex: 1, max: 50 }), column('b', { flex: 1 })], 300)).toEqual({ a: 50, b: 250 })
  })

  it('returns null when nothing flexes', () => {
    expect(shareColumnWidths([column('a', { size: 100 })], 500)).toBeNull()
  })
})

describe('classNameOf', () => {
  it('returns a string, or the name a function returns', () => {
    expect(classNameOf('a', null)).toBe('a')
    expect(classNameOf(({ n }: { n: number }) => (n > 1 ? 'x' : undefined), { n: 2 })).toBe('x')
    expect(classNameOf(({ n }: { n: number }) => (n > 1 ? 'x' : undefined), { n: 0 })).toBe('')
  })
})
