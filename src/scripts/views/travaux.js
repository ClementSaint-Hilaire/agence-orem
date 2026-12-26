import { ensureBackdrop, parkedPath } from '../core/modal-backdrop.js'
import { autoplayVideos } from '../core/videos.js'
import { syncEmbeds } from '../core/embeds.js'

/**
 * Vue « travaux » : un cas client, affiché comme une modale (styles/views/travaux.css).
 *
 * - Fond : la page d'où l'on vient, gardée derrière et floutée (transitions/modal.js) ;
 *   en arrivée directe, le visuel d'en-tête du cas, flouté.
 * - Le bouton fermer (et la touche Échap) ramène à cette page, sinon à l'accueil.
 * - En fin de page, le prolongement de l'aperçu du cas suivant s'active (case-next.css).
 * - Les vidéos des galeries jouent quand elles sont à l'écran (core/videos.js) ; les pages
 *   intégrées passent en mise en page compacte sur mobile (core/embeds.js).
 */
export default function travaux(container) {
  const close = container.querySelector('[data-case-close]')
  const hero = container.querySelector('.case-head__media > img')

  ensureBackdrop(hero?.getAttribute('src'))
  document.documentElement.classList.add('is-modal') // navbar masquée (header.css)

  const origin = parkedPath()
  if (origin && close) close.href = origin

  const onKeydown = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) close?.click()
  }
  document.addEventListener('keydown', onKeydown)

  // Prolongement de l'aperçu, pour le rebond en fin de page : seulement une fois en bas,
  // quand le bas du cas (celui de l'aperçu) touche celui de l'écran. Mesuré sur le cas et
  // non sur la page : à la fermeture, il est fixé à l'écran et la page n'a plus de hauteur.
  const floor = container.querySelector('.case-next__floor')
  const onScroll = () => {
    const atEnd = container.getBoundingClientRect().bottom <= innerHeight + 1
    floor?.classList.toggle('is-visible', atEnd)
  }
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)

  const stopVideos = autoplayVideos(container)
  const stopEmbeds = syncEmbeds(container)

  return () => {
    stopVideos()
    stopEmbeds()
    document.removeEventListener('keydown', onKeydown)
    removeEventListener('scroll', onScroll)
    removeEventListener('resize', onScroll)
  }
}
