import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { priorityImages } from '../core/images.js'
import { ease, reducedMotion } from '../core/motion.js'
import { freezeClone, morphClone } from './shared-element.js'
import { backdropLayer, discard, hide, park, parkedFor, unpark, veil } from '../core/modal-backdrop.js'

/**
 * Transitions des cas clients (vue « travaux »), affichés comme des modales.
 *
 * - Ouverture (page → cas client) : comme une vraie modale, elle monte du bas de l'écran,
 *   sans autre effet ; la page reste derrière, figée, et se floute (core/modal-backdrop.js).
 * - Cas suivant (cas client → cas client) : l'aperçu « Voir le cas client suivant » monte
 *   jusqu'à l'en-tête du cas suivant, qui apparaît en fondu ; la modale actuelle part vers le haut.
 * - Fermeture (cas client → page) : la modale redescend sous l'écran et le flou se lève.
 *   La page de départ reprend sa place telle qu'on l'avait laissée.
 *
 * Règles « from » + « to » : elles passent avant shared-element et curtain. Elles servent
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
    // Pendant la transition, la modale suivante couvre l'écran, en haut de page.
    // Elle reprend sa place dans la page à la fin (afterLeave).
    gsap.set(next.container, { position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 2, autoAlpha: 0 })
    if (state.target) state.rise = state.peekTop - state.target.getBoundingClientRect().top
  },

  // La modale quittée monte avec l'aperçu, puis s'efface.
  leave({ current }) {
    if (reducedMotion) return gsap.to(current.container, { autoAlpha: 0, duration: SHORT })

    return gsap.to(current.container, {
      y: -(state.rise ?? innerHeight * 0.15),
      autoAlpha: 0,
      duration: 1.2,
      ease: state.clone ? ease.morph : 'power2.inOut',
    })
  },

  enter({ next }) {
    const { clone, target } = state
    const tl = gsap.timeline()

    // L'aperçu monte jusqu'à l'en-tête du cas suivant et son texte s'efface ; arrivé, il
    // s'efface à son tour sur le visuel d'en-tête, dès que celui-ci est prêt.
    if (clone) {
      tl.add(morphClone(clone, target, { fadeOut: 0.5, ready: priorityImages(next.container, 2500) }), 0).to(
        clone.querySelector('.case-next__label'),
        { autoAlpha: 0, duration: 0.4, ease: 'power2.out' },
        0,
      )
    }

    return tl
      .to(next.container, { autoAlpha: 1, duration: reducedMotion ? SHORT : 0.6, ease: 'power2.out' }, clone ? 0.6 : 0.2)
      .call(playIntro, [next.container], reducedMotion ? 0 : 0.6)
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
  },

  // La modale redescend sous l'écran. Le flou se lève sur la page de départ ;
  // vers une autre page, le fond s'éteint.
  leave({ current }) {
    const backdrop = state.back ? veil() : backdropLayer()
    document.documentElement.classList.remove('is-modal') // la navbar revient

    if (reducedMotion) return gsap.to([current.container, backdrop], { autoAlpha: 0, duration: SHORT })

    return gsap
      .timeline()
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
