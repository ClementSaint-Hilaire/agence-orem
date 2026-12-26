import { updateHitAreas } from '@/scripts/core/hit-areas.js'

/**
 * Page Contact (contact.html) : choix formulaire / rendez-vous, et envoi du formulaire.
 *
 * L'envoi part vers l'attribut action du <form> (POST FormData). Tant qu'il est vide, rien
 * n'est envoyé : on le dit au visiteur plutôt que d'afficher un faux succès.
 */
export default function contact(section) {
  const tabs = [...section.querySelectorAll('[role="tab"]')]
  const form = section.querySelector('.contact-form')
  const submit = form.querySelector('[type="submit"]')
  const status = form.querySelector('.contact-form__status')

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

  const onSubmit = async (e) => {
    e.preventDefault()
    const url = form.getAttribute('action')
    if (!url) {
      status.textContent = 'L’envoi en ligne n’est pas encore activé.'
      return
    }

    submit.disabled = true
    status.textContent = 'Envoi…'
    try {
      const response = await fetch(url, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) throw new Error(`${response.status}`)
      form.reset()
      status.textContent = 'Message envoyé, merci !'
    } catch {
      status.textContent = 'L’envoi a échoué. Réessayez dans un instant.'
    }
    submit.disabled = false
  }

  section.addEventListener('click', onClick)
  section.addEventListener('keydown', onKeydown)
  form.addEventListener('submit', onSubmit)

  return () => {
    section.removeEventListener('click', onClick)
    section.removeEventListener('keydown', onKeydown)
    form.removeEventListener('submit', onSubmit)
  }
}
