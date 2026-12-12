import { useEffect, useState, type ReactNode } from 'react'
import logoDark from '../assets/shunya-logo-pack/svg/shunya-grid-dark.svg'
import logoLight from '../assets/shunya-logo-pack/svg/shunya-grid-light.svg'
import { Demo } from './pages/Demo'
import { Docs } from './pages/Docs'
import { Home } from './pages/Home'
import { examples } from './docs/examples'
import { archives, currentDocs } from './docs/versions'
import { setTheme, useSiteTheme, type ThemeName } from './theme/themes'

const GITHUB_URL = 'https://github.com/abhishekmahajan98/shunya-data-grid'
const NPM_URL = 'https://www.npmjs.com/package/@shunyadev/data-grid'

function readRoute():
  | { page: 'home' }
  | { page: 'demo' }
  | { page: 'docs'; id: string; version: string | null } {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'demo') return { page: 'demo' }
  if (parts[0] !== 'docs') return { page: 'home' }
  const version = parts[1] === 'v' ? parts[2] : null
  const requested = parts[1] === 'v' ? parts[3] : parts[1]
  if (version && !archives.some((item) => item.version === version)) {
    return { page: 'docs', id: examples[0].id, version: null }
  }
  const pages = currentDocs(version).pages
  const page = pages.find((item) => item.id === requested) ?? pages[0]
  return { page: 'docs', id: page.id, version }
}

const themeIcons: Record<ThemeName, ReactNode> = {
  Jamuni: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3.2" fill="currentColor" />
    </svg>
  ),
  Prakash: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 1.4v1.8M8 12.8v1.8M1.4 8h1.8M12.8 8h1.8M3.2 3.2l1.3 1.3M11.5 11.5l1.3 1.3M12.8 3.2l-1.3 1.3M4.5 11.5l-1.3 1.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  ),
  Ratri: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M9.2 1.8a5.1 5.1 0 1 0 5 6.6 4.2 4.2 0 0 1-5-6.6z" fill="currentColor" />
    </svg>
  ),
}

function ThemeSwitch() {
  const { name } = useSiteTheme()
  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      {(Object.keys(themeIcons) as ThemeName[]).map((option) => (
        <button
          key={option}
          type="button"
          aria-label={option}
          aria-pressed={name === option}
          onClick={() => setTheme(option)}
        >
          {themeIcons[option]}
        </button>
      ))}
    </div>
  )
}

export function App() {
  const { name } = useSiteTheme()
  const [route, setRoute] = useState(readRoute)
  const onDark = route.page === 'home' || name !== 'Prakash'

  useEffect(() => {
    function onHashChange() {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (route.page !== 'docs' || route.version !== null || !window.location.hash.includes('/docs/v/')) return
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/docs/${route.id}`)
  }, [route])

  return (
    <>
      <header className={route.page === 'home' ? 'top top-dark' : 'top'}>
        <a className="brand" href="#/">
          <img className="wordmark" src={onDark ? logoDark : logoLight} alt="shunya.grid" />
        </a>
        <div className="top-end">
          <nav className="top-links" aria-label="Site">
            <a className="top-docs" href="#/docs" aria-current={route.page === 'docs' ? 'page' : undefined}>
              Docs
            </a>
            <a className="top-docs" href="#/demo" aria-current={route.page === 'demo' ? 'page' : undefined}>
              Demo
            </a>
            <a className="top-npm" href={NPM_URL}>
              npm
            </a>
            <a className="top-icon" href={GITHUB_URL} aria-label="GitHub">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"
                />
              </svg>
            </a>
          </nav>
          <ThemeSwitch />
        </div>
      </header>
      {route.page === 'home' ? (
        <Home githubUrl={GITHUB_URL} npmUrl={NPM_URL} />
      ) : route.page === 'demo' ? (
        <Demo />
      ) : (
        <Docs id={route.id} version={route.version} githubUrl={GITHUB_URL} npmUrl={NPM_URL} />
      )}
    </>
  )
}
