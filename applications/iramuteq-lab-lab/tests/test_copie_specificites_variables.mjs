// Vérifie le contenu et les formats déposés dans le presse-papiers.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../frontend/copie_specificites_variables.js", import.meta.url), "utf8");
const moduleCopie = await import("data:text/javascript;base64," +
  Buffer.from(source, "utf8").toString("base64"));

const entetes = ["forme", "score_specificite", "p_value"];
const lignes = [["répression & <test>", "3", "0.001"], ["violence", "-4", "0.01"]];

function remplacerGlobal(nom, valeur) {
  const origine = Object.getOwnPropertyDescriptor(globalThis, nom);
  Object.defineProperty(globalThis, nom, {value: valeur, configurable: true, writable: true});
  return () => {
    if (origine) Object.defineProperty(globalThis, nom, origine);
    else delete globalThis[nom];
  };
}

test("La copie du tableau comprend les en-têtes, le TSV et le HTML échappé et coloré", () => {
  const contenu = moduleCopie.preparerCopieTableauSpecificites(entetes, lignes, "χ² (khi-deux)");
  assert.ok(contenu.html.includes("<caption>Spécificités lexicales — χ² (khi-deux)</caption>"));
  assert.equal(contenu.texte, "forme\tscore_specificite\tp_value\nrépression & <test>\t3\t0.001\nviolence\t-4\t0.01");
  assert.ok(contenu.html.includes("répression &amp; &lt;test&gt;"));
  assert.ok(contenu.html.includes("background-color:#dceeff"));
  assert.ok(contenu.html.includes("background-color:#ffead5"));
});
test("Le presse-papiers reçoit le HTML et le texte tabulé ; le texte seul sert de repli", async () => {
  let items, texte;
  const restaurer = [
    remplacerGlobal("ClipboardItem", class {constructor(formats) {this.formats = formats;}}),
    remplacerGlobal("navigator", {clipboard: {async write(v) {items = v;}}})
  ];
  try {
    await moduleCopie.copierTableauSpecificites(entetes, lignes);
    assert.ok((await items[0].formats["text/html"].text()).includes("<table"));
    assert.ok((await items[0].formats["text/plain"].text()).includes("violence\t-4"));
    globalThis.navigator.clipboard = {
      async write() {throw Error("HTML indisponible");},
      async writeText(v) {texte = v;}
    };
    await moduleCopie.copierTableauSpecificites(entetes, lignes);
    assert.ok(texte.includes("violence\t-4"));
  } finally {restaurer.reverse().forEach((fn) => fn());}
});
test("La copie du graphique dépose un PNG et utilise un fond blanc en double résolution", async () => {
  let imageCopiee, fond, dessin;
  const contexte = {
    fillRect(...args) {fond = [this.fillStyle, ...args];},
    drawImage(...args) {dessin = args;}
  };
  const canevas = {
    getContext() {return contexte;},
    toBlob(rappel, type) {rappel(new Blob(["png-simule"], {type}));}
  };
  const restaurer = [
    remplacerGlobal("ClipboardItem", class {constructor(formats) {this.formats = formats;}}),
    remplacerGlobal("navigator", {clipboard: {async write(items) {imageCopiee = await items[0].formats["image/png"];}}}),
    remplacerGlobal("XMLSerializer", class {serializeToString() {return '<svg xmlns="http://www.w3.org/2000/svg"/>';}}),
    remplacerGlobal("Image", class {
      naturalWidth = 100;
      naturalHeight = 60;
      set src(_v) {this.onload();}
    }),
    remplacerGlobal("document", {createElement(nom) {assert.equal(nom, "canvas");return canevas;}})
  ];
  try {
    const svg = {cloneNode() {return {setAttribute() {}};}};
    await moduleCopie.copierGraphiqueSpecificites(svg);
    assert.equal(imageCopiee.type, "image/png");
    assert.equal(canevas.width, 200);
    assert.equal(canevas.height, 120);
    assert.deepEqual(fond, ["#ffffff", 0, 0, 200, 120]);
    assert.deepEqual(dessin.slice(1), [0, 0, 200, 120]);
  } finally {restaurer.reverse().forEach((fn) => fn());}
});
