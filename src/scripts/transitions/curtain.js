import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { ease } from '../core/motion.js'

/**
 * Transition par défaut : un rideau monte, affiche le nom de la page suivante,
 * puis découvre la nouvelle page. (Premier chargement : voir first-load.js.)
 */

const curtain = () => document.querySelector('.curtain')
const label = () => document.querySelector('.curtain__label')

export const curtainTransition = {
  name: 'curtain',

  leave({ next }) {
    label().textContent = next.container?.dataset.title ?? ''

    return gsap
      .timeline()
      .fromTo(curtain(), { yPercent: 100 }, { yPercent: 0, duration: 0.8, ease: ease.curtain })
      .fromTo(label(), { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: ease.out }, 0.45)
  },

  beforeEnter() {
    window.scrollTo({ top: 0, behavior: 'instant' })
  },

  enter({ next }) {
    return reveal(next.container)
  },
}

function reveal(container) {
  return gsap
    .timeline()
    .to(label(), { yPercent: -100, autoAlpha: 0, duration: 0.45, ease: 'power3.in' })
    .to(curtain(), { yPercent: -100, duration: 0.9, ease: ease.curtain }, 0.15)
    .call(playIntro, [container], 0.55)
}
