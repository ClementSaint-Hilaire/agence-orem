/**
 * Pages intégrées d'une page (composant media-embed, iframe[data-embed]).
 *
 * - Sur mobile, elles passent en mise en page compacte (sans leur colonne de texte) :
 *   au chargement par le paramètre ?layout=compact, puis à chaque passage de la limite
 *   par un message { type: 'case-embed:layout', compact }. Une page intégrée qui ne
 *   connaît pas ce protocole l'ignore.
 * - Une page intégrée plus haute que son cadre (ex. la carte cadeau, dont le formulaire
 *   passe sous la carte en dessous de 1100 px de large) l'agrandit à sa hauteur, pour
 *   ne pas être coupée. Le cadre garde sinon son format (aspect-ratio).
 *
 * Renvoie une fonction de démontage.
 */
const compact = window.matchMedia('(max-width: 720px)') // même limite que le mobile des cas clients

export function syncEmbeds(container) {
  const frames = [...container.querySelectorAll('iframe[data-embed]')]
  if (!frames.length) return () => {}

  const send = (frame) =>
    frame.contentWindow?.postMessage({ type: 'case-embed:layout', compact: compact.matches }, location.origin)

  // Le cadre reprend son format, puis s'allonge si le contenu dépasse. La page intégrée
  // remplit souvent au moins sa fenêtre (min-height: 100vh) : la mesurer au format du
  // cadre, et non à la hauteur qu'on lui a donnée, lui permet aussi de raccourcir.
  const fit = (frame) => {
    const doc = frame.contentDocument // null pour une page d'un autre site : on la laisse telle quelle
    if (!doc?.body) return
    const box = frame.parentElement
    Object.assign(box.style, { aspectRatio: '', height: '' })
    const height = doc.documentElement.scrollHeight
    // Hauteur fixée sans ratio : avec lui, le cadre s'élargirait d'autant.
    if (height > frame.clientHeight + 1) Object.assign(box.style, { aspectRatio: 'auto', height: `${height}px` })
  }

  for (const frame of frames) {
    // L'iframe est chargée à l'approche (loading="lazy") : on règle son adresse avant.
    if (compact.matches) {
      const url = new URL(frame.src)
      url.searchParams.set('layout', 'compact')
      frame.src = url.href
    }
    const onLoad = () => {
      send(frame)
      fit(frame)
      frame.contentDocument?.fonts?.ready.then(() => fit(frame)) // les polices changent la hauteur du texte
    }
    frame.addEventListener('load', onLoad)
    // Déjà chargée avant le montage de la page (cadre visible dès l'arrivée) ?
    const doc = frame.contentDocument
    if (doc && doc.URL !== 'about:blank' && doc.readyState === 'complete') onLoad()
  }

  let frameRequest = 0
  const onResize = () => {
    cancelAnimationFrame(frameRequest)
    frameRequest = requestAnimationFrame(() => frames.forEach(fit))
  }
  const onChange = () => frames.forEach(send)

  addEventListener('resize', onResize)
  compact.addEventListener('change', onChange)
  return () => {
    cancelAnimationFrame(frameRequest)
    removeEventListener('resize', onResize)
    compact.removeEventListener('change', onChange)
  }
}
