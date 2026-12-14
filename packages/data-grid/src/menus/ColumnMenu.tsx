import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Column, RowData, Table } from '@tanstack/react-table'
import { dateTimeText, type SetFilterModel, setKey } from '../core/dataTypes'
import type { ShunyaFeatures } from '../core/features'

function columnLabel<TData extends RowData>(column: Column<ShunyaFeatures, TData>) {
  const header = column.columnDef.header
  return typeof header === 'string' ? header : column.id
}

function closeMenu(event: MouseEvent<HTMLButtonElement>) {
  event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
}

const gap = 4

/** Below the button, or above when there is no room. Kept inside the viewport. */
function place(panel: HTMLElement, button: HTMLElement) {
  const anchor = button.getBoundingClientRect()
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = document.documentElement.clientHeight
  if (anchor.bottom < 0 || anchor.top > viewportHeight) {
    panel.hidePopover()
    return
  }
  const { offsetWidth: width, offsetHeight: height } = panel
  const below = anchor.bottom + gap
  const above = anchor.top - gap - height
  const top = below + height > viewportHeight && above >= 0 ? above : below
  const left = Math.min(Math.max(gap, anchor.right - width), viewportWidth - width - gap)
  panel.style.top = `${top}px`
  panel.style.left = `${left}px`
}

/**
 * A button and its popover. The popover sits in the browser's top layer, so no
 * ancestor's overflow or transform can clip or shift it. It follows the button on scroll.
 */
function Popup({
  label,
  className,
  icon,
  children,
  onOpenChange,
}: {
  label: string
  className?: string
  icon: ReactNode
  children: ReactNode
  onOpenChange?: (open: boolean) => void
}) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const trigger = button.current!
    const popover = panel.current!
    trigger.setAttribute('popovertarget', id)
    const follow = () => place(popover, trigger)
    const stopFollowing = () => {
      window.removeEventListener('scroll', follow, true)
      window.removeEventListener('resize', follow)
    }
    const onToggle = (event: Event) => {
      const isOpen = (event as globalThis.ToggleEvent).newState === 'open'
      setOpen(isOpen)
      onOpenChangeRef.current?.(isOpen)
      if (!isOpen) return stopFollowing()
      follow()
      window.addEventListener('scroll', follow, { capture: true, passive: true })
      window.addEventListener('resize', follow)
    }
    popover.addEventListener('toggle', onToggle)
    return () => {
      popover.removeEventListener('toggle', onToggle)
      stopFollowing()
    }
  }, [id])

  useLayoutEffect(() => {
    if (!open || !button.current || !panel.current) return
    place(panel.current, button.current)
  }, [open, children])

  return (
    <div className={open ? 'st-menu st-menu-open' : 'st-menu'}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        className={className ? `st-menu-button ${className}` : 'st-menu-button'}
      >
        {icon}
      </button>
      <div ref={panel} id={id} popover="auto" className="st-menu-panel">
        {children}
      </div>
    </div>
  )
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

type FilterColumnDef = {
  filterType?: string
  filterValues?: unknown[]
  filterLabel?: (value: unknown) => string
}

function filterDef<TData extends RowData>(column: Column<ShunyaFeatures, TData>) {
  return column.columnDef as FilterColumnDef
}

function TextFilter<TData extends RowData>({
  column,
  label,
}: {
  column: Column<ShunyaFeatures, TData>
  label: string
}) {
  const model = column.getFilterValue() as { filter?: string } | undefined
  const saved = model?.filter ?? ''
  const [draft, setDraft] = useState(saved)
  const written = useRef(model)
  useEffect(() => {
    if (model === written.current) return
    written.current = model
    setDraft(saved)
  }, [model, saved])
  return (
    <input
      className="st-filter"
      aria-label={`${label} contains`}
      placeholder="Contains…"
      value={draft}
      onChange={(event) => {
        const filter = event.target.value
        const next = filter === '' ? undefined : { filterType: 'text', filter }
        setDraft(filter)
        written.current = next
        column.setFilterValue(next)
      }}
    />
  )
}

function writeNumber(from: string, to: string) {
  const filter = from === '' ? null : Number(from)
  const filterTo = to === '' ? null : Number(to)
  const openFrom = filter == null || Number.isNaN(filter)
  const openTo = filterTo == null || Number.isNaN(filterTo)
  if (openFrom && openTo) return undefined
  return { filterType: 'number' as const, filter: openFrom ? null : filter, filterTo: openTo ? null : filterTo }
}

