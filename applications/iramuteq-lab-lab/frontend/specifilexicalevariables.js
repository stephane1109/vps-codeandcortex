import {
  lireCsvSpecificites,
  dessinerGraphiqueSpecificites
} from "./graphique_specificites_variables.js?v=20261229-carte-copie-methode";
import {
  copierTableauSpecificites,
  copierGraphiqueSpecificites,
  creerBoutonCopieSpecificites
} from "./copie_specificites_variables.js?v=20261229-carte-copie-methode";

// Interface indépendante pour les spécificités de toutes les formes.
// Ne modifie pas le gestionnaire historique des spécificités par terme.

const el = (identifiant) => document.getElementById(identifiant);
const choixAnalyse = el("specVarsAnalyse");
const choixVariable = el("specVarsVariable");
const choixIndice = el("specVarsIndice");
const boutonCalculer = el("specVarsLancer");
const boutonTelecharger = el("specVarsTelecharger");
const zoneStatut = el("specVarsStatut");
const zoneResultats = el("specVarsResultats");
const zoneGraphique = el("specVarsGraphique");
const optionsGraphique = el("specVarsGraphiqueOptions");
const choixNombreMots = el("specVarsNombreMots");
let lignesGraphique = [];
let variableGraphique = "";
let contenuCsv = "";
let generationEtat = 0;
let analyseDuDernierCalcul = "";
const panneauSpecificites = document.querySelector('[data-panel="specificites"]');

// Ne jamais conserver un tableau ou un graphique lié à une CHD supprimée.
function viderResultatsSpecificites() {
  contenuCsv = "";
  lignesGraphique = [];
  variableGraphique = "";
  analyseDuDernierCalcul = "";
  if (zoneResultats) zoneResultats.replaceChildren();
  if (zoneGraphique) zoneGraphique.replaceChildren();
  if (boutonTelecharger) boutonTelecharger.hidden = true;
  if (optionsGraphique) optionsGraphique.hidden = true;

  const filtres = el("specVarsFiltres");
  const modalite = el("specVarsModalite");
  if (filtres) filtres.hidden = true;
  if (modalite) {
    modalite.replaceChildren();
    ajouterOption(modalite, "", "Toutes les modalités");
  }
  if (choixNombreMots) choixNombreMots.value = "25";
  if (boutonCalculer) boutonCalculer.disabled = !choixAnalyse?.value || !choixVariable?.value;
}

function afficherStatut(message, erreur = false) {
  if (!zoneStatut) return;
  zoneStatut.textContent = String(message);
  zoneStatut.classList.toggle("is-error", Boolean(erreur));
}

function ajouterOption(selecteur, valeur, libelle) {
  const option = document.createElement("option");
  option.value = valeur;
  option.textContent = libelle;
  selecteur.appendChild(option);
}

async function demanderJson(url, options = {}) {
  const reponse = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
  });
  let donnees;
  try {
    donnees = await reponse.json();
  } catch (_erreur) {
    throw new Error("Réponse inattendue du serveur.");
  }
  if (!reponse.ok) {
    throw new Error(String(donnees?.detail || donnees?.message || "Erreur du serveur."));
  }
  return donnees;
}

async function chargerVariables(version = generationEtat) {
  choixVariable.replaceChildren();
  ajouterOption(choixVariable, "", "Choisir une variable étoilée");
  boutonCalculer.disabled = true;
  const identifiant = choixAnalyse.value;
  if (!identifiant) {
    afficherStatut("Sélectionnez d'abord une CHD terminée.");
    return;
  }
  afficherStatut("Lecture des variables étoilées de la CHD sélectionnée...");
  const resultat = await demanderJson(
    `/api/analyses/${encodeURIComponent(identifiant)}/specificities/options`
  );
  if (version !== generationEtat || identifiant !== choixAnalyse.value) return;
  const variables = (Array.isArray(resultat.variables) ? resultat.variables : [])
    .filter((variable) => String(variable?.id || "").startsWith("*"));
  variables.forEach((variable) => {
    const modalites = Array.isArray(variable.modalities) ? variable.modalities : [];
    ajouterOption(
      choixVariable,
      String(variable.id),
      `${variable.label || variable.id} (${modalites.join(" / ")})`
    );
  });
  if (variables.length) {
    const source = variables.find((variable) => String(variable.id) === "*source");
    choixVariable.value = String(source?.id || variables[0].id);
    boutonCalculer.disabled = false;
    afficherStatut(
      `${variables.length} variable(s) étoilée(s) disponibles. ` +
      "Vous pouvez changer la sélection puis calculer les spécificités."
    );
  } else {
    afficherStatut(
      "Cette CHD ne contient pas de variable étoilée avec au moins deux modalités. " +
      "Vérifiez que les en-têtes contiennent par exemple *source_original " +
      "et *source_ia, puis relancez une CHD sur ce corpus.",
      true
    );
  }
}

