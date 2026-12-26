import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { priorityImages } from '../core/images.js'
import { ease, reducedMotion } from '../core/motion.js'
import { freezeClone } from './shared-element.js'
import { backdropLayer, discard, hide, park, parkedFor, unpark, veil } from '../core/modal-backdrop.js'

/**
 * Transitions des cas clients (vue « travaux »), affichés comme des modales.
 *
 * - Ouverture (page → cas client) : comme une vraie modale, elle monte du bas de l'écran,
 *   sans autre effet ; la page reste derrière, figée, et se floute (core/modal-backdrop.js).
 * - Cas suivant (cas client → cas client) : comme si l'on continuait de défiler, l'aperçu
 *   « Voir le cas client suivant » monte jusqu'en haut et devient le cas suivant, dont
 *   l'en-tête apparaît en fondu ; la modale actuelle sort par le haut.
 * - Fermeture (cas client → page) : la modale redescend sous l'écran et le flou se lève.
 *   La page de départ reprend sa place telle qu'on l'avait laissée.
 *
 * Règles « from » + « to » : elles passent avant shared-element et instant. Elles servent
 * aussi avec « Réduire les animations », en fondus courts : la page gardée derrière la
 * modale en dépend.
 */

const isCase = (page) => page?.namespace === 'travaux'
const between = (fromCase, toCase) => ({
  from: { custom: ({ current }) => isCase(current) === fromCase },
  to: { custom: ({ next }) => isCase(next) === toCase },
})

const SHORT = 0.3 // durée des fondus avec « Réduire les animations »

let state = {} // partagé entre les étapes d'une transition, vidé à la fin (after)

// ─── Ouverture ───────────────────────────────────────────────────────────────

export const modalOpenTransition = {
  name: 'modal-open',
  sync: true, // le flou se pose pendant que la modale monte
  ...between(false, true),

  beforeLeave({ current, next }) {
    // La modale attend sous le bas de l'écran.
    gsap.set(next.container, reducedMotion ? { autoAlpha: 0 } : { y: () => innerHeight })

    // La page quittée reste à l'écran, garée derrière la modale (sans flou pour l'instant) ;
    // Barba retirera son remplaçant.
    gsap.set(veil(), { autoAlpha: 0 })
    current.container = park(current.container, current.url.href)
    window.scrollTo({ top: 0, behavior: 'instant' }) // sans effet à l'écran : la page garée est fixe
    document.documentElement.classList.add('is-modal')
  },

  // Le flou se pose sur la page de départ.
  leave() {
    return gsap.to(veil(), { autoAlpha: 1, duration: reducedMotion ? SHORT : 0.8, ease: 'power2.out' })
  },

  // La modale monte du bas de l'écran, une fois son visuel d'en-tête prêt (le flou, lui,
  // commence tout de suite : leave).
  async enter({ next }) {
    await priorityImages(next.container)

    if (reducedMotion) return gsap.to(next.container, { autoAlpha: 1, duration: SHORT, onStart: () => playIntro(next.container) })

    return gsap
      .timeline()
      .to(next.container, { y: 0, duration: 0.9, ease: ease.out, clearProps: 'transform' })
      .call(playIntro, [next.container], 0.5)
  },
}

// ─── Cas client suivant ──────────────────────────────────────────────────────

const SLIDE = 1.1 // durée de la montée vers le cas suivant

