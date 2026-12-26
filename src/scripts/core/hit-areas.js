/*
  Zone de clic élargie : exception en cas de superposition.
  Le CSS (base/links.css) fait déborder chaque bouton de --hit-extend. Ici, pour chaque côté,
  si un bouton voisin est plus proche que 2 × l'extension, les deux se partagent l'écart
  (moitié chacun) : leurs zones invisibles ne se chevauchent jamais.
  Écrit --hit-t / --hit-r / --hit-b / --hit-l sur chaque bouton.
*/
export const HIT_SELECTOR =
  "button, [role='button'], .link-line, .nav-cta, .case-close, .site-header__logo, .projets-fav__filter, .projets-fav__view, .temoignages__cta, .temoignages__quiz, .quiz__option, .quiz__cta, .modale__cta, .branding-btn"

const SIDES = ['t', 'r', 'b', 'l']
let frame = 0
let lastMove = 0

function update() {
  frame = 0
  const ext = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hit-extend')) || 20
  const items = []
  for (const el of document.querySelectorAll(HIT_SELECTOR)) {
    const r = el.getBoundingClientRect()
    if (r.width && r.height) items.push({ el, r })
  }

  const values = items.map(({ el, r: a }) => {
    const out = { t: ext, r: ext, b: ext, l: ext }
    for (const { el: other, r: b } of items) {
      if (other === el || el.contains(other) || other.contains(el)) continue
      // Se font-ils face sur l'autre axe (avec la marge d'extension) ?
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

export function initHitAreas() {
  updateHitAreas()
  window.addEventListener('resize', updateHitAreas)
  window.addEventListener('load', updateHitAreas)
  document.fonts?.ready.then(updateHitAreas)
  new ResizeObserver(updateHitAreas).observe(document.body)
  // Les boutons bougent (header, animations) : on recalcule, au plus 4 fois par seconde.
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
