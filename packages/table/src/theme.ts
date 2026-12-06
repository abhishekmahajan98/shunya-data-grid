import type { CSSProperties } from 'react'

export type ColorParam =
  | 'backgroundColor'
  | 'foregroundColor'
  | 'accentColor'
  | 'borderColor'
  | 'headerBackgroundColor'
  | 'headerTextColor'
  | 'cellTextColor'
  | 'mutedTextColor'
  | 'oddRowBackgroundColor'
  | 'rowHoverColor'
  | 'selectedRowBackgroundColor'
  | 'selectedCellBackgroundColor'

/**
 * A CSS color, or a mix of other theme colors:
 * `{ ref: 'accentColor', mix: 0.2, onto: 'backgroundColor' }` is 20% accent on the background.
 */
export type ColorValue = string | { ref: ColorParam; mix?: number; onto?: ColorParam }

/** A number is pixels. A string is any CSS length. */
export type LengthValue = number | string

/** `true` is a 1px line in `borderColor`. `false` is no line. A string is any CSS border. */
export type BorderValue = boolean | string

export type ThemeParams = { [K in ColorParam]: ColorValue } & {
  fontFamily: string
  fontSize: LengthValue
  headerFontSize: LengthValue
  headerFontWeight: number | string
  /** Base unit for padding. Cell padding is 1.25× vertical and 1.5× horizontal. */
  spacing: LengthValue
  borderRadius: LengthValue
  wrapperBorder: BorderValue
  rowBorder: BorderValue
  columnBorder: BorderValue
  /** Native controls (checkboxes, selects, scrollbars) follow this. Inferred from a hex `backgroundColor` when unset. */
  browserColorScheme: 'light' | 'dark'
}

export type Theme = {
  readonly params: Readonly<Partial<ThemeParams>>
  /** A new theme with these params on top. The original theme is unchanged. */
  withParams(params: Partial<ThemeParams>): Theme
}

function kebab(name: string) {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function cssVar(name: ColorParam) {
  return `var(--_st-${kebab(name)})`
}

function toCss(name: keyof ThemeParams, value: ThemeParams[keyof ThemeParams]): string {
  if (typeof value === 'object') {
    const mix = Math.round((value.mix ?? 1) * 100)
    const onto = value.onto ? cssVar(value.onto) : 'transparent'
    return mix >= 100 ? cssVar(value.ref) : `color-mix(in srgb, ${cssVar(value.ref)} ${mix}%, ${onto})`
  }
  if (name.endsWith('Border') && typeof value === 'boolean') {
    return value ? '1px solid var(--_st-border-color)' : 'none'
  }
  if (typeof value === 'number' && name !== 'headerFontWeight') return `${value}px`
  return String(value)
}

function isDarkHex(color: ColorValue | undefined) {
  if (typeof color !== 'string' || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return undefined
  const hex = color.length === 4 ? color.replace(/[0-9a-f]/gi, (digit) => digit + digit) : color
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! < 128
}

/**
 * The inline CSS variables a theme sets on the grid root. They use the
 * `--st-theme-*` names so that `--st-*` from the app's CSS still wins.
 */
export function themeStyle(theme: Theme): CSSProperties {
  const style: Record<string, string> = {}
  for (const [name, value] of Object.entries(theme.params)) {
    if (value === undefined) continue
    style[`--st-theme-${kebab(name)}`] = toCss(name as keyof ThemeParams, value)
  }
  if (theme.params.browserColorScheme === undefined) {
    const dark = isDarkHex(theme.params.backgroundColor)
    if (dark !== undefined) style['--st-theme-browser-color-scheme'] = dark ? 'dark' : 'light'
  }
  return style as CSSProperties
}

/**
 * Builds a theme. Three colors are enough: every other color is mixed from
 * `backgroundColor`, `foregroundColor`, and `accentColor` unless you set it.
 */
export function createTheme(params: Partial<ThemeParams> = {}): Theme {
  const frozen = Object.freeze({ ...params })
  return {
    params: frozen,
    withParams: (next) => createTheme({ ...frozen, ...next }),
  }
}

const paramNames = new Set<string>([
  'backgroundColor', 'foregroundColor', 'accentColor', 'borderColor', 'headerBackgroundColor',
  'headerTextColor', 'cellTextColor', 'mutedTextColor', 'oddRowBackgroundColor', 'rowHoverColor',
  'selectedRowBackgroundColor', 'selectedCellBackgroundColor', 'fontFamily', 'fontSize',
  'headerFontSize', 'headerFontWeight', 'spacing', 'borderRadius', 'wrapperBorder', 'rowBorder',
  'columnBorder', 'browserColorScheme',
] satisfies (keyof ThemeParams)[])

/** The shape of a `.theme.json` file from the theme builder. */
export type ThemeFile = { name?: string; params: Record<string, unknown> }

/**
 * Builds a theme from a `.theme.json` file, or from the same object fetched at runtime.
 * Unknown keys are dropped.
 */
export function loadTheme(file: ThemeFile): Theme {
  const params = Object.fromEntries(
    Object.entries(file.params).filter(([name]) => paramNames.has(name)),
  )
  return createTheme(params as Partial<ThemeParams>)
}

const plum = '#a347ba'

/** Prakash, "light". The default. Light background, dark text, the plum accent. */
export const themePrakash = createTheme({
  accentColor: plum,
  browserColorScheme: 'light',
})

/** Ratri, "night". Dark background, light text, the same plum accent. */
export const themeRatri = createTheme({
  backgroundColor: '#1a1d23',
  foregroundColor: '#e6e8eb',
  accentColor: plum,
  browserColorScheme: 'dark',
})

/** Bindu, the dot. The same plum accent, drawn as an open grid: rounder, roomier, column lines, a tinted header, and a faint stripe on alternate rows. */
export const themeBindu = createTheme({
  backgroundColor: '#ffffff',
  foregroundColor: '#221a26',
  accentColor: plum,
  headerBackgroundColor: { ref: 'accentColor', mix: 0.08, onto: 'backgroundColor' },
  oddRowBackgroundColor: { ref: 'foregroundColor', mix: 0.035, onto: 'backgroundColor' },
  headerFontWeight: 700,
  spacing: 11,
  borderRadius: 14,
  columnBorder: true,
  browserColorScheme: 'light',
})
