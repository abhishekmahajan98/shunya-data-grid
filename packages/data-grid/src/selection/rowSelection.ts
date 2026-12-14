import type { SelectionMap } from '../core/api'

/** The selection map for a list of row ids. */
export function selectionMap(ids: readonly string[]): SelectionMap {
  const next: SelectionMap = {}
  for (const id of ids) next[id] = true
  return next
}

/** True when both maps select the same ids. */
export function sameSelection(a: Record<string, boolean | undefined>, b: Record<string, boolean | undefined>) {
  const on = Object.keys(a).filter((id) => a[id])
  const other = Object.keys(b).filter((id) => b[id])
  return on.length === other.length && on.every((id) => b[id] === true)
}

export function changedSelectionIds(prev: SelectionMap, next: SelectionMap) {
  const ids: string[] = []
  const seen = new Set<string>()
  for (const id of [...Object.keys(prev), ...Object.keys(next)]) {
    if (seen.has(id)) continue
    seen.add(id)
    if (Boolean(prev[id]) !== Boolean(next[id])) ids.push(id)
  }
  return ids
}

/**
 * Click rules for row selection.
 * A click selects that row. Ctrl toggles it. Shift extends from the anchor.
 * A checkbox passes `toggle`, so a plain click toggles instead of replacing.
 * Returns null when the row cannot be selected.
 */
export function selectionFromRowClick(input: {
  mode: 'single' | 'multi'
  current: SelectionMap
  rowId: string
  orderedIds: string[]
  selectableIds: Set<string>
  anchorId: string | null
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  toggle?: boolean
}): { next: SelectionMap; anchorId: string | null } | null {
  if (!input.selectableIds.has(input.rowId)) return null

  const modifier = input.ctrlKey || input.metaKey
  const multi = input.mode === 'multi'
  const selected = input.current[input.rowId] === true

  if (multi && input.shiftKey) {
    if (!input.anchorId) return { next: only(input.rowId), anchorId: input.rowId }
    return {
      next: addRange(input.current, input.orderedIds, input.anchorId, input.rowId, input.selectableIds),
      anchorId: input.anchorId,
    }
  }

  if (modifier || input.toggle) {
    if (selected) return { next: remove(input.current, input.rowId), anchorId: input.rowId }
    return {
      next: multi ? add(input.current, input.rowId) : only(input.rowId),
      anchorId: input.rowId,
    }
  }

  return { next: only(input.rowId), anchorId: input.rowId }
}

function only(id: string): SelectionMap {
  return { [id]: true }
}

function add(current: SelectionMap, id: string): SelectionMap {
  return { ...current, [id]: true }
}

function remove(current: SelectionMap, id: string): SelectionMap {
  const next = { ...current }
  delete next[id]
  return next
}

function addRange(
  current: SelectionMap,
  orderedIds: string[],
  anchorId: string,
  rowId: string,
  selectableIds: Set<string>,
): SelectionMap {
  const start = orderedIds.indexOf(anchorId)
  const end = orderedIds.indexOf(rowId)
  if (start < 0 || end < 0) return add(current, rowId)
  const next = { ...current }
  const from = Math.min(start, end)
  const to = Math.max(start, end)
  for (let index = from; index <= to; index++) {
    const id = orderedIds[index]
    if (id && selectableIds.has(id)) next[id] = true
  }
  return next
}
