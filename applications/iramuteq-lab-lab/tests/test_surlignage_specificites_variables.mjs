// Vérifie le rendu du tableau et son filtre au seuil de 5 %, sans serveur.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../frontend/specifilexicalevariables.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../frontend/styles.css", import.meta.url), "utf8");

function creerElement(nom) {
  const classes = new Set();
  return {
    nom, enfants: [], value: "", checked: false, hidden: false, classes,
    classList: { add: (classe) => classes.add(classe) },
    replaceChildren() { this.enfants = []; },
    appendChild(enfant) { this.enfants.push(enfant); },
    addEventListener() {},
  };
}
function trouver(element, nom) {
  if (element.nom === nom) return element;
  for (const enfant of element.enfants) {
    const resultat = trouver(enfant, nom);
    if (resultat) return resultat;
  }
}

test("Seules les lignes significatives sont affichées, surlignées et copiables", async () => {
  const elements = new Map();
  const document = {
    createElement: creerElement,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, creerElement(id));
      return elements.get(id);
    },
    querySelector() { return null; },
  };
  let copie = null;
  const contexte = {
    document, window: { addEventListener() {} },
    lireCsvSpecificites() {}, dessinerGraphiqueSpecificites() {},
    copierTableauSpecificites(entetes, lignes, methode) { copie = {entetes, lignes, methode}; },
    copierGraphiqueSpecificites() {},
    creerBoutonCopieSpecificites(libelle, action) {
      const bouton = creerElement("button");
      bouton.textContent = libelle;
      bouton.onclick = action;
      return bouton;
    },
  };
  // Le module du graphique est isolé ; le véritable rendu du tableau est exercé.
  const code = source.replace(/^import\s*\{[\s\S]*?\}\s*from\s*"[^"]+";\s*/gm, "");
  runInNewContext(code + "\n globalThis.afficher = afficherTableau;", contexte);
  const entetes = ["modalite", "forme", "score_specificite", "p_value"];
  const donnees = [
    ["violence", "coup", "6", "0.001"],
    ["violence", "intervention", "-3", "0.05"],
    ["violence", "manifestation", "3", "0.051"],
    ["violence", "inconnu", "4", ""],
    ["violence", "absent", "-4", "NA"],
    ["violence", "rare", "Inf", "0"],
    ["violence", "impossible", "5", "-0.1"],
  ];
  const completes = [...donnees,
    ["violence", "répression", "3", "0.001"],
    ["affrontement", "répression", "-3", "0.01"],
    ["violence", "répression_policière", "2", "0.08"],
  ].map((ligne) => Object.fromEntries(entetes.map((nom, i) => [nom, ligne[i]])));
  contexte.afficher(entetes, donnees, {modalities: ["violence", "affrontement"], index: "hypergeo"}, completes);
  assert.match(trouver(elements.get("specVarsResultats"), "h4").textContent, /Lafon/);
  assert.equal(trouver(elements.get("specVarsResultats"), "table").className, "result-table specificites-table-compact");
  assert.equal(trouver(elements.get("specVarsResultats"), "th").textContent, "Modalité");
  const corps = trouver(elements.get("specVarsResultats"), "tbody");
  assert.deepEqual(corps.enfants.map((ligne) => [...ligne.classes]), [
    ["specificites-variable-surrepresentee"],
    ["specificites-variable-sousrepresentee"],
    ["specificites-variable-surrepresentee"],
  ]);
  assert.equal(corps.enfants.length, 3);
  assert.equal(elements.has("specVarsSignificatif"), false);
  const filtreModalite = elements.get("specVarsModalite");
  filtreModalite.value = "autre";
  filtreModalite.onchange();
  assert.equal(corps.enfants.length, 0);
  filtreModalite.value = "violence";
  filtreModalite.onchange();
  assert.equal(corps.enfants.length, 3);
  assert.ok(corps.enfants.every((ligne) => ligne.classes.size === 1));
  // Le mot recherché est absent de l’aperçu initial, mais présent dans le CSV complet.
  const recherche = trouver(elements.get("specVarsResultats"), "input");
  assert.equal(recherche.type, "search");
  recherche.value = "REPRESS";
  recherche.oninput();
  assert.equal(corps.enfants.length, 1);
  assert.equal(corps.enfants[0].enfants[1].textContent, "répression");
  filtreModalite.value = "";
  filtreModalite.onchange();
  assert.equal(corps.enfants.length, 2);
  assert.equal(corps.enfants[1].enfants[0].textContent, "affrontement");
  const boutonCopie = trouver(elements.get("specVarsResultats"), "button");
  assert.equal(boutonCopie.textContent, "Copier le tableau");
  await boutonCopie.onclick();
  assert.equal(copie.entetes[1], "forme");
  assert.equal(copie.methode, "Lafon (loi hypergéométrique)");
  assert.equal(copie.lignes.length, 2);
  assert.ok(copie.lignes.every((ligne) => ligne[1] === "répression"));
  recherche.value = "manifestation";
  recherche.oninput();
  assert.equal(corps.enfants.length, 0);
  assert.equal(boutonCopie.disabled, true);
  recherche.value = "";
  recherche.oninput();
  assert.equal(corps.enfants.length, 3);
  assert.match(styles, /#specVarsResultats \.result-table tr\.specificites-variable-surrepresentee td\s*\{[^}]*background-color:/);
  assert.match(styles, /#specVarsResultats \.result-table tr\.specificites-variable-sousrepresentee td\s*\{[^}]*background-color:/);
});
