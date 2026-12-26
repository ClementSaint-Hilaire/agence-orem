/**
 * Comparatif des offres (pages/branding/niveaux-de-prestation.html) : les noms des deux
 * colonnes n'apparaissent qu'une fois collés en haut de l'écran (prestations.css).
 */
export default function prestations(section) {
  const columns = section.querySelector('.prestations__columns')
  const update = () => columns.classList.toggle('is-stuck', columns.getBoundingClientRect().top <= 0.5)

  addEventListener('scroll', update, { passive: true })

  return () => removeEventListener('scroll', update)
}
