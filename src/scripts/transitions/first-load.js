import { gsap } from 'gsap'
import { playIntro } from '../core/page.js'
import { priorityImages } from '../core/images.js'
import { revealHeader } from '@/components/header/header.js'

export const firstLoadTransition = {
  name: 'first-load',

  async once({ next }) {
    const instant = next.namespace === 'home'

    await priorityImages(next.container, 1500)

    playIntro(next.container).then(revealHeader)

    return hideCover(instant ? 0 : 0.6)
  },
}

function hideCover(duration) {
  const cover = document.querySelector('.curtain')

  return gsap.to(cover, {
    autoAlpha: 0,
    duration,
    ease: 'power2.out',
    onComplete() {
      // yPercent est posé avant de retirer la classe : GSAP part de « transform: none ».
      gsap.set(cover, { yPercent: 100, clearProps: 'opacity,visibility' })
      document.documentElement.classList.remove('is-loading')
    },
  })
}
