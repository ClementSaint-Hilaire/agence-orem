import { gsap } from 'gsap'
import { ease, reducedMotion } from '@/scripts/core/motion.js'
import { updateHitAreas } from '@/scripts/core/hit-areas.js'

const root = document.documentElement
const HIDDEN = { y: 30, autoAlpha: 0 }

let menu = null
let toggle = null
let items = []
let page = null
let animation = null

export const isMenuOpen = () => root.classList.contains('is-menu')

export function initMobileMenu() {
  menu = document.querySelector('.menu-mobile')
  toggle = document.querySelector('.site-header__toggle')
  if (!menu || !toggle) return

  items = [...menu.querySelectorAll('li')]
  gsap.set(items, HIDDEN)

  toggle.addEventListener('click', () => (isMenuOpen() ? closeMenu() : openMenu()))

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isMenuOpen()) return
    e.preventDefault()
    closeMenu()
    toggle.focus()
  })

  // Un lien vers une autre page laisse le menu ouvert : il se referme sur la page arrivée (main.js).
  // Vers la page courante, Barba laisserait le navigateur la recharger.
  document.addEventListener('click', (e) => {
    const link = isMenuOpen() && e.target.closest('a[href]')
    if (!link || link.pathname !== location.pathname || link.search !== location.search) return
    e.preventDefault()
    closeMenu()
  })

  matchMedia('(min-width: 721px)').addEventListener('change', (e) => {
    if (!e.matches) return
    closeMenu()
    animation?.progress(1)
  })
}

function openMenu() {
  setOpen(true)
  menu.style.setProperty('--menu-x', getComputedStyle(toggle.parentElement).paddingLeft)
  menu.classList.add('is-open')
  menu.scrollTop = 0

  play((timeline) =>
    timeline
      .to(menu, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: ease.curtain }, 0)
      .to(items, { y: 0, autoAlpha: 1, duration: 0.8, ease: ease.out, stagger: 0.06 }, 0.3),
  )
}

export function closeMenu() {
  if (!isMenuOpen()) return
  setOpen(false)

  play((timeline) =>
    timeline.to(menu, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5, ease: ease.curtain }).call(() => {
      menu.classList.remove('is-open')
      gsap.set(items, HIDDEN)
    }),
  )
}

/** Remplace l'animation en cours : un second appui repart de l'état affiché. */
function play(build) {
  animation?.kill()
  animation = gsap.timeline({ onComplete: updateHitAreas })
  build(animation)
  if (reducedMotion) animation.progress(1)
}

function setOpen(open) {
  root.classList.toggle('is-menu', open)
  menu.inert = !open
  toggle.textContent = open ? 'Fermer' : 'Menu'
  toggle.setAttribute('aria-expanded', open)

  // Gardée : la page peut avoir changé à la fermeture.
  if (open) page = document.querySelector('[data-barba="container"]')
  page.inert = open
}
