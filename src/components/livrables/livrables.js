import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { updateHitAreas } from '@/scripts/core/hit-areas.js'
import { reducedMotion } from '@/scripts/core/motion.js'

export default function livrables(section) {
  const questions = [...section.querySelectorAll('.faq-item__question')]
  const images = [...section.querySelectorAll('.livrables__image')]
  const visual = section.querySelector('.livrables__visual')
  let clicked = null

  const refresh = () => {
    ScrollTrigger.refresh()
    updateHitAreas()
  }

  // Écran étroit : la ligne cliquée peut être passée sous le visuel, resté en haut.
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
