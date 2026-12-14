import { useEffect, useRef, useState } from 'react'
import { CodeBlock } from '../components/CodeBlock'
import { Demo } from '../docs/demos'
import type { ExampleId } from '../docs/examples'
import { Inline, Prose } from '../docs/prose'
import { archives, currentDocs, latestVersion, pageHref, type DocPage } from '../docs/versions'

export function Docs({
  id,
  version,
  npmUrl,
  githubUrl,
}: {
  id: string
  version: string | null
  npmUrl: string
  githubUrl: string
}) {
  const docs = currentDocs(version)
  const example = docs.pages.find((item) => item.id === id) ?? docs.pages[0]
  const live = docs.version === null
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [id, docs.version])

  return (
    <div className="docs">
      <aside className="docs-nav" aria-label="Documentation">
        <VersionSelect version={docs.version} pageId={example.id} />
        <PageLinks current={example.id} groups={docs.groups} pages={docs.pages} version={docs.version} />
      </aside>
      <main className="docs-main" ref={mainRef}>
        <PageMenu current={example.id} name={example.name} groups={docs.groups} pages={docs.pages} version={docs.version} />
        <h1>{example.title}</h1>
        {docs.version ? (
          <p className="docs-archived">These pages describe {docs.version}. The running grids are on the latest version.</p>
        ) : null}
        {example.text ? <Prose className="lede" text={example.text} /> : null}
        {example.install ? (
          <>
            <section className="docs-section">
              <h2>Install</h2>
              <Prose text={example.install.text} />
              <CodeBlock code={example.install.code} language="bash" />
            </section>
            <section className="docs-section">
              <h2>npm and GitHub</h2>
              <div className="docs-links">
                <a className="docs-npm" href={npmUrl}>
                  npm package
                </a>
                <a href={githubUrl}>GitHub repository</a>
              </div>
            </section>
          </>
        ) : null}
        {example.license ? (
          <section className="docs-section">
            <h2>License key (there isn’t one)</h2>
            <p>{example.license.hook}</p>
            <p>{example.license.text}</p>
            <p>
              <a className="license-key" href={example.license.href} target="_blank" rel="noreferrer">
                {example.license.link}
              </a>
            </p>
          </section>
        ) : null}
        {example.sections ? (
          example.sections.map((section, index) => (
            <section key={section.title} className="docs-section">
              <h2>{section.title}</h2>
              <Prose text={section.text} />
              {live ? (
                <div className="frame grid-theme">
                  <Demo id={example.id as ExampleId} section={index} />
                </div>
              ) : null}
              <CodeBlock code={section.code} language={section.language ?? 'tsx'} />
            </section>
          ))
        ) : example.points ? (
          <section className="docs-section">
            <h2>Render a grid</h2>
            <ul className="docs-points">
              {example.points.map((point) => (
                <li key={point}>
                  <Inline text={point} />
                </li>
              ))}
            </ul>
            {live ? (
              <div className="frame grid-theme">
                <Demo id={example.id as ExampleId} />
              </div>
            ) : null}
            <CodeBlock code={example.code ?? ''} />
          </section>
        ) : (
          <>
            {live ? (
              <div className="frame grid-theme">
                <Demo id={example.id as ExampleId} />
              </div>
            ) : null}
            <CodeBlock code={example.code ?? ''} />
          </>
        )}
        {example.note ? (
          <aside className="docs-note">
            <h2>{example.note.title}</h2>
            <Prose text={example.note.text} />
          </aside>
        ) : null}
      </main>
    </div>
  )
}

function VersionSelect({ version, pageId }: { version: string | null; pageId: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const label = version ?? `${latestVersion} latest`

  useEffect(() => {
    if (!open) return
    function onPointer(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  function choose(target: string | null) {
    const pages = currentDocs(target).pages
    const id = pages.some((page) => page.id === pageId) ? pageId : pages[0].id
    window.location.hash = pageHref(target, id)
    setOpen(false)
  }

  return (
    <div className={open ? 'docs-version docs-version-open' : 'docs-version'} ref={ref}>
      <span className="docs-version-label">Version</span>
      <button
        type="button"
        className="docs-version-button"
        aria-expanded={open}
        aria-label={`Version, ${label}`}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <span className="chevron" aria-hidden="true" />
      </button>
      <div className="docs-version-list">
        <button type="button" aria-current={version === null ? 'true' : undefined} onClick={() => choose(null)}>
          {latestVersion} latest
        </button>
        {archives.map((archive) => (
          <button
            key={archive.version}
            type="button"
            aria-current={version === archive.version ? 'true' : undefined}
            onClick={() => choose(archive.version)}
          >
            {archive.version}
          </button>
        ))}
      </div>
    </div>
  )
}

function PageLinks({
  current,
  groups,
  pages,
  version,
  onPick,
}: {
  current: string
  groups: { label: string; ids: readonly string[] }[]
  pages: readonly DocPage[]
  version: string | null
  onPick?: () => void
}) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.label} className="nav-group">
          <p className="nav-label">{group.label}</p>
          {group.ids.map((id) => {
            const item = pages.find((page) => page.id === id)
            if (!item) return null
            return (
              <a
                key={item.id}
                href={pageHref(version, item.id)}
                aria-current={item.id === current ? 'page' : undefined}
                onClick={onPick}
              >
                {item.name}
              </a>
            )
          })}
        </div>
      ))}
    </>
  )
}

function PageMenu({
  current,
  name,
  groups,
  pages,
  version,
}: {
  current: string
  name: string
  groups: { label: string; ids: readonly string[] }[]
  pages: readonly DocPage[]
  version: string | null
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointer(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={open ? 'menu menu-open' : 'menu'} ref={ref}>
      <button
        type="button"
        className="menu-button"
        aria-expanded={open}
        aria-controls="docs-menu"
        onClick={() => setOpen((value) => !value)}
      >
        {name}
        <span className="chevron" aria-hidden="true" />
      </button>
      <div className="menu-panel" id="docs-menu">
        <VersionSelect version={version} pageId={current} />
        <PageLinks current={current} groups={groups} pages={pages} version={version} onPick={() => setOpen(false)} />
      </div>
    </div>
  )
}
