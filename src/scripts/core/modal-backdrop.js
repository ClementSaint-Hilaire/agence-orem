import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { unmountPage } from './page.js'

/**
 * La page d'où s'ouvre une modale n'est pas détruite : garée derrière elle, elle reste montée
 * (écouteurs, gsap.context), seuls ses ScrollTriggers sont suspendus.
 *
 * Une modale peut s'ouvrir par-dessus un article, lui-même une modale : chaque page garée a son
 * calque, posé sur le précédent. Le premier est celui de transition-layers.html.
 */

// Collés à l'écran, ils retomberaient à leur place d'origine une fois le scroll remis à 0.
const STICKY = '[data-sticky], .case-close, .article-dock'

const parked = [] // de la plus ancienne à celle qui est juste derrière la modale
const behind = () => parked.at(-1)

const base = () => document.querySelector('.modal-backdrop')
const topLayer = () => behind()?.layer ?? base()
const slotOf = (layer) => layer.querySelector('.modal-backdrop__page')

export const layers = () => document.querySelectorAll('.modal-backdrop')
export const veil = () => topLayer().querySelector('.modal-backdrop__veil')

// Sans les paramètres : /recherches.html?categorie=branding est la page Recherches déjà garée.
const pathOf = (href) => new URL(href, location.href).pathname

function addLayer() {
  const below = topLayer()
  const layer = below.cloneNode()
  layer.append(...[...below.children].map((el) => el.cloneNode()))
  below.after(layer)
  return layer
}

/**
 * Gare la page sans qu'elle bouge à l'écran. nested : elle est elle-même une modale. Renvoie un
 * élément de remplacement, que Barba retirera du DOM à sa place.
 */
export function park(container, href, { nested = false } = {}) {
  const y = scrollY
  const triggers = ScrollTrigger.getAll().filter((st) => st.trigger && container.contains(st.trigger))
  for (const st of triggers) st.disable(false) // garde l'état atteint (ex. cartes déjà ouvertes)

  const stuck = [...container.querySelectorAll(STICKY)]
  const tops = stuck.map((el) => el.getBoundingClientRect().top)

  const layer = nested ? addLayer() : base()
  container.style.translate = `0 ${-y}px` // « translate » : la propriété « transform » reste libre pour GSAP
  slotOf(layer).replaceChildren(container)
  gsap.set(layer, { autoAlpha: 1 })

  stuck.forEach((el, i) => {
    Object.assign(el.style, { position: 'relative', top: 0 })
    el.style.top = `${tops[i] - el.getBoundingClientRect().top}px`
  })

  parked.push({ container, layer, scrollY: y, path: pathOf(href), triggers, stuck })
  return document.createElement('div')
}

export const isParked = (el) => Boolean(el.closest('.modal-backdrop'))

export function parkedPath() {
  return behind()?.path ?? null
}

export function parkedFor(href) {
  return behind()?.path === pathOf(href) ? behind().container : null
}

/** La page garée reviendra en haut, et non là où on l'a laissée. */
export function rewind() {
  behind().scrollY = 0
  behind().container.style.translate = ''
}

export function unpark() {
  const { container, layer, scrollY: y, triggers, stuck } = parked.pop()
  container.style.translate = ''
  for (const el of stuck) Object.assign(el.style, { position: '', top: '' })
  window.scrollTo({ top: y, behavior: 'instant' })
  for (const st of triggers) st.enable(false, false) // recalculés par le ScrollTrigger.refresh() de afterEnter
  if (layer === base()) hide()
  else layer.remove()
}

export function discard() {
  for (const { container, layer } of parked.splice(0)) {
    unmountPage(container)
    container.remove()
    if (layer !== base()) layer.remove()
  }
  hide()
}

export function ensureBackdrop(src) {
  const slot = slotOf(topLayer())
  if (!slot.childElementCount && src) {
    const img = new Image()
    img.src = src
    img.alt = ''
    img.decoding = 'async'
    slot.replaceChildren(img)
  }
  gsap.set(topLayer(), { autoAlpha: 1 })
}

function hide() {
  gsap.set(base(), { autoAlpha: 0 })
  gsap.set(veil(), { clearProps: 'opacity,visibility' })
  slotOf(base()).replaceChildren()
}
