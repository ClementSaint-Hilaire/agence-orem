# Règles du projet

## Zone de clic des boutons
Tout bouton (`button`, `[role='button']`, lien-bouton : `.link-line`, `.nav-cta`, `.case-close`, filtres, logo…) a une zone de clic **invisible élargie d'environ 40 px en moyenne** (`--hit-extend: 20px` de chaque côté, défini dans `src/styles/base/links.css`).
- On n'augmente jamais la taille visible du bouton : seule la distance autorisée pour le clic grandit (pseudo-élément `::before` transparent).
- Tout nouveau bouton doit être ajouté à la liste de sélecteurs de cette règle s'il n'est pas un `<button>` natif.
- Les cartes (project-card, case…) sont exclues.
- **Exception : superposition.** Si la zone élargie de deux boutons voisins se chevauche, l'écart est partagé (moitié chacun) pour que les zones ne se touchent jamais. Calculé par `src/scripts/core/hit-areas.js` (variables `--hit-t/r/b/l`). Sa liste `HIT_SELECTOR` doit rester identique à celle de `links.css`.

## Contour des boutons
Quand un bouton a un contour (stroke), celui-ci fait **0,5 px** (`border: 0.5px solid …`).
- Les contours de focus clavier (`:focus-visible`) ne sont pas concernés.

## Survol des CTA
Tout CTA a le même survol (défini dans `src/styles/base/cta.css`) :
- CTA de couleur claire : léger assombrissement ;
- CTA de couleur foncée : léger éclaircissement.

Tout nouveau CTA doit être ajouté aux listes de sélecteurs de ce fichier.

## Effet de pression
Tout bouton et toute icône cliquable se réduit à 0,9 quand on l'enfonce et revient à 1 au relâchement (`src/scripts/core/press.js`).
- Les filtres des sections Réalisations (`.projets-fav__filter`) ne descendent qu'à 0,95. Une autre échelle se règle avec `--press-scale` dans le CSS du bouton.
- La liste des éléments est `HIT_SELECTOR` (`hit-areas.js`) : un nouveau bouton ajouté à la zone de clic élargie a l'effet sans rien de plus.
- La zone de clic ne rétrécit pas pendant l'effet (`[data-pressed]::before` dans `links.css`).
- Sont exclus : les cartes, la vidéo du footer et les lignes dépliables `.faq-item__question` (questions FAQ, livrables).
