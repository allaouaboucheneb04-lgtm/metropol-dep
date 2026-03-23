Métropole DEP - version Firebase complète

CONTENU
- index.html : boutique publique
- admin.html : espace admin Firebase
- firebase-config.js : configuration Firebase à remplir
- app.js : boutique + panier + enregistrement des commandes
- admin-firebase.js : connexion admin + produits + inventaire + commandes
- firestore.rules : règles Firestore prêtes à coller

CE QUE CETTE VERSION FAIT
- inventaire synchronisé en ligne avec Firestore
- compte admin avec Firebase Auth (email / mot de passe)
- ajout / modification / suppression des produits
- stock visible sur le site en temps réel
- commandes enregistrées dans la collection orders
- tableau admin pour voir les commandes reçues
- bouton email conservé pour ouvrir un mail au besoin

IMPORTANT
Cette version est prête côté code, mais vous devez encore brancher votre projet Firebase.
Sans votre vraie configuration Firebase, le site ne pourra pas se connecter.

ETAPES RAPIDES
1) Créer un projet Firebase
2) Activer Authentication > Email/Password
3) Créer Firestore Database
4) Copier votre configuration web Firebase dans firebase-config.js
5) Coller le contenu de firestore.rules dans Firestore Rules
6) Ouvrir admin.html
7) Entrer votre email admin + mot de passe
8) Cliquer sur "Créer le premier admin"
9) Ensuite vous pourrez vous connecter et gérer les produits

COLLECTIONS UTILISÉES
- products
- orders
- admins

REMARQUES
- le premier admin se crée depuis le bouton de la page admin
- après création, un document admins/{uid} est créé automatiquement
- quelques produits par défaut sont ajoutés automatiquement si la collection products est vide
- l’email de commande actuel est : contact@metropoledep.com
  remplacez-le dans firebase-config.js par votre vrai email

HEBERGEMENT CONSEILLÉ
- Firebase Hosting
- GitHub Pages (possible si votre configuration Firebase est correcte)