async function chargerAnalyses() {
  if (!choixAnalyse) return;
  // Chaque chargement plus récent invalide les réponses réseau précédentes.
  const version = ++generationEtat;
  try {
    afficherStatut("Lecture des CHD enregistrées...");
    const ancienneAnalyse = choixAnalyse.value;
    const resultat = await demanderJson("/api/analyses");
    if (version !== generationEtat) return;
    const analyses = (Array.isArray(resultat.analyses) ? resultat.analyses : [])
      .filter((analyse) =>
        analyse && analyse.analysisKind === "chd" &&
        analyse.completed === true && analyse.success !== false
      );
    choixAnalyse.replaceChildren();
    ajouterOption(choixAnalyse, "", "Sélectionner une CHD terminée");
    analyses.forEach((analyse) => {
      const libelle = String(analyse.corpusName || analyse.folderName || analyse.id);
      ajouterOption(choixAnalyse, String(analyse.id), libelle);
    });
    if (analyses.some((analyse) => String(analyse.id) === ancienneAnalyse)) {
      choixAnalyse.value = ancienneAnalyse;
    } else if (analyses.length) {
      // Choisir la dernière CHD terminée si la précédente a disparu.
      choixAnalyse.value = String(analyses[0].id);
    }
    if (choixAnalyse.value !== ancienneAnalyse || !analyses.length) {
      viderResultatsSpecificites();
    }
    if (!analyses.length) {
      choixVariable.replaceChildren();
      ajouterOption(choixVariable, "", "Aucune variable disponible");
      boutonCalculer.disabled = true;
      afficherStatut("Aucune CHD terminée dans l'historique. Les résultats des spécificités ont été réinitialisés.");
      return;
    }
    await chargerVariables(version);
  } catch (erreur) {
    if (version === generationEtat) afficherStatut(erreur.message || String(erreur), true);
  }
}

