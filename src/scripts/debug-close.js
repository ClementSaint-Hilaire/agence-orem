import barba from '@barba/core'

/**
 * TEMPORAIRE — diagnostic du saut de scroll à la fermeture d'un cas client.
 * À supprimer (avec son import dans main.js) une fois le bug compris.
 *
 * Du clic (ou Échap) jusqu'à la fin de la transition, note tout ce qui fait bouger le
 * scroll : position de la fenêtre et du cas à chaque image, événements scroll (fenêtre ou
 * bloc), appels de scroll ou de focus avec leur origine, étapes de Barba. À la fin, écrit
 * le rapport dans la console (« RAPPORT FERMETURE »).
 */

let log = null
let t0 = 0

const now = () => Math.round(performance.now() - t0)
const where = () => (new Error().stack || '').split('\n').slice(3, 6).map((l) => l.trim().replace(/\?[^:)]*/, '')).join(' < ')
const caseTop = () => {
  const el = document.querySelector('[data-barba-namespace="travaux"] .case')
  return el && el.offsetParent !== null ? Math.round(el.getBoundingClientRect().top) : null
}
const push = (what, extra = '') => log?.push({ t: now(), quoi: what, scrollY: Math.round(scrollY), haut_du_cas: caseTop(), detail: extra })

function start(reason) {
  if (log || !document.querySelector('[data-barba-namespace="travaux"]')) return
  log = []
  t0 = performance.now()
  push('départ', reason)
  let frames = 0
  let last = null
  const tick = () => {
    if (!log) return
    const state = `${Math.round(scrollY)}|${caseTop()}`
    if (state !== last) push('image', `n°${frames}`)
    last = state
    if (++frames < 90) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function report() {
  if (!log) return
  push('fin')
  const info = `${navigator.userAgent} | fenêtre ${innerWidth}×${innerHeight} | dpr ${devicePixelRatio} | ${location.href}`
  console.log('%cRAPPORT FERMETURE', 'font-weight:bold;font-size:14px', info)
  console.table(log)
  console.log(JSON.stringify({ info, log }))
  log = null
}

// Début : le clic sur la croix (avant Barba), ou Échap.
document.addEventListener('pointerdown', (e) => e.target.closest?.('[data-case-close]') && start('pointerdown sur la croix'), true)
document.addEventListener('click', (e) => e.target.closest?.('[data-case-close]') && (start('click sur la croix'), push('click')), true)
document.addEventListener('keydown', (e) => e.key === 'Escape' && start('Échap'), true)

// Tout défilement, de la fenêtre ou d'un bloc.
addEventListener('scroll', (e) => push('événement scroll', e.target === document ? 'fenêtre' : `${e.target.tagName}.${e.target.className}`), true)
addEventListener('focusin', (e) => push('focus', `${e.target.tagName}.${e.target.className}`), true)

// Appels qui font défiler, avec leur origine.
for (const name of ['scrollTo', 'scroll', 'scrollBy']) {
  const original = window[name]
  window[name] = function (...args) {
    push(`window.${name}`, `${JSON.stringify(args)} ← ${where()}`)
    return original.apply(this, args)
  }
}
const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')
Object.defineProperty(Element.prototype, 'scrollTop', {
  configurable: true,
  get() {
    return scrollTop.get.call(this)
  },
  set(value) {
    push('scrollTop =', `${this.tagName}.${this.className} = ${value} ← ${where()}`)
    scrollTop.set.call(this, value)
  },
})
const scrollIntoView = Element.prototype.scrollIntoView
Element.prototype.scrollIntoView = function (...args) {
  push('scrollIntoView', `${this.tagName}.${this.className} ← ${where()}`)
  return scrollIntoView.apply(this, args)
}

// Étapes de Barba.
for (const hook of ['before', 'beforeLeave', 'leave', 'afterLeave', 'beforeEnter', 'enter', 'afterEnter']) {
  barba.hooks[hook](() => push(`barba ${hook}`))
}
barba.hooks.after(() => setTimeout(report, 300))
