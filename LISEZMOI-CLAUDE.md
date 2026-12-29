# renokito.com — dépôt du site

Ce dépôt est **le site en ligne**. Chaque push sur `main` est publié automatiquement par Hostinger sur https://renokito.com.

- Fichiers statiques (HTML/CSS/JS) et PHP, sans étape de build.
- `_prive/` : code serveur et produits vendus. Interdit au public par `_prive/.htaccess` : ne jamais supprimer ce fichier.
- **Secrets et données hors du dépôt** : `~/renokito/config.php` (clés) et `~/renokito/data/` (inscriptions, comparaisons) sur le serveur. Ne jamais les copier ici.
- Les devis envoyés par les visiteurs sont supprimés après analyse : ne jamais les conserver.
- Règles et objectifs du projet : `projets/Renokito.md` dans le dépôt Lucmams/agenda-claude.
- `app/` : suivi de chantier en ligne (bêta). `modele.js` = données et calculs, `excel.js` = import et export du kit, `exemple.js` = chantier d'exemple, `messages.js` = les 11 messages repris des kits Excel (si un kit change, changer aussi ce fichier), `app.js` = affichage. Tout reste dans le navigateur (IndexedDB) : aucun envoi au serveur. Après une modification, augmenter `?v=` dans `app/index.html`. Le comparateur transmet le devis choisi par `localStorage` (`rk-devis-choisi`). Cahier des charges : `projets/Renokito-logiciel.md` dans agenda-claude.
- Comparateur : `ch/comparateur.html` et `fr/comparateur.html` utilisent le même moteur (`_prive/rk-comp.php`, règles par pays dans `rkc_country`) et le même script (`assets/comparateur.js`, augmenter `?v=` dans les 2 pages). Pass projet : un lien Stripe par pays dans `rk-comp-config.php` (Suisse CHF 14, France 14 €). Le prix est aussi écrit dans `comparateur.html` et `kit-chantier.html` de chaque pays.
- `app/sw.js` : usage hors connexion. Il lit lui-même la liste des fichiers dans `app/index.html` : il suffit d'augmenter `?v=` comme d'habitude, sans toucher à `sw.js`. Les étapes du planning préparé à partir des lots sont dans `modele.js` (`ETAPES`) ; aucune durée n'est devinée.

- `us/app/` : le même suivi de chantier en anglais pour les États-Unis. `modele.js`, `excel.js`, `app.js` et `sw.js` y sont **générés** à partir de `app/` : ne pas les modifier à la main. Après tout changement dans `app/`, lancer `node outils/app-us.cjs` (il s'arrête si un texte n'est pas traduit dans `outils/app-us-textes.cjs`), puis augmenter `?v=` dans `us/app/index.html` ; `--verifie` dit si tout est à jour. `index.html`, `exemple.js`, `messages.js` et `manifest.webmanifest` s'écrivent à la main ; le style vient de `app/app.css`. Les valeurs enregistrées sont en anglais, comme dans le kit États-Unis, et la mémoire du navigateur est séparée (`renokito-project-us`).
