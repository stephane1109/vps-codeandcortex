// Module indépendant : intermédiarité et trous structuraux entre communautés lexicales.
// Les données proviennent du graphe complet pondéré, avant l'arbre couvrant maximal.
// La page et le code de l'analyse de similitudes ne sont pas modifiés ici.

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

function vraie(valeur) {
  return /^true$/i.test(String(valeur ?? "").trim());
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
  const entetes = [
    "mot", "communaute", "frequence", "degre",
    "intermediarite_intercommunautaire", "intermediarite_globale",
    "contrainte_burt", "taille_effective", "efficacite",
    "participation_ponderee", "liens_intercommunautaires",
    "point_articulation", "mot_pont", "profil_structural"
  ];
  const lignes = mesures.map((mot) => [
    mot.nom, mot.groupe, mot.frequence, mot.degre,
    mot.inter, mot.globale, mot.contrainte, mot.tailleEffective,
    mot.efficacite, mot.participation, mot.liensExternes,
    mot.articulation, mot.pont, mot.profil
  ]);
  const contenu = "\ufeff" + [entetes, ...lignes]
    .map((ligne) => ligne.map(csvCellule).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([contenu], {
    type: "text/csv;charset=utf-8"
  }));
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "intermediarite_trous_structuraux.csv";
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Tas minimum pour appliquer Brandes pondéré sans recalculer la CHD.
// Chaque arête de similitude positive possède une distance 1 / poids.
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
  const obligatoire = [
    "mot", "communaute", "contrainte_burt", "intermediarite"
  ];
  const colonnes = Object.fromEntries([
    ...obligatoire, "frequence", "degre", "taille_effective",
    "efficacite", "liens_intercommunautaires", "point_articulation", "mot_pont"
  ].map((nom) => [nom, trouverColonne(statistiques.headers, nom)]));
  if (obligatoire.some((nom) => colonnes[nom] < 0)) {
    throw new Error("Les indicateurs du réseau ne contiennent pas les colonnes attendues.");
  }
  const mots = statistiques.rows.map((ligne) => ({
    nom: String(ligne[colonnes.mot] ?? "").trim(),
    groupe: Number(ligne[colonnes.communaute]),
    frequence: lireNombre(ligne[colonnes.frequence]),
    degre: lireNombre(ligne[colonnes.degre]),
    globale: lireNombre(ligne[colonnes.intermediarite]),
    contrainte: lireNombre(ligne[colonnes.contrainte_burt]),
    tailleEffective: lireNombre(ligne[colonnes.taille_effective]),
    efficacite: lireNombre(ligne[colonnes.efficacite]),
    liensExternes: lireNombre(ligne[colonnes.liens_intercommunautaires]),
    articulation: colonnes.point_articulation >= 0 &&
      vraie(ligne[colonnes.point_articulation]),
    pont: colonnes.mot_pont >= 0 && vraie(ligne[colonnes.mot_pont]),
    inter: 0,
    participation: 0,
    profil: ""
  })).filter((mot) => mot.nom && Number.isFinite(mot.groupe));
  const indices = new Map(mots.map((mot, numero) => [mot.nom, numero]));
  if (indices.size !== mots.length) {
    throw new Error("Le CSV contient plusieurs sommets lexicaux du même nom.");
  }
  const colsLiens = ["mot_1", "mot_2", "poids"].map((nom) =>
    trouverColonne(liens.headers, nom));
  if (colsLiens.some((indice) => indice < 0)) {
    throw new Error("Le fichier de liens pondérés n'est pas compatible.");
  }
  const liensValidés = [];
  const voisinages = mots.map(() => []);
  const forcesParGroupe = mots.map(() => new Map());
  const forces = new Float64Array(mots.length);
  for (const ligne of liens.rows) {
    const source = indices.get(String(ligne[colsLiens[0]] || "").trim());
    const cible = indices.get(String(ligne[colsLiens[1]] || "").trim());
    const poids = lireNombre(ligne[colsLiens[2]]);
    if (source === undefined || cible === undefined || source === cible ||
        !Number.isFinite(poids) || poids <= 0) continue;
    liensValidés.push({ a: source, b: cible, poids });
    voisinages[source].push({ sommet: cible, distance: 1 / poids, poids });
    voisinages[cible].push({ sommet: source, distance: 1 / poids, poids });
    forces[source] += poids;
    forces[cible] += poids;
    const gA = mots[source].groupe, gB = mots[cible].groupe;
    forcesParGroupe[source].set(gB,
      (forcesParGroupe[source].get(gB) || 0) + poids);
    forcesParGroupe[cible].set(gA,
      (forcesParGroupe[cible].get(gA) || 0) + poids);
  }
  for (let i = 0; i < mots.length; i++) {
    if (!forces[i]) continue;
    let totalCarres = 0;
    for (const valeur of forcesParGroupe[i].values()) {
      totalCarres += (valeur / forces[i]) ** 2;
    }
    mots[i].participation = Math.max(0, 1 - totalCarres);
  }
  return { mots, liens: liensValidés, voisinages };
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

function quantile(valeurs, proportion) {
  const donnees = valeurs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!donnees.length) return Number.NaN;
  const position = (donnees.length - 1) * proportion;
  const a = Math.floor(position), b = Math.ceil(position);
  return donnees[a] + (donnees[b] - donnees[a]) * (position - a);
}

