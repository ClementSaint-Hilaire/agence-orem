import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reducedMotion } from '../core/motion.js'

export default function about(container) {
  const track = container.querySelector('.agence-track')
  const items = [...container.querySelectorAll('.agence-item')]
  if (!track || !items.length || reducedMotion) return

  const wide = window.matchMedia('(min-width: 721px)')

  const update = ({ progress }) => {
    const current = wide.matches && progress > 0 ? Math.min(items.length - 1, Math.floor(progress * items.length)) : -1
    items.forEach((item, i) => item.classList.toggle('is-active', i === current))
  }

  ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', onUpdate: update, onRefresh: update })
}
