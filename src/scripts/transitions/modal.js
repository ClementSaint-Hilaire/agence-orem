import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { priorityImages } from '../core/images.js'
import { ease, reducedMotion } from '../core/motion.js'
import { freezeClone } from './shared-element.js'
import { betweenArticles, isArticle, modalArticleTransition } from './modal-article.js'
import { discard, layers, park, parkedFor, rewind, unpark, veil } from '../core/modal-backdrop.js'

/**
 * Les règles « from » + « to » passent avant shared-element et instant, et servent aussi avec
 * « Réduire les animations » : la page gardée derrière la modale en dépend.
 */

const isCase = (page) => page?.namespace === 'travaux'
const when = (rule) => ({ from: { custom: rule }, to: { custom: rule } })

// Depuis un article, une autre modale (le profil de son auteur) s'ouvre par-dessus : la fermer y ramène.
const opens = ({ current, next }) => isCase(next) && (!isCase(current) || (isArticle(current) && !isArticle(next)))
const closes = ({ current, next }) => isCase(current) && (!isCase(next) || Boolean(parkedFor(next.url.href)))
const follows = (data) =>
  isCase(data.current) && isCase(data.next) && !opens(data) && !closes(data) && !betweenArticles(data)

const SHORT = 0.3

let state = {}

export const modalOpenTransition = {
  name: 'modal-open',
  sync: true,
  ...when(opens),

  beforeLeave({ current, next }) {
    gsap.set(next.container, reducedMotion ? { autoAlpha: 0 } : { y: () => innerHeight })

    // Page garée derrière la modale ; Barba retirera le remplaçant renvoyé par park().
    current.container = park(current.container, current.url.href, { nested: isCase(current) })
    gsap.set(veil(), { autoAlpha: 0 })
    window.scrollTo({ top: 0, behavior: 'instant' }) // sans effet à l'écran : la page garée est fixe
    document.documentElement.classList.add('is-modal')
  },

  leave() {
    return gsap.to(veil(), { autoAlpha: 1, duration: reducedMotion ? SHORT : 0.8, ease: 'power2.out' })
  },

  async enter({ next }) {
    await priorityImages(next.container)

    if (reducedMotion) return gsap.to(next.container, { autoAlpha: 1, duration: SHORT, onStart: () => playIntro(next.container) })

    return gsap
      .timeline()
      .to(next.container, { y: 0, duration: 0.9, ease: ease.out, clearProps: 'transform' })
      .call(playIntro, [next.container], 0.5)
  },
}

const SLIDE = 1.1

