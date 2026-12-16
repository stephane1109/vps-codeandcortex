// Module indépendant consacré uniquement à l'intermédiarité lexicale.
// Les calculs utilisent le réseau pondéré avant toute réduction en arbre.
// Le module d'analyse de similitudes reste inchangé.

const URL_CYTOSCAPE = "https://cdn.jsdelivr.net/npm/cytoscape@3.30.4/+esm";
let elements = null;
let reseau = null;
let mesures = [];
let relations = [];
let versionSource = 0;
let derniereSource = "";
let motSelectionne = "";
let initialise = false;

function el(id) {
  return document.getElementById(id);
}

function lireNombre(valeur) {
  const texteBrut = String(valeur ?? "").trim();
  if (!texteBrut) return Number.NaN;
  const nombre = Number(texteBrut.replace(",", "."));
  return Number.isFinite(nombre) ? nombre : Number.NaN;
}

function trouverColonne(entetes, nom) {
  return entetes.findIndex((entete) =>
    String(entete).toLowerCase().trim() === nom.toLowerCase());
}



function format(valeur, chiffres = 5) {
  return Number.isFinite(valeur)
    ? valeur.toLocaleString("fr-FR", { maximumFractionDigits: chiffres })
    : "Non défini";
}

function texte(id, contenu) {
  const element = el(id);
  if (element) element.textContent = contenu;
}

function csvCellule(valeur) {
  const texteBrut = String(valeur ?? "");
  return '"' + texteBrut.replaceAll('"', '""') + '"';
}

function telechargerCsv() {
  if (!mesures.length) return;
  const entetes = ["mot", "communaute", "intermediarite_intercommunautaire", "intermediarite_globale"];
  const lignes = mesures.map((mot) => [mot.nom, mot.groupe, mot.inter, mot.globale]);
  const contenu = "\ufeff" + [entetes, ...lignes]
    .map((ligne) => ligne.map(csvCellule).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }));
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "intermediarite_lexicale.csv";
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

class TasMinimum {
  constructor() {
    this.valeurs = [];
  }

  inserer(distance, sommet) {
    const valeurs = this.valeurs;
    let position = valeurs.length;
    valeurs.push([distance, sommet]);
    while (position > 0) {
      const parent = Math.floor((position - 1) / 2);
      if (valeurs[parent][0] <= distance) break;
      valeurs[position] = valeurs[parent];
      position = parent;
    }
    valeurs[position] = [distance, sommet];
  }

  retirer() {
    const valeurs = this.valeurs;
    const premier = valeurs[0];
    const dernier = valeurs.pop();
    if (valeurs.length) {
      let position = 0;
      while (true) {
        const gauche = position * 2 + 1;
        if (gauche >= valeurs.length) break;
        const droite = gauche + 1;
        const enfant = droite < valeurs.length &&
          valeurs[droite][0] < valeurs[gauche][0] ? droite : gauche;
        if (valeurs[enfant][0] >= dernier[0]) break;
        valeurs[position] = valeurs[enfant];
        position = enfant;
      }
      valeurs[position] = dernier;
    }
    return premier;
  }

  get taille() {
    return this.valeurs.length;
  }
}

function construireDonnees(statistiques, liens) {
  const champs = ["mot", "communaute", "intermediarite"];
  const colonnes = Object.fromEntries(champs.map((nom) =>
    [nom, trouverColonne(statistiques.headers, nom)]));
  if (champs.some((nom) => colonnes[nom] < 0)) {
    throw new Error("Les mesures d'intermédiarité globale et les communautés sont absentes des exports.");
  }
  const mots = statistiques.rows.map((ligne) => ({
    nom: String(ligne[colonnes.mot] ?? "").trim(),
    groupe: Number(ligne[colonnes.communaute]),
    globale: lireNombre(ligne[colonnes.intermediarite]),
    inter: 0
  })).filter((mot) => mot.nom && Number.isFinite(mot.groupe));
  const indices = new Map(mots.map((mot, numero) => [mot.nom, numero]));
  if (indices.size !== mots.length) {
    throw new Error("Le CSV contient plusieurs sommets lexicaux du même nom.");
  }
  const colsLiens = ["mot_1", "mot_2", "poids"].map((nom) =>
    trouverColonne(liens.headers, nom));
  if (colsLiens.some((indice) => indice < 0)) {
    throw new Error("Le fichier des relations pondérées est incompatible.");
  }
  const liensValides = [];
  const voisinages = mots.map(() => []);
  for (const ligne of liens.rows) {
    const source = indices.get(String(ligne[colsLiens[0]] || "").trim());
    const cible = indices.get(String(ligne[colsLiens[1]] || "").trim());
    const poids = lireNombre(ligne[colsLiens[2]]);
    if (source === undefined || cible === undefined || source === cible ||
        !Number.isFinite(poids) || poids <= 0) continue;
    liensValides.push({ a: source, b: cible, poids });
    voisinages[source].push({ sommet: cible, distance: 1 / poids });
    voisinages[cible].push({ sommet: source, distance: 1 / poids });
  }
  return { mots, liens: liensValides, voisinages };
}

