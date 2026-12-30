# agence-orem

Site statique multi-pages avec transitions de page continues :
**Vite** (dev et build), **Barba.js** (navigation sans rechargement) et **GSAP** (Flip, SplitText, ScrollTrigger).

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # → dist/ (HTML statique, à héberger n'importe où)
npm run preview   # sert dist/ en local
```

## Arborescence

```
agence-orem/
├── public/                        copié tel quel à la racine du site
│   ├── images/projets/alpha/…     → /images/projets/alpha/cover.jpg
│   ├── travaux/<dossier>/…        visuels, vidéos et pages intégrées des cas clients, numérotés dans l'ordre
│   ├── images/home/…              visuels et fragments du logo de l'accueil
│   ├── fonts/                     → /fonts/…
│   ├── cursor.svg                 flèche du curseur
│   ├── cursor-expand.svg          icône « agrandir » du curseur, au-dessus d'un article
│   └── favicon.svg
│
├── src/
│   ├── pages/                     1 fichier = 1 URL
│   │   ├── index.html             → /
│   │   ├── a-propos.html          → /a-propos.html : la page Agence, une composition d'éléments cliquables
│   │   ├── agence/<slug>.html     → /agence/<slug>.html : les modales de la page Agence (les trois profils, la FAQ, le manifeste et la méthodologie ; « Nos réalisations » est vide)
│   │   ├── realisations.html      → /realisations.html : la section projets-fav seule, avec le filtre « Archives »
│   │   ├── branding.html          → /branding.html : l’offre Branding
│   │   ├── branding/<slug>.html   → /branding/<slug>.html : les modales de la page Branding (niveaux de prestation)
│   │   ├── site-web.html          → /site-web.html : l’offre Site web (même structure que Branding)
│   │   ├── contact.html           → /contact.html : témoignage, logos clients et formulaire (composant contact)
│   │   ├── recherches.html        → /recherches.html : « The Orem Times », la liste des articles
│   │   ├── recherches/<slug>.html → /recherches/<slug>.html : un article, affiché en modale (article.html : modèle vide)
│   │   ├── projets/alpha.html     → /projets/alpha.html
│   │   └── travaux/<slug>.html    → /travaux/<slug>.html : un cas client, affiché en modale
│   │
│   ├── components/                HTML réutilisable, avec son CSS (et son JS si besoin)
│   │   ├── head/                  <meta>, CSS et JS du site
│   │   ├── header/                navbar (trait du lien actif, masquage au scroll, fond assombri et flouté à l’approche de la souris : header.js)
│   │   ├── transition-layers/     écran de chargement + calques du morphing et des modales
│   │   ├── cursor/                curseur du site : flèche, étiquette au-dessus d'un [data-cursor] (avec son JS)
│   │   ├── media/                 visuel (image), élément partagé possible
│   │   ├── media-video/           vidéo muette en boucle, jouée à l'écran seulement (même cadre que media)
│   │   ├── media-embed/           page HTML intégrée (iframe) : maquette interactive, scène 3D…
│   │   ├── project-card/          carte de projet : visuel, nom, résumé (utilise media)
│   │   ├── projets-fav/           section « projets favoris » : filtres, grille / liste (avec son JS)
│   │   ├── projets-liste/         les cartes de cette section, une par projet (utilise project-card)
│   │   ├── article-card/          carte d'article de la page Recherches (utilise media)
│   │   ├── article-row/           une ligne du tableau des articles (utilise media)
│   │   ├── expertises/            section « expertises » : branding et site web, livrables au survol (avec son JS)
│   │   ├── faq/                   section « questions fréquentes » : onglets et questions dépliables (avec son JS)
│   │   ├── faq-item/              une question dépliable (utilisé par faq)
│   │   ├── livrables/             section « livrables » : liste dépliable et visuel associé (avec son JS)
│   │   ├── livrables-site-web/    contenu des livrables de la page Site web (styles et JS de livrables)
│   │   ├── faq-site-web/          questions de la FAQ de la page Site web (styles et JS de faq)
│   │   ├── prestations/           modale « Nos niveaux de prestation » : deux offres et leur comparatif (avec son JS)
│   │   ├── prestation-*/          une ligne et les en-têtes de ce comparatif
│   │   ├── contact/               page Contact : témoignage, logos, formulaire / rendez-vous (avec son JS)
│   │   ├── contact-logos/         un jeu de logos clients (utilisé deux fois par contact)
│   │   ├── agence-item/           visuel légendé de la page Agence, qui ouvre une modale
│   │   ├── modale/                format des modales de la page Agence (CSS seul)
│   │   ├── profil/                modales des membres de l’équipe (CSS seul ; leurs réalisations viennent de projets-liste)
│   │   ├── methode/               modale « Notre méthodologie » : vidéo au centre, étapes au scroll (CSS seul)
│   │   ├── hero-visual/           visuel de l'accueil + son fragment du logo
│   │   ├── next-project/          lien « Projet suivant » (utilise media)
│   │   └── case-*/                blocs d'un cas client : case-head, case-section, case-gallery, case-quote, case-next
│   │
│   ├── styles/
│   │   ├── main.css               point d'entrée : importe tout le reste
│   │   ├── base/                  variables, polices, reset, typo, layout
│   │   └── views/                 styles propres à un type de page
│   │
│   └── scripts/
│       ├── main.js                point d'entrée : Barba + cycle de vie des pages
│       ├── core/                  montage des pages, réglages d'animation, fond des modales
│       ├── transitions/           modal, shared-element, instant, fade
│       └── views/                 JS propre à un type de page
│
├── plugins/                       plugins Vite du projet (composants HTML, alias @/)
└── vite.config.js
```

Une **vue** est un type de page, identifié par `data-barba-namespace` : `home`, `realisations`, `projet`, `travaux`, `about`, `contact`, `recherches`, `branding`, `site-web` (qui partage la vue `branding`). Toutes les pages projet partagent la vue `projet`, donc `scripts/views/projet.js` et `styles/views/projet.css`.

## Composants HTML

Dans une page ou dans un autre composant :

```html
<!-- @include project-card slug="alpha" href="/projets/alpha.html" src="/images/projets/alpha/cover.jpg" title="Alpha" description="Identité · Site web" -->
```

Cette ligne insère `src/components/project-card/project-card.html`. Chaque `{{ slug }}`, `{{ title }}`, etc. y est remplacé par la valeur passée. Une prop absente devient une chaîne vide, ou la valeur par défaut écrite dans le composant : `{{ heading ?? h2 }}`.

Un passage du composant entre `<!-- @if archives -->` et `<!-- @endif -->` n'est inséré que si la prop `archives` est passée (et non vide). Ces blocs ne s'imbriquent pas.

- Un composant peut en inclure un autre : `project-card` inclut `media`, par exemple.
- L'inclusion peut s'écrire sur plusieurs lignes.
- Les commentaires HTML d'un composant servent à le documenter. Ils ne sont pas recopiés dans la page.

**Créer un composant `xxx` :**
1. Créez `src/components/xxx/xxx.html`.
2. Si besoin, créez `xxx.css` et ajoutez son `@import` dans `src/styles/main.css`.
3. Si besoin, créez `xxx.js` et importez-le depuis `src/scripts/main.js` ou depuis une vue.

## Ajouter une page

Créez un `.html` dans `src/pages/`. Le build le prend en compte automatiquement.

```html
<!doctype html>
<html lang="fr">
  <head>
    <!-- @include head title="Delta — Orem" description="…" -->
  </head>
  <body data-barba="wrapper">
    <!-- @include header -->
    <main data-barba="container" data-barba-namespace="projet">
      …
    </main>
    <!-- @include transition-layers -->
    <!-- @include cursor -->
  </body>
