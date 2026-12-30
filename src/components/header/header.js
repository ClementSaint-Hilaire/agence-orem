import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { bubblePop, ease, reducedMotion } from '@/scripts/core/motion.js'

export function updateNav(namespace, { animate = true } = {}) {
  document.querySelector('.site-header')?.setAttribute('data-page', namespace)

  const links = [...document.querySelectorAll('[data-nav]')]
  const isActive = (link) => link.dataset.nav.split(' ').includes(namespace)
  const active = links.find(isActive) // celui de la navbar, avant le menu mobile dans la page

  for (const link of links) {
    link.classList.toggle('is-active', isActive(link))
    link.toggleAttribute('aria-current', new URL(link.href).pathname === location.pathname)
    if (link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'page')
  }

  const indicator = document.querySelector('.nav-indicator')
  if (!indicator) return

  const state = Flip.getState(indicator, { props: 'opacity' })
  if (active) active.append(indicator)
  indicator.classList.toggle('is-hidden', !active)

  if (animate) Flip.from(state, { duration: 0.8, ease: ease.curtain })
}

export function initLogoHover() {
  const logo = document.querySelector('.site-header__logo')
  if (!logo) return

  // Sur mobile, le symbole est affiché en permanence (header.css) : rien à révéler au survol.
  gsap.matchMedia().add('(min-width: 721px)', () => logoHover(logo))
}

function logoHover(logo) {
  const listeners = new AbortController()
  const on = (type, listener) => logo.addEventListener(type, listener, { signal: listeners.signal })

  const word = logo.querySelector('img')
  const symbol = logo.querySelector('.site-header__symbol')
  const bubbles = logo.querySelectorAll('.logo-symbol__bubble')
  const instant = reducedMotion ? { duration: 0, delay: 0, stagger: 0 } : {}

  // Copies de bubblePop.from : GSAP écrit dans l'objet qu'on lui passe.
  const reset = () => gsap.set(bubbles, { ...bubblePop.from })
  reset()

  const slide = gsap.quickTo(symbol, 'x', { duration: reducedMotion ? 0 : 0.3, ease: 'power3' })
  const under = (e) => {
    const box = logo.getBoundingClientRect()
    const { width } = symbol.getBoundingClientRect()
    return gsap.utils.clamp(0, box.width - width, e.clientX - box.left - width / 2)
  }

  // Tweens gardés pour les arrêter eux-mêmes : killTweensOf laisserait finir un stagger.
  let tweens = []
  const stop = () => tweens.forEach((tween) => tween.kill())

  // Le mot s'efface par son opacité seule : son alt reste le nom du lien.
  const show = () => {
    stop()
    tweens = [
      gsap.to(word, { opacity: 0, duration: 0.2, ease: 'power2.out', ...instant }),
      gsap.to(bubbles, { ...bubblePop.to, ...instant }),
    ]
  }
  const hide = () => {
    stop()
    reset()
    gsap.set(word, { opacity: 1 })
  }
  const keyboardFocus = () => logo.matches(':focus-visible')

  on('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return
    const x = under(e)
    slide(x, x)
    show()
  })
  on('pointermove', (e) => e.pointerType === 'mouse' && slide(under(e)))
  on('pointerleave', (e) => e.pointerType === 'mouse' && !keyboardFocus() && hide())
  on('focus', () => {
    if (!keyboardFocus()) return
    slide(0, 0)
    show()
  })
  on('blur', hide)

  return () => {
    listeners.abort()
    stop()
    gsap.set([word, symbol, ...bubbles], { clearProps: 'all' })
  }
}

const TOP_ZONE = 80
const TOLERANCE = 6

let header = null
let lastY = 0
let hidden = false
let paused = false
let held = false

export function initHeaderScroll() {
  header = document.querySelector('.site-header')
  if (!header) return

  if (document.documentElement.classList.contains('is-loading')) {
    held = hidden = true
    gsap.set(header, { yPercent: -100 })
  }

  lastY = scrollY
  addEventListener('scroll', onScroll, { passive: true })
  header.addEventListener('focusin', revealHeader)
}

let veil = null
let pointerY = Infinity

/** Fond assombri et flouté quand la souris est dans la zone de la navbar (.header-veil). */
export function initHeaderVeil() {
  veil = document.querySelector('.header-veil')
  if (!header || !veil) return

  // Écouté sur le document : la navbar laisse passer la souris entre le logo et les liens.
  const onPointer = (e) => {
    pointerY = e.pointerType === 'mouse' ? e.clientY : Infinity
    updateVeil()
  }
  for (const type of ['pointermove', 'pointerover']) document.addEventListener(type, onPointer, { passive: true })
  document.addEventListener('pointerout', (e) => {
    if (e.relatedTarget) return
    pointerY = Infinity
    updateVeil()
  })
}

function updateVeil() {
  if (veil) header.classList.toggle('is-hovered', !hidden && pointerY < veil.offsetHeight)
}

export function revealHeader() {
  held = false
  setHidden(false)
}

export function pauseHeaderScroll(value) {
  paused = value
  if (paused) revealHeader()
  else lastY = scrollY
}

function onScroll() {
  if (paused || held) return
  const y = scrollY
  const delta = y - lastY
  if (Math.abs(delta) < TOLERANCE) return

  setHidden(delta > 0 && y > TOP_ZONE && header.dataset.page !== 'contact')
  lastY = y
}

function setHidden(value) {
  if (!header || value === hidden) return
  hidden = value
  updateVeil()

  gsap.to(header, {
    yPercent: hidden ? -100 : 0,
    duration: reducedMotion ? 0 : 0.7,
    ease: hidden ? 'power3.inOut' : ease.out,
    overwrite: true,
  })
}
