export default function contactForm(form) {
  const submit = form.querySelector('[type="submit"]')
  const status = form.querySelector('.contact-form__status')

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

  form.addEventListener('submit', onSubmit)

  return () => form.removeEventListener('submit', onSubmit)
}
