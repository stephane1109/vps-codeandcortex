// Vérifier que la correction statistique s'applique avant la DFM CHD.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const traitement = readFileSync("backend/r/pipeline_pretraitement.R", "utf8");
const runner = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
const segmentation = readFileSync("backend/r/pipeline_corpus.R", "utf8");

const posNettoyage = traitement.indexOf("separateurs_historiques <-");
const posStatistiques = traitement.indexOf("stats_corpus <- calculer_statistiques_generales_corpus(tok)");
const posMatrice = traitement.indexOf("dfm_obj <- quanteda::dfm(tok)");
assert.ok(posNettoyage >= 0);
assert.ok(posNettoyage < posStatistiques);
assert.ok(posStatistiques < posMatrice);
assert.match(traitement, /if \(isTRUE\(est_segmentation_officielle\)\) \{/);
assert.match(traitement, /quanteda::tokens_remove\(/);
assert.match(traitement, /pattern = separateurs_historiques/);
assert.match(runner, /VERSION_PRETRAITEMENT_IRAMUTEQ_LAB/);
assert.match(runner, /identical\(cache_lu\$version_pretraitement, VERSION_PRETRAITEMENT_IRAMUTEQ_LAB\)/);
assert.match(runner, /version_pretraitement = VERSION_PRETRAITEMENT_IRAMUTEQ_LAB/);
assert.match(segmentation, /scores <- poids \/ \(abs\(taille_segment - indices_zero\) \+ 1L\)/);
console.log("Mode IRaMuTeQ 3.0 : correction lexicale et invalidation du cache vérifiées.");
