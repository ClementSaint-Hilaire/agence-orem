import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const INCLUDE = /<!--\s*@include\s+([\w-]+)([\s\S]*?)-->/g
const PROP = /([\w-]+)="([^"]*)"/g
const SLOT = /\{\{\s*([\w-]+)\s*(?:\?\?\s*([^}]*?)\s*)?\}\}/g
const IF = /<!--\s*@if\s+([\w-]+)\s*-->([\s\S]*?)<!--\s*@endif\s*-->/g
const COMMENT = /<!--(?!\s*@include)[\s\S]*?-->\s*/g

export default function htmlComponents({ dir }) {
  function render(html, parents = []) {
    return html.replace(INCLUDE, (_, name, attrs) => {
      if (parents.includes(name)) {
        throw new Error(`[html-components] boucle d'inclusion : ${[...parents, name].join(' → ')}`)
      }
      const file = join(dir, name, `${name}.html`)
      if (!existsSync(file)) {
        throw new Error(`[html-components] composant « ${name} » introuvable (attendu : ${file})`)
      }
      const props = Object.fromEntries([...attrs.matchAll(PROP)].map(([, key, value]) => [key, value]))
      const content = readFileSync(file, 'utf8')
        .replace(IF, (_, key, block) => (props[key] ? block : '')) // avant COMMENT, qui retirerait les balises @if
        .replace(COMMENT, '')
        .trim()
        .replace(SLOT, (_, key, fallback) => props[key] ?? fallback ?? '')
      return render(content, [...parents, name])
    })
  }

  return {
    name: 'html-components',

    // « pre » : avant Vite, pour qu'il traite aussi les <script>/<link> des composants.
    transformIndexHtml: { order: 'pre', handler: (html) => render(html) },

    // Les composants sont hors de la racine Vite (src/pages) : on les surveille nous-mêmes.
    configureServer(server) {
      server.watcher.add(dir)
    },
    hotUpdate({ file }) {
      if (this.environment.name !== 'client' || !file.startsWith(dir) || !file.endsWith('.html')) return
      this.environment.hot.send({ type: 'full-reload' })
      return []
    },
  }
}
