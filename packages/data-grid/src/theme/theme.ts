import type { CSSProperties } from 'react'

export type ColorParam =
  | 'backgroundColor'
  | 'foregroundColor'
  | 'accentColor'
  | 'borderColor'
  | 'headerBackgroundColor'
  | 'headerTextColor'
  | 'footerBackgroundColor'
  | 'footerTextColor'
  | 'cellTextColor'
  | 'mutedTextColor'
  | 'oddRowBackgroundColor'
  | 'rowHoverColor'
  | 'selectedRowBackgroundColor'
  | 'selectedCellBackgroundColor'
  | 'copiedBackgroundColor'
  | 'cellFlashBackgroundColor'
  | 'editableCellBackgroundColor'
  | 'loadingBackgroundColor'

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
  fontWeight: number | string
  headerFontSize: LengthValue
  headerFontWeight: number | string
  /** Weight of a grouped row. Defaults to the text weight. */
  groupRowFontWeight: number | string
  /** Weight of grand total and group total rows. Defaults to the header weight. */
  totalRowFontWeight: number | string
  /** Base unit for padding. Menus and toolbars use this. Header and row padding follow it until set. */
  spacing: LengthValue
  /** Header cell padding. Follows `spacing` when unset. */
  headerSpacing: LengthValue
  /** Body and total row padding. Follows `spacing` when unset. */
  cellSpacing: LengthValue
  borderRadius: LengthValue
  wrapperBorder: BorderValue
  rowBorder: BorderValue
  columnBorder: BorderValue
  /** The line between the grand total row and the data. */
  grandTotalRowBorder: BorderValue
  /** How far `loading` blurs the rows. A number is pixels. */
  loadingBlur: LengthValue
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
  if (typeof value === 'number' && !name.toLowerCase().endsWith('fontweight')) return `${value}px`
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
  'headerTextColor', 'footerBackgroundColor', 'footerTextColor', 'cellTextColor', 'mutedTextColor', 'oddRowBackgroundColor', 'rowHoverColor',
  'selectedRowBackgroundColor', 'selectedCellBackgroundColor', 'copiedBackgroundColor', 'cellFlashBackgroundColor', 'editableCellBackgroundColor', 'loadingBackgroundColor', 'fontFamily', 'fontSize',
  'headerFontSize', 'headerFontWeight', 'fontWeight', 'groupRowFontWeight', 'totalRowFontWeight', 'spacing', 'headerSpacing', 'cellSpacing', 'borderRadius', 'wrapperBorder', 'rowBorder',
  'columnBorder', 'grandTotalRowBorder', 'loadingBlur', 'browserColorScheme',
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

/** Prakash, "light". The default. White background, dark text, a plum accent. */
export const themePrakash = createTheme({
  accentColor: '#a347ba',
  browserColorScheme: 'light',
})

/** Ratri, "night". The same black as the dark page, light text, a light accent so it sits on the purple ground. */
export const themeRatri = createTheme({
  backgroundColor: '#101010',
  foregroundColor: '#f0f0f0',
  accentColor: '#e4e4e4',
  headerBackgroundColor: '#1a1a1a',
  browserColorScheme: 'dark',
})

/** Jamuni, jamun purple. Plum-black ground, warm light text, a lighter plum accent. */
export const themeJamuni = createTheme({
  backgroundColor: '#1f1524',
  foregroundColor: '#efe9f1',
  accentColor: '#c77dd8',
  browserColorScheme: 'dark',
})
