import { useEffect, useState } from 'react'
import { Docs } from './Docs'
import { examples, type ExampleId } from './examples'
import { Home } from './Home'

const GITHUB_URL = 'https://github.com/abhishekmahajan98/shunya_table'

function readRoute(): { page: 'home' } | { page: 'docs'; id: ExampleId } {
  const [section, id] = window.location.hash.replace(/^#\/?/, '').split('/')
  if (section !== 'docs') return { page: 'home' }
  const example = examples.find((item) => item.id === id) ?? examples[0]
  return { page: 'docs', id: example.id }
}

export function App() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    function onHashChange() {
      setRoute(readRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <>
      <header className={route.page === 'home' ? 'top top-dark' : 'top'}>
        <a className="brand" href="#/">
          <span className="mark" aria-hidden="true" />
          Shunya Table
        </a>
        <nav className="top-links" aria-label="Site">
          <a href="#/docs" aria-current={route.page === 'docs' ? 'page' : undefined}>
            Docs
          </a>
          <a href={GITHUB_URL}>GitHub</a>
        </nav>
      </header>
      {route.page === 'home' ? <Home githubUrl={GITHUB_URL} /> : <Docs id={route.id} />}
    </>
  )
}
