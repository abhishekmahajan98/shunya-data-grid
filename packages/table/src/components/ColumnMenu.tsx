import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Column, RowData } from '@tanstack/react-table'
import {
  optionInputs,
  type DateFilterModel,
  type FilterOption,
  type FilterParams,
  type JoinOperator,
  type NumberFilterModel,
  type TextFilterModel,
} from '../dataTypes'
import type { ShunyaFeatures } from '../features'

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
}: {
  label: string
  className?: string
  icon: ReactNode
  children: ReactNode
}) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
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

type Condition = { type: string; from: string; to: string }

/** The condition filters: their options, input type, and how a model maps to inputs. */
const conditionFilters = {
  text: {
    input: 'text',
    options: [
      ['contains', 'Contains'],
      ['notContains', 'Does not contain'],
      ['equals', 'Equals'],
      ['notEqual', 'Does not equal'],
      ['startsWith', 'Starts with'],
      ['endsWith', 'Ends with'],
    ],
    read: (model: unknown): Condition => {
      if (typeof model === 'string') return { type: 'contains', from: model, to: '' }
      const { type, filter, filterTo } = model as TextFilterModel
      return { type, from: filter ?? '', to: filterTo ?? '' }
    },
    write: ({ type, from, to }: Condition, inputs: number): TextFilterModel => ({
      type,
      filter: from,
      ...(inputs === 2 && to !== '' ? { filterTo: to } : {}),
    }),
  },
  number: {
    input: 'number',
    options: [
      ['equals', 'Equals'],
      ['notEqual', 'Does not equal'],
      ['greaterThan', 'Greater than'],
      ['greaterThanOrEqual', 'Greater than or equal'],
      ['lessThan', 'Less than'],
      ['lessThanOrEqual', 'Less than or equal'],
      ['inRange', 'Between'],
    ],
    read: (model: unknown): Condition => {
      const { type, filter, filterTo } = model as NumberFilterModel
      return {
        type,
        from: Number.isFinite(filter) ? String(filter) : '',
        to: filterTo == null ? '' : String(filterTo),
      }
    },
    write: ({ type, from, to }: Condition, inputs: number): NumberFilterModel => ({
      type,
      filter: from === '' ? NaN : Number(from),
      ...(inputs === 2 && to !== '' ? { filterTo: Number(to) } : {}),
    }),
  },
  date: {
    input: 'date',
    options: [
      ['equals', 'On'],
      ['notEqual', 'Not on'],
      ['lessThan', 'Before'],
      ['greaterThan', 'After'],
      ['inRange', 'Between'],
    ],
    read: (model: unknown): Condition => {
      const { type, dateFrom, dateTo } = model as DateFilterModel
      return { type, from: dateFrom ?? '', to: dateTo ?? '' }
    },
    write: ({ type, from, to }: Condition, inputs: number): DateFilterModel => ({
      type,
      dateFrom: from,
      ...(inputs === 2 && to ? { dateTo: to } : {}),
    }),
  },
} satisfies Record<string, {
  input: string
  options: [FilterOption, string][]
  read: (model: unknown) => Condition
  write: (condition: Condition, inputs: number) => unknown
}>

type ConditionKind = keyof typeof conditionFilters

/** Filter popup. The funnel stays visible so a set filter is obvious. */
export function ColumnFilter<TData extends RowData>({
  column,
}: {
  column: Column<ShunyaFeatures, TData>
}) {
  if (!column.getCanFilter()) return null
  const { filterType: type, filterParams } = column.columnDef as { filterType?: string; filterParams?: FilterParams }
  const label = `Filter ${column.id}`

  return (
    <Popup label={label} className={column.getIsFiltered() ? 'st-icon-on' : undefined} icon={<FilterIcon />}>
        {type === 'boolean' ? (
          <select
            className="st-filter"
            aria-label={label}
            value={String(column.getFilterValue() ?? '')}
            onChange={(event) =>
              column.setFilterValue(event.target.value === '' ? undefined : event.target.value === 'true')
            }
          >
            <option value="">Any</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        ) : (
          <ConditionFilter
            column={column}
            label={label}
            kind={type === 'number' || type === 'date' ? type : 'text'}
            params={filterParams}
          />
        )}
    </Popup>
  )
}

