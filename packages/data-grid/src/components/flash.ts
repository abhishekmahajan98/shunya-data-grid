/** Milliseconds from a CSS time such as `500ms` or `1s`. */
export function cssTime(text: string, fallback: number) {
  const value = parseFloat(text)
  if (!Number.isFinite(value)) return fallback
  return /[^m]s\s*$/.test(text) ? value * 1000 : value
}

/**
 * Lights a cell, holds for `flash` ms, then fades over `fade` ms.
 * Unset times come from `--st-cell-flash-duration` (500ms) and `--st-cell-fade-duration` (1s).
 */
export function lightCell(cell: HTMLElement, flash?: number, fade?: number) {
  if (typeof cell.animate !== 'function') return
  const css = getComputedStyle(cell)
  flash ??= cssTime(css.getPropertyValue('--st-cell-flash-duration'), 500)
  fade ??= cssTime(css.getPropertyValue('--st-cell-fade-duration'), 1000)
  if (flash + fade <= 0) return
  const color = css.getPropertyValue('--_st-cell-flash-background-color').trim()
  const lit = `inset 0 0 0 999px ${color}`
  cell.animate(
    [{ boxShadow: lit }, { boxShadow: lit, offset: flash / (flash + fade) }, { boxShadow: 'inset 0 0 0 999px transparent' }],
    { duration: flash + fade },
  )
}
