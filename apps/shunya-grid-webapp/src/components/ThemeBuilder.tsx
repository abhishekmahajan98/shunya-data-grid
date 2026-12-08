import { useRef, useState, type ReactNode } from 'react'
import {
  ShunyaDataGrid,
  createTheme,
  loadTheme,
  themeRatri,
  themePrakash,
  themeJamuni,
  type ColorParam,
  type ThemeParams,
} from '@shunyadev/data-grid'
import { CodeBlock } from './CodeBlock'
import { people } from '../docs/data'

type Params = Partial<ThemeParams>

const presets: [string, Params][] = [
  ['Prakash', themePrakash.params],
  ['Ratri', themeRatri.params],
  ['Jamuni', themeJamuni.params],
]

const keyColors: [ColorParam, string, string][] = [
  ['backgroundColor', 'Background', '#ffffff'],
  ['foregroundColor', 'Text', '#181d1f'],
  ['accentColor', 'Accent', '#2563eb'],
]

// The last value is the key color the picker shows while the color is mixed automatically.
const derivedColors: [ColorParam, string, ColorParam, string?][] = [
  ['borderColor', 'Borders', 'foregroundColor'],
  ['headerBackgroundColor', 'Header background', 'backgroundColor'],
  ['headerTextColor', 'Header text', 'foregroundColor'],
  ['footerBackgroundColor', 'Total row background', 'backgroundColor'],
  ['footerTextColor', 'Total row text', 'foregroundColor'],
  ['cellTextColor', 'Cell text', 'foregroundColor'],
  ['mutedTextColor', 'Muted text', 'foregroundColor'],
  ['oddRowBackgroundColor', 'Striped rows', 'backgroundColor'],
  ['rowHoverColor', 'Row hover', 'accentColor'],
  ['selectedRowBackgroundColor', 'Selected row', 'accentColor'],
  ['selectedCellBackgroundColor', 'Selected cell', 'accentColor'],
  ['copiedBackgroundColor', 'Copy flash', 'accentColor'],
  ['editableCellBackgroundColor', 'Editable cell', 'backgroundColor', '#c4a574'],
]

const fonts: [string, string][] = [
  ['system-ui, -apple-system, "Segoe UI", sans-serif', 'System'],
  ["'Schibsted Grotesk', system-ui, sans-serif", 'Schibsted Grotesk'],
  ["Georgia, 'Times New Roman', serif", 'Georgia'],
  ["'JetBrains Mono', ui-monospace, monospace", 'JetBrains Mono'],
]

const sizes: [keyof ThemeParams, string, number, number, number][] = [
  ['fontSize', 'Font size', 11, 18, 14],
  ['fontWeight', 'Text weight', 400, 800, 400],
  ['headerFontSize', 'Header font size', 11, 18, 14],
  ['headerFontWeight', 'Header weight', 400, 800, 600],
  ['groupRowFontWeight', 'Group row weight', 400, 800, 400],
  ['totalRowFontWeight', 'Total row weight', 400, 800, 600],
  ['spacing', 'Spacing', 4, 14, 8],
  ['headerSpacing', 'Header spacing', 4, 14, 8],
  ['cellSpacing', 'Row spacing', 4, 14, 8],
  ['borderRadius', 'Corner radius', 0, 20, 8],
]

const borders: [keyof ThemeParams, string, boolean][] = [
  ['wrapperBorder', 'Outer border', true],
  ['rowBorder', 'Row lines', true],
  ['columnBorder', 'Column lines', false],
  ['grandTotalRowBorder', 'Grand total line', true],
]

function hexOr(value: unknown, fallback: string) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
}

function fileName(name: string) {
  return `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'theme'}.theme.json`
}

