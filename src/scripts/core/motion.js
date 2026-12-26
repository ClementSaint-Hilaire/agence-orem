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

// Apparition du symbole Orem, bulle après bulle, sans rotation ni rebond : intro de l'accueil
// et survol du logo de la navbar.
export const bubblePop = {
  from: { autoAlpha: 0, scale: 0, transformOrigin: '50% 50%' }, // chaque bulle grandit depuis son centre
  to: { autoAlpha: 1, scale: 1, duration: 0.6, ease: ease.out, stagger: 0.18 },
}
