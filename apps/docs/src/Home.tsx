import { useState } from 'react'
import { ShunyaTable } from '@shunya/table'
import { mathematicianColumns, mathematicians } from './data'
import { setSiteMode, useSiteTheme } from './themes'

export function Home({ githubUrl }: { githubUrl: string }) {
  const [selected, setSelected] = useState(0)
  const { mode, grid } = useSiteTheme()
  const dark = mode === 'dark'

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
          <button type="button" aria-pressed={!dark} onClick={() => setSiteMode('light')}>
            Light
          </button>
          <button type="button" aria-pressed={dark} onClick={() => setSiteMode('dark')}>
            Dark
          </button>
        </div>
        <div className="showcase-card grid-theme">
          <ShunyaTable
            rowData={mathematicians}
            columnDefs={mathematicianColumns}
            theme={grid}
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
