# Portfolio · Bilal Berdjeghloul · BTS SIO SISR

Portfolio professionnel d'administrateur systèmes & réseaux en formation (BTS SIO option SISR, INSTA Paris).

Site **100 % statique** (HTML / CSS / JavaScript, sans framework ni dépendance) : rapide, sans build, hébergé sur Vercel.

## Fonctionnalités

- Séquence de démarrage façon routeur Cisco (une fois par session, passable, désactivée si l'utilisateur réduit les animations)
- Topologie réseau animée en fond (canvas, mise en pause hors écran pour économiser la batterie)
- Terminal d'accueil animé : `whoami`, `show ip interface brief`, `ping`
- **Console interactive** : `help`, `ls`, `open E5-03`, `show vlan`, `show run`, `traceroute`, complétion `Tab`, historique `↑ ↓`
- Compétences **prouvées** : chaque compétence renvoie à la mission ou à la certification qui la justifie
- Missions E5 / E6 filtrables, fiche de situation, documents téléchargeables
- 13 certifications avec visionneuse (navigation au clavier ← →)
- Accessible (navigation clavier, `prefers-reduced-motion`, contrastes), responsive mobile, imprimable
- **En-têtes de sécurité HTTP** (`vercel.json`) : Content-Security-Policy stricte, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy
- Page 404 personnalisée et image d'aperçu pour les réseaux sociaux

## Structure

```
portfolio/
├── index.html          # Page principale
├── 404.html            # Page d'erreur
├── css/style.css       # Thème "NOC console"
├── js/data.js          # ⭐ TOUT le contenu (missions, certifs, contact) : c'est ici qu'on modifie
├── js/main.js          # Rendu et interactions
├── assets/certs/       # Images des certificats
├── assets/img/         # Image d'aperçu (Open Graph)
├── docs/               # Documents des missions (voir docs/LISEZMOI.md)
├── favicon.svg
├── robots.txt
└── vercel.json         # Configuration Vercel + en-têtes de sécurité
```

## Mettre à jour le contenu

Tout se passe dans **`js/data.js`** :

- **Ajouter une mission** : copier un bloc de `projects` et changer `id`, `exam` (`"e5"` ou `"e6"`), `category`, `title`, `summary`, `tags`, `docs`.
- **Ajouter une certification** : déposer l'image dans `assets/certs/` puis ajouter une entrée dans `certifications`.
- **Contact** : remplir `contact.email`, `contact.linkedin`, `contact.github` (la section Contact apparaît dès qu'un champ est rempli).
- **Documents** : voir [`docs/LISEZMOI.md`](docs/LISEZMOI.md).

Chaque `git push` sur la branche `main` redéploie automatiquement le site sur Vercel.

## Tester en local

Le site doit être servi en HTTP (pas en double-cliquant sur le fichier) :

```powershell
# Avec Python
python -m http.server 8080
# ou avec Node.js
npx serve .
```

Puis ouvrir http://localhost:8080
