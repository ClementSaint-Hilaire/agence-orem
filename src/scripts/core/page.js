import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ease, reducedMotion } from './motion.js'
import about from '../views/about.js'
import branding from '../views/branding.js'
import home from '../views/home.js'
import projet from '../views/projet.js'
import travaux from '../views/travaux.js'
import projetsFav from '@/components/projets-fav/projets-fav.js'
import expertises from '@/components/expertises/expertises.js'
import temoignages from '@/components/temoignages/temoignages.js'
import quiz from '@/components/quiz/quiz.js'
import faq from '@/components/faq/faq.js'
import footer from '@/components/footer/footer.js'
import contact from '@/components/contact/contact.js'
import livrables from '@/components/livrables/livrables.js'
import prestations from '@/components/prestations/prestations.js'

// JS propre à chaque type de page (« vue »), indexé par data-barba-namespace.
// Nouvelle vue : créez scripts/views/xxx.js puis ajoutez-la ici.
const views = { about, branding, home, projet, travaux, 'site-web': branding } // Site web : même structure que Branding

// JS des composants placés dans une page, indexé par leur data-component
// (ex. <section data-component="projets-fav">). Même contrat qu'une vue : la fonction
// reçoit l'élément du composant et peut renvoyer une fonction de démontage.
const components = { 'projets-fav': projetsFav, expertises, temoignages, quiz, faq, footer, contact, livrables, prestations }

// container → { ctx, intro }
const pages = new WeakMap()

/**
 * Prépare une page avant qu'elle soit visible :
 * - découpe les titres [data-split] en lignes ;
 * - crée en pause l'animation d'entrée (les contenus sont donc déjà masqués : pas de flash) ;
 * - lance le JS de la vue (scripts/views/).
 * firstLoad : la page est celle par laquelle on arrive sur le site (chargement ou rechargement).
 * Tout est créé dans un gsap.context(), annulé d'un coup par unmountPage().
 */
export function mountPage(container, { firstLoad = false } = {}) {
  unmountPage(container) // jamais deux fois la même page
  let intro
  const ctx = gsap.context(() => {
    intro = gsap.timeline({ paused: true })

    if (!reducedMotion) {
      const lines = [...container.querySelectorAll('[data-split]')].flatMap(
        // linesClass : le masque de chaque ligne devient .split-line-mask (styles/base/typography.css).
        (el) => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' }).lines,
      )
      const reveals = container.querySelectorAll('[data-reveal]')
      // Une page peut n'avoir ni l'un ni l'autre (ex. l'accueil) : GSAP avertit sur une cible vide.
      // 125 % : la ligne doit partir sous le masque, agrandi vers le bas pour les jambages.
      if (lines.length) intro.from(lines, { yPercent: 125, duration: 1.2, ease: ease.out, stagger: 0.08 }, 0)
      if (reveals.length) {
        intro.from(reveals, { autoAlpha: 0, y: 30, duration: 1, ease: ease.out, stagger: 0.06 }, 0.15)
      }
    }

    // La vue reçoit l'animation d'entrée pour y ajouter la sienne (ex. intro de l'accueil).
    // Une fonction renvoyée par la vue ou un composant est appelée au démontage.
    const cleanups = [...container.querySelectorAll('[data-component]')].map((el) =>
      components[el.dataset.component]?.(el, { intro }),
    )
    cleanups.push(views[container.dataset.barbaNamespace]?.(container, { intro, firstLoad }))
    return () => cleanups.forEach((cleanup) => cleanup?.())
  }, container)

  pages.set(container, { ctx, intro })
}

/**
 * Lance l'animation d'entrée : c'est la transition qui choisit le moment.
 * Renvoie une promesse tenue quand elle est terminée.
 */
export function playIntro(container) {
  return pages.get(container)?.intro.play() ?? Promise.resolve()
}

/** La page est-elle déjà montée ? (ex. la page gardée derrière une modale, quand elle revient) */
export function isMounted(container) {
  return pages.has(container)
}

/** Annule tout ce que la page a créé (tweens, ScrollTriggers, SplitText, écouteurs). */
export function unmountPage(container) {
  pages.get(container)?.ctx.revert()
  pages.delete(container)
}