function afficherTableau(entetes, lignes, resume, lignesCompletes = null) {
  zoneResultats.replaceChildren();
  const blocFiltres = el("specVarsFiltres");
  const choixModalite = el("specVarsModalite");
  // Utiliser la méthode réellement calculée, pas la valeur actuelle du sélecteur.
  const methode = resume.index === "hypergeo" ? "Lafon (loi hypergéométrique)" :
    resume.index === "chi2" ? "χ² (khi-deux)" : String(resume.index_label || "Méthode non renseignée");
  const actualiserGraphique = () => {
    if (!zoneGraphique || !lignesGraphique.length) return;
    dessinerGraphiqueSpecificites(zoneGraphique, lignesGraphique, {
      variable: variableGraphique,
      nombreMots: Number(choixNombreMots?.value || 25),
      modalite: choixModalite?.value || "",
      significatifs: true,
      methode,
      creerBoutonCopie: (svg) => creerBoutonCopieSpecificites("Copier l’image",
        () => copierGraphiqueSpecificites(svg))
    });
  };
  if (choixNombreMots) choixNombreMots.onchange = actualiserGraphique;
  if (optionsGraphique) optionsGraphique.hidden = !lignesGraphique.length;
  const indiceModalite = entetes.indexOf("modalite");
  const indiceForme = entetes.indexOf("forme");
  // La recherche tolère la casse et les accents, sans modifier les formes du corpus.
  const normaliserRecherche = (valeur) => String(valeur ?? "")
    .normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr").trim();
  const indiceP = entetes.indexOf("p_value");
  const indiceScore = entetes.indexOf("score_specificite");
  // Le surlignage et le filtre reposent sur le même seuil de p-value brute.
  const estSignificative = (ligne) => {
    if (indiceP < 0 || String(ligne[indiceP] ?? "").trim() === "") return false;
    const p = Number(ligne[indiceP]);
    return Number.isFinite(p) && p >= 0 && p <= 0.05;
  };

  const modalites = Array.isArray(resume.modalities) && resume.modalities.length
    ? resume.modalities
    : [...new Set(lignes.map((ligne) => ligne[indiceModalite]))];
  choixModalite.replaceChildren();
  ajouterOption(choixModalite, "", "Toutes les modalités");
  modalites.forEach((modalite) => {
    ajouterOption(choixModalite, String(modalite), String(modalite));
  });
  blocFiltres.hidden = false;

  const titreTableau = document.createElement("h4");
  titreTableau.textContent = `Spécificités lexicales — ${methode}`;
  zoneResultats.appendChild(titreTableau);
  const metadonnees = document.createElement("p");
  metadonnees.textContent = (
    `${resume.variable_label || resume.variable || ""} : ` +
    `${resume.n_forms || 0} formes, ${resume.n_modalities || 0} modalités, ` +
    `${resume.n_comparisons || 0} comparaisons. ` +
    "Seules les spécificités significatives (p-value ≤ 0,05) sont affichées. " +
    "Le CSV contient toutes les formes."
  );
  zoneResultats.appendChild(metadonnees);

  const blocRecherche = document.createElement("div");
  blocRecherche.className = "form-grid";
  const libelleRecherche = document.createElement("label");
  libelleRecherche.htmlFor = "specVarsRecherche";
  libelleRecherche.textContent = "Rechercher un mot";
  const champRecherche = document.createElement("input");
  champRecherche.id = "specVarsRecherche";
  champRecherche.type = "search";
  champRecherche.placeholder = "Mot ou fragment de mot";
  champRecherche.autocomplete = "off";
  libelleRecherche.appendChild(champRecherche);
  blocRecherche.appendChild(libelleRecherche);
  zoneResultats.appendChild(blocRecherche);

  const information = document.createElement("p");
  information.className = "result-table-caption";
  const barreTableau = document.createElement("div");
  barreTableau.className = "result-table-toolbar";
  barreTableau.appendChild(information);
  let lignesAffichees = [];
  const boutonCopie = creerBoutonCopieSpecificites("Copier le tableau",
    () => copierTableauSpecificites(entetes, lignesAffichees, methode));
  barreTableau.appendChild(boutonCopie);
  zoneResultats.appendChild(barreTableau);

  const conteneur = document.createElement("div");
  conteneur.className = "result-table-wrap";
  const table = document.createElement("table");
  table.className = "result-table specificites-table-compact";
  const libelles = {
    variable: ["Variable", "Variable étoilée"],
    modalite: ["Modalité", "Modalité de la variable"],
    forme: ["Forme", "Forme lexicale"],
    occurrences_modalite: ["Observées", "Occurrences observées de la forme dans la modalité"],
    occurrences_attendues: ["Attendues", "Occurrences attendues de la forme dans la modalité"],
    occurrences_totales_forme: ["Total forme", "Occurrences totales de la forme dans le corpus"],
    total_occurrences_modalite: ["Total modalité", "Nombre total d’occurrences dans la modalité"],
    score_specificite: ["Score", "Score de spécificité signé"],
    p_value: ["p-value", "p-value brute"],
    interpretation: ["Interprétation", "Surreprésentation ou sous-représentation"],
  };
  const entete = document.createElement("thead");
  const ligneEntete = document.createElement("tr");
  entetes.forEach((nom) => {
    const cellule = document.createElement("th");
    cellule.textContent = libelles[nom]?.[0] || String(nom);
    cellule.title = libelles[nom]?.[1] || String(nom);
    ligneEntete.appendChild(cellule);
  });
  entete.appendChild(ligneEntete);
  table.appendChild(entete);
  const corps = document.createElement("tbody");
  table.appendChild(corps);
  conteneur.appendChild(table);
  zoneResultats.appendChild(conteneur);

  const actualiser = () => {
    const modalite = choixModalite.value;
    const recherche = normaliserRecherche(champRecherche.value);
    // Avec une recherche, parcourir le CSV complet plutôt que l’aperçu limité.
    const source = recherche && Array.isArray(lignesCompletes)
      ? lignesCompletes
          .filter((ligne) => normaliserRecherche(ligne.forme).includes(recherche) &&
            (!modalite || String(ligne.modalite) === modalite))
          .map((ligne) => entetes.map((nom) => ligne[nom] ?? ""))
      : lignes;
    const retenues = source.filter((ligne) =>
      (!modalite || String(ligne[indiceModalite]) === modalite) &&
      (!recherche || (indiceForme >= 0 && normaliserRecherche(ligne[indiceForme]).includes(recherche))) &&
      estSignificative(ligne)
    );
    lignesAffichees = retenues;
    boutonCopie.disabled = !retenues.length;
    boutonCopie.textContent = "Copier le tableau";
    corps.replaceChildren();
    retenues.forEach((ligne) => {
      const tr = document.createElement("tr");
      if (estSignificative(ligne)) {
        const scoreBrut = String(ligne[indiceScore] ?? "").trim();
        const score = scoreBrut === "Inf" ? Infinity :
          scoreBrut === "-Inf" ? -Infinity : Number(scoreBrut);
        if (score > 0) tr.classList.add("specificites-variable-surrepresentee");
        else if (score < 0) tr.classList.add("specificites-variable-sousrepresentee");
      }
      ligne.forEach((valeur) => {
        const cellule = document.createElement("td");
        cellule.textContent = String(valeur ?? "");
        tr.appendChild(cellule);
      });
      corps.appendChild(tr);
    });
    information.textContent = retenues.length
      ? `${retenues.length} spécificité(s) significative(s) ${recherche ? "trouvée(s)." : "affichée(s) dans l’aperçu."}`
      : "Aucune spécificité significative au seuil de 5 % pour cette sélection.";
  };
  champRecherche.oninput = actualiser;
  choixModalite.onchange = () => {
    actualiser();
    actualiserGraphique();
  };
  actualiser();
  actualiserGraphique();
}

