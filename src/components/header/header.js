import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { bubblePop, ease, reducedMotion } from '@/scripts/core/motion.js'

/**
 * Le header est hors du container Barba : il reste en place pendant la navigation.
 * On déplace seulement le trait sous le lien actif ; Flip anime ce déplacement.
 * Un lien est actif si son data-nav contient le namespace de la page (ex. "projet").
 */
export function updateNav(namespace, { animate = true } = {}) {
  // Page affichée : une vue peut régler la navbar d'après elle (ex. sa marge, styles/views/realisations.css).
  document.querySelector('.site-header')?.setAttribute('data-page', namespace)

  const links = [...document.querySelectorAll('[data-nav]')]
  const active = links.find((link) => link.dataset.nav.split(' ').includes(namespace))

  for (const link of links) {
    link.classList.toggle('is-active', link === active)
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

// ─── Logo ────────────────────────────────────────────────────────────────────
// Au survol à la souris (ou au focus clavier), le mot « Orem » laisse place au symbole, qui
// apparaît comme dans l'intro de l'accueil et suit la souris sur la largeur du mot ; quand on
// quitte le logo, le mot revient d'un coup.

export function initLogoHover() {
  const logo = document.querySelector('.site-header__logo')
  if (!logo) return

  const word = logo.querySelector('img')
  const symbol = logo.querySelector('.site-header__symbol')
  const bubbles = logo.querySelectorAll('.logo-symbol__bubble')
  const instant = reducedMotion ? { duration: 0, delay: 0, stagger: 0 } : {}

  // Copies de bubblePop.from : GSAP écrit dans l'objet qu'on lui passe.
  const reset = () => gsap.set(bubbles, { ...bubblePop.from })
  reset()

  // Centre du symbole sous la souris, sans dépasser du mot.
  const slide = gsap.quickTo(symbol, 'x', { duration: reducedMotion ? 0 : 0.3, ease: 'power3' })
  const under = (e) => {
    const box = logo.getBoundingClientRect()
    const { width } = symbol.getBoundingClientRect()
    return gsap.utils.clamp(0, box.width - width, e.clientX - box.left - width / 2)
  }

  // On garde les tweens pour les arrêter eux-mêmes : killTweensOf laisserait finir une apparition
  // décalée (stagger).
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
    stop() // quitté en pleine apparition : elle s'arrête là
    reset()
    gsap.set(word, { opacity: 1 })
  }
  const keyboardFocus = () => logo.matches(':focus-visible')

  logo.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return
    const x = under(e)
    slide(x, x) // il apparaît directement sous la souris
    show()
  })
  logo.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && slide(under(e)))
  logo.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !keyboardFocus() && hide())
  logo.addEventListener('focus', () => {
    if (!keyboardFocus()) return
    slide(0, 0)
    show()
  })
  logo.addEventListener('blur', hide)
}

// ─── Masquage au scroll ──────────────────────────────────────────────────────
// Le header remonte hors de l'écran quand on descend et revient dès qu'on remonte.
// Sauf sur Contact, où il reste affiché.

const TOP_ZONE = 80 // px : près du haut de page, le header reste affiché
const TOLERANCE = 6 // px : ignore les micro-scrolls (trackpad, rebond iOS)

let header = null
let lastY = 0
let hidden = false
let paused = false
let held = false // premier chargement : masqué jusqu'à revealHeader()

export function initHeaderScroll() {
  header = document.querySelector('.site-header')
  if (!header) return

  // Premier chargement : la navbar attend hors de l'écran la fin de l'entrée de la page
  // (scripts/transitions/first-load.js). Le CSS la cache d'ici là (html.is-loading).
  if (document.documentElement.classList.contains('is-loading')) {
    held = hidden = true
    gsap.set(header, { yPercent: -100 })
  }

  lastY = scrollY
  addEventListener('scroll', onScroll, { passive: true })
  header.addEventListener('focusin', revealHeader) // navigation au clavier
}

/** Fait descendre la navbar à sa place ; au premier chargement, la libère. */
export function revealHeader() {
  held = false
  setHidden(false)
}

/** Pendant une transition de page, le header reste affiché et ignore les sauts de scroll. */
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

  gsap.to(header, {
    yPercent: hidden ? -100 : 0,
    duration: reducedMotion ? 0 : 0.7,
    ease: hidden ? 'power3.inOut' : ease.out,
    overwrite: true,
  })
}
