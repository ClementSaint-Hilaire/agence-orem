import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Carrousel « temoignages » (temoignages.html).
 *
 * La barre active se remplit (animation CSS) ; à la fin, on passe à la diapositive suivante.
 * La pause (survol ou focus clavier d'un lien ou d'une barre, section hors écran) est donc
 * gérée par animation-play-state, dans temoignages.css. Un clic sur une barre mène à sa
 * diapositive. Avec « Réduire les animations », pas de défilement automatique.
 */
export default function temoignages(section) {
  const slides = [...section.querySelectorAll('.temoignages__slide')]
  const bars = [...section.querySelectorAll('.temoignages__bar')]
  let current = 0

  const show = (index) => {
    current = (index + slides.length) % slides.length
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
  section.addEventListener('click', onClick)
  section.addEventListener('animationend', onEnd)
  section.classList.toggle('is-auto', !reducedMotion)

  // Ne défile que si la section occupe une bonne part de l'écran.
  const observer = new IntersectionObserver(
    ([entry]) => section.classList.toggle('is-visible', entry.isIntersecting),
    { threshold: 0.4 },
  )
  observer.observe(section)

  return () => {
    observer.disconnect()
    section.removeEventListener('click', onClick)
    section.removeEventListener('animationend', onEnd)
  }
}
