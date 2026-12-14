import { describe, expect, it } from 'vitest'
import { joinCells, splitCells } from './clipboard'

describe('clipboard text', () => {
  const lines = [
    ['a', 'b\tc'],
    ['say "hi"', 'x\ny'],
  ]

  it('quotes cells that hold a separator, a quote, or a line break', () => {
    expect(joinCells(lines, '\t', '\n')).toBe('a\t"b\tc"\n"say ""hi"""\t"x\ny"')
  })

  it('reads back what it writes', () => {
    expect(splitCells(joinCells(lines, '\t', '\n'), '\t', '\n')).toEqual(lines)
  })

  it('reads spreadsheet text with CRLF and a final line break', () => {
    expect(splitCells('a\tb\r\nc\td\r\n', '\t', '\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })

  it('uses custom separators', () => {
    expect(splitCells('a,b;c,d', ',', ';')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })
})
