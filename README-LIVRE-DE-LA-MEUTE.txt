ANTI-DOUBLE MESSAGE — LIVRE DE LA MEUTE RDM

Le formulaire autorise désormais une seule signature par identité Firebase anonyme.
Le verrouillage est appliqué côté Firestore : chaque utilisateur écrit dans
comments/{uid}, et les règles interdisent la création d'un deuxième document
pour ce même UID ainsi que toute modification/suppression de la signature.

ÉTAPES OBLIGATOIRES DANS FIREBASE
1. Ouvrir Firebase Console : https://console.firebase.google.com/
2. Sélectionner le projet team-rdm-site.
3. Aller dans Authentication → Sign-in method.
4. Activer « Anonymous » (Anonyme), puis enregistrer.
5. Aller dans Firestore Database → Rules.
6. Remplacer les règles de la collection comments par le contenu de
   firestore-rules.txt (conserver les autres règles du fichier si elles ont
   été modifiées depuis cette archive), puis publier.
7. Publier les fichiers du site à la racine du dépôt GitHub Pages.
8. Tester en navigation normale, puis recharger la page.

À SAVOIR
- Le blocage s'applique aux nouvelles signatures après installation.
- Les anciens commentaires n'ont pas d'identifiant d'auteur Firebase associé :
  ils restent visibles, mais ne peuvent pas être rétroactivement rattachés à
  une identité pour bloquer leur auteur.
- L'identité anonyme est conservée dans le stockage du navigateur. Si une
  personne efface les données du navigateur ou utilise un autre navigateur/
  appareil, Firebase peut créer une nouvelle identité. Pour une identification
  durable entre appareils, il faudrait un compte utilisateur vérifié.
- Ne publiez pas les règles Firestore sans activer d'abord l'authentification
  anonyme, sinon les nouveaux envois seront refusés.
