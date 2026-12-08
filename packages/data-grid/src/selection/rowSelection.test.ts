import { describe, expect, it } from 'vitest'
import { changedSelectionIds, selectionFromRowClick } from './rowSelection'

const click = {
  mode: 'multiRow' as const,
  current: {},
  rowId: 'b',
  orderedIds: ['a', 'b', 'c', 'd'],
  selectableIds: new Set(['a', 'b', 'c', 'd']),
  anchorId: null,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
}

describe('row click selection', () => {
  it('leaves the selection alone until click selection is on', () => {
    expect(selectionFromRowClick(click)).toBeNull()
  })

  it('replaces the selection on a plain click', () => {
    expect(selectionFromRowClick({ ...click, enableClickSelection: true, current: { a: true } })).toEqual({
      next: { b: true },
      anchorId: 'b',
    })
  })

  it('adds and removes with ctrl-click', () => {
    const on = { ...click, enableClickSelection: true, ctrlKey: true }
    expect(selectionFromRowClick({ ...on, current: { a: true } })?.next).toEqual({ a: true, b: true })
    expect(selectionFromRowClick({ ...on, current: { a: true, b: true } })?.next).toEqual({ a: true })
  })

  it('selects the range from the anchor on shift-click, skipping rows that cannot be selected', () => {
    const result = selectionFromRowClick({
      ...click,
      enableClickSelection: true,
      anchorId: 'a',
      rowId: 'd',
      shiftKey: true,
      selectableIds: new Set(['a', 'b', 'd']),
    })
    expect(result?.next).toEqual({ a: true, b: true, d: true })
  })

  it('toggles on a plain click with enableSelectionWithoutKeys', () => {
    expect(selectionFromRowClick({ ...click, enableSelectionWithoutKeys: true, rowId: 'a', current: { a: true } })?.next).toEqual({})
  })

  it('keeps one row in single-row mode', () => {
    const result = selectionFromRowClick({ ...click, mode: 'singleRow', enableClickSelection: true, ctrlKey: true, current: { a: true } })
    expect(result?.next).toEqual({ b: true })
  })

  it('ignores a row that cannot be selected', () => {
    expect(selectionFromRowClick({ ...click, enableClickSelection: true, selectableIds: new Set(['a']) })).toBeNull()
  })

  it('lists the rows whose selection changed', () => {
    expect(changedSelectionIds({ a: true, b: true }, { b: true, c: true })).toEqual(['a', 'c'])
  })
})
