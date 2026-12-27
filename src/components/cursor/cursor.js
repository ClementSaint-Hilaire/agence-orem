import { gsap } from 'gsap'
import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Une seule forme tracée en 4 coins (flèche, étiquette, trait d'un .link-line) : d'une forme à
 * l'autre, chaque coin glisse vers son équivalent.
 */

const FOLLOW = 0.2
const MORPH = { duration: 0.15, ease: 'power3.out' }
const LABEL_HEIGHT = 22 // = hauteur de .cursor__label (cursor.css)
const HOVER_SCALE = 1.15
const CLICKABLE = 'a[href], button:not(:disabled), [role="button"], summary, label:has(input:not(:disabled))'
const NATIVE = 'iframe, input, textarea, select, [contenteditable]:not([contenteditable="false"])'

// Tracé de public/cursor.svg (garder les deux identiques) : un départ, puis 4 fois un segment (L)
// et une courbe (C). La pointe (1, 1) est ramenée à l'origine.
const ARROW = [
  [4.6167, 15.1241],
  [0.51268, 0.985084], [0.422013, 0.672718], [0.74267, 0.399686], [1.03659, 0.538988],
  [14.3406, 6.84442], [14.6536, 6.99276], [14.6181, 7.4491], [14.2859, 7.54718],
  [8.74915, 9.18211], [8.33962, 9.30304], [8.00049, 9.5918], [7.81583, 9.97682],
  [5.3192, 15.1821], [5.16942, 15.4944], [4.71324, 15.4568], [4.6167, 15.1241],
].map(([x, y]) => [x - 1, y - 1])

// Même tracé en rectangle ; des courbes de 0,01 px gardent les angles vifs.
function box(l, t, r, b) {
  const e = 0.01
  return [
    [l, b - e],
    [l, t + e], [l, t], [l, t], [l + e, t],
    [r - e, t], [r, t], [r, t], [r, t + e],
    [r, b - e], [r, b], [r, b], [r - e, b],
    [l + e, b], [l, b], [l, b], [l, b - e],
  ]
}

function pathData(points) {
  const pt = ([x, y]) => `${+x.toFixed(3)} ${+y.toFixed(3)}`
  let d = `M${pt(points[0])}`
  for (let i = 1; i < points.length; i += 4) {
    d += `L${pt(points[i])}C${pt(points[i + 1])} ${pt(points[i + 2])} ${pt(points[i + 3])}`
  }
  return `${d}Z`
}

const mix = (a, b, t) => a + (b - a) * t
const rgba = (color) => [...(color.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number), 1].slice(0, 4)
const css = ([r, g, b, a]) => `rgb(${r} ${g} ${b} / ${a})`

function blend(a, b, t) {
  return {
    points: a.points.map(([x, y], i) => [mix(x, b.points[i][0], t), mix(y, b.points[i][1], t)]),
    fill: a.fill.map((v, i) => mix(v, b.fill[i], t)),
    stroke: a.stroke.map((v, i) => mix(v, b.stroke[i], t)),
    width: mix(a.width, b.width, t),
    text: mix(a.text, b.text, t),
    scale: mix(a.scale, b.scale, t),
    shadow: mix(a.shadow, b.shadow, t),
    blend: mix(a.blend, b.blend, t),
  }
}

function blendModeOf(el) {
  for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
    const mode = getComputedStyle(node).mixBlendMode
    if (mode !== 'normal') return mode
  }
  return 'normal'
}

const POINTER = { kind: 'arrow' }
const HOVER = { kind: 'arrow', hover: true }
let locked = false
let refresh = () => {}

