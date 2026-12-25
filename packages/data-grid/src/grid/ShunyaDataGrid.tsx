/// <reference path="../css.d.ts" />
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import baseCss from '../theme/styles.css?inline'
import type { Row, RowData } from '@tanstack/react-table'
import {
  classNameOf,
  createColumns,
  resolveDataTypes,
  type AggFunc,
  type CellProbe,
  type CellRuntime,
  type CellValueCommit,
  type ColDef,
  type RowClassParams,
  type ColumnInput,
  type RowClickedEvent,
} from '../core/columnDefs'
import { useShunyaDataGrid } from '../core/table'
import type { ShunyaFeatures } from '../core/features'
import { toRowNode } from '../core/rowNode'
import {
  type CellChangeSource,
  type CellEditingStartedEvent,
  type CellEditingStoppedEvent,
  type RowGroupOpenedEvent,
  type ColumnStateChangedEvent,
  type FilterChangedEvent,
  type GridReadyEvent,
  type PageChangeEvent,
  type RowNode,
  type RowSelectedEvent,
  type RowSelectionOptions,
  type SelectionChangedEvent,
  type SelectionSource,
  type ShunyaGridApi,
  type SortChangedEvent,
} from '../core/api'
import {
  AUTO_GROUP_COLUMN_ID,
  createAutoGroupColumn,
} from '../grouping/AutoGroupColumn'
import { createSelectionColumn, type SelectionHandlers } from '../selection/SelectionColumn'
import { themePrakash, themeStyle, type Theme } from '../theme/theme'
import { createGridApi } from './gridApi'
import { createEditing } from '../editing/editing'
import { GridFooter } from './GridFooter'
import { ColumnCols, GridHeader } from './GridHeader'
import { GrandTotal, TotalCells } from './TotalRows'
import { useColumnFit } from './useColumnFit'
import { useColumnGroups } from './useColumnGroups'
import { useColumnStateEvents } from './useColumnStateEvents'
import { useGrouping } from '../grouping/useGrouping'
import { useRowSelection } from '../selection/useRowSelection'
import {
  CellContextMenu,
  defaultContextMenu,
  type ContextMenuEntry,
  type OpenMenu,
} from '../menus/CellContextMenu'
import { lightCell } from './flash'
import { GridRow, type RowContext } from './GridRow'
import {
  createClipboard,
  selectedDataRows,
} from '../clipboard/gridClipboard'
import {
  findRow,
  isInternalColumn,
  isTypingKey,
  pinningWith,
  pressedInsideControl,
  rowDataOf,
  arrowSteps,
  useChangeEvent,
  withGroupTotals,
  type EditSession,
  type GridActions,
} from './gridHelpers'
import { selectionMap } from '../selection/rowSelection'

// shortcut: ?inline lets this repo's site compile the source. build.mjs embeds the same string for publish.
if (typeof document !== 'undefined') {
  const current = document.head.querySelector('style[data-shunya-data-grid]')
  if (current) current.textContent = baseCss
  else {
    const style = document.createElement('style')
    style.dataset.shunyaDataGrid = ''
    style.textContent = baseCss
    document.head.insertBefore(style, document.head.firstChild)
  }
}

/** How copied cells are joined. A tab between cells and a new line between rows, unless set. */
export type ClipboardOptions = {
  /** Between cells on the same row. Default a tab. */
  columnSeparator?: string
  /** Between rows. Default a new line. */
  rowSeparator?: string
}

/** Fired after a cell is written. The row object already has the new value when `field` is set. */
export type CellValueChangedEvent<TData> = {
  type: 'cellValueChanged'
  data: TData | undefined
  field: string | undefined
  colId: string
  oldValue: unknown
  newValue: unknown
  rowIndex: number
  node: RowNode<TData>
  source: CellChangeSource
  api: ShunyaGridApi<TData>
}

/** A cell on its way to or from the clipboard. */
export type ClipboardCellParams<TData> = {
  value: unknown
  node: RowNode<TData>
  column: { id: string; field?: string }
  colDef: ColDef<TData>
  api: ShunyaGridApi<TData>
  context: unknown
}

