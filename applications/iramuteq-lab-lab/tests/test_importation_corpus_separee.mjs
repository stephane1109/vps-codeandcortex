// Vérifier la séparation entre importation du corpus et classification CHD.
// Exécuter depuis la racine du projet avec node --test tests/test_importation_corpus_separee.mjs.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync("frontend/index.html", "utf8");
const script = readFileSync("frontend/app.js", "utf8");
const css = readFileSync("frontend/styles.css", "utf8");

const debutImport = page.indexOf('<section class="panel" data-panel="corpus"');
const finImport = page.indexOf('<section class="panel" data-panel="annotation_expressions"');
const panneauImport = page.slice(debutImport, finImport);
const zoneCHD = page.slice(page.indexOf('<section class="visually-hidden"'));

test("Importation : tous les réglages sont visibles sans sous-onglets", () => {
  assert.ok(debutImport >= 0);
  assert.ok(finImport > debutImport);
  assert.match(panneauImport, /id="parametresImportCorpus" class="section-stack"/);
  assert.doesNotMatch(panneauImport, /data-import-settings-target=/);
  assert.doesNotMatch(panneauImport, /data-import-settings-panel=/);
  assert.doesNotMatch(script, /querySelectorAll\("\[data-import-settings-target\]"\)/);
  assert.match(panneauImport, /id="validerImportCorpusBtn"/);
  assert.match(panneauImport, /id="preparationCorpusSummary"/);
});

test("Importation : segmentation, dictionnaire et nettoyage hors du dialogue CHD", () => {
  for (const id of ["segmentMode", "segmentSize", "dictionarySource", "useExpressions",
                    "expressionMethod", "useLemmas", "cleanChars", "removePunctuation",
                    "morphoFilter", "posKeep", "minFreq"]) {
    assert.ok(panneauImport.includes(`id="${id}"`), `Option d'importation manquante : ${id}`);
    assert.ok(!zoneCHD.includes(`id="${id}"`), `Option dupliquée dans la CHD : ${id}`);
  }
  for (const id of ["iramuteqMaxFormes", "kIramuteq", "minclMode", "classificationMode"]) {
    assert.ok(zoneCHD.includes(`id="${id}"`), `Option CHD manquante : ${id}`);
    assert.ok(!panneauImport.includes(`id="${id}"`), `Option CHD placée à l'import : ${id}`);
  }
});

