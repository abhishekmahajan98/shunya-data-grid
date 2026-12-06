import { ShunyaDataGrid } from '@shunyadev/data-grid'
import { mathematicianColumns, mathematicians } from './data'
import { useSiteTheme } from './themes'

export function Home({ githubUrl }: { githubUrl: string }) {
  const { grid } = useSiteTheme()

  return (
    <main className="home">
      <section className="band">
        <div className="band-inner">
          <div className="band-copy">
            <h1>
              <span className="band-line">
                Shunya (<span className="band-devanagari" lang="sa">शून्य</span>) means zero.
              </span>
              <span className="band-accent">As in $0, forever.</span>
            </h1>
            <p>Shunya Grid is a React data grid. MIT licensed, so make it yours.</p>
            <div className="install">
              <code>pnpm add @shunyadev/data-grid</code>
            </div>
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
        <div className="showcase-card grid-theme">
          <ShunyaDataGrid
            rowData={mathematicians}
            columnDefs={mathematicianColumns}
            theme={grid}
            quickFilter
            rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
            cellSelection
          />
        </div>
      </section>
    </main>
  )
}
