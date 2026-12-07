#!/usr/bin/env python3
# Lance le tutoriel sur un serveur HTTP local afin de permettre l'intégration YouTube.

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
import webbrowser


def demarrer_tutoriel():
    """Démarre le serveur local puis ouvre le tutoriel dans le navigateur."""
    dossier = Path(__file__).resolve().parent
    gestionnaire = partial(SimpleHTTPRequestHandler, directory=str(dossier))
    with ThreadingHTTPServer(("127.0.0.1", 0), gestionnaire) as serveur:
        port = serveur.server_port
        adresse = f"http://127.0.0.1:{port}/index.html"
        print(f"Tutoriel CHD : {adresse}", flush=True)
        print("La vidéo de Julien Barnier se lit dans le Zoom de l'étape 3.", flush=True)
        print("Pour fermer le serveur, utilisez Ctrl+C dans cette fenêtre.", flush=True)
        webbrowser.open(adresse, new=2)
        try:
            serveur.serve_forever()
        except KeyboardInterrupt:
            print("Arrêt du tutoriel.")


if __name__ == "__main__":
    demarrer_tutoriel()
