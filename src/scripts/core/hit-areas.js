/*
  Deux boutons voisins se partagent l'écart : leurs zones de clic élargies ne se chevauchent jamais.
  HIT_SELECTOR doit rester identique à la liste de styles/base/links.css.
*/
export const HIT_SELECTOR =
  "button, [role='button'], .link-line, .nav-cta, .case-close, .site-header__logo, .projets-fav__filter, .projets-fav__view, .temoignages__cta, .temoignages__quiz, .quiz__option, .quiz__cta, .modale__cta, .branding-btn"

const SIDES = ['t', 'r', 'b', 'l']
let frame = 0
let lastMove = 0
let calm = 0

function update() {
  frame = 0
  const ext = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hit-extend')) || 20
  const items = []
  for (const el of document.querySelectorAll(HIT_SELECTOR)) {
    if (el.closest('[data-barba="container"][inert]')) continue // page sous le menu mobile
    const r = el.getBoundingClientRect()
    if (r.width && r.height) items.push({ el, r })
  }

  const values = items.map(({ el, r: a }) => {
    const out = { t: ext, r: ext, b: ext, l: ext }
    for (const { el: other, r: b } of items) {
      if (other === el || el.contains(other) || other.contains(el)) continue
      const sameRow = a.top - ext < b.bottom + ext && b.top - ext < a.bottom + ext
      const sameCol = a.left - ext < b.right + ext && b.left - ext < a.right + ext
      if (sameRow) {
        if (b.left >= a.right - 0.5) out.r = Math.min(out.r, Math.max(0, (b.left - a.right) / 2))
        if (b.right <= a.left + 0.5) out.l = Math.min(out.l, Math.max(0, (a.left - b.right) / 2))
      }
      if (sameCol) {
        if (b.top >= a.bottom - 0.5) out.b = Math.min(out.b, Math.max(0, (b.top - a.bottom) / 2))
        if (b.bottom <= a.top + 0.5) out.t = Math.min(out.t, Math.max(0, (a.top - b.bottom) / 2))
      }
    }
    return out
  })

  items.forEach(({ el }, i) => {
    for (const s of SIDES) el.style.setProperty(`--hit-${s}`, `${values[i][s]}px`)
  })
}

export function updateHitAreas() {
  if (!frame) frame = requestAnimationFrame(update)
}

// Pendant une animation de hauteur, la page change de taille à chaque image : on attend la fin.
function updateWhenCalm() {
  clearTimeout(calm)
  calm = setTimeout(updateHitAreas, 150)
}

export function initHitAreas() {
  updateHitAreas()
  window.addEventListener('resize', updateWhenCalm)
  window.addEventListener('load', updateHitAreas)
  document.fonts?.ready.then(updateHitAreas)
  new ResizeObserver(updateWhenCalm).observe(document.body)
  // Les boutons bougent (header, animations) sans que la page change de taille.
  window.addEventListener(
    'pointermove',
    () => {
      const now = performance.now()
      if (now - lastMove < 250) return
      lastMove = now
      updateHitAreas()
    },
    { passive: true },
  )
}
