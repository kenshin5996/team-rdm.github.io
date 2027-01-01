LIVRE DE LA MEUTE RDM

Le livre ouvert est intégré à la page d'accueil et accessible depuis le menu « Livre de la Meute ».
Les visiteurs peuvent saisir leur pseudo et leur message. Les commentaires sont enregistrés dans Firebase Firestore, collection comments, puis affichés automatiquement sur les pages du livre.

Important : pour que l'envoi fonctionne en ligne, conservez firebase-config.js et configurez les règles Firestore pour autoriser la lecture et la création de documents dans la collection comments. Le fichier firestore-rules.txt présent dans le pack contient les règles de référence.
