/**
 * Survol d'une carte de projet (project-card.html) : les images du cas d'étude défilent
 * dans le visuel, une toutes les 0,5 s, en commençant par la couverture. Au départ du
 * pointeur, la couverture revient.
 *
 * Les images sont celles de la galerie de la page du cas (.case-gallery) : on la lit au
 * premier survol, donc rien à renseigner à la main. Les vidéos et pages intégrées sont
 * ignorées. Un cas sans galerie (ex. Verdon) garde sa couverture.
 *
 * Seulement avec un pointeur qui survole (pas au toucher), et tant que `enabled()` est vrai
 * (la section projets-fav le coupe en affichage liste). Renvoie une fonction qui
 * remet la carte comme avant (à appeler au démontage de la page).
 */

const INTERVAL = 500 // ms : durée d'affichage de chaque image
const LOOKAHEAD = 2 // images chargées d'avance, pour qu'elles soient prêtes à leur tour

export default function cardPreview(card, { enabled = () => true } = {}) {
  if (!window.matchMedia('(hover: hover)').matches) return () => {}

  const media = card.querySelector('.project-card__media')
  const cover = media.querySelector('img')

  let slides // <img> de chaque image : la couverture, puis celles du cas (créées au premier survol)
  let urls // images du cas (caseImages) : lues une seule fois
  let current = 0
  let hover = 0 // numéro du survol en cours : un survol terminé n'agit plus

  const loaded = new Map() // index → promesse tenue quand l'image est chargée et décodée

  function load(index) {
    if (!loaded.has(index)) {
      const img = slides[index]
      img.src ||= img.dataset.src
      loaded.set(index, img.decode().catch(() => {})) // image en erreur : on ne bloque pas le défilement
    }
    return loaded.get(index)
  }

  function show(index) {
    slides[current].hidden = true
    slides[index].hidden = false
    current = index
  }

  async function enter() {
    if (!enabled()) return
    const id = ++hover
    let hold = wait(INTERVAL) // la couverture reste 0,5 s à partir de l'entrée du pointeur
    urls ??= caseImages(card.href)
    const list = await urls
    if (!list.length || id !== hover || !enabled()) return

    slides ??= [cover, ...list.map(([src]) => addSlide(media, src))]
    for (let k = 1; k <= LOOKAHEAD; k++) load(k % slides.length)

    while (true) {
      await hold
      if (id !== hover) return

      const next = (current + 1) % slides.length
      await load(next) // image pas encore arrivée (connexion lente) : on attend, sans écran vide
      if (id !== hover) return

      if (!enabled()) return leave() // l'affichage a changé pendant le survol

      show(next)
      hold = wait(INTERVAL)
      for (let k = 1; k <= LOOKAHEAD; k++) load((next + k) % slides.length)
    }
  }

  function leave() {
    hover++
    if (slides) show(0)
  }

  card.addEventListener('mouseenter', enter)
  card.addEventListener('mouseleave', leave)

  return () => {
    card.removeEventListener('mouseenter', enter)
    card.removeEventListener('mouseleave', leave)
    hover++
    media.querySelectorAll('[data-slide]').forEach((img) => img.remove())
    cover.hidden = false
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Image du cas, posée sur le visuel, masquée jusqu'à son tour. Sans src : elle ne charge
// que lorsque load() la demande.
function addSlide(media, src) {
  const img = document.createElement('img')
  img.alt = ''
  img.decoding = 'async'
  img.hidden = true
  img.dataset.slide = ''
  img.dataset.src = src
  media.append(img)
  return img
}

// Images de la galerie du cas, dans l'ordre de la page : [adresse, proportions de son cadre].
export async function caseImages(href) {
  try {
    const response = await fetch(href)
    if (!response.ok) return []
    const page = new DOMParser().parseFromString(await response.text(), 'text/html')
    const images = [...page.querySelectorAll('.case-gallery .media > img')].map((img) => [
      img.getAttribute('src'),
      img.parentElement.classList.contains('case-gallery__square') ? '1' : '1620 / 1095', // case-gallery.css
    ])
    return [...new Map(images.filter(([src]) => src))] // chaque image une seule fois
  } catch {
    return []
  }
}
