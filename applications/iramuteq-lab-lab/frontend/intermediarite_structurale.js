// Module indépendant consacré uniquement à l'intermédiarité lexicale.
// Les calculs utilisent le réseau pondéré avant toute réduction en arbre.
// Le module d'analyse de similitudes reste inchangé.

const URL_CYTOSCAPE = "https://cdn.jsdelivr.net/npm/cytoscape@3.30.4/+esm";
let chargementReseauEnCours = false;
let generationReseau = 0;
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
  const entetes = ["mot", "communaute", "intermediarite_intercommunautaire"];
  const lignes = mesures.map((mot) => [mot.nom, mot.groupe, mot.inter]);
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
  const champs = ["mot", "communaute"];
  const colonnes = Object.fromEntries(champs.map((nom) =>
    [nom, trouverColonne(statistiques.headers, nom)]));
  if (champs.some((nom) => colonnes[nom] < 0)) {
    throw new Error("Les mots et les communautés sont absents des exports.");
  }
  const mots = statistiques.rows.map((ligne) => ({
    nom: String(ligne[colonnes.mot] ?? "").trim(),
    groupe: Number(ligne[colonnes.communaute]),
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
    "intermédiarité intercommunautaire = " + format(mot.inter, 6) + "." +
    (mot.inter === 0
      ? " Aucun plus court chemin entre communautés ne passe par ce mot."
      : ""));
  if (reseau && !reseau.destroyed()) {
    const cible = reseau.nodes().filter((noeud) =>
      noeud.data("type") === "mot" && noeud.data("nom") === mot.nom);
    if (!cible.length && !(el("structuralOnlyPositive")?.checked && mot.inter <= 0)) {
      // Ajouter le terme sélectionné dans la vue, sans toucher aux indicateurs.
      reconstruireReseauCirculaire();
      return;
    }
    reseau.nodes().removeClass("structural-choisi");
    reseau.edges().removeClass("structural-voisin");
    reseau.edges().removeClass("structural-lien-attenue");
    if (cible.length) {
      cible.addClass("structural-choisi");
      reseau.edges().addClass("structural-lien-attenue");
      cible.connectedEdges()
        .removeClass("structural-lien-attenue")
        .addClass("structural-voisin");
    } else {
      texte("structuralSelection",
        mot.nom + " : intermédiarité = " + format(mot.inter, 6) +
        ". Ce mot est masqué par le filtre des scores positifs.");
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
  ["Mot", "Communauté", "Intermédiarité intercommunautaire"]
    .forEach((nom) => creerCellule(ligneEntete, nom, true));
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
      "C" + mot.groupe, format(mot.inter, 6)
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

// Une échelle en racine carrée amplifie les différences entre les mots
// sans réduire à zéro les diamètres des intermédiaires secondaires.
function diametreIntermediaire(mot, maximum) {
  if (!Number.isFinite(mot.inter) || mot.inter <= 0 || maximum <= 0) return 16;
  return 16 + 74 * Math.sqrt(Math.min(1, mot.inter / maximum));
}

// Retenir les mots principaux, puis représenter aussi les communautés
// moins centrales. Le calcul du score reste effectué sur le graphe complet.
function selectionnerMotsReseau() {
  const uniquementPositifs = Boolean(el("structuralOnlyPositive")?.checked);
  const maximumMots = 64;
  const retenus = [];
  const vus = new Set();
  const ajouter = (mot) => {
    if (!mot || vus.has(mot.nom) || retenus.length >= maximumMots) return;
    if (uniquementPositifs && mot.inter <= 0) return;
    retenus.push(mot);
    vus.add(mot.nom);
  };
  const selection = mesures.find((mot) => mot.nom === motSelectionne);
  ajouter(selection);

  // Les premiers intermédiaires doivent toujours rester présents.
  mesures.filter((mot) => mot.inter > 0).slice(0, 40).forEach(ajouter);

  // Réserver des places dans chaque communauté pour montrer sa structure.
  const communautes = [...new Set(mesures.map((mot) => mot.groupe))]
    .sort((a, b) => a - b);
  for (const communaute of communautes) {
    mesures.filter((mot) => mot.groupe === communaute).slice(0, 4)
      .forEach(ajouter);
  }
  for (const mot of mesures) {
    if (retenus.length >= maximumMots) break;
    ajouter(mot);
  }
  return retenus;
}

// Disposer les mots en anneaux concentriques dans un disque de communauté.
// Aucun mot ne devient un enfant Cytoscape : les disques demeurent circulaires.
function disposerCommunautesCirculaires(mots) {
  const groupes = new Map();
  for (const mot of mots) {
    if (!groupes.has(mot.groupe)) groupes.set(mot.groupe, []);
    groupes.get(mot.groupe).push(mot);
  }
  const maximum = Math.max(0, ...mesures.map((mot) => mot.inter));
  const disques = [];

  for (const [groupe, membres] of [...groupes.entries()]
    .sort(([a], [b]) => a - b)) {
    membres.sort((a, b) => b.inter - a.inter || a.nom.localeCompare(b.nom, "fr"));
    const localisations = new Map();
    const principal = membres[0];
    const taillePrincipale = diametreIntermediaire(principal, maximum);
    localisations.set(principal.nom, { x: 0, y: 0 });
    let rayonMaximum = taillePrincipale / 2 + 45;
    let rayonAnneau = Math.max(82, taillePrincipale / 2 + 52);
    let indice = 1;
    let anneau = 0;

    while (indice < membres.length) {
      const prochains = membres.slice(indice);
      const tailleMaximale = Math.max(...prochains.slice(0, 14)
        .map((mot) => diametreIntermediaire(mot, maximum)));
      const capacite = Math.max(4,
        Math.floor(2 * Math.PI * rayonAnneau / (tailleMaximale + 28)));
      const nombre = Math.min(capacite, membres.length - indice);
      for (let position = 0; position < nombre; position++) {
        const mot = membres[indice + position];
        const angle = -Math.PI / 2 + 2 * Math.PI *
          (position + (anneau % 2 ? 0.5 : 0)) / nombre;
        localisations.set(mot.nom, {
          x: rayonAnneau * Math.cos(angle),
          y: rayonAnneau * Math.sin(angle)
        });
        rayonMaximum = Math.max(rayonMaximum,
          rayonAnneau + diametreIntermediaire(mot, maximum) / 2 + 35);
      }
      indice += nombre;
      anneau++;
      rayonAnneau += Math.max(62, tailleMaximale + 22);
    }

    disques.push({
      groupe,
      membres,
      localisations,
      rayon: Math.max(118, rayonMaximum),
      x: 0,
      y: 0
    });
  }

  // Les disques sont ensuite répartis autour d'un cercle suffisamment
  // large pour empêcher leur chevauchement, indépendamment de leur taille.
  const nombreDisques = disques.length;
  const plusGrand = Math.max(0, ...disques.map((cercle) => cercle.rayon));
  if (nombreDisques === 2) {
    const separation = disques[0].rayon + disques[1].rayon + 90;
    disques[0].x = -separation / 2;
    disques[1].x = separation / 2;
  } else if (nombreDisques > 2) {
    const rayonOrbital = (2 * plusGrand + 88) /
      (2 * Math.sin(Math.PI / nombreDisques));
    for (let i = 0; i < nombreDisques; i++) {
      const angle = -Math.PI / 2 - Math.PI / nombreDisques +
        i * 2 * Math.PI / nombreDisques;
      disques[i].x = rayonOrbital * Math.cos(angle);
      disques[i].y = rayonOrbital * Math.sin(angle);
    }
  }

  const positions = new Map();
  for (const disque of disques) {
    for (const [mot, position] of disque.localisations) {
      positions.set(mot, {
        x: disque.x + position.x,
        y: disque.y + position.y
      });
    }
  }
  return { disques, positions, maximum };
}

function afficherLegendeCommunautes(disques, totalVisibles) {
  const conteneur = el("structuralNetworkLegend");
  if (!conteneur) return;
  conteneur.replaceChildren();
  for (const disque of disques) {
    const etiquette = document.createElement("span");
    etiquette.className = "structural-legend-item";
    const cercle = document.createElement("span");
    cercle.className = "structural-legend-dot";
    cercle.style.backgroundColor = couleurGroupe(disque.groupe);
    cercle.setAttribute("aria-hidden", "true");
    const nom = document.createElement("span");
    nom.textContent = "C" + disque.groupe + " · " +
      disque.membres.length + " mots";
    etiquette.append(cercle, nom);
    conteneur.appendChild(etiquette);
  }
  if (mesures.length > totalVisibles) {
    const complement = document.createElement("span");
    complement.className = "structural-legend-note";
    complement.textContent = "Vue simplifiée : " + totalVisibles +
      " mots sur " + mesures.length;
    conteneur.appendChild(complement);
  }
}

function detruireReseauCirculaire() {
  generationReseau++;
  if (reseau && !reseau.destroyed()) reseau.destroy();
  reseau = null;
  chargementReseauEnCours = false;
}

function mettreAJourLiensInternes() {
  if (!reseau || reseau.destroyed()) return;
  const afficherInternes = Boolean(el("structuralShowInternal")?.checked);
  reseau.edges("[externe = 0]")
    .toggleClass("structural-lien-masque", !afficherInternes);
}

function reconstruireReseauCirculaire() {
  detruireReseauCirculaire();
  const conteneur = el("structuralNetwork");
  if (conteneur) conteneur.replaceChildren();
  void afficherReseau();
}

async function afficherReseau() {
  const conteneur = el("structuralNetwork");
  const panneau = document.querySelector('[data-panel="intermediarite_structurale"]');
  if (!conteneur || !mesures.length || !panneau || panneau.hidden) return;
  if (reseau && !reseau.destroyed()) {
    reseau.resize();
    return;
  }
  if (chargementReseauEnCours) return;
  chargementReseauEnCours = true;
  const generation = ++generationReseau;
  const version = versionSource;
  texte("structuralNetworkStatus", "Construction des disques de communautés…");

  try {
    const mots = selectionnerMotsReseau();
    if (!mots.length) {
      conteneur.replaceChildren();
      el("structuralNetworkLegend")?.replaceChildren();
      texte("structuralNetworkStatus",
        "Aucun mot d'intermédiarité positive. Désactivez le filtre pour " +
        "voir les communautés lexicales.");
      return;
    }

    const { disques, positions, maximum } = disposerCommunautesCirculaires(mots);
    afficherLegendeCommunautes(disques, mots.length);
    const noms = new Set(mots.map((mot) => mot.nom));
    const rangs = new Map(mesures.map((mot, indice) => [mot.nom, indice]));
    const tousLiens = relations.filter((lien) =>
      noms.has(lien.aNom) && noms.has(lien.bNom));
    // Garder les liens importants sans transformer les disques en amas.
    // Chaque paire de communautés possède au plus trois liens de référence ;
    // on ajoute deux liens pour chacun des mots les plus intermédiaires.
    const trierForce = (a, b) => b.poids - a.poids;
    const groupeParNom = new Map(mots.map((mot) => [mot.nom, mot.groupe]));
    const tousExternes = tousLiens.filter((lien) => lien.externe).sort(trierForce);
    const tousInternes = tousLiens.filter((lien) => !lien.externe).sort(trierForce);
    const externes = [];
    const internes = [];
    const vusExternes = new Set();
    const vusInternes = new Set();
    const compteParPaire = new Map();
    const compteParGroupe = new Map();
    for (const lien of tousExternes) {
      const paire = [
        groupeParNom.get(lien.aNom), groupeParNom.get(lien.bNom)
      ].sort((a, b) => a - b).join(":");
      const compte = compteParPaire.get(paire) || 0;
      if (compte >= 3 || externes.length >= 70) continue;
      externes.push(lien);
      vusExternes.add(lien);
      compteParPaire.set(paire, compte + 1);
    }
    for (const lien of tousInternes) {
      const groupe = groupeParNom.get(lien.aNom);
      const compte = compteParGroupe.get(groupe) || 0;
      if (compte >= 5 || internes.length >= 55) continue;
      internes.push(lien);
      vusInternes.add(lien);
      compteParGroupe.set(groupe, compte + 1);
    }
    const principaux = mots.filter((mot) => mot.inter > 0)
      .sort((a, b) => b.inter - a.inter).slice(0, 12);
    for (const mot of principaux) {
      for (const [pool, retenus, vus, plafond] of [
        [tousExternes, externes, vusExternes, 70],
        [tousInternes, internes, vusInternes, 55]
      ]) {
        let ajoute = 0;
        for (const lien of pool) {
          if (retenus.length >= plafond || ajoute >= 2) break;
          if (vus.has(lien)) continue;
          if (lien.aNom !== mot.nom && lien.bNom !== mot.nom) continue;
          retenus.push(lien);
          vus.add(lien);
          ajoute++;
        }
      }
    }
    const liensAffiches = [...internes, ...externes];
    const poidsMaximal = Math.max(1, ...liensAffiches.map((lien) => lien.poids));

    const noeuds = [
      ...disques.map((disque) => ({
        data: {
          id: "structure-communaute-" + disque.groupe,
          type: "communaute",
          label: "C" + disque.groupe,
          couleur: couleurGroupe(disque.groupe),
          taille: 2 * disque.rayon
        },
        position: { x: disque.x, y: disque.y },
        selectable: false,
        grabbable: false,
        locked: true
      })),
      ...mots.map((mot) => {
        const rang = rangs.get(mot.nom) ?? 999;
        const etiqueter = mot.inter > 0 && rang < 12;
        return {
          data: {
            id: "structure-mot-" + mot.nom,
            nom: mot.nom,
            label: etiqueter ? mot.nom : "",
            type: "mot",
            couleur: couleurGroupe(mot.groupe),
            groupe: mot.groupe,
            inter: mot.inter,
            diametre: diametreIntermediaire(mot, maximum),
            opacite: mot.inter > 0 ? 1 : 0.32,
            principal: mot.inter > 0 && rang < 10 ? 1 : 0
          },
          position: positions.get(mot.nom),
          selectable: true,
          grabbable: false,
          locked: true
        };
      })
    ];

    const aretes = liensAffiches.map((lien, indice) => ({
      data: {
        id: "structure-relation-" + indice,
        source: "structure-mot-" + lien.aNom,
        target: "structure-mot-" + lien.bNom,
        externe: lien.externe ? 1 : 0,
        epaisseur: lien.externe
          ? 1.6 + 2 * Math.sqrt(lien.poids / poidsMaximal)
          : 0.7 + 0.9 * Math.sqrt(lien.poids / poidsMaximal)
      },
      selectable: false
    }));

    const module = await import(URL_CYTOSCAPE);
    if (version !== versionSource || generation !== generationReseau ||
        panneau.hidden) return;
    const cytoscape = module.default;
    conteneur.replaceChildren();

    // Les communautés sont de vrais nœuds elliptiques. Elles n'ont pas
    // d'enfants Cytoscape, afin d'éviter les cadres rectangulaires composés.
    reseau = cytoscape({
      container: conteneur,
      elements: [...noeuds, ...aretes],
      minZoom: 0.09,
      maxZoom: 5,
      wheelSensitivity: 0.14,
      userPanningEnabled: true,
      userZoomingEnabled: true,
      boxSelectionEnabled: false,
      layout: { name: "preset", fit: true, padding: 60 },
      style: [
        {
          selector: 'node[type = "communaute"]',
          style: {
            "shape": "ellipse",
            "width": "data(taille)",
            "height": "data(taille)",
            "background-color": "data(couleur)",
            "background-opacity": 0.095,
            "border-width": 2.4,
            "border-color": "data(couleur)",
            "border-opacity": 0.52,
            "label": "data(label)",
            "font-size": 23,
            "font-weight": 700,
            "text-valign": "top",
            "text-margin-y": -11,
            "color": "data(couleur)",
            "text-background-color": "#FFFFFF",
            "text-background-opacity": 0.95,
            "text-background-padding": 5,
            "z-index": 1
          }
        },
        {
          selector: 'node[type = "mot"]',
          style: {
            "shape": "ellipse",
            "width": "data(diametre)",
            "height": "data(diametre)",
            "background-color": "data(couleur)",
            "background-opacity": "data(opacite)",
            "border-width": 1.6,
            "border-color": "#FFFFFF",
            "label": "data(label)",
            "font-size": 14,
            "font-weight": 650,
            "text-valign": "top",
            "text-margin-y": -9,
            "color": "#223247",
            "text-background-color": "#FFFFFF",
            "text-background-opacity": 0.94,
            "text-background-padding": 3,
            "text-background-shape": "round-rectangle",
            "z-index": 20
          }
        },
        {
          selector: 'node[type = "mot"][principal = 1]',
          style: {
            "border-width": 3.5,
            "border-color": "#263F55",
            "z-index": 28
          }
        },
        {
          selector: 'node[type = "mot"].structural-survol',
          style: {
            "label": "data(nom)",
            "background-opacity": 1,
            "border-width": 3.8,
            "border-color": "#D45A19",
            "z-index": 40
          }
        },
        {
          selector: 'node[type = "mot"].structural-choisi',
          style: {
            "label": "data(nom)",
            "background-opacity": 1,
            "border-width": 5,
            "border-color": "#D45A19",
            "z-index": 50
          }
        },
        {
          selector: "edge",
          style: {
            "curve-style": "straight",
            "width": "data(epaisseur)",
            "line-color": "#A7B7C7",
            "opacity": 0.17,
            "z-index": 5
          }
        },
        {
          selector: "edge[externe = 1]",
          style: {
            "line-color": "#AC794D",
            "opacity": 0.57,
            "z-index": 7
          }
        },
        {
          selector: "edge.structural-lien-masque",
          style: { "display": "none" }
        },
        {
          selector: "edge.structural-lien-attenue",
          style: { "opacity": 0.055 }
        },
        {
          selector: "edge.structural-voisin",
          style: {
            "line-color": "#BD593B",
            "opacity": 0.94,
            "width": 4,
            "z-index": 15
          }
        }
      ]
    });

    reseau.on("tap", 'node[type = "mot"]', (evt) => {
      const mot = mesures.find((element) => element.nom === evt.target.data("nom"));
      if (mot) selectionnerMot(mot);
    });
    reseau.on("mouseover", 'node[type = "mot"]', (evt) => {
      const noeud = evt.target;
      noeud.addClass("structural-survol");
      texte("structuralNetworkStatus",
        noeud.data("nom") + " · C" + noeud.data("groupe") +
        " · intermédiarité " + format(noeud.data("inter"), 6) +
        ". Cliquez pour isoler ses relations.");
    });
    reseau.on("mouseout", 'node[type = "mot"]', (evt) => {
      evt.target.removeClass("structural-survol");
      afficherMessageReseau(mots.length, externes.length, internes.length);
    });

    mettreAJourLiensInternes();
    afficherMessageReseau(mots.length, externes.length, internes.length);
    if (motSelectionne) {
      const selection = mesures.find((mot) => mot.nom === motSelectionne);
      if (selection) selectionnerMot(selection);
    }
  } catch (erreur) {
    if (generation === generationReseau) {
      texte("structuralNetworkStatus",
        "Réseau interactif indisponible : " +
        (erreur?.message || String(erreur)) +
        ". Le classement et le tableau restent disponibles.");
    }
  } finally {
    if (generation === generationReseau) chargementReseauEnCours = false;
  }
}

function afficherMessageReseau(nombreMots, liensExternes, liensInternes) {
  texte("structuralNetworkStatus",
    nombreMots + " mots affichés sur " + mesures.length +
    ". " + liensExternes + " liens intercommunautaires et " +
    liensInternes + " liens internes retenus pour la lisibilité. " +
    "Taille des nœuds : intermédiarité intercommunautaire (échelle en racine carrée).");
}

export function initialiserIntermediariteStructurale(lancerCalcul) {
  if (initialise) return;
  initialise = true;
  el("structuralSearch")?.addEventListener("input", afficherTableau);
  el("structuralExportCsv")?.addEventListener("click", telechargerCsv);
  el("structuralOnlyPositive")?.addEventListener("change", reconstruireReseauCirculaire);
  el("structuralShowInternal")?.addEventListener("change", mettreAJourLiensInternes);
  el("structuralResetView")?.addEventListener("click", () => {
    if (!reseau || reseau.destroyed()) return;
    reseau.resize();
    reseau.fit(reseau.elements(), 60);
  });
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
  detruireReseauCirculaire();
  ["structuralTable", "structuralScatter", "structuralNetwork",
    "structuralNetworkLegend"]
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
      b.inter - a.inter || a.nom.localeCompare(b.nom, "fr"));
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
