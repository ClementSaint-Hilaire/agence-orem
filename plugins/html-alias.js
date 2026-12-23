/**
 * Permet d'écrire src="@/scripts/main.js" ou href="@/styles/main.css" dans le HTML.
 *
 * Au build, Vite résout déjà l'alias. En dev, il ne le fait pas dans le HTML :
 * ce plugin le traduit en /@fs/… (chemin que Vite utilise pour servir un fichier
 * situé hors de sa racine, ici src/pages).
 */
export default function htmlAlias({ replacement }) {
  let dev = false

  return {
    name: 'html-alias',
    configResolved(config) {
      dev = config.command === 'serve'
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        dev ? html.replace(/(\s(?:src|href)=["'])@\//g, `$1/@fs${encodeURI(replacement)}/`) : html,
    },
  }
}
