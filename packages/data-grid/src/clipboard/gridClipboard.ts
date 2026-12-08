import type { Row, RowData } from '@tanstack/react-table'
import { columnMeta, textOf } from '../core/columnDefs'
import { joinCells, splitCells } from './clipboard'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { toRowNode } from '../core/rowNode'
import type { ClipboardCopyParams, ShunyaGridApi } from '../core/api'
import type { Editing } from '../editing/editing'
import { cellIdOf, columnRef, findRow, rowDataOf, shownHeader, type CellChange, type EditSession } from '../grid/gridHelpers'
import { SELECTION_COLUMN_ID } from '../selection/SelectionColumn'
import type { ShunyaDataGridProps } from '../grid/ShunyaDataGrid'

export function shownText(el: HTMLElement, value: unknown) {
  const text = el.innerText.trim()
  return text || textOf(value)
}

export type CopyableCell = {
  id: string
  row: { id: string }
  column: { id: string; columnDef: { header?: unknown; aggregationFn?: unknown; cellDataType?: string } }
  getValue: () => unknown
}
export type CopyableRow = { id: string; getIsSelected: () => boolean; getVisibleCells: () => CopyableCell[] }

export function selectedCells(dataGrid: {
  getSelectedCellIds: () => string[]
  getFilteredRowModel: () => { flatRows: CopyableRow[] }
}) {
  const ids = new Set(dataGrid.getSelectedCellIds())
  const cells: CopyableCell[] = []
  if (ids.size === 0) return cells
  for (const row of dataGrid.getFilteredRowModel().flatRows) {
    for (const cell of row.getVisibleCells()) {
      if (ids.has(cell.id)) cells.push(cell)
    }
  }
  return cells
}

export function selectedDataRows(dataGrid: { getFilteredRowModel: () => { flatRows: CopyableRow[] } }) {
  return dataGrid.getFilteredRowModel().flatRows.filter((row) => row.getIsSelected())
}

export function displayOf(root: HTMLElement | null, cell: CopyableCell) {
  const el = root?.querySelector(`[data-cell="${CSS.escape(cell.id)}"]`)
  // shortcut: a cell that is not on screen has no element, so this copies the raw value.
  if (el instanceof HTMLElement) return shownText(el, cell.getValue())
  return textOf(cell.getValue())
}

export function cellById(
  dataGrid: { getFilteredRowModel: () => { flatRows: CopyableRow[] } },
  id: string,
) {
  for (const row of dataGrid.getFilteredRowModel().flatRows) {
    for (const cell of row.getVisibleCells()) {
      if (cell.id === id) return [cell]
    }
  }
  return []
}

export function rowById(
  dataGrid: { getFilteredRowModel: () => { flatRows: CopyableRow[] } },
  id: string,
) {
  const row = dataGrid.getFilteredRowModel().flatRows.find((item) => item.id === id)
  return row ? [row] : []
}

export function cellLines(cells: CopyableCell[]) {
  let rowId = ''
  const lines: CopyableCell[][] = []
  for (const cell of cells) {
    if (cell.row.id !== rowId) {
      lines.push([])
      rowId = cell.row.id
    }
    lines[lines.length - 1]!.push(cell)
  }
  return lines
}

// shortcut: clipboard.writeText needs a secure context. Add a fallback when http pages have to copy.
export function copyText(text: string) {
  const clipboard = navigator.clipboard
  if (!clipboard) return
  void clipboard.writeText(text).catch(() => {})
}

type Ref<T> = { current: T }

export type ClipboardContext<TData extends RowData> = Pick<
  ShunyaDataGridProps<TData>,
  | 'context'
  | 'processCellForClipboard'
  | 'processCellFromClipboard'
  | 'rowSelection'
  | 'suppressClipboardPaste'
  | 'suppressCutToClipboard'
> &
  Pick<Editing<TData>, 'canEditCell' | 'cellGrid' | 'parseIncoming' | 'pushUndo' | 'writeCell'> & {
    api: ShunyaGridApi<TData>
    dataGrid: ShunyaTable<TData>
    tableRef: Ref<ShunyaTable<TData>>
    rootRef: Ref<HTMLDivElement | null>
    editingRef: Ref<EditSession | null>
    focusRef: Ref<{ rowId: string; colId: string } | null>
    copyHeadersToClipboard: boolean
    selectCells: boolean
    groupedHeaders: boolean
    columnSeparator: string
    rowSeparator: string
    /** Flashes the copied cells or rows. */
    flash: (cells: string[], rows: string[]) => void
  }

