// Vérifier les deux cases AUX, leur configuration et leurs effets sur la projection.
// Commande : node --test tests/test_auxiliaires_etre_avoir.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync("frontend/index.html", "utf8");
const app = readFileSync("frontend/app.js", "utf8");
const prep = readFileSync("backend/r/pipeline_pretraitement.R", "utf8");
const afc = readFileSync("iramuteqlite/afc_morphologie_iramuteq.R", "utf8");
const batch = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");

test("Les deux cases sont distinctes et non cochées par défaut", () => {
  assert.match(html, /id="excludeEtre" type="checkbox"/);
  assert.match(html, /id="excludeAvoir" type="checkbox"/);
  assert.match(html, /Filtrer le terme « être » et le considérer comme AUX/);
  assert.match(html, /Filtrer le terme « avoir » et le considérer comme AUX/);
});

test("Les paramètres sont enregistrés et restaurés séparément", () => {
  assert.match(app, /morpho_exclure_etre_verbe: document\.getElementById\("excludeEtre"\)\.checked/);
  assert.match(app, /morpho_exclure_avoir_verbe: document\.getElementById\("excludeAvoir"\)\.checked/);
  assert.match(app, /setChecked\("excludeAvoir", manualReplayConfig\.morpho_exclure_avoir_verbe \?\? false\)/);
});

test("Les formes auxiliaires sortent du DFM actif et sont projetées en AUX", () => {
  assert.match(prep, /identifier_formes_auxiliaires_cochees/);
  assert.match(prep, /toutes_formes\[garder_formes\]/);
  assert.match(afc, /types\[formes %in% formes_auxiliaires_forcees\] <- "AUX"/);
  assert.match(afc, /formes %in% formes_auxiliaires_forcees/);
  assert.match(batch, /formes_auxiliaires_forcees = identifier_formes_auxiliaires_cochees/);
});