function writeDate(from: string, to: string) {
  const dateFrom = dateTimeText(from)
  const dateTo = dateTimeText(to)
  if (dateFrom == null && dateTo == null) return undefined
  return { filterType: 'date' as const, dateFrom, dateTo }
}

function BoundFilter<TData extends RowData>({
  column,
  label,
  kind,
}: {
  column: Column<ShunyaFeatures, TData>
  label: string
  kind: 'number' | 'date'
}) {
  const model = column.getFilterValue() as
    | { filter?: number | null; filterTo?: number | null; dateFrom?: string | null; dateTo?: string | null }
    | undefined
  const savedFrom =
    kind === 'date' ? (model?.dateFrom?.slice(0, 10) ?? '') : model?.filter == null ? '' : String(model.filter)
  const savedTo =
    kind === 'date' ? (model?.dateTo?.slice(0, 10) ?? '') : model?.filterTo == null ? '' : String(model.filterTo)
  const [from, setFrom] = useState(savedFrom)
  const [to, setTo] = useState(savedTo)
  const written = useRef(model)
  useEffect(() => {
    if (model === written.current) return
    written.current = model
    setFrom(savedFrom)
    setTo(savedTo)
  }, [model, savedFrom, savedTo])

  function apply(nextFrom: string, nextTo: string) {
    const next = kind === 'date' ? writeDate(nextFrom, nextTo) : writeNumber(nextFrom, nextTo)
    written.current = next
    column.setFilterValue(next)
  }

  const input = kind === 'date' ? 'date' : 'number'
  return (
    <>
      <label className="st-filter-bound">
        From
        <input
          type={input}
          className="st-filter"
          aria-label={`${label} from`}
          value={from}
          onChange={(event) => {
            setFrom(event.target.value)
            apply(event.target.value, to)
          }}
        />
      </label>
      <label className="st-filter-bound">
        To
        <input
          type={input}
          className="st-filter"
          aria-label={`${label} to`}
          value={to}
          onChange={(event) => {
            setTo(event.target.value)
            apply(from, event.target.value)
          }}
        />
      </label>
    </>
  )
}

function booleanChoice(model: unknown) {
  if (typeof model === 'boolean') return String(model)
  const value = (model as { value?: unknown } | undefined)?.value
  return value === true || value === false ? String(value) : ''
}

const BLANK_LABEL = '(Blanks)'

/**
 * The set filter's choices as keys: `filterValues`, or each distinct value in the column.
 * Empty cells last. `text` shows a key with the column's formatter.
 */
function setChoices<TData extends RowData>(column: Column<ShunyaFeatures, TData>) {
  const label = filterDef(column).filterLabel ?? ((value: unknown) => String(value))
  const raw = new Map<string | null, unknown>()
  for (const value of filterDef(column).filterValues ?? column.getFacetedUniqueValues().keys()) {
    const key = setKey(value)
    if (!raw.has(key)) raw.set(key, value)
  }
  const values = [...raw.keys()]
  values.sort((a, b) => {
    if (a === null || b === null) return a === null ? (b === null ? 0 : 1) : -1
    const rawA = raw.get(a)
    const rawB = raw.get(b)
    if (typeof rawA === 'number' && typeof rawB === 'number') return rawA - rawB
    return label(rawA).localeCompare(label(rawB))
  })
  return {
    values,
    text: (key: string | null) => (key === null ? BLANK_LABEL : raw.has(key) ? label(raw.get(key)) : key),
  }
}

