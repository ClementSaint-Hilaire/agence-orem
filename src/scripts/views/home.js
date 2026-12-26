import { gsap } from 'gsap'
import { appear, ease, reducedMotion } from '../core/motion.js'

/**
 * Vue « home » : intro de l'accueil (Figma « hero partie 1 » → « hero partie 2 »).
 *
 * 1. Le symbole Orem apparaît seul au centre, bulle après bulle (sans rotation).
 * 2. Il éclate : ses 4 bulles se divisent en 10 fragments (les petits points de la
 *    maquette, qui ont la même forme), projetés chacun vers le coin d'un visuel.
 * 3. Chaque visuel apparaît, de flou à net, quand son fragment arrive ; les légendes
 *    apparaissent, puis le titre, une fois tous les visuels affichés.
 * 4. Ensuite, la composition suit la souris, chaque élément selon sa profondeur
 *    (data-depth) : c'est la parallaxe.
 *
 * L'intro ne se joue que si le site est chargé (ou rechargé) sur l'accueil. Quand on y
 * arrive depuis une autre page, la composition finale est affichée directement.
 *
 * L'intro est ajoutée à l'animation d'entrée de la page : la transition la lance au bon
 * moment (page affichée). Tout est créé dans le gsap.context() de la page et annulé quand
 * on la quitte ; la fonction renvoyée retire les écouteurs.
 */

// Bulles du symbole (public/images/home/logo-symbol.svg, 65.69 × 64) : centre et rayon
// approximatifs. Chaque fragment sort de la bulle tournée vers sa destination.
const LOGO = { width: 65.6921, cx: 65.6921 / 2, cy: 32 }
const BLOBS = [
  { x: 19.5, y: 47.5, r: 13 }, // bas gauche
  { x: 52.4, y: 33.5, r: 11 }, // droite
  { x: 46.6, y: 7.2, r: 8 }, // haut
  { x: 21.3, y: 19.1, r: 10 }, // haut gauche
]

// Les fragments ont la couleur du logo pendant leur vol, puis celle de leur visuel.
const LOGO_TINT = 'brightness(0) invert(0.95)' // ≈ #f2f2f2
const OWN_COLOR = 'brightness(1) invert(0)'

// Rythme de l'intro (secondes)
const BUBBLE = 0.6 // apparition d'une bulle du logo
const BUBBLE_STAGGER = 0.18 // décalage entre deux bulles
const BURST = 1.6 // le logo éclate
const SPLIT = 0.45 // les bulles se divisent avant de partir
const FLIGHT = 1.5 // vol d'un fragment
const STAGGER = 0.05 // décalage entre fragments, du plus proche au plus lointain
const LANDING = 1.05 // délai entre le départ d'un fragment et l'apparition de son visuel
const TITLE_FADE = 0.4 // fondu de chaque ligne du titre
const TITLE_PAUSE = 0.8 // la 2e ligne démarre 800 ms après la fin de la 1re

// Parallaxe : déplacement (px) d'un élément data-depth="1" quand la souris est au bord de l'écran.
const PARALLAX = { x: 14, y: 9 }

export default function home(container, { intro, firstLoad } = {}) {
  const stage = container.querySelector('.hero__stage')
  if (!stage) return

  const logo = stage.querySelector('.hero__logo')
  const bubbles = [...logo.querySelectorAll('.hero__logo-bubble')]
  const title = stage.querySelector('.hero__title')
  const titleLines = [...title.children] // « Ayez une image à la hauteur, » puis « de ce que vous faites. »
  const captions = [...stage.querySelectorAll('.hero__caption')]
  const visuals = [...stage.querySelectorAll('.hero-visual')].map((el) => {
    const dot = el.querySelector('.hero-visual__dot')
    const frame = el.querySelector('.hero-visual__frame')
    return { el, dot, frame }
  })

  // « Réduire les animations » : directement la composition finale, sans parallaxe.
  if (reducedMotion || !intro) {
    gsap.set(logo, { autoAlpha: 0 })
    return
  }

  const parallax = createParallax([...visuals.map((v) => v.el), title, ...captions])

  // Retour sur l'accueil depuis une autre page : pas d'intro, la composition finale
  // est déjà en place, seule la parallaxe est active.
  if (!firstLoad) {
    gsap.set(logo, { autoAlpha: 0 })
    parallax.enable()
    return parallax.destroy
  }

  // ─── État de départ (« hero partie 1 ») : le logo seul, bulles cachées ─────
  gsap.set(bubbles, { autoAlpha: 0, scale: 0, transformOrigin: '50% 50%' }) // chaque bulle grandit depuis son centre
  gsap.set(titleLines, { autoAlpha: 0 })
  gsap.set(captions, { autoAlpha: 0 })
  for (const v of visuals) {
    gsap.set(v.dot, { autoAlpha: 0 })
    gsap.set(v.frame, appear.from)
  }

  intro.add(heroIntro({ logo, bubbles, visuals, titleLines, captions, onSettled: parallax.enable }), 0)

  return parallax.destroy
}

// ─── Intro ───────────────────────────────────────────────────────────────────