export const modalNextTransition = {
  name: 'modal-next',
  sync: true,
  ...between(true, true),

  beforeLeave({ trigger, next }) {
    // L'aperçu « Voir le cas client suivant » cliqué (pas au retour arrière, où rien ne monte).
    const peek = !reducedMotion && trigger instanceof Element ? trigger.closest('.case-next') : null
    const target = next.container.querySelector('.case-head__media')
    state = peek && target ? { peekTop: peek.getBoundingClientRect().top, clone: freezeClone(peek), target } : {}
  },

  beforeEnter({ next }) {
    // Pendant la transition, la modale suivante est fixée en haut de page, par-dessus la
    // modale quittée. Elle reprend sa place dans la page à la fin (afterLeave).
    gsap.set(next.container, { position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 2, autoAlpha: 0 })

    const { clone, target } = state
    if (!clone) return

    // L'aperçu est le haut de la modale suivante : elle part de là, déjà visible, son
    // en-tête exactement sous la copie de l'aperçu. Elle monte ensuite d'un bloc avec elle :
    // rien n'apparaît à l'arrivée avant que l'aperçu y soit.
    const head = target.getBoundingClientRect()
    state.rise = state.peekTop - head.top
    gsap.set(next.container, { y: state.rise, autoAlpha: 1 })

    // La copie couvre tout l'en-tête, même s'il est plus haut que l'aperçu (le surplus est
    // sous le bas de l'écran) ; le padding garde son texte centré sur la hauteur de l'aperçu.
    const extra = head.height - clone.offsetHeight
    if (extra > 0) Object.assign(clone.style, { height: `${head.height}px`, paddingBottom: `${extra}px` })
    target.style.visibility = 'hidden' // pas de liseré de l'image autour des coins de la copie
  },

  // La modale quittée monte avec l'aperçu, de la même distance : son bas arrive au bord
  // haut de l'écran, toujours à 128 px de la suivante. Elle s'efface en sortant.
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

    // Retour arrière (ou « Réduire les animations ») : la modale suivante apparaît en fondu.
    if (!clone) {
      return gsap
        .timeline()
        .to(next.container, { autoAlpha: 1, duration: reducedMotion ? SHORT : 0.6, ease: 'power2.out' }, 0.2)
        .call(playIntro, [next.container], reducedMotion ? 0 : 0.6)
    }

    // L'aperçu et la modale suivante montent ensemble ; le texte de l'aperçu s'efface.
    const ready = priorityImages(next.container, 2500)
    const slide = gsap
      .timeline()
      .to(next.container, { y: 0, duration: SLIDE, ease: ease.slide, clearProps: 'transform' }, 0)
      .to(clone, { y: -rise, duration: SLIDE, ease: ease.slide }, 0)
      .to(clone.querySelector('.case-next__label'), { autoAlpha: 0, duration: 0.4, ease: 'power2.out' }, 0)
      .call(playIntro, [next.container], 0.6)

    // Pendant la seconde moitié de la montée (ou dès qu'il est prêt), l'aperçu s'efface
    // sur le visuel d'en-tête : celui-ci est en place quand le mouvement s'arrête.
    await Promise.all([ready, new Promise((resolve) => gsap.delayedCall(SLIDE - 0.6, resolve))])
    target.style.visibility = ''
    await gsap.to(clone, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' })
    clone.remove()
    await slide
  },

  // La modale quittée vient d'être masquée (main.js) : la suivante reprend sa place, en haut de page.
  afterLeave({ next }) {
    gsap.set(next.container, { clearProps: 'position,top,left,width,zIndex' })
    window.scrollTo({ top: 0, behavior: 'instant' })
  },

  after() {
    state = {}
  },
}

// ─── Fermeture ───────────────────────────────────────────────────────────────

export const modalCloseTransition = {
  name: 'modal-close',
  ...between(true, false),

  beforeLeave(data) {
    // Retour à la page gardée derrière la modale : c'est elle que Barba remet en place,
    // et non la copie qu'il vient de charger.
    const page = parkedFor(data.next.url.href)
    if (page) data.next.container = page
    state = { back: Boolean(page) }

    // La modale sort du flux, fixée à l'écran là où on l'a laissée : elle redescend de là,
    // quelle que soit la position du scroll dans le cas, sans dépendre du scroll de la
    // fenêtre. Celui-ci retombe à 0 (la page n'a plus de hauteur), sans effet à l'écran ;
    // la page de départ le reprend ensuite (unpark).
    gsap.set(data.current.container, { position: 'fixed', top: -scrollY, left: 0, width: '100%' })
  },

  // La modale redescend sous l'écran. Le flou se lève sur la page de départ ;
  // vers une autre page, le fond s'éteint.
  leave({ current }) {
    const backdrop = state.back ? veil() : backdropLayer()
    document.documentElement.classList.remove('is-modal') // la navbar revient

    if (reducedMotion) return gsap.to([current.container, backdrop], { autoAlpha: 0, duration: SHORT })

    const timeline = gsap.timeline()

    // Seul ce qui est à l'écran redescend. Sans cette découpe, le contenu déjà lu, au-dessus de
    // l'écran, y reviendrait pendant la descente : la modale semblerait remonter jusqu'en haut.
    // La coupe reprend les côtés et les coins arrondis de la modale.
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
    // La page de départ revient au même scroll : elle ne bouge pas à l'écran.
    if (state.back) return unpark()

    discard()
    hide()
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

export const modalTransitions = [modalOpenTransition, modalNextTransition, modalCloseTransition]
