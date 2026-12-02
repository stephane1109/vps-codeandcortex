// Vérifier les dimensions du graphique de Zipf, sans redimensionnement de l'interface.
// Exécuter depuis la racine du projet avec node --test tests/test_zipf_dimensions.mjs.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const script = readFileSync("frontend/app.js", "utf8");
const css = readFileSync("frontend/styles.css", "utf8");
const html = readFileSync("frontend/index.html", "utf8");

const debut = script.indexOf("function renderZipfChart(summary)");
const fin = script.indexOf("async function renderCsvFromFile(", debut);
const bloc = script.slice(debut, fin);

test("Zipf : SVG défini en 600 × 600 pixels", () => {
  assert.ok(debut >= 0 && fin > debut);
  assert.ok(bloc.includes("const width = 600;"));
  assert.ok(bloc.includes("const height = 600;"));
  assert.ok(bloc.includes('svg.setAttribute("width", String(width))'));
  assert.ok(bloc.includes('svg.setAttribute("height", String(height))'));
  assert.ok(bloc.includes('svg.setAttribute("viewBox", `0 0 ${width} ${height}`)'));
  assert.ok(html.includes('id="zipfChart"'));
});

test("Zipf : taille CSS fixe, sans réduction sur les petits écrans", () => {
  const debutCss = css.indexOf("#zipfChart .zipf-svg {");
  const finCss = css.indexOf("}", debutCss);
  assert.ok(debutCss >= 0 && finCss > debutCss);
  const regles = css.slice(debutCss, finCss);
  for (const propriete of ["width", "height", "min-width", "max-width", "min-height", "max-height"]) {
    assert.ok(regles.includes(`${propriete}: 600px;`), `Dimension manquante : ${propriete}`);
  }
  assert.ok(css.includes("overflow-x: auto;"));
  assert.ok(!regles.includes("width: min("));
});
