import { useEffect, useState } from 'react'
import { ShunyaTable, themeBindu, themePrakash, themeRatri } from '@shunya/table'
import { mathematicianColumns, mathematicians } from './data'
import { setSiteMode } from './themes'

const builtIn = { Prakash: themePrakash, Ratri: themeRatri, Bindu: themeBindu }
type BuiltInName = keyof typeof builtIn
const themeKey = 'hero-theme'

function readTheme(): BuiltInName {
  const saved = localStorage.getItem(themeKey) ?? localStorage.getItem('site-theme')
  if (saved === 'Prakash' || saved === 'Ratri' || saved === 'Bindu') return saved
  return saved === 'dark' ? 'Ratri' : 'Bindu'
}

export function Home({ githubUrl }: { githubUrl: string }) {
  const [selected, setSelected] = useState(0)
  const [name, setName] = useState<BuiltInName>(readTheme)

  useEffect(() => {
    setSiteMode(name === 'Ratri' ? 'dark' : 'light')
  }, [name])

  function pick(next: BuiltInName) {
    localStorage.setItem(themeKey, next)
    setName(next)
  }

  return (
    <main className="home">
      <section className="band">
        <div className="band-inner">
          <div className="band-copy">
            <h1>
              Shunya means zero.
              <span className="band-accent">As in $0, forever.</span>
            </h1>
            <p>The React data grid with every feature and no invoice.</p>
            <div className="actions">
              <a className="button button-primary" href="#/docs">
                Read the docs
              </a>
              <a className="button button-quiet" href={githubUrl}>
                View on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="showcase" aria-label="Live grid">
        <div className="segmented segmented-band" role="group" aria-label="Grid theme">
          {(Object.keys(builtIn) as BuiltInName[]).map((option) => (
            <button key={option} type="button" aria-pressed={name === option} onClick={() => pick(option)}>
              {option}
            </button>
          ))}
        </div>
        <div className="showcase-card grid-theme">
          <ShunyaTable
            rowData={mathematicians}
            columnDefs={mathematicianColumns}
            theme={builtIn[name]}
            quickFilter
            rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
            onSelectionChanged={({ api }) => setSelected(api.getSelectedRows().length)}
          />
        </div>
        <div className="showcase-caption">
          <p>Sort, search, select, and scroll. This is the real component.</p>
          <p className="count" aria-live="polite">
            {selected === 0 ? 'Nothing selected' : `${selected} selected`}
          </p>
        </div>
      </section>
    </main>
  )
}
