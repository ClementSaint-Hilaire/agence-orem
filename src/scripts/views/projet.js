import { gsap } from 'gsap'
import { ease, reducedMotion } from '../core/motion.js'

/** Vue « projet » : apparitions au scroll (ScrollTrigger). */
export default function projet(container) {
  if (reducedMotion) return

  for (const el of container.querySelectorAll('[data-scroll-reveal]')) {
    gsap.from(el, {
      autoAlpha: 0,
      y: 40,
      duration: 1,
      ease: ease.out,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    })
  }

  gsap.from(container.querySelector('.next-project__title'), {
    yPercent: 40,
    ease: 'none',
    scrollTrigger: { trigger: container.querySelector('.next-project'), start: 'top bottom', end: 'top 30%', scrub: true },
  })
}
