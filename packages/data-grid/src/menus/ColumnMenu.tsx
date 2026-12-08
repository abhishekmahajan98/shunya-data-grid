import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Column, RowData, Table } from '@tanstack/react-table'
import {
  dateTimeText,
  optionInputs,
  type DateFilterModel,
  type FilterOption,
  type FilterParams,
  type JoinOperator,
  type NumberFilterModel,
  type SetFilterModel,
  type TextFilterModel,
  setKey,
} from '../core/dataTypes'
import type { ShunyaFeatures } from '../core/features'
import { columnLabel } from '../grid/ColumnVisibility'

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

/** Condition picker. A native select paints its choice in the system blue, so this list uses the accent. */
function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: [string, string][]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const current = options.find(([option]) => option === value)?.[1] ?? value
  return (
    <div
      className="st-filter-select"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        type="button"
        className="st-filter"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((next) => !next)}
      >
        {current}
        <span className="st-chevron st-chevron-open" aria-hidden="true" />
      </button>
      {open ? (
        <div className="st-filter-options" role="listbox" aria-label={label}>
          {options.map(([option, text]) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(option)
                setOpen(false)
              }}
            >
              {text}
            </button>
          ))}
        </div>
      ) : null}
    </div>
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
      filterType: 'text',
      type,
      ...(inputs > 0 ? { filter: from } : {}),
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
        from: filter != null && Number.isFinite(filter) ? String(filter) : '',
        to: filterTo == null ? '' : String(filterTo),
      }
    },
    write: ({ type, from, to }: Condition, inputs: number): NumberFilterModel => ({
      filterType: 'number',
      type,
      ...(inputs > 0 ? { filter: from === '' ? null : Number(from) } : {}),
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
      return { type, from: dateFrom?.slice(0, 10) ?? '', to: dateTo?.slice(0, 10) ?? '' }
    },
    write: ({ type, from, to }: Condition, inputs: number): DateFilterModel => ({
      filterType: 'date',
      type,
      dateFrom: inputs > 0 ? dateTimeText(from) : null,
      dateTo: inputs === 2 ? dateTimeText(to) : null,
    }),
  },
} satisfies Record<string, {
  input: string
  options: [FilterOption, string][]
  read: (model: unknown) => Condition
  write: (condition: Condition, inputs: number) => unknown
}>

type ConditionKind = keyof typeof conditionFilters

/** The offered conditions, how many inputs each takes, and the one a new condition starts on. */
function conditionSetup(kind: ConditionKind, params: FilterParams | undefined) {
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
  return { filter, options, inputsOf, startType }
}

type FilterColumnDef = {
  filterType?: string
  filterParams?: FilterParams
  filterLabel?: (value: unknown) => string
  floatingFilter?: boolean
}

function filterDef<TData extends RowData>(column: Column<ShunyaFeatures, TData>) {
  return column.columnDef as FilterColumnDef
}

function kindOf(type: string | undefined): ConditionKind {
  return type === 'number' || type === 'date' ? type : 'text'
}

/** Filter popup. The funnel stays visible so a set filter is obvious. */
export function ColumnFilter<TData extends RowData>({
  column,
}: {
  column: Column<ShunyaFeatures, TData>
}) {
  if (!column.getCanFilter()) return null
  const { filterType: type, filterParams } = filterDef(column)
  const label = `Filter ${column.id}`

  return (
    <Popup label={label} className={column.getIsFiltered() ? 'st-icon-on' : undefined} icon={<FilterIcon />}>
        {type === 'set' ? (
          <SetFilter column={column} label={label} params={filterParams} />
        ) : type === 'boolean' ? (
          <FilterSelect
            label={label}
            value={booleanChoice(column.getFilterValue())}
            options={[
              ['', 'Any'],
              ['true', 'Yes'],
              ['false', 'No'],
            ]}
            onChange={(value) => column.setFilterValue(booleanModel(value))}
          />
        ) : (
          <ConditionFilter
            column={column}
            label={label}
            kind={kindOf(type)}
            params={filterParams}
          />
        )}
    </Popup>
  )
}

/** `'true'`, `'false'`, or `''` for a boolean filter value. */
function booleanChoice(model: unknown) {
  if (typeof model === 'boolean') return String(model)
  const type = (model as { type?: unknown } | undefined)?.type
  return type === 'true' || type === 'false' ? type : ''
}

function booleanModel(choice: string): TextFilterModel | undefined {
  return choice === '' ? undefined : { filterType: 'text', type: choice }
}

const BLANK_LABEL = '(Blanks)'

/**
 * The set filter's choices as keys: `filterParams.values`, or each distinct value in the column.
 * Empty cells last. `text` shows a key with the column's formatter.
 */
