import { refreshCursor } from '@/components/cursor/cursor.js'
import { reducedMotion } from '@/scripts/core/motion.js'
import { autoplayVideos } from '@/scripts/core/videos.js'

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
    refreshCursor()
  }

  button.addEventListener('click', onClick)

  return () => {
    button.removeEventListener('click', onClick)
    stop()
  }
}