</html>
```

- `data-barba-namespace` choisit la vue (JS et CSS) et le lien actif du menu (`data-nav` dans le header).

Pour un nouveau projet, déposez son image dans `public/images/projets/<slug>/` (ex. `cover.webp`). Ajoutez ensuite sa carte (`project-card`) sur la page qui liste les projets. Les cartes de l'accueil et de la page Réalisations sont dans `src/components/projets-fav/projets-fav.html` : chaque `<li data-category="…">` porte le ou les secteurs qui le font apparaître avec les filtres. La page Réalisations (`<!-- @include projets-fav heading="h1" archives="true" -->`) ajoute le filtre « Archives » : un projet archivé porte `archives` dans `data-category` et se place dans le bloc `@if archives` de la liste, pour ne pas apparaître sur l'accueil. En affichage liste, la vignette est suivie des images de la galerie de son cas (un cas sans galerie ne montre que sa vignette) et le survol ne fait rien. En grille, au survol d'une carte, les images de la galerie de son cas (`.case-gallery` de `src/pages/travaux/<slug>.html`, lues au premier survol) défilent dans le visuel, une toutes les 0,5 s (`INTERVAL` dans `src/components/project-card/project-card.js`) : rien à renseigner, et un cas sans galerie garde sa couverture.

## Accueil

`index.html` reprend la maquette Figma « / » : le symbole Orem apparaît au centre, éclate en 10 fragments qui se posent chacun au coin d'un visuel, puis les visuels s'ouvrent depuis ces points. Une fois l'intro finie, la composition suit la souris (parallaxe). Le code est dans `scripts/views/home.js` ; le rythme se règle avec les constantes en tête du fichier.

- Chaque visuel est un `<!-- @include hero-visual … -->`. `x`, `y`, `w`, `h` sont les valeurs de la maquette (1500 × 800, comptées depuis le centre). Le CSS les met à l'échelle de l'écran.
- `corner` : coin où se pose le fragment (`tl`, `tr`, `bl`, `br`). Le visuel s'ouvre depuis ce coin, et grandit depuis ce coin au survol (×1,03, variable `--hover-scale`).
- `href` : URL du cas d'étude. `label` : nom du projet, qui sert de texte alternatif à l'image et donc de nom au lien.
- Les légendes sont des liens `.link-line` : même trait au survol que la navbar (`styles/base/links.css`). Une classe à réutiliser pour tout lien souligné au survol : à la souris, c'est le curseur du site qui se transforme en ce trait (`components/cursor`).
- `data-depth` : intensité de la parallaxe (1 = référence). On peut le mettre aussi sur le titre et les légendes.
- Avec « Réduire les animations » activé ou sans JS, la composition finale s'affiche directement.

## Site web (`/site-web.html`)

Même structure que la page Branding, dont elle partage les classes, `styles/views/branding.css` et `scripts/views/branding.js` : une modification de ces fichiers touche les deux pages. Ce qui diffère est dans `styles/views/site-web.css` (hero en miroir). Le contenu propre à la page : `pages/site-web.html`, `components/faq-site-web/`, `components/livrables-site-web/` (sans modale de niveaux de prestation) et `public/images/site-web/`. En dehors du hero, des constats, de la liste des livrables, du manifeste et de la FAQ, les textes sont encore ceux de Branding.

## Branding (`/branding.html`)

Maquette Figma « /branding ». Des visuels flottent autour du titre et se déplacent au scroll selon leur profondeur (`data-speed` sur chaque visuel ; positions et flou : voir le commentaire de la page). Puis les constats s'allument un à un (`scripts/views/branding.js`), et la section `projets-fav` affiche les cas d'étude en liste, avec un lien vers les réalisations à la place des filtres (`titre`, `lien` et `vue`). Puis la section `livrables` liste ce qui est livré : un clic déplie une ligne (les mêmes que la FAQ) et affiche son visuel. Vient ensuite un texte qui passe du gris au blanc lettre après lettre au scroll (`branding-manifesto`, dans la même vue). La page finit sur les six étapes du processus (`branding-process`), avec un lien qui ouvre en modale la méthodologie complète (`pages/agence/methodologie.html`). Les images sont dans `public/images/branding/`. Le bouton « Nos niveaux de prestation » ouvre en modale le comparatif des deux offres (`pages/branding/niveaux-de-prestation.html`, composant `prestations`) : une ligne du comparatif = un `prestation-row`.

## Agence (`/a-propos.html`)

Maquette Figma « /about ». Chaque visuel (`agence-item`) grandit au survol, comme sur l'accueil, et ouvre sa modale : une page de `src/pages/agence/`, affichée comme un cas client (même principe que le questionnaire). Pour remplir une modale, écrivez son contenu dans l'`<article>` de sa page. Les positions `x`, `y`, `w`, `h` sont celles de la maquette (1500 × 900). Sous 720 px, les éléments se rangent sur deux colonnes.

## Recherches (`/recherches.html`)

Maquette Figma « /recherches ». Cinq articles à la une (`article-card`), puis un tableau (`article-row`). Les textes, dates et visuels sont encore ceux de la maquette, et tous les articles ouvrent la même modale vide, `pages/recherches/article.html`, au format d'un cas client.

- **Ajouter un article** : copiez `pages/recherches/article.html`, puis ajoutez un `<li data-category="…">` à la une ou au tableau. `data-category` vaut `branding`, `developpement` ou `acquisition` (le `value` des filtres).
- À la une, la place dépend du rang : le premier article visible est au centre, les suivants à gauche et à droite. Elle se recompose avec les filtres (`styles/views/recherches.css`).
- La date des deux bandeaux est celle du jour (`[data-today]`, `scripts/views/recherches.js`).

## Cas clients (`/travaux/<slug>.html`)

Maquette Figma « /travaux/{travaux} ». Un cas client s'affiche comme une **modale** : un cadre arrondi à 64 px des bords de l'écran sur les côtés et à 128 px au-dessus et au-dessous, qui monte du bas de l'écran et se pose sur la page d'où l'on vient, floutée. On fait défiler la modale ; le fond reste fixe. Le bouton fermer (en haut à droite, il reste à l'écran pendant le scroll) et la touche Échap ramènent à cette page, au même endroit et dans le même état (filtres, scroll). En bas, après 128 px, le haut de la modale suivante dépasse : « Voir le cas client suivant ».

Chaque carte de l'accueil (`projets-fav`) ouvre son cas. Il y a une page par projet de l'accueil ; les textes sont encore ceux de la maquette (lorem ipsum). Les visuels viennent de `public/travaux/<dossier>/`, dans l'ordre de leur numéro ; le n° 1, identique à la couverture, n'est pas repris. Verdon n'a pas encore de visuels : ses cadres restent vides. Bund Médias a sa page (entre Maison & Cinéma et Huchet-Demorge dans « cas suivant »), mais pas encore de carte sur l'accueil.

**Ajouter un cas client :** copiez une page de `src/pages/travaux/`, puis changez :
- `case-head` : `title`, `src` (visuel d'en-tête, au format de la carte, 358,5 × 242,32) ;
- les `case-section` (`title`, `text`) et, sous chacun, sa galerie (voir ci-dessous) ;
- `case-quote` (`quote`, `name`, `role`) ;
- `case-next` : le cas suivant (`slug`, `title`). Mettez aussi à jour le `case-next` du cas précédent.

**Galerie d'un cas client.** Une grille de deux colonnes, écrite dans la page. Chaque visuel prend toute la largeur (`case-gallery__wide`, 1620 × 1095) ou une colonne (`case-gallery__square`, carré ; `case-gallery__half`, au format du grand) ; deux visuels d'une colonne se placent côte à côte. Un visuel d'un autre format est recadré pour remplir son cadre.

```html
<div class="case-gallery">
  <!-- @include media src="/travaux/bund/2.webp" alt="" loading="lazy" class="case-gallery__square" -->
  <!-- @include media src="/travaux/bund/3.webp" alt="" loading="lazy" class="case-gallery__square" -->
  <!-- @include media-video src="/travaux/bund/4.webm" class="case-gallery__wide" -->
  <!-- @include media-embed src="/travaux/laparenthese/carte-cadeau.html" title="Carte cadeau – La Parenthèse" class="case-gallery__wide" -->
