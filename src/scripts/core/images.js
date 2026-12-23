import { gsap } from 'gsap'

/**
 * Images à attendre avant de dévoiler une page : celles marquées fetchpriority="high"
 * (composant media avec priority="high", ex. le visuel d'en-tête d'un cas client).
 *
 * La promesse est tenue quand elles sont chargées et décodées, prêtes à s'afficher d'un
 * coup, ou au bout de `timeout` ms : sur une connexion lente, on n'attend pas indéfiniment.
 * Une image encore en route apparaît alors en fondu une fois prête, sur la couleur
 * d'attente de son cadre (--placeholder), plutôt que de se dessiner par morceaux.
 */
export function priorityImages(container, timeout = 1000) {
  const images = [...container.querySelectorAll('img[fetchpriority="high"]')]
  if (!images.length) return Promise.resolve()

  const pending = new Set(images)
  const decoded = (img) => img.decode().catch(() => {}) // image en erreur : on n'attend pas
  const ready = Promise.all(images.map((img) => decoded(img).then(() => pending.delete(img))))

  const late = new Promise((resolve) => setTimeout(resolve, timeout)).then(() => {
    for (const img of pending) {
      img.style.opacity = '0'
      decoded(img).then(() => gsap.to(img, { opacity: 1, duration: 0.6, ease: 'power2.out', clearProps: 'opacity' }))
    }
  })

  return Promise.race([ready, late])
}
