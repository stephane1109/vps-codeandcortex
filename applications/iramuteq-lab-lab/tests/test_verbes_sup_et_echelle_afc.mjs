// Vérifier les paramètres VER_SUP et l'échelle identique des quatre graphiques AFC.
// Exécuter avec : node --test tests/test_verbes_sup_et_echelle_afc.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync("frontend/index.html", "utf8");
const app = readFileSync("frontend/app.js", "utf8");
const prep = readFileSync("backend/r/pipeline_pretraitement.R", "utf8");
const morpho = readFileSync("iramuteqlite/afc_morphologie_iramuteq.R", "utf8");
const afc = readFileSync("iramuteqlite/afc_iramuteq.R", "utf8");
const batch = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");

test("Les huit verbes VER_SUP disposent d'une option cochée par défaut", () => {
  assert.match(html, /id="forceVerSup" type="checkbox" checked/);
  for (const lemme of ["croire", "devoir", "dire", "faire", "falloir", "pouvoir", "savoir", "vouloir"]) {
    assert.ok(html.includes(lemme), lemme);
    assert.ok(prep.includes('"' + lemme + '"'), lemme);
  }
  assert.match(app, /morpho_forcer_verbes_sup: document\.getElementById\("forceVerSup"\)\.checked/);
  assert.match(app, /setChecked\("forceVerSup", manualReplayConfig\.morpho_forcer_verbes_sup \?\? true\)/);
});

test("VER_SUP exclut les formes du DFM actif et les projette passivement", () => {
  assert.match(prep, /formes_verbes_sup_forcees <- identifier_formes_verbes_sup_cochees/);
  assert.match(prep, /formes_grammaticales_forcees <- unique/);
  assert.match(prep, /lex_morpho\[lemmes_du_lexique %in% verbes_sup_lemmas\] <- "VER"/);
  assert.match(morpho, /types\[formes %in% formes_verbes_sup_forcees\] <- "VER_SUP"/);
  assert.match(morpho, /formes %in% formes_verbes_sup_forcees/);
  assert.match(batch, /formes_verbes_sup_forcees = identifier_formes_verbes_sup_cochees/);
});

test("Les quatre graphiques AFC reçoivent la même échelle X/Y et taille de PNG", () => {
  assert.match(afc, /calculer_limites_communes_afc <- function/);
  assert.match(batch, /limites_afc_communes <- calculer_limites_communes_afc/);
  assert.match(batch, /xlim_zoom = limites_afc_communes\$xlim/);
  assert.match(batch, /ylim_zoom = limites_afc_communes\$ylim/);
  assert.match(afc, /tracer_afc_classes_seules <- function\(/);
  assert.match(afc, /xlim_zoom = NULL,/);
  const x = batch.match(/xlim_zoom = limites_afc_communes\$xlim/g) || [];
  const y = batch.match(/ylim_zoom = limites_afc_communes\$ylim/g) || [];
  assert.equal(x.length, 4);
  assert.equal(y.length, 4);
  assert.match(batch, /png\(afc_classes_png, width = 2000, height = 1600, res = 180\)/);
  assert.match(batch, /png\(afc_extremes_png, width = 2000, height = 1600, res = 180\)/);
  assert.match(batch, /png\(afc_termes_png, width = 2000, height = 1600, res = 180\)/);
  assert.match(batch, /png\(chemin_png, width = 2000, height = 1600, res = 180\)/);
});

test("Les fonctionnalités AFC existantes restent disponibles", () => {
  assert.match(html, /id="afcGgrepelMode"/);
  assert.match(batch, /afc_termes_notplotted\.csv/);
  assert.match(batch, /afc_termes_extremes\.png/);
  assert.match(batch, /afc_variables_etoilees\.png/);
  assert.match(batch, /afc_variables_illustratives\.png/);
});