</div>
```

- Les vidéos (`media-video`) ne se chargent qu'à l'approche, jouent à l'écran et se mettent en pause en le quittant (`scripts/core/videos.js`). Avec « Réduire les animations », elles ne démarrent pas seules : leurs commandes s'affichent.
- Les pages intégrées (`media-embed`) se chargent à l'approche. Plus hautes que leur cadre, elles l'allongent à leur hauteur. Sur mobile, elles reçoivent `?layout=compact`, puis le message `{ type: 'case-embed:layout', compact }` à chaque changement (`scripts/core/embeds.js`).
- Un chemin qui contient `&` (`maison&cinema`) s'écrit `&amp;` dans le HTML.
- `<!-- @include case-gallery wide="…" left="…" right="…" -->` donne la galerie de la maquette (un grand visuel, deux carrés). Sans images, ses cadres restent vides, en gris clair.

Comment ça marche : la page quittée n'est pas détruite, elle est « garée » derrière la modale (`scripts/core/modal-backdrop.js`) puis remise en place à la fermeture. En arrivée directe sur un cas client, le fond est son visuel d'en-tête, flouté. Le flou et l'assombrissement se règlent avec `--backdrop-blur` et `--backdrop-shade` (`transition-layers.css`).

## Images, polices, chemins

- **Images et polices** : dans `public/`, appelées par des chemins absolus (`/images/…`, `/fonts/…`). Ces chemins restent valables dans les pages chargées par Barba. Les polices se déclarent dans `src/styles/base/fonts.css`.
- **Code** : l'alias `@/` pointe vers `src/`. Il fonctionne dans le JS (`import … from '@/scripts/core/motion.js'`) et dans les `src`/`href` du HTML (`@/styles/main.css`).

## Transitions

| Navigation | Transition |
| --- | --- |
| Vers, entre ou depuis un cas client (vue `travaux`) | **modal** : comme une vraie modale, elle monte du bas de l'écran pendant que la page se floute, et redescend à la fermeture (la page revient telle quelle). L'aperçu du cas suivant monte en haut, comme un défilement, et s'efface sur son en-tête. Aussi avec « Réduire les animations », en fondus |
| Premier chargement du site | **first-load** : écran noir, puis entrée de la page sans glissement (d'un coup sur l'accueil, qui démarre sur le logo ; en fondu ailleurs). La navbar arrive une fois l'animation d'entrée terminée |
| Un même `data-shared="x"` est présent sur la page quittée **et** sur la suivante | **shared-element** : le visuel se transforme en sa version sur la page suivante |
| Tout le reste | **instant** : la page s'affiche directement, puis joue son entrée |
| « Réduire les animations » activé dans le système | **fade** : fondu court |

Pour un visuel, le composant `media` pose `data-shared` à votre place : `<!-- @include media shared="alpha" src="…" -->`.

| Attribut | Effet |
| --- | --- |
| `data-shared="id"` | Élément partagé entre deux pages (même id des deux côtés) |
| `data-split` | Titre découpé en lignes, qui montent à l'arrivée |
| `data-reveal` | Apparaît (fondu + montée) à l'arrivée |
| `data-scroll-reveal` | Apparaît au scroll (vue projet) |
| `data-barba-prevent` | Lien qui recharge la page normalement |
| `data-cursor="texte"` | Au survol, à la souris, le curseur devient une étiquette portant ce texte (ex. « découvrir » sur les cartes d'expertises). `data-cursor=""` : il reste une flèche |
| `data-cursor-shape="expand"` | Au survol, le curseur devient l'icône « agrandir » (`public/cursor-expand.svg`) |

**JS d'une vue.** Créez `src/scripts/views/xxx.js`, puis déclarez-le dans `views` de `src/scripts/core/page.js`. Il s'exécute dans le `gsap.context()` de la page. Ses tweens, ScrollTriggers et SplitText sont donc annulés automatiquement quand on quitte la page. Renvoyez une fonction pour retirer vos propres écouteurs d'événements.

**JS d'un composant.** Même principe pour un composant placé dans une page (ex. `projets-fav`) : son élément racine porte `data-component="xxx"`, et sa fonction est déclarée dans `components` de `src/scripts/core/page.js`. Elle reçoit l'élément du composant.

## À savoir

- Les `<script>` placés dans le container ne s'exécutent pas lors d'une navigation Barba. Le JS d'une page va dans `src/scripts/views/`.
- N'utilisez pas `data-flip-id` pour les éléments partagés : GSAP Flip pose lui-même cet attribut sur les éléments qu'il anime.
- Barba (2.10) n'est plus mis à jour depuis 2024. Il reste stable et c'est la référence avec GSAP. Si besoin, Swup ou Taxi.js prennent la même place.
