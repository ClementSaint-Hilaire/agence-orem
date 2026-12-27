import { defineConfig } from 'vite'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import htmlComponents from './plugins/html-components.js'
import htmlAlias from './plugins/html-alias.js'

const root = import.meta.dirname
const src = resolve(root, 'src')
const pages = resolve(src, 'pages')

export default defineConfig({
  root: pages,
  publicDir: resolve(root, 'public'),
  envDir: root,
  resolve: {
    alias: { '@': src },
  },
  plugins: [
    htmlComponents({ dir: resolve(src, 'components') }), // avant htmlAlias, qui traite aussi leurs @/
    htmlAlias({ replacement: src }),
  ],
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    rolldownOptions: { input: findPages(pages) },
  },
})

function findPages(dir) {
  return Object.fromEntries(
    readdirSync(dir, { recursive: true })
      .filter((file) => file.endsWith('.html'))
      .map((file) => [file.replace(/\.html$/, ''), resolve(dir, file)]),
  )
}
