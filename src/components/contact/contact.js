import { updateHitAreas } from '@/scripts/core/hit-areas.js'

export default function contact(section) {
  const tabs = [...section.querySelectorAll('[role="tab"]')]

  const select = (tab) => {
    for (const other of tabs) {
      const selected = other === tab
      other.setAttribute('aria-selected', selected)
      other.tabIndex = selected ? 0 : -1
      section.querySelector(`#${other.getAttribute('aria-controls')}`).classList.toggle('is-inactive', !selected)
    }
    updateHitAreas()
  }

  const onClick = (e) => {
    const tab = e.target.closest('[role="tab"]')
    if (tab) select(tab)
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

  section.addEventListener('click', onClick)
  section.addEventListener('keydown', onKeydown)

  return () => {
    section.removeEventListener('click', onClick)
    section.removeEventListener('keydown', onKeydown)
  }
}
