import { dragScroll } from '@/scripts/core/drag-scroll.js'

const FEEDBACK = 2000

/** Modale d'un article : bouton « copier le lien de l’article » et suggestions à glisser. */
export default function article(root) {
  const button = root.querySelector('.article__copy')
  const status = root.querySelector('.article__status')
  const label = button.textContent
  let timer = 0

  const onClick = async () => {
    let message = 'lien copié'
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname)
    } catch {
      message = 'copie impossible'
    }

    button.style.minWidth = `${button.offsetWidth}px` // sinon le bouton rétrécit et quitte la souris
    button.textContent = message
    status.textContent = message
    clearTimeout(timer)
    timer = setTimeout(() => {
      button.style.minWidth = ''
      button.textContent = label
      status.textContent = ''
    }, FEEDBACK)
  }
  button.addEventListener('click', onClick)

  const suggestions = root.querySelector('.article__suggestions')
  const stopDrag = suggestions && dragScroll(suggestions)

  return () => {
    stopDrag?.()
    clearTimeout(timer)
    button.removeEventListener('click', onClick)
  }
}
