import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { llmsFiles } from './src/docs/llms'

function llmsTxt(): Plugin {
  const body = (url: string | undefined) => {
    const path = url?.split('?')[0]
    if (path === '/llms.txt') return llmsFiles().index
    if (path === '/llms-full.txt') return llmsFiles().full
    return null
  }
  return {
    name: 'llms-txt',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const text = body(req.url)
        if (text == null) return next()
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(text)
      })
    },
    generateBundle() {
      const files = llmsFiles()
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: files.index })
      this.emitFile({ type: 'asset', fileName: 'llms-full.txt', source: files.full })
    },
  }
}

export default defineConfig({
  plugins: [react(), llmsTxt()],
  server: { port: 5173 },
  build: {
    // preview.html is a dev page for the local grid. The published site stays on index.html.
    rollupOptions: { input: 'index.html' },
  },
})
