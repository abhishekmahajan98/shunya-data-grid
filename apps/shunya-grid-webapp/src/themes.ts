import { useSyncExternalStore } from 'react'
import { themeJamuni, themePrakash, themeRatri, type Theme } from '@shunyadev/data-grid'

const fontFamily = '"Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif'

const font = { fontFamily, fontSize: 15, headerFontSize: 13 }

export type ThemeName = 'Jamuni' | 'Prakash' | 'Ratri'

const grids: Record<ThemeName, Theme> = {
  Jamuni: themeJamuni.withParams(font),
  Prakash: themePrakash.withParams(font),
  Ratri: themeRatri.withParams(font),
}

// index.html sets data-theme before first paint from the same storage key.
const storageKey = 'hero-theme'
const listeners = new Set<() => void>()

function readName(): ThemeName {
  const saved = localStorage.getItem(storageKey)
  if (saved === 'Bindu' || saved === 'Jamuni') return 'Jamuni'
  if (saved === 'Prakash' || saved === 'Ratri') return saved
  return 'Jamuni'
}

let name: ThemeName = readName()

export function setTheme(next: ThemeName) {
  name = next
  document.documentElement.dataset.theme = next.toLowerCase()
  localStorage.setItem(storageKey, next)
  listeners.forEach((listener) => listener())
}

/** The theme chosen in the top bar, and the grid theme that matches it. */
export function useSiteTheme() {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => name,
  )
  return { name: current, grid: grids[current] }
}
