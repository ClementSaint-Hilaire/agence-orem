import { playIntro } from '../core/page.js'

export const instantTransition = {
  name: 'instant',

  beforeEnter() {
    window.scrollTo({ top: 0, behavior: 'instant' })
  },

  // Barba n'applique une transition que si elle a un « leave » ou un « enter ».
  enter({ next }) {
    playIntro(next.container)
  },
}
