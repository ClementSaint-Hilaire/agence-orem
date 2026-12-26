import { refreshCursor } from '@/components/cursor/cursor.js'
import { reducedMotion } from '@/scripts/core/motion.js'
import { autoplayVideos } from '@/scripts/core/videos.js'

/**
 * Pied de page : la vidéo tourne en boucle quand elle est à l'écran (core/videos.js), son
 * coupé par défaut ; un clic sur elle le met ou le coupe.
 *
 * Avec « Réduire les animations », elle ne démarre pas seule (première image) : le premier
 * clic la lance, avec le son.
 */
export default function footer(section) {
  const button = section.querySelector('.footer__media')
  const video = section.querySelector('.footer__video')

  // L'attribut « muted » d'une page chargée par Barba n'est pas toujours appliqué.
  video.muted = true
  if (reducedMotion) video.preload = 'metadata'
  const stop = reducedMotion ? () => video.pause() : autoplayVideos(section)

  const onClick = () => {
    video.muted = !video.muted
    if (video.paused) video.play().catch(() => {})
    button.setAttribute('aria-pressed', String(!video.muted))
    button.dataset.cursorIcon = video.muted ? 'sound-off' : 'sound-on'
    refreshCursor() // l'icône change sous la souris immobile
  }

  button.addEventListener('click', onClick)

  return () => {
    button.removeEventListener('click', onClick)
    stop()
  }
}
