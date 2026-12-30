import { ensureBackdrop, isParked, parkedPath } from '../core/modal-backdrop.js'
import { autoplayVideos } from '../core/videos.js'
import { syncEmbeds } from '../core/embeds.js'

export default function travaux(container) {
  const close = container.querySelector('[data-case-close]')
  const hero = container.querySelector(':is(.case-head__media, .article__cover) > img')

  ensureBackdrop(hero?.getAttribute('src'))
  document.documentElement.classList.add('is-modal')

  const origin = parkedPath()
  if (origin && close) close.href = origin

  const onKeydown = (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !isParked(container)) close?.click()
  }
  document.addEventListener('keydown', onKeydown)

  // Mesuré sur le cas et non sur la page : à la fermeture, il est fixé à l'écran et la page n'a
  // plus de hauteur.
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