export type ShunyaDataGridProps<TData extends RowData> = {
  /** Edits change the grid's copy of a row, never these objects. A new array replaces that copy. */
  rowData: TData[]
  columnDefs: ColumnInput<TData>[]
  defaultColDef?: Partial<ColDef<TData>>
  /** Named aggregations. A column uses one with `aggFunc: 'name'`. */
  aggFuncs?: Record<string, AggFunc>
  /** One row of each column's `aggFunc` across every row, above or below the rows. It stays put while they scroll. */
  grandTotalRow?: 'pinnedTop' | 'pinnedBottom'
  /**
   * A total row inside each open group, at the top or bottom of that group.
   * A function can return a position for some groups and nothing for the rest.
   * A group with a total row leaves its own row blank.
   */
  groupTotalRow?:
    | 'top'
    | 'bottom'
    | ((params: { key: unknown; level: number }) => 'top' | 'bottom' | undefined)
  /** Replaces the word Total. The grand total is `level` -1. */
  totalValueGetter?: (params: { level: number; value: unknown }) => string
  /** The id for a row. Omit it and the id is the row's index in `rowData`. */
  getRowId?: (params: { data: TData }) => string
  rowSelection?: RowSelectionOptions<TData>
  /**
   * The selected row ids. Pass this, and update it from `onSelectionChanged`, to own the selection.
   * Leave it off and the grid keeps the selection.
   */
  selectedRowIds?: readonly string[]
  /** Covers the grid until the next rows arrive. */
  loading?: boolean
  /** Drawn in place of the Shunya mark while `loading` is set. */
  loadingOverlay?: ReactNode
  /** `themePrakash` unless set. Build your own with `createTheme` or `theme.withParams`. */
  theme?: Theme
  /** Page controls. Off until set. */
  pagination?: boolean
  /** Rows on each page, and the size selected at the start. Defaults to 10. */
  pageSize?: number
  /** Sizes in the page-size list. Defaults to 10, 20, 50, and 100. The current `pageSize` is included if it is missing. */
  pageSizeOptions?: readonly number[]
  /**
   * How grouped rows show. `singleColumn`, the default, puts every level in one group column.
   * `multipleColumns` gives each level a column. `groupRows` draws each group as a row across the grid.
   */
  groupDisplayType?: 'singleColumn' | 'multipleColumns' | 'groupRows'
  /**
   * The group column: `headerName`, `width`, `minWidth`, `maxWidth`, `resizable`, `pinned`,
   * `field` to show on data rows, and `suppressCount`.
   */
  autoGroupColumnDef?: Partial<ColDef<TData>>
  /** How many levels of groups start open. -1 opens all of them. Defaults to 0. */
  groupDefaultExpanded?: number
  /** Decides whether each group starts open. Wins over `groupDefaultExpanded`. */
  isGroupOpenByDefault?: (params: { key: unknown; level: number; field: string | undefined; rowNode: RowNode<TData> }) => boolean
  /** For `groupRows`: `suppressCount` hides the row count. */
  groupRowRendererParams?: { suppressCount?: boolean }
  onRowGroupOpened?: (event: RowGroupOpenedEvent<TData>) => void
  /** Height of the grid. A number is pixels. A string is a CSS length, such as '40vh'. The header stays put and the rows scroll. Omit it and the grid grows with the rows. */
  height?: number | string
  /** Draw every row. A grid with `height` otherwise draws only the rows in view. */
  suppressRowVirtualization?: boolean
  /**
   * Select cells. Omit it, or pass `false`, and cells are not selected.
   * `true` also drags a rectangle. `{ range: false }` selects one cell.
   */
  cellSelection?: boolean | { range?: boolean }
  /**
   * The right-click menu. Omit it for Copy cell, Copy cell with headers, Copy row, and Copy row with headers.
   * Pass a list and that list is the whole menu: include those names to keep them.
   */
  contextMenuItems?: readonly ContextMenuEntry<TData>[]
  /** Separators for copied and pasted cells. */
  clipboard?: ClipboardOptions
  /** Ctrl+C adds a line of column names. */
  copyHeadersToClipboard?: boolean
  suppressClipboardPaste?: boolean
  suppressCutToClipboard?: boolean
  /** The text copied for one cell. Defaults to the shown value. */
  processCellForClipboard?: (params: ClipboardCellParams<TData>) => string
  /** The value pasted into one cell. Runs before `parse`. */
  processCellFromClipboard?: (params: ClipboardCellParams<TData>) => unknown
  /** One click opens an editor. A double-click opens it until this is set. A column's `singleClickEdit` wins. */
  singleClickEdit?: boolean
  /** Clicks open no editor. Enter, F2, typing, and the api still do. */
  suppressClickEdit?: boolean
  onCellEditingStarted?: (event: CellEditingStartedEvent<TData>) => void
  onCellEditingStopped?: (event: CellEditingStoppedEvent<TData>) => void
  /** Passed to every custom cell as `context`. */
  context?: unknown
  /** Inline style per row. An object, or a function of the row. */
  rowStyle?: CSSProperties | ((params: RowClassParams<TData>) => CSSProperties | null | undefined)
  /** A class name per row. A string, or a function of the row. */
  rowClass?: string | ((params: RowClassParams<TData>) => string | null | undefined)
  /** Shown in place of the rows when there are none to show. Defaults to `No rows to show`. */
  noRowsMessage?: ReactNode
  /** Fired when an edit is kept. `data` is the grid's updated copy of the row. */
  onCellValueChanged?: (event: CellValueChangedEvent<TData>) => void
  onRowClicked?: (event: RowClickedEvent<TData>) => void
  onRowDoubleClicked?: (event: RowClickedEvent<TData>) => void
  onRowSelected?: (event: RowSelectedEvent<TData>) => void
  onSelectionChanged?: (event: SelectionChangedEvent<TData>) => void
  onSortChanged?: (event: SortChangedEvent<TData>) => void
  onFilterChanged?: (event: FilterChangedEvent<TData>) => void
  /** Fires when the page changes, and only while `pagination` is on. */
  onPageChange?: (event: PageChangeEvent<TData>) => void
  /**
   * A column's width, order, visibility, pin, sort, grouping, or `aggFunc` changed.
   * Save `state` to keep a user's layout. Fires with `source: 'flex'` when the grid fits flex columns to its width.
   */
  onColumnStateChanged?: (event: ColumnStateChangedEvent<TData>) => void
  onGridReady?: (event: GridReadyEvent<TData>) => void
}