export const modalNextTransition = {
  name: 'modal-next',
  sync: true,
  ...when(follows),

  beforeLeave({ trigger, next }) {
    // L'aperçu cliqué. Au retour arrière, trigger n'est pas un élément : rien ne monte.
    const peek = !reducedMotion && trigger instanceof Element ? trigger.closest('.case-next') : null
    const target = next.container.querySelector('.case-head__media')
    state = peek && target ? { peekTop: peek.getBoundingClientRect().top, clone: freezeClone(peek), target } : {}
  },

  beforeEnter({ next }) {
    // Fixée par-dessus la modale quittée le temps de la transition (rendue à la page : afterLeave).
    gsap.set(next.container, { position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 2, autoAlpha: 0 })

    const { clone, target } = state
    if (!clone) return

    // La modale suivante part de sous l'aperçu, son en-tête exactement sous la copie.
    const head = target.getBoundingClientRect()
    state.rise = state.peekTop - head.top
    gsap.set(next.container, { y: state.rise, autoAlpha: 1 })

    // La copie couvre tout l'en-tête ; le padding garde son texte centré sur la hauteur de l'aperçu.
    const extra = head.height - clone.offsetHeight
    if (extra > 0) Object.assign(clone.style, { height: `${head.height}px`, paddingBottom: `${extra}px` })
    target.style.visibility = 'hidden' // pas de liseré de l'image autour des coins de la copie
  },

  leave({ current }) {
    if (reducedMotion) return gsap.to(current.container, { autoAlpha: 0, duration: SHORT })

    if (!state.clone) {
      return gsap.to(current.container, { y: -innerHeight * 0.15, autoAlpha: 0, duration: 1.2, ease: 'power2.inOut' })
    }

    return gsap
      .timeline()
      .to(current.container, { y: -state.rise, duration: SLIDE, ease: ease.slide }, 0)
      .to(current.container, { autoAlpha: 0, duration: 0.5, ease: 'power1.in' }, SLIDE - 0.5)
  },

  async enter({ next }) {
    const { clone, target, rise } = state

    if (!clone) {
      return gsap
        .timeline()
        .to(next.container, { autoAlpha: 1, duration: reducedMotion ? SHORT : 0.6, ease: 'power2.out' }, 0.2)
        .call(playIntro, [next.container], reducedMotion ? 0 : 0.6)
    }

    const ready = priorityImages(next.container, 2500)
    const slide = gsap
      .timeline()
      .to(next.container, { y: 0, duration: SLIDE, ease: ease.slide, clearProps: 'transform' }, 0)
      .to(clone, { y: -rise, duration: SLIDE, ease: ease.slide }, 0)
      .to(clone.querySelector('.case-next__label'), { autoAlpha: 0, duration: 0.4, ease: 'power2.out' }, 0)
      .call(playIntro, [next.container], 0.6)

    await Promise.all([ready, new Promise((resolve) => gsap.delayedCall(SLIDE - 0.6, resolve))])
    target.style.visibility = ''
    await gsap.to(clone, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' })
    clone.remove()
    await slide
  },

  // La modale quittée est masquée (main.js) : la suivante reprend sa place, en haut de page.
  afterLeave({ next }) {
    gsap.set(next.container, { clearProps: 'position,top,left,width,zIndex' })
    window.scrollTo({ top: 0, behavior: 'instant' })
  },

  after() {
    state = {}
  },
}

export const modalCloseTransition = {
  name: 'modal-close',
  ...when(closes),

  beforeLeave(data) {
    // Barba doit remettre la page gardée, et non la copie qu'il vient de charger.
    const page = parkedFor(data.next.url.href)
    if (page) data.next.container = page
    state = { back: Boolean(page) }

    // Catégorie d'un article (/recherches.html?categorie=branding) : la page gardée revient filtrée, en
    // haut. Une page neuve lit elle-même son adresse (views/recherches.js).
    const category = data.trigger instanceof Element && new URL(data.trigger.href).searchParams.get('categorie')
    if (page && category) state.filter = page.querySelector(`.recherches-filter[value="${CSS.escape(category)}"]`)

    // Fixée à l'écran là où on l'a laissée : la page perd sa hauteur et le scroll retombe à 0.
    gsap.set(data.current.container, { position: 'fixed', top: -scrollY, left: 0, width: '100%' })
  },

  leave({ current, next }) {
    const backdrop = state.back ? veil() : layers()
    if (!isCase(next)) document.documentElement.classList.remove('is-modal')

    state.filter?.click()

    if (reducedMotion) {
      if (state.filter) rewind()
      return gsap.to([current.container, backdrop], { autoAlpha: 0, duration: SHORT })
    }

    const timeline = gsap.timeline()
    // Encore floutée, et une fois les anciens résultats effacés (views/recherches.js).
    if (state.filter) timeline.call(rewind, null, 0.2)

    // Découpée à sa partie visible : sinon le contenu déjà lu reviendrait à l'écran pendant la descente.
    const card = current.container.querySelector('.case')
    const sheet = card.getBoundingClientRect()
    if (sheet.top < 0) {
      const box = current.container.getBoundingClientRect()
      const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius)
      const clip = (r) =>
        `inset(${-box.top}px ${box.right - sheet.right}px 0px ${sheet.left - box.left}px round ${r}px ${r}px 0px 0px)`
      timeline.fromTo(current.container, { clipPath: clip(0) }, { clipPath: clip(radius), duration: 0.25, ease: 'power2.out' }, 0)
    }

    return timeline
      .to(current.container, { y: () => innerHeight, duration: 0.6, ease: 'power3.in' }, 0)
      .to(backdrop, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' }, 0.15)
  },

  beforeEnter({ next }) {
    if (state.back) return unpark()

    discard()
    window.scrollTo({ top: 0, behavior: 'instant' })
    gsap.set(next.container, { autoAlpha: 0 })
  },

  enter({ next }) {
    if (state.back) return

    return gsap
      .timeline()
      .to(next.container, { autoAlpha: 1, duration: reducedMotion ? SHORT : 0.6, ease: 'power2.out' })
      .call(playIntro, [next.container], 0)
  },

  after() {
    state = {}
  },
}

export const modalTransitions = [modalOpenTransition, modalArticleTransition, modalNextTransition, modalCloseTransition]
