import { reducedMotion } from './motion.js'

/**
 * Vidéos [data-autoplay] d'une page (composant media-video) : muettes, en boucle.
 *
 * Elles ne se chargent qu'à l'approche (preload="none"), jouent tant qu'elles sont à
 * l'écran et se mettent en pause en le quittant : on n'en fait pas tourner dix à la fois.
 * Avec « Réduire les animations », aucune ne démarre seule : leurs commandes s'affichent.
 *
 * Renvoie une fonction qui arrête tout (à appeler au démontage de la page).
 */
export function autoplayVideos(container) {
  const videos = [...container.querySelectorAll('video[data-autoplay]')]
  if (!videos.length) return () => {}

  if (reducedMotion) {
    for (const video of videos) {
      video.controls = true
      video.preload = 'metadata' // affiche la première image
      video.removeAttribute('aria-hidden') // ses commandes doivent rester accessibles
    }
    return () => {}
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        // Lecture refusée (mode économie d'énergie…) : la vidéo reste sur son cadre.
        if (isIntersecting) target.play().catch(() => {})
        else target.pause()
      }
    },
    { rootMargin: '20% 0px' }, // démarre un peu avant d'entrer à l'écran, le temps de charger
  )
  videos.forEach((video) => observer.observe(video))

  return () => {
    observer.disconnect()
    videos.forEach((video) => video.pause())
  }
}
