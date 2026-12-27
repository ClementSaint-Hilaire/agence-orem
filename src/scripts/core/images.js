import { gsap } from 'gsap'
import { appear } from './motion.js'

export function priorityImages(container, timeout = 1000) {
  const images = [...container.querySelectorAll('img[fetchpriority="high"]')]
  if (!images.length) return Promise.resolve()

  const pending = new Set(images)
  const decoded = (img) => img.decode().catch(() => {})
  const ready = Promise.all(images.map((img) => decoded(img).then(() => pending.delete(img))))

  const late = new Promise((resolve) => setTimeout(resolve, timeout)).then(() => {
    for (const img of pending) {
      gsap.set(img, appear.from)
      decoded(img).then(() => gsap.to(img, { ...appear.to, clearProps: 'filter,opacity,visibility' }))
    }
  })

  return Promise.race([ready, late])
}
