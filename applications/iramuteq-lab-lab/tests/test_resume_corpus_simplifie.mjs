// Test de la synthèse du corpus : quatre compteurs uniquement.
// Exécuter depuis la racine du projet avec node --test tests/test_resume_corpus_simplifie.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const fichier = readFileSync("frontend/app.js", "utf8");
const debut = fichier.indexOf("function renderAnalysisSummary(summary) {");
const fin = fichier.indexOf("\nfunction appendDiscriminationConfigurationDetails", debut);
assert.ok(debut >= 0 && fin > debut, "Fonction de synthèse introuvable");

function creerNoeud(balise = "div") {
  return {
    balise,
    children: [],
    textContent: "",
    className: "",
    appendChild(enfant) { this.children.push(enfant); },
  };
}

function afficherSynthese(donnees) {
  const conteneur = creerNoeud();
  const environnement = {
    analysisSummary: conteneur,
    document: { createElement: creerNoeud },
    clearContainer(noeud) { noeud.children = []; },
    createEmptyState(texte) { const n = creerNoeud("p"); n.textContent = texte; return n; },
    formatSummaryValue(valeur) {
      if (valeur === null || valeur === undefined || valeur === "") return "N/A";
      return typeof valeur === "number" ? new Intl.NumberFormat("fr-FR").format(valeur) : String(valeur);
    },
  };
  runInNewContext(fichier.slice(debut, fin), environnement);
  environnement.renderAnalysisSummary(donnees);
  return conteneur;
}

test("Corpus : les quatre compteurs originaux et leurs valeurs", () => {
  const rendu = afficherSynthese({
    corpus: "manifestations.txt",
    n_texts: 20,
    n_segments: 8953,
    n_tokens: 368754,
    n_formes: 12844,
    n_hapax: 5251,
    n_tokens_actifs: 139204,
    n_formes_actives: 6920,
    n_tokens_chd: 134888,
    n_formes_chd: 3601,
    n_classes: 3,
  });
  assert.equal(rendu.children.length, 1, "Une seule grille de synthèse doit être affichée");
  assert.equal(rendu.children[0].children.length, 4);
  const titres = rendu.children[0].children.map(carte => carte.children[0].textContent);
  assert.deepEqual(titres, [
    "Nombre de segments de texte",
    "Nombre d'occurrences",
    "Nombre de formes",
    "Nombre d'hapax",
  ]);
  const valeurs = rendu.children[0].children.map(carte => carte.children[1].textContent);
  assert.deepEqual(valeurs, ["8\u202f953", "368\u202f754", "12\u202f844", "5\u202f251"].map(
    (_, index) => new Intl.NumberFormat("fr-FR").format([8953, 368754, 12844, 5251][index])
  ));
  assert.ok(!titres.some(t => /actif|CHD|classe/i.test(t)));
});

test("Spécificités lexicales : les indicateurs propres à l'analyse sont conservés", () => {
  const rendu = afficherSynthese({
    term: "manifestation",
    variable_label: "média",
    index_label: "χ²",
    n_modalities: 4,
    best_modality: "presse",
    best_score: 9.5,
  });
  assert.equal(rendu.children.length, 1);
  assert.equal(rendu.children[0].children.length, 6);
  assert.equal(rendu.children[0].children[0].children[0].textContent, "Terme étudié");
});
