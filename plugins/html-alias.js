// Vite résout l'alias @/ au build, pas en dev dans le HTML : on le traduit en /@fs/…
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
