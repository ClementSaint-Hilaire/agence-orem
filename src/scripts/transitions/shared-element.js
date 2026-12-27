import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { ease } from '../core/motion.js'

// data-shared et non data-flip-id : GSAP Flip pose lui-même des data-flip-id (ex. trait du menu).

// data-shared vide = pas partagé (composant media appelé sans prop « shared »)
const SHARED = '[data-shared]:not([data-shared=""])'

let running = null

export const sharedElementTransition = {
  name: 'shared-element',

  // Règle Barba : la page suivante est déjà chargée quand elle est évaluée.
  to: { custom: (data) => Boolean(findSharedElement(data)) },

  leave(data) {
    const { from, to } = findSharedElement(data)
    running = { clone: freezeClone(from), target: to }

    return gsap.to(data.current.container, { autoAlpha: 0, duration: 0.5, ease: 'power2.out' })
  },

  beforeEnter({ next }) {
    gsap.set(next.container, { autoAlpha: 0 })
    scrollToShow(running.target)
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

export function findSharedElement({ trigger, current, next }) {
  if (!next?.container) return null

  const match = (el) => {
    const to = next.container.querySelector(`[data-shared="${CSS.escape(el.dataset.shared)}"]`)
    return to ? { from: el, to } : null
  }

  if (trigger instanceof Element) {
    const el = trigger.closest(SHARED) ?? trigger.querySelector(SHARED)
    if (el) return match(el)
  }

  for (const el of current.container.querySelectorAll(SHARED)) {
    if (isMostlyVisible(el)) {
      const pair = match(el)
      if (pair) return pair
    }
  }
  return null
}

function isMostlyVisible(el) {
  const { top, bottom, height } = el.getBoundingClientRect()
  const visible = Math.min(bottom, innerHeight) - Math.max(top, 0)
  return height > 0 && visible >= Math.min(height, innerHeight) * 0.4
}

function scrollToShow(el) {
  const { top, height } = el.getBoundingClientRect()
  const y = top + scrollY
  let target = 0
  if (y > innerHeight / 2) target = height >= innerHeight ? y : y - (innerHeight - height) / 2
  window.scrollTo({ top: Math.max(0, target), behavior: 'instant' })
}
