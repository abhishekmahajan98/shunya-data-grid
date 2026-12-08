import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { Row, RowData } from '@tanstack/react-table'
import {
  applyCellWrite,
  columnMeta,
  isEditable,
  type CellProbe,
  type CellValueCommit,
  type ColDef,
} from '../core/columnDefs'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { toRowNode } from '../core/rowNode'
import type { CellChangeSource, CellPosition, ShunyaGridApi } from '../core/api'
import { typedStart } from './CellEditors'
import {
  columnRef,
  defaultEditor,
  findRow,
  isInternalColumn,
  rowDataOf,
  type CellChange,
  type EditSession,
} from '../grid/gridHelpers'
import type { ShunyaDataGridProps } from '../grid/ShunyaDataGrid'

type Ref<T> = { current: T }
type FocusCell = { rowId: string; colId: string } | null

export type EditingContext<TData extends RowData> = Pick<
  ShunyaDataGridProps<TData>,
  | 'context'
  | 'readOnlyEdit'
  | 'onCellEditRequest'
  | 'onCellValueChanged'
  | 'onCellEditingStarted'
  | 'onCellEditingStopped'
  | 'undoRedoCellEditing'
  | 'enterNavigatesVerticallyAfterEdit'
> & {
  api: ShunyaGridApi<TData>
  tableRef: Ref<ShunyaTable<TData>>
  rootRef: Ref<HTMLDivElement | null>
  editingRef: Ref<EditSession | null>
  setEditing: (next: EditSession | null) => void
  focusRef: Ref<FocusCell>
  setFocusCell: (next: FocusCell) => void
  /** The open editor's value. */
  draft: Ref<unknown>
  undoStack: Ref<CellChange[][]>
  redoStack: Ref<CellChange[][]>
  commitRef: Ref<CellValueCommit<TData> | undefined>
  /** The grid's newest copy of a row, which can be newer than what is drawn. */
  latest: (data: TData | undefined) => TData | undefined
  /** Puts an edited copy in place of a row. */
  replaceRow: (old: TData, next: TData) => void
  probeOf: (row: Row<ShunyaFeatures, TData>, colId: string, def: ColDef<TData>) => CellProbe<TData>
}

