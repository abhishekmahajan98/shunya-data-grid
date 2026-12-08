import { memo, useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactElement } from 'react'
import type { Row, RowData } from '@tanstack/react-table'
import { classesOf, columnMeta, CustomCell, textOf, type CellProbe, type CellRenderer, type ColDef } from '../core/columnDefs'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { toRowNode } from '../core/rowNode'
import type { ShunyaGridApi } from '../core/api'
import { GroupCell, isAutoGroupColumn } from '../grouping/AutoGroupColumn'
import { defaultContextMenu, type OpenMenu } from '../menus/CellContextMenu'
import { CellEditorHost, editorComponent } from '../editing/CellEditors'
import type { Editing } from '../editing/editing'
import { lightCell } from './flash'
import { shownText } from '../clipboard/gridClipboard'
import {
  alignClass,
  columnRef,
  groupTotalPlace,
  numClass,
  pinClass,
  pinOffset,
  rowClickSuppressed,
  rowDataOf,
  suppressesMouse,
  type EditSession,
} from './gridHelpers'
import { SELECTION_COLUMN_ID } from '../selection/SelectionColumn'
import type { ShunyaDataGridProps } from './ShunyaDataGrid'

type Ref<T> = { current: T }

/** What every row reads from the grid. Rebuilt on each grid render; rows read it when they draw. */
export type RowContext<TData extends RowData> = Pick<
  ShunyaDataGridProps<TData>,
  | 'context'
  | 'components'
  | 'isFullWidthRow'
  | 'fullWidthCellRenderer'
  | 'groupRowRendererParams'
  | 'groupTotalRow'
  | 'contextMenuItems'
  | 'onRowClicked'
  | 'onRowDoubleClicked'
> &
  Pick<Editing<TData>, 'canEditCell' | 'startEdit' | 'stopEdit' | 'editorFor' | 'onEditorKey' | 'parseIncoming'> & {
    dataGrid: ShunyaTable<TData>
    api: ShunyaGridApi<TData>
    groupDisplayType: NonNullable<ShunyaDataGridProps<TData>['groupDisplayType']>
    singleClickEdit: boolean
    suppressClickEdit: boolean
    selectCells: boolean
    rangeCells: boolean
    rootRef: Ref<HTMLDivElement | null>
    /** 0 idle, 1 button down, 2 the pointer reached another cell. A drag still clicks the row. */
    cellGesture: Ref<number>
    /** The open editor's value. */
    draft: Ref<unknown>
    copied: { cells: ReadonlySet<string>; rows: ReadonlySet<string> } | null
    /** No cell flashes this render: `refreshCells({ suppressFlash })`, or the filters changed. */
    flashOff: boolean
    /** Without `getRowId`, a new row object at the same place is a new row, and does not flash. */
    ownIds: boolean
    /** The id on the focused cell. */
    focusId: string
    /** The grid's newest copy of a row it edited. */
    latest: (data: TData | undefined) => TData | undefined
    setFocusCell: (next: { rowId: string; colId: string } | null) => void
    setMenu: (menu: OpenMenu<TData>) => void
    selectFromClick: (event: MouseEvent<HTMLTableRowElement>, row: Row<ShunyaFeatures, TData>) => void
    rowLook: (row: Row<ShunyaFeatures, TData>) => { className: string; style: CSSProperties; paint: CSSProperties }
    probeOf: (row: Row<ShunyaFeatures, TData>, colId: string, def: ColDef<TData>) => CellProbe<TData>
  }

/** A row draws again only when one of these changes. */
type GridRowProps<TData extends RowData> = {
  row: Row<ShunyaFeatures, TData>
  grid: { readonly current: RowContext<TData> }
  /** A new object when the columns or an option every row draws from change. */
  look: object
  index: number
  /** Selected, or for a group row the whole selection, since its checkbox follows its children. */
  selection: unknown
  expanded: boolean
  /** Which cells in this row are selected or just copied. */
  marks: string
  focusCol: string | null
  /** The edit open in this row. */
  editing: EditSession | null
}

