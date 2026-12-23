import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { ease } from '../core/motion.js'

/**
 * Transition de continuité (« shared element »).
 *
 * Un élément [data-shared="x"] de la page quittée se transforme en l'élément
 * [data-shared="x"] de la page d'arrivée : carte → en-tête de projet, en-tête → carte
 * au retour, aperçu « projet suivant » → en-tête du projet suivant…
 *
 * Principe : une copie de l'élément source est figée en position fixe dans .flip-layer
 * (hors du container Barba, donc elle survit au changement de page), l'ancienne page
 * s'efface autour d'elle, puis la copie est animée jusqu'à la place et la taille de
 * l'élément cible. À la fin, la cible prend le relais et la copie disparaît.
 *
 * NB : l'attribut s'appelle data-shared et pas data-flip-id, car GSAP Flip pose
 * lui-même des data-flip-id sur les éléments qu'il anime (ex. le trait du menu).
 */

// data-shared vide = pas partagé (composant media appelé sans prop « shared »)
const SHARED = '[data-shared]:not([data-shared=""])'

let running = null // { clone, target } entre leave et enter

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

// ─── Copie figée et morphing (aussi utilisés par les cas clients : modal.js) ────

const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
const cornersOf = (el) => {
  const style = getComputedStyle(el)
  return Object.fromEntries(CORNERS.map((corner) => [corner, style[corner]]))
}

/** Fige une copie de l'élément à sa place, dans .flip-layer, et masque l'original. */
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

/**
 * Amène la copie à la place, à la taille et aux coins de la cible, mesurée maintenant.
 * La cible est masquée pendant le trajet ; à l'arrivée, elle prend le relais et la copie
 * disparaît : d'un coup, ou en fondu de fadeOut secondes si elle ne lui ressemble pas.
 * ready : promesse à attendre avant ce relais (ex. l'image de la cible, scripts/core/images.js).
 */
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

/**
 * Cherche une paire d'éléments partagés entre la page quittée et la suivante.
 * 1. Le lien cliqué contient un [data-shared] → c'est lui (ex. carte de projet).
 * 2. Sinon (menu, bouton retour…) → le premier [data-shared] visible à l'écran.
 */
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

// Place le scroll pour que la cible soit à l'écran : haut de page si elle commence
// dans le premier écran (en-tête), sinon centrée (carte de la grille au retour).
function scrollToShow(el) {
  const { top, height } = el.getBoundingClientRect()
  const y = top + scrollY
  let target = 0
  if (y > innerHeight / 2) target = height >= innerHeight ? y : y - (innerHeight - height) / 2
  window.scrollTo({ top: Math.max(0, target), behavior: 'instant' })
}
