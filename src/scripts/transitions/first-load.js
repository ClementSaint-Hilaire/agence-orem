import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { priorityImages } from '../core/images.js'
import { revealHeader } from '@/components/header/header.js'

/**
 * Premier chargement du site, quelle que soit la page d'arrivée (le « once » de Barba).
 *
 * Dès le premier affichage, html.is-loading (posé par le composant head) met un écran
 * noir sur la page et masque la navbar. Ici :
 * 1. l'écran noir s'efface sans glisser : d'un coup sur l'accueil, dont le fond est déjà
 *    noir (l'apparition se fait donc sur le logo), en fondu sur les autres pages ;
 * 2. l'animation d'entrée de la page démarre aussitôt ;
 * 3. la navbar descend à sa place une fois cette animation terminée
 *    (sur l'accueil : quand l'intro du hero est finie).
 */
export const firstLoadTransition = {
  name: 'first-load',

  async once({ next }) {
    const instant = next.namespace === 'home'

    // L'écran noir attend le visuel principal de la page, s'il y en a un (ex. en-tête d'un cas client).
    await priorityImages(next.container, 1500)

    playIntro(next.container).then(revealHeader)

    return hideCover(instant ? 0 : 0.6)
  },
}

function hideCover(duration) {
  const cover = document.querySelector('.curtain')

  return gsap.to(cover, {
    autoAlpha: 0,
    duration,
    ease: 'power2.out',
    onComplete() {
      // L'écran noir redevient le rideau des transitions, rangé sous l'écran.
      // yPercent est posé avant de retirer la classe : GSAP part de « transform: none ».
      gsap.set(cover, { yPercent: 100, clearProps: 'opacity,visibility' })
      document.documentElement.classList.remove('is-loading')
    },
  })
}
