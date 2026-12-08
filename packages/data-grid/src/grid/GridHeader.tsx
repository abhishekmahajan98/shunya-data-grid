import type { Dispatch, RefObject, SetStateAction } from 'react'
import { FlexRender, type Column, type RowData } from '@tanstack/react-table'
import { columnMeta, type ColDef, type SortDirection } from '../core/columnDefs'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { autoGroupLevelColumn, isAutoGroupColumn } from '../grouping/AutoGroupColumn'
import { ColumnFilter, ColumnMenu, FloatingFilter } from '../menus/ColumnMenu'
import { alignClass, hasFloatingFilter, nextSort, numClass, pinClass, pinOffset, shownHeader, sortIndicator } from './gridHelpers'
import { dragKind } from '../grouping/GroupPanel'

/** One `col` per visible column, so the header, body, and total tables line up. */
export function ColumnCols<TData extends RowData>({ dataGrid }: { dataGrid: ShunyaTable<TData> }) {
  return (
    <colgroup>
      {dataGrid.getVisibleLeafColumns().map((column) => (
        <col key={column.id} style={{ width: column.getSize() }} />
      ))}
    </colgroup>
  )
}

/** The header rows: column groups, sort, filter and menu buttons, resize handles, and floating filters. */
export function GridHeader<TData extends RowData>({
  dataGrid,
  headRef,
  width,
  expandableGroups,
  openGroups,
  setOpenGroups,
  showGroupPanel,
  autoGroupColumnDef,
  sortingOrder,
  flexOff,
}: {
  dataGrid: ShunyaTable<TData>
  headRef: RefObject<HTMLDivElement | null>
  width: number
  expandableGroups: string[]
  openGroups: Record<string, boolean>
  setOpenGroups: Dispatch<SetStateAction<Record<string, boolean>>>
  showGroupPanel: boolean
  autoGroupColumnDef: Partial<ColDef<TData>> | undefined
  sortingOrder: SortDirection[]
  flexOff: { readonly current: Set<string> }
}) {
  const floatingRow = dataGrid.getVisibleLeafColumns().some(hasFloatingFilter)

  /** The columns a header click sorts. A group column sorts the columns it groups by. */
  function sortTargets(columnId: string) {
    if (!isAutoGroupColumn(columnId)) return [columnId]
    const level = autoGroupLevelColumn(columnId)
    return level ? [level] : dataGrid.state.grouping
  }
  function canSortHeader(column: Column<ShunyaFeatures, TData>) {
    if (!isAutoGroupColumn(column.id)) return column.getCanSort()
    return autoGroupColumnDef?.sortable !== false && sortTargets(column.id).length > 0
  }
  function sortShown(columnId: string): SortDirection {
    const first = sortTargets(columnId)[0]
    const item = dataGrid.state.sorting.find((sort) => sort.id === first)
    return item ? (item.desc ? 'desc' : 'asc') : null
  }
  function cycleSort(column: Column<ShunyaFeatures, TData>, multi: boolean) {
    if (!canSortHeader(column)) return
    const own = isAutoGroupColumn(column.id) ? autoGroupColumnDef?.sortingOrder : columnMeta<TData>(column)?.colDef.sortingOrder
    const next = nextSort(own ?? sortingOrder, sortShown(column.id))
    const ids = sortTargets(column.id)
    dataGrid.setSorting((old) => {
      const rest = multi ? old : []
      if (next == null) return rest.filter((item) => !ids.includes(item.id))
      const items = ids.map((id) => ({ id, desc: next === 'desc' }))
      if (!rest.some((item) => ids.includes(item.id))) return [...rest, ...items]
      return rest.map((item) => items.find((own) => own.id === item.id) ?? item)
    })
  }

  function moveColumn(columnId: string, direction: -1 | 1) {
    const visible = dataGrid.getVisibleLeafColumns().map((column) => column.id)
    const from = visible.indexOf(columnId)
    const neighborId = visible[from + direction]
    if (!neighborId) return

    const order = dataGrid.getAllLeafColumns().map((column) => column.id)
    const next = order.filter((id) => id !== columnId)
    const neighborIndex = next.indexOf(neighborId)
    next.splice(direction < 0 ? neighborIndex : neighborIndex + 1, 0, columnId)
    dataGrid.setColumnOrder(next)
  }

  return (
    <div className="st-head" ref={headRef}>
      <table className="st-data-grid" style={{ width }} role="presentation">
        <ColumnCols dataGrid={dataGrid} />
        <thead role="rowgroup">
          {dataGrid.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} role="row">
              {headerGroup.headers.map((header) => {
                if (header.rowSpan === 0) return null
                const canSort = canSortHeader(header.column)
                const sorted = sortShown(header.column.id) ?? false
                const draggable = showGroupPanel && header.column.getCanGroup() && !header.column.getIsGrouped()
                const pinned = header.column.getIsPinned()
                const group = header.column.columns.length > 0
                const expandable = expandableGroups.includes(header.column.id)
                const open = openGroups[header.column.id] === true

                return (
                  <th
                    key={header.id}
                    role="columnheader"
                    aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : canSort ? 'none' : undefined}
                    colSpan={header.colSpan}
                    rowSpan={header.rowSpan}
                    className={[
                      'st-th',
                      group ? 'st-th-group' : '',
                      header.rowSpan > 1 ? 'st-th-tall' : '',
                      pinClass(pinned),
                      numClass(header.column),
                      alignClass(header.column, 'headerAlign'),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      ...(group ? {} : { width: header.column.getSize() }),
                      ...(pinned === 'start'
                        ? pinOffset(header.column.getStart('start'))
                        : pinned === 'end'
                          ? pinOffset(header.column.getAfter('end'))
                          : null),
                    }}
                  >
                    {group ? (
                      <div className="st-header-top">
                        {expandable ? (
                          <button
                            type="button"
                            className="st-expand st-col-group"
                            aria-expanded={open}
                            onClick={() =>
                              setOpenGroups((current) => ({
                                ...current,
                                [header.column.id]: !current[header.column.id],
                              }))
                            }
                          >
                            <span className={open ? 'st-chevron st-chevron-open' : 'st-chevron'} />
                            {typeof header.column.columnDef.header === 'string' ? header.column.columnDef.header : null}
                          </button>
                        ) : (
                          <div className="st-sort">
                            {typeof header.column.columnDef.header === 'string' ? header.column.columnDef.header : null}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="st-header-top">
                          <div
                            onClick={(event) => cycleSort(header.column, event.shiftKey)}
                            className={canSort ? 'st-sort st-sort-active' : 'st-sort'}
                            draggable={draggable || undefined}
                            onDragStart={
                              draggable
                                ? (event) => {
                                    event.dataTransfer.setData(dragKind, header.column.id)
                                    event.dataTransfer.effectAllowed = 'move'
                                  }
                                : undefined
                            }
                          >
                            {shownHeader(header.column, dataGrid.state.grouping.length > 0) ?? (
                              <FlexRender header={header} />
                            )}
                            {sortIndicator(sorted)}
                          </div>
                          <div className="st-header-icons">
                            <ColumnFilter column={header.column} />
                            <ColumnMenu column={header.column} dataGrid={dataGrid} onMove={moveColumn} />
                          </div>
                        </div>
                        {header.column.getCanResize() ? (
                          <div
                            onMouseDown={(event) => {
                              flexOff.current.add(header.column.id)
                              header.getResizeHandler()(event)
                            }}
                            onTouchStart={(event) => {
                              flexOff.current.add(header.column.id)
                              header.getResizeHandler()(event)
                            }}
                            onClick={(event) => event.stopPropagation()}
                            className="st-resize"
                          />
                        ) : null}
                      </>
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
          {floatingRow ? (
            <tr role="row" className="st-floating-row">
              {dataGrid.getVisibleLeafColumns().map((column) => {
                const pinned = column.getIsPinned()
                return (
                  <th
                    key={column.id}
                    role="gridcell"
                    className={['st-th', 'st-th-floating', pinClass(pinned)].filter(Boolean).join(' ')}
                    style={{
                      width: column.getSize(),
                      ...(pinned === 'start'
                        ? pinOffset(column.getStart('start'))
                        : pinned === 'end'
                          ? pinOffset(column.getAfter('end'))
                          : null),
                    }}
                  >
                    {hasFloatingFilter(column) ? <FloatingFilter column={column} /> : null}
                  </th>
                )
              })}
            </tr>
          ) : null}
        </thead>
      </table>
    </div>
  )
}
