import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reducedMotion } from '../core/motion.js'

/**
 * Vue « about » (page Agence) : la composition reste à l'écran pendant qu'on défile
 * (styles/views/about.css) et ses éléments grandissent un à un, comme au survol, dans
 * l'ordre de la page (a-propos.html). Le footer n'arrive qu'après le dernier.
 *
 * Ni avec « Réduire les animations », ni sur mobile (la composition y dépasse l'écran).
 * Le ScrollTrigger est créé dans le gsap.context() de la page et annulé quand on la quitte.
 */
export default function about(container) {
  const track = container.querySelector('.agence-track')
  const items = [...container.querySelectorAll('.agence-item')]
  if (!track || !items.length || reducedMotion) return

  const wide = window.matchMedia('(min-width: 721px)')

  // Le trajet est partagé en parts égales ; en haut de page, aucun élément n'est agrandi.
  const update = ({ progress }) => {
    const current = wide.matches && progress > 0 ? Math.min(items.length - 1, Math.floor(progress * items.length)) : -1
    items.forEach((item, i) => item.classList.toggle('is-active', i === current))
  }

  ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', onUpdate: update, onRefresh: update })
}
