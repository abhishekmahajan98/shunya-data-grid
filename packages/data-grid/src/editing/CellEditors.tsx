import {
  createElement,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { textOf, type CellEditor, type CellEditorName, type CellEditorParams } from '../core/columnDefs'

type Params = CellEditorParams<unknown> & Record<string, unknown>

/** A printable key typed into a text editor replaces the value. Backspace and Delete empty it. */
export function typedStart(eventKey: string | null): string | null {
  if (eventKey === 'Backspace' || eventKey === 'Delete') return ''
  return eventKey != null && eventKey.length === 1 ? eventKey : null
}

function caretAtEnd(input: HTMLInputElement | HTMLTextAreaElement | null) {
  if (!input) return
  input.focus({ preventScroll: true })
  if (input.type === 'number' || input.type === 'date') return
  const end = input.value.length
  input.setSelectionRange(end, end)
}

function TextEditor(params: Params) {
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    caretAtEnd(ref.current)
  }, [])
  return (
    <input
      ref={ref}
      className="st-edit"
      type="text"
      aria-label="Edit cell"
      maxLength={typeof params.maxLength === 'number' ? params.maxLength : undefined}
      value={params.value == null ? '' : String(params.value)}
      onChange={(event) => params.onValueChange(event.target.value)}
    />
  )
}

function NumberEditor(params: Params) {
  const ref = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(() => (params.value == null ? '' : String(params.value)))
  useLayoutEffect(() => {
    caretAtEnd(ref.current)
  }, [])
  const precision = typeof params.precision === 'number' ? params.precision : undefined
  const min = typeof params.min === 'number' ? params.min : undefined
  const max = typeof params.max === 'number' ? params.max : undefined
  function read(next: string) {
    if (next.trim() === '') return null
    let value = Number(next)
    if (!Number.isFinite(value)) return null
    if (precision != null) value = Number(value.toFixed(precision))
    if (min != null) value = Math.max(min, value)
    if (max != null) value = Math.min(max, value)
    return value
  }
  return (
    <input
      ref={ref}
      className="st-edit"
      type="number"
      aria-label="Edit cell"
      min={min}
      max={max}
      step={typeof params.step === 'number' ? params.step : precision != null ? 10 ** -precision : 'any'}
      value={text}
      onChange={(event) => {
        setText(event.target.value)
        params.onValueChange(read(event.target.value))
      }}
    />
  )
}

function DateEditor(params: Params) {
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  const value = params.value instanceof Date ? textOf(params.value) : typeof params.value === 'string' ? params.value.slice(0, 10) : ''
  return (
    <input
      ref={ref}
      className="st-edit"
      type="date"
      aria-label="Edit cell"
      min={typeof params.min === 'string' ? params.min : undefined}
      max={typeof params.max === 'string' ? params.max : undefined}
      value={value}
      onChange={(event) => {
        const text = event.target.value
        if (!text) return params.onValueChange(null)
        const [y, m, d] = text.split('-').map(Number)
        params.onValueChange(new Date(y!, m! - 1, d!))
      }}
    />
  )
}

function SelectEditor(params: Params) {
  const ref = useRef<HTMLSelectElement>(null)
  useLayoutEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  const values = Array.isArray(params.values) ? (params.values as unknown[]) : []
  const index = values.findIndex((value) => Object.is(value, params.value))
  return (
    <select
      ref={ref}
      className="st-edit"
      aria-label="Edit cell"
      value={index < 0 ? '' : String(index)}
      onChange={(event) => params.onValueChange(values[Number(event.target.value)])}
    >
      {index < 0 ? <option value="" /> : null}
      {values.map((value, i) => (
        <option key={i} value={String(i)}>
          {params.formatValue(value)}
        </option>
      ))}
    </select>
  )
}

function CheckboxEditor(params: Params) {
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <input
      ref={ref}
      className="st-bool st-bool-edit"
      type="checkbox"
      aria-label="Edit cell"
      checked={params.value === true}
      onChange={(event) => params.onValueChange(event.target.checked)}
    />
  )
}

const builtinEditors: Record<CellEditorName, (params: Params) => ReactNode> = {
  text: TextEditor,
  number: NumberEditor,
  date: DateEditor,
  select: SelectEditor,
  checkbox: CheckboxEditor,
}

/** The editor component for a built-in name or a component. */
export function editorComponent<TData>(editor: CellEditorName | CellEditor<TData>): (params: Params) => ReactNode {
  if (typeof editor === 'function') return editor as (params: Params) => ReactNode
  return builtinEditors[editor]
}

/**
 * Holds one cell's draft and draws its editor. Enter, Tab, and Escape go to `onKey`.
 * `data-st-editor` marks it, so focus moving between editors of one edit keeps the edit open.
 */
export function CellEditorHost({
  component,
  params,
  initial,
  onDraft,
  onKey,
}: {
  component: (params: Params) => ReactNode
  params: Omit<Params, 'value' | 'onValueChange'>
  initial: unknown
  onDraft: (value: unknown) => void
  onKey: (event: ReactKeyboardEvent) => void
}) {
  const [draft, setDraft] = useState(initial)
  const body = (
    <div
      className="st-editor"
      data-st-editor=""
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === 'Escape' || event.key === 'Tab') onKey(event)
        event.stopPropagation()
      }}
    >
      {createElement(component, {
        ...params,
        value: draft,
        onValueChange: (next: unknown) => {
          setDraft(next)
          onDraft(next)
        },
      } as Params)}
    </div>
  )
  return body
}
