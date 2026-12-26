import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { unmountPage } from './page.js'

/**
 * Fond des cas clients (vue « travaux »), qui s'affichent comme des modales.
 *
 * La page d'où l'on ouvre un cas client n'est pas détruite : elle est « garée » dans
 * .modal-backdrop (composant transition-layers), figée à sa position de scroll, sous un
 * voile flou. Elle reste montée (gsap.context, écouteurs), seuls ses ScrollTriggers sont
 * suspendus. À la fermeture, elle reprend sa place telle quelle : même scroll, mêmes
 * filtres, animations d'entrée déjà jouées.
 *
 * En arrivée directe sur un cas client, il n'y a pas de page derrière : le fond est
 * alors son visuel d'en-tête, flouté.
 *
 * Les transitions (scripts/transitions/modal.js) appellent ces fonctions au bon moment.
 */

export const backdropLayer = () => document.querySelector('.modal-backdrop')
export const veil = () => document.querySelector('.modal-backdrop__veil')
const slot = () => document.querySelector('.modal-backdrop__page')

let parked = null // { container, scrollY, path, triggers, stuck }

const pathOf = (href) => {
  const url = new URL(href, location.href)
  return url.pathname + url.search
}

/**
 * Gare la page derrière la modale qui s'ouvre, sans qu'elle bouge à l'écran.
 * Barba la retirera ensuite du DOM (data.current.container) : on lui donne donc un
 * élément de remplacement à retirer, renvoyé par cette fonction.
 */
export function park(container, href) {
  const y = scrollY
  const triggers = ScrollTrigger.getAll().filter((st) => st.trigger && container.contains(st.trigger))
  for (const st of triggers) st.disable(false) // garde l'état atteint (ex. cartes déjà ouvertes)

  // Un élément collant ([data-sticky]) retomberait à sa place d'origine une fois le scroll
  // remis à 0 : on le fige là où il est (il doit être le premier enfant de son parent).
  const stuck = [...container.querySelectorAll('[data-sticky]')]
  const offsets = stuck.map((el) => el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top)
  stuck.forEach((el, i) => Object.assign(el.style, { position: 'relative', top: `${offsets[i]}px` }))

  container.style.translate = `0 ${-y}px` // « translate » : la propriété « transform » reste libre pour GSAP
  slot().replaceChildren(container)
  gsap.set(backdropLayer(), { autoAlpha: 1 })

  parked = { container, scrollY: y, path: pathOf(href), triggers, stuck }
  return document.createElement('div')
}

/** URL de la page garée derrière la modale (pour le bouton fermer), ou null. */
export function parkedPath() {
  return parked?.path ?? null
}

/** La page garée, si c'est bien elle qu'on rejoint (fermeture, bouton retour). */
export function parkedFor(href) {
  return parked && parked.path === pathOf(href) ? parked.container : null
}

/**
 * La page garée a été remise dans le wrapper par Barba : on la libère, au même scroll
 * qu'avant l'ouverture. Elle ne bouge donc pas à l'écran.
 */
export function unpark() {
  const { container, scrollY: y, triggers, stuck } = parked
  parked = null
  container.style.translate = ''
  for (const el of stuck) Object.assign(el.style, { position: '', top: '' })
  window.scrollTo({ top: y, behavior: 'instant' })
  for (const st of triggers) st.enable(false, false) // recalculés par le ScrollTrigger.refresh() de afterEnter
  hide()
}

/** Abandonne la page garée (on quitte la modale vers une autre page). */
export function discard() {
  if (!parked) return
  unmountPage(parked.container)
  parked.container.remove()
  parked = null
}

/**
 * Appelé au montage d'un cas client. S'il n'y a rien derrière (arrivée directe),
 * son visuel d'en-tête fait le fond.
 */
export function ensureBackdrop(src) {
  if (!slot().childElementCount && src) {
    const img = new Image()
    img.src = src
    img.alt = ''
    img.decoding = 'async'
    slot().replaceChildren(img)
  }
  gsap.set(backdropLayer(), { autoAlpha: 1 })
}

/** Masque le fond et le vide. */
export function hide() {
  gsap.set(backdropLayer(), { autoAlpha: 0 })
  gsap.set(veil(), { clearProps: 'opacity,visibility' })
  if (!parked) slot().replaceChildren()
}
