# Règles du projet

## Zone de clic des boutons
Tout bouton (`button`, `[role='button']`, lien-bouton : `.link-line`, `.nav-cta`, `.case-close`, filtres, logo…) a une zone de clic **invisible élargie d'environ 40 px en moyenne** (`--hit-extend: 20px` de chaque côté, défini dans `src/styles/base/links.css`).
- On n'augmente jamais la taille visible du bouton : seule la distance autorisée pour le clic grandit (pseudo-élément `::before` transparent).
- Tout nouveau bouton doit être ajouté à la liste de sélecteurs de cette règle s'il n'est pas un `<button>` natif.
- Les cartes (project-card, case…) sont exclues.
- **Exception : superposition.** Si la zone élargie de deux boutons voisins se chevauche, l'écart est partagé (moitié chacun) pour que les zones ne se touchent jamais. Calculé par `src/scripts/core/hit-areas.js` (variables `--hit-t/r/b/l`). Sa liste `HIT_SELECTOR` doit rester identique à celle de `links.css`.

## Survol des CTA
Tout CTA a le même survol (défini dans `src/styles/base/cta.css`) :
- CTA de couleur claire : léger assombrissement ;
- CTA de couleur foncée : léger éclaircissement.

Tout nouveau CTA doit être ajouté aux listes de sélecteurs de ce fichier.
