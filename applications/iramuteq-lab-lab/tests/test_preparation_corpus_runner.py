"""Test d'intégration : obtenir la synthèse avant toute classification."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path


RACINE = Path(__file__).resolve().parents[1]


class TestSyntheseCorpusR(unittest.TestCase):
    @unittest.skipUnless(shutil.which("Rscript"), "Rscript n'est pas installé")
    def test_preparation_fournit_les_indicateurs_sans_chd(self) -> None:
        source = RACINE / "docker" / "smoke-corpus.txt"
        configuration_source = RACINE / "docker" / "smoke-chd-config.json"
        configuration = json.loads(configuration_source.read_text(encoding="utf-8"))
        configuration["iramuteq_max_formes"] = 1

        with tempfile.TemporaryDirectory(prefix="iramuteq-preflight-r-") as temp:
            racine_test = Path(temp)
            corpus = racine_test / "input.txt"
            corpus.write_bytes(source.read_bytes())
            config = racine_test / "config.json"
            config.write_text(json.dumps(configuration), encoding="utf-8")
            dossier_export = racine_test / "exports"
            dossier_export.mkdir()
            resultat = racine_test / "results.json"
            statut = racine_test / "status.json"
            commande = [
                "Rscript",
                str(RACINE / "backend" / "r" / "run_iramuteq_batch.R"),
                "--mode", "prepare_corpus",
                "--input", str(corpus),
                "--config", str(config),
                "--output-dir", str(dossier_export),
                "--status-file", str(statut),
                "--results-file", str(resultat),
            ]
            env = dict(os.environ)
            env.setdefault("LANG", "en_US.UTF-8")
            processus = subprocess.run(
                commande, cwd=RACINE, env=env, text=True,
                capture_output=True, timeout=600,
            )
            self.assertEqual(
                processus.returncode, 0,
                f"Erreur R : {processus.stderr[-1500:]}\\n{processus.stdout[-1500:]}",
            )
            donnees = json.loads(resultat.read_text(encoding="utf-8"))
            self.assertTrue(donnees["success"])
            resume = donnees["summary"]
            for indicateur in (
                "n_segments", "n_tokens", "n_formes", "n_hapax",
                "n_formes_actives", "n_formes_chd",
            ):
                self.assertIn(indicateur, resume)
                self.assertGreaterEqual(resume[indicateur], 0)
            self.assertLessEqual(resume["n_hapax"], resume["n_formes"])
            self.assertTrue((dossier_export / "preparation_corpus.rds").is_file())
            self.assertFalse((dossier_export / "dendrogramme_chd.png").exists())


if __name__ == "__main__":
    unittest.main()
