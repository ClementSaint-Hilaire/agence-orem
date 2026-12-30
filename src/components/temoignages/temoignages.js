import { gsap } from 'gsap'
import { reducedMotion } from '@/scripts/core/motion.js'

const SWIPE = 0.3 // part de la largeur à parcourir, élan compris, pour changer de diapositive
const GLIDE = 200 // élan au relâchement : distance ajoutée, en ms de la vitesse du geste

/**
 * La barre active se remplit en CSS (temoignages.css, pause comprise) ; son animationend passe à la suivante.
 * Sur mobile, les diapositives se glissent aussi au doigt.
 */
export default function temoignages(section) {
  const slides = [...section.querySelectorAll('.temoignages__slide')]
  const bars = [...section.querySelectorAll('.temoignages__bar')]
  const mobile = window.matchMedia('(max-width: 720px)') // même limite que temoignages.css
  const offset = { x: 0 } // écart de la diapositive active à sa place, en px
  let current = 0
  let touch = null

  // Les autres se rangent de part et d'autre de l'active, en boucle.
  const rank = gsap.utils.wrap(-Math.floor(slides.length / 2), Math.ceil(slides.length / 2))

  const place = (x) => {
    offset.x = x
    section.classList.toggle('is-swiping', x !== 0)
    slides.forEach((slide, i) => {
      slide.style.translate = x ? `calc(${rank(i - current) * 100}% + ${x}px)` : ''
    })
  }

  const settle = () => {
    if (reducedMotion) return place(0)
    if (offset.x) gsap.to(offset, { x: 0, duration: 0.6, ease: 'power3.out', onUpdate: () => place(offset.x) })
  }

  const show = (index) => {
    gsap.killTweensOf(offset)
    current = (index + slides.length) % slides.length
    place(0)
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current))
    bars.forEach((bar, i) => {
      bar.classList.remove('is-active')
      bar.classList.toggle('is-done', i < current)
      bar.toggleAttribute('aria-current', i === current)
    })
    void section.offsetWidth // relance le remplissage, même si on reclique la barre active
    bars[current].classList.add('is-active')
  }

  const onClick = (e) => {
    const index = bars.indexOf(e.target.closest('.temoignages__bar'))
    if (index !== -1) show(index)
  }
  const onEnd = (e) => {
    if (e.animationName === 'temoignages-fill') show(current + 1)
  }

  const onTouchStart = (e) => {
    if (e.touches.length > 1) return onTouchEnd(e) // pincement : le zoom reste au navigateur
    if (!mobile.matches) return
    gsap.killTweensOf(offset) // on rattrape la diapositive là où elle est
    const { clientX: x, clientY: y } = e.touches[0]
    touch = { x, y, from: offset.x, time: e.timeStamp, speed: 0, swiping: false }
  }

  const onTouchMove = (e) => {
    if (!touch) return
    const { clientX: x, clientY: y } = e.touches[0]
    const dx = x - touch.x
    const elapsed = e.timeStamp - touch.time
    if (!touch.swiping) {
      if (!dx && y === touch.y) return
      // Le premier mouvement décide : vertical, la page défile.
      if (!e.cancelable || Math.abs(dx) <= Math.abs(y - touch.y)) return onTouchEnd(e)
      touch.swiping = true
    }
    e.preventDefault()
    if (elapsed > 0) touch.speed = gsap.utils.interpolate(touch.speed, dx / elapsed, 0.4)
    touch.x = x
    touch.time = e.timeStamp
    place(offset.x + dx)
  }

  // Aussi pour un geste abandonné (défilement, second doigt, touchcancel) : la diapositive revient.
  const onTouchEnd = (e) => {
    if (!touch) return
    const { from, swiping, speed, time } = touch
    touch = null
    if (swiping && e.type === 'touchend') {
      if (e.cancelable) e.preventDefault() // sinon le lien sous le doigt s'ouvrirait
      const { x } = offset
      const width = section.offsetWidth
      const side = Math.sign(x - from) // 1 : vers la droite, donc la précédente
      const glide = e.timeStamp - time > 80 ? 0 : speed * GLIDE // doigt arrêté avant de se lever : pas d'élan
      if ((x - from + glide) * side > width * SWIPE) {
        show(current - side)
        place(x - side * width) // la nouvelle active part d'où elle était à l'écran
      }
    }
    settle()
  }

  section.addEventListener('click', onClick)
  section.addEventListener('animationend', onEnd)
  section.addEventListener('touchstart', onTouchStart, { passive: true })
  section.addEventListener('touchmove', onTouchMove, { passive: false })
  section.addEventListener('touchend', onTouchEnd, { passive: false })
  section.addEventListener('touchcancel', onTouchEnd)
  section.classList.toggle('is-auto', !reducedMotion)

  const observer = new IntersectionObserver(
    ([entry]) => section.classList.toggle('is-visible', entry.isIntersecting),
    { threshold: 0.4 },
  )
  observer.observe(section)

  return () => {
    observer.disconnect()
    gsap.killTweensOf(offset)
    section.removeEventListener('click', onClick)
    section.removeEventListener('animationend', onEnd)
    section.removeEventListener('touchstart', onTouchStart)
    section.removeEventListener('touchmove', onTouchMove)
    section.removeEventListener('touchend', onTouchEnd)
    section.removeEventListener('touchcancel', onTouchEnd)
  }
}
