import { useSyncExternalStore } from 'react'
import { ShunyaDataGrid } from '@shunyadev/data-grid'
import { compactMathematicianColumns, mathematicianColumns, mathematicians } from '../docs/data'
import { useSiteTheme } from '../theme/themes'

function usePhone() {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia('(max-width: 760px)')
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    () => window.matchMedia('(max-width: 760px)').matches,
  )
}

export function Home({ githubUrl, npmUrl }: { githubUrl: string; npmUrl: string }) {
  const { grid } = useSiteTheme()
  const phone = usePhone()
  const heroTheme = phone ? grid.withParams({ fontSize: 13, headerFontSize: 12, spacing: 4 }) : grid
  const columns = phone ? compactMathematicianColumns : mathematicianColumns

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
                Get Started
              </a>
              <a className="button button-quiet button-npm" href={npmUrl}>
                npm
              </a>
              <a className="button button-quiet button-icon" href={githubUrl} aria-label="GitHub">
                <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="showcase" aria-label="Live grid">
        <div className="showcase-card grid-theme">
          <ShunyaDataGrid
            key={phone ? 'phone' : 'wide'}
            rowData={mathematicians}
            columnDefs={columns}
            theme={heroTheme}
            quickFilter
            columnPanel={!phone}
            rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
            cellSelection
          />
        </div>
      </section>
    </main>
  )
}
