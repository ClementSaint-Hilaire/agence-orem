import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { appear, ease, reducedMotion } from '@/scripts/core/motion.js'
import cardPreview, { caseImages } from '@/components/project-card/project-card.js'

const ALL = 'tous'
const SHOT_GAP = 12 // = espace entre deux images en liste (projets-fav.css)

export default function projetsFav(section) {
  const items = [...section.querySelectorAll('.projets-fav__item')]
  const filters = [...section.querySelectorAll('.projets-fav__filter')]
  const views = [...section.querySelectorAll('.projets-fav__view')]
  const lists = [...section.querySelectorAll('.projets-fav__list')]
  const heights = () => lists.map((list) => list.offsetHeight)
  const cards = items.map((item) => {
    const media = item.querySelector('.project-card__media')
    const { shots, load } = addGallery(item, media)
    return { item, media, img: media.querySelector('img'), meta: item.querySelector('.project-card__meta'), strip: media.parentElement, shots, load }
  })

  const previews = items.map((item) => cardPreview(item.querySelector('.project-card'), { enabled: () => view === 'grid' }))

  // Les animations créées plus tard (clics, scroll) rejoignent ce contexte.
  const ctx = gsap.context(() => {})
  const reveal = reducedMotion ? null : scrollReveal(section, cards, ctx)
  let running = null
  let view = section.dataset.view // affichage demandé (data-view change en cours d'animation)
  press(views, view)
  const stopLoading = loadGalleries(section, cards)

  // Termine l'animation en cours et celle qu'elle enchaîne (liste → grille se fait en deux temps).
  function settle() {
    while (running && running.progress() < 1) running.progress(1, false)
    reveal?.finish()
  }

  function filter(value) {
    press(filters, value)
    const apply = () => {
      for (const { item } of cards) item.hidden = value !== ALL && !item.dataset.category.split(' ').includes(value)
    }
    if (reducedMotion) return apply()

    settle()
    const state = Flip.getState(items, { props: 'opacity' })
    apply()
    running = Flip.from(state, {
      duration: 0.9,
      ease: ease.curtain,
      absoluteOnLeave: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8, delay: 0.3, ease: ease.out }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }),
      onComplete: refresh,
    })
  }

  function setView(value) {
    if (value === view) return
    view = value
    press(views, value)
    if (reducedMotion) {
      section.dataset.view = value
      return
    }

    settle()
    const shown = cards.filter(({ item }) => !item.hidden)
    running = value === 'list' ? toList(shown) : toGrid(shown)
  }

  function toList(shown) {
    const state = Flip.getState(shown.flatMap((card) => [card.media, card.meta]))
    const from = heights()
    section.dataset.view = 'list'
    const to = heights()
    for (const { strip } of shown) strip.scrollLeft = 0
    const visible = shown.map(({ shots }) => shots.filter(onScreen))
    // Flip sort aussi le texte de la carte : sans rangées figées, la galerie remonterait à sa place
    // (mobile : texte au-dessus des images).
    const boxes = shown.map(({ item }) => item.querySelector('.project-card'))
    const rows = boxes.map((box) => getComputedStyle(box).gridTemplateRows)
    gsap.set(boxes, { gridTemplateRows: (i) => rows[i] })
    for (const shots of visible) gsap.set(shots, { x: behindThumb, autoAlpha: 0 })

    const tl = gsap
      .timeline({ onComplete: refresh })
      .add(resize(lists, from, to), 0)
      .add(Flip.from(state, { duration: 1.1, ease: ease.morph, absolute: true }), 0)
      .set(boxes, { clearProps: 'gridTemplateRows' })

    visible.forEach((shots, row) => {
      const at = 0.85 + row * 0.05
      tl.set(shots, { autoAlpha: 1 }, at).to(shots, { x: 0, duration: 1.2, ease: 'expo.out', stagger: 0.05, clearProps: 'all' }, at)
    })
    return tl
  }

  function toGrid(shown) {
    const shots = shown.flatMap((card) => card.shots)

    const tl = gsap.timeline({
      onComplete: () =>
        ctx.add(() => {
          const state = Flip.getState(shown.flatMap((card) => [card.media, card.meta]))
          const from = heights()
          section.dataset.view = 'grid'
          const to = heights()
          gsap.set(shots, { clearProps: 'all' })
          running = gsap
            .timeline({ onComplete: refresh })
            .add(resize(lists, from, to), 0)
            .add(Flip.from(state, { duration: 1.1, ease: ease.morph, absolute: true }), 0)
        }),
    })

    shown.forEach(({ strip, shots }, row) => {
      const passing = shots.slice(0, shots.findLastIndex(onScreen) + 1)
      tl.to(strip, { scrollLeft: 0, duration: 0.6, ease: 'power3.in' }, 0)
      tl.to(passing, { x: behindThumb, duration: 0.6, ease: 'power3.in', stagger: { each: 0.04, from: 'end' } }, row * 0.03)
    })
    return tl.set(shots, { autoAlpha: 0 })
  }

  const onClick = (e) => {
    const button = e.target.closest('button')
    if (filters.includes(button)) ctx.add(() => filter(button.value))
    else if (views.includes(button)) ctx.add(() => setView(button.value))
  }
  section.addEventListener('click', onClick)

  return () => {
    section.removeEventListener('click', onClick)
    previews.forEach((stop) => stop())
    stopLoading()
    ctx.revert()
  }
}

