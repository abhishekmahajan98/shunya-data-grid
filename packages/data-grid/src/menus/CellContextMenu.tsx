import { useLayoutEffect, useRef } from 'react'
import type { RowData } from '@tanstack/react-table'

/** The row and cell under the pointer when the menu opened. */
export type CellContext<TData extends RowData> = {
  /** Absent on a group row. */
  data: TData | undefined
  rowIndex: number
  /** Column id. The field name, unless the column sets `colId`. */
  colId: string
  value: unknown
}

/** A row in the right-click menu. `action` receives the cell under the pointer. */
export type ContextMenuItem<TData extends RowData> = {
  name: string
  action: (cell: CellContext<TData>) => void
}

/** `'copyCell'` and `'copyRow'` are the built-in rows. The `WithHeaders` rows add a line of column names. A custom row is the other shape. */
export type ContextMenuEntry<TData extends RowData> =
  | 'copyCell'
  | 'copyRow'
  | 'copyCellWithHeaders'
  | 'copyRowWithHeaders'
  | ContextMenuItem<TData>

export const defaultContextMenu = ['copyCell', 'copyCellWithHeaders', 'copyRow', 'copyRowWithHeaders'] as const

export type OpenMenu<TData extends RowData> = {
  x: number
  y: number
  cellId: string
  rowId: string
  cell: CellContext<TData>
  cellText: string
  rowText: string
}

function menuItemName<TData extends RowData>(item: ContextMenuEntry<TData>, cellCount: number, rowCount: number) {
  if (item === 'copyCell') return cellCount > 1 ? 'Copy cells' : 'Copy cell'
  if (item === 'copyCellWithHeaders') return cellCount > 1 ? 'Copy cells with headers' : 'Copy cell with headers'
  if (item === 'copyRow') return rowCount > 1 ? 'Copy rows' : 'Copy row'
  if (item === 'copyRowWithHeaders') return rowCount > 1 ? 'Copy rows with headers' : 'Copy row with headers'
  return item.name
}

export function CellContextMenu<TData extends RowData>({
  menu,
  items,
  cellCount,
  rowCount,
  onClose,
  onPick,
}: {
  menu: OpenMenu<TData>
  items: readonly ContextMenuEntry<TData>[]
  cellCount: number
  rowCount: number
  onClose: () => void
  onPick: (item: ContextMenuEntry<TData>) => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useLayoutEffect(() => {
    const el = panel.current
    if (!el) return
    el.showPopover()
    const pad = 4
    el.style.left = `${Math.min(Math.max(pad, menu.x), window.innerWidth - el.offsetWidth - pad)}px`
    el.style.top = `${Math.min(Math.max(pad, menu.y), window.innerHeight - el.offsetHeight - pad)}px`
    // A Mac two-finger tap sends a click just after contextmenu, on this menu.
    el.style.pointerEvents = 'none'
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === 'closed') onCloseRef.current()
    }
    el.addEventListener('toggle', onToggle)
    let stop = false
    // Two turns: that click can be queued behind the first timer.
    const wait = window.setTimeout(() => {
      window.setTimeout(() => {
        if (stop) return
        el.style.pointerEvents = ''
        el.querySelector('button')?.focus()
      }, 0)
    }, 0)
    const onPointerDown = (event: PointerEvent) => {
      if (el.style.pointerEvents === 'none') return
      if (el.contains(event.target as Node)) return
      el.hidePopover()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') el.hidePopover()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      stop = true
      window.clearTimeout(wait)
      el.removeEventListener('toggle', onToggle)
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [menu])

  function choose(run: () => void) {
    run()
    panel.current?.hidePopover()
  }

  return (
    <div ref={panel} popover="manual" className="st-menu-panel" role="menu" aria-label="Cell">
      {items.map((item, index) => (
        <button
          key={`${menuItemName(item, cellCount, rowCount)}:${index}`}
          type="button"
          role="menuitem"
          onClick={() => choose(() => onPick(item))}
        >
          {menuItemName(item, cellCount, rowCount)}
        </button>
      ))}
    </div>
  )
}
