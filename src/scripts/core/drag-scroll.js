import { gsap } from 'gsap'
import { reducedMotion } from './motion.js'

const THRESHOLD = 5 // px : en deçà, c'est un clic
const GLIDE = 280 // élan au relâchement : distance parcourue, en ms de la vitesse du geste

/** Fait défiler une liste horizontale en la glissant à la souris. Le doigt et le trackpad défilent déjà. */
export function dragScroll(list) {
  const controller = new AbortController()
  const { signal } = controller
  let drag = null
  let dragged = false

  const stop = () => gsap.killTweensOf(list, 'scrollLeft')

  const onDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    stop()
    dragged = false
    drag = { from: e.clientX, scroll: list.scrollLeft, x: e.clientX, time: e.timeStamp, speed: 0 }
  }

  const onMove = (e) => {
    if (!drag) return
    if (!(e.buttons & 1)) return onUp(e) // relâché hors de la fenêtre
    if (!dragged && Math.abs(e.clientX - drag.from) < THRESHOLD) return
    dragged = true
    const elapsed = e.timeStamp - drag.time
    if (elapsed > 0) drag.speed = gsap.utils.interpolate(drag.speed, (drag.x - e.clientX) / elapsed, 0.4)
    drag.x = e.clientX
    drag.time = e.timeStamp
    list.scrollLeft = drag.scroll + drag.from - e.clientX
  }

  const onUp = (e) => {
    if (!drag) return
    const { speed, time } = drag
    drag = null
    if (!dragged) return
    setTimeout(() => (dragged = false)) // après le clic que le navigateur émet au relâchement
    if (reducedMotion || e.timeStamp - time > 80) return // souris arrêtée avant de relâcher : pas d'élan
    const end = gsap.utils.clamp(0, list.scrollWidth - list.clientWidth, list.scrollLeft + speed * GLIDE)
    gsap.to(list, { scrollLeft: end, duration: 0.9, ease: 'power3.out' })
  }

  // Glisser une carte ne doit pas l'ouvrir.
  const onClick = (e) => {
    if (!dragged) return
    e.preventDefault()
    e.stopPropagation()
  }

  // Le navigateur, lui, glisserait le lien ou son image.
  const onDragStart = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  list.addEventListener('pointerdown', onDown, { signal })
  list.addEventListener('click', onClick, { signal, capture: true })
  list.addEventListener('dragstart', onDragStart, { signal })
  list.addEventListener('wheel', stop, { signal, passive: true })
  // Sur la fenêtre : la souris peut sortir de la liste pendant le geste.
  addEventListener('pointermove', onMove, { signal })
  addEventListener('pointerup', onUp, { signal })

  return () => {
    stop()
    controller.abort()
  }
}
