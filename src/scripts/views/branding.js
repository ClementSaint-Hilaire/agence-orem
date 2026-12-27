import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { appear, reducedMotion } from '../core/motion.js'

const COMPACT_SPEED = 0.4

export default function branding(container, { intro } = {}) {
  if (reducedMotion) return

  const hero = container.querySelector('.branding-hero')
  const visuals = [...hero.querySelectorAll('.branding-hero__visual')]

  const blur = (visual) => Number(visual.style.getPropertyValue('--blur'))
  const byBlur = [...visuals].sort((a, b) => blur(b) - blur(a))
  gsap.set(visuals, appear.from)
  intro?.to(byBlur, { ...appear.to, stagger: 0.08, clearProps: 'filter,opacity,visibility' }, 0)

  parallax(hero, visuals)
  highlight(container.querySelector('.branding-pains'))
  spell(container.querySelector('.branding-manifesto'))
}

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

// « clamp » raccourcit la course quand la page s'arrête avant.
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
