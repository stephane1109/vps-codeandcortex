// Vérification des deux accès au dialogue CHD et de la transmission du mode.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const dossier = dirname(fileURLToPath(import.meta.url));
const javascript = readFileSync(join(dossier, "../frontend/app.js"), "utf8");
const html = readFileSync(join(dossier, "../frontend/index.html"), "utf8");
const debut = javascript.indexOf("function determinerModeInitialChd(button) {");
const fin = javascript.indexOf("\n\ndocument.querySelectorAll(\"[data-open-chd-dialog]\")", debut);
assert.ok(debut >= 0 && fin > debut, "La fonction de sélection du mode doit exister.");
const fonction = vm.runInNewContext(`(${javascript.slice(debut, fin).replace("function determinerModeInitialChd", "function")})`);
const bouton = (onglet) => ({
  closest: (selecteur) => selecteur === '[data-subpanel="discrimination_simple"]' && onglet === "discrimination_simple" ? {} : null
});
assert.equal(fonction(bouton("discrimination_simple")), "discrimination_simple");
assert.equal(fonction(bouton("dendrogramme")), "manuel");
assert.equal(fonction(bouton("stats_chd")), "manuel");
assert.match(javascript, /openChdConfigDialog\(determinerModeInitialChd\(button\)\)/);
assert.match(javascript, /selecteurMode\.value = modeInitial === "discrimination_simple" \? "discrimination_simple" : "manuel"/);
assert.match(javascript, /renderClassesModeCards\(chdConfigDialogContent\)/);
assert.match(javascript, /applyDialogValuesToSource\(\);[\s\S]{0,180}startAnalysis\(\)/);
assert.match(javascript, /iramuteq_classes_mode: classesMode/);
assert.match(javascript, /const classesMode = document\.getElementById\("classesMode"\)\.value/);
for (const mode of ["dendrogramme", "discrimination_simple"]) {
  const section = html.match(new RegExp('<section class="subpanel" data-subpanel="' + mode + '"[\\s\\S]*?<\\/section>'));
  assert.ok(section, "Onglet absent : " + mode);
  assert.match(section[0], /data-open-chd-dialog/, "Bouton absent : " + mode);
}
console.log("Tests CHD : bouton normal, bouton optimisé, changement manuel et transmission du mode — OK.");
