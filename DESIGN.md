# Système visuel : le crépuscule

## L'idée

Un trou noir ouvre la page : il attire l'œil, courbe la lumière et le nom quand on défile. La suite parle du
métier avec des objets : une chaîne qu'on peut scier, des clés, un trou de serrure. Autour d'eux, le
**guilloché**, ce tissage de lignes gravé sur les billets et les certificats parce qu'il est difficile à copier.

Le fond est noir pour une raison : le métal et la lumière n'existent que par contraste.

## Couleurs

Définies dans `src/app/globals.css` pour la page et dans `src/lib/palette.ts` pour la 3D.

| Jeton | Valeur | Sens |
| --- | --- | --- |
| `--void` | `#07080d` | Le fond. Chaque section y ajoute sa propre lueur. |
| `--text` / `--soft` | `#f3ead9` / `#aaa6b4` | Ivoire pour lire, gris mauve pour accompagner |
| `--accent` | `#ff6ba8` | Ce qui se souligne, ce qui est acquis |
| `--dusk` | violet `#7433e0` → `#b8258f` → rouge `#dc3150` | Ce sur quoi on appuie. Toujours avec du texte blanc. |
| `--ember` | `#ff5347` | Le danger : l'attaque passe |
| `--ice` | `#a9d8ff` | La sûreté : c'est corrigé, ou en cours |

`--ember` et `--ice` ne suivent pas la palette : dans les write-ups, l'histoire se lit dans ces deux couleurs,
braise tant que l'attaque passe, glace une fois corrigé. Tous les textes dépassent 4,5:1.

## Typographie

- **Gloock**, haute et très contrastée, pour les noms et les titres.
  Elle paraît petite à corps égal : `--fit` la compense, sauf dans le hero où la taille est réglée à part.
- **Mona Sans** pour tout ce qui se lit.
- **Martian Mono**, étroite, uniquement pour ce qui se tape dans un terminal.

## Les scènes

| Section | Scène | Ce qu'elle dit |
| --- | --- | --- |
| Hero | Trou noir | Il courbe la lumière et le nom ; un clic déclenche une éruption |
| Write-ups | Chaîne physique | Sciez un maillon, la suite tombe |
| Logiciels | Icônes en voxels | La plume écrit, les ciseaux coupent |
| Parcours | Clés | Finie si le diplôme est acquis, encore à la taille sinon |
| Contact | Trou de serrure | La lumière suit le visiteur, et jaillit quand il copie l’adresse |

Derrière toute la page, un ciel d'étoiles en deux couches (`Stars.tsx`, dessiné par `scripts/stars.mjs`) :
les plus proches défilent plus vite. Le premier écran a ses propres étoiles, que le trou noir courbe.

Un grain de pellicule très léger (`Grain.tsx`) donne de la matière aux fonds, et à eux seuls : les textes, les
boutons, les captures et les objets 3D restent nets.

Le **cryptex** (`stages/cryptexStage.ts`) est une seconde scène d'ouverture, terminée et gardée en réserve.

## Mouvement

- Le scroll et le pointeur mènent. Une scène visible respire, elle ne s'agite pas.
- Une seule courbe d'arrivée, `cubic-bezier(0.16, 1, 0.3, 1)` : rapide au départ, longue à se poser.
- Les gestes passent par des ressorts ou une simulation : ils peuvent toujours être interrompus.
- Les objets ont un poids, mais ne rebondissent pas : la chaîne tombe, puis se pose.
- Les apparitions de texte sont des animations CSS liées au scroll. Là où elles ne sont pas prises en
  charge, tout est simplement déjà en place.
- `prefers-reduced-motion` : pas d'inertie, et les scènes sont des images fixes qui changent d'état sans glisser.

## Mise en page

- Une seule marge, `--gutter`, pour le menu, les titres, les scènes et le pied de page. Au-delà de `--page`
  (110 rem), c'est elle qui absorbe la largeur.
- Le premier écran change de disposition selon ses proportions (9/10), les autres sections selon leur largeur (64 rem).
- Sur un téléphone court, le premier écran garde au moins 42 rem, et la scène avec lui : le trou noir reste sous les
  boutons. Couché (moins de 27 rem de haut), le texte se resserre pour que les deux boutons soient visibles.
- Une capture de logiciel n'est jamais plus haute que l'écran.
- Les effets de survol sont réservés aux appareils qui survolent (`hover: hover`).

## Règles

- Le HTML dit tout, la 3D l'illustre. Aucune information ne vit seulement dans un canvas.
- Un état ne passe jamais par la couleur seule.
- Une clé inachevée veut dire « en cours », pas « à tel pourcentage ».
- Cibles tactiles d'au moins 44 px.
