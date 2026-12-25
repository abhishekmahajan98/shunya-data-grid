import { docGroups, examples } from './examples'

const SITE = 'https://shunya-data-grid.abhishek-mahajan314.workers.dev'

type Page = (typeof examples)[number]

function blurb(page: Page): string {
  const source = page.text.trim() || ('points' in page ? page.points[0] : '') || ('install' in page ? page.install.text : '')
  const line = source.split(/\n\s*\n/)[0]?.replace(/\s+/g, ' ').trim() ?? page.name
  const sentence = line.match(/^.*?[.!?](?:\s|$)/)
  return (sentence?.[0] ?? line).trim()
}

function pageUrl(id: string): string {
  return `${SITE}/#/docs/${id}`
}

function codeBlock(code: string, language: string): string {
  return ['```' + language, code.trim(), '```', ''].join('\n')
}

function pageBody(page: Page): string[] {
  const lines = [`## ${page.title}`, '', pageUrl(page.id), '']
  if (page.text.trim()) lines.push(page.text.trim(), '')
  if ('install' in page) {
    lines.push('### Install', '', page.install.text.trim(), '', codeBlock(page.install.code, 'bash'))
  }
  if ('license' in page) {
    lines.push('### License key (there isn’t one)', '', page.license.hook, '', page.license.text.trim(), '')
  }
  if ('points' in page) {
    lines.push('### Render a grid', '')
    for (const point of page.points) lines.push(`- ${point}`)
    lines.push('')
    if ('code' in page) lines.push(codeBlock(page.code, 'tsx'))
  } else if ('sections' in page) {
    for (const section of page.sections) {
      lines.push(`### ${section.title}`, '', section.text.trim(), '', codeBlock(section.code, 'tsx'))
    }
  } else if ('code' in page) {
    lines.push(codeBlock(page.code, 'tsx'))
  }
  if ('note' in page) lines.push(`### ${page.note.title}`, '', page.note.text.trim(), '')
  return lines
}

/** Index at /llms.txt, and the current pages as one file at /llms-full.txt. */
export function llmsFiles(): { index: string; full: string } {
  const byId = new Map(examples.map((page) => [page.id, page]))
  const index = [
    '# Shunya Grid',
    '',
    '> A React data grid. `rowData` is an array of objects, and each column `field` is a key on those objects.',
    '',
    `These are the current docs, \`0.3.x\`. The live site is ${SITE}.`,
    `The complete text of every page is [llms-full.txt](${SITE}/llms-full.txt).`,
    'Older 0.1 and 0.2 pages stay on the site for reference. They are not this API.',
    '',
  ]
  const full = [
    '# Shunya Grid',
    '',
    '> A React data grid. `rowData` is an array of objects, and each column `field` is a key on those objects.',
    '',
    `Current docs (\`0.3.x\`). Live site: ${SITE}.`,
    '',
  ]
  for (const group of docGroups) {
    index.push(`## ${group.label}`, '')
    for (const id of group.ids) {
      const page = byId.get(id)
      if (!page) continue
      index.push(`- [${page.name}](${pageUrl(page.id)}): ${blurb(page)}`)
      full.push(...pageBody(page))
    }
    index.push('')
  }
  return { index: index.join('\n'), full: full.join('\n') }
}
