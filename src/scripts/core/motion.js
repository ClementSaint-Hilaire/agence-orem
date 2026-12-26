// Réglages d'animation partagés : modifiez-les ici pour changer le rythme de tout le site.

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const ease = {
  morph: 'expo.inOut', // visuel partagé qui se transforme
  curtain: 'power4.inOut', // mouvements amples : marges du header, projets favoris
  slide: 'power3.inOut', // cas client suivant qui monte à la place du précédent, comme un défilement
  out: 'expo.out', // apparition des contenus
}

// Apparition des images : de floue à nette.
export const appear = {
  from: { autoAlpha: 0, filter: 'blur(12px)' },
  to: { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'sine.inOut' }, // ≈ ease-in-out CSS
}
