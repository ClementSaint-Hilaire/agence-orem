/*
  Effet de pression : tout bouton, lien-bouton ou icône cliquable (HIT_SELECTOR) se réduit à
  --press-scale (0,9 par défaut, styles/base/links.css) quand on l'enfonce et revient à 1 au relâchement. Sont exclus : les cartes, la vidéo du
  footer et les lignes dépliables (questions de la FAQ, livrables).

  En Web Animations plutôt qu'en `:active` CSS : la `transition` propre à chaque bouton reste
  intacte, `scale` se cumule avec les `transform` (GSAP, trait), et un clic très bref montre quand
  même l'effet en entier.

  data-pressed, le temps de l'effet : la zone de clic ne rétrécit pas avec le bouton (links.css).
*/
import { HIT_SELECTOR } from './hit-areas.js'
import { reducedMotion } from './motion.js'

const DOWN = { duration: reducedMotion ? 0 : 100, easing: 'ease-out', fill: 'forwards' }
const UP = { duration: reducedMotion ? 0 : 300, easing: 'cubic-bezier(0.19, 1, 0.22, 1)' } // expo.out

export function initPress() {
  const running = new WeakMap() // élément → son animation en cours
  let pressed = null

  const release = () => {
    const el = pressed
    if (!el) return
    pressed = null
    const { anim: down, scale } = running.get(el)
    // Le retour attend la fin de l'enfoncement : un clic bref descend quand même jusqu'au bout.
    down.finished.then(
      () => {
        const up = el.animate({ scale, offset: 0 }, UP) // de l'échelle enfoncée à celle au repos
        up.onfinish = () => el.removeAttribute('data-pressed')
        running.set(el, { anim: up, scale })
        down.cancel()
      },
      () => {}, // annulée : le même bouton vient d'être enfoncé de nouveau
    )
  }

  document.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    const el = e.target.closest(HIT_SELECTOR)
    // Un <span class="link-line"> fait partie d'une carte (case-next), pas un bouton.
    if (!el?.matches('a, button, label, [role="button"]')) return
    if (el.matches(':disabled, :has(:disabled), .footer__media, .faq-item__question')) return
    release()
    running.get(el)?.anim.cancel()
    el.setAttribute('data-pressed', '')
    const scale = getComputedStyle(el).getPropertyValue('--press-scale')
    running.set(el, { anim: el.animate({ scale }, DOWN), scale })
    pressed = el
  })
  // Aussi quand le geste devient un défilement ou un glisser (pointercancel).
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, release)
}
