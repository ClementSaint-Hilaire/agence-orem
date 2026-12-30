import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { updateHitAreas } from '@/scripts/core/hit-areas.js'
import { reducedMotion } from '@/scripts/core/motion.js'

/**
 * Hauteur de section fixe : chaque panneau réserve celle de l'onglet le plus haut avec sa plus
 * longue réponse dépliée, pour que la suite de la page ne bouge jamais (sauf sur mobile avant le
 * footer : voir faq.css).
 */
export default function faq(section) {
  const tabs = [...section.querySelectorAll('[role="tab"]')]

  const refresh = () => {
    ScrollTrigger.refresh()
    updateHitAreas()
  }

  // La question dépliée a moins de marge en bas (faq.css) : comptée repliée, quelques pixels en plus.
  const tallest = (panel) => {
    let closed = 0
    let longest = 0
    for (const item of panel.querySelectorAll('.faq-item')) {
      const { paddingTop, paddingBottom } = getComputedStyle(item.querySelector('.faq-item__question'))
      const answer = item.querySelector('.faq-item__answer').offsetHeight
      closed += item.offsetHeight - answer + parseFloat(paddingTop) - parseFloat(paddingBottom)
      longest = Math.max(longest, item.querySelector('.faq-item__content').offsetHeight)
    }
    return closed + longest
  }

  const panels = [...section.querySelectorAll('.faq__panel')]
  let height = 0

  const fixHeight = () => {
    // Les onglets masqués sont affichés le temps de la mesure : synchrone, rien ne se voit.
    const hidden = panels.filter((panel) => panel.hidden)
    for (const panel of hidden) panel.hidden = false
    const next = Math.max(...panels.map(tallest))
    for (const panel of hidden) panel.hidden = true
    if (next === height) return false
    height = next
    section.style.setProperty('--faq-height', `${height}px`)
    return true
  }

  // Tout de suite, avant les repères de scroll de la page.
  fixHeight()
  const observer = new ResizeObserver(() => fixHeight() && refresh())
  for (const text of section.querySelectorAll('.faq-item__label, .faq-item__content')) observer.observe(text)

  const select = (tab) => {
    for (const other of tabs) {
      const selected = other === tab
      other.setAttribute('aria-selected', selected)
      other.tabIndex = selected ? 0 : -1
      section.querySelector(`#${other.getAttribute('aria-controls')}`).hidden = !selected
    }
    refresh()
  }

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
    if (reducedMotion) refresh()
  }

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
    observer.disconnect()
    section.removeEventListener('click', onClick)
    section.removeEventListener('keydown', onKeydown)
    section.removeEventListener('transitionend', onTransitionEnd)
  }
}
