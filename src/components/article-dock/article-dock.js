import { gsap } from 'gsap'
import { updateHitAreas } from '@/scripts/core/hit-areas.js'
import { isParked } from '@/scripts/core/modal-backdrop.js'
import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Trois états (data-state) : « mini », les graduations seules ; « chapters », avec les titres (survol,
 * clavier, toucher) ; « form », le formulaire de contact, en fin d'article.
 *
 * Une fois les suggestions dépassées, le formulaire s'ouvre et la page descend d'elle-même jusqu'à lui.
 * Remonter interrompt ce défilement et referme le formulaire.
 */

const TICKS = 22
const LENS = [1, 0.667, 0.5, 0.333, 0] // hauteur d'une graduation, selon sa distance au repère
const TICK = 0.222
const TICK_CHAPTER = 0.333
const TITLE_TOP = 96 // place d'un titre à l'écran quand on ouvre son chapitre
const PASSED = 96 // espace visible sous les suggestions à partir duquel elles sont dépassées
const LEAVE = 120 // en remontant, distance à la fin de la page où le formulaire se referme
const TURN = 16 // px dans un même sens, pour ne pas réagir à un tremblement du trackpad
const SETTLE_FORM = { duration: 1, ease: 'power2.out' } // = transition de l'état « form » (article-dock.css)
const UP_KEYS = ['ArrowUp', 'PageUp', 'Home', 'Escape']
const SETTLE = 400 // le temps de s'ouvrir, le bloc montre le chapitre en cours, pas celui sous la souris

const clamp = gsap.utils.clamp(0, 1)
const mix = gsap.utils.interpolate
const onTick = (at) => Math.round(at * (TICKS - 1)) / (TICKS - 1) // un chapitre commence sur une graduation

