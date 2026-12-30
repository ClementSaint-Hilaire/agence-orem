import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { ease } from '../core/motion.js'
import { isMenuOpen } from '@/components/menu-mobile/menu-mobile.js'

// data-shared et non data-flip-id : GSAP Flip pose lui-même des data-flip-id (ex. trait du menu).

// data-shared vide = pas partagé (composant media appelé sans prop « shared »)
const SHARED = '[data-shared]:not([data-shared=""])'

let pair = null
let running = null

/** La page suivante s'ouvre toujours en haut : sans visuel d'arrivée visible à cet endroit, c'est « instant » qui joue. */
export const sharedElementTransition = {
  name: 'shared-element',

  // Règle Barba : la page suivante est déjà chargée quand elle est évaluée.
  to: { custom: (data) => Boolean((pair = findSharedElement(data))) },

  leave({ current }) {
    running = { clone: freezeClone(pair.from), target: pair.to }
    pair = null

    return gsap.to(current.container, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' })
  },

  beforeEnter({ next }) {
    gsap.set(next.container, { autoAlpha: 0 })
    window.scrollTo({ top: 0, behavior: 'instant' })
  },

  enter({ next }) {
    const { clone, target } = running

    return gsap
      .timeline({ onComplete: () => (running = null) })
      .add(morphClone(clone, target), 0)
      .to(next.container, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.55)
      .call(playIntro, [next.container], 0.6)
  },
}

const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
const cornersOf = (el) => {
  const style = getComputedStyle(el)
  return Object.fromEntries(CORNERS.map((corner) => [corner, style[corner]]))
}

export function freezeClone(el) {
  const rect = el.getBoundingClientRect()
  const clone = el.cloneNode(true)
  for (const shared of [clone, ...clone.querySelectorAll('[data-shared]')]) shared.removeAttribute('data-shared')
  Object.assign(clone.style, {
    position: 'fixed',
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: 0,
    transform: 'none',
    translate: 'none',
    transition: 'none',
    ...cornersOf(el), // coin par coin : la cible peut n'avoir que deux coins arrondis
  })
  document.querySelector('.flip-layer').append(clone)
  el.style.visibility = 'hidden'
  return clone
}

export function morphClone(clone, target, { fadeOut = 0, ready, onComplete, ...vars } = {}) {
  const rect = target.getBoundingClientRect()
  target.style.visibility = 'hidden'

  const handOver = () => {
    target.style.visibility = ''
    const done = () => {
      clone.remove()
      onComplete?.()
    }
    if (fadeOut) gsap.to(clone, { autoAlpha: 0, duration: fadeOut, ease: 'power2.inOut', onComplete: done })
    else done()
  }

  return gsap.to(clone, {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    ...cornersOf(target),
    duration: 1.2,
    ease: ease.morph,
    ...vars,
    onComplete: () => (ready ? ready.then(handOver) : handOver()),
  })
}

function findSharedElement({ trigger, current, next }) {
  if (!next?.container || isMenuOpen()) return null // le menu mobile couvre la page : morphing invisible

  const clicked = trigger instanceof Element ? (trigger.closest(SHARED) ?? trigger.querySelector(SHARED)) : null
  const sources = clicked ? [clicked] : [...current.container.querySelectorAll(SHARED)].filter(isMostlyVisible)
  const pairs = sources
    .map((from) => ({ from, to: next.container.querySelector(`[data-shared="${CSS.escape(from.dataset.shared)}"]`) }))
    .filter(({ to }) => to)
  if (!pairs.length) return null

  return seenFromTop(next.container, () => pairs.find(({ to }) => isMostlyVisible(to))) ?? null
}

// La page suivante n'est pas encore dans le document : on l'y pose le temps de la mesure, calée en
// haut de l'écran comme à l'arrivée. Tout est synchrone, rien ne s'affiche.
function seenFromTop(container, measure) {
  const { cssText } = container.style
  Object.assign(container.style, { position: 'fixed', top: 0, left: 0, width: '100%' })
  document.querySelector('[data-barba="wrapper"]').append(container)
  const result = measure()
  container.remove()
  container.style.cssText = cssText
  return result
}

function isMostlyVisible(el) {
  const { top, bottom, height } = el.getBoundingClientRect()
  const visible = Math.min(bottom, innerHeight) - Math.max(top, 0)
  return height > 0 && visible >= Math.min(height, innerHeight) * 0.4
}
