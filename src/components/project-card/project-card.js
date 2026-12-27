const INTERVAL = 500
const LOOKAHEAD = 2

export default function cardPreview(card, { enabled = () => true } = {}) {
  if (!window.matchMedia('(hover: hover)').matches) return () => {}

  const media = card.querySelector('.project-card__media')
  const cover = media.querySelector('img')

  let slides
  let current = 0
  let hover = 0 // Jeton : un survol terminé n’agit plus.

  const loaded = new Map()

  function load(index) {
    if (!loaded.has(index)) {
      const img = slides[index]
      img.src ||= img.dataset.src
      loaded.set(index, img.decode().catch(() => {}))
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
    let hold = wait(INTERVAL)
    const list = await caseImages(card.href)
    if (!list.length || id !== hover || !enabled()) return

    slides ??= [cover, ...list.map(([src]) => addSlide(media, src))]
    for (let k = 1; k <= LOOKAHEAD; k++) load(k % slides.length)

    while (true) {
      await hold
      if (id !== hover) return

      const next = (current + 1) % slides.length
      await load(next)
      if (id !== hover) return

      if (!enabled()) return leave()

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

const galleries = new Map() // une seule lecture par page de cas

// [adresse, proportions du cadre] de chaque image de la galerie, dans l’ordre de la page.
export function caseImages(href) {
  if (!galleries.has(href)) {
    const images = readGallery(href).catch(() => {
      galleries.delete(href) // échec : on réessaiera
      return []
    })
    galleries.set(href, images)
  }
  return galleries.get(href)
}

async function readGallery(href) {
  const response = await fetch(href)
  if (!response.ok) throw new Error(response.statusText)
  const page = new DOMParser().parseFromString(await response.text(), 'text/html')
  const images = [...page.querySelectorAll('.case-gallery .media > img')].map((img) => [
    img.getAttribute('src'),
    img.parentElement.classList.contains('case-gallery__square') ? '1' : '1620 / 1095', // case-gallery.css
  ])
  return [...new Map(images.filter(([src]) => src))]
}