function SetFilter<TData extends RowData>({
  column,
  label,
}: {
  column: Column<ShunyaFeatures, TData>
  label: string
}) {
  const [search, setSearch] = useState('')
  const { values, text } = setChoices(column)
  const model = column.getFilterValue() as SetFilterModel | undefined
  const chosen = model ? new Set(model.values.map(setKey)) : null
  const isOn = (value: string | null) => (chosen ? chosen.has(value) : true)
  const query = search.trim().toLowerCase()
  // shortcut: every value is drawn. Add a windowed list when a column has thousands of distinct values.
  const shown = query ? values.filter((value) => text(value).toLowerCase().includes(query)) : values
  const allOn = shown.length > 0 && shown.every(isOn)
  const someOn = shown.some(isOn)

  function keep(next: Set<string | null>) {
    const model: SetFilterModel = { filterType: 'set', values: [...next] }
    column.setFilterValue(values.every((value) => next.has(value)) ? undefined : model)
  }
  function toggle(value: string | null) {
    const next = new Set(chosen ?? values)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    keep(next)
  }
  function toggleShown() {
    const next = new Set(chosen ?? values)
    for (const value of shown) {
      if (allOn) next.delete(value)
      else next.add(value)
    }
    keep(next)
  }

  return (
    <div className="st-set-filter">
      <input
        type="search"
        className="st-filter"
        aria-label={`${label} search`}
        placeholder="Search…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <div className="st-set-list">
        <label>
          <input
            type="checkbox"
            checked={allOn}
            ref={(input) => {
              if (input) input.indeterminate = !allOn && someOn
            }}
            onChange={toggleShown}
          />
          {query ? 'Select all shown' : 'Select all'}
        </label>
        {shown.map((value) => (
          <label key={`${typeof value}:${text(value)}`}>
            <input type="checkbox" checked={isOn(value)} onChange={() => toggle(value)} />
            {text(value)}
          </label>
        ))}
      </div>
    </div>
  )
}

/** Filter popup. The funnel stays visible so a set filter is obvious. */
export function ColumnFilter<TData extends RowData>({
  column,
}: {
  column: Column<ShunyaFeatures, TData>
}) {
  const type = filterDef(column).filterType
  if (!column.getCanFilter() || !type) return null
  const label = `Filter ${column.id}`

  return (
    <Popup label={label} className={column.getIsFiltered() ? 'st-icon-on' : undefined} icon={<FilterIcon />}>
      {type === 'set' ? (
        <SetFilter column={column} label={label} />
      ) : type === 'boolean' ? (
        <select
          className="st-filter"
          aria-label={label}
          value={booleanChoice(column.getFilterValue())}
          onChange={(event) => {
            const choice = event.target.value
            column.setFilterValue(choice === '' ? undefined : { filterType: 'boolean', value: choice === 'true' })
          }}
        >
          <option value="">Any</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      ) : type === 'number' || type === 'date' ? (
        <BoundFilter column={column} label={label} kind={type} />
      ) : (
        <TextFilter column={column} label={label} />
      )}
    </Popup>
  )
}

/** Column actions. Sort stays on the title. Resize stays on the edge. */
export function ColumnMenu<TData extends RowData>({
  column,
  dataGrid,
  onMove,
}: {
  column: Column<ShunyaFeatures, TData>
  dataGrid: Table<ShunyaFeatures, TData>
  onMove: (columnId: string, direction: -1 | 1) => void
}) {
  const [choosing, setChoosing] = useState(false)
  const canPin = column.getCanPin()
  const canGroup = column.getCanGroup()
  const canHide = column.getCanHide()
  const pinned = column.getIsPinned()
  const choosable = dataGrid.getAllLeafColumns().filter((item) => item.getCanHide() && !item.getIsGrouped())
  if (!canPin && !canGroup && !canHide) return null
  const allOn = choosable.every((item) => item.getIsVisible())
  const someOn = choosable.some((item) => item.getIsVisible())

  return (
    <Popup
      label={`${column.id} column menu`}
      onOpenChange={(open) => {
        if (!open) setChoosing(false)
      }}
      icon={
        <span className="st-kebab" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      }
    >
        {choosing ? (
          <div className="st-menu-columns">
            <button type="button" onClick={() => setChoosing(false)}>
              Back
            </button>
            <label>
              <input
                type="checkbox"
                checked={allOn}
                ref={(input) => {
                  if (input) input.indeterminate = !allOn && someOn
                }}
                onChange={() => {
                  for (const item of choosable) item.toggleVisibility(!allOn)
                }}
              />
              Select all
            </label>
            {choosable.map((item) => (
              <label key={item.id}>
                <input
                  type="checkbox"
                  checked={item.getIsVisible()}
                  onChange={item.getToggleVisibilityHandler()}
                />
                {columnLabel(item)}
              </label>
            ))}
          </div>
        ) : (
          <>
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
        {choosable.length > 0 ? (
          <button type="button" onClick={() => setChoosing(true)}>
            Choose columns
          </button>
        ) : null}
          </>
        )}
    </Popup>
  )
}
