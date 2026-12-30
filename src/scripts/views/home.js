import { gsap } from 'gsap'
import { appear, bubblePop, ease, reducedMotion } from '../core/motion.js'

// Centre et rayon approximatifs des bulles de logo-symbol.svg (65.69 × 64).
const LOGO = { width: 65.6921, cx: 65.6921 / 2, cy: 32 }
const BLOBS = [
  { x: 19.5, y: 47.5, r: 13 },
  { x: 52.4, y: 33.5, r: 11 },
  { x: 46.6, y: 7.2, r: 8 },
  { x: 21.3, y: 19.1, r: 10 },
]

const LOGO_TINT = 'brightness(0) invert(0.95)'
const OWN_COLOR = 'brightness(1) invert(0)'

const BURST = 1.6
const SPLIT = 0.45
const FLIGHT = 1.5
const STAGGER = 0.05
const LANDING = 1.05
const TITLE_FADE = 0.4
const TITLE_PAUSE = 0.8

const PARALLAX = { x: 14, y: 9 }

export default function home(container, { intro, firstLoad } = {}) {
  const stage = container.querySelector('.hero__stage')
  if (!stage) return

  const logo = stage.querySelector('.hero__logo')
  const bubbles = [...logo.querySelectorAll('.logo-symbol__bubble')]
  const title = stage.querySelector('.hero__title')
  const titleLines = [...title.children]
  const captions = [...stage.querySelectorAll('.hero__caption')]
  const visuals = [...stage.querySelectorAll('.hero-visual')].map((el) => {
    const dot = el.querySelector('.hero-visual__dot')
    const frame = el.querySelector('.hero-visual__frame')
    return { el, dot, frame }
  })

  if (reducedMotion || !intro) {
    gsap.set(logo, { autoAlpha: 0 })
    return
  }

  const parallax = createParallax([...visuals.map((v) => v.el), title, ...captions])

  // Hero masquée sur mobile (views/home.css) : sans intro, sinon la navbar attendrait sa fin.
  const heroHidden = window.matchMedia('(max-width: 720px)').matches

  if (!firstLoad || heroHidden) {
    gsap.set(logo, { autoAlpha: 0 })
    parallax.enable()
    return parallax.destroy
  }

  gsap.set(bubbles, { ...bubblePop.from })
  gsap.set(titleLines, { autoAlpha: 0 })
  gsap.set(captions, { autoAlpha: 0 })
  for (const v of visuals) {
    gsap.set(v.dot, { autoAlpha: 0 })
    gsap.set(v.frame, appear.from)
  }

  intro.add(heroIntro({ logo, bubbles, visuals, titleLines, captions, onSettled: parallax.enable }), 0)

  return parallax.destroy
}

function heroIntro({ logo, bubbles, visuals, titleLines, captions, onSettled }) {
  const tl = gsap.timeline()

  tl.to(bubbles, { ...bubblePop.to }, 0).to(
    logo,
    { scale: 0.9, duration: 0.4, ease: 'power2.in' },
    BURST - 0.4,
  )

  // Mesurées à l'instant de l'éclatement, d'où les valeurs en fonctions plus bas.
  let bursts = []
  tl.call(() => (bursts = measureBursts(logo, visuals)), null, BURST - 0.01)
  tl.set(logo, { autoAlpha: 0 }, BURST)

  const order = rankByDistance(visuals)
  let visualsOpen = 0

  visuals.forEach((v, i) => {
    const b = () => bursts[i]
    const flight = BURST + SPLIT + order[i] * STAGGER
    const reveal = flight + LANDING
    visualsOpen = Math.max(visualsOpen, reveal + appear.to.duration)

    tl
      .set(v.dot, { autoAlpha: 1, x: () => b().x0, y: () => b().y0, scale: () => b().s0, rotation: () => b().r0, filter: LOGO_TINT }, BURST)
      .to(v.dot, { x: () => b().x1, y: () => b().y1, scale: () => b().s1, duration: SPLIT, ease: 'back.out(2.5)' }, BURST)
      // x et y séparés, deux courbes différentes : trajectoire arquée.
      .to(v.dot, { x: 0, duration: FLIGHT, ease: 'power3.out' }, flight)
      .to(v.dot, { y: 0, duration: FLIGHT, ease: 'power4.out' }, flight)
      .to(v.dot, { scale: 1, rotation: 0, filter: OWN_COLOR, duration: FLIGHT * 0.8, ease: 'power2.out', clearProps: 'filter' }, flight)

      .to(v.frame, { ...appear.to, clearProps: 'filter,opacity,visibility' }, reveal)
  })

  const settled = BURST + SPLIT + 0.9
  tl.to(titleLines, { autoAlpha: 1, duration: TITLE_FADE, ease: 'none', stagger: TITLE_FADE + TITLE_PAUSE }, visualsOpen)
    .to(captions, { autoAlpha: 1, duration: 0.8, ease: 'power2.out', stagger: 0.12 }, settled + 0.4)
    .call(onSettled, null, settled)

  return tl
}

function measureBursts(logo, visuals) {
  const box = logo.getBoundingClientRect()
  const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  const k = box.width / LOGO.width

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
    const s0 = (blob.r * 1.9) / rect.width

    return {
      x0,
      y0,
      s0,
      r0: gsap.utils.random(-40, 40),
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

function rankByDistance(visuals) {
  const dist = visuals.map(({ el }) =>
    Math.hypot(parseFloat(el.style.getPropertyValue('--x')), parseFloat(el.style.getPropertyValue('--y'))),
  )
  const sorted = [...dist].sort((a, b) => a - b)
  return dist.map((d) => sorted.indexOf(d))
}

function createParallax(elements) {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  if (!finePointer) return { enable() {}, destroy() {} }

  const layers = elements.map((el) => ({
    depth: parseFloat(el.dataset.depth) || 0,
    x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
    y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
  }))

  let enabled = false
  let pointer = { x: 0, y: 0 }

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
