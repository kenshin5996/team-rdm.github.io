LIVRE DE LA MEUTE TEAM RDM — VERSION CORRIGÉE

- Le fond du vrai livre ouvert est fourni dans assets/rdm-open-book-bg.png.
- Les commentaires Firestore sont affichés sur les pages du livre.
- Deux commentaires maximum sont affichés par double-page.
- Les boutons Page précédente / Page suivante permettent de tourner les pages.
- Le formulaire continue d'enregistrer les messages dans Firestore, collection comments.

PUBLICATION
1. Décompressez l'archive et envoyez TOUT son contenu à la racine du dépôt GitHub Pages.
2. Vérifiez que le fichier assets/rdm-open-book-bg.png est bien publié à cette adresse :
   https://kenshin5996.github.io/team-rdm.github.io/assets/rdm-open-book-bg.png
3. Vérifiez que index.html, style.css, script.js et le dossier assets sont tous à jour.
4. Faites Ctrl+Shift+R pour vider le cache.
5. Si les commentaires ne se chargent pas, vérifiez les règles Firestore dans firestore-rules.txt.

Important : la configuration Firebase existante est conservée. Ne remplacez pas firebase-config.js par un fichier vide.
