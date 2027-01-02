PROTECTION ANTI-DOUBLE SIGNATURE — TEAM RDM

Cette version ajoute un identifiant d'appareil aléatoire de première partie,
conservé dans localStorage et dans un cookie du site. Il ne s'agit pas d'une
empreinte matérielle : le site ne collecte pas de caractéristiques cachées
du téléphone ou de l'ordinateur.

FONCTIONNEMENT
- Firebase Authentication crée/conserve une identité anonyme.
- Le navigateur reçoit un identifiant aléatoire persistant.
- Firestore crée un verrou permanent dans deviceLocks/{identifiant}.
- Les règles Firestore interdisent à un autre compte de revendiquer ce verrou.
- La création du commentaire exige que le verrou appartienne au compte connecté.
- Les documents de verrouillage et les commentaires ne peuvent pas être modifiés
  ou supprimés par le client.

CONFIGURATION OBLIGATOIRE
1. Ouvrir https://console.firebase.google.com/ et sélectionner team-rdm-site.
2. Authentication → Sign-in method → activer Anonymous (Anonyme).
3. Firestore Database → Rules.
4. Remplacer les règles par le contenu de firestore-rules.txt puis cliquer Publier.
5. Publier les fichiers du projet sur GitHub Pages.

LIMITES IMPORTANTES
- L'identifiant permet de reconnaître le même navigateur/appareil tant que ses
  données du site (cookie/localStorage) sont conservées.
- Si la personne efface les données du site, utilise un autre navigateur, un
  profil privé ou un autre appareil, un nouvel identifiant peut être créé.
- Il n'est pas possible de garantir une reconnaissance physique fiable d'un
  appareil depuis un simple site web sans authentification durable ou service
  spécialisé. Cette version n'utilise pas de fingerprinting intrusif.
- Les anciens commentaires publiés avant l'installation ne sont pas reliés à
  un verrou d'appareil.
- Après publication, faites un test avec un appareil/navigateur n'ayant jamais
  signé. Un compte déjà verrouillé sera bloqué même si la page est rechargée.
