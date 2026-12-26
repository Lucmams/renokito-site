# renokito.com — dépôt du site

Ce dépôt est **le site en ligne**. Chaque push sur `main` est publié automatiquement par Hostinger sur https://renokito.com.

- Fichiers statiques (HTML/CSS/JS) et PHP, sans étape de build.
- `_prive/` : code serveur et produits vendus. Interdit au public par `_prive/.htaccess` : ne jamais supprimer ce fichier.
- **Secrets et données hors du dépôt** : `~/renokito/config.php` (clés) et `~/renokito/data/` (inscriptions, comparaisons) sur le serveur. Ne jamais les copier ici.
- Les devis envoyés par les visiteurs sont supprimés après analyse : ne jamais les conserver.
- Règles et objectifs du projet : `projets/Renokito.md` dans le dépôt Lucmams/agenda-claude.
- `app/` : suivi de chantier en ligne (bêta). `modele.js` = données et calculs, `excel.js` = import et export du kit, `exemple.js` = chantier d'exemple, `messages.js` = les 11 messages repris des kits Excel (si un kit change, changer aussi ce fichier), `app.js` = affichage. Tout reste dans le navigateur (IndexedDB) : aucun envoi au serveur. Après une modification, augmenter `?v=` dans `app/index.html`. Le comparateur transmet le devis choisi par `localStorage` (`rk-devis-choisi`). Cahier des charges : `projets/Renokito-logiciel.md` dans agenda-claude.
