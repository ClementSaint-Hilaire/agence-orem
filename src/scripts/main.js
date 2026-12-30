import barba from '@barba/core'
import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

import { isMounted, mountPage, unmountPage } from './core/page.js'
import { reducedMotion } from './core/motion.js'
import { initHeaderScroll, initHeaderVeil, initLogoHover, pauseHeaderScroll, updateNav } from '@/components/header/header.js'
import { closeMenu, initMobileMenu } from '@/components/menu-mobile/menu-mobile.js'
import { initCursor, lockCursor } from '@/components/cursor/cursor.js'
import { initHitAreas, updateHitAreas } from './core/hit-areas.js'
import { initPress } from './core/press.js'
import { firstLoadTransition } from './transitions/first-load.js'
import { sharedElementTransition } from './transitions/shared-element.js'
import { instantTransition } from './transitions/instant.js'
import { fadeTransition } from './transitions/fade.js'
import { modalTransitions } from './transitions/modal.js'

gsap.registerPlugin(Flip, ScrollTrigger, SplitText)

history.scrollRestoration = 'manual'

initHeaderScroll()

initHeaderVeil()

initLogoHover()

initMobileMenu()

initCursor()

initHitAreas()

initPress()

barba.hooks.before(() => pauseHeaderScroll(true))
barba.hooks.after(() => pauseHeaderScroll(false))

barba.hooks.before(() => lockCursor(true))
barba.hooks.after(() => lockCursor(false))

// Masquée, pour qu'elle ne pousse pas la nouvelle page vers le bas.
barba.hooks.afterLeave(({ current }) => {
  unmountPage(current.container)
  current.container.style.display = 'none'
})

// Barba l'appelle aussi au premier chargement (trigger === 'barba'), avant « once ».
barba.hooks.beforeEnter(async ({ next, trigger }) => {
  const firstLoad = trigger === 'barba'
  if (firstLoad) await document.fonts.ready // SplitText doit découper avec la police finale
  // La page gardée derrière une modale revient déjà montée.
  if (!isMounted(next.container)) mountPage(next.container, { firstLoad })
  updateNav(next.namespace, { animate: !firstLoad })
})

barba.hooks.afterEnter(() => {
  closeMenu()
  ScrollTrigger.refresh()
  updateHitAreas()
})

// L'ordre compte : Barba prend la première transition dont les règles correspondent.

barba.init({
  preventRunning: true,
  transitions: [
    firstLoadTransition,
    ...modalTransitions,
    ...(reducedMotion ? [fadeTransition] : [sharedElementTransition, instantTransition]),
  ],
})
