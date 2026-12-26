import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Composants HTML pour un site statique.
 *
 *   <!-- @include project-card slug="alpha" title="Alpha" -->
 *
 * insère src/components/project-card/project-card.html en remplaçant chaque
 * {{ slug }}, {{ title }}… par la valeur passée (chaîne vide si absente).
 * {{ heading ?? h2 }} : valeur par défaut, si la prop est absente.
 * Un passage entre <!-- @if archives --> et <!-- @endif --> n'est gardé que si la prop
 * « archives » est passée et non vide (blocs non imbriqués).
 * Un composant peut en inclure un autre ; l'inclusion peut tenir sur plusieurs lignes.
 * Les commentaires HTML des composants (documentation) ne sont pas recopiés.
 */

const INCLUDE = /<!--\s*@include\s+([\w-]+)([\s\S]*?)-->/g
const PROP = /([\w-]+)="([^"]*)"/g
const SLOT = /\{\{\s*([\w-]+)\s*(?:\?\?\s*([^}]*?)\s*)?\}\}/g
const IF = /<!--\s*@if\s+([\w-]+)\s*-->([\s\S]*?)<!--\s*@endif\s*-->/g
const COMMENT = /<!--(?!\s*@include)[\s\S]*?-->\s*/g // commentaires de doc des composants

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

    // Les composants sont hors de la racine Vite (src/pages) : on les surveille
    // nous-mêmes et on recharge la page quand un .html change.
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
