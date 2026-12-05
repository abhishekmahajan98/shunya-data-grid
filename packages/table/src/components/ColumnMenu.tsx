import type { MouseEvent, ToggleEvent } from 'react'
import type { Column, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../features'

function closeMenu(event: MouseEvent<HTMLButtonElement>) {
  event.currentTarget.closest('details')?.removeAttribute('open')
}

function closeOtherPopups(event: ToggleEvent<HTMLDetailsElement>) {
  if (!event.currentTarget.open) return
  const parent = event.currentTarget.parentElement
  if (!parent) return
  for (const other of parent.querySelectorAll('details')) {
    if (other !== event.currentTarget) other.removeAttribute('open')
  }
}

function FilterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M1.5 2.5h13l-5 6.1V13l-3-1.4V8.6l-5-6.1z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Filter popup. The funnel stays visible so a set filter is obvious. */
export function ColumnFilter<TData extends RowData>({
  column,
}: {
  column: Column<ShunyaFeatures, TData>
}) {
  if (!column.getCanFilter()) return null
  const value = (column.getFilterValue() ?? '') as string

  return (
    <details className="st-menu" onToggle={closeOtherPopups}>
      <summary
        aria-label={`Filter ${column.id}`}
        className={value ? 'st-icon-on' : undefined}
      >
        <FilterIcon />
      </summary>
      <div className="st-menu-panel">
        <input
          type="text"
          value={value}
          onChange={(event) => column.setFilterValue(event.target.value)}
          placeholder="Filter…"
          className="st-filter"
          aria-label={`Filter ${column.id}`}
        />
      </div>
    </details>
  )
}

/** Column actions. Sort stays on the title. Resize stays on the edge. */
export function ColumnMenu<TData extends RowData>({
  column,
  onMove,
}: {
  column: Column<ShunyaFeatures, TData>
  onMove: (columnId: string, direction: -1 | 1) => void
}) {
  const canPin = column.getCanPin()
  const canGroup = column.getCanGroup()
  const canHide = column.getCanHide()
  const pinned = column.getIsPinned()
  if (!canPin && !canGroup && !canHide) return null

  return (
    <details className="st-menu" onToggle={closeOtherPopups}>
      <summary aria-label={`${column.id} column menu`}>
        <span className="st-kebab" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </summary>
      <div className="st-menu-panel">
        {canPin ? (
          <>
            <button
              type="button"
              onClick={(event) => {
                column.pin('start')
                closeMenu(event)
              }}
            >
              Pin left
            </button>
            <button
              type="button"
              onClick={(event) => {
                column.pin('end')
                closeMenu(event)
              }}
            >
              Pin right
            </button>
            {pinned ? (
              <button
                type="button"
                onClick={(event) => {
                  column.pin(false)
                  closeMenu(event)
                }}
              >
                Unpin
              </button>
            ) : null}
          </>
        ) : null}
        <button
          type="button"
          disabled={column.getIsFirstColumn()}
          onClick={(event) => {
            onMove(column.id, -1)
            closeMenu(event)
          }}
        >
          Move left
        </button>
        <button
          type="button"
          disabled={column.getIsLastColumn()}
          onClick={(event) => {
            onMove(column.id, 1)
            closeMenu(event)
          }}
        >
          Move right
        </button>
        {canGroup ? (
          <button
            type="button"
            onClick={(event) => {
              column.toggleGrouping()
              closeMenu(event)
            }}
          >
            {column.getIsGrouped() ? 'Ungroup' : 'Group'}
          </button>
        ) : null}
        {canHide ? (
          <button
            type="button"
            onClick={(event) => {
              column.toggleVisibility(false)
              closeMenu(event)
            }}
          >
            Hide
          </button>
        ) : null}
      </div>
    </details>
  )
}
