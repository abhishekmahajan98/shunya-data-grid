import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

rmSync(resolve(root, 'dist'), { recursive: true, force: true })

await build({
  absWorkingDir: root,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/index.js',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  packages: 'external',
  plugins: [
    {
      name: 'css-inline',
      setup(build) {
        build.onResolve({ filter: /\.css\?inline$/ }, (args) => ({
          path: resolve(args.resolveDir, args.path.slice(0, -'?inline'.length)),
          namespace: 'css-inline',
        }))
        build.onLoad({ filter: /.*/, namespace: 'css-inline' }, (args) => ({
          contents: `export default ${JSON.stringify(readFileSync(args.path, 'utf8'))}`,
          loader: 'js',
        }))
      },
    },
  ],
})

execFileSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '-p', 'tsconfig.build.json'], {
  cwd: root,
  stdio: 'inherit',
})

cpSync(resolve(root, '../../LICENSE'), resolve(root, 'LICENSE'))
