import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { updateHitAreas } from '@/scripts/core/hit-areas.js'
import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Section « livrables » (livrables.html) : un livrable déplié à la fois, et son visuel à côté.
 * La ligne ouverte peut se refermer : le visuel reste alors le sien.
 *
 * Le script ne change que des attributs et des classes : l'affichage et les animations sont
 * dans livrables.css et faq.css.
 */
export default function livrables(section) {
  const questions = [...section.querySelectorAll('.faq-item__question')]
  const images = [...section.querySelectorAll('.livrables__image')]
  const visual = section.querySelector('.livrables__visual')
  let clicked = null

  // La hauteur de la page a changé : repères de scroll et zones de clic à recalculer.
  const refresh = () => {
    ScrollTrigger.refresh()
    updateHitAreas()
  }

  // Écran étroit : la réponse repliée au-dessus peut avoir fait passer la ligne cliquée
  // sous le visuel, qui reste en haut de l'écran.
  const keepVisible = () => {
    if (!clicked || getComputedStyle(visual).position !== 'sticky') return
    const covered = visual.getBoundingClientRect().bottom - clicked.getBoundingClientRect().top
    if (covered > 0) window.scrollBy({ top: -covered, behavior: reducedMotion ? 'instant' : 'smooth' })
  }

  const onClick = (e) => {
    const question = e.target.closest('.faq-item__question')
    if (!question) return
    clicked = question
    const open = question.getAttribute('aria-expanded') !== 'true'
    for (const other of questions) other.setAttribute('aria-expanded', open && other === question)
    if (open) images.forEach((image, i) => image.classList.toggle('is-active', questions[i] === question))
    if (reducedMotion) {
      // Sans transition, pas de transitionend.
      refresh()
      keepVisible()
    }
  }

  const onTransitionEnd = (e) => {
    if (e.propertyName !== 'grid-template-rows') return
    refresh()
    keepVisible()
    clicked = null
  }

  section.addEventListener('click', onClick)
  section.addEventListener('transitionend', onTransitionEnd)

  return () => {
    section.removeEventListener('click', onClick)
    section.removeEventListener('transitionend', onTransitionEnd)
  }
}
