// Vérifier le contrat des exports de l'arbre CHD entre le moteur et l'interface.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const runner = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
const html = readFileSync("frontend/index.html", "utf8");
const js = readFileSync("frontend/app.js", "utf8");
const moteur = readFileSync("iramuteqlite/arbre_divisions_chd.R", "utf8");

assert.match(runner, /source\(file\.path\(repo_root, "iramuteqlite", "arbre_divisions_chd\.R"\)/);
assert.match(runner, /paste0\("arbre_divisions_chd\.", format_arbre\)/);
assert.match(runner, /for \(format_arbre in c\("png", "svg"\)\)/);
assert.match(html, /id="chdArbreDivisions"/);
assert.match(html, /id="chdArbreDivisionsExports"/);
assert.match(js, /function afficherArbreDivisionsChd\(\)/);
assert.match(js, /path\.endsWith\("arbre_divisions_chd\.png"\)/);
assert.match(js, /path\.endsWith\("arbre_divisions_chd\.svg"\)/);
assert.match(moteur, /preparer_arbre_divisions_chd <- function/);
assert.match(moteur, /tracer_arbre_divisions_chd <- function/);

// Le graphique existant est conservé sans remplacement.
assert.match(html, /id="chdDendrogramme"/);
assert.match(runner, /artifacts\$dendrogramme_chd <- relative_to_output\(chd_png\)/);

console.log("Exports arbre divisions CHD : contrat interface/moteur OK");
