import { gsap } from 'gsap'
import { appear } from './motion.js'

/**
 * Images à attendre avant de dévoiler une page : celles marquées fetchpriority="high"
 * (composant media avec priority="high", ex. le visuel d'en-tête d'un cas client).
 *
 * La promesse est tenue quand elles sont chargées et décodées, prêtes à s'afficher d'un
 * coup, ou au bout de `timeout` ms : sur une connexion lente, on n'attend pas indéfiniment.
 * Une image encore en route apparaît alors (de floue à nette) une fois prête, sur la couleur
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
      gsap.set(img, appear.from)
      decoded(img).then(() => gsap.to(img, { ...appear.to, clearProps: 'filter,opacity,visibility' }))
    }
  })

  return Promise.race([ready, late])
}