function ConditionFilter<TData extends RowData>({
  column,
  label,
  kind,
  params,
}: {
  column: Column<ShunyaFeatures, TData>
  label: string
  kind: ConditionKind
  params: FilterParams | undefined
}) {
  const filter = conditionFilters[kind]
  const builtin = filter.options as [string, string][]
  const picked = params?.filterOptions
    ?.map((option): [string, string] | undefined =>
      typeof option === 'object'
        ? [option.displayKey, option.displayName]
        : builtin.find(([value]) => value === option),
    )
    .filter((option) => option !== undefined)
  const options = picked?.length ? picked : builtin
  const inputsOf = (type: string) => optionInputs(type, params)
  // A no-input condition applies when picked, so it never starts selected.
  const startType =
    options.find(([value]) => value === params?.defaultOption && inputsOf(value) > 0)?.[0] ??
    options.find(([value]) => inputsOf(value) > 0)?.[0] ??
    options[0]![0]
  const maxConditions = Math.max(1, params?.maxNumConditions ?? 2)
  const blank: Condition = { type: startType, from: '', to: '' }

  const model = column.getFilterValue() as
    | { operator?: JoinOperator; conditions?: unknown[] }
    | undefined
  const [conditions, setConditions] = useState<Condition[]>(() =>
    model == null ? [blank] : (model.conditions ?? [model]).map((saved) => filter.read(saved)),
  )
  const [operator, setOperator] = useState<JoinOperator>(
    model?.operator ?? params?.defaultJoinOperator ?? 'AND',
  )

  const isActive = (condition: Condition) => inputsOf(condition.type) === 0 || condition.from !== ''

  // Every saved condition, plus one empty one at the end while there is room.
  // A cleared condition keeps its place, so the ones after it still apply.
  const shown = conditions.slice(0, maxConditions)
  while (shown.length > 1 && !isActive(shown.at(-1)!) && !isActive(shown.at(-2)!)) shown.pop()
  if (shown.length < maxConditions && isActive(shown.at(-1)!)) shown.push(blank)

  function apply(nextConditions: Condition[], nextOperator = operator) {
    setConditions(nextConditions)
    setOperator(nextOperator)
    const live = nextConditions
      .slice(0, maxConditions)
      .filter(isActive)
      .map((condition) => filter.write(condition, inputsOf(condition.type)))
    column.setFilterValue(
      live.length === 0 ? undefined : live.length === 1 ? live[0] : { operator: nextOperator, conditions: live },
    )
  }

  function update(index: number, change: Partial<Condition>) {
    apply(shown.map((condition, i) => (i === index ? { ...condition, ...change } : condition)))
  }

  function placeholder(type: string, fallback: string) {
    const custom = params?.filterPlaceholder
    if (typeof custom === 'string') return custom
    if (!custom) return fallback
    const filterOption = options.find(([value]) => value === type)?.[1] ?? type
    return custom({ filterOptionKey: type, filterOption, placeholder: fallback })
  }

  return (
    <>
      {shown.map((condition, index) => {
        const inputs = inputsOf(condition.type)
        const name = options.find(([value]) => value === condition.type)?.[1] ?? condition.type
        const suffix = index === 0 ? '' : ` ${index + 1}`
        return (
          <div key={index} className="st-filter-condition">
            {index > 0 ? (
              <div className="st-filter-join" role="radiogroup" aria-label={`${label} join`}>
                {(['AND', 'OR'] as const).map((join) => (
                  <label key={join}>
                    <input
                      type="radio"
                      checked={operator === join}
                      onChange={() => apply(shown, join)}
                    />
                    {join}
                  </label>
                ))}
              </div>
            ) : null}
            {options.length > 1 ? (
              <select
                className="st-filter"
                aria-label={`${label} condition${suffix}`}
                value={condition.type}
                onChange={(event) => update(index, { type: event.target.value })}
              >
                {options.map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            ) : (
              <div className="st-filter-option">{name}</div>
            )}
            {inputs > 0 ? (
              <input
                type={filter.input}
                className="st-filter"
                aria-label={`${label}${suffix}`}
                placeholder={placeholder(condition.type, inputs === 2 ? 'From' : 'Filter…')}
                value={condition.from}
                onChange={(event) => update(index, { from: event.target.value })}
              />
            ) : null}
            {inputs === 2 ? (
              <input
                type={filter.input}
                className="st-filter"
                aria-label={`${label}${suffix} to`}
                placeholder={placeholder(condition.type, 'To')}
                value={condition.to}
                onChange={(event) => update(index, { to: event.target.value })}
              />
            ) : null}
          </div>
        )
      })}
    </>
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
    <Popup
      label={`${column.id} column menu`}
      icon={
        <span className="st-kebab" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      }
    >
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
    </Popup>
  )
}
