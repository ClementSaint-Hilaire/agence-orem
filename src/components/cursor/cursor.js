import { gsap } from 'gsap'
import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Une seule forme tracée en 4 coins (flèche, étiquette, trait d'un .link-line) : d'une forme à
 * l'autre, chaque coin glisse vers son équivalent. L'icône « agrandir » en a deux (points, twin) :
 * la flèche s'y dédouble.
 */

const FOLLOW = 0.2
const MORPH = { duration: 0.15, ease: 'power3.out' }
const LABEL_HEIGHT = 22 // = hauteur de .cursor__label (cursor.css)
const HOVER_SCALE = 1.15
const CLICKABLE = 'a[href], button:not(:disabled), [role="button"], summary, label:has(input:not(:disabled))'
const NATIVE = 'iframe, input, textarea, select, [contenteditable]:not([contenteditable="false"])'

// Un tracé : un départ, puis 4 coins, chacun un segment (L) et deux courbes (C). corners() complète
// ceux qui n'ont qu'une courbe par coin : la seconde est nulle.
const corners = ([start, ...rest]) => [start, ...rest.flatMap((p, i) => (i % 4 === 3 ? [p, p, p, p] : [p]))]

// Tracé de public/cursor.svg (garder les deux identiques). La pointe (1, 1) est ramenée à l'origine.
const ARROW = corners([
  [4.6167, 15.1241],
  [0.51268, 0.985084], [0.422013, 0.672718], [0.74267, 0.399686], [1.03659, 0.538988],
  [14.3406, 6.84442], [14.6536, 6.99276], [14.6181, 7.4491], [14.2859, 7.54718],
  [8.74915, 9.18211], [8.33962, 9.30304], [8.00049, 9.5918], [7.81583, 9.97682],
  [5.3192, 15.1821], [5.16942, 15.4944], [4.71324, 15.4568], [4.6167, 15.1241],
]).map(([x, y]) => [x - 1, y - 1])

// Tracé de public/cursor-expand.svg, centré sur la souris et élargi de 0,5 px : son contour de 1 px
// est à l'extérieur du noir, celui du curseur à cheval sur le tracé. Réduit à la taille de la flèche
// (EXPAND_SIZE). Coins dans l'ordre de ceux de la flèche : pointe, aile, creux, aile.
const EXPAND_SIZE = 0.75
const EXPAND = [
  [
    [11.997, 21.028],
    [4.219, 21.028], [3.887, 21.028], [3.569, 20.896], [3.335, 20.662], [3.101, 20.428], [2.969, 20.11], [2.969, 19.778],
    [2.969, 12], [2.969, 11.31], [3.529, 10.75], [4.219, 10.75], [4.909, 10.75], [5.469, 11.31], [5.469, 12],
    ...Array(7).fill([6.082, 17.915]),
    [11.997, 18.528], [12.687, 18.529], [13.245, 19.088], [13.245, 19.778], [13.245, 20.468], [12.687, 21.028], [11.997, 21.028],
  ],
  [
    [11.997, 2.973],
    [20.02, 2.996], [20.26, 3.044], [20.483, 3.162], [20.658, 3.338], [20.892, 3.572], [21.024, 3.89], [21.024, 4.222],
    [21.024, 12], [21.024, 12.69], [20.465, 13.25], [19.774, 13.25], [19.084, 13.25], [18.526, 12.69], [18.526, 12],
    ...Array(7).fill([18.056, 6.287]),
    [11.997, 5.472], [11.307, 5.472], [10.747, 4.912], [10.747, 4.222], [10.747, 3.532], [11.307, 2.973], [11.997, 2.973],
  ],
].map((points) => points.map(([x, y]) => [(x - 12) * EXPAND_SIZE, (y - 12) * EXPAND_SIZE]))

// Même tracé en rectangle ; des courbes de 0,01 px gardent les angles vifs.
function box(l, t, r, b) {
  const e = 0.01
  return corners([
    [l, b - e],
    [l, t + e], [l, t], [l, t], [l + e, t],
    [r - e, t], [r, t], [r, t], [r, t + e],
    [r, b - e], [r, b], [r, b], [r - e, b],
    [l + e, b], [l, b], [l, b], [l, b - e],
  ])
}

function pathData(points) {
  const pt = ([x, y]) => `${+x.toFixed(3)} ${+y.toFixed(3)}`
  let d = `M${pt(points[0])}`
  for (let i = 1; i < points.length; i += 7) {
    d += `L${pt(points[i])}C${points.slice(i + 1, i + 7).map(pt).join(' ')}`
  }
  return `${d}Z`
}

const mix = (a, b, t) => a + (b - a) * t
const mixPoints = (a, b, t) => a.map(([x, y], i) => [mix(x, b[i][0], t), mix(y, b[i][1], t)])
const rgba = (color) => [...(color.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number), 1].slice(0, 4)
const css = ([r, g, b, a]) => `rgb(${r} ${g} ${b} / ${a})`

function blend(a, b, t) {
  return {
    points: mixPoints(a.points, b.points, t),
    twin: a.twin || b.twin ? mixPoints(a.twin ?? a.points, b.twin ?? b.points, t) : null,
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

    if (el.closest('[data-cursor-shape="expand"]')) return { kind: 'expand', hover }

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
    // Flèche et icône « agrandir » : même style, seul le tracé change.
    const parts = target.kind === 'expand' ? EXPAND : [ARROW]
    const [points, twin] = parts.map((part) => part.map(([px, py]) => [x + px * scale, y + py * scale]))
    return { points, twin, fill, stroke, width: 1, text: 0, scale, shadow, blend: 0 }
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
    const parts = shape.twin ? [shape.points, shape.twin] : [shape.points]
    const d = parts.map((part) => pathData(part.map(([px, py]) => [px - x, py - y]))).join('')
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