/** Copy, cut, paste, and Delete. Built on each render. */
export function createClipboard<TData extends RowData>({
  context,
  copyHeadersToClipboard,
  processCellForClipboard,
  processCellFromClipboard,
  rowSelection,
  suppressClipboardPaste,
  suppressCutToClipboard,
  api,
  dataGrid,
  tableRef,
  rootRef,
  editingRef,
  focusRef,
  selectCells,
  groupedHeaders,
  columnSeparator,
  rowSeparator,
  flash,
  canEditCell,
  cellGrid,
  parseIncoming,
  pushUndo,
  writeCell,
}: ClipboardContext<TData>) {
  function cellText(cell: CopyableCell) {
    const value = cell.getValue()
    const meta = columnMeta<TData>(cell.column)
    const row = findRow(tableRef.current, cell.row.id)
    if (!meta || !row) return displayOf(rootRef.current, cell)
    if (processCellForClipboard) {
      return processCellForClipboard({
        value,
        node: toRowNode(row),
        column: columnRef(cell.column.id, meta.colDef),
        colDef: meta.colDef,
        api,
        context,
      })
    }
    return meta.format(value, rowDataOf(row))
  }
  function headerText(column: CopyableCell['column']) {
    return shownHeader(column, groupedHeaders) ?? column.id
  }
  function linesText(lines: CopyableCell[][], withHeaders: boolean) {
    const kept = lines.map((line) => line.filter((cell) => cell.column.id !== SELECTION_COLUMN_ID))
    const values = kept.map((line) => line.map(cellText))
    if (withHeaders && kept[0]) values.unshift(kept[0].map((cell) => headerText(cell.column)))
    return joinCells(values, columnSeparator, rowSeparator)
  }
  /** The selected cells, or else the focused cell, grouped into lines. */
  function targetCells() {
    const selected = selectCells ? selectedCells(dataGrid) : []
    if (selected.length > 0) return selected
    const focus = focusRef.current
    return focus ? cellById(dataGrid, cellIdOf(focus)) : []
  }
  function copyCells(clickedText: string, clickedId: string, withHeaders: boolean) {
    const selected = selectCells ? selectedCells(dataGrid) : []
    const cells = selected.length > 0 ? selected : cellById(dataGrid, clickedId)
    if (cells.length === 0) {
      copyText(clickedText)
      flash([clickedId], [])
      return
    }
    copyText(linesText(cellLines(cells), withHeaders))
    flash(cells.map((cell) => cell.id), [])
  }
  function copyRows(clickedText: string, clickedId: string, withHeaders: boolean) {
    const selected = rowSelection ? selectedDataRows(dataGrid) : []
    const rows = selected.length > 0 ? selected : rowById(dataGrid, clickedId)
    if (rows.length === 0) {
      copyText(clickedText)
      flash([], [clickedId])
      return
    }
    copyText(linesText(rows.map((row) => row.getVisibleCells()), withHeaders))
    flash([], rows.map((row) => row.id))
  }
  /** Returns false when there was nothing to copy. */
  function copy(params: ClipboardCopyParams | undefined) {
    const withHeaders = params?.includeHeaders ?? copyHeadersToClipboard
    const cells = selectCells ? selectedCells(dataGrid) : []
    if (cells.length > 0) {
      copyCells('', '', withHeaders)
      return true
    }
    const rows = rowSelection ? selectedDataRows(dataGrid) : []
    if (rows.length > 0) {
      copyRows('', '', withHeaders)
      return true
    }
    const focus = focusRef.current
    if (focus) {
      const found = cellById(dataGrid, cellIdOf(focus))
      if (found.length === 0) return false
      copyText(linesText([found], withHeaders))
      flash([found[0]!.id], [])
      return true
    }
    return false
  }
  /** Empties the editable cells among `cells`. */
  function clearCells(cells: CopyableCell[], source: 'cut' | 'delete') {
    const batch: CellChange[] = []
    for (const cell of cells) {
      const row = findRow(tableRef.current, cell.row.id)
      if (!canEditCell(row, cell.column.id)) continue
      writeCell(row!, cell.column.id, parseIncoming(row!, cell.column.id, ''), source, batch)
    }
    pushUndo(batch)
  }
  function cut() {
    if (suppressCutToClipboard || editingRef.current) return false
    const cells = targetCells()
    if (cells.length === 0) return false
    copyText(linesText(cellLines(cells), false))
    clearCells(cells, 'cut')
    return true
  }
  /** Pastes from the top-left selected cell, or the focused cell. One copied value fills every selected cell. */
  function paste(text: string) {
    if (suppressClipboardPaste || editingRef.current) return false
    const data = splitCells(text, columnSeparator, rowSeparator)
    if (data.length === 0) return false
    const selected = selectCells ? selectedCells(dataGrid) : []
    const { rows, columnIds } = cellGrid()
    const rowAt = new Map(rows.map((row, index) => [row.id, index]))
    const targets: { row: Row<ShunyaFeatures, TData>; colId: string; text: string }[] = []
    if (selected.length > 1 && data.length === 1 && data[0]!.length === 1) {
      for (const cell of selected) {
        const index = rowAt.get(cell.row.id)
        if (index != null) targets.push({ row: rows[index]!, colId: cell.column.id, text: data[0]![0]! })
      }
    } else {
      const anchor = selected[0] ? { rowId: selected[0].row.id, colId: selected[0].column.id } : focusRef.current
      const r = anchor ? rowAt.get(anchor.rowId) : undefined
      const c = anchor ? columnIds.indexOf(anchor.colId) : -1
      if (r == null || c < 0) return false
      data.forEach((line, i) => {
        const row = rows[r + i]
        if (!row) return
        line.forEach((value, j) => {
          const colId = columnIds[c + j]
          if (colId) targets.push({ row, colId, text: value })
        })
      })
    }
    const batch: CellChange[] = []
    for (const target of targets) {
      if (!canEditCell(target.row, target.colId)) continue
      const meta = columnMeta<TData>(tableRef.current.getColumn(target.colId)!)!
      const raw = processCellFromClipboard
        ? processCellFromClipboard({
            value: target.text,
            node: toRowNode(target.row),
            column: columnRef(target.colId, meta.colDef),
            colDef: meta.colDef,
            api,
            context,
          })
        : target.text
      writeCell(target.row, target.colId, parseIncoming(target.row, target.colId, raw), 'paste', batch)
    }
    pushUndo(batch)
    flash(batch.map((change) => `${change.rowId}_${change.colId}`), [])
    return true
  }

  return {
    copyCells,
    copyRows,
    copy,
    clearCells,
    cut,
    paste,
    targetCells,
  }
}
