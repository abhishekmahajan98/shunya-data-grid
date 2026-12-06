import { useState } from 'react'
import { ShunyaTable } from '@shunya/table'
import { mathematicianColumns, mathematicians } from './data'
import { siteDark, siteLight } from './themes'

export function Home({ githubUrl }: { githubUrl: string }) {
  const [selected, setSelected] = useState(0)
  const [dark, setDark] = useState(false)

  return (
    <main className="home">
      <section className="band">
        <div className="band-inner">
          <h1>Sort, filter, group, and pin. One React component.</h1>
          <div className="band-side">
            <p>
              Shunya Table takes column definitions and runs on TanStack
              Table. The grid below is the real component.
            </p>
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
          <button type="button" aria-pressed={!dark} onClick={() => setDark(false)}>
            Light
          </button>
          <button type="button" aria-pressed={dark} onClick={() => setDark(true)}>
            Dark
          </button>
        </div>
        <div className="showcase-card grid-theme">
          <ShunyaTable
            rowData={mathematicians}
            columnDefs={mathematicianColumns}
            theme={dark ? siteDark : siteLight}
            quickFilter
            rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
            onSelectionChanged={({ api }) => setSelected(api.getSelectedRows().length)}
          />
        </div>
        <div className="showcase-caption">
          <p>
            Click a title to sort. Click a row to select it, and Ctrl-click to add more. Search
            looks at every column. Name stays put when you scroll sideways.
          </p>
          <p className="count" aria-live="polite">
            {selected === 0 ? 'Nothing selected' : `${selected} selected`}
          </p>
        </div>
      </section>

      <footer className="foot">
        <span>Shunya Table</span>
        <a href="#/docs">Docs</a>
        <a href={githubUrl}>GitHub</a>
      </footer>
    </main>
  )
}