/** A zero. The ring turns while the grid is loading. */
function ShunyaLoader() {
  return (
    <span className="st-loader" role="status" aria-label="Loading">
      <svg className="st-loader-mark" viewBox="0 0 32 32" aria-hidden="true">
        <circle className="st-loader-track" cx="16" cy="16" r="11" />
        <circle className="st-loader-zero" cx="16" cy="16" r="11" />
      </svg>
    </span>
  )
}

/**
 * The data grid an app renders. Row selection is off until `rowSelection` is set.
 * The grid highlights selected rows. `rowSelection.checkboxes` adds a checkbox column.
 */
export function ShunyaDataGrid<TData extends RowData>({
  rowData,
  columnDefs,
  defaultColDef,
  aggFuncs,
  grandTotalRow,
  groupTotalRow,
  totalValueGetter,
  getRowId,
  rowSelection,
  selectedRowIds,
  loading = false,
  loadingOverlay,
  theme = themePrakash,
  pagination = false,
  pageSize = 10,
  pageSizeOptions,
  groupDisplayType = 'singleColumn',
  autoGroupColumnDef,
  groupDefaultExpanded = 0,
  isGroupOpenByDefault,
  groupRowRendererParams,
  onRowGroupOpened,
  height,
  suppressRowVirtualization = false,
  cellSelection = false,
  contextMenuItems,
  clipboard,
  copyHeadersToClipboard = false,
  suppressClipboardPaste = false,
  suppressCutToClipboard = false,
  processCellForClipboard,
  processCellFromClipboard,
  singleClickEdit = false,
  suppressClickEdit = false,
  onCellEditingStarted,
  onCellEditingStopped,
  context,
  rowStyle,
  rowClass,
  noRowsMessage = 'No rows to show',
  onCellValueChanged,
  onRowClicked,
  onRowDoubleClicked,
  onRowSelected,
  onSelectionChanged,
  onSortChanged,
  onFilterChanged,
  onPageChange,
  onColumnStateChanged,
  onGridReady,
}: ShunyaDataGridProps<TData>) {
  const selectCells = cellSelection === true || typeof cellSelection === 'object'
  const rangeCells = selectCells && (cellSelection === true || cellSelection.range !== false)
  const [menu, setMenu] = useState<OpenMenu<TData> | null>(null)
  const [editing, setEditingState] = useState<EditSession | null>(null)
  const editingRef = useRef<EditSession | null>(null)
  function setEditing(next: EditSession | null) {
    editingRef.current = next
    setEditingState(next)
  }
  // The open editor's value.
  const draft = useRef<unknown>(undefined)
  const [focusCell, setFocusCellState] = useState<{ rowId: string; colId: string } | null>(null)
  const focusRef = useRef(focusCell)
  function setFocusCell(next: { rowId: string; colId: string } | null) {
    focusRef.current = next
    setFocusCellState(next)
  }
  // The grid's own copy of rowData. An edit puts an updated copy of its row in place; new rowData replaces it all.
  const [owned, setOwned] = useState({ from: rowData, rows: rowData })
  if (owned.from !== rowData) setOwned({ from: rowData, rows: rowData })
  const gridRows = owned.from === rowData ? owned.rows : rowData
  // Each edited row object, mapped to the copy that replaced it.
  const newer = useRef(new WeakMap<object, TData>())
  function latest(data: TData | undefined) {
    let current = data
    while (current != null && newer.current.has(current as object)) current = newer.current.get(current as object)
    return current
  }
  function replaceRow(old: TData, next: TData) {
    newer.current.set(old as object, next)
    setOwned((state) => ({ ...state, rows: state.rows.map((row) => (row === old ? next : row)) }))
  }
  const skipFlash = useRef(false)
  function refresh(params?: { suppressFlash?: boolean }) {
    if (params?.suppressFlash) skipFlash.current = true
    setOwned((state) => ({ ...state, rows: [...state.rows] }))
  }
  function flashCells(params?: Parameters<ShunyaGridApi<TData>['flashCells']>[0]) {
    const root = rootRef.current
    if (!root) return
    const rowIds = params?.rowNodes ? new Set(params.rowNodes.map((node) => node.id)) : null
    const colIds = params?.columns ? new Set(params.columns) : null
    for (const tr of root.querySelectorAll<HTMLElement>('tbody tr[data-row]')) {
      if (rowIds && !rowIds.has(tr.dataset.row!)) continue
      for (const td of tr.querySelectorAll<HTMLElement>(':scope > td[data-col]')) {
        if (colIds && !colIds.has(td.dataset.col!)) continue
        if (isInternalColumn(td.dataset.col!)) continue
        lightCell(td, params?.flashDuration, params?.fadeDuration)
      }
    }
  }
  const [copied, setCopied] = useState<{ cells: ReadonlySet<string>; rows: ReadonlySet<string> } | null>(null)
  const flashTimer = useRef(0)
  // Joined into a string so new row data only rebuilds columns when a type changes.
  const dataTypesKey = resolveDataTypes(columnDefs, defaultColDef, rowData).join('\0')
  const commitRef = useRef<CellValueCommit<TData> | undefined>(undefined)
  const cellRuntime = useRef<CellRuntime<TData>>({ context })
  const [aggSet, setAggSet] = useState<Record<string, ColDef<TData>['aggFunc'] | null>>({})
  const prepared = useMemo(
    () =>
      createColumns(
        columnDefs,
        defaultColDef,
        dataTypesKey.split('\0'),
        aggFuncs,
        commitRef,
        cellRuntime,
        aggSet,
      ),
    [columnDefs, defaultColDef, dataTypesKey, aggFuncs, aggSet],
  )
  const checkboxes = rowSelection?.checkboxes === true
  const selectionHandlers = useRef<SelectionHandlers<TData>>({
    header: () => null,
    toggle: () => {},
    group: () => null,
  })
  // The grouped columns, mirrored from the grid so `multipleColumns` can build a column for each.
  const [groupedIds, setGroupedIds] = useState(prepared.grouping)
  const groupedKey = groupDisplayType === 'multipleColumns' ? groupedIds.join('\0') : ''
  const columns = useMemo(
    () => [
      ...(checkboxes ? [createSelectionColumn(selectionHandlers)] : []),
      ...(groupDisplayType === 'multipleColumns'
        ? groupedIds.map((id) => createAutoGroupColumn<TData>(autoGroupColumnDef, id))
        : [createAutoGroupColumn<TData>(autoGroupColumnDef)]),
      ...prepared.columns,
    ],
    [prepared.columns, checkboxes, groupDisplayType, groupedKey, autoGroupColumnDef],
  )

  const autoPinned = autoGroupColumnDef?.pinned
  const dataGrid = useShunyaDataGrid(
    {
      columns,
      data: gridRows,
      autoResetExpanded: false,
      // Without pagination every row is on the one page.
      manualPagination: !pagination,
      getRowId: (row, index) => (getRowId ? String(getRowId({ data: row })) : String(index)),
      enableRowSelection: !rowSelection
        ? false
        : rowSelection.isRowSelectable
          ? (row) => rowSelection.isRowSelectable!({ data: rowDataOf(row) })
          : true,
      enableMultiRowSelection: rowSelection?.mode === 'multi',
      enableCellRangeSelection: rangeCells,
      enableCellSelectionDrag: rangeCells,
      // groupSelects: 'self' — a selected row does not pull in its children
      enableSubRowSelection: false,
      initialState: {
        pagination: {
          pageIndex: 0,
          pageSize,
        },
        columnVisibility: {
          ...prepared.columnVisibility,
          ...(prepared.grouping.length === 0 || groupDisplayType !== 'singleColumn'
            ? { [AUTO_GROUP_COLUMN_ID]: false }
            : {}),
        },
        columnPinning: pinningWith(
          {
            start: [...(autoPinned === 'left' ? [AUTO_GROUP_COLUMN_ID] : []), ...prepared.columnPinning.start],
            end: [...prepared.columnPinning.end, ...(autoPinned === 'right' ? [AUTO_GROUP_COLUMN_ID] : [])],
          },
          checkboxes,
        ),
        grouping: prepared.grouping,
        sorting: prepared.sorting,
        ...(selectedRowIds != null ? { rowSelection: selectionMap(selectedRowIds) } : {}),
      },
    },
    (state) => state,
  )

  const tableRef = useRef(dataGrid)
  tableRef.current = dataGrid
  const preparedRef = useRef(prepared)
  preparedRef.current = prepared
  const { openGroups, setOpenGroups, openGroupsRef, groupSource, userHidden } = useColumnGroups(
    prepared,
    dataGrid,
    tableRef,
  )
  const rowSelectionRef = useRef(rowSelection)
  rowSelectionRef.current = rowSelection
  const sourceRef = useRef<SelectionSource>('api')
  // Set while applyColumnState or resetColumnState is changing columns.
  const columnSource = useRef<'api' | null>(null)
  function markColumnsFromApi() {
    columnSource.current = 'api'
    window.setTimeout(() => {
      columnSource.current = null
    }, 0)
  }

  // A dragged column leaves this set of flex shares and keeps the width it was given.
  const flexOff = useRef(new Set<string>())
  // Flex set by applyColumnState, ahead of the column defs.
  const flexSet = useRef<Record<string, number>>({})
  const actions = useRef<GridActions<TData>>(null!)
  const api = useMemo<ShunyaGridApi<TData>>(
    () =>
      createGridApi({
        tableRef,
        preparedRef,
        rowSelectionRef,
        sourceRef,
        openGroupsRef,
        groupSource,
        setOpenGroups,
        markColumnsFromApi,
        flexOff,
        flexSet,
        userHidden,
        setAggSet,
        actions,
        editingRef,
        refresh,
        flashCells,
      }),
    [],
  )

  cellRuntime.current = {
    api,
    context,
  }
  useEffect(() => {
    if (tableRef.current.state.pagination.pageSize !== pageSize) tableRef.current.setPageSize(pageSize)
  }, [pageSize])
  const warnedDuplicateId = useRef(false)
  useEffect(() => {
    if (!getRowId || warnedDuplicateId.current) return
    const seen = new Set<string>()
    for (const row of gridRows) {
      const id = String(getRowId({ data: row }))
      if (seen.has(id)) {
        warnedDuplicateId.current = true
        console.warn(`Duplicate row id '${id}'. getRowId must return a unique id for each row.`)
        return
      }
      seen.add(id)
    }
  }, [getRowId, gridRows])
  useChangeEvent(dataGrid.state.sorting, () => onSortChanged?.({ type: 'sortChanged', api }))
  useChangeEvent(dataGrid.state.columnFilters, () => onFilterChanged?.({ type: 'filterChanged', api }))
  useChangeEvent(
    pagination ? `${dataGrid.state.pagination.pageIndex}:${dataGrid.state.pagination.pageSize}` : '',
    () => onPageChange?.({ ...api.page(), api }),
  )

  useColumnStateEvents({
    api,
    dataGrid,
    prepared,
    openGroups,
    groupSource,
    columnSource,
    markColumnsFromApi,
    onColumnStateChanged,
  })

  const ready = useRef(false)
  useEffect(() => {
    if (ready.current) return
    ready.current = true
    onGridReady?.({ type: 'gridReady', api })
  }, [api, onGridReady])

  const { selectFromClick } = useRowSelection({
    dataGrid,
    tableRef,
    api,
    rowSelection,
    rowSelectionRef,
    selectedRowIds,
    sourceRef,
    selectionHandlers,
    onRowSelected,
    onSelectionChanged,
  })

  const rootRef = useRef<HTMLDivElement>(null)
  // 0 idle, 1 button down, 2 the pointer reached another cell. A drag still clicks the row.
  const cellGesture = useRef(0)
  useEffect(() => () => window.clearTimeout(flashTimer.current), [])
  function flash(cells: string[], rows: string[]) {
    window.clearTimeout(flashTimer.current)
    setCopied(null)
    flashTimer.current = window.setTimeout(() => {
      setCopied({ cells: new Set(cells), rows: new Set(rows) })
      flashTimer.current = window.setTimeout(() => setCopied(null), 700)
    }, 0)
  }
  const columnSeparator = clipboard?.columnSeparator ?? '\t'
  const rowSeparator = clipboard?.rowSeparator ?? '\n'
  const groupedHeaders = dataGrid.state.grouping.length > 0

  function probeOf(row: Row<ShunyaFeatures, TData>, colId: string, def: ColDef<TData>): CellProbe<TData> {
    return { value: row.getValue(colId), data: rowDataOf(row), node: toRowNode(row), colDef: def, api, context }
  }
  function rowLook(row: Row<ShunyaFeatures, TData>) {
    const rowIndex = row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index
    const params =
      typeof rowStyle === 'function' || typeof rowClass === 'function'
        ? { data: rowDataOf(row), node: toRowNode(row), rowIndex, api, context }
        : null
    const style: CSSProperties = {
      ...(typeof rowStyle === 'function' ? params && rowStyle(params) : rowStyle),
    }
    const className = classNameOf(rowClass, params)
    const paint: CSSProperties = {
      ...(style.background != null ? { background: style.background } : null),
      ...(style.backgroundColor != null ? { backgroundColor: style.backgroundColor } : null),
    }
    return { className, style, paint }
  }
  const {
    canEditCell,
    parseIncoming,
    writeCell,
    editorFor,
    startEdit,
    stopEdit,
    cellGrid,
    onEditorKey,
    focusedPosition,
  } = createEditing({
    context,
    onCellValueChanged,
    onCellEditingStarted,
    onCellEditingStopped,
    api,
    tableRef,
    rootRef,
    editingRef,
    setEditing,
    focusRef,
    setFocusCell,
    draft,
    commitRef,
    latest,
    replaceRow,
    probeOf,
  })

  const {
    copyCells,
    copyRows,
    copy,
    clearCells,
    cut,
    paste,
    targetCells,
  } = createClipboard({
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
    writeCell,
  })

  actions.current = {
    focusedPosition,
    focus: (cell) => setFocusCell(cell),
    startEdit,
    stopEdit,
    copy: (params) => {
      copy(params)
    },
    cut: () => {
      cut()
    },
    paste: (text) => {
      paste(text)
    },
  }

  /** Moves the focused cell within this page and scrolls it into view. With no focused cell, focuses the first. */
  function moveFocus([down, right]: readonly [number, number]) {
    const rows = tableRef.current.getRowModel().rows.filter((item) => !item.getIsGrouped())
    const { columnIds } = cellGrid()
    const focus = focusRef.current
    if (!focus) {
      if (rows[0] && columnIds[0]) setFocusCell({ rowId: rows[0].id, colId: columnIds[0] })
      return
    }
    const r = rows.findIndex((item) => item.id === focus.rowId)
    const c = columnIds.indexOf(focus.colId)
    const next = r < 0 ? undefined : rows[r + down]
    const colId = c < 0 ? undefined : columnIds[c + right]
    if (!next || !colId) return
    setFocusCell({ rowId: next.id, colId })
    const td = rootRef.current?.querySelector<HTMLElement>(`td[data-cell="${CSS.escape(`${next.id}_${colId}`)}"]`)
    if (td) td.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    else if (virtual) virtualizer.scrollToIndex(centerRows.indexOf(next))
  }
  function onRootKeyDown(event: ReactKeyboardEvent) {
    if (editingRef.current || pressedInsideControl(event.target)) return
    if (event.metaKey || event.ctrlKey) {
      const key = event.key.toLowerCase()
      if (key === 'c' && copy(undefined)) event.preventDefault()
      else if (key === 'x' && cut()) event.preventDefault()
      return
    }
    const step = arrowSteps[event.key]
    if (step) {
      event.preventDefault()
      moveFocus(step)
      return
    }
    const focus = focusRef.current
    const row = focus ? findRow(tableRef.current, focus.rowId) : undefined
    if (!focus || !row) return
    if (event.key === 'Delete') {
      event.preventDefault()
      clearCells(targetCells(), 'delete')
      return
    }
    if (!canEditCell(row, focus.colId)) return
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault()
      startEdit(row, focus.colId, null)
    } else if (event.key === 'Backspace' || isTypingKey(event)) {
      event.preventDefault()
      startEdit(row, focus.colId, event.key)
    }
  }
  const { scrollRef, headRef, footRef, syncRef } = useColumnFit({
    dataGrid,
    tableRef,
    prepared,
    flexOff,
    flexSet,
    height,
  })
  const [rowPx, setRowPx] = useState(42)

  useGrouping({
    dataGrid,
    tableRef,
    api,
    groupDisplayType,
    groupedIds,
    setGroupedIds,
    groupedKey,
    autoPinned,
    groupDefaultExpanded,
    isGroupOpenByDefault,
    onRowGroupOpened,
  })

  const filterState = dataGrid.state.columnFilters
  const lastFilters = useRef(filterState)
  // A value a filter changed, such as a group total, does not flash.
  const flashOff = skipFlash.current || lastFilters.current !== filterState
  useLayoutEffect(() => {
    lastFilters.current = filterState
    skipFlash.current = false
  })
  const showPagePanel = pagination
  // A height grid holds every row. The DOM only draws the ones in view.
  const virtual = height != null && !pagination && !suppressRowVirtualization

  const centerRows = dataGrid.getRowModel().rows
  const virtualizer = useVirtualizer({
    count: virtual ? centerRows.length : 0,
    enabled: virtual,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowPx,
    overscan: 8,
  })
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!virtual || !root) return
    const next = parseFloat(getComputedStyle(root).getPropertyValue('--_st-row-height'))
    if (next > 0) setRowPx((old) => (old === next ? old : next))
  }, [virtual, theme])

  const width = dataGrid.getTotalSize()
  const virtualItems = virtual ? virtualizer.getVirtualItems() : []
  const shownCenter = virtual
    ? virtualItems.flatMap((item) => {
        const row = centerRows[item.index]
        return row ? [row] : []
      })
    : centerRows
  const padTop = virtualItems.length ? virtualItems[0]!.start : 0
  const padBottom = virtualItems.length
    ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
    : 0
  const leafCount = dataGrid.getVisibleLeafColumns().length
  // shortcut: group total rows are skipped while rows are windowed.
  const listed = virtual
    ? shownCenter.map((row) => ({ key: row.id, row }))
    : withGroupTotals(shownCenter, groupTotalRow)
  const leafTotal = dataGrid.getPreGroupedRowModel().rows.length
  const showGrand = grandTotalRow != null && leafTotal > 0
  const grandTop = grandTotalRow === 'pinnedTop'
  const bodyRows = [
    ...(padTop > 0 ? [{ key: 'pad-top', pad: padTop }] : []),
    ...listed,
    ...(padBottom > 0 ? [{ key: 'pad-bottom', pad: padBottom }] : []),
  ]

  // The focused cell carries this id, so assistive tech can follow focus with aria-activedescendant.
  const focusId = `${useId()}focus`
  const rowContext = useRef<RowContext<TData>>(null!)
  rowContext.current = {
    dataGrid,
    groupDisplayType,
    groupRowRendererParams,
    groupTotalRow,
    contextMenuItems,
    onRowClicked,
    onRowDoubleClicked,
    singleClickEdit,
    suppressClickEdit,
    selectCells,
    rangeCells,
    rootRef,
    cellGesture,
    draft,
    copied,
    flashOff,
    ownIds: getRowId != null,
    focusId,
    latest,
    setFocusCell,
    setMenu,
    selectFromClick,
    rowLook,
    probeOf,
    canEditCell,
    startEdit,
    stopEdit,
    editorFor,
    onEditorKey,
    parseIncoming,
  }
  // A new object whenever something every row draws from changes, so the rows draw again.
  const look = useMemo(
    () => ({}),
    [
      columns,
      dataGrid.state.columnSizing,
      dataGrid.state.columnVisibility,
      dataGrid.state.columnOrder,
      dataGrid.state.columnPinning,
      dataGrid.state.grouping,
      rowStyle,
      rowClass,
      context,
      rowSelection,
      groupDisplayType,
      groupRowRendererParams,
      groupTotalRow,
      selectCells,
      rangeCells,
      singleClickEdit,
      suppressClickEdit,
    ],
  )
  function marksOf(row: Row<ShunyaFeatures, TData>) {
    if (!selectCells && !copied) return ''
    const cells = row
      .getVisibleCells()
      .map((cell) => `${selectCells && cell.getIsSelected() ? 's' : ''}${copied?.cells.has(cell.id) ? 'c' : ''}`)
    return `${copied?.rows.has(row.id) ? 'c' : ''}:${cells.join(',')}`
  }

  return (
    <div
      onPaste={(event) => {
        if (editingRef.current || pressedInsideControl(event.target)) return
        const text = event.clipboardData.getData('text/plain')
        if (text && paste(text)) event.preventDefault()
      }}
      onBlur={(event) => {
        if (!editingRef.current) return
        const next = event.relatedTarget
        if (next instanceof Element && next.closest('[data-st-editor]') && rootRef.current?.contains(next)) return
        stopEdit(false, false)
      }}
      className={`st-root${height != null ? ' st-fixed' : ''}${virtual ? ' st-virtual' : ''}`}
      style={{ ...themeStyle(theme), ...(height != null ? { height } : null) }}
      aria-busy={loading || undefined}
    >
      <div
        ref={rootRef}
        role="grid"
        className="st-grid"
        inert={loading || undefined}
        tabIndex={0}
        onKeyDown={onRootKeyDown}
        aria-multiselectable={rowSelection?.mode === 'multi' || rangeCells || undefined}
        aria-activedescendant={focusCell ? focusId : undefined}
      >
        <GridHeader
          dataGrid={dataGrid}
          headRef={headRef}
          width={width}
          expandableGroups={prepared.expandableGroups}
          openGroups={openGroups}
          setOpenGroups={setOpenGroups}
          autoGroupColumnDef={autoGroupColumnDef}
          flexOff={flexOff}
        />
        {showGrand && grandTop ? (
          <GrandTotal dataGrid={dataGrid} footRef={footRef} width={width} top totalValueGetter={totalValueGetter} />
        ) : null}
        <div className="st-scroll" ref={scrollRef} onScroll={() => syncRef.current()}>
          <table className="st-data-grid" style={{ width }} role="presentation">
            <ColumnCols dataGrid={dataGrid} />
            <tbody role="rowgroup">
              {listed.length === 0 ? (
                <tr role="row" className="st-empty">
                  <td role="gridcell" colSpan={leafCount || 1}>
                    {noRowsMessage}
                  </td>
                </tr>
              ) : null}
              {bodyRows.map((item) => {
                if ('pad' in item) {
                  return (
                    <tr key={item.key} className="st-pad" aria-hidden="true">
                      <td colSpan={leafCount} style={{ height: item.pad }} />
                    </tr>
                  )
                }
                if ('total' in item) {
                  return (
                    <tr key={item.key} role="row" className="st-group-total">
                      <TotalCells dataGrid={dataGrid} source={item.total} totalValueGetter={totalValueGetter} />
                    </tr>
                  )
                }
                const row = item.row
                return (
                  <GridRow
                    key={item.key}
                    row={row}
                    grid={rowContext}
                    look={look}
                    index={row.getDisplayIndex() >= 0 ? row.getDisplayIndex() : row.index}
                    selection={row.getIsGrouped() ? dataGrid.state.rowSelection : row.getIsSelected()}
                    expanded={row.getIsExpanded()}
                    marks={marksOf(row)}
                    focusCol={focusCell?.rowId === row.id ? focusCell.colId : null}
                    editing={editing?.rowId === row.id ? editing : null}
                  />
                )
              })}
            </tbody>
          </table>
        </div>
        {showGrand && !grandTop ? (
          <GrandTotal dataGrid={dataGrid} footRef={footRef} width={width} top={false} totalValueGetter={totalValueGetter} />
        ) : null}
      </div>

      {showPagePanel || selectCells ? (
        <GridFooter
          dataGrid={dataGrid}
          showPagePanel={showPagePanel}
          selectCells={selectCells}
          inert={loading}
          pageSizeOptions={pageSizeOptions}
        />
      ) : null}
      {loading ? <div className="st-loading">{loadingOverlay ?? <ShunyaLoader />}</div> : null}
      {menu ? (
        <CellContextMenu
          key={`${menu.x}:${menu.y}:${menu.cell.rowIndex}:${menu.cell.colId}`}
          menu={menu}
          items={contextMenuItems ?? defaultContextMenu}
          cellCount={selectCells ? dataGrid.getSelectedCellCount() : 0}
          rowCount={rowSelection ? selectedDataRows(dataGrid).length : 0}
          onClose={() => setMenu(null)}
          onPick={(item) => {
            if (item === 'copyCell') copyCells(menu.cellText, menu.cellId, false)
            else if (item === 'copyCellWithHeaders') copyCells(menu.cellText, menu.cellId, true)
            else if (item === 'copyRow') copyRows(menu.rowText, menu.rowId, false)
            else if (item === 'copyRowWithHeaders') copyRows(menu.rowText, menu.rowId, true)
            else item.action(menu.cell)
          }}
        />
      ) : null}
    </div>
  )
}
