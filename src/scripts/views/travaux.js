import { gsap } from 'gsap'
import { ease, reducedMotion } from '../core/motion.js'
import { ensureBackdrop, parkedPath } from '../core/modal-backdrop.js'

/**
 * Vue « travaux » : un cas client, affiché comme une modale (styles/views/travaux.css).
 *
 * - Fond : la page d'où l'on vient, gardée derrière et floutée (transitions/modal.js) ;
 *   en arrivée directe, le visuel d'en-tête du cas, flouté.
 * - Le bouton fermer (et la touche Échap) ramène à cette page, sinon à l'accueil.
 * - Les blocs [data-scroll-reveal] apparaissent au scroll.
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

  if (!reducedMotion) {
    for (const el of container.querySelectorAll('[data-scroll-reveal]')) {
      gsap.from(el, {
        autoAlpha: 0,
        y: 40,
        duration: 1,
        ease: ease.out,
        scrollTrigger: { trigger: el, start: 'top 85%' },
      })
    }
  }

  return () => document.removeEventListener('keydown', onKeydown)
}
