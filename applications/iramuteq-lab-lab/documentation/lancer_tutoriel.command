#!/bin/bash
# Lance le tutoriel via un serveur HTTP local dans le navigateur par défaut.
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  python3 lancer_tutoriel.py
else
  echo "Python 3 est nécessaire pour lancer le tutoriel."
  read -r -p "Appuyez sur Entrée pour fermer la fenêtre..." inutile
fi
