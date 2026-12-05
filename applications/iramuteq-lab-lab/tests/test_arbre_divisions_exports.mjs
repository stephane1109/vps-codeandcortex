// Vérifier les exports techniques de l'arbre CHD sans affichage dans l'interface.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const runner = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
const html = readFileSync("frontend/index.html", "utf8");
const js = readFileSync("frontend/app.js", "utf8");
const moteur = readFileSync("iramuteqlite/arbre_divisions_chd.R", "utf8");

assert.match(runner, /source\(file\.path\(repo_root, "iramuteqlite", "arbre_divisions_chd\.R"\)/);
assert.match(runner, /paste0\("arbre_divisions_chd\.", format_arbre\)/);
assert.match(runner, /for \(format_arbre in c\("png", "svg"\)\)/);
// Le graphique conserve ses exports, mais ne figure plus dans les résultats visibles.
assert.doesNotMatch(html, /id="chdArbreDivisions"/);
assert.doesNotMatch(html, /id="chdArbreDivisionsExports"/);
assert.doesNotMatch(js, /afficherArbreDivisionsChd/);
assert.doesNotMatch(js, /chdArbreDivisions/);
assert.doesNotMatch(moteur, /donnees\\$profondeurs\\[\\[cle\\]\\] \\+ 0\\.12/);
assert.match(moteur, /tracer_etiquettes_terminaux_arbre_chd <- function\\(donnees, x_etiquette = NULL\\)/);
assert.match(moteur, /x_etiquette <- profondeur_max \\+ 0\\.20/g);
assert.match(moteur, /xlim = c\\(-0\\.3, x_etiquette \\+ 0\\.60\\)/g);
assert.match(moteur, /tracer_etiquettes_terminaux_arbre_chd\\(donnees, x_etiquette = x_etiquette\\)/g);
assert.match(moteur, /calculer_prolongements_terminaux_arbre_chd <- function/);
assert.match(moteur, /graphics::segments\(\s*x0 = prolongements\$x_debut,\s*y0 = prolongements\$ordonnee,\s*x1 = prolongements\$x_fin,\s*y1 = prolongements\$ordonnee,/);
assert.match(moteur, /x_fin <- as.numeric\(x_etiquette - 0\.08\)/);
assert.match(moteur, /noeuds_zero <- as.character\(donnees\$feuilles\[feuilles_zero\]\)/);
assert.match(moteur, /noeuds_classes <- names\(donnees\$classes_terminales\)/);
assert.match(moteur, /preparer_arbre_divisions_chd <- function/);
assert.match(moteur, /tracer_arbre_divisions_chd <- function/);

// Le graphique existant est conservé sans remplacement.
assert.match(html, /id="chdDendrogramme"/);
assert.match(runner, /artifacts\$dendrogramme_chd <- relative_to_output\(chd_png\)/);

console.log("Exports techniques arbre divisions CHD : conservés, sans rendu interface.");