function press(buttons, value) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === value))
}

function refresh() {
  ScrollTrigger.refresh()
}

// Flip passe les cartes en absolu : la liste perd sa hauteur, on l'anime pour que la suite ne
// saute pas.
function resize(lists, from, to) {
  return gsap.fromTo(
    lists,
    { height: (i) => from[i] },
    { height: (i) => to[i], duration: 1.1, ease: ease.morph, clearProps: 'height' },
  )
}

function behindThumb(index, shot) {
  return -(shot.offsetLeft + shot.offsetWidth + SHOT_GAP)
}

function onScreen(shot) {
  const box = shot.getBoundingClientRect()
  const strip = shot.closest('.projets-fav__strip').getBoundingClientRect()
  return box.right > strip.left && box.left < strip.right
}

function addGallery(item, media) {
  item.querySelector('.projets-fav__more')?.remove() // page remontée (retour d'une modale)

  if (!media.parentElement.matches('.projets-fav__strip')) {
    const strip = Object.assign(document.createElement('div'), { className: 'projets-fav__strip' })
    strip.tabIndex = -1
    media.replaceWith(strip)
    strip.append(media)
  }

  const more = document.createElement('div')
  more.className = 'projets-fav__more'
  more.setAttribute('aria-hidden', 'true')
  media.after(more)

  const cover = media.querySelector('img').getAttribute('src')
  const shots = []
  const load = () =>
    caseImages(item.querySelector('.project-card').href).then((images) => {
      for (const [src, ratio] of images.filter(([url]) => url !== cover)) {
        const shot = document.createElement('div')
        shot.className = 'projets-fav__shot'
        // loading avant src : chargées seulement quand la liste s'affiche
        const img = Object.assign(document.createElement('img'), { alt: '', loading: 'lazy', decoding: 'async', src })
        img.style.aspectRatio = `auto ${ratio}`
        shot.append(img)
        more.append(shot)
        shots.push(shot)
      }
    })
  return { shots, load }
}

// Les galeries ne servent qu'à la liste : en grille, on les lit quand la section arrive à l'écran.
function loadGalleries(section, cards) {
  const load = () => cards.forEach((card) => card.load())
  if (section.dataset.view === 'list') {
    load()
    return () => {}
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    observer.disconnect()
    load()
  })
  observer.observe(section.querySelector('.projets-fav__head'))
  return () => observer.disconnect()
}

function scrollReveal(section, cards, ctx) {
  const title = section.querySelector('.projets-fav__title')
  const controls = section.querySelectorAll('.projets-fav__views, .projets-fav__filters, .projets-fav__all')
  const words = SplitText.create(title, { type: 'words', mask: 'words' }).words

  gsap.set(words, { yPercent: 110 })
  gsap.set(controls, { autoAlpha: 0 })
  gsap
    .timeline({ scrollTrigger: { trigger: section.querySelector('.projets-fav__head'), start: 'top 85%', once: true } })
    .to(words, { yPercent: 0, duration: 1.2, ease: ease.out, stagger: 0.04 })
    .to(controls, { autoAlpha: 1, duration: 0.8, ease: 'power2.out', stagger: 0.12 }, 0.3)

  const blur = section.dataset.view === 'list'
  for (const { media, meta } of cards) {
    if (blur) gsap.set(media, appear.from)
    gsap.set(meta, { autoAlpha: 0, y: 16 })
  }

  const pending = new Set(cards)
  const open = (batch) => {
    for (const card of batch) pending.delete(card)
    const tl = gsap.timeline()
    if (blur) tl.to(batch.map((c) => c.media), { ...appear.to, stagger: 0.08, clearProps: 'filter,opacity,visibility' }, 0)
    tl.to(batch.map((c) => c.meta), { autoAlpha: 1, y: 0, duration: 1, ease: ease.out, stagger: 0.08, clearProps: 'all' }, blur ? appear.to.duration : 0)
  }

  const byItem = new Map(cards.map((card) => [card.item, card]))
  const triggers = ScrollTrigger.batch(
    cards.map((card) => card.item),
    { start: 'top 90%', once: true, onEnter: (els) => ctx.add(() => open(els.map((el) => byItem.get(el)))) },
  )

  return {
    finish() {
      if (!pending.size) return
      for (const trigger of triggers) trigger.kill()
      const rest = [...pending]
      pending.clear()
      gsap.set(rest.map((c) => c.media), { clearProps: 'filter,opacity,visibility' })
      gsap.set(rest.map((c) => c.meta), { clearProps: 'all' })
    },
  }
}
