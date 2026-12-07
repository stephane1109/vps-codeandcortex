# Documentation pédagogique : CHD et AFC

`index.html` contient le tutoriel interactif et toutes ses fonctions. Le logo Zoom de l'étape 3 ouvre directement la vidéo de Julien Barnier **dans la même boîte de dialogue**, sans charger de page HTML intermédiaire.

## Lire la vidéo dans le Zoom depuis un ordinateur

YouTube exige un en-tête HTTP Referer pour son lecteur intégré ; celui-ci manque parfois si l'on ouvre `index.html` directement via `file://`.

Sur Mac, téléchargez tous les fichiers ensemble, puis ouvrez `lancer_tutoriel.command`. Vous pouvez aussi exécuter `python3 lancer_tutoriel.py` dans le dossier. Un petit serveur HTTP local ouvre le tutoriel dans votre navigateur, sans déploiement. Cliquez ensuite sur le Zoom de l'étape 3.

**N'ouvrez pas directement `index.html` si vous voulez lire YouTube dans la bulle.**

La lecture reste soumise aux conditions de YouTube et aux réglages de votre navigateur. Vidéo source : https://www.youtube.com/watch?v=T9r8T5WZYHY

## Publication sur le VPS

Dans Coolify, publiez ce dossier `/applications/iramuteq-lab-lab/documentation` comme site statique. La page d'accueil est `index.html`. Le lecteur YouTube intégré recevra alors l'adresse d'origine HTTPS du site.

`video-julien-barnier.html` est une ancienne page distincte conservée pour compatibilité, mais elle n'est plus utilisée par le Zoom de l'étape 3.