export function initCursor() {
  const root = document.querySelector('.cursor')
  if (!root || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

  const html = document.documentElement
  const [layer, blendLayer] = root.querySelectorAll('.cursor__layer')
  const paths = root.querySelectorAll('.cursor__path')
  const path = paths[0]
  const label = root.querySelector('.cursor__label')
  const fill = rgba(getComputedStyle(path).fill)
  const stroke = rgba(getComputedStyle(path).stroke)

  let x = 0
  let y = 0
  const lag = { x: 0, y: 0 }
  const follow = (prop) =>
    reducedMotion ? (value) => (lag[prop] = value) : gsap.quickTo(lag, prop, { duration: FOLLOW, ease: 'power3' })
  const followX = follow('x')
  const followY = follow('y')

  let visible = false
  let current = POINTER
  let from = null
  let drawn = null
  const morph = { t: 1 }

  /** null = pointeur natif. */
  function targetAt(el) {
    if (!el || el.closest(NATIVE)) return null
    // Barre de défilement de la fenêtre (Windows…) : le pointeur natif s'y affiche quoi qu'il arrive.
    if (el === html && (x >= html.clientWidth || y >= html.clientHeight)) return null
    if (locked) return POINTER

    const hover = !!el.closest(CLICKABLE)
    const arrow = hover ? HOVER : POINTER

    // data-cursor="" : la flèche, même sur un lien souligné.
    const zone = el.closest('[data-cursor]')
    if (zone) {
      const { cursor: text, cursorIcon: icon = '' } = zone.dataset
      return text ? { kind: 'label', text, icon, hover } : arrow
    }

    const link = el.closest('a, button')
    const line = link?.matches('.link-line') ? link : link?.querySelector('.link-line')
    return line ? { kind: 'line', el: line } : arrow
  }

  const same = (a, b) => a.kind === b.kind && a.text === b.text && a.icon === b.icon && a.el === b.el && a.hover === b.hover

  function shapeOf(target) {
    const scale = target.hover ? HOVER_SCALE : 1
    const shadow = target.hover ? 1 : 0
    if (target.kind === 'label') {
      const w = (target.width / 2 - 0.25) * scale // trait de 0,5 px à l'intérieur du bord, comme une bordure
      const h = (LABEL_HEIGHT / 2 - 0.25) * scale
      const points = box(lag.x - w, lag.y - h, lag.x + w, lag.y + h)
      return { points, fill, stroke, width: 0.5, text: 1, scale, shadow, blend: 0 }
    }
    if (target.kind === 'line' && target.el.isConnected) {
      const { left, right, bottom } = target.el.getBoundingClientRect()
      const { color, mode } = target
      const points = box(left, bottom - target.height, right, bottom)
      return { points, fill: color, stroke: color, width: 0, text: 0, scale: 1, shadow: 0, blend: mode === 'normal' ? 0 : 1 }
    }
    const points = ARROW.map(([ax, ay]) => [x + ax * scale, y + ay * scale])
    return { points, fill, stroke, width: 1, text: 0, scale, shadow, blend: 0 }
  }

  function update(el) {
    const target = targetAt(el)
    if (!target) return hide()

    if (visible) {
      followX(x)
      followY(y)
    } else {
      // L'étiquette repart de la souris, au lieu de glisser depuis l'endroit où elle a disparu.
      followX(x, x)
      followY(y, y)
      gsap.killTweensOf(morph)
      morph.t = 1
      current = POINTER
      drawn = shapeOf(POINTER)
      visible = true
      root.classList.add('is-visible')
      html.classList.add('has-cursor')
    }

    if (same(target, current)) return
    if (target.kind === 'label') target.width = setText(target.text, target.icon)
    if (target.kind === 'line') {
      // --cursor-line (cursor.css) impose sa couleur au trait, sans fusion avec la page.
      const after = getComputedStyle(target.el, '::after')
      const own = rgba(getComputedStyle(target.el).getPropertyValue('--cursor-line'))
      target.height = parseFloat(after.height) || 1
      target.color = own[3] ? own : rgba(after.backgroundColor)
      target.mode = own[3] ? 'normal' : blendModeOf(target.el)
      // Le calque garde son mode en s'effaçant, si le lien suivant n'en a pas.
      if (target.mode !== 'normal') blendLayer.style.mixBlendMode = target.mode
    }
    current = target
    from = drawn
    gsap.fromTo(morph, { t: 0 }, { t: 1, ...MORPH, overwrite: true })
  }

  function hide() {
    if (!visible) return
    visible = false
    root.classList.remove('is-visible')
    html.classList.remove('has-cursor')
  }

  function setText(value, icon) {
    label.textContent = value
    if (icon) label.dataset.icon = icon
    else delete label.dataset.icon
    // Largeur paire : centrée, l'étiquette tombe sur les pixels et son trait de 0,5 px reste net.
    label.style.width = ''
    const w = Math.ceil(parseFloat(getComputedStyle(label).width) / 2) * 2
    label.style.width = `${w}px`
    return w
  }

  // Le calque est placé sur la souris (transform) et la forme tracée autour.
  const painted = {}
  const paint = (key, value, set) => {
    if (painted[key] !== value) set((painted[key] = value))
  }
  let last = []
  gsap.ticker.add(() => {
    if (!visible) return
    // Au repos, rien à retracer. Sauf sous un lien : le trait suit le lien, qui peut bouger.
    const state = [current, from, x, y, lag.x, lag.y, morph.t]
    if (current.kind !== 'line' && state.every((value, i) => value === last[i])) return
    last = state

    const to = shapeOf(current)
    const shape = from && morph.t < 1 ? blend(from, to, morph.t) : to
    drawn = shape

    paint('origin', `translate(${x}px, ${y}px)`, (v) => (layer.style.transform = blendLayer.style.transform = v))
    paint('blend', shape.blend, (v) => {
      layer.style.opacity = 1 - v
      blendLayer.style.opacity = v
    })
    paint('shadow', shape.shadow, (v) => layer.style.setProperty('--shadow', v))
    const d = pathData(shape.points.map(([px, py]) => [px - x, py - y]))
    paint('d', d, (v) => paths.forEach((p) => p.setAttribute('d', v)))
    paint('fill', css(shape.fill), (v) => paths.forEach((p) => (p.style.fill = v)))
    paint('stroke', css(shape.stroke), (v) => paths.forEach((p) => (p.style.stroke = v)))
    paint('width', shape.width, (v) => paths.forEach((p) => (p.style.strokeWidth = v)))
    paint('text', gsap.utils.clamp(0, 1, (shape.text - 0.7) / 0.3), (v) => (label.style.opacity = v))
    paint('label', `translate(${lag.x - x}px, ${lag.y - y}px) scale(${shape.scale})`, (v) => (label.style.transform = v))
  })

  const onPointer = (e) => {
    if (e.pointerType !== 'mouse') return hide()
    x = e.clientX
    y = e.clientY
    update(e.target)
  }

  const onOut = (e) => {
    if (!e.relatedTarget) hide()
  }

  // La page défile sous la souris immobile : l'élément survolé change sans pointermove.
  let frame = 0
  const onScroll = () => {
    if (!visible || frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      refresh()
    })
  }

  refresh = () => {
    if (visible) update(document.elementFromPoint(x, y))
  }

  // pointerover : aussi à l'entrée d'une iframe, d'où plus aucun pointermove ne remonte.
  for (const type of ['pointermove', 'pointerover', 'pointerdown']) document.addEventListener(type, onPointer)
  document.addEventListener('pointerout', onOut)
  document.addEventListener('dragstart', hide) // glisser une image : le navigateur affiche son curseur
  window.addEventListener('scroll', onScroll, { capture: true, passive: true }) // capture : aussi le défilement d'un bloc
}

export function lockCursor(on) {
  locked = on
  refresh()
}

export function refreshCursor() {
  refresh()
}