async function lancerCalcul() {
  if (!choixAnalyse.value || !choixVariable.value) {
    afficherStatut("Sélectionnez une CHD et une variable étoilée.", true);
    return;
  }
  const version = generationEtat;
  const analyseInitiale = choixAnalyse.value;
  boutonCalculer.disabled = true;
  viderResultatsSpecificites();
  boutonCalculer.disabled = true;
  afficherStatut("Calcul indépendant des spécificités lexicales en cours...");
  try {
    const resultat = await demanderJson(
      `/api/analyses/${encodeURIComponent(choixAnalyse.value)}/specificities/variables`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variable: choixVariable.value,
          index: choixIndice.value,
        }),
      }
    );
    // Une suppression effectuée pendant le calcul rend sa réponse obsolète.
    if (version !== generationEtat || analyseInitiale !== choixAnalyse.value) return;
    contenuCsv = String(resultat.csv || "");
    analyseDuDernierCalcul = analyseInitiale;
    lignesGraphique = lireCsvSpecificites(contenuCsv);
    variableGraphique = String(resultat.summary?.variable || choixVariable.value);
    afficherTableau(resultat.headers || [], resultat.rows || [], resultat.summary || {}, lignesGraphique);
    boutonTelecharger.hidden = !contenuCsv;
    afficherStatut("Calcul terminé. Le CSV complet est disponible au téléchargement.");
  } catch (erreur) {
    if (version === generationEtat) afficherStatut(erreur.message || String(erreur), true);
  } finally {
    if (version === generationEtat) {
      boutonCalculer.disabled = !choixAnalyse?.value || !choixVariable?.value;
    }
  }
}

