import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { unmountPage } from '../core/page.js'
import { ease, reducedMotion } from '../core/motion.js'
import { freezeClone, morphClone } from './shared-element.js'

/**
 * D'un article à un autre, la modale reste ouverte : son contenu s'efface, le visuel de la suggestion
 * cliquée devient celui du nouvel article et le haut de la modale redescend à sa place.
 * Au retour arrière, rien n'a été cliqué : même passage, le visuel arrive avec le texte.
 */

const FADE = 0.25
const FLIGHT = 1.1 // et ease.slide : comme d'un cas client au suivant (modal.js)
const TEXT = 0.65 // la vignette est presque posée : elle ne passe pas sur le titre
const TEXT_ALONE = 0.4 // sans vignette : la modale ne reste pas vide
const SHOWN = 'opacity,visibility,transform'

export const isArticle = (page) => Boolean(page?.container?.querySelector('.article'))

/** Avec « Réduire les animations », c'est le fondu de modal-next qui joue. */
export const betweenArticles = ({ current, next }) => !reducedMotion && isArticle(current) && isArticle(next)

export const modalArticleTransition = {
  name: 'modal-article',
  sync: true,
  from: { custom: betweenArticles },
  to: { custom: betweenArticles },

  // Démontée dès le départ : l'article quitté ne doit plus défiler de lui-même (article-dock.js).
  beforeLeave({ current }) {
    unmountPage(current.container)
  },

  // À sa place finale mais invisible, le temps de la mesurer et d'effacer l'article quitté.
  beforeEnter({ next }) {
    gsap.set(next.container, { position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 2, autoAlpha: 0 })
  },

  async enter({ current, next, trigger }) {
    const from = partsOf(current.container)
    const to = partsOf(next.container)

    const thumb = trigger instanceof Element ? trigger.querySelector('.article-suggestion__media') : null
    const lands = thumb && to.cover.getBoundingClientRect().top < innerHeight

    // Les deux fonds sont identiques : l'échange ne se voit pas si le haut de la nouvelle modale part
    // d'où était l'autre, ou juste au-dessus de l'écran, coins arrondis compris.
    const radius = parseFloat(getComputedStyle(to.card).borderTopLeftRadius)
    const top = Math.max(from.card.getBoundingClientRect().top, -radius) - to.card.getBoundingClientRect().top

    const flights = []
    if (lands) flights.push(flyCover(thumb, from.card, to.cover))
    // Après le visuel, pour rester au-dessus de lui.
    flights.push(fly(freezeClone(from.close), to.close, { delay: FADE, duration: FLIGHT - FADE, ease: ease.slide }))

    const swap = () => {
      current.container.style.display = 'none'
      gsap.set(next.container, { clearProps: 'position,top,left,width,zIndex,opacity,visibility' })
      window.scrollTo({ top: 0, behavior: 'instant' })
      for (const { follow } of flights) addEventListener('scroll', follow, { passive: true })
    }

    gsap
      .timeline()
      .to([from.article, from.dock], { autoAlpha: 0, duration: FADE, ease: 'power1.out' }, 0)
      .call(swap, null, FADE)
      .fromTo(
        next.container,
        { y: top },
        { y: 0, duration: FLIGHT - FADE, ease: ease.slide, clearProps: 'transform' },
        FADE,
      )

    reveal(to, { cover: !lands })

    await Promise.all(flights.map(({ landed }) => landed))
  },
}

const partsOf = (container) => ({
  card: container.querySelector('.case'),
  close: container.querySelector('.case-close'),
  article: container.querySelector('.article'),
  cover: container.querySelector('.article__cover'),
  dock: container.querySelector('.article-dock-rail'),
})

/** Amène une copie sur sa cible. follow : elle suit la page si on la fait défiler avant la fin. */
function fly(clone, target, vars) {
  const follow = () => (clone.style.translate = `0 ${-scrollY}px`)
  const landed = new Promise((resolve) => morphClone(clone, target, { ...vars, onComplete: resolve }))
  return { follow, landed: landed.then(() => removeEventListener('scroll', follow)) }
}

function flyCover(thumb, card, cover) {
  // La liste défile sous les bords de la modale : la copie part coupée comme l'était la vignette.
  const visible = card.getBoundingClientRect()
  const { left, right } = thumb.getBoundingClientRect()
  const clone = freezeClone(thumb)
  gsap.fromTo(
    clone,
    { clipPath: `inset(0px ${Math.max(0, right - visible.right)}px 0px ${Math.max(0, visible.left - left)}px)` },
    { clipPath: 'inset(0px 0px 0px 0px)', duration: FLIGHT, ease: ease.slide },
  )

  // Le visuel du nouvel article apparaît dans la copie en vol : la vignette peut être grise, ou différente.
  const image = cover.querySelector('img').cloneNode()
  gsap.set(image, { autoAlpha: 0 })
  clone.append(image)
  const shown = image.decode().then(
    () => gsap.to(image, { autoAlpha: 1, duration: 0.5, ease: 'power1.inOut' }),
    () => {},
  )
  const late = new Promise((resolve) => setTimeout(resolve, 2500))

  return fly(clone, cover, { duration: FLIGHT, ease: ease.slide, fadeOut: 0.2, ready: Promise.race([shown, late]) })
}

/** Mêmes réglages que l'entrée d'une page (core/page.js). */
function reveal({ article, cover, dock }, { cover: withCover }) {
  const start = withCover ? TEXT_ALONE : TEXT
  const title = article.querySelector('.article__title')
  const head = title.parentElement
  const blocks = [...head.children, ...article.children].filter(
    (el) => el !== title && el !== head && (withCover || el !== cover),
  )
  const split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'split-line' })

  gsap
    .timeline({ delay: start, onComplete: () => split.revert() })
    .from(split.lines, { yPercent: 125, duration: 1.2, ease: ease.out, stagger: 0.08 }, 0)
    .from(blocks, { autoAlpha: 0, y: 30, duration: 1, ease: ease.out, stagger: 0.06, clearProps: SHOWN }, 0.15)
    .from(dock, { autoAlpha: 0, duration: 0.4, ease: 'power2.out', clearProps: SHOWN }, FLIGHT - start)
}