function GridRowInner<TData extends RowData>({
  row,
  grid,
  index: wideIndex,
  focusCol,
  editing,
}: GridRowProps<TData>) {
  const {
    dataGrid,
    api,
    context,
    components,
    isFullWidthRow,
    fullWidthCellRenderer,
    groupDisplayType,
    groupRowRendererParams,
    groupTotalRow,
    singleClickEdit,
    suppressClickEdit,
    selectCells,
    rangeCells,
    rootRef,
    cellGesture,
    draft,
    copied,
    flashOff,
    ownIds,
    focusId,
    latest,
    rowLook,
    probeOf,
    canEditCell,
    editorFor,
  } = grid.current
  // Handlers read grid.current when they run, since a row that did not draw again holds an old copy.
  const trRef = useRef<HTMLTableRowElement>(null)
  // Values in `enableCellChangeFlash` columns: drawn now, and as last shown with the row they came from.
  const drawn = new Map<string, unknown>()
  const shown = useRef<{ data: unknown; values: Map<string, unknown> } | null>(null)
  useLayoutEffect(() => {
    const before = shown.current
    const data = rowDataOf(row)
    shown.current = { data, values: drawn }
    if (!before || flashOff) return
    if (!ownIds && before.data !== data && latest(before.data as TData) !== data) return
    for (const [colId, value] of drawn) {
      if (!before.values.has(colId) || Object.is(before.values.get(colId), value)) continue
      const td = trRef.current?.querySelector<HTMLElement>(`:scope > td[data-col="${CSS.escape(colId)}"]`)
      if (td) lightCell(td)
    }
  })

  const selected = row.getIsSelected()
  const visibleCells = row.getVisibleCells()
  const wideData = rowDataOf(row)
  const wide = !row.getIsGrouped() && isFullWidthRow?.({ data: wideData }) === true
  const wideRender =
    typeof fullWidthCellRenderer === 'string'
      ? (components?.[fullWidthCellRenderer] as CellRenderer<TData> | undefined)
      : fullWidthCellRenderer
  const groupRowWide = groupDisplayType === 'groupRows' && row.getIsGrouped()
  const { className: rowClassName, style: customRowStyle, paint: rowPaint } = rowLook(row)
  return (
    <tr
      ref={trRef}
      role="row"
      aria-selected={row.getCanSelect() ? selected : undefined}
      data-row={row.id}
      className={[row.getIsGrouped() ? 'st-group-row' : '', copied?.rows.has(row.id) ? 'st-copied' : '', rowClassName]
        .filter(Boolean)
        .join(' ')}
      style={customRowStyle}
      onClick={(event) => {
        if (cellGesture.current === 2) {
          cellGesture.current = 0
          return
        }
        const suppressed = rowClickSuppressed(event, row, visibleCells)
        if (!suppressed) grid.current.selectFromClick(event, row)
        grid.current.onRowClicked?.({
          type: 'rowClicked',
          data: rowDataOf(row),
          rowIndex: wideIndex,
          event,
          isEventHandlingSuppressed: suppressed,
        })
      }}
      onDoubleClick={(event) =>
        grid.current.onRowDoubleClicked?.({
          type: 'rowDoubleClicked',
          data: rowDataOf(row),
          rowIndex: wideIndex,
          event,
          isEventHandlingSuppressed: rowClickSuppressed(event, row, visibleCells),
        })
      }
    >
      {wide ? (
        <td role="gridcell" colSpan={visibleCells.length || 1} className="st-td st-full-width">
          {wideRender ? (
            <CustomCell
              render={wideRender}
              params={{
                value: undefined,
                valueFormatted: null,
                data: wideData,
                node: toRowNode(row),
                colDef: {} as ColDef<TData>,
                api,
                context,
                column: { id: 'full-width' },
                pinned: null,
                fullWidth: true,
                getValue: () => undefined,
                setValue: () => {},
                formatValue: (next) => (next == null ? '' : String(next)),
              }}
            />
          ) : null}
        </td>
      ) : groupRowWide ? (
        <td role="gridcell" colSpan={visibleCells.length || 1} className="st-td st-full-width st-group-row-cell">
          <GroupCell row={row} dataGrid={dataGrid} suppressCount={groupRowRendererParams?.suppressCount === true} />
        </td>
      ) : (
        visibleCells.map((cell) => {
          const columnPinned = cell.column.getIsPinned()
          const colId = cell.column.id
          const meta = columnMeta<TData>(cell.column)
          const canEdit = canEditCell(row, colId)
          const editingThis = editing?.colId === colId
          const focused = focusCol === colId
          const opensOnClick = meta?.colDef.singleClickEdit ?? singleClickEdit
          const hideAgg = row.getIsGrouped() && groupTotalPlace(row, groupTotalRow) != null && !isAutoGroupColumn(colId)
          const rowData = rowDataOf(row)
          const def = meta?.colDef
          if (def?.enableCellChangeFlash) drawn.set(colId, cell.getValue())
          const styled = def && (def.cellStyle || def.cellClass || def.cellClassRules)
          const cellParams =
            styled && def ? { ...probeOf(row, colId, def), column: columnRef(colId, def), rowIndex: wideIndex } : null
          const cellClassName = cellParams && def ? classesOf(def.cellClass, def.cellClassRules, cellParams) : ''
          const customCellStyle =
            cellParams && def ? (typeof def.cellStyle === 'function' ? def.cellStyle(cellParams) : def.cellStyle) : undefined
          function blocksMouse() {
            return suppressesMouse(cell.column, cell.getValue(), rowData)
          }
          function pressedControl(target: EventTarget | null) {
            return target instanceof Element && Boolean(target.closest('input, textarea, button, select, a'))
          }
          return (
            <td
              key={cell.id}
              id={focused ? focusId : undefined}
              role="gridcell"
              aria-selected={selectCells ? cell.getIsSelected() : undefined}
              data-cell={cell.id}
              data-col={colId}
              onMouseDown={(event) => {
                if (event.button !== 0) return
                if (blocksMouse()) return
                if (pressedControl(event.target)) return
                if (!editingThis) {
                  rootRef.current?.focus({ preventScroll: true })
                  grid.current.setFocusCell({ rowId: row.id, colId })
                }
                if (!(selectCells && cell.getCanSelect())) return
                cellGesture.current = 1
                cell.getSelectionStartHandler()(event)
                const up = () => {
                  document.removeEventListener('mouseup', up)
                  if (cellGesture.current === 2) {
                    window.setTimeout(() => {
                      cellGesture.current = 0
                    }, 0)
                    return
                  }
                  cellGesture.current = 0
                }
                document.addEventListener('mouseup', up)
              }}
              onMouseEnter={
                selectCells && cell.getCanSelect()
                  ? (event) => {
                      if (rangeCells && cellGesture.current === 1) cellGesture.current = 2
                      cell.getSelectionExtendHandler()(event)
                    }
                  : undefined
              }
              onClick={(event) => {
                if (blocksMouse() || suppressClickEdit || editingThis) return
                if (!canEdit || !opensOnClick || pressedControl(event.target)) return
                grid.current.startEdit(row, colId, null)
              }}
              onDoubleClick={(event) => {
                if (blocksMouse() || suppressClickEdit || editingThis) return
                if (!canEdit || opensOnClick || pressedControl(event.target)) return
                grid.current.startEdit(row, colId, null)
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                const entries = grid.current.contextMenuItems ?? defaultContextMenu
                if (entries.length === 0) return
                const value = cell.getValue()
                const rowEl = event.currentTarget.parentElement
                grid.current.setMenu({
                  x: event.clientX,
                  y: event.clientY,
                  cellId: cell.id,
                  rowId: row.id,
                  cell: {
                    data: rowDataOf(row),
                    rowIndex: wideIndex,
                    colId: cell.column.id,
                    value,
                  },
                  cellText: shownText(event.currentTarget, value),
                  rowText: visibleCells
                    .flatMap((item, index) => {
                      if (item.column.id === SELECTION_COLUMN_ID) return []
                      const el = rowEl?.children[index]
                      return el instanceof HTMLElement ? shownText(el, item.getValue()) : textOf(item.getValue())
                    })
                    .join('\t'),
                })
              }}
              className={[
                'st-td',
                pinClass(columnPinned),
                numClass(cell.column),
                alignClass(cell.column, 'cellAlign'),
                selected ? 'st-row-selected' : '',
                selectCells && cell.getIsSelected() ? 'st-cell-selected' : '',
                copied?.cells.has(cell.id) ? 'st-copied' : '',
                canEdit ? 'st-editable' : '',
                focused ? 'st-cell-focus' : '',
                editingThis ? 'st-cell-editing' : '',
                cellClassName,
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                ...rowPaint,
                ...customCellStyle,
                width: cell.column.getSize(),
                ...(columnPinned === 'start'
                  ? pinOffset(cell.column.getStart('start'))
                  : columnPinned === 'end'
                    ? pinOffset(cell.column.getAfter('end'))
                    : null),
              }}
            >
              {hideAgg ? null : editingThis && editing ? (
                (() => {
                  const setup = editorFor(row, colId)
                  const def = setup.meta.colDef
                  return (
                    <CellEditorHost
                      key={`${editing.rowId}:${colId}`}
                      component={editorComponent(setup.editor, components)}
                      initial={draft.current}
                      popup={setup.popup}
                      position={setup.position}
                      onDraft={(value) => {
                        draft.current = value
                      }}
                      onKey={(event) => grid.current.onEditorKey(event, colId)}
                      params={{
                        ...setup.extra,
                        ...setup.probe,
                        column: columnRef(colId, def),
                        eventKey: editing.key,
                        stopEditing: (cancel?: boolean) => grid.current.stopEdit(cancel === true, true),
                        parseValue: (text: string) => grid.current.parseIncoming(row, colId, text),
                        formatValue: (value: unknown) => setup.meta.format(value, rowData),
                      }}
                    />
                  )
                })()
              ) : (
                <dataGrid.FlexRender cell={cell} />
              )}
            </td>
          )
        })
      )}
    </tr>
  )
}

/** One data or group row. */
export const GridRow = memo(GridRowInner) as <TData extends RowData>(props: GridRowProps<TData>) => ReactElement
