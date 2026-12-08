import type { SelectionMap } from '../core/api'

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
 * Returns null when the click should leave the selection alone.
 */
export function selectionFromRowClick(input: {
  mode: 'singleRow' | 'multiRow'
  enableClickSelection?: boolean | 'enableSelection' | 'enableDeselection'
  enableSelectionWithoutKeys?: boolean
  current: SelectionMap
  rowId: string
  orderedIds: string[]
  selectableIds: Set<string>
  anchorId: string | null
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}): { next: SelectionMap; anchorId: string | null } | null {
  if (!input.selectableIds.has(input.rowId)) return null

  const click = input.enableClickSelection
  const selectByClick = click === true || click === 'enableSelection'
  const deselectByCtrl = click === true || click === 'enableDeselection'
  const modifier = input.ctrlKey || input.metaKey
  const multi = input.mode === 'multiRow'
  const selected = input.current[input.rowId] === true
  const withoutKeys = multi && input.enableSelectionWithoutKeys === true

  if (multi && input.shiftKey && (selectByClick || withoutKeys)) {
    if (!input.anchorId) return { next: only(input.rowId), anchorId: input.rowId }
    return {
      next: addRange(
        input.current,
        input.orderedIds,
        input.anchorId,
        input.rowId,
        input.selectableIds,
      ),
      anchorId: input.anchorId,
    }
  }

  if (modifier) {
    if (selected && (deselectByCtrl || withoutKeys)) {
      return { next: remove(input.current, input.rowId), anchorId: input.rowId }
    }
    if (!selected && (selectByClick || withoutKeys)) {
      return {
        next: multi ? add(input.current, input.rowId) : only(input.rowId),
        anchorId: input.rowId,
      }
    }
    return null
  }

  if (withoutKeys) {
    return {
      next: selected ? remove(input.current, input.rowId) : add(input.current, input.rowId),
      anchorId: input.rowId,
    }
  }

  if (selectByClick) return { next: only(input.rowId), anchorId: input.rowId }
  return null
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
