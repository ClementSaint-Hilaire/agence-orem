import { gsap } from 'gsap'
import { ease, reducedMotion } from '../core/motion.js'

const ALL = 'tous'

export default function recherches(container) {
  const today = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date())
    .replace(/^./, (letter) => letter.toUpperCase())
  for (const el of container.querySelectorAll('[data-today]')) el.textContent = today

  const filters = [...container.querySelectorAll('.recherches-filter')]
  const items = [...container.querySelectorAll('[data-category]')]
  const content = container.querySelector('.recherches-content')
  const ctx = gsap.context(() => {})

  function apply(value) {
    for (const item of items) item.hidden = value !== ALL && item.dataset.category !== value
  }

  const onClick = (e) => {
    const button = e.target.closest('.recherches-filter')
    if (!button || button.getAttribute('aria-pressed') === 'true') return
    for (const filter of filters) filter.setAttribute('aria-pressed', String(filter === button))
    if (reducedMotion) return apply(button.value)

    ctx.add(() => {
      gsap.killTweensOf(content)
      gsap
        .timeline()
        .to(content, { autoAlpha: 0, duration: 0.2, ease: 'power1.out' })
        .call(apply, [button.value])
        .fromTo(content, { y: 16 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: ease.out, clearProps: 'all' })
    })
  }
  container.addEventListener('click', onClick)

  return () => {
    container.removeEventListener('click', onClick)
    ctx.revert()
  }
}
