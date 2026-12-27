import barba from '@barba/core'
import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

import { isMounted, mountPage, unmountPage } from './core/page.js'
import { reducedMotion } from './core/motion.js'
import { initHeaderScroll, initLogoHover, pauseHeaderScroll, updateNav } from '@/components/header/header.js'
import { initCursor, lockCursor } from '@/components/cursor/cursor.js'
import { initHitAreas, updateHitAreas } from './core/hit-areas.js'
import { initPress } from './core/press.js'
import { firstLoadTransition } from './transitions/first-load.js'
import { sharedElementTransition } from './transitions/shared-element.js'
import { instantTransition } from './transitions/instant.js'
import { fadeTransition } from './transitions/fade.js'
import { modalTransitions } from './transitions/modal.js'

gsap.registerPlugin(Flip, ScrollTrigger, SplitText)

// Le scroll est géré par les transitions, pas par le navigateur.
history.scrollRestoration = 'manual'

// Le header se masque en descendant, revient en remontant.
initHeaderScroll()

// Au survol, le logo de la navbar devient le symbole.
initLogoHover()

// Le curseur du site, à la souris : flèche, ou étiquette au-dessus d'un [data-cursor].
initCursor()

// Zone de clic élargie des boutons, réduite quand deux boutons voisins se chevauchent.
initHitAreas()

// Effet de pression des boutons et icônes cliquables.
initPress()

// ─── Cycle de vie des pages (valable pour toutes les transitions) ───────────

// Pendant une transition, le header reste affiché : les sauts de scroll
// (retour en haut, recentrage du visuel partagé) ne doivent pas le masquer.
barba.hooks.before(() => pauseHeaderScroll(true))
barba.hooks.after(() => pauseHeaderScroll(false))

// Pendant une transition, le curseur reste une flèche : la page change sous la souris.
barba.hooks.before(() => lockCursor(true))
barba.hooks.after(() => lockCursor(false))

// L'ancienne page a fini de sortir : on coupe ses animations et ScrollTriggers,
// et on la masque pour qu'elle ne pousse pas la nouvelle vers le bas.
barba.hooks.afterLeave(({ current }) => {
  unmountPage(current.container)
  current.container.style.display = 'none'
})

// La nouvelle page est dans le DOM mais pas encore visible.
// Barba l'appelle aussi au premier chargement (trigger === 'barba'), avant « once ».
barba.hooks.beforeEnter(async ({ next, trigger }) => {
  const firstLoad = trigger === 'barba'
  if (firstLoad) await document.fonts.ready // SplitText doit découper avec la police finale
  // La page gardée derrière une modale revient déjà montée, dans l'état où on l'a laissée.
  if (!isMounted(next.container)) mountPage(next.container, { firstLoad })
  updateNav(next.namespace, { animate: !firstLoad })
})

barba.hooks.afterEnter(() => {
  ScrollTrigger.refresh()
  updateHitAreas()
})

// ─── Transitions ─────────────────────────────────────────────────────────────
// Premier chargement : first-load (écran noir, puis entrée de la page, puis navbar).
// Ensuite, Barba prend la première transition dont les règles correspondent :
// 1. modal          : vers, entre ou depuis un cas client (vue travaux) → modale sur la page floutée
// 2. shared-element : un même [data-shared] existe sur les deux pages → morphing
// 3. instant        : tout le reste → changement de page direct

barba.init({
  preventRunning: true, // ignore les clics pendant une transition
  transitions: [
    firstLoadTransition,
    ...modalTransitions, // aussi avec « Réduire les animations » (fondus courts)
    ...(reducedMotion ? [fadeTransition] : [sharedElementTransition, instantTransition]),
  ],
})