export default function articleDock(dock) {
  const page = dock.closest('[data-barba="container"]')
  const card = dock.closest('.case')
  const content = card.querySelector('.article')
  const text = card.querySelector('.article__text')
  const headings = [...text.querySelectorAll('h2')]
  const zone = dock.querySelector('.article-dock__zone')
  const track = dock.querySelector('.article-dock__track')
  const ruler = dock.querySelector('.article-dock__ruler')
  const form = dock.querySelector('.article-dock__form')

  const chapters = ['Introduction', ...headings.map((heading) => heading.textContent)].map((title) => {
    const button = document.createElement('button')
    const label = document.createElement('span')
    button.type = 'button'
    button.className = 'article-dock__chapter'
    label.textContent = title
    button.append(label)
    const item = document.createElement('li')
    item.append(button)
    return { item, button }
  })
  const buttons = chapters.map(({ button }) => button)
  track.replaceChildren(...chapters.map(({ item }) => item))

  const ticks = Array.from({ length: TICKS }, () => {
    const tick = document.createElement('span')
    tick.className = 'article-dock__tick'
    return tick
  })
  ruler.replaceChildren(...ticks)
  dock.hidden = false

  let state = 'mini'
  let hovered = false
  let touched = false
  let openedAt = 0
  let aim = null // chapitre visé à la souris ou au clavier : { index, at }
  let marks = [] // début de chaque chapitre sur la règle, de 0 à 1
  let stops = [] // et sa position de défilement ; la dernière est la fin du texte
  let progress = 0
  let lastY = scrollY
  let travel = 0 // chemin parcouru depuis le dernier changement de sens ; positif vers le bas
  let navigating = false // défilement lancé par un clic sur un chapitre
  let touching = false
  let descent = null
  let away = false // article gardé derrière une autre modale

  // Tout est compté depuis la page et non depuis le scroll : pendant les transitions, elle est
  // déplacée ou fixée à l'écran.
  const measure = () => {
    const { top } = page.getBoundingClientRect()
    const { top: cardTop, bottom } = card.getBoundingClientRect()
    const start = cardTop - top
    const last = bottom - top - innerHeight
    const end = text.getBoundingClientRect().bottom - top
    const tops = headings.map((heading) => heading.getBoundingClientRect().top - top)
    const lastTop = tops.at(-1) ?? 0

    marks = [0, ...tops.map((y) => onTick((y - start) / (end - start)))]
    stops = [0, ...tops.map((y) => y - TITLE_TOP), Math.max(end - innerHeight * 0.6, (lastTop + end) / 2 - TITLE_TOP)]
    stops = stops.map((y) => Math.max(0, Math.min(y, last)))
    const passed = content.lastElementChild.getBoundingClientRect().bottom <= innerHeight - PASSED
    return { y: -top, left: bottom - innerHeight, passed }
  }

  const progressAt = (y) => {
    const i = stops.findLastIndex((stop) => y >= stop)
    if (i === -1) return 0
    if (i === stops.length - 1) return 1
    return mix(marks[i], marks[i + 1] ?? 1, (y - stops[i]) / (stops[i + 1] - stops[i]))
  }
  const chapterAt = (at) => marks.findLastIndex((mark) => at >= mark - 0.5 / (TICKS - 1))

  const lens = { at: 0 }
  const draw = () => {
    const current = Math.round((aim ? progress : lens.at) * (TICKS - 1))
    const starts = new Set(marks.map((mark) => Math.round(mark * (TICKS - 1))))
    ticks.forEach((tick, i) => {
      const distance = Math.min(Math.abs(i - lens.at * (TICKS - 1)), LENS.length - 1)
      const near = Math.floor(distance)
      const height = mix(LENS[near], LENS[near + 1] ?? 0, distance - near)
      tick.style.scale = `1 ${Math.max(height, starts.has(i) ? TICK_CHAPTER : TICK).toFixed(3)}`
      tick.classList.toggle('is-current', i === current)
    })
  }
  const glide = reducedMotion ? null : gsap.quickTo(lens, 'at', { duration: 0.4, ease: 'power3', onUpdate: draw })

  const setState = (next) => {
    if (next === state) return
    if (state === 'mini') openedAt = performance.now()
    state = next
    dock.dataset.state = next
    form.inert = next !== 'form'
  }

  const stopDescent = () => {
    descent?.kill()
    descent = null
  }

  /** Descend jusqu'au bas de la page, au rythme où le bloc s'étend : il ne couvre jamais les suggestions. */
  const descend = (distance) => {
    stopDescent()
    if (distance <= 0 || isParked(dock)) return
    if (reducedMotion) return scrollBy(0, distance)
    const position = { y: scrollY }
    descent = gsap.to(position, {
      y: scrollY + distance,
      ...SETTLE_FORM,
      onUpdate: () => scrollTo(0, Math.max(scrollY, position.y)), // max : l'élan du visiteur peut aller plus vite
      onComplete: stopDescent,
    })
  }

  const render = () => {
    const { y, left, passed } = measure()
    progress = clamp(progressAt(y))

    // On ne referme pas le formulaire sous les doigts de qui le remplit.
    const writing = form.contains(document.activeElement) && left < innerHeight
    const atEnd = left <= 2
    const opens = atEnd || (passed && travel > TURN && !navigating)
    const closes = left > LEAVE && travel < -TURN && !writing
    if (state === 'form' ? !closes : opens) {
      const opening = state !== 'form'
      setState('form')
      if (opening && !touching) descend(left)
    } else {
      setState(hovered || touched || track.querySelector(':focus-visible') ? 'chapters' : 'mini')
    }

    // Un chapitre commence un peu avant que son titre n'arrive en haut de l'écran.
    const current = Math.max(0, stops.slice(0, -1).findLastIndex((stop) => y >= stop - innerHeight * 0.25 || stop === 0))
    const shown = aim?.index ?? current
    track.style.setProperty('--index', shown)
    buttons.forEach((button, i) => {
      button.classList.toggle('is-active', i === shown)
      if (i === current) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    })

    const at = aim?.at ?? progress
    if (glide) return glide(at)
    lens.at = at
    draw()
  }

  const setAim = (next) => {
    aim = next
    render()
  }

  const go = (index, { keyboard }) => {
    stopDescent()
    navigating = true
    measure()
    scrollTo({ top: stops[index], behavior: reducedMotion ? 'instant' : 'smooth' })
    if (!keyboard) return
    // Au clavier, la lecture reprend au titre du chapitre.
    const title = headings[index - 1] ?? card.querySelector('h1')
    title.tabIndex = -1
    title.focus({ preventScroll: true })
  }

  const atPointer = (e) => {
    const { left, width } = ruler.getBoundingClientRect()
    return clamp((e.clientX - left) / width)
  }

  const onEnter = (e) => {
    if (e.pointerType !== 'mouse') return
    hovered = true
    render()
  }
  const onLeave = (e) => {
    if (e.pointerType !== 'mouse') return
    hovered = false
    setAim(null)
  }
  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || performance.now() - openedAt < SETTLE) return
    const at = atPointer(e)
    setAim({ index: chapterAt(at), at })
  }
  const onFocusIn = (e) => {
    const index = buttons.indexOf(e.target)
    if (index !== -1 && e.target.matches(':focus-visible')) setAim({ index, at: marks[index] })
  }
  const onFocusOut = () => requestAnimationFrame(() => setAim(null))

  const onClick = (e) => {
    if (state === 'mini') {
      touched = true // au doigt : le premier toucher ouvre, le suivant choisit
      return render()
    }
    const index = buttons.indexOf(e.target.closest('.article-dock__chapter'))
    if (index !== -1) go(index, { keyboard: e.detail === 0 })
    else if (e.target.closest('.article-dock__ruler')) go(chapterAt(atPointer(e)), { keyboard: false })
  }
  let idle = 0
  const onScroll = () => {
    // C'est l'autre modale qui défile ; au retour, l'article est rendu tel qu'on l'a laissé.
    if (isParked(dock)) {
      away = true
      return stopDescent()
    }
    const step = away ? 0 : scrollY - lastY
    away = false
    lastY = scrollY
    if (step) travel = step > 0 === travel > 0 ? travel + step : step
    clearTimeout(idle)
    idle = setTimeout(() => {
      if (navigating) travel = 0 // seul un défilement du visiteur doit ouvrir le formulaire
      navigating = false
    }, 150)
    render()
  }
  const onWheel = (e) => {
    if (e.deltaY < 0) stopDescent()
  }
  const onUpKey = (e) => {
    if (UP_KEYS.includes(e.key)) stopDescent()
  }
  // Au doigt, la page ne peut descendre d'elle-même qu'une fois le doigt levé.
  const onTouchStart = () => {
    touching = true
    stopDescent()
  }
  const onTouchEnd = (e) => {
    touching = e.touches.length > 0
    if (!touching && state === 'form' && travel > 0 && !form.contains(e.target)) descend(measure().left)
  }

  const onPointerDown = (e) => {
    if (!touched || zone.contains(e.target)) return
    touched = false
    render()
  }

  // Échap quitte d'abord le champ, sans fermer la modale et perdre le message.
  const onKeydown = (e) => {
    if (e.key !== 'Escape' || !e.target.matches('input, textarea')) return
    e.preventDefault()
    e.target.blur()
  }
  const onTransitionEnd = (e) => {
    if (e.propertyName === 'height') updateHitAreas()
  }

  const reserve = () => {
    card.style.setProperty('--dock-form', `${form.offsetHeight}px`)
    render()
  }
  reserve()
  draw()
  const observer = new ResizeObserver(reserve)
  observer.observe(form)
  observer.observe(text)

  const controller = new AbortController()
  const { signal } = controller
  zone.addEventListener('pointerenter', onEnter, { signal })
  zone.addEventListener('pointerleave', onLeave, { signal })
  zone.addEventListener('click', onClick, { signal })
  zone.addEventListener('transitionend', onTransitionEnd, { signal })
  ruler.addEventListener('pointermove', onMove, { signal })
  track.addEventListener('focusin', onFocusIn, { signal })
  track.addEventListener('focusout', onFocusOut, { signal })
  form.addEventListener('focusout', onFocusOut, { signal })
  form.addEventListener('keydown', onKeydown, { signal })
  document.addEventListener('pointerdown', onPointerDown, { signal })
  document.addEventListener('keydown', onUpKey, { signal })
  addEventListener('scroll', onScroll, { passive: true, signal })
  addEventListener('wheel', onWheel, { passive: true, signal })
  addEventListener('touchstart', onTouchStart, { passive: true, signal })
  addEventListener('touchend', onTouchEnd, { passive: true, signal })
  addEventListener('touchcancel', onTouchEnd, { passive: true, signal })
  addEventListener('resize', render, { signal })

  return () => {
    stopDescent()
    clearTimeout(idle)
    observer.disconnect()
    controller.abort()
  }
}
