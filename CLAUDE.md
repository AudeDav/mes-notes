# CLAUDE.md

## Description du projet

Application web de gestion de notes personnelles.

## Fonctionnalités

- Créer une note
- Modifier une note
- Supprimer une note
- Rechercher une note (par titre ou contenu)
- Associer une ou plusieurs catégories (tags) à une note, en saisie libre avec autocomplétion
- Filtrer les notes par catégorie via des chips cliquables (combinables, logique ET)
- Chaque note est composée d'un **titre**, d'un **contenu** et de **catégories**

## Interface

- Langue : français
- Style : simple et moderne
- Disposition : barre latérale (liste des notes + recherche) à gauche, éditeur à droite
- Responsive : la barre latérale passe au-dessus de l'éditeur en dessous de 700px de large

## Stack technique

- HTML, CSS et JavaScript pur (vanilla), sans framework ni dépendance
- Persistance des données via `localStorage` (aucun backend)

## Structure du projet

```
MesNotes/
├── .gitignore     # Exclut les fichiers système (.DS_Store)
├── CLAUDE.md      # Ce fichier
├── index.html     # Structure de la page (sidebar + éditeur) + balises meta SEO
├── style.css       # Styles (variables CSS, layout, responsive)
└── script.js       # Logique applicative (CRUD, recherche, rendu)
```

Fichier principal : `index.html`.

## Déploiement

- Dépôt GitHub public : [github.com/AudeDav/mes-notes](https://github.com/AudeDav/mes-notes)
- Site en ligne via GitHub Pages, servi depuis la branche `main` (racine `/`) : [audedav.github.io/mes-notes](https://audedav.github.io/mes-notes/)
- Aucune étape de build : chaque push sur `main` met à jour directement le site (fichiers statiques servis tels quels).

## Architecture

- **`index.html`** : balises meta SEO de base dans `<head>` (`description`, `robots`, `theme-color`, Open Graph `og:title`/`og:description`/`og:type`), puis deux zones principales.
  - `.sidebar` : titre, bouton `#new-note-btn` (créer une note), champ `#search-input`, chips de filtre `#tag-filter-chips` (masqué si aucune catégorie), liste `#notes-list`.
  - `.editor` : soit `#editor-empty-state` (aucune note sélectionnée), soit `#editor-content` (chips `#note-tags` + `<form id="tag-form">` contenant `#tag-input` et `<datalist id="tag-suggestions">` pour l'autocomplétion + `#note-title` + `#note-body` + bouton `#delete-note-btn`).
- **`style.css`** : variables de thème définies dans `:root` (couleurs, ombre, rayon de bordure). Règle `[hidden] { display: none !important; }` nécessaire car certains éléments basculent `hidden` alors qu'ils ont aussi une règle `display: flex` (s'applique aussi à `#tag-filter-chips`).
- **`script.js`** : pas de framework, pas de modules — un seul fichier avec :
  - État en mémoire : `notes` (tableau), `activeNoteId`, `searchQuery`, `activeTagFilters` (tableau des catégories actives dans les chips de filtre).
  - Persistance : `loadNotes()` / `saveNotes()` lisent et écrivent le tableau `notes` en JSON dans `localStorage` sous la clé `notes-app.notes`. `loadNotes()` normalise aussi les notes existantes sans champ `tags` (migration transparente : `tags: []` par défaut).
  - CRUD : `createNote()`, `deleteNote(id)`, `updateActiveNote()` (édition titre/contenu).
  - Catégories : `getAllTags()` (dérive la liste unique triée de toutes les catégories utilisées), `addTagToActiveNote()` / `removeTagFromActiveNote()` (mutent `note.tags`, sauvegarde immédiate sans debounce), `toggleTagFilter()` (active/désactive un chip de filtre).
  - Rendu : `renderNotesList()` (régénère aussi les chips de filtre via `renderTagFilterChips()`), `renderEditor()` (régénère aussi les chips de la note active via `renderTagEditor()`) régénèrent le DOM à partir de l'état ; aucun état n'est stocké dans le DOM lui-même.
  - Chaque note est un objet `{ id, title, content, tags, createdAt, updatedAt }` où `tags` est un tableau de chaînes.

## Conventions

- **Nommage** : `camelCase` pour les variables/fonctions JS, `kebab-case` pour les id/classes CSS et HTML.
- **Suffixe `El`** : les constantes qui référencent un élément DOM sont suffixées par `El` (ex. `notesListEl`).
- **Rendu par re-génération** : toute mutation de l'état (`notes`, `activeNoteId`, `searchQuery`) est suivie d'un appel à `renderNotesList()` et/ou `renderEditor()` plutôt que d'une modification manuelle du DOM.
- **Sauvegarde automatique** : la saisie dans le titre/contenu déclenche `scheduleSave()`, qui debounce l'écriture (300 ms) via `setTimeout` avant d'appeler `updateActiveNote()`. L'ajout/suppression d'une catégorie, en revanche, est une action discrète (Enter, clic sur `×`) et se sauvegarde immédiatement, sans debounce.
- **Identifiants** : générés côté client avec `generateId()` (horodatage + suffixe aléatoire en base36), pas d'UUID externe.
- **Dates** : formatées en français via `toLocaleDateString("fr-FR", ...)` dans `formatDate()`.
- **Catégories** : saisie libre (pas de liste prédéfinie), autocomplétion via `<datalist>` HTML natif alimentée par `getAllTags()`. Dédoublonnage par note insensible à la casse. Le filtrage par catégories combine plusieurs chips actifs en logique **ET** (une note doit avoir toutes les catégories sélectionnées).
- **Ajout de tag via `<form>`** : `#tag-input` est enveloppé dans `<form id="tag-form">` et écouté sur l'événement `submit` (pas `keydown`). La touche "Entrée" d'un champ texte dans un `<form>` déclenche nativement la soumission sur tous les navigateurs, y compris les claviers virtuels mobiles (contrairement à un listener `keydown` sur `key === "Enter"`, peu fiable sur mobile).
- **Couleurs des catégories** : chaque nom de tag est hashé (`getTagHue()`) en une teinte (0-360°) posée sur `--tag-hue` via `style.setProperty` sur le chip/badge. La couleur est donc déterministe (même tag = même couleur partout : éditeur, liste, filtre) sans registre de couleurs à maintenir. La saturation/luminosité restent fixes en CSS pour que toutes les teintes restent harmonieuses entre elles.
- **Pas de dépendances externes** : tout ajout de fonctionnalité doit rester en HTML/CSS/JS natif.