/** Editing, writing cells, and undo. Built on each render. */
export function createEditing<TData extends RowData>({
  context,
  readOnlyEdit,
  onCellEditRequest,
  onCellValueChanged,
  onCellEditingStarted,
  onCellEditingStopped,
  undoRedoCellEditing,
  enterNavigatesVerticallyAfterEdit,
  api,
  tableRef,
  rootRef,
  editingRef,
  setEditing,
  focusRef,
  setFocusCell,
  draft,
  undoStack,
  redoStack,
  commitRef,
  latest,
  replaceRow,
  probeOf,
}: EditingContext<TData>) {
  /** A cell's value in the row's newest copy. */
  function valueOf(row: Row<ShunyaFeatures, TData>, colId: string) {
    const data = latest(rowDataOf(row))
    const accessor = tableRef.current.getColumn(colId)?.accessorFn
    return accessor && data !== undefined ? accessor(data, row.index) : row.getValue(colId)
  }
  function canEditCell(row: Row<ShunyaFeatures, TData> | undefined, colId: string) {
    if (!row || row.getIsGrouped()) return false
    const column = tableRef.current.getColumn(colId)
    const meta = column ? columnMeta<TData>(column) : undefined
    return meta ? isEditable(meta.colDef, probeOf(row, colId, meta.colDef)) : false
  }
  /** An edited or pasted value as the column stores it: `valueParser`, or text read for the data type. */
  function parseIncoming(row: Row<ShunyaFeatures, TData>, colId: string, raw: unknown) {
    const column = tableRef.current.getColumn(colId)
    const meta = column ? columnMeta<TData>(column) : undefined
    if (!meta) return raw
    const def = meta.colDef
    if (def.valueParser) {
      return def.valueParser({
        oldValue: row.getValue(colId),
        newValue: raw,
        data: rowDataOf(row),
        node: toRowNode(row),
        colDef: def,
        column: columnRef(colId, def),
        api,
        context,
      })
    }
    return typeof raw === 'string' ? meta.parseText(raw, rowDataOf(row)) : raw
  }

  /** The one path that writes a cell. Returns true when the row changed. */
  function writeCell(
    row: Row<ShunyaFeatures, TData>,
    colId: string,
    newValue: unknown,
    source: CellChangeSource,
    batch?: CellChange[],
  ) {
    const data = latest(rowDataOf(row))
    const column = tableRef.current.getColumn(colId)
    const meta = column ? columnMeta<TData>(column) : undefined
    if (data === undefined || !meta) return false
    const def = meta.colDef
    const oldValue = valueOf(row, colId)
    if (Object.is(oldValue, newValue)) return false
    const node = toRowNode(row)
    node.data = data
    const rowIndex = node.rowIndex ?? row.index
    if (readOnlyEdit) {
      onCellEditRequest?.({
        type: 'cellEditRequest',
        data,
        node,
        colId,
        field: def.field,
        rowIndex,
        oldValue,
        newValue,
        source,
        api,
      })
      return false
    }
    const result = applyCellWrite({ data, field: def.field, oldValue, newValue, colDef: def })
    if (!result.changed) return false
    replaceRow(data, result.data)
    node.data = result.data
    batch?.push({ rowId: row.id, colId, oldValue, newValue })
    onCellValueChanged?.({
      type: 'cellValueChanged',
      data: result.data,
      field: def.field,
      colId,
      oldValue,
      newValue,
      rowIndex,
      node,
      source,
      api,
    })
    return true
  }
  const undoLimit = readOnlyEdit ? 0 : undoRedoCellEditing === true ? 10 : Number(undoRedoCellEditing) || 0
  function pushUndo(batch: CellChange[]) {
    if (undoLimit <= 0 || batch.length === 0) return
    undoStack.current.push(batch)
    while (undoStack.current.length > undoLimit) undoStack.current.shift()
    redoStack.current = []
  }
  function replay(from: { current: CellChange[][] }, to: { current: CellChange[][] }, undo: boolean) {
    if (undoLimit <= 0) return
    if (editingRef.current) stopEdit(false, false)
    const batch = from.current.pop()
    if (!batch) return
    const changes = undo ? [...batch].reverse() : batch
    for (const change of changes) {
      const row = findRow(tableRef.current, change.rowId)
      if (row) writeCell(row, change.colId, undo ? change.oldValue : change.newValue, undo ? 'undo' : 'redo')
    }
    to.current.push(batch)
  }
  commitRef.current = ({ row, colId, newValue, source }) => {
    const batch: CellChange[] = []
    writeCell(row, colId, newValue, source, batch)
    if (source !== 'api') pushUndo(batch)
  }

  /** The editor, its props, and whether it opens in a panel, for one cell. */
  function editorFor(row: Row<ShunyaFeatures, TData>, colId: string) {
    const column = tableRef.current.getColumn(colId)!
    const meta = columnMeta<TData>(column)!
    const def = meta.colDef
    const probe = probeOf(row, colId, def)
    const editor = def.cellEditor ?? defaultEditor(meta.base)
    return {
      editor,
      probe,
      meta,
      extra: typeof def.cellEditorParams === 'function' ? def.cellEditorParams(probe) : def.cellEditorParams,
      popup: def.cellEditorPopup ?? editor === 'largeText',
      position: def.cellEditorPopupPosition ?? 'over',
    }
  }

  function startEdit(row: Row<ShunyaFeatures, TData>, colId: string, key: string | null) {
    if (editingRef.current) stopEdit(false, false)
    if (!canEditCell(row, colId)) return
    const value = row.getValue(colId)
    const typed = typedStart(key)
    const editor = editorFor(row, colId).editor
    const typeable = editor === 'text' || editor === 'largeText' || editor === 'number'
    draft.current = typed != null && typeable ? typed : value
    setEditing({ rowId: row.id, colId, key })
    setFocusCell({ rowId: row.id, colId })
    const node = toRowNode(row)
    onCellEditingStarted?.({
      type: 'cellEditingStarted',
      rowIndex: node.rowIndex ?? row.index,
      colId,
      data: node.data,
      node,
      value,
      api,
    })
  }

  function stopEdit(cancel: boolean, refocus: boolean) {
    const session = editingRef.current
    if (!session) return
    setEditing(null)
    const row = findRow(tableRef.current, session.rowId)
    const value = draft.current
    if (refocus) rootRef.current?.focus({ preventScroll: true })
    if (!row) return
    const { colId } = session
    const batch: CellChange[] = []
    const oldValue = valueOf(row, colId)
    let newValue = oldValue
    let changed = false
    if (!cancel && !Object.is(value, oldValue)) {
      newValue = parseIncoming(row, colId, value)
      changed = writeCell(row, colId, newValue, 'edit', batch)
    }
    const node = toRowNode(row)
    node.data = latest(node.data)
    onCellEditingStopped?.({
      type: 'cellEditingStopped',
      rowIndex: node.rowIndex ?? row.index,
      colId,
      data: node.data,
      node,
      value: valueOf(row, colId),
      oldValue,
      newValue,
      valueChanged: changed,
      api,
    })
    pushUndo(batch)
  }

  /** The data rows in display order, and the columns people can reach, left to right. */
  function cellGrid() {
    const rows = tableRef.current.getRowsInDisplayOrder().filter((row) => !row.getIsGrouped())
    const columnIds = tableRef.current
      .getVisibleLeafColumns()
      .map((column) => column.id)
      .filter((id) => !isInternalColumn(id))
    return { rows, columnIds }
  }
  function nextEditableCell(rowId: string, colId: string, backwards: boolean) {
    const { rows, columnIds } = cellGrid()
    let r = rows.findIndex((row) => row.id === rowId)
    let c = columnIds.indexOf(colId)
    if (r < 0 || c < 0) return null
    const step = backwards ? -1 : 1
    for (;;) {
      c += step
      if (c < 0 || c >= columnIds.length) {
        r += step
        if (r < 0 || r >= rows.length) return null
        c = backwards ? columnIds.length - 1 : 0
      }
      if (canEditCell(rows[r], columnIds[c]!)) return { row: rows[r]!, colId: columnIds[c]! }
    }
  }
  function onEditorKey(event: ReactKeyboardEvent, colId: string) {
    const session = editingRef.current
    if (!session) return
    if (event.key === 'Escape') {
      event.preventDefault()
      stopEdit(true, true)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      stopEdit(false, true)
      if (!enterNavigatesVerticallyAfterEdit) return
      const { rows } = cellGrid()
      const below = rows[rows.findIndex((row) => row.id === session.rowId) + 1]
      if (below) setFocusCell({ rowId: below.id, colId })
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      const next = nextEditableCell(session.rowId, colId, event.shiftKey)
      if (!next) {
        stopEdit(false, true)
        return
      }
      stopEdit(false, false)
      startEdit(next.row, next.colId, null)
    }
  }

  function focusedPosition(): CellPosition | null {
    const cell = focusRef.current
    const row = cell ? findRow(tableRef.current, cell.rowId) : undefined
    if (!cell || !row) return null
    return { rowIndex: row.getDisplayIndex(), colId: cell.colId }
  }

  return {
    canEditCell,
    parseIncoming,
    writeCell,
    undoLimit,
    pushUndo,
    replay,
    editorFor,
    startEdit,
    stopEdit,
    cellGrid,
    onEditorKey,
    focusedPosition,
  }
}

export type Editing<TData extends RowData> = ReturnType<typeof createEditing<TData>>
