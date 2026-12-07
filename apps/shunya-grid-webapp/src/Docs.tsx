import { useEffect, useRef, useState } from 'react'
import { CodeBlock } from './CodeBlock'
import { Demo } from './demos'
import { docGroups, examples, type ExampleId } from './examples'

export function Docs({ id, npmUrl, githubUrl }: { id: ExampleId; npmUrl: string; githubUrl: string }) {
  const example = examples.find((item) => item.id === id) ?? examples[0]
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [id])

  return (
    <div className="docs">
      <aside className="docs-nav" aria-label="Documentation">
        <PageLinks current={example.id} />
      </aside>
      <main className="docs-main" ref={mainRef}>
        <PageMenu current={example.id} name={example.name} />
        <h1>{example.title}</h1>
        {example.text ? <p className="lede">{example.text}</p> : null}
        {'install' in example ? (
          <>
            <section className="docs-section">
              <h2>Install</h2>
              <p>{example.install.text}</p>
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
        {'license' in example ? (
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
        {'sections' in example ? (
          example.sections.map((section, index) => (
            <section key={section.title} className="docs-section">
              <h2>{section.title}</h2>
              <p>{section.text}</p>
              <div className="frame grid-theme">
                <Demo id={example.id} section={index} />
              </div>
              <CodeBlock code={section.code} language={'language' in section ? section.language : 'tsx'} />
            </section>
          ))
        ) : 'points' in example ? (
          <section className="docs-section">
            <h2>Render a grid</h2>
            <ul className="docs-points">
              {example.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="frame grid-theme">
              <Demo id={example.id} />
            </div>
            <CodeBlock code={example.code} />
          </section>
        ) : (
          <>
            <div className="frame grid-theme">
              <Demo id={example.id} />
            </div>
            <CodeBlock code={example.code} />
          </>
        )}
        {'note' in example ? (
          <aside className="docs-note">
            <h2>{example.note.title}</h2>
            <p>{example.note.text}</p>
          </aside>
        ) : null}
      </main>
    </div>
  )
}

function PageLinks({ current, onPick }: { current: ExampleId; onPick?: () => void }) {
  return (
    <>
      {docGroups.map((group) => (
        <div key={group.label} className="nav-group">
          <p className="nav-label">{group.label}</p>
          {group.ids.map((id) => {
            const item = examples.find((example) => example.id === id)
            if (!item) return null
            return (
              <a
                key={item.id}
                href={`#/docs/${item.id}`}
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

function PageMenu({ current, name }: { current: ExampleId; name: string }) {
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
        <PageLinks current={current} onPick={() => setOpen(false)} />
      </div>
    </div>
  )
}
