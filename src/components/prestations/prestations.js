export default function prestations(section) {
  const columns = section.querySelector('.prestations__columns')
  const update = () => columns.classList.toggle('is-stuck', columns.getBoundingClientRect().top <= 0.5)

  addEventListener('scroll', update, { passive: true })

  return () => removeEventListener('scroll', update)
}
