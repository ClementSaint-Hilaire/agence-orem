import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ease, reducedMotion } from '@/scripts/core/motion.js'

/**
 * Section « expertises » (expertises.html) : apparition au scroll, comme projets-fav.
 *
 * - En-tête : le titre monte mot à mot, puis l'accroche apparaît.
 * - Cartes : le nom et le texte montent quand ils arrivent à l'écran. Sur écran tactile,
 *   où le fond, le cadre et les livrables sont affichés d'emblée, ils apparaissent aussi.
 *
 * Le survol est en CSS (expertises.css). Montée par scripts/core/page.js dans le
 * gsap.context() de la page : tout est créé ici d'un coup, donc annulé avec elle.
 */
export default function expertises(section) {
  if (reducedMotion) return

  const head = section.querySelector('.expertises__head')
  const title = section.querySelector('.expertises__title')
  const intro = section.querySelector('.expertises__intro')
  const words = SplitText.create(title, { type: 'words', mask: 'words' }).words

  gsap.set(words, { yPercent: 110 })
  gsap.set(intro, { autoAlpha: 0 })
  gsap
    .timeline({ scrollTrigger: { trigger: head, start: 'top 85%', once: true } })
    .to(words, { yPercent: 0, duration: 1.2, ease: ease.out, stagger: 0.04 })
    .to(intro, { autoAlpha: 1, duration: 0.8, ease: 'power2.out' }, 0.3)

  const touch = window.matchMedia('(hover: none)').matches

  for (const card of section.querySelectorAll('.expertise-card')) {
    const body = card.querySelector('.expertise-card__body')
    const lines = [...body.children] // nom, puis texte
    const tl = gsap.timeline({ scrollTrigger: { trigger: body, start: 'top 85%', once: true } })

    gsap.set(lines, { autoAlpha: 0, y: 24 })
    tl.to(lines, { autoAlpha: 1, y: 0, duration: 1, ease: ease.out, stagger: 0.08, clearProps: 'all' }, 0)

    if (touch) {
      // Le fond monte, le cadre se dessine et les livrables se posent, comme au survol sur ordinateur.
      const bg = card.querySelector('.expertise-card__bg')
      const deliverables = card.querySelectorAll('.expertise-card__words > li')
      gsap.set(card, { borderColor: 'transparent' })
      gsap.set(bg, { autoAlpha: 0, yPercent: 12 })
      gsap.set(deliverables, { autoAlpha: 0, y: 8 })
      tl.to(bg, { autoAlpha: 1, yPercent: 0, duration: 1.4, ease: ease.out, clearProps: 'all' }, 0)
        .to(card, { borderColor: getComputedStyle(section).color, duration: 1, ease: ease.out, clearProps: 'borderColor' }, 0.2)
        // Pas « all » : le style en ligne porte aussi --x, --y et --i.
        .to(deliverables, { autoAlpha: 1, y: 0, duration: 1, ease: ease.out, stagger: 0.05, clearProps: 'opacity,visibility,transform' }, 0.4)
    }
  }
}