export function ThemeBuilder() {
  const [name, setName] = useState('My theme')
  const [params, setParams] = useState<Params>({ ...themePrakash.params })
  const [preset, setPreset] = useState('Prakash')
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  function set<K extends keyof ThemeParams>(key: K, value: ThemeParams[K] | undefined) {
    setParams((current) => {
      const next = { ...current }
      if (value === undefined) delete next[key]
      else next[key] = value
      return next
    })
  }

  function row(key: keyof ThemeParams, label: string, control: ReactNode) {
    return (
      <div key={key} className="row">
        <span>{label}</span>
        <span className="row-controls">
          {params[key] === undefined ? (
            <span className="auto">Default</span>
          ) : (
            <button type="button" className="link" onClick={() => set(key, undefined)}>
              Reset
            </button>
          )}
          {control}
        </span>
      </div>
    )
  }

  const json = JSON.stringify({ name, params }, null, 2)

  function download() {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = fileName(name)
    link.click()
    URL.revokeObjectURL(url)
  }

  async function open(file: File) {
    try {
      const data = JSON.parse(await file.text())
      if (!data || typeof data.params !== 'object') throw new Error('No "params" object')
      setParams({ ...loadTheme(data).params })
      setName(typeof data.name === 'string' ? data.name : file.name.replace(/\.theme\.json$|\.json$/, ''))
      setPreset('')
      setError('')
    } catch (reason) {
      setError(`Could not read ${file.name}: ${reason instanceof Error ? reason.message : reason}`)
    }
  }

  return (
    <div className="builder">
      <div className="builder-top">
        <label className="field">
          Name
          <input type="text" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <div className="field">
          Start from
          <div className="segmented" role="group" aria-label="Start from">
            {presets.map(([label, values]) => (
              <button
                key={label}
                type="button"
                aria-pressed={preset === label}
                onClick={() => {
                  setParams({ ...values })
                  setPreset(label)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ShunyaDataGrid
        rowData={people}
        columnDefs={[
          { field: 'name', headerName: 'Name', aggFunc: 'count' },
          { field: 'department', headerName: 'Department', rowGroup: true },
          { field: 'role', headerName: 'Role', editable: true },
          { field: 'years', headerName: 'Years', aggFunc: 'sum' },
        ]}
        grandTotalRow="pinnedBottom"
        theme={createTheme(params)}
        quickFilter
        defaultColDef={{ flex: 1 }}
        rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
        cellSelection
      />

      <p className="hint">
        A preset copies every value it sets. Anything marked Default stays out of the file, so the grid
        uses its own default and your CSS can set it, for example <code>--st-accent-color</code>.
      </p>

      <div className="builder-groups">
        <fieldset>
          <legend>Key colors</legend>
          {keyColors.map(([key, label, fallback]) =>
            row(
              key,
              label,
              <input
                type="color"
                aria-label={label}
                value={hexOr(params[key], fallback)}
                onChange={(event) => set(key, event.target.value)}
              />,
            ),
          )}
          <p className="hint">Every other color is mixed from these three until you set it.</p>
        </fieldset>

        <fieldset>
          <legend>Colors</legend>
          {derivedColors.map(([key, label, from, swatch]) =>
            row(
              key,
              label,
              <input
                type="color"
                aria-label={label}
                value={hexOr(
                  params[key] ?? swatch ?? params[from],
                  keyColors.find(([name]) => name === from)![2],
                )}
                onChange={(event) => set(key, event.target.value)}
              />,
            ),
          )}
        </fieldset>

        <fieldset>
          <legend>Type and spacing</legend>
          {row(
            'fontFamily',
            'Font',
            <select
              aria-label="Font"
              value={params.fontFamily ?? fonts[0]![0]}
              onChange={(event) => set('fontFamily', event.target.value)}
            >
              {fonts.some(([value]) => value === (params.fontFamily ?? fonts[0]![0])) ? null : (
                <option value={params.fontFamily}>{params.fontFamily?.split(',')[0]?.replace(/["']/g, '')}</option>
              )}
              {fonts.map(([value, label]) => (
                <option key={label} value={value}>
                  {label}
                </option>
              ))}
            </select>,
          )}
          {sizes.map(([key, label, min, max, fallback]) => {
            const value = typeof params[key] === 'number' ? (params[key] as number) : fallback
            return row(
              key,
              label,
              <>
                <input
                  type="range"
                  aria-label={label}
                  min={min}
                  max={max}
                  step={key.endsWith('FontWeight') ? 100 : 1}
                  value={value}
                  onChange={(event) => set(key, Number(event.target.value))}
                />
                <output>{value}</output>
              </>,
            )
          })}
        </fieldset>

        <fieldset>
          <legend>Borders and controls</legend>
          {borders.map(([key, label, fallback]) =>
            row(
              key,
              label,
              <input
                type="checkbox"
                aria-label={label}
                checked={typeof params[key] === 'boolean' ? (params[key] as boolean) : fallback}
                onChange={(event) => set(key, event.target.checked)}
              />,
            ),
          )}
          {row(
            'browserColorScheme',
            'Native controls',
            <select
              aria-label="Native controls"
              value={params.browserColorScheme ?? ''}
              onChange={(event) =>
                set('browserColorScheme', (event.target.value || undefined) as 'light' | 'dark' | undefined)
              }
            >
              <option value="">Match background</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>,
          )}
        </fieldset>
      </div>

      <div className="builder-actions">
        <button type="button" className="button button-primary" onClick={download}>
          Export theme
        </button>
        <button type="button" className="button button-line" onClick={() => fileInput.current?.click()}>
          Import theme
        </button>
        <span className="auto">Exports {fileName(name)}. Import loads a saved file back in to edit.</span>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void open(file)
            event.target.value = ''
          }}
        />
        {error ? <p className="error">{error}</p> : null}
      </div>

      <CodeBlock code={json} language="json" />
    </div>
  )
}
