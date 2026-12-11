# Logo LAMMA

Le symbole est la shadda du mot arabe لمّة, dessinée comme trois personnes côte à côte.
Tous les fichiers sont produits à partir de la géométrie exacte de la couverture du cahier des charges.

## Quel fichier utiliser ?

| Besoin | Fichier |
|---|---|
| Site React, page web | `svg/lamma-horizontal-couleur.svg` (déjà dans `frontend/src/assets`) |
| Word, PowerPoint, rapport | `png/lamma-horizontal-couleur.png` ou `png/lamma-vertical-couleur.png` |
| Impression, document PDF | `pdf/lamma-horizontal-couleur.pdf` |
| E-mails (le SVG n'est pas affiché par Gmail) | `png/lamma-horizontal-couleur-petit.png` |
| Photo de profil (réseaux sociaux) | `icones/icon-512.png` |
| Aperçu d'un lien partagé | `og-image.png` (1200 × 630) |
| Onglet du navigateur | `icones/favicon.ico` et `icones/favicon.svg` |
| Écran d'accueil iPhone / Android | `icones/apple-touch-icon.png`, `icones/icon-192.png`, `icones/icon-512.png`, `icones/icon-masquable-512.png` |

## Les trois formes et les trois couleurs

- **horizontal** : symbole à gauche du mot. Forme principale.
- **vertical** : symbole au-dessus du mot. Pour les pages d'accueil et les couvertures.
- **symbole** : le symbole seul, quand la place manque.

- **couleur** : symbole orange, texte encre. Sur fond clair (blanc, menthe pâle).
- **encre** : tout en encre. Impression en noir et blanc.
- **blanc** : tout en blanc. Sur fond sombre (encre, menthe) ou sur fond orange.

Chaque PNG existe en grand (2000 px de large, 1024 px pour le symbole) et en `-petit` (600 px, 256 px pour le symbole). Les PNG ont un fond transparent.

## Couleurs

| Nom | Code | Usage |
|---|---|---|
| Orange amère | `#F07A1E` | Symbole, actions principales |
| Encre | `#1F2A1A` | Mot « Lamma », titres et texte |
| Menthe | `#2F7D5B` | Confirmations, liens |
| Menthe pâle | `#EAF4EC` | Fonds |

## Règles simples

- Laisser autour du logo un espace vide au moins égal à la taille d'une tête du symbole.
- Ne pas déformer, pivoter ni changer les couleurs du logo.
- Ne pas placer le logo couleur sur un fond orange : utiliser la version blanche.
- Taille minimale : 24 px de haut pour le logo horizontal, 16 px pour le symbole.

## Régénérer les fichiers

Le script `source/generer-logo.mjs` recrée tous les SVG, PNG et ICO. Le texte « Lamma » est converti en tracés : les fichiers s'affichent correctement même sans la police Marhey installée. Les PDF sont créés à partir des SVG.
