// Vérification statique des deux sélecteurs morphologiques du formulaire CHD.
// Exécuter avec : node --test tests/test_double_selection_morphologique.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const html = readFileSync("frontend/index.html", "utf8");
const app = readFileSync("frontend/app.js", "utf8");
const batch = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
const morpho = readFileSync("iramuteqlite/afc_morphologie_iramuteq.R", "utf8");
const pre = readFileSync("backend/r/pipeline_pretraitement.R", "utf8");

test("Les catégories actives restent cochées par défaut", () => {
  assert.match(html, /id="posKeep"[^>]+value="NOM, VER, ADJ, ADV"/);
  assert.match(html, /id="keepUnknownForms"[^>]+checked/);
  assert.match(html, /Catégories c_morpho à conserver \(variables actives\)/);
});

test("Le sélecteur supplémentaire respecte les catégories de key.cfg", () => {
  const entree = html.match(/id="posKeepSupplementaires"[^>]+value="([^"]+)"/);
  assert.ok(entree, "Sélection supplémentaire absente");
  const categories = entree[1].split(",").map(value => value.trim());
  assert.equal(categories.length, 23);
  for (const categorie of ["ADJ_SUP", "ADV_SUP", "NOM_SUP", "NUM", "PRO", "SW"]) {
    assert.ok(categories.includes(categorie), categorie);
  }
  for (const categorie of ["NOM", "VER", "ADJ", "ADV", "NR", "AUTRE_FORME"]) {
    assert.ok(!categories.includes(categorie), categorie);
  }
});

test("Les catégories supplémentaires rejoignent le calcul passif sans affecter la CHD", () => {
  assert.match(app, /pos_lexique_supplementaires: splitCsvValues/);
  assert.match(app, /setValue\("posKeepSupplementaires"/);
  assert.match(batch, /else if \("pos_lexique_supplementaires" %in% names\(config\)\)/);
  assert.match(morpho, /retenir <- types %in% categories_supplementaires/);
  assert.match(morpho, /\.projeter_formes_supplementaires_afc\(/);
  assert.match(pre, /formes_nr <- !in_lexique/);
  assert.match(pre, /keep_mask <- keep_mask \| \(formes_nr & !is_punct_feature & !is_numeric_feature\)/);
});

test("Une catégorie retirée des actives passe dans les supplémentaires", () => {
  assert.match(app, /une catégorie retirée des formes actives/);
  assert.match(app, /const entreeSupplementaire = scope\.querySelector/);
  assert.match(app, /entreeSupplementaire\.value = \[\.\.\.valeurs, category\]/);
  assert.doesNotMatch(html, /Vue complémentaire : adjectifs et adverbes actifs/);
  assert.match(html, /<h3>AFC des formes supplémentaires<\/h3>/);
  assert.doesNotMatch(batch, /artifacts\$afc\$adjectifs_adverbes/);
});

test("La catégorie NR remplace AUTRE_FORME sans rompre les anciens réglages", () => {
  assert.match(html, /Conserver les formes non reconnues par le lexique \(NR\)/);
  assert.match(app, /"NR \(forme non reconnue\)"/);
  assert.match(app, /categorie === "AUTRE_FORME" \? "NR" : categorie/);
  assert.match(pre, /morpho_selection\[morpho_selection == "AUTRE_FORME"\] <- "NR"/);
});

test("La gestion du sélecteur et les modes existants sont conservés", () => {
  assert.match(app, /dataset\.morphoPickerRole/);
  assert.match(app, /renderMorphoPickers\(scope\)/);
  assert.match(app, /IRAMUTEQ_SUPPLEMENTARY_DEFAULTS/);
  assert.match(html, /id="afcGgrepelMode"/);
  assert.match(html, /id="posKeepSpacy"/);
});