choixAnalyse?.addEventListener("change", () => {
  const version = ++generationEtat;
  viderResultatsSpecificites();
  chargerVariables(version).catch((erreur) => {
    if (version === generationEtat) afficherStatut(erreur.message, true);
  });
});
choixVariable?.addEventListener("change", () => {
  ++generationEtat;
  viderResultatsSpecificites();
});
boutonCalculer?.addEventListener("click", () => { void lancerCalcul(); });
boutonTelecharger?.addEventListener("click", () => {
  if (!contenuCsv) return;
  const adresse = URL.createObjectURL(new Blob(
    ["\ufeff", contenuCsv], { type: "text/csv;charset=utf-8" }
  ));
  const lien = document.createElement("a");
  lien.href = adresse;
  lien.download = "specificites_formes_variables.csv";
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  URL.revokeObjectURL(adresse);
});
// La suppression d'une CHD annule aussi ses résultats lexicaux dérivés.
window.addEventListener("iramuteq:historique-supprime", (evenement) => {
  const supprimes = new Set(
    (Array.isArray(evenement?.detail?.analysisIds) ? evenement.detail.analysisIds : [])
      .map((identifiant) => String(identifiant))
  );
  if (supprimes.has(choixAnalyse?.value || "") ||
      supprimes.has(analyseDuDernierCalcul)) {
    ++generationEtat;
    viderResultatsSpecificites();
    if (choixAnalyse) choixAnalyse.value = "";
    if (choixVariable) {
      choixVariable.replaceChildren();
      ajouterOption(choixVariable, "", "Choisir une variable étoilée");
    }
    if (boutonCalculer) boutonCalculer.disabled = true;
    afficherStatut("La CHD de référence a été supprimée : tableau, graphique et export réinitialisés.");
  }
  // Réévaluer la liste, même après une suppression individuelle.
  void chargerAnalyses();
});

document.querySelector('[data-tab-target="specificites"]')?.addEventListener(
  "click", () => { void chargerAnalyses(); }
);

// L'onglet peut aussi être ouvert directement par le gestionnaire d'historique.
// Observer son ouverture évite de laisser le menu de variables vide.
if (panneauSpecificites) {
  const observateur = new MutationObserver(() => {
    if (!panneauSpecificites.hidden) void chargerAnalyses();
  });
  observateur.observe(panneauSpecificites, {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  if (!panneauSpecificites.hidden) void chargerAnalyses();
}


    // Calcul en lot indépendant : même CHD et même variable que les sélecteurs existants.
    el("specLotLancer")?.addEventListener("click", async () => {
      const bouton = el("specLotLancer");
      const statut = el("specLotStatut");
      const termes = el("specLotFormes").value.trim();
      const analyse = choixAnalyse.value;
      const variable = choixVariable.value;
      if (!termes || !analyse || !variable) {
        statut.textContent = "Sélectionnez une CHD, une variable et saisissez les formes.";
        return;
      }
      bouton.disabled = true;
      statut.textContent = "Calcul des spécificités en lot en cours...";
      try {
        const reponse = await fetch(`/api/analyses/${encodeURIComponent(analyse)}/specificities/batch`, {
          method: "POST", credentials: "same-origin",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({terms: termes, variable})
        });
        if (!reponse.ok) {
          const erreur = await reponse.json();
          throw new Error(erreur.detail || "Le calcul a échoué.");
        }
        const archive = await reponse.blob();
        const adresse = URL.createObjectURL(archive);
        const lien = document.createElement("a");
        lien.href = adresse;
        lien.download = "specificites_lot.zip";
        document.body.appendChild(lien);
        lien.click();
        lien.remove();
        setTimeout(() => URL.revokeObjectURL(adresse), 1000);
        statut.textContent = `Calcul terminé : ${reponse.headers.get("X-Formes-Calculees")} forme(s) significative(s), ${reponse.headers.get("X-Formes-Absentes")} absente(s). Consultez formes_demandees.csv dans le ZIP.`;
      } catch (erreur) {
        statut.textContent = erreur.message || String(erreur);
      } finally {
        bouton.disabled = false;
      }
    });
