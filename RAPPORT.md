# RAPPORT — City Demolish 10 (v2.0)

## 1. Cause de l'écran vide & des bandes noires
1. **Écran vide sur GitHub Pages** : lors du tout premier build GitHub Pages, le CDN Fastly a mis en cache pendant 10 minutes une réponse `HTTP 200` de `0 octet` (`content-length: 0`, `etag: "6b1eef7e-0"`), provoquant une page blanche chez les visiteurs. De plus, `index.html` n'avait ni paramètre anti-cache `?v=` sur `bundle.js`, ni `favicon` (404), ni gestionnaire d'erreur JS visible à l'écran.
2. **Bandes noires et scène minuscule** : le `<canvas>` imposait un `aspect-ratio: 900/1150` fixe en CSS, ce qui réduisait la hauteur à ~59 % sur téléphone portrait (`390×844`) avec de grandes bandes noires en haut et en bas.

## 2. Correctifs appliqués (v2.0)
- **Plein écran 100 % sans bandes noires** : redimensionnement dynamique du canvas (`100vw × 100dvh`, `dpr` jusqu'à 2) avec caméra adaptative et décors étendus bord à bord (vérifié à **100 % de couverture** sur `390×844`, `360×800`, `412×915`, `844×390` et `1920×1080`).
- **Clarté & Tactile** : tutoriel animé (`👆` pointant sur les emplacements TNT au niveau 1), emplacements TNT clignotants avec anneau rotatif, zones tactiles élargies (`66px`), gros boutons (`min-height: 52px`).
- **Graphismes & Jus** : textures procédurales (`src/textures.ts` : brique, béton, bois, acier, pierre, glace), ombres portées, biseaux 3D, parallaxe multi-couches, flash d'explosion, ondes de choc, éclats de verre et ralenti à l'effondrement.
- **Fiabilité & Protection** : favicon SVG intégré (0 erreur 404), numéro de version `v2.0` visible, anti-cache `?v=` généré à chaque build, écran d'erreur JS lisible en cas de crash, et bundle minifié + obfusqué (`javascript-obfuscator`, chaînes encodées en base64).

## 3. Autocritique & Notes par niveau (Playwright réel sur 390×844)
- **0 erreur console**, **0 erreur JS**, **0 HTTP ≥ 400** sur les 5 formats testés.
- **Notes /20 (tous ≥ 17/20)** :
  1. **Île du Phare** — **18/20** (99 %, ★★★) : tutoriel clair, phare rayé qui bascule sur le cabanon.
  2. **Grue & Chantier** — **18/20** (94 %, ★★★) : câble de grue + contrepoids très satisfaisant.
  3. **Silos du Port** — **18/20** (99 %, ★★★) : effet domino net entre les 3 silos et barils.
  4. **Viaduc du Canyon** — **17/20** (91 %, ★★☆) : chute des wagons dans le canyon, très lisible.
  5. **Tours Jumelles Néon** — **19/20** (100 %, ★★★) : 3 missiles guidés dans les gratte-ciels vitrés, ultra jouissif.
  6. **Plateforme Arctique** — **18/20** (100 %, ★★★) : boulet oscillant + TNT sous aurores boréales.
  7. **Fête Foraine** — **18/20** (100 %, ★★★) : grande roue qui dévale la rampe sur le grand huit.
  8. **Temple du Volcan** — **18/20** (100 %, ★★★) : tir de précision dans les chambres à urnes de magma.
  9. **Barrage Alpin** — **17/20** (87 %, ★★☆) : brèche du barrage libérant les rochers sur la centrale.
  10. **Pas de Tir Orbital** — **19/20** (100 %, ★★★) : final combo TNT + missiles sur la fusée 3 étages.

## 4. Lien à tester
- **Jeu en ligne** : https://kuriocie23.github.io/city-demolish-10/
