import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'

/** Utilisée seule quand l'utilisateur a activé « réduire les animations ». */
export const fadeTransition = {
  name: 'fade',

  leave({ current }) {
    return gsap.to(current.container, { autoAlpha: 0, duration: 0.2 })
  },

  beforeEnter() {
    window.scrollTo({ top: 0, behavior: 'instant' })
  },

  enter({ next }) {
    playIntro(next.container)
    return gsap.from(next.container, { autoAlpha: 0, duration: 0.2 })
  },
}