function heroIntro({ logo, bubbles, visuals, titleLines, captions, onSettled }) {
  const tl = gsap.timeline()

  // 1. Les bulles apparaissent l'une après l'autre (ordre du SVG), sans rebond, puis
  //    une courte tension avant l'éclatement.
  tl.to(bubbles, { autoAlpha: 1, scale: 1, duration: BUBBLE, ease: ease.out, stagger: BUBBLE_STAGGER }, 0).to(
    logo,
    { scale: 0.9, duration: 0.4, ease: 'power2.in' },
    BURST - 0.4,
  )

  // 2. Éclatement. Les positions sont mesurées à cet instant (taille d'écran du moment).
  let bursts = []
  tl.call(() => (bursts = measureBursts(logo, visuals)), null, BURST - 0.01)
  tl.set(logo, { autoAlpha: 0 }, BURST)

  // Les fragments les plus proches partent en premier : les visuels s'ouvrent en onde.
  const order = rankByDistance(visuals)
  let visualsOpen = 0 // instant où le dernier visuel a fini d'apparaître

  visuals.forEach((v, i) => {
    const b = () => bursts[i]
    const flight = BURST + SPLIT + order[i] * STAGGER
    const reveal = flight + LANDING
    visualsOpen = Math.max(visualsOpen, reveal + appear.to.duration)

    tl
      // Le fragment remplace sa bulle du logo…
      .set(v.dot, { autoAlpha: 1, x: () => b().x0, y: () => b().y0, scale: () => b().s0, rotation: () => b().r0, filter: LOGO_TINT }, BURST)
      // …la bulle se divise…
      .to(v.dot, { x: () => b().x1, y: () => b().y1, scale: () => b().s1, duration: SPLIT, ease: 'back.out(2.5)' }, BURST)
      // …et le fragment file vers son visuel (deux courbes différentes : trajectoire arquée).
      .to(v.dot, { x: 0, duration: FLIGHT, ease: 'power3.out' }, flight)
      .to(v.dot, { y: 0, duration: FLIGHT, ease: 'power4.out' }, flight)
      .to(v.dot, { scale: 1, rotation: 0, filter: OWN_COLOR, duration: FLIGHT * 0.8, ease: 'power2.out', clearProps: 'filter' }, flight)

      // 3. Le visuel apparaît, de flou à net, quand le fragment arrive.
      .to(v.frame, { ...appear.to, clearProps: 'filter,opacity,visibility' }, reveal)
  })

  const settled = BURST + SPLIT + 0.9
  // Le titre attend que tous les visuels soient affichés, puis apparaît en fondu,
  // une ligne après l'autre.
  tl.to(titleLines, { autoAlpha: 1, duration: TITLE_FADE, ease: 'none', stagger: TITLE_FADE + TITLE_PAUSE }, visualsOpen)
    .to(captions, { autoAlpha: 1, duration: 0.8, ease: 'power2.out', stagger: 0.12 }, settled + 0.4)
    .call(onSettled, null, settled)

  return tl
}

/**
 * Pour chaque fragment : la bulle du logo d'où il part, et ses valeurs de départ
 * (x0, y0, s0, r0) et de division (x1, y1, s1), relatives à sa place finale.
 */
function measureBursts(logo, visuals) {
  const box = logo.getBoundingClientRect()
  const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  const k = box.width / LOGO.width // px écran par unité du SVG (échelle du moment comprise)

  // Bulles du logo tel qu'il est affiché
  const blobs = BLOBS.map((blob) => {
    const x = (blob.x - LOGO.cx) * k
    const y = (blob.y - LOGO.cy) * k
    return { x: center.x + x, y: center.y + y, heading: Math.atan2(y, x), r: blob.r * k }
  })

  return visuals.map(({ dot }) => {
    const rect = dot.getBoundingClientRect() // place finale : le fragment n'a pas encore bougé
    const target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    const heading = Math.atan2(target.y - center.y, target.x - center.x)
    const blob = blobs.reduce((best, b) => (angleGap(b.heading, heading) < angleGap(best.heading, heading) ? b : best))

    const x0 = blob.x - target.x
    const y0 = blob.y - target.y
    const dist = Math.hypot(x0, y0) || 1
    const s0 = (blob.r * 1.9) / rect.width // ≈ taille de la bulle

    return {
      x0,
      y0,
      s0,
      r0: gsap.utils.random(-40, 40),
      // division : un pas vers la destination, en rapetissant
      x1: x0 - (x0 / dist) * blob.r * 0.9,
      y1: y0 - (y0 / dist) * blob.r * 0.9,
      s1: s0 * 0.55,
    }
  })
}

function angleGap(a, b) {
  const d = Math.abs(a - b) % (2 * Math.PI)
  return d > Math.PI ? 2 * Math.PI - d : d
}

// Rang de chaque visuel selon sa distance au centre (0 = le plus proche), d'après --x / --y.
function rankByDistance(visuals) {
  const dist = visuals.map(({ el }) =>
    Math.hypot(parseFloat(el.style.getPropertyValue('--x')), parseFloat(el.style.getPropertyValue('--y'))),
  )
  const sorted = [...dist].sort((a, b) => a - b)
  return dist.map((d) => sorted.indexOf(d))
}

// ─── Parallaxe à la souris ───────────────────────────────────────────────────

function createParallax(elements) {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  if (!finePointer) return { enable() {}, destroy() {} }

  const layers = elements.map((el) => ({
    depth: parseFloat(el.dataset.depth) || 0,
    x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
  }))

  let enabled = false
  let pointer = { x: 0, y: 0 } // -1 → 1 sur chaque axe, 0 au centre de l'écran

  const apply = () => {
    if (!enabled) return
    for (const layer of layers) {
      layer.x(-pointer.x * layer.depth * PARALLAX.x)
      layer.y(-pointer.y * layer.depth * PARALLAX.y)
    }
  }
  const onMove = (e) => {
    pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }
    apply()
  }
  const onLeave = () => {
    pointer = { x: 0, y: 0 }
    apply()
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)

  return {
    // Appelé à la fin de l'intro : rejoint la position de la souris (qui a pu bouger entre-temps).
    enable() {
      enabled = true
      apply()
    },
    destroy() {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    },
  }
}
