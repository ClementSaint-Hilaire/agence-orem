export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const ease = {
  morph: 'expo.inOut',
  curtain: 'power4.inOut',
  slide: 'power3.inOut',
  out: 'expo.out',
}

export const appear = {
  from: { autoAlpha: 0, filter: 'blur(12px)' },
  to: { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'sine.inOut' },
}

export const bubblePop = {
  from: { autoAlpha: 0, scale: 0, transformOrigin: '50% 50%' },
  to: { autoAlpha: 1, scale: 1, duration: 0.6, ease: ease.out, stagger: 0.18 },
}