function attribuerProfils(mots) {
  const p75 = quantile(mots.map((mot) => mot.inter).filter((x) => x > 0), 0.75);
  const p25 = quantile(mots.filter((mot) => mot.degre >= 2)
    .map((mot) => mot.contrainte), 0.25);
  for (const mot of mots) {
    const interForte = Number.isFinite(p75) && mot.inter > 0 && mot.inter >= p75;
    const contrainteFaible = Number.isFinite(p25) &&
      Number.isFinite(mot.contrainte) && mot.contrainte <= p25;
    mot.profil = interForte && contrainteFaible
      ? "Intermédiation peu redondante"
      : interForte
        ? "Intermédiation contrainte"
        : contrainteFaible
          ? "Relations peu redondantes"
          : "Autre position structurale";
  }
  return { p75, p25 };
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
    mot.nom + " (communauté C" + mot.groupe + ") : intermédiarité " +
    format(mot.inter) + ", contrainte de Burt " + format(mot.contrainte) +
    ", participation " + format(mot.participation) + " ; " +
    mot.profil.toLowerCase() + ". " +
    (mot.pont ? "Point d'articulation intercommunautaire."
      : mot.articulation ? "Point d'articulation local."
        : "Pas de point d'articulation."));
  if (reseau && !reseau.destroyed()) {
    reseau.nodes().removeClass("structural-choisi");
    const cible = reseau.nodes().filter((noeud) =>
      noeud.data("type") === "mot" && noeud.data("nom") === mot.nom);
    if (cible.length) {
      cible.addClass("structural-choisi");
      reseau.elements().removeClass("structural-voisin");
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
  const recherche = String(el("structuralSearch")?.value || "").trim().toLocaleLowerCase("fr");
  const selection = mesures.filter((mot) =>
    !recherche || mot.nom.toLocaleLowerCase("fr").includes(recherche));
  const info = document.createElement("p");
  info.className = "field-help";
  info.textContent = selection.length + " mot(s) correspondant à la recherche ; " +
    Math.min(selection.length, 100) + " ligne(s) affichée(s). Classement par " +
    "intermédiarité intercommunautaire décroissante.";
  cible.appendChild(info);
  const zone = document.createElement("div");
  zone.className = "result-table-wrap";
  const table = document.createElement("table");
  table.className = "result-table";
  const tete = document.createElement("thead");
  const enTetes = document.createElement("tr");
  [
    "Mot", "Communauté", "Intermédiarité intercommunautaire",
    "Intermédiarité globale", "Contrainte de Burt", "Participation",
    "Liens externes", "Profil"
  ].forEach((nom) => creerCellule(enTetes, nom, true));
  tete.appendChild(enTetes);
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
      "C" + mot.groupe, format(mot.inter, 6), format(mot.globale, 6),
      format(mot.contrainte), format(mot.participation),
      Number.isFinite(mot.liensExternes) ? mot.liensExternes : "?",
      mot.profil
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

function afficherNuage() {
  const cible = el("structuralScatter");
  if (!cible) return;
  cible.replaceChildren();
  if (!mesures.length) return;
  const valeurs = mesures.filter((mot) => Number.isFinite(mot.contrainte));
  if (!valeurs.length) {
    cible.textContent = "Aucun mot de degré suffisant pour représenter la contrainte.";
    return;
  }
  const largeur = 940, hauteur = 530;
  const gauche = 105, droite = 40, haut = 35, bas = 90;
  const largeurZone = largeur - gauche - droite;
  const hauteurZone = hauteur - haut - bas;
  const maxX = Math.max(0.000001, ...valeurs.map((mot) => mot.inter)) * 1.06;
  const maxY = Math.max(0.001, ...valeurs.map((mot) => mot.contrainte)) * 1.07;
  const x = (n) => gauche + (n / maxX) * largeurZone;
  const y = (n) => haut + hauteurZone - (n / maxY) * hauteurZone;
  const svg = creerSvg("svg", {
    viewBox: "0 0 " + largeur + " " + hauteur,
    role: "img", "aria-label": "Intermédiarité intercommunautaire en abscisse et contrainte de Burt en ordonnée"
  });
  svg.classList.add("structural-scatter-svg");
  svg.appendChild(creerSvg("rect", {
    x: gauche, y: haut, width: largeurZone, height: hauteurZone,
    fill: "none", stroke: "currentColor", "stroke-opacity": 0.35
  }));
  for (let i = 0; i <= 4; i++) {
    const p = i / 4;
    svg.appendChild(creerSvg("line", {
      x1: x(p * maxX), y1: haut, x2: x(p * maxX), y2: haut + hauteurZone,
      stroke: "currentColor", "stroke-opacity": 0.1
    }));
    svg.appendChild(creerSvg("line", {
      x1: gauche, y1: y(p * maxY), x2: largeur - droite, y2: y(p * maxY),
      stroke: "currentColor", "stroke-opacity": 0.1
    }));
    const etiquetteX = creerSvg("text", {
      x: x(p * maxX), y: hauteur - bas + 25,
      "text-anchor": "middle", "font-size": 13, fill: "currentColor"
    });
    etiquetteX.textContent = format(p * maxX, 4);
    svg.appendChild(etiquetteX);
    const etiquetteY = creerSvg("text", {
      x: gauche - 14, y: y(p * maxY) + 4,
      "text-anchor": "end", "font-size": 13, fill: "currentColor"
    });
    etiquetteY.textContent = format(p * maxY, 3);
    svg.appendChild(etiquetteY);
  }
  const nomX = creerSvg("text", {
    x: gauche + largeurZone / 2, y: hauteur - 23,
    "text-anchor": "middle", "font-size": 17, fill: "currentColor"
  });
  nomX.textContent = "Intermédiarité intercommunautaire (forte vers la droite)";
  svg.appendChild(nomX);
  const nomY = creerSvg("text", {
    transform: "translate(30 " + (haut + hauteurZone / 2) + ") rotate(-90)",
    "text-anchor": "middle", "font-size": 17, fill: "currentColor"
  });
  nomY.textContent = "Contrainte de Burt (faible vers le bas)";
  svg.appendChild(nomY);

  const plusImportants = new Set(mesures.slice(0, 9).map((mot) => mot.nom));
  for (const mot of valeurs) {
    const point = creerSvg("circle", {
      cx: x(mot.inter), cy: y(mot.contrainte),
      r: mot.pont ? 9 : 6,
      fill: couleurGroupe(mot.groupe),
      stroke: mot.pont ? "#B42318" : "#ffffff",
      "stroke-width": mot.pont ? 3 : 1,
      "fill-opacity": 0.78,
      tabindex: 0,
      role: "button",
      "aria-label": mot.nom + " : intermédiarité " + format(mot.inter) +
        ", contrainte " + format(mot.contrainte)
    });
    const descriptif = creerSvg("title");
    descriptif.textContent = mot.nom + " · C" + mot.groupe + " · " +
      mot.profil + " · inter " + format(mot.inter) + " · Burt " + format(mot.contrainte);
    point.appendChild(descriptif);
    point.addEventListener("click", () => selectionnerMot(mot));
    point.addEventListener("keydown", (evt) => {
      if (evt.key === "Enter" || evt.key === " ") {
        evt.preventDefault();
        selectionnerMot(mot);
      }
    });
    svg.appendChild(point);
    if (plusImportants.has(mot.nom)) {
      const libelle = creerSvg("text", {
        x: x(mot.inter) + 9, y: y(mot.contrainte) - 8,
        "font-size": 12, fill: "currentColor",
        "paint-order": "stroke", stroke: "#fff", "stroke-width": 3
      });
      libelle.textContent = mot.nom;
      svg.appendChild(libelle);
    }
  }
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
          pont: mot.pont ? 1 : 0,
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
            "width": 25, "height": 25, "font-size": 14,
            "font-weight": 650, "text-valign": "top",
            "text-margin-y": -12, "color": "#27303A",
            "text-background-color": "#FFFFFF",
            "text-background-opacity": 0.8, "text-background-padding": 2
          }
        },
        { selector: 'node[type = "mot"][pont = 1]',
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
      visibles.length + " mots affichés sur " + mesures.length +
      " ; " + liensDisponibles.length + " relations possibles dans cet extrait. " +
      "Cliquer sur un mot met en évidence ses liens affichés.");
    if (motSelectionne) {
      const courant = mesures.find((mot) => mot.nom === motSelectionne);
      if (courant) selectionnerMot(courant);
    }
  } catch (erreur) {
    texte("structuralNetworkStatus",
      "Réseau interactif indisponible : " + (erreur?.message || String(erreur)) +
      ". Les tableaux et le nuage de points restent accessibles.");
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
    ". Calcul du module indépendant en cours.");
  try {
    const donnees = construireDonnees(statistiques, liens);
    if (donnees.mots.length < 3 || !donnees.liens.length) {
      throw new Error("Le réseau est insuffisant pour mesurer les chemins entre communautés.");
    }
    const calculValide = await calculerIntermediarite(donnees, version);
    if (!calculValide || version !== versionSource) return;
    attribuerProfils(donnees.mots);
    // Conserver les indices d'origine des arêtes AVANT le tri des sommets.
    relations = donnees.liens.map((lien) => ({
      aNom: donnees.mots[lien.a].nom,
      bNom: donnees.mots[lien.b].nom,
      poids: lien.poids,
      externe: donnees.mots[lien.a].groupe !== donnees.mots[lien.b].groupe
    }));
    mesures = donnees.mots.sort((a, b) =>
      b.inter - a.inter || a.contrainte - b.contrainte ||
      a.nom.localeCompare(b.nom, "fr"));
    const groupes = new Set(mesures.map((mot) => mot.groupe));
    texte("structuralSummary",
      mesures.length + " mots, " + donnees.liens.length +
      " relations pondérées, " + groupes.size + " communautés de Louvain. " +
      "Intermédiarité intercommunautaire calculée sur le réseau complet. " +
      (groupes.size <= 1
        ? "Une seule communauté détectée : l'intermédiarité intercommunautaire est nulle par définition. "
        : "") +
      mesures.filter((m) => m.pont).length + " points d'articulation " +
      "intercommunautaires ; profils répartis selon les quartiles observés.");
    texte("structuralSourceStatus", "Source : " + derniereSource +
      ". Les mesures sont indépendantes de la représentation graphique.");
    const bouton = el("structuralExportCsv");
    if (bouton) bouton.disabled = false;
    afficherTableau();
    afficherNuage();
    void afficherReseau();
  } catch (erreur) {
    if (version !== versionSource) return;
    texte("structuralSummary",
      "Analyse structurale indisponible : " + (erreur?.message || String(erreur)));
  }
}

export function activerIntermediariteStructurale() {
  if (mesures.length) void afficherReseau();
}
