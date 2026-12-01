// Vérifier les invariants de présentation du dendrogramme CHD historique.
// Les feuilles peuvent avoir des profondeurs différentes, mais les barres
// doivent avoir une même origine et leur largeur représenter l'effectif relatif.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync("iramuteqlite/iramuteq_bars.R", "utf8");
const arbre = readFileSync("iramuteqlite/chd_iramuteq.R", "utf8");

test("Les barres sont alignées sur une origine commune", () => {
  assert.match(source, /origine_barres <- tree_xmax \+ 0\.65/);
  assert.match(source, /xleft = origine_barres/);
  assert.match(source, /xright = origine_barres \+ largeur/);
  assert.doesNotMatch(source, /xleft = branch_tip_x/);
});

test("Les branches de la CHD rejoignent les barres sans reclassement", () => {
  assert.match(source, /x0 = fin_branche, y0 = xy\[\["x"\]\]/);
  assert.match(source, /x1 = origine_barres, y1 = xy\[\["x"\]\]/);
  assert.match(arbre, /edges_df = edges_df/);
  assert.match(arbre, /class_by_tip = class_by_tip/);
});

test("Les longueurs restent proportionnelles aux pourcentages calculés", () => {
  assert.match(source, /largeurs_barres <- bar_max \* \(pct_tip \/ 100\)/);
  assert.match(source, /largeur <- largeurs_barres\[\[i\]\]/);
  assert.match(source, /position_etiquettes <- origine_barres \+ max\(largeurs_barres/);
});

test("Le dendrogramme standard ne recalcule pas une classification Ward", () => {
  assert.match(arbre, /if \(identical\(style_affichage, "factoextra"\) &&/);
  assert.match(arbre, /if \(length\(terminales\)\) \{/);
});
