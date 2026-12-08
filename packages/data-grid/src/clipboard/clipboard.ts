/** Quotes a value that holds a separator, a quote, or a line break, so spreadsheets read it as one cell. */
export function quoteCell(value: string, columnSeparator: string, rowSeparator: string) {
  const needs =
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r') ||
    value.includes(columnSeparator) ||
    value.includes(rowSeparator)
  return needs ? `"${value.replace(/"/g, '""')}"` : value
}

export function joinCells(lines: string[][], columnSeparator: string, rowSeparator: string) {
  return lines
    .map((line) => line.map((value) => quoteCell(value, columnSeparator, rowSeparator)).join(columnSeparator))
    .join(rowSeparator)
}

/**
 * Splits pasted text into rows of cells. A quoted cell may hold separators and line breaks.
 * A final empty line, as spreadsheets add, is dropped.
 */
export function splitCells(text: string, columnSeparator: string, rowSeparator: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  let i = 0
  const lineBreak = rowSeparator === '\n'
  while (i < text.length) {
    const char = text[i]!
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i += 2
        continue
      }
      if (char === '"') {
        quoted = false
        i += 1
        continue
      }
      cell += char
      i += 1
      continue
    }
    if (char === '"' && cell === '') {
      quoted = true
      i += 1
      continue
    }
    if (text.startsWith(columnSeparator, i)) {
      row.push(cell)
      cell = ''
      i += columnSeparator.length
      continue
    }
    if (lineBreak && char === '\r' && text[i + 1] === '\n') i += 1
    if (text.startsWith(rowSeparator, i) || (lineBreak && text[i] === '\r')) {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      i += lineBreak ? 1 : rowSeparator.length
      continue
    }
    cell += char
    i += 1
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}
