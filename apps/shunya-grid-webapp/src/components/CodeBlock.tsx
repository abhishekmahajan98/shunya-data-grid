import { useState } from 'react'
import { Highlight, themes } from 'prism-react-renderer'

export function CodeBlock({ code, language = 'tsx' }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false)
  const source = code.trim()

  return (
    <figure className="code">
      <figcaption className="code-bar">
        <span>{language}</span>
        <button
          type="button"
          onClick={() => {
            const done = () => {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 2000)
            }
            navigator.clipboard.writeText(source).then(done).catch(() => {
              const area = document.createElement('textarea')
              area.value = source
              document.body.appendChild(area)
              area.select()
              document.execCommand('copy')
              area.remove()
              done()
            })
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <Highlight theme={themes.oneDark} code={source} language={language}>
        {({ style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className="code-pre"
            style={{
              ...style,
              background: 'var(--code-bg)',
              margin: 0,
              padding: '16px 18px',
              fontFamily: 'var(--mono)',
              fontSize: 13,
              lineHeight: 1.65,
            }}
          >
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })}>
                {line.map((token, key) => (
                  <span key={key} {...getTokenProps({ token })} />
                ))}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </figure>
  )
}
