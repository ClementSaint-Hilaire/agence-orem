import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { unmountPage } from './page.js'

/**
 * La page d'où s'ouvre un cas client n'est pas détruite : garée derrière la modale, elle reste
 * montée (écouteurs, gsap.context), seuls ses ScrollTriggers sont suspendus.
 */

export const backdropLayer = () => document.querySelector('.modal-backdrop')
export const veil = () => document.querySelector('.modal-backdrop__veil')
const slot = () => document.querySelector('.modal-backdrop__page')

let parked = null

const pathOf = (href) => {
  const url = new URL(href, location.href)
  return url.pathname + url.search
}

/**
 * Gare la page sans qu'elle bouge à l'écran. Renvoie un élément de remplacement, que Barba
 * retirera du DOM à sa place.
 */
export function park(container, href) {
  const y = scrollY
  const triggers = ScrollTrigger.getAll().filter((st) => st.trigger && container.contains(st.trigger))
  for (const st of triggers) st.disable(false) // garde l'état atteint (ex. cartes déjà ouvertes)

  // Un [data-sticky] retomberait à sa place d'origine une fois le scroll remis à 0 : on le fige
  // (il doit être le premier enfant de son parent).
  const stuck = [...container.querySelectorAll('[data-sticky]')]
  const offsets = stuck.map((el) => el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top)
  stuck.forEach((el, i) => Object.assign(el.style, { position: 'relative', top: `${offsets[i]}px` }))

  container.style.translate = `0 ${-y}px` // « translate » : la propriété « transform » reste libre pour GSAP
  slot().replaceChildren(container)
  gsap.set(backdropLayer(), { autoAlpha: 1 })

  parked = { container, scrollY: y, path: pathOf(href), triggers, stuck }
  return document.createElement('div')
}

export function parkedPath() {
  return parked?.path ?? null
}

export function parkedFor(href) {
  return parked && parked.path === pathOf(href) ? parked.container : null
}

export function unpark() {
  const { container, scrollY: y, triggers, stuck } = parked
  parked = null
  container.style.translate = ''
  for (const el of stuck) Object.assign(el.style, { position: '', top: '' })
  window.scrollTo({ top: y, behavior: 'instant' })
  for (const st of triggers) st.enable(false, false) // recalculés par le ScrollTrigger.refresh() de afterEnter
  hide()
}

export function discard() {
  if (!parked) return
  unmountPage(parked.container)
  parked.container.remove()
  parked = null
}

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

export function hide() {
  gsap.set(backdropLayer(), { autoAlpha: 0 })
  gsap.set(veil(), { clearProps: 'opacity,visibility' })
  if (!parked) slot().replaceChildren()
}
