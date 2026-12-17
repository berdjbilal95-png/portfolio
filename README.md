# Portfolio · Bilal Berdjeghloul · BTS SIO SISR

Portfolio professionnel d'administrateur systèmes & réseaux en formation (BTS SIO option SISR, INSTA Paris).

Site **statique multi-pages** (HTML / CSS / JavaScript, sans framework ni dépendance), hébergé sur Vercel.

## Pages

| URL | Contenu |
|---|---|
| `/` | Accueil : constellation réseau, présentation, schéma d'infrastructure animé, parcours, chiffres, FAQ |
| `/profil` | À propos : qui je suis, formation, objectifs, fiche d'identité, fiche de situation |
| `/competences` | Stack technique : compétences reliées à leurs preuves (missions, certifications) |
| `/e5` | Épreuve E5 : Support et mise à disposition de services informatiques |
| `/e6` | Épreuve E6 : Administration des systèmes et des réseaux |
| `/veille` | Veille technologique : la fibre optique en France |
| `/certifications` | 13 certifications avec visionneuse |

## Design et fluidité (principes d'interface d'Apple)

- **Direction éditoriale et lumineuse** : typographie système (SF Pro, Inter en secours) avec approche
  et interlignage adaptés à chaque taille, cartes arrondies, boutons en pilule, accent dégradé bleu → violet
- **Progression de lecture** sur les pages E5 / E6 : chaque mission peut être cochée, la progression est mémorisée
- **Transitions entre pages** (View Transitions) : la barre de navigation reste en place, seul le contenu change
- **Préchargement** (Speculation Rules) : la page visée est préparée au survol du lien, la navigation est instantanée
- **Animations en ressort** à amortissement critique (damping 1.0, response 0.4 s), sans rebond
- **Retour visuel dès l'appui** sur chaque élément cliquable
- **Filtres animés** : les cartes glissent jusqu'à leur nouvelle place
- **Visionneuse** qui se matérialise depuis la carte touchée et y retourne
- **Barre de navigation translucide**, fondu de bord au lieu d'un trait
- Respect de `prefers-reduced-motion`, `prefers-reduced-transparency` et `prefers-contrast`

## Sécurité

En-têtes HTTP définis dans `vercel.json` : Content-Security-Policy stricte (aucun script inline ;
seuls les règles de préchargement et un unique bloc de style identifié par son empreinte SHA-256 sont autorisés),
HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP.

## Structure

```
portfolio/
├── index.html, profil.html, competences.html, e5.html, e6.html,
│   veille.html, certifications.html, 404.html   ← pages GÉNÉRÉES
├── _build/
│   ├── layout.html     # gabarit commun (en-tête, menu, pied de page)
│   ├── pages.json      # titre, description et ordre des pages
│   ├── pages/*.html    # contenu propre à chaque page
│   └── build.ps1       # assemble les pages
├── css/style.css
├── js/data.js          # ⭐ contenu : missions, certifications, contact
├── js/main.js          # rendu et interactions
├── assets/             # images des certificats, image d'aperçu
├── docs/               # documents des missions (voir docs/LISEZMOI.md)
└── vercel.json         # configuration Vercel + en-têtes de sécurité
```

## Modifier le site

- **Missions, certifications, contact** : modifier `js/data.js` ; les cartes, compteurs et filtres se mettent à jour seuls.
  Les textes rédigés (FAQ et présentation de l'accueil, page À propos) sont dans `_build/pages/`.
- **Texte d'une page, menu ou pied de page** : modifier `_build/pages/<page>.html` ou `_build/layout.html`,
  puis régénérer les pages :

  ```powershell
  powershell -ExecutionPolicy Bypass -File _build\build.ps1
  ```

  Ne modifiez pas directement `index.html`, `e5.html`… : ils sont écrasés à chaque génération.

- ⚠️ Le petit bloc `<style>` du gabarit est autorisé par la CSP grâce à son empreinte SHA-256 (dans `vercel.json`).
  Si vous le modifiez, recalculez l'empreinte, sinon les transitions entre pages seront bloquées.

## Publier

```powershell
git add .
git commit -m "Description de la modification"
git push
```

Vercel redéploie automatiquement le site à chaque `git push`.
