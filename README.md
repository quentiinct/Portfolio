# quentincourtade.com

Le portfolio de Quentin Courtade : cybersécurité et logiciels.
Site statique en français (`/`) et en anglais (`/en`).

## Démarrer

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # chaînes, file d’attente des scènes, contenus, CSP
npm run typecheck
npm run lint
npm run build      # build Next.js, puis écriture de la CSP dans chaque page
npm start
```

Il faut Node.js 24 : les tests exécutent TypeScript directement.

## Modifier les textes

Tout est dans `src/content/` :

| Fichier | Contenu |
| --- | --- |
| `fr.ts`, `en.ts` | Les textes. Les deux langues ont la même structure, un test le vérifie. |
| `links.ts` | L'adresse mail et tous les liens. |
| `types.ts` | La forme des contenus. |

- **Montrer un write-up de plus** : son lien dans `WRITEUP_LINKS` et une entrée dans `writeups.chains`.
  Les autres sont derrière le lien vers le dépôt GitHub.
- **Certification obtenue** : passer `earned` à `true` et mettre à jour `status`. La clé est alors finie et prend la couleur du site.

## Changer l'apparence

- **La scène du premier écran** : un mot dans `src/lib/hero.ts`. `"blackhole"` est affiché, `"cryptex"`
  est prêt et gardé en réserve.
- **Les couleurs** : `--accent`, `--accent-pale` et `--dusk` dans `src/app/globals.css` pour la page,
  `src/lib/palette.ts` pour la 3D. Les deux vont ensemble.
- **Les images fixes** : `public/hero.webp` (premier écran sans 3D, et page 404), `og-fr.jpg` et `og-en.jpg`
  (aperçu d'un lien partagé) sont des captures de la page. À refaire si la scène, le titre ou les couleurs changent.
- **L'icône** : `public/favicon.svg`, et ses copies `favicon.ico`, `apple-touch-icon.png`, `icon-192.png` et `icon-512.png`.

## Organisation

```text
src/
├── app/              pages, polices, métadonnées, manifeste, 404, sitemap
├── components/       une section de la page par composant
│   ├── HeroScreen    le premier écran : la scène derrière le nom
│   ├── StageView     une fenêtre sur une scène 3D
│   ├── SmoothScroll  l'inertie du défilement (Lenis)
│   └── Glow          la lumière qui suit le pointeur, les fenêtres qui s'inclinent
├── content/          textes et liens
└── lib/
    ├── chain.ts      quels maillons tombent quand on en corrige un
    ├── turns.ts      dans quel ordre les scènes se préparent
    ├── palette.ts    les couleurs de la 3D
    └── scene/        la 3D (three.js)
        ├── client    côté page : lance le moteur, monte les scènes
        ├── engine    côté worker : un seul contexte WebGL pour tout le site
        ├── pipeline  anticrénelage, halo lumineux, fond transparent
        └── stages/   une scène par fichier
scripts/csp.mjs       CSP stricte, écrite après le build
tests/
```

**La 3D.** Un Web Worker dessine toutes les scènes avec un seul contexte WebGL, puis copie chaque image
dans le canvas de sa section. Les canvas défilent avec la page. Une scène n'est dessinée que lorsqu'elle est
visible, et sur une machine lente la définition baisse avant la fluidité. Si le navigateur n'a pas de WebGL
dans les workers, le même moteur tourne dans la page ; sans WebGL du tout, le site s'affiche avec `hero.webp`.

**Chacune son tour.** Préparer une scène occupe la carte graphique, assez pour se sentir dans un défilement.
`turns.ts` les fait passer une par une, la plus proche de l'écran d'abord, les autres pendant que le visiteur
lit le haut de la page.

**La page commande, la 3D obéit.** Les textes et les boutons sont en HTML. La chaîne et les clés se placent
sur des repères laissés par la page (`data-mark`, `data-end`, `data-key`). Quand une scène change de
disposition avec la taille de l'écran, le CSS utilise le même seuil et le dit en commentaire.

**La sécurité.** Aucun cookie, aucun traqueur, aucune requête vers un autre domaine.
`scripts/csp.mjs` calcule l'empreinte de chaque script en ligne : un script injecté ne s'exécute pas.
Les autres en-têtes sont dans `next.config.ts`. `public/.well-known/security.txt` expire le
1er décembre 2027.

Le système visuel est décrit dans [DESIGN.md](DESIGN.md).

## Déploiement

Vercel publie la branche `main`.

## Crédits

Polices, toutes sous licence SIL OFL : [Gloock](https://fonts.google.com/specimen/Gloock),
[Mona Sans](https://github.com/github/mona-sans) et [Martian Mono](https://github.com/evilmartians/mono).
