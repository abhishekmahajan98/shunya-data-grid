import { useSyncExternalStore } from 'react'
import { themeRatri, themeBindu } from '@shunya/table'

const fontFamily = '"Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif'

export const siteLight = themeBindu.withParams({
  fontFamily,
  fontSize: 15,
  headerFontSize: 13,
})

export const siteDark = themeRatri.withParams({
  backgroundColor: '#1f1524',
  foregroundColor: '#efe9f1',
  accentColor: '#c77dd8',
  rowHoverColor: { ref: 'accentColor', mix: 0.14, onto: 'backgroundColor' },
  selectedRowBackgroundColor: { ref: 'accentColor', mix: 0.24, onto: 'backgroundColor' },
  fontFamily,
  fontSize: 15,
  headerFontSize: 13,
  borderRadius: 10,
})

export type SiteMode = 'light' | 'dark'

// index.html sets data-theme before first paint from the same storage key.
const storageKey = 'site-theme'
const listeners = new Set<() => void>()
let mode: SiteMode = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

export function setSiteMode(next: SiteMode) {
  mode = next
  document.documentElement.dataset.theme = next
  localStorage.setItem(storageKey, next)
  listeners.forEach((listener) => listener())
}

/** The site's light or dark mode, and the grid theme that matches it. */
export function useSiteTheme() {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => mode,
  )
  return { mode: current, grid: current === 'dark' ? siteDark : siteLight }
}
