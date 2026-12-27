import { reducedMotion } from './motion.js'

export function autoplayVideos(container) {
  const videos = [...container.querySelectorAll('video[data-autoplay]')]
  if (!videos.length) return () => {}

  if (reducedMotion) {
    for (const video of videos) {
      video.controls = true
      video.preload = 'metadata'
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
    { rootMargin: '20% 0px' },
  )
  videos.forEach((video) => observer.observe(video))

  return () => {
    observer.disconnect()
    videos.forEach((video) => video.pause())
  }
}
