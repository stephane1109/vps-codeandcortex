// Vérifier les dimensions exactes du graphique de Zipf dans l'interface.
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

test("Zipf : SVG de 600 pixels de large et 600 pixels de haut", () => {
  assert.ok(debut >= 0 && fin > debut);
  assert.match(bloc, /const width = 600;/);
  assert.match(bloc, /const height = 600;/);
  assert.match(bloc, /svg\\.setAttribute\\("width", String\\(width\\)\\)/);
  assert.match(bloc, /svg\\.setAttribute\\("height", String\\(height\\)\\)/);
  assert.match(bloc, /svg\\.setAttribute\\("viewBox", `0 0 \\${width} \\${height}`\\)/);
  assert.match(html, /id="zipfChart"/);
});

test("Zipf : CSS fixe 600 × 600, sans redimensionnement responsive", () => {
  assert.match(css, /#zipfChart \\.zipf-svg\\s*\\{[^}]*width: 600px;[^}]*height: 600px;/s);
  assert.match(css, /#zipfChart \\.zipf-svg\\s*\\{[^}]*min-width: 600px;[^}]*max-width: 600px;/s);
  assert.match(css, /#zipfChart \\.zipf-svg\\s*\\{[^}]*min-height: 600px;[^}]*max-height: 600px;/s);
  assert.match(css, /#zipfChart\\s*\\{[^}]*overflow-x: auto;/s);
  assert.doesNotMatch(css, /#zipfChart \\.zipf-svg\\s*\\{[^}]*width: min\\(/s);
});
