import { describe, expect, it } from 'vitest'
import { createTheme, loadTheme, themeStyle } from './theme'

describe('themes', () => {
  it('turns params into CSS variables', () => {
    const style = themeStyle(
      createTheme({
        accentColor: '#ff0000',
        spacing: 4,
        rowBorder: true,
        selectedRowBackgroundColor: { ref: 'accentColor', mix: 0.2, onto: 'backgroundColor' },
      }),
    ) as Record<string, string>
    expect(style['--st-theme-accent-color']).toBe('#ff0000')
    expect(style['--st-theme-spacing']).toBe('4px')
    expect(style['--st-theme-row-border']).toBe('1px solid var(--_st-border-color)')
    expect(style['--st-theme-selected-row-background-color']).toBe(
      'color-mix(in srgb, var(--_st-accent-color) 20%, var(--_st-background-color))',
    )
  })

  it('picks a dark color scheme from a dark background', () => {
    const style = themeStyle(createTheme({ backgroundColor: '#101010' })) as Record<string, string>
    expect(style['--st-theme-browser-color-scheme']).toBe('dark')
  })

  it('withParams leaves the original theme alone', () => {
    const base = createTheme({ accentColor: 'red' })
    const next = base.withParams({ accentColor: 'blue' })
    expect(base.params.accentColor).toBe('red')
    expect(next.params.accentColor).toBe('blue')
  })

  it('loadTheme drops unknown keys', () => {
    expect(loadTheme({ params: { accentColor: 'red', loadingBlur: 4, nope: 1 } }).params).toEqual({
      accentColor: 'red',
      loadingBlur: 4,
    })
  })
})
