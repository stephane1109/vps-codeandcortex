// Vérifier l'intégration du dendrogramme lexical sans modifier les sorties antérieures.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const runner = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
const front = readFileSync("frontend/app.js", "utf8");
const page = readFileSync("frontend/index.html", "utf8");
const tracer = readFileSync("iramuteqlite/dendrogramme_profils_iramuteq.R", "utf8");
const runtime = readFileSync("webapp/runtime.py", "utf8");

assert.match(runner, /source\(file\.path\(repo_root, "iramuteqlite", "dendrogramme_profils_iramuteq\.R"\)/);
assert.match(runner, /preparer_dendrogramme_profils_iramuteq\(/);
assert.match(runtime, /relative_path == "dendrogramme_chd_profils\.svg"/);
assert.match(runner, /tracer_dendrogramme_profils_iramuteq\(/);
assert.doesNotMatch(runner, /for \(format_profils in c\("png", "svg"\)\)/);
assert.match(runner, /artifacts\$dendrogramme_chd_profils_png/);
assert.match(runner, /chemin_profils_png <- file\.path\(output_dir, "dendrogramme_chd_profils\.png"\)/);
assert.match(runner, /artifacts\$dendrogramme_chd <- relative_to_output\(chd_png\)/);
assert.match(runner, /paste0\("arbre_divisions_chd\.", format_arbre\)/);

assert.match(page, /id="chdProfilsIramuteq"/);
assert.match(page, /id="chdProfilsIramuteqExports"/);
assert.match(page, /id="chdDendrogramme"/);
assert.match(page, /id="chdArbreDivisions"/);
assert.match(front, /function afficherDendrogrammeProfilsIramuteq\(\)/);
assert.match(front, /path\.endsWith\("dendrogramme_chd_profils\.png"\)/);
assert.doesNotMatch(front, /path\.endsWith\("dendrogramme_chd_profils\.svg"\)/);
assert.match(front, /afficherDendrogrammeProfilsIramuteq\(\);/);

assert.match(tracer, /preparer_dendrogramme_profils_iramuteq <- function/);
assert.match(tracer, /tracer_dendrogramme_profils_iramuteq <- function/);
assert.match(tracer, /matrice\[3L, \] <- seq\.int\(3L, n \+ 2L\)/);
assert.match(tracer, /graphics::layout\(matrice, heights = c\(2\.0, 1\.15, 6\.0\)\)/);
assert.match(tracer, /stats\$chi2 > 0/);
console.log("Dendrogramme lexical : cohérence des exports et de l'interface OK");