function setChoices<TData extends RowData>(column: Column<ShunyaFeatures, TData>, params: FilterParams | undefined) {
  const label = filterDef(column).filterLabel ?? ((value: unknown) => String(value))
  const raw = new Map<string | null, unknown>()
  for (const value of params?.values ?? column.getFacetedUniqueValues().keys()) {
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
  params,
}: {
  column: Column<ShunyaFeatures, TData>
  label: string
  params: FilterParams | undefined
}) {
  const [search, setSearch] = useState('')
  const { values, text } = setChoices(column, params)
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

/** Plain text for a filter value, for a floating filter that cannot edit it. */
function describeFilter<TData extends RowData>(column: Column<ShunyaFeatures, TData>, model: unknown) {
  const { filterType: type, filterParams } = filterDef(column)
  if (model == null) return ''
  if (type === 'set') {
    const { text } = setChoices(column, filterParams)
    const values = (model as SetFilterModel).values.map(setKey)
    return `(${values.length}) ${values.map(text).join(', ')}`
  }
  const { filter, options } = conditionSetup(kindOf(type), filterParams)
  const one = (saved: unknown) => {
    const { type: key, from, to } = filter.read(saved)
    const name = options.find(([value]) => value === key)?.[1] ?? key
    return [name, from, to ? `– ${to}` : ''].filter(Boolean).join(' ')
  }
  const combined = model as { operator?: JoinOperator; conditions?: unknown[] }
  return combined.conditions ? combined.conditions.map(one).join(` ${combined.operator ?? 'AND'} `) : one(model)
}

/** The input under the header. It edits a filter with one input, and shows any other filter as text. */
export function FloatingFilter<TData extends RowData>({
  column,
}: {
  column: Column<ShunyaFeatures, TData>
}) {
  const { filterType: type, filterParams } = filterDef(column)
  const label = `Floating filter ${column.id}`
  if (type === 'boolean') {
    return (
      <select
        className="st-filter st-floating-filter"
        aria-label={label}
        value={booleanChoice(column.getFilterValue())}
        onChange={(event) => column.setFilterValue(booleanModel(event.target.value))}
      >
        <option value="">Any</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    )
  }
  if (type === 'set') {
    return <ReadOnlyFilter label={label} text={describeFilter(column, column.getFilterValue())} />
  }
  return <FloatingCondition column={column} label={label} kind={kindOf(type)} params={filterParams} />
}

function ReadOnlyFilter({ label, text }: { label: string; text: string }) {
  return <input className="st-filter st-floating-filter" aria-label={label} readOnly value={text} title={text} />
}

function FloatingCondition<TData extends RowData>({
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
  const { filter, inputsOf, startType } = conditionSetup(kind, params)
  const model = column.getFilterValue()
  const single = model == null || (model as { conditions?: unknown }).conditions ? null : filter.read(model)
  const [draft, setDraft] = useState(single?.from ?? '')
  const written = useRef(model)
  useEffect(() => {
    if (model === written.current) return
    written.current = model
    setDraft(single?.from ?? '')
  }, [model, single?.from])

  const condition = single ?? { type: startType, from: '', to: '' }
  if ((model != null && !single) || inputsOf(condition.type) !== 1) {
    return <ReadOnlyFilter label={label} text={describeFilter(column, model)} />
  }
  return (
    <input
      type={filter.input}
      className="st-filter st-floating-filter"
      aria-label={label}
      value={draft}
      onChange={(event) => {
        const from = event.target.value
        const next = from === '' ? undefined : filter.write({ ...condition, from }, 1)
        setDraft(from)
        written.current = next
        column.setFilterValue(next)
      }}
    />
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
  const { filter, options, inputsOf, startType } = conditionSetup(kind, params)
  const maxConditions = Math.max(1, params?.maxNumConditions ?? 2)
  const blank: Condition = { type: startType, from: '', to: '' }

  const model = column.getFilterValue() as
    | { operator?: JoinOperator; conditions?: unknown[] }
    | undefined
  const fromModel = () =>
    model == null ? [blank] : (model.conditions ?? [model]).map((saved) => filter.read(saved))
  const [conditions, setConditions] = useState<Condition[]>(fromModel)
  const [operator, setOperator] = useState<JoinOperator>(
    model?.operator ?? params?.defaultJoinOperator ?? 'AND',
  )
  // The floating filter and setFilterModel also write this filter.
  const written = useRef<unknown>(model)
  useEffect(() => {
    if (model === written.current) return
    written.current = model
    setConditions(fromModel())
    setOperator(model?.operator ?? params?.defaultJoinOperator ?? 'AND')
  }, [model])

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
    const next =
      live.length === 0
        ? undefined
        : live.length === 1
          ? live[0]
          : { filterType: kind, operator: nextOperator, conditions: live }
    written.current = next
    column.setFilterValue(next)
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
              <FilterSelect
                label={`${label} condition${suffix}`}
                value={condition.type}
                options={options}
                onChange={(type) => update(index, { type })}
              />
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
