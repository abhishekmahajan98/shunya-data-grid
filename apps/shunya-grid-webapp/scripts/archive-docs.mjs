#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'src')
const docsDir = path.join(src, 'docs')
const versionsPath = path.join(docsDir, 'versions.ts')
const examplesPath = path.join(docsDir, 'examples.ts')
const archivesDir = path.join(docsDir, 'archives')
const indexPath = path.join(archivesDir, 'index.ts')

const nextVersion = process.argv[2]
if (!nextVersion || !/^\d+\.\d+\.x$/.test(nextVersion)) {
  console.error('Usage: pnpm archive-docs <next-version>')
  console.error('Example: pnpm archive-docs 0.2.x')
  process.exit(1)
}

const versionsText = fs.readFileSync(versionsPath, 'utf8')
const currentMatch = versionsText.match(/export const latestVersion = '([^']+)'/)
if (!currentMatch) {
  console.error('Could not read latestVersion from versions.ts')
  process.exit(1)
}
const currentVersion = currentMatch[1]
if (currentVersion === nextVersion) {
  console.error(`latestVersion is already ${nextVersion}`)
  process.exit(1)
}

const fileName = `${currentVersion}.ts`
const archivePath = path.join(archivesDir, fileName)
if (fs.existsSync(archivePath)) {
  console.error(`Archive already exists: src/docs/archives/${fileName}`)
  process.exit(1)
}

const examplesText = fs.readFileSync(examplesPath, 'utf8')
const snapshot = examplesText
  .replace(/^export type ExampleId = .+\n/m, '')
  .replace(
    /export const docGroups: \{ label: string; ids: ExampleId\[\] \}\[] =/,
    'export const docGroups: { label: string; ids: string[] }[] =',
  )
const archiveSource = `import type { DocArchive } from '../versions'

${snapshot.trim()}

export const archive: DocArchive = {
  version: ${JSON.stringify(currentVersion)},
  groups: docGroups,
  pages: examples as unknown as DocArchive['pages'],
}
`

fs.writeFileSync(archivePath, `${archiveSource}\n`)

const exportName = `archive${currentVersion.replace(/\W+/g, '_')}`
const importLine = `import { archive as ${exportName} } from './${currentVersion}'`
let indexText = fs.readFileSync(indexPath, 'utf8')
if (!indexText.includes(importLine)) {
  indexText = `${importLine}\n${indexText}`
}
if (/export const archives: DocArchive\[] = \[\]/.test(indexText)) {
  indexText = indexText.replace(
    /export const archives: DocArchive\[] = \[\]/,
    `export const archives: DocArchive[] = [${exportName}]`,
  )
} else if (/export const archives: DocArchive\[] = \[([^\]]*)\]/.test(indexText)) {
  indexText = indexText.replace(/export const archives: DocArchive\[] = \[([^\]]*)\]/, (_, list) => {
    const items = list
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    if (!items.includes(exportName)) items.push(exportName)
    return `export const archives: DocArchive[] = [${items.join(', ')}]`
  })
} else {
  console.error('Could not update archives/index.ts')
  process.exit(1)
}
fs.writeFileSync(indexPath, indexText)

fs.writeFileSync(versionsPath, versionsText.replace(currentMatch[0], `export const latestVersion = '${nextVersion}'`))

console.log(`Archived current docs as ${currentVersion} → src/docs/archives/${fileName}`)
console.log(`latestVersion is now ${nextVersion}`)
console.log('src/docs/examples.ts is unchanged. Edit it for the new docs, then bump the website grid dependency.')
