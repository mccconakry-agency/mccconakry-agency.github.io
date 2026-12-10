# Carte Vivante — cartes de visite digitales McCANN Conakry

Guide d'administration de la plateforme, pour les administrateurs et pour Claude.
Ce dépôt est **public** : n'y mettez jamais de mot de passe, de clé secrète ni de données personnelles d'un collègue.

## Ce que c'est

- **L'appli** (`app/`) : chaque collègue l'installe sur son téléphone (PWA, pas de store) depuis
  https://mccconakry-agency.github.io/app/. Il remplit « Mon profil » une fois ; tout reste sur son téléphone.
  L'appli affiche 3 QR codes : **Contact** (fiche vCard, marche sans internet), **Ma carte** (lien vers la carte en ligne)
  et **Présentation agence**.
- **La carte en ligne** (`index.html` + `carte.js`) : ce que voit la personne qui scanne « Ma carte ».
  Aucune donnée n'est stockée sur le site : toutes les infos voyagent **dans le lien**, après `#1~`.
- **La présentation agence** (`presentation.html`) : fond noir, emblème Truth Well Told en filigrane,
  2 onglets — Vidéo (`video/mccann-conakry-film-2026.mp4`) et Présentation web (`presentation-detaillee/`).
- **Les photos** : chaque collègue change sa photo depuis « Mon profil » ; elle part sur Cloudinary
  (compte gratuit, cloud `ztw05e17`, preset non signé `cartes_mccann`, dossier « cartes »).
  Secours : `photos/prenom-nom.jpg` déposé par un administrateur.

## Fichiers à connaître

| Fichier | Rôle |
|---|---|
| `agence.js` | **Infos de l'agence communes à tout** : site, e-mail de contact, adresse + lien Google Maps, film, présentation web, Cloudinary. Une modification ici met à jour toutes les cartes. |
| `app/app.js`, `app/index.html` | L'appli (profil, QR, carnet, partage, envoi de photo). |
| `app/sw.js` | Cache hors ligne de l'appli. Constante `VERSION`. |
| `carte.js`, `index.html` | Carte en ligne côté interlocuteur. |
| `presentation.html` | Page « Présentation agence ». |
| `presentation-detaillee/` | Présentation web (index.html + media/). Bouton Partager dans l'en-tête. |
| `app/config.js` | Valeurs par défaut du profil (vides). |

## Règles à respecter à chaque modification

1. **Versions** : après toute modification d'un fichier JS ou HTML, incrémenter son `?v=N` là où il est appelé
   (`index.html`, `presentation.html`, `app/index.html`) **et** la `VERSION` de `app/sw.js`.
   Sinon les téléphones gardent l'ancienne version. Les collègues voient la nouvelle version en fermant puis rouvrant l'appli.
2. **Ordre des champs du lien** : `KEYS` (carte.js) et `CARD_KEYS` (app/app.js) doivent rester identiques et
   **ne jamais être réordonnés ni raccourcis** — seulement complétés à la fin. Sinon les cartes déjà partagées s'affichent mal.
   Un champ retiré garde sa place, vidé (ex. `portfolio`, `motsFR`, `site`, `lieu`).
3. **Charte McCANN** : noir et blanc, polices McCANN Headline (titres) et Inter (texte), logo officiel blanc ou noir,
   TRUTH WELL TOLD™ en blanc. Boutons et onglets dans le style de www.mccann-afrique.com (étiquettes carrées, petites capitales espacées).
4. **Tester avant de publier**, à la taille d'un téléphone (375 × 740) : carte avec et sans téléphone, appli, présentation.
5. Ne pas publier de page de démonstration ni de fichiers de travail.

## Publier une modification

Pages GitHub : branche `main`, racine. Le site se met à jour 1 à 2 minutes après l'envoi.

- **Par le site GitHub** (sans outil) : https://github.com/mccconakry-agency/mccconakry-agency.github.io/upload/main —
  glisser les fichiers modifiés **en gardant leurs dossiers** (ex. le dossier `app` avec seulement les fichiers changés),
  écrire un message, « Commit changes ». Limites : 25 Mo par fichier, 100 fichiers par envoi (un seul glisser-déposer).
  Un seul petit fichier (ex. `agence.js`) peut aussi se modifier directement avec le crayon de GitHub.
- **Avec git** : cloner le dépôt, modifier, `git push` sur `main`.

Vérifier ensuite en ligne que chaque fichier publié est bien la nouvelle version.

## Tâches d'administration courantes

- **Changer une info de l'agence** (adresse, e-mail, site, film) : `agence.js`, puis incrémenter `agence.js?v=` dans
  `index.html`, `presentation.html`, `app/index.html` et la `VERSION` de `app/sw.js`.
- **Remplacer le film** : déposer le nouveau MP4 (≤ 25 Mo, 720p conseillé) dans `video/` et mettre à jour `film` dans `agence.js`.
- **Ajouter un collègue** : rien à faire côté site. Lui envoyer le lien de l'appli et le guide d'installation PDF.
- **Photo qui ne s'affiche pas** : vérifier dans l'appli le message sous la photo (« Photo en ligne ✓ »), sinon le compte Cloudinary.

## Comptes

Deux comptes d'entreprise, partagés entre les administrateurs (l'administrateur principal et le référent IT) :

- **GitHub** `mccconakry-agency` : propriétaire du dépôt et du site.
- **Cloudinary** `ztw05e17` : hébergement des photos (offre gratuite). On s'y connecte avec **« Log in with GitHub »**,
  donc avec le compte GitHub ci-dessus : un seul accès à garder pour les deux.

**Connexion** : le compte GitHub n'a pas de mot de passe ; on s'y connecte avec **« Continue with Google »**, via le compte
Google de l'agence relié à GitHub. Avoir accès à ce compte Google = avoir accès à GitHub **et** à Cloudinary.
Les identifiants ne sont jamais écrits ici ni envoyés par message : ils se partagent de vive voix ou dans un gestionnaire
de mots de passe (coffre partagé), avec les codes de récupération si la double authentification est activée.
Le guide d'installation (InDesign + PDF) n'est pas dans ce dépôt : il est dans le dossier de travail de l'agence.
