import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { appear, reducedMotion } from '../core/motion.js'

/**
 * Vue « branding » (src/pages/branding.html), aussi utilisée par « site-web » (site-web.html).
 *
 * - À l'arrivée, les visuels apparaissent un à un, du plus flou au plus net.
 * - Au scroll, parallaxe : chaque visuel avance selon sa profondeur (data-speed). En haut de
 *   page, la composition est exactement celle de la maquette.
 * - Plus bas, les constats s'allument un à un au fil du scroll.
 * - En fin de page, le texte du manifeste s'allume lettre après lettre.
 *
 * Rien de tout cela avec « Réduire les animations ». Tweens et ScrollTriggers sont créés dans
 * le gsap.context() de la page et annulés quand on la quitte.
 */

const COMPACT_SPEED = 0.4 // écran étroit : les visuels restent près de leur place, hors du texte

export default function branding(container, { intro } = {}) {
  if (reducedMotion) return

  const hero = container.querySelector('.branding-hero')
  const visuals = [...hero.querySelectorAll('.branding-hero__visual')]

  // Du plus flou (le fond) au plus net (le premier plan), d'après le --blur de chaque visuel.
  const blur = (visual) => Number(visual.style.getPropertyValue('--blur'))
  const byBlur = [...visuals].sort((a, b) => blur(b) - blur(a))
  gsap.set(visuals, appear.from)
  intro?.to(byBlur, { ...appear.to, stagger: 0.08, clearProps: 'filter,opacity,visibility' }, 0)

  parallax(hero, visuals)
  highlight(container.querySelector('.branding-pains'))
  spell(container.querySelector('.branding-manifesto'))
}

// data-speed : part du scroll ajoutée au déplacement du visuel, de 0 (haut de page) à la sortie
// du hero.
function parallax(hero, visuals) {
  const compact = window.matchMedia('(max-width: 900px)')

  for (const visual of visuals) {
    const speed = Number(visual.dataset.speed)
    gsap.to(visual, {
      y: () => speed * hero.offsetHeight * (compact.matches ? COMPACT_SPEED : 1),
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
    })
  }
}

// Le trajet de la liste à travers le milieu de l'écran est partagé en parts égales.
function highlight(section) {
  const items = [...section.querySelectorAll('.branding-pains__item')]
  const update = ({ progress }) => {
    const current = Math.min(items.length - 1, Math.floor(progress * items.length))
    items.forEach((item, i) => item.classList.toggle('is-active', i === current))
  }

  section.classList.add('is-scrubbed')
  ScrollTrigger.create({
    trigger: section.querySelector('.branding-pains__list'),
    start: 'top 65%',
    end: 'bottom 35%',
    onUpdate: update,
    onRefresh: update,
  })
}

// Le texte du manifeste passe du gris au blanc, lettre après lettre, au rythme du scroll. La
// course commence quand le paragraphe est entièrement à l'écran et finit au tiers haut ;
// « clamp » la raccourcit quand la page s'arrête avant.
function spell(section) {
  const text = section.querySelector('.branding-manifesto__text')

  // Découpé en lettres, le texte serait épelé par les lecteurs d'écran : ils lisent une copie.
  const copy = text.cloneNode(true)
  copy.className = 'visually-hidden'
  text.before(copy)

  section.classList.add('is-scrubbed')
  const { chars } = SplitText.create(text, { type: 'words,chars', tag: 'span', aria: 'hidden' })
  gsap.to(chars, {
    color: getComputedStyle(section).color,
    duration: 1,
    ease: 'none',
    stagger: 1,
    scrollTrigger: { trigger: text, start: 'top 70%', end: 'clamp(center 35%)', scrub: 0.6 },
  })
}
