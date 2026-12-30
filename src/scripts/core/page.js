import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ease, reducedMotion } from './motion.js'
import about from '../views/about.js'
import branding from '../views/branding.js'
import home from '../views/home.js'
import projet from '../views/projet.js'
import recherches from '../views/recherches.js'
import travaux from '../views/travaux.js'
import projetsFav from '@/components/projets-fav/projets-fav.js'
import expertises from '@/components/expertises/expertises.js'
import temoignages from '@/components/temoignages/temoignages.js'
import quiz from '@/components/quiz/quiz.js'
import faq from '@/components/faq/faq.js'
import footer from '@/components/footer/footer.js'
import contact from '@/components/contact/contact.js'
import contactForm from '@/components/contact-form/contact-form.js'
import livrables from '@/components/livrables/livrables.js'
import article from '@/components/article/article.js'
import articleDock from '@/components/article-dock/article-dock.js'
import prestations from '@/components/prestations/prestations.js'

const views = { about, branding, home, projet, recherches, travaux, 'site-web': branding }

const components = {
  'projets-fav': projetsFav,
  expertises,
  temoignages,
  quiz,
  faq,
  footer,
  contact,
  'contact-form': contactForm,
  livrables,
  prestations,
  article,
  'article-dock': articleDock,
}

const pages = new WeakMap()

export function mountPage(container, { firstLoad = false } = {}) {
  unmountPage(container)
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

    const cleanups = [...container.querySelectorAll('[data-component]')].map((el) =>
      components[el.dataset.component]?.(el, { intro }),
    )
    cleanups.push(views[container.dataset.barbaNamespace]?.(container, { intro, firstLoad }))
    return () => cleanups.forEach((cleanup) => cleanup?.())
  }, container)

  pages.set(container, { ctx, intro })
}

export function playIntro(container) {
  return pages.get(container)?.intro.play() ?? Promise.resolve()
}

export function isMounted(container) {
  return pages.has(container)
}

export function unmountPage(container) {
  pages.get(container)?.ctx.revert()
  pages.delete(container)
}
