LIVRE D'OR TEAM RDM — FONCTIONNEMENT

- Les commentaires ne sont pas écrits en dur dans le site.
- Un visiteur saisit son pseudo et son message dans le formulaire.
- À l'envoi, le message est enregistré dans Firebase Firestore, collection "comments".
- Le livre se met à jour automatiquement pour tous les visiteurs grâce à l'écoute en temps réel.
- Chaque commentaire est rendu comme une page parchemin dans le carnet bleu TEAM RDM.
- Si aucun commentaire n'est enregistré, le livre affiche un message invitant le premier visiteur à écrire.

IMPORTANT — ANCIENS MESSAGES
Les anciens messages qui apparaissent encore peuvent déjà être enregistrés dans Firebase.
Ils ne sont pas des exemples codés dans le site. Pour repartir de zéro, ouvrez Firebase Console
> projet team-rdm-site > Firestore Database > collection comments, puis supprimez uniquement
les anciens documents de démonstration. Ne supprimez pas les autres collections.
Les nouveaux messages des visiteurs seront ensuite enregistrés normalement.

Le site doit être publié avec firebase-config.js et les règles Firestore du fichier firestore-rules.txt.
