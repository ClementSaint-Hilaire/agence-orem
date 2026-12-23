import { defineConfig } from 'vite'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import htmlComponents from './plugins/html-components.js'
import htmlAlias from './plugins/html-alias.js'

const root = import.meta.dirname
const src = resolve(root, 'src')
const pages = resolve(src, 'pages')

export default defineConfig({
  root: pages, // un fichier de src/pages = une URL du site
  publicDir: resolve(root, 'public'), // copié tel quel (images, polices, favicon)
  envDir: root,
  resolve: {
    alias: { '@': src }, // @/scripts/…, @/styles/…, @/components/…
  },
  plugins: [
    htmlComponents({ dir: resolve(src, 'components') }), // d'abord les composants…
    htmlAlias({ replacement: src }), // …puis les @/ qu'ils contiennent
  ],
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    rolldownOptions: { input: findPages(pages) },
  },
})

// Toutes les pages .html de src/pages, sous-dossiers compris.
// Ajouter une page = créer le fichier, rien d'autre à déclarer.
function findPages(dir) {
  return Object.fromEntries(
    readdirSync(dir, { recursive: true })
      .filter((file) => file.endsWith('.html'))
      .map((file) => [file.replace(/\.html$/, ''), resolve(dir, file)]),
  )
}
