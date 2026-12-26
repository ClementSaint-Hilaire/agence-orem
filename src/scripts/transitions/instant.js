import { playIntro } from '../core/page.js'

/**
 * Transition par défaut, quand aucun élément ne fait le lien entre les deux pages :
 * la nouvelle page s'affiche directement, puis joue son animation d'entrée.
 */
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
