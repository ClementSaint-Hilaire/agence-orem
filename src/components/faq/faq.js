import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { updateHitAreas } from '@/scripts/core/hit-areas.js'
import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Section « faq » (faq.html) : onglets et questions dépliables. La modale FAQ de la page
 * Agence (pages/agence/faq.html) en reprend le design, sans onglets.
 *
 * Le script ne change que des attributs (aria-selected, aria-expanded, hidden) : l'affichage
 * et les animations sont dans faq.css. Une seule question dépliée à la fois par panneau.
 */
export default function faq(section) {
  const tabs = [...section.querySelectorAll('[role="tab"]')]

  // La hauteur de la page a changé : repères de scroll et zones de clic à recalculer.
  const refresh = () => {
    ScrollTrigger.refresh()
    updateHitAreas()
  }

  const select = (tab) => {
    for (const other of tabs) {
      const selected = other === tab
      other.setAttribute('aria-selected', selected)
      other.tabIndex = selected ? 0 : -1
      section.querySelector(`#${other.getAttribute('aria-controls')}`).hidden = !selected
    }
    refresh()
  }

  // La réponse qui se replie au-dessus remonte la question cliquée : on la garde à l'écran,
  // sous la navbar (surtout sur mobile, où les réponses sont longues).
  let frame = 0
  const keepVisible = (question) => {
    const floor = Math.min(question.getBoundingClientRect().top, 80)
    const end = performance.now() + 700 // un peu plus que la transition (faq.css)
    const follow = () => {
      const offset = question.getBoundingClientRect().top - floor
      if (offset < 0) window.scrollBy(0, offset)
      if (performance.now() < end) frame = requestAnimationFrame(follow)
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(follow)
  }

  const onClick = (e) => {
    const tab = e.target.closest('[role="tab"]')
    if (tab) return select(tab)

    const question = e.target.closest('.faq-item__question')
    if (!question) return
    const questions = [...question.closest('.faq__panel').querySelectorAll('.faq-item__question')]
    const open = question.getAttribute('aria-expanded') !== 'true'
    const above = questions.slice(0, questions.indexOf(question))
    if (above.some((other) => other.getAttribute('aria-expanded') === 'true')) keepVisible(question)
    for (const other of questions) other.setAttribute('aria-expanded', open && other === question)
    if (reducedMotion) refresh() // sinon : à la fin de la transition
  }

  // Clavier : les flèches passent d'un onglet à l'autre.
  const onKeydown = (e) => {
    const index = tabs.indexOf(e.target)
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (index === -1 || !step) return
    e.preventDefault()
    const next = tabs[(index + step + tabs.length) % tabs.length]
    next.focus()
    select(next)
  }

  const onTransitionEnd = (e) => {
    if (e.propertyName === 'grid-template-rows') refresh()
  }

  section.addEventListener('click', onClick)
  section.addEventListener('keydown', onKeydown)
  section.addEventListener('transitionend', onTransitionEnd)

  return () => {
    cancelAnimationFrame(frame)
    section.removeEventListener('click', onClick)
    section.removeEventListener('keydown', onKeydown)
    section.removeEventListener('transitionend', onTransitionEnd)
  }
}
