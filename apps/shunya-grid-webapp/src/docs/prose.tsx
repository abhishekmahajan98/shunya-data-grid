import type { ReactNode } from 'react'

/** Paragraphs, `-` lists, and `code`. Anything else stays text. */
export function parseProse(source: string): Array<{ type: 'p' | 'ul'; lines: string[] }> {
  return source
    .trim()
    .split(/\n\s*\n/)
    .filter((block) => block.trim() !== '')
    .map((block) => {
      const lines = block.split('\n').map((line) => line.trim()).filter(Boolean)
      const list = lines.length > 0 && lines.every((line) => line.startsWith('- '))
      return list ? { type: 'ul' as const, lines: lines.map((line) => line.slice(2)) } : { type: 'p' as const, lines: [lines.join(' ')] }
    })
}

function inline(text: string): ReactNode[] {
  const parts = text.split('`')
  if (parts.length % 2 === 0) return [text]
  return parts.map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part))
}

export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>
}

export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className ? `prose ${className}` : 'prose'}>
      {parseProse(text).map((block, index) =>
        block.type === 'ul' ? (
          <ul key={index}>
            {block.lines.map((line, lineIndex) => (
              <li key={lineIndex}>{inline(line)}</li>
            ))}
          </ul>
        ) : (
          <p key={index}>{inline(block.lines[0] ?? '')}</p>
        ),
      )}
    </div>
  )
}
