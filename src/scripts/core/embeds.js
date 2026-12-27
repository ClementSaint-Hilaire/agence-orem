/**
 * Protocole avec les pages intégrées : ?layout=compact au chargement sur mobile, puis le message
 * { type: 'case-embed:layout', compact } à chaque changement.
 */
const compact = window.matchMedia('(max-width: 720px)') // même limite que le mobile des cas clients

export function syncEmbeds(container) {
  const frames = [...container.querySelectorAll('iframe[data-embed]')]
  if (!frames.length) return () => {}

  const send = (frame) =>
    frame.contentWindow?.postMessage({ type: 'case-embed:layout', compact: compact.matches }, location.origin)

  // Mesurer au format du cadre, et non à la hauteur donnée : une page en min-height: 100vh peut
  // ainsi raccourcir.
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
    if (compact.matches) {
      const url = new URL(frame.src)
      url.searchParams.set('layout', 'compact')
      frame.src = url.href
    }
    const onLoad = () => {
      send(frame)
      fit(frame)
      frame.contentDocument?.fonts?.ready.then(() => fit(frame))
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
