# Documentation pédagogique : CHD et AFC

Le dossier contient une documentation HTML autonome sur la classification descendante hiérarchique avec IRaMuTeQ.

`index.html` : tutoriel interactif et zooms pédagogiques. Le bouton Zoom de l'étape 3 ouvre la page vidéo interne.

`video-julien-barnier.html` : lecteur de la vidéo de Julien Barnier (Tuto Mate-SHS, CHD avec rainette), avec bouton d'ouverture directe sur YouTube si l'intégration est indisponible.

Vidéo : https://www.youtube.com/watch?v=T9r8T5WZYHY

## Publication

Ce dépôt GitHub stocke les sources, mais ne les publie pas automatiquement sur votre domaine. Pour l'affichage depuis le VPS, créez dans Coolify une application **statique** utilisant la branche `main` et le répertoire `/applications/iramuteq-lab-lab/documentation` comme racine de construction. Son `index.html` sera la page d'accueil. Les deux fichiers doivent rester côte à côte.

Dans WordPress, vous pouvez également intégrer l'URL HTTPS de ce document via un `iframe` dans un bloc HTML personnalisé.

## Lecture vidéo

Le lecteur YouTube intégré peut être bloqué par YouTube ou le navigateur, notamment si le tutoriel est ouvert en `file://`. La page vidéo affiche donc un aperçu et maintient un lien vers la vidéo originale. **Ce dispositif ne contourne pas les restrictions d'intégration de YouTube.**