test("Importation : un fichier ou un paramètre modifié exige validation", () => {
  assert.match(script, /validerImportCorpusBtn\?\.addEventListener\("click", \(\) => programmerPreparationCorpus\(0\)\)/);
  assert.ok(!script.includes("programmerPreparationCorpus(100);"));
  assert.match(script, /function invaliderImportationCorpus\(\)/);
  assert.match(script, /etatPreparationCorpus\.statut = "a_valider"/);
  assert.match(script, /invaliderImportationCorpus\(\);\n  log\(`\[info\] Corpus sélectionné/);
  assert.match(script, /if \(analysisKind === "chd"\) \{\n    let actuelle;/);
  assert.match(script, /if \(!etatPreparationCorpus\.corpusDejaImporte\) \{/);
  assert.match(script, /Nouvelle CHD sur le corpus conservé/);
});

test("Importation : les paramètres de classification double restent autonomes", () => {
  assert.match(script, /iramuteq_classif_mode: "simple"/);
  assert.match(script, /config\.iramuteq_classif_mode === "simple"/);
  assert.match(script, /En classification double, les unités RST sont reconstruites/);
  assert.match(script, /function openChdConfigDialog\(\)/);
});

test("Importation : tous les paramètres conservent une disposition verticale", () => {
  assert.match(css, /#parametresImportCorpus \.fields-grid,/);
  assert.match(css, /#parametresImportCorpus \.fields-grid--compact,/);
  assert.match(css, /#parametresImportCorpus \.field-inline \{/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\);/);
  const positionSegmentation = panneauImport.indexOf('id="segmentSize"');
  const positionDictionnaire = panneauImport.indexOf('id="dictionarySource"');
  const positionNettoyage = panneauImport.indexOf('id="cleanChars"');
  assert.ok(positionSegmentation >= 0 && positionDictionnaire > positionSegmentation);
  assert.ok(positionNettoyage > positionDictionnaire);
});

test("Importation : sept indicateurs essentiels, nom et suivi du traitement", () => {
  assert.match(panneauImport, /id="nomCorpusImporte"/);
  assert.match(page, /id="importCorpusProgressPanel"/);
  assert.match(page, /id="importCorpusProgressBar"/);
  assert.match(script, /function afficherDialogueTraitementImport\(/);
  assert.match(script, /"Nombre de segments de texte", resume\.n_segments/);
  assert.match(script, /"Nombre d'occurrences", resume\.n_tokens/);
  assert.match(script, /"Nombre de formes", resume\.n_formes/);
  assert.match(script, /"Nombre d'hapax", resume\.n_hapax/);
  assert.match(script, /"Nombre de lemmes", resume\.n_lemmes/);
  assert.match(script, /"Nombre de formes actives", resume\.n_formes_actives/);
  assert.match(script, /"Nombre de formes supplémentaires", resume\.n_formes_supplementaires/);
  const bloc = script.slice(script.indexOf("const statistiques = ["), script.indexOf("statistiques.forEach"));
  assert.equal((bloc.match(/\["Nombre /g) || []).length, 7);
  assert.match(script, /if \(panneauAnnotation\?\.hidden\) return;/);
});

test("Importation : séparation visuelle entre titre, bouton, fichier et aide", () => {
  assert.match(panneauImport, /class="card section-card corpus-import-file-card"/);
  assert.match(panneauImport, /id="importCorpusTabFileInfo"/);
  assert.match(panneauImport, /class="field-help corpus-import-instructions"/);
  assert.match(css, /\.corpus-import-file-card\s*\{[^}]*display:\s*grid;[^}]*row-gap:\s*0\.9rem;/s);
  assert.match(css, /\.corpus-import-instructions\s*\{[^}]*margin:\s*1\.25rem 0 1\.5rem;/s);
});

test("Importation : la réussite et le cache terminent réellement la progression", () => {
  const section = script.slice(
    script.indexOf("function programmerPreparationCorpus("),
    script.indexOf("async function loadCorpusPreview(")
  );
  assert.match(section, /function terminerPreparationCorpus\(/);
  assert.match(section, /afficherDialogueTraitementImport\("termine"/);
  assert.match(section, /session\?\.reused === "completed" && session\.summary/);
  assert.match(section, /terminerPreparationCorpus\(revision, jobId, session\.summary, true\)/);
  assert.match(section, /terminerPreparationCorpus\(revision, jobId, statut\.summary, depuisCache, debutTraitement\)/);
  assert.doesNotMatch(section, /performance\.now\(\) - debutTraitement[\s\S]*?return;[\s\S]*?const signature/);
  assert.match(script, /if \(etat === "termine"\) \{\s*\/\/ Une confirmation de fin/);
  assert.match(script, /afficherDialogueTraitementImport\("masque", ""\)/);
});

test("Importation : les sept résultats conservent leurs chiffres rouges", () => {
  assert.match(css, /#analysisSummary \.summary-grid--corpus-chd \.summary-value,\s*#preparationCorpusCard \.summary-grid \.summary-value\s*\{\s*color: #9f1d20;/);
  assert.match(script, /nombre\.className = "summary-value"/);
});

test("Importation : sept bulles compactes et centrées comme dans la CHD", () => {
  const section = css.slice(
    css.indexOf("/* Les sept cartes du corpus importé"),
    css.indexOf("/* Espacement vertical explicite des étapes")
  );
  assert.match(section, /#preparationCorpusCard \.summary-grid/);
  assert.match(section, /#preparationCorpusCard \.summary-card/);
  assert.match(section, /width: min\(100%, 680px\);/);
  assert.match(section, /margin-inline: auto;/);
  assert.match(section, /justify-content: center;/);
  assert.match(section, /flex-wrap: wrap;/);
  assert.match(section, /flex: 0 0 calc\(\(100% - 1\.8rem\) \/ 4\);/);
  assert.match(section, /min-height: 92px;/);
  assert.match(section, /animation: chd-damier-sequence-huit 12s ease-in-out infinite;/);
  assert.match(section, /animation-name: chd-damier-sequence-sept;/);
  assert.match(section, /animation-duration: 10\.5s;/);
  assert.match(section, /animation-delay: -10\.5s;/);
  assert.match(section, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(section, /animation: none;/);
  assert.match(script, /const statistiques = \[/);
  const bloc = script.slice(script.indexOf("const statistiques = ["), script.indexOf("statistiques.forEach"));
  assert.equal((bloc.match(/\["Nombre /g) || []).length, 7);
});

test("Importation : récapitulatif discret des paramètres réellement validés", () => {
  assert.match(panneauImport, /id="preparationCorpusParametres"[^>]*hidden/);
  assert.match(panneauImport, /id="preparationCorpusParametresContenu"/);
  assert.match(css, /\.import-corpus-recap-content\s*\{[^}]*font-size:\s*0\.76rem;/s);
  assert.match(script, /function construireRecapitulatifParametresImport\(configuration\)/);
  assert.match(script, /etatPreparationCorpus\.configurationValidee = etatPreparationCorpus\.configurationEnCours/);
  assert.match(script, /etatPreparationCorpus\.configurationEnCours = configuration/);
  for (const parametre of [
    "mode_segmentation", "segment_size", "min_docfreq", "source_dictionnaire",
    "lexique_utiliser_lemmes", "expression_utiliser_dictionnaire", "utiliser_add_expression",
    "nettoyage_caracteres", "supprimer_ponctuation", "supprimer_chiffres",
    "supprimer_apostrophes", "remplacer_tirets_espaces", "retirer_stopwords",
    "filtrage_morpho", "pos_lexique_a_conserver", "pos_lexique_supplementaires",
    "morpho_exclure_etre_verbe", "morpho_exclure_avoir_verbe",
    "morpho_forcer_verbes_sup", "morpho_conserver_hors_lexique"
  ]) {
    const bloc = script.slice(
      script.indexOf("function construireRecapitulatifParametresImport("),
      script.indexOf("function afficherRecapitulatifParametresImport(")
    );
    assert.ok(bloc.includes(`configuration.${parametre}`), `Paramètre absent du récapitulatif : ${parametre}`);
  }
});

test("Importation : aucun doublon de sélection de corpus dans la colonne latérale", () => {
  const colonneLaterale = page.slice(page.indexOf('<aside class="sidebar">'), page.indexOf('<main class="content">'));
  assert.doesNotMatch(colonneLaterale, /id="importCorpusBtn"/);
  assert.doesNotMatch(colonneLaterale, /id="corpusFile"/);
  assert.doesNotMatch(colonneLaterale, /id="fileInfo"/);
  assert.match(panneauImport, /id="importCorpusTabBtn"/);
  assert.match(panneauImport, /id="corpusFile" type="file"/);
  assert.match(panneauImport, /id="importCorpusTabFileInfo"/);
  assert.match(script, /const fileInfo = importCorpusTabFileInfo;/);
  assert.match(script, /importCorpusTabBtn\?\.addEventListener\("click", ouvrirImportationCorpus\)/);
  assert.doesNotMatch(script, /importCorpusBtn\.addEventListener/);
  assert.doesNotMatch(script, /synchroniserNomFichierCorpus\(/);
});

test("Journal debug : nom IRaMuTeQ-lab dans les messages anciens et nouveaux", () => {
  assert.match(script, /function normaliserNomApplicationJournal\(message\)/);
  assert.match(script, /normaliserNomApplicationJournal\(message\)/);
  assert.match(script, /Lancement du job IRaMuTeQ-lab/);
  assert.doesNotMatch(script, /Lancement du job IRaMuTeQ Lite/);
  assert.match(script, /RUNNING_ANALYSIS_STORAGE_KEY = "iramuteq-lite-running-analysis"/);
});

test("Journal debug : les anciennes graphies sont normalisées sans altérer les chemins techniques", () => {
  const debut = script.indexOf("function normaliserNomApplicationJournal(");
  const fin = script.indexOf("function log(", debut);
  assert.ok(debut >= 0 && fin > debut);
  const fonction = new Function(
    script.slice(debut, fin) + "\nreturn normaliserNomApplicationJournal;"
  )();
  assert.equal(
    fonction("Statistiques CHD : calcul IRaMuTeQ-lite (contingence classe x terme)."),
    "Statistiques CHD : calcul IRaMuTeQ-lab (contingence classe x terme)."
  );
  assert.equal(
    fonction("[info] Ticket utilisateur actif. Lancement du job IRaMuTeQ Lite."),
    "[info] Ticket utilisateur actif. Lancement du job IRaMuTeQ-lab."
  );
  assert.equal(
    fonction("Mode IRAMUTEQ-LITE : nuages."),
    "Mode IRaMuTeQ-lab : nuages."
  );
  assert.equal(fonction("/tmp/iramuteq-lite-data"), "/tmp/iramuteq-lite-data");
  assert.equal(fonction("iramuteq-lite-running-analysis"), "iramuteq-lite-running-analysis");
});

test("Importation : le bouton de validation est rouge et affiche Importer", () => {
  assert.match(panneauImport, /id="validerImportCorpusBtn" class="primary-button" type="button">Importer<\/button>/);
  assert.match(css, /#validerImportCorpusBtn\s*\{\s*background:\s*#9f1d20;/);
  assert.match(css, /#validerImportCorpusBtn:not\(:disabled\):hover/);
  assert.match(script, /validerImportCorpusBtn\.textContent = etatPreparationCorpus\.statut === "calcul"/);
  assert.match(script, /\? "Importation en cours\.\.\."\s*:\s*"Importer"/);
  assert.doesNotMatch(script, /"Valider de nouveau les paramètres"/);
  assert.doesNotMatch(script, /"Valider et préparer le corpus"/);
});

test("Corpus importé : aucun bouton Recalculer, importation conservée", () => {
  assert.doesNotMatch(panneauImport, /id="relancerPreparationCorpusBtn"/);
  assert.doesNotMatch(panneauImport, />Recalculer<\/button>/);
  assert.doesNotMatch(script, /relancerPreparationCorpusBtn/);
  assert.match(panneauImport, /<h3>Corpus importé<\/h3>/);
  assert.match(panneauImport, /id="validerImportCorpusBtn"/);
  assert.match(script, /validerImportCorpusBtn\?\.addEventListener\("click", \(\) => programmerPreparationCorpus\(0\)\)/);
});

test("Importation : réglages historiques de ponctuation cochés par défaut", () => {
  assert.match(panneauImport, /<input id="cleanChars" type="checkbox" checked\s*\/>/);
  assert.match(panneauImport, /<input id="removePunctuation" type="checkbox" checked\s*\/>/);
  assert.match(panneauImport, /Supprimer la ponctuation après la segmentation \(IRaMuTeQ 3\.0\)/);
  assert.match(script, /setChecked\("cleanChars", manualReplayConfig\.nettoyage_caracteres\)/);
  assert.match(script, /setChecked\("removePunctuation", manualReplayConfig\.supprimer_ponctuation\)/);
});


// Vérifier que les nouveaux indicateurs viennent du pipeline lexical réel.
test("Importation : lemmes et formes supplémentaires calculés avant le seuil CHD", () => {
  const pipeline = readFileSync("backend/r/pipeline_pretraitement.R", "utf8");
  const runner = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
  const runtime = readFileSync("webapp/runtime.py", "utf8");
  const positionLemmes = pipeline.indexOf("nombre_lemmes <- as.integer(quanteda::nfeat(dfm_obj))");
  const positionFiltre = pipeline.indexOf("dfm_obj <- filtrer_formes_par_occurrences");
  assert.ok(positionLemmes > 0 && positionFiltre > positionLemmes);
  assert.match(pipeline, /nombre_formes_actives <- as.integer\(length\(frequences_actives\)\)/);
  assert.match(pipeline, /max\(0L, nombre_lemmes - nombre_formes_actives\)/);
  assert.match(pipeline, /n_lemmes = nombre_lemmes/);
  assert.match(pipeline, /n_formes_supplementaires = nombre_formes_supplementaires/);
  assert.match(runner, /n_lemmes = stats\$n_lemmes/);
  assert.match(runner, /n_formes_supplementaires = stats\$n_formes_supplementaires/);
  assert.match(runtime, /pipeline-lexical-v4/);
});

test("Importation : la seconde tokenisation dépend de la lemmatisation", () => {
  const pipeline = readFileSync("backend/r/pipeline_pretraitement.R", "utf8");
  assert.match(pipeline, /lemmatisation_dictionnaire <- !isTRUE\(utiliser_spacy\) &&/);
  assert.match(pipeline, /scalar_bool\(config\$lexique_utiliser_lemmes, TRUE\)/);
  assert.match(pipeline, /if \(isTRUE\(lemmatisation_dictionnaire\)\) \{\s*tok <- quanteda::tokens\(/);
  assert.match(pipeline, /\} else \{\s*tok <- tokeniser_uce_sans_lemmatisation\(/);
  assert.match(pipeline, /quanteda::as.tokens\(liste_mots\)/);
  assert.match(pipeline, /tok <- quanteda::tokens_tolower\(tok\)/);
  assert.match(pipeline, /tok <- quanteda::tokens_remove\(tok, pattern = stop_langue/);
  assert.match(pipeline, /dfm_obj <- quanteda::dfm\(tok\)/);
});

test("Cache lexical : les matrices antérieures sont invalidées après une correction de code", () => {
  const runtime = readFileSync("webapp/runtime.py", "utf8");
  const runner = readFileSync("backend/r/run_iramuteq_batch.R", "utf8");
  assert.match(runtime, /pipeline-lexical-v4/);
  assert.match(runtime, /chemin_pipeline = PROJECT_ROOT \/ "backend" \/ "r" \/ "pipeline_pretraitement.R"/);
  assert.match(runtime, /hashlib\.sha256\(chemin_pipeline\.read_bytes\(\)\)\.digest\(\)/);
  assert.match(runner, /empreinte_pipeline_lexical <- unname\(tools::md5sum\(/);
  assert.match(runner, /identical\(as.character\(cache_lu\$pipeline_md5\), as.character\(empreinte_pipeline_lexical\)\)/);
  assert.match(runner, /pipeline_md5 = unname\(tools::md5sum\(/);
});

test("CHD : les sept statistiques de l'importation et le nombre de classes sont affichés", () => {
  const debut = script.indexOf("function renderAnalysisSummary(summary)");
  const fin = script.indexOf("function appendDiscriminationConfigurationDetails(", debut);
  assert.ok(debut >= 0 && fin > debut);
  const bloc = script.slice(debut, fin);
  const metriques = [
    ["Nombre de segments de texte", "n_segments"],
    ["Nombre d'occurrences", "n_tokens"],
    ["Nombre de formes", "n_formes"],
    ["Nombre d'hapax", "n_hapax"],
    ["Nombre de lemmes", "n_lemmes"],
    ["Nombre de formes actives", "n_formes_actives"],
    ["Nombre de formes supplémentaires", "n_formes_supplementaires"],
    ["Nombre de classes", "n_classes"]
  ];
  for (const [libelle, cle] of metriques) {
    assert.ok(
      bloc.includes(`["${libelle}", summary.${cle}]`),
      `Indicateur CHD absent : ${libelle}`
    );
  }
  assert.match(bloc, /Object\.prototype\.hasOwnProperty\.call\(summary, "n_classes"\)/);
  assert.match(bloc, /creerGrilleIndicateurs\(indicateurs, estSyntheseChd\)/);
  assert.match(bloc, /summary-grid--corpus-chd/);
  // Les styles communs sont regroupés sous les sélecteurs CHD et importation.
  assert.match(css, /#analysisSummary \.summary-grid--corpus-chd,\s*#preparationCorpusCard \.summary-grid\s*\{\s*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
  assert.match(css, /#analysisSummary \.summary-grid--corpus-chd \.summary-card,\s*#preparationCorpusCard \.summary-grid \.summary-card\s*\{[\s\S]*?min-height: 92px;/);
  assert.match(css, /#analysisSummary \.summary-grid--corpus-chd \.summary-card,\s*#preparationCorpusCard \.summary-grid \.summary-card\s*\{[\s\S]*?animation: chd-damier-sequence-huit 12s ease-in-out infinite;/);
  assert.match(css, /#analysisSummary \.summary-grid--corpus-chd \.summary-value,\s*#preparationCorpusCard \.summary-grid \.summary-value\s*\{\s*color: #9f1d20;/);
});

test("Synthèse CHD : damier séquentiel compact et mouvement réduit", () => {
  const debutSection = css.indexOf("/* Les sept cartes du corpus importé");
  const finSection = css.indexOf("/* Espacement vertical explicite des étapes", debutSection);
  assert.ok(debutSection >= 0 && finSection > debutSection);
  const section = css.slice(debutSection, finSection);
  assert.ok(section.length > 0);
  assert.match(section, /width: min\(100%, 680px\);/);
  assert.match(section, /margin-inline: auto;/);
  assert.match(section, /min-height: 92px;/);
  assert.doesNotMatch(section, /aspect-ratio: 1 \/ 1;/);
  assert.match(section, /@keyframes chd-damier-sequence-huit/);
  assert.match(section, /animation-delay: -10\.5s;/);
  assert.match(section, /background-color: var\(--couleur-damier\);/);
  assert.match(section, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(section, /animation: none;/);
  assert.match(section, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(section, /grid-template-columns: minmax\(0, 240px\);/);
});

test("CHD : un même corpus permet plusieurs analyses sans nouvel import", () => {
  const etat = script.slice(script.indexOf("const etatPreparationCorpus ="), script.indexOf("function normaliserConfigurationImportCorpus"));
  const validation = script.slice(script.indexOf("function terminerPreparationCorpus("), script.indexOf("async function lancerPreparationCorpus("));
  const nouveauCorpus = script.slice(script.indexOf("function reinitialiserPreparationCorpus()"), script.indexOf("function invaliderImportationCorpus()"));
  const modification = script.slice(script.indexOf("function invaliderImportationCorpus()"), script.indexOf("function programmerPreparationCorpus("));
  const dialogue = script.slice(script.indexOf("function openChdConfigDialog()"), script.indexOf("function closeChdConfigDialog()"));
  const lancement = script.slice(script.indexOf('async function startAnalysis(analysisKind = "chd")'), script.indexOf("initializeEnglishTranslation();"));
  assert.match(etat, /corpusDejaImporte: false/);
  assert.match(validation, /etatPreparationCorpus\.corpusDejaImporte = true;/);
  assert.match(nouveauCorpus, /etatPreparationCorpus\.corpusDejaImporte = false;/);
  assert.doesNotMatch(modification, /etatPreparationCorpus\.corpusDejaImporte = false;/);
  assert.match(dialogue, /etatPreparationCorpus\.corpusDejaImporte/);
  assert.doesNotMatch(dialogue, /const importationValidee = Boolean\(appState\.corpusText\) &&\s*etatPreparationCorpus\.statut === "pret"/);
  assert.match(lancement, /if \(!etatPreparationCorpus\.corpusDejaImporte\) \{/);
  assert.match(lancement, /if \(etatPreparationCorpus\.signaturePrete !== actuelle\) \{/);
  assert.match(lancement, /config\.preparation_cache_id = etatPreparationCorpus\.cacheId;/);
  assert.match(lancement, /etatPreparationCorpus\.synthese = summary;/);
  assert.match(lancement, /etatPreparationCorpus\.corpusDejaImporte = true;/);
});

test("Corpus importé et CHD : mêmes dimensions, séquence et centrage", () => {
  const section = css.slice(
    css.indexOf("/* Les sept cartes du corpus importé"),
    css.indexOf("/* Espacement vertical explicite des étapes")
  );
  assert.match(section, /#analysisSummary \.summary-grid--corpus-chd,\s*#preparationCorpusCard \.summary-grid/);
  assert.match(section, /#analysisSummary \.summary-grid--corpus-chd \.summary-card,\s*#preparationCorpusCard \.summary-grid \.summary-card/);
  assert.match(section, /width: min\(100%, 680px\);/);
  assert.match(section, /margin-inline: auto;/);
  assert.match(section, /#preparationCorpusCard \.summary-grid \{\s*display: flex;\s*flex-wrap: wrap;\s*justify-content: center;/);
  assert.match(section, /#preparationCorpusCard \.summary-card \{\s*flex: 0 0 calc\(\(100% - 1\.8rem\) \/ 4\);/);
  assert.match(section, /animation: chd-damier-sequence-huit 12s ease-in-out infinite;/);
  assert.match(section, /animation-name: chd-damier-sequence-sept;/);
  assert.match(section, /animation-duration: 10\.5s;/);
  assert.match(section, /animation-delay: -10\.5s;/);
  assert.match(section, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(section, /animation: none;/);
});
test("Damier séquentiel : huit cartes CHD puis sept cartes importées", () => {
  const section = css.slice(
    css.indexOf("/* Les sept cartes du corpus importé"),
    css.indexOf("/* Espacement vertical explicite des étapes")
  );
  assert.ok(section.length > 0);
  assert.doesNotMatch(section, /chd-damier-pulsation/);
  const chd = [...section.matchAll(/#analysisSummary \.summary-grid--corpus-chd \.summary-card:nth-child\((\d+)\) \{ animation-delay: (-?[\d.]+)s; \}/g)];
  const importation = [...section.matchAll(/#preparationCorpusCard \.summary-grid \.summary-card:nth-child\((\d+)\) \{ animation-delay: (-?[\d.]+)s; \}/g)];
  assert.equal(chd.length, 8);
  assert.equal(importation.length, 7);
  for (const [cases, effectif, duree] of [[chd, 8, 12], [importation, 7, 10.5]]) {
    for (let i = 0; i < effectif; i++) {
      assert.equal(Number(cases[i][1]), i + 1);
      const retard = Number(cases[i][2]);
      assert.equal(retard, i === 0 ? 0 : -duree + i * 1.5);
    }
  }
  assert.match(section, /@keyframes chd-damier-sequence-huit/);
  assert.match(section, /@keyframes chd-damier-sequence-sept/);
  assert.match(section, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(section, /animation: none;/);
});