async function calculerIntermediarite(data, version) {
  const { mots, voisinages } = data;
  const n = mots.length;
  const brut = new Float64Array(n);
  const compteGroupes = new Map();
  for (const mot of mots) {
    compteGroupes.set(mot.groupe, (compteGroupes.get(mot.groupe) || 0) + 1);
  }
  const totalPaires = (n * n - [...compteGroupes.values()]
    .reduce((acc, x) => acc + x * x, 0)) / 2;
  for (let depart = 0; depart < n; depart++) {
    if (versionSource !== version) return false;
    const distances = new Float64Array(n).fill(Infinity);
    const chemins = new Float64Array(n);
    const predecesseurs = Array.from({ length: n }, () => []);
    const dependances = new Float64Array(n);
    const ordre = [];
    const marques = new Uint8Array(n);
    const tas = new TasMinimum();
    distances[depart] = 0;
    chemins[depart] = 1;
    tas.inserer(0, depart);

    while (tas.taille) {
      const [distance, sommet] = tas.retirer();
      if (marques[sommet] || distance > distances[sommet] + 1e-10) continue;
      marques[sommet] = 1;
      ordre.push(sommet);
      for (const lien of voisinages[sommet]) {
        const cible = lien.sommet;
        const proposition = distances[sommet] + lien.distance;
        const tolerance = 1e-10 * Math.max(1, proposition, distances[cible] === Infinity ? 1 : distances[cible]);
        if (proposition < distances[cible] - tolerance) {
          distances[cible] = proposition;
          chemins[cible] = chemins[sommet];
          predecesseurs[cible] = [sommet];
          tas.inserer(proposition, cible);
        } else if (Math.abs(proposition - distances[cible]) <= tolerance) {
          chemins[cible] += chemins[sommet];
          predecesseurs[cible].push(sommet);
        }
      }
    }

    for (let j = ordre.length - 1; j >= 0; j--) {
      const cible = ordre[j];
      if (!chemins[cible]) continue;
      const compterCible = mots[depart].groupe !== mots[cible].groupe ? 1 : 0;
      for (const precedent of predecesseurs[cible]) {
        dependances[precedent] += chemins[precedent] / chemins[cible] *
          (compterCible + dependances[cible]);
      }
      if (cible !== depart) brut[cible] += dependances[cible];
    }
    if ((depart + 1) % 12 === 0 || depart === n - 1) {
      texte("structuralSummary", "Calcul des chemins intercommunautaires : " +
        (depart + 1) + " / " + n + " mots.");
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  // Dans un graphe non orienté, chaque paire a été parcourue deux fois.
  // Le dénominateur exclut les paires ayant le mot étudié pour extrémité.
  for (let i = 0; i < n; i++) {
    const pairesAdmissibles = totalPaires - (n - compteGroupes.get(mots[i].groupe));
    mots[i].inter = pairesAdmissibles > 0
      ? Math.min(1, Math.max(0, brut[i] / (2 * pairesAdmissibles))) : 0;
  }
  return true;
}



function couleurGroupe(numero) {
  const couleurs = [
    "#317CB5", "#2B947A", "#9369A5", "#B68437",
    "#CE6978", "#718F4C", "#4A8492", "#A97856"
  ];
  return couleurs[Math.abs(numero - 1) % couleurs.length];
}

function selectionnerMot(mot) {
  motSelectionne = mot.nom;
  texte("structuralSelection",
    mot.nom + " (communauté C" + mot.groupe + ") : " +
    "intermédiarité intercommunautaire = " + format(mot.inter, 6) +
    " ; intermédiarité globale = " + format(mot.globale, 6) + "." +
    (mot.inter === 0
      ? " Aucun plus court chemin entre communautés ne passe par ce mot."
      : ""));
  if (reseau && !reseau.destroyed()) {
    reseau.nodes().removeClass("structural-choisi");
    reseau.elements().removeClass("structural-voisin");
    const cible = reseau.nodes().filter((noeud) =>
      noeud.data("type") === "mot" && noeud.data("nom") === mot.nom);
    if (cible.length) {
      cible.addClass("structural-choisi");
      cible.connectedEdges().addClass("structural-voisin");
    }
  }
}

function creerCellule(ligne, texteValeur, titre = false) {
  const cellule = document.createElement(titre ? "th" : "td");
  cellule.textContent = String(texteValeur);
  ligne.appendChild(cellule);
  return cellule;
}

function afficherTableau() {
  const cible = el("structuralTable");
  if (!cible) return;
  cible.replaceChildren();
  if (!mesures.length) return;
  const recherche = String(el("structuralSearch")?.value || "")
    .trim().toLocaleLowerCase("fr");
  const selection = mesures.filter((mot) =>
    !recherche || mot.nom.toLocaleLowerCase("fr").includes(recherche));
  const note = document.createElement("p");
  note.className = "field-help";
  note.textContent = selection.length + " mot(s) ; " +
    Math.min(selection.length, 100) + " affichés. Classement décroissant " +
    "de l'intermédiarité entre communautés.";
  cible.appendChild(note);
  const zone = document.createElement("div");
  zone.className = "result-table-wrap";
  const table = document.createElement("table");
  table.className = "result-table";
  const tete = document.createElement("thead");
  const ligneEntete = document.createElement("tr");
  [
    "Mot", "Communauté", "Intermédiarité intercommunautaire",
    "Intermédiarité globale"
  ].forEach((nom) => creerCellule(ligneEntete, nom, true));
  tete.appendChild(ligneEntete);
  table.appendChild(tete);
  const corps = document.createElement("tbody");
  for (const mot of selection.slice(0, 100)) {
    const ligne = document.createElement("tr");
    ligne.className = "structural-table-row";
    const celluleMot = document.createElement("td");
    const bouton = document.createElement("button");
    bouton.className = "cell-button";
    bouton.type = "button";
    bouton.textContent = mot.nom;
    bouton.addEventListener("click", () => selectionnerMot(mot));
    celluleMot.appendChild(bouton);
    ligne.appendChild(celluleMot);
    [
      "C" + mot.groupe, format(mot.inter, 6), format(mot.globale, 6)
    ].forEach((valeur) => creerCellule(ligne, valeur));
    corps.appendChild(ligne);
  }
  table.appendChild(corps);
  zone.appendChild(table);
  cible.appendChild(zone);
}

function creerSvg(nom, attributs = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", nom);
  for (const [cle, valeur] of Object.entries(attributs)) {
    element.setAttribute(cle, String(valeur));
  }
  return element;
}

function afficherClassement() {
  const cible = el("structuralScatter");
  if (!cible) return;
  cible.replaceChildren();
  const positifs = mesures.filter((mot) => Number.isFinite(mot.inter) && mot.inter > 0);
  if (!positifs.length) {
    cible.textContent = "Aucun mot ne se situe sur un plus court chemin " +
      "entre communautés dans le réseau et avec les paramètres retenus. " +
      "Les scores intercommunautaires sont tous nuls.";
    return;
  }
  const affiches = positifs.slice(0, 20);
  const largeur = 940, margeGauche = 180, margeDroite = 80;
  const haut = 35, hauteurLigne = 32, bas = 75;
  const hauteur = haut + affiches.length * hauteurLigne + bas;
  const largeurZone = largeur - margeGauche - margeDroite;
  const maximum = Math.max(...affiches.map((m) => m.inter));
  const x = (n) => margeGauche + (n / maximum) * largeurZone;
  const svg = creerSvg("svg", {
    viewBox: "0 0 " + largeur + " " + hauteur,
    role: "img", "aria-label": "Classement des mots par intermédiarité intercommunautaire"
  });
  svg.classList.add("structural-scatter-svg");
  for (let t = 0; t <= 4; t++) {
    const fraction = t / 4;
    const valeur = fraction * maximum;
    svg.appendChild(creerSvg("line", {
      x1: x(valeur), y1: haut - 8,
      x2: x(valeur), y2: hauteur - bas + 12,
      stroke: "currentColor", "stroke-opacity": fraction === 0 ? 0.4 : 0.12
    }));
    const graduation = creerSvg("text", {
      x: x(valeur), y: hauteur - bas + 34,
      "text-anchor": "middle", "font-size": 13, fill: "currentColor"
    });
    graduation.textContent = format(valeur, 4);
    svg.appendChild(graduation);
  }
  affiches.forEach((mot, index) => {
    const y = haut + index * hauteurLigne;
    const motEtiquette = creerSvg("text", {
      x: margeGauche - 12, y: y + 18,
      "text-anchor": "end", "font-size": 15, fill: "currentColor"
    });
    motEtiquette.textContent = mot.nom;
    svg.appendChild(motEtiquette);
    const barre = creerSvg("rect", {
      x: margeGauche, y: y + 3, width: Math.max(2, x(mot.inter) - margeGauche),
      height: 23, rx: 4, fill: couleurGroupe(mot.groupe),
      tabindex: 0, role: "button",
      "aria-label": mot.nom + " : intermédiarité " + format(mot.inter, 6)
    });
    const descriptif = creerSvg("title");
    descriptif.textContent = mot.nom + " (C" + mot.groupe + ") : " + format(mot.inter, 6);
    barre.appendChild(descriptif);
    barre.addEventListener("click", () => selectionnerMot(mot));
    barre.addEventListener("keydown", (evt) => {
      if (evt.key === "Enter" || evt.key === " ") {
        evt.preventDefault();
        selectionnerMot(mot);
      }
    });
    svg.appendChild(barre);
    const score = creerSvg("text", {
      x: x(mot.inter) + 8,
      y: y + 19, "text-anchor": "start",
      "font-size": 13, fill: "currentColor"
    });
    score.textContent = format(mot.inter, 4);
    svg.appendChild(score);
  });
  const axe = creerSvg("text", {
    x: margeGauche + largeurZone / 2, y: hauteur - 12,
    "text-anchor": "middle", "font-size": 16, fill: "currentColor"
  });
  axe.textContent = "Intermédiarité intercommunautaire (normalisée)";
  svg.appendChild(axe);
  cible.appendChild(svg);
}

async function afficherReseau() {
  const cible = el("structuralNetwork");
  if (!cible || !mesures.length) return;
  const panneau = document.querySelector('[data-panel="intermediarite_structurale"]');
  if (panneau?.hidden) return;
  if (reseau && !reseau.destroyed()) {
    reseau.resize();
    reseau.fit(undefined, 60);
    return;
  }
  texte("structuralNetworkStatus", "Préparation du réseau lexical interactif…");
  const version = versionSource;
  try {
    const module = await import(URL_CYTOSCAPE);
    if (version !== versionSource || panneau.hidden || !mesures.length) return;
    const cytoscape = module.default;
    const mots = mesures.slice(0, 28);
    // Garder des mots dans chacune des principales communautés.
    const principauxGroupes = [...new Set(mesures.slice(0, 50).map((m) => m.groupe))].slice(0, 6);
    for (const groupe of principauxGroupes) {
      for (const mot of mesures.filter((m) => m.groupe === groupe).slice(0, 4)) {
        if (!mots.includes(mot)) mots.push(mot);
      }
    }
    const visibles = mots.slice(0, 44);
    const ensemble = new Set(visibles.map((mot) => mot.nom));
    const groupes = [...new Set(visibles.map((mot) => mot.groupe))].sort((a, b) => a - b);
    const positions = new Map();
    const rayon = groupes.length < 3 ? 340 : 400 + groupes.length * 22;
    groupes.forEach((groupe, i) => {
      const angleCentre = i * 2 * Math.PI / Math.max(1, groupes.length);
      const centreX = groupes.length === 1 ? 0 : rayon * Math.cos(angleCentre);
      const centreY = groupes.length === 1 ? 0 : rayon * Math.sin(angleCentre);
      const membres = visibles.filter((mot) => mot.groupe === groupe);
      membres.forEach((mot, k) => {
        const angle = k * 2 * Math.PI / Math.max(1, membres.length);
        const rayonMot = membres.length === 1 ? 0 : 105;
        positions.set(mot.nom, {
          x: centreX + rayonMot * Math.cos(angle),
          y: centreY + rayonMot * Math.sin(angle)
        });
      });
    });
    const liensDisponibles = relations.filter((lien) =>
      ensemble.has(lien.aNom) && ensemble.has(lien.bNom));
    const externes = liensDisponibles.filter((lien) => lien.externe)
      .sort((a, b) => b.poids - a.poids).slice(0, 22);
    const internes = liensDisponibles.filter((lien) => !lien.externe)
      .sort((a, b) => b.poids - a.poids).slice(0, 64);
    const reseauElements = [
      ...groupes.map((groupe) => ({
        data: {
          id: "structure-communaute-" + groupe, label: "Communauté " + groupe,
          type: "communaute", couleur: couleurGroupe(groupe)
        }
      })),
      ...visibles.map((mot) => ({
        data: {
          id: "structure-mot-" + mot.nom,
          parent: "structure-communaute-" + mot.groupe,
          type: "mot", nom: mot.nom, label: mot.nom,
          couleur: couleurGroupe(mot.groupe),
          important: mot.inter > 0 &&
            mot.inter >= mesures[Math.min(9, mesures.length - 1)].inter ? 1 : 0,
          taille: 22 + 15 * (mot.inter / Math.max(0.000001, mesures[0].inter)),
          inter: mot.inter
        },
        position: positions.get(mot.nom)
      })),
      ...[...internes, ...externes].map((lien, i) => ({
        data: {
          id: "structure-lien-" + i,
          source: "structure-mot-" + lien.aNom,
          target: "structure-mot-" + lien.bNom,
          externe: lien.externe ? 1 : 0
        }
      }))
    ];
    cible.replaceChildren();
    reseau = cytoscape({
      container: cible, elements: reseauElements,
      minZoom: 0.08, maxZoom: 5, wheelSensitivity: 0.14,
      layout: { name: "preset", fit: true, padding: 70 },
      style: [
        { selector: 'node[type = "mot"]',
          style: {
            "label": "data(label)", "background-color": "data(couleur)",
            "width": "data(taille)", "height": "data(taille)", "font-size": 14,
            "font-weight": 650, "text-valign": "top",
            "text-margin-y": -12, "color": "#27303A",
            "text-background-color": "#FFFFFF",
            "text-background-opacity": 0.8, "text-background-padding": 2
          }
        },
        { selector: 'node[type = "mot"][important = 1]',
          style: { "border-width": 4, "border-color": "#B42318" }
        },
        { selector: 'node[type = "mot"].structural-choisi',
          style: {
            "border-width": 7, "border-color": "#D45A19",
            "width": 33, "height": 33
          }
        },
        { selector: 'node[type = "communaute"]',
          style: {
            "shape": "round-rectangle", "label": "data(label)",
            "background-color": "data(couleur)",
            "background-opacity": 0.08,
            "border-width": 2, "border-color": "data(couleur)",
            "border-opacity": 0.4,
            "padding": "50px", "font-size": 21,
            "font-weight": 700, "text-valign": "top",
            "color": "data(couleur)", "text-margin-y": -18
          }
        },
        { selector: "edge",
          style: {
            "curve-style": "straight",
            "line-color": "#A8B5C0", "opacity": 0.28, "width": 1
          }
        },
        { selector: "edge[externe = 1]",
          style: { "line-color": "#B27632", "opacity": 0.67, "width": 2.4 }
        },
        { selector: "edge.structural-voisin",
          style: { "line-color": "#B42318", "opacity": 0.9, "width": 4 }
        }
      ]
    });
    reseau.on("tap", 'node[type = "mot"]', (evt) => {
      const mot = mesures.find((m) => m.nom === evt.target.data("nom"));
      if (mot) selectionnerMot(mot);
    });
    texte("structuralNetworkStatus",
      visibles.length + " mots représentés sur " + mesures.length +
      " ; " + liensDisponibles.length + " relations possibles dans cet extrait. " +
      "La taille des mots dépend de leur intermédiarité intercommunautaire. " +
      "Cliquer sur un mot pour consulter son score.");
    if (motSelectionne) {
      const courant = mesures.find((mot) => mot.nom === motSelectionne);
      if (courant) selectionnerMot(courant);
    }
  } catch (erreur) {
    texte("structuralNetworkStatus",
      "Réseau interactif indisponible : " + (erreur?.message || String(erreur)) +
      ". Le classement et le tableau restent accessibles.");
  }
}

export function initialiserIntermediariteStructurale(lancerCalcul) {
  if (initialise) return;
  initialise = true;
  el("structuralSearch")?.addEventListener("input", afficherTableau);
  el("structuralExportCsv")?.addEventListener("click", telechargerCsv);
  el("structuralRunBtn")?.addEventListener("click", () => {
    if (typeof lancerCalcul === "function") lancerCalcul();
  });
}

export function viderIntermediariteStructurale() {
  versionSource++;
  mesures = [];
  relations = [];
  derniereSource = "";
  motSelectionne = "";
  if (reseau && !reseau.destroyed()) reseau.destroy();
  reseau = null;
  ["structuralTable", "structuralScatter", "structuralNetwork"]
    .forEach((id) => el(id)?.replaceChildren());
  texte("structuralSummary", "Aucun réseau disponible pour ce module.");
  texte("structuralNetworkStatus", "");
  texte("structuralSelection", "");
  const exportBtn = el("structuralExportCsv");
  if (exportBtn) exportBtn.disabled = true;
}

export async function chargerIntermediariteStructurale(statistiques, liens, source) {
  viderIntermediariteStructurale();
  if (!statistiques || !liens) return;
  const version = ++versionSource;
  derniereSource = String(source || "Analyse lexicale");
  texte("structuralSourceStatus", "Réseau chargé depuis : " + derniereSource +
    ". Calcul de l'intermédiarité en cours.");
  try {
    const donnees = construireDonnees(statistiques, liens);
    if (donnees.mots.length < 3 || !donnees.liens.length) {
      throw new Error("Le réseau est insuffisant pour mesurer l'intermédiarité.");
    }
    const calculValide = await calculerIntermediarite(donnees, version);
    if (!calculValide || version !== versionSource) return;
    // Conserver les indices d'origine du réseau avant de trier les mots.
    relations = donnees.liens.map((lien) => ({
      aNom: donnees.mots[lien.a].nom,
      bNom: donnees.mots[lien.b].nom,
      poids: lien.poids,
      externe: donnees.mots[lien.a].groupe !== donnees.mots[lien.b].groupe
    }));
    mesures = donnees.mots.sort((a, b) =>
      b.inter - a.inter || b.globale - a.globale ||
      a.nom.localeCompare(b.nom, "fr"));
    const groupes = new Set(mesures.map((mot) => mot.groupe));
    const positifs = mesures.filter((mot) => mot.inter > 0).length;
    texte("structuralSummary",
      mesures.length + " mots, " + donnees.liens.length +
      " relations pondérées, " + groupes.size + " communautés lexicales. " +
      positifs + " mots possèdent une intermédiarité intercommunautaire non nulle." +
      (groupes.size <= 1
        ? " Une seule communauté détectée : tous les scores intercommunautaires sont nuls."
        : "") +
      " Les chemins sont calculés sur le réseau complet avant simplification de la vue.");
    texte("structuralSourceStatus", "Source : " + derniereSource +
      ". Aucun nouveau calcul de CHD.");
    const bouton = el("structuralExportCsv");
    if (bouton) bouton.disabled = false;
    afficherTableau();
    afficherClassement();
    void afficherReseau();
  } catch (erreur) {
    if (version !== versionSource) return;
    texte("structuralSummary",
      "Calcul d'intermédiarité indisponible : " + (erreur?.message || String(erreur)));
  }
}

export function activerIntermediariteStructurale() {
  if (mesures.length) void afficherReseau();
}
