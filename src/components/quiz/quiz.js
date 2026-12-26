import { updateHitAreas } from '@/scripts/core/hit-areas.js'
import { reducedMotion } from '@/scripts/core/motion.js'

// Phrase de résultat : du seuil le plus haut au plus bas, le premier atteint l'emporte.
const VERDICTS = [
  [17.5, 'Votre image est à la hauteur. Reste à la faire rayonner.'],
  [10, 'Votre image commence à prendre du retard sur votre entreprise.'],
  [0, 'Vous avez clairement besoin d’une mise à jour…'],
]

const PAUSE = 400 // ms : le temps de voir sa réponse cochée avant qu'elle ne laisse la place
const mobile = window.matchMedia('(max-width: 720px)') // même limite que quiz.css

/**
 * Questionnaire (quiz.html) : répondre fait passer à la question suivante, puis la note sur 20
 * s'affiche après la dernière.
 *
 * Chaque question porte data-state : « done » (répondue), « active » ou « next » (à venir, non
 * cliquable). quiz.css en tire l'affichage : opacités sur ordinateur, où les réponses déjà
 * données restent modifiables, et une seule question à l'écran sur mobile.
 */
export default function quiz(root) {
  const form = root.querySelector('.quiz__form')
  const questions = [...root.querySelectorAll('.quiz__question')]
  const bars = [...root.querySelectorAll('.quiz__bar')]
  const status = root.querySelector('.quiz__status')
  const prev = root.querySelector('.quiz__prev')
  const result = root.querySelector('.quiz__result')
  const header = root.querySelector('.quiz__header')
  const accept = root.querySelector('.quiz__accept')
  const behavior = reducedMotion ? 'instant' : 'smooth'
  let current = 0
  let timer = 0
  let arrows = false // la sélection vient d'être déplacée aux flèches du clavier

  const render = () => {
    questions.forEach((question, i) => {
      question.dataset.state = i < current ? 'done' : i === current ? 'active' : 'next'
      question.inert = i > current
    })
    bars.forEach((bar, i) => bar.classList.toggle('is-done', i <= current))
    status.textContent = `Question ${current + 1} sur ${questions.length}`
    prev.hidden = current === 0
    updateHitAreas()
  }

  const go = (index) => {
    current = index
    render()
    const question = questions[current]
    question.querySelector('.quiz__label').focus({ preventScroll: true })

    // Mobile : la question est seule, en haut. Ordinateur : elle vient au milieu de l'écran.
    if (mobile.matches) return window.scrollTo({ top: 0, behavior })
    const { top, height } = question.getBoundingClientRect()
    const offset = top + height / 2 - innerHeight / 2
    if (offset > 0) window.scrollBy({ top: offset, behavior })
  }

  const showResult = () => {
    const points = [...form.querySelectorAll('input:checked')].reduce((sum, input) => sum + Number(input.value), 0)
    const score = (points * 20) / questions.length

    result.querySelector('.quiz__value').textContent = score.toLocaleString('fr-FR')
    result.querySelector('.quiz__verdict').textContent = VERDICTS.find(([min]) => score >= min)[1]
    form.hidden = true
    header.classList.add('visually-hidden') // le résultat est seul à l'écran
    result.hidden = false
    status.textContent = 'Résultat'
    updateHitAreas()
    window.scrollTo({ top: 0, behavior })
    result.focus({ preventScroll: true })
  }

  // Une réponse est validée. Modifier une réponse plus haut ne fait pas bouger la progression.
  const commit = (question) => {
    const index = questions.indexOf(question)
    if (index !== current) return
    clearTimeout(timer)
    if (index === questions.length - 1) timer = setTimeout(showResult, PAUSE)
    else if (mobile.matches) timer = setTimeout(go, PAUSE, index + 1)
    else go(index + 1) // la suite s'allume aussitôt
  }

  // Un clic, un appui ou Espace valide. Les flèches, elles, ne font que déplacer la sélection
  // (le navigateur émet pourtant un clic) : Entrée ou Espace la valide ensuite.
  const onClick = (e) => {
    if (!arrows && e.target.matches('input')) commit(e.target.closest('.quiz__question'))
  }
  const onPointerdown = () => (arrows = false)
  const onKeydown = (e) => {
    arrows = e.key.startsWith('Arrow')
    if (e.key !== 'Enter' || !e.target.matches('input')) return
    e.preventDefault()
    e.target.checked = true
    commit(e.target.closest('.quiz__question'))
  }
  const onSubmit = (e) => e.preventDefault()
  // « Accepter mon sort » ferme la modale, comme la croix.
  const onAccept = () => root.querySelector('[data-case-close]').click()
  const onPrev = () => {
    clearTimeout(timer)
    go(current - 1)
  }

  form.addEventListener('click', onClick)
  form.addEventListener('pointerdown', onPointerdown)
  form.addEventListener('keydown', onKeydown)
  form.addEventListener('submit', onSubmit)
  prev.addEventListener('click', onPrev)
  accept.addEventListener('click', onAccept)
  render()

  return () => {
    clearTimeout(timer)
    form.removeEventListener('click', onClick)
    form.removeEventListener('pointerdown', onPointerdown)
    form.removeEventListener('keydown', onKeydown)
    form.removeEventListener('submit', onSubmit)
    prev.removeEventListener('click', onPrev)
    accept.removeEventListener('click', onAccept)
  }
}
