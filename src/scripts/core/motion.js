// Réglages d'animation partagés : modifiez-les ici pour changer le rythme de tout le site.

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const ease = {
  morph: 'expo.inOut', // visuel partagé qui se transforme
  curtain: 'power4.inOut', // rideau
  out: 'expo.out', // apparition des contenus
}
