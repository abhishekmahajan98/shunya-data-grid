import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'packages/data-grid/package.json'), 'utf8'))
const file = path.join(root, 'packages/data-grid/src/constants.ts')
fs.writeFileSync(file, `export const SHUNYA_DATA_GRID_VERSION = '${pkg.version}'\n`)
