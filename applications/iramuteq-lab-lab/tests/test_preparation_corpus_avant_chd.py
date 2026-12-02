"""Tests de la préparation lexicale avant classification descendante hiérarchique."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from webapp import runtime


class TestPreparationCorpusAvantCHD(unittest.TestCase):
    def setUp(self) -> None:
        self.repertoire = tempfile.TemporaryDirectory(prefix="iramuteq-preparation-")
        self.environnement = patch.dict(
            "os.environ", {"IRAMUTEQ_APP_DATA_DIR": self.repertoire.name}
        )
        self.environnement.start()
        self.corpus = "**** *id_1\\nLes étudiants manifestent dans la rue."

    def tearDown(self) -> None:
        self.environnement.stop()
        self.repertoire.cleanup()

    def test_seuls_les_parametres_lexicaux_invalident_le_cache(self) -> None:
        original = {
            "iramuteq_max_formes": 20000,
            "k_iramuteq": 10,
            "iramuteq_mincl": 5,
            "min_docfreq": 2,
            "supprimer_ponctuation": False,
            "mode_segmentation": "iramuteq_3",
        }
        classement = {**original, "k_iramuteq": 5, "iramuteq_mincl": 600,
                      "iramuteq_max_formes": 3500}
        self.assertEqual(
            runtime.preparation_signature(self.corpus, original),
            runtime.preparation_signature(self.corpus, classement),
        )
        nettoyage = {**original, "supprimer_ponctuation": True}
        self.assertNotEqual(
            runtime.preparation_signature(self.corpus, original),
            runtime.preparation_signature(self.corpus, nettoyage),
        )
        frequence = {**original, "min_docfreq": 5}
        self.assertNotEqual(
            runtime.preparation_signature(self.corpus, original),
            runtime.preparation_signature(self.corpus, frequence),
        )
        self.assertNotEqual(
            runtime.preparation_signature(self.corpus, original),
            runtime.preparation_signature(self.corpus + " ailleurs", original),
        )

        # Les tailles RST sont sans effet sur une importation en mode simple.
        rst_simple = {
            **original, "iramuteq_classif_mode": "simple",
            "iramuteq_rst1": 60, "iramuteq_rst2": 70
        }
        self.assertEqual(
            runtime.preparation_signature(self.corpus, original),
            runtime.preparation_signature(self.corpus, rst_simple),
        )
        # La classification double segmente autrement et ne réutilise pas ce cache.
        rst_double = {**rst_simple, "iramuteq_classif_mode": "double"}
        self.assertNotEqual(
            runtime.preparation_signature(self.corpus, original),
            runtime.preparation_signature(self.corpus, rst_double),
        )

    def test_reutilisation_uniquement_avec_le_meme_proprietaire(self) -> None:
        parametres = {"min_docfreq": 2, "mode_segmentation": "iramuteq_3"}
        identifiant = "prep-test-auth"
        dossier = runtime.job_root_for_id(identifiant)
        (dossier / "exports").mkdir(parents=True)
        fichier_cache = dossier / "exports" / "preparation_corpus.rds"
        fichier_cache.write_bytes(b"cache de test")
        runtime.write_json_file(
            dossier / "preparation-meta.json",
            {
                "type": "preparation_corpus",
                "ownerHash": "proprietaire-1",
                "signature": runtime.preparation_signature(self.corpus, parametres),
            },
        )
        runtime.write_json_file(dossier / "results.json", {
            "success": True, "summary": {
                "n_segments": 1, "n_tokens": 7, "n_formes": 7, "n_hapax": 7,
                "n_formes_actives": 5, "n_formes_chd": 4,
            },
        })
        configuration = {**parametres, "preparation_cache_id": identifiant}
        cache_ok = runtime.config_with_preparation_cache(
            self.corpus, configuration, "proprietaire-1"
        )
        self.assertEqual(cache_ok["preparation_cache_fichier"], str(fichier_cache.resolve()))
        cache_autre = runtime.config_with_preparation_cache(
            self.corpus, configuration, "proprietaire-2"
        )
        self.assertNotIn("preparation_cache_fichier", cache_autre)
        cache_autres_options = runtime.config_with_preparation_cache(
            self.corpus, {**configuration, "min_docfreq": 3}, "proprietaire-1"
        )
        self.assertNotIn("preparation_cache_fichier", cache_autres_options)

    def test_statistiques_accessibles_uniquement_au_proprietaire(self) -> None:
        identifiant = "prep-test-statut"
        dossier = runtime.job_root_for_id(identifiant)
        dossier.mkdir(parents=True)
        runtime.write_json_file(dossier / "preparation-meta.json", {
            "type": "preparation_corpus", "ownerHash": "proprietaire-1",
        })
        runtime.write_json_file(dossier / "results.json", {
            "success": True,
            "summary": {"n_segments": 8952, "n_formes": 12852},
        })
        statut = runtime.read_corpus_preparation_status(identifiant, "proprietaire-1")
        self.assertTrue(statut["success"])
        self.assertEqual(statut["summary"]["n_formes"], 12852)
        with self.assertRaises(FileNotFoundError):
            runtime.read_corpus_preparation_status(identifiant, "autre")

    def test_importation_identique_reutilise_une_preparation_deja_terminee(self) -> None:
        # Une validation répétée ne doit pas relancer la tokenisation du corpus.
        import time

        identifiant = "prep-test-reutilisable"
        dossier = runtime.job_root_for_id(identifiant)
        (dossier / "exports").mkdir(parents=True)
        (dossier / "exports" / "preparation_corpus.rds").write_bytes(b"cache de test")
        parametres = {"min_docfreq": 2, "mode_segmentation": "iramuteq_3"}
        runtime.write_json_file(dossier / "preparation-meta.json", {
            "type": "preparation_corpus",
            "ownerHash": "proprietaire-1",
            "createdAt": time.time(),
            "signature": runtime.preparation_signature(self.corpus, parametres),
        })
        runtime.write_json_file(dossier / "results.json", {
            "success": True,
            "summary": {"n_segments": 2, "n_tokens": 7, "n_formes": 7},
        })
        with patch.object(runtime, "current_analysis_lock", return_value=None), (
            patch.object(runtime, "resolve_rscript", side_effect=AssertionError(
                "Le moteur R ne devrait pas être relancé"
            ))
        ):
            retour = runtime.start_corpus_preparation(
                "exemple.txt", self.corpus, parametres, "proprietaire-1"
            )
        self.assertEqual(retour["jobId"], identifiant)
        self.assertEqual(retour["reused"], "completed")
        self.assertEqual(retour["summary"]["n_segments"], 2)
        self.assertEqual(retour["summary"]["n_tokens"], 7)


if __name__ == "__main__":
    unittest.main()
