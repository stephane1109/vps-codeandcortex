// Troisième visualisation des similitudes : fidèle au rendu PNG igraph.
// Les positions sont calculées dans R. Le navigateur ne recalcule pas le layout.
// Les communautés et le nombre de halos sont issus de la classification du réseau.

const ESPACE_SVG = "http://www.w3.org/2000/svg";
const PALETTE_REPLI = [
  "#467DA9", "#46977F", "#8975A4", "#B59B5A", "#C67D72",
  "#5F8DA3", "#9A9471", "#8B6C96", "#539A9C", "#BB8662"
];

function nombreBorne(valeur, valeurParDefaut, minimum, maximum) {
  const nombre = Number(valeur);
  return Number.isFinite(nombre)
    ? Math.max(minimum, Math.min(maximum, nombre))
    : valeurParDefaut;
}

function extraireCommunautes(donnees) {
  const noeuds = Array.isArray(donnees?.nodes) ? donnees.nodes : [];
  const groupes = new Map();
  const couleursHalos = new Map();
  const correspondances = new Map();

  for (const halo of (Array.isArray(donnees?.halos) ? donnees.halos : [])) {
    const id = String(halo.id || halo.label || "");
    if (!id) continue;
    if (halo.color) couleursHalos.set(id, String(halo.color));
    if (Array.isArray(halo.nodes)) {
      for (const noeud of halo.nodes) correspondances.set(String(noeud), id);
    }
  }

  for (const noeud of noeuds) {
    const id = String(noeud.id || noeud.label || "");
    if (!id) continue;
    const groupe = correspondances.get(id) || String(noeud.group ?? "communaute_1");
    if (!groupes.has(groupe)) groupes.set(groupe, []);
    groupes.get(groupe).push(noeud);
  }

  const communautes = Array.from(groupes, ([identifiant, membres]) => ({
    identifiant,
    membres
  }));
  communautes.sort((a, b) => {
    const numero = (chaine) => Number(String(chaine).match(/(\d+)$/)?.[1]) || 0;
    return numero(a.identifiant) - numero(b.identifiant) ||
      a.identifiant.localeCompare(b.identifiant, "fr");
  });
  communautes.forEach((groupe, indice) => {
    groupe.numero = indice + 1;
    groupe.nom = "C" + groupe.numero;
    groupe.couleur = couleursHalos.get(groupe.identifiant) ||
      groupe.membres.find((noeud) => noeud.color)?.color ||
      PALETTE_REPLI[indice % PALETTE_REPLI.length];
  });
  return communautes;
}

function positionsDuGraphe(donnees, communautes) {
  const noeuds = Array.isArray(donnees?.nodes) ? donnees.nodes : [];
  const positions = new Map();
  const positionsExactes = noeuds.every((noeud) =>
    Number.isFinite(Number(noeud.x_igraph)) &&
    Number.isFinite(Number(noeud.y_igraph)) &&
    noeud.x_igraph !== null && noeud.y_igraph !== null
  );

  if (positionsExactes) {
    for (const noeud of noeuds) {
      positions.set(String(noeud.id || noeud.label || ""), {
        x: Number(noeud.x_igraph),
        y: Number(noeud.y_igraph)
      });
    }
    return { positions, positionsExactes: true };
  }

  // Compatibilité avec les anciennes archives JSON : approximation radiale.
  // Une nouvelle analyse est nécessaire pour retrouver la géométrie PNG exacte.
  const espacement = nombreBorne(donnees?.meta?.layout_spacing, 1.7, 0.8, 3);
  const nombreNoeuds = noeuds.length;
  const forces = new Map(noeuds.map((noeud) => [String(noeud.id || noeud.label || ""), 0]));
  for (const lien of (Array.isArray(donnees?.edges) ? donnees.edges : [])) {
    const poids = nombreBorne(lien.weight, 0, 0, Number.MAX_SAFE_INTEGER);
    const source = String(lien.source || lien.from || "");
    const cible = String(lien.target || lien.to || "");
    forces.set(source, (forces.get(source) || 0) + poids);
    forces.set(cible, (forces.get(cible) || 0) + poids);
  }
  let identifiantCentral = "";
  let forceMax = -Infinity;
  for (const [identifiant, force] of forces) {
    if (force > forceMax) {
      forceMax = force;
      identifiantCentral = identifiant;
    }
  }
  const groupeCentral = communautes.find((groupe) =>
    groupe.membres.some((noeud) => String(noeud.id || noeud.label || "") === identifiantCentral)
  ) || communautes[0];
  const autresGroupes = communautes.filter((groupe) => groupe !== groupeCentral);
  const rayon = Math.max(850, 92 * Math.sqrt(nombreNoeuds)) * espacement / 1.7;

  for (const [indice, groupe] of [groupeCentral, ...autresGroupes].entries()) {
    const centreX = groupe.membres.reduce((a, noeud) => a + Number(noeud.x || 0), 0) / groupe.membres.length;
    const centreY = groupe.membres.reduce((a, noeud) => a + Number(noeud.y || 0), 0) / groupe.membres.length;
    const angle = autresGroupes.length
      ? 2 * Math.PI * (indice - 1) / autresGroupes.length
      : 0;
    const xGroupe = indice === 0 ? 0 : rayon * Math.cos(angle);
    const yGroupe = indice === 0 ? 0 : rayon * Math.sin(angle);
    for (const noeud of groupe.membres) {
      const id = String(noeud.id || noeud.label || "");
      positions.set(id, {
        x: xGroupe + (Number(noeud.x || 0) - centreX) * 0.5,
        y: yGroupe - (Number(noeud.y || 0) - centreY) * 0.5
      });
    }
  }
  return { positions, positionsExactes: false };
}

function elementsDuGraphe(donnees, communautes, positions) {
  const elements = [];
  const identifiants = new Set();

  for (const groupe of communautes) {
    for (const noeud of groupe.membres) {
      const id = String(noeud.id || noeud.label || "");
      if (!id || identifiants.has(id)) continue;
      identifiants.add(id);
      const taille = nombreBorne(noeud.size_igraph ?? noeud.size, 26, 10, 72);
      const tailleTexte = nombreBorne(noeud.label_size_igraph, 1, 0.78, 2.35);
      elements.push({
        group: "nodes",
        data: {
          id,
          label: String(noeud.label || id),
          frequence: nombreBorne(noeud.frequency, 0, 0, Number.MAX_SAFE_INTEGER),
          taille: taille,
          tailleTexte: tailleTexte,
          groupe: groupe.nom,
          couleur: String(noeud.color || groupe.couleur)
        },
        position: positions.get(id) || { x: 0, y: 0 }
      });
    }
  }

  for (const [indice, lien] of (Array.isArray(donnees?.edges) ? donnees.edges : []).entries()) {
    const source = String(lien.source || lien.from || "");
    const cible = String(lien.target || lien.to || "");
    if (!identifiants.has(source) || !identifiants.has(cible) || source === cible) continue;
    elements.push({
      group: "edges",
      data: {
        id: "lien_igraph_" + indice,
        source,
        target: cible,
        poids: nombreBorne(lien.weight, 0, 0, Number.MAX_SAFE_INTEGER),
        largeur: nombreBorne(
          Number(lien.width_igraph ?? lien.width) * 0.56,
          1.2, 0.45, 7.5
        ),
        label: String(lien.label || "")
      }
    });
  }
  return elements;
}

function creerElementSvg(nom, attributs) {
  const element = document.createElementNS(ESPACE_SVG, nom);
  for (const [cle, valeur] of Object.entries(attributs)) {
    element.setAttribute(cle, String(valeur));
  }
  return element;
}

function enveloppeConvexe(points) {
  if (points.length <= 1) return points.slice();
  const pointsTries = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const produit = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const bas = [];
  const haut = [];
  for (const point of pointsTries) {
    while (bas.length >= 2 && produit(bas[bas.length - 2], bas[bas.length - 1], point) <= 0) bas.pop();
    bas.push(point);
  }
  for (let indice = pointsTries.length - 1; indice >= 0; indice -= 1) {
    const point = pointsTries[indice];
    while (haut.length >= 2 && produit(haut[haut.length - 2], haut[haut.length - 1], point) <= 0) haut.pop();
    haut.push(point);
  }
  bas.pop();
  haut.pop();
  return bas.concat(haut);
}

function cheminArrondi(points) {
  if (points.length < 3) return "";
  const milieux = points.map((point, indice) => {
    const suivant = points[(indice + 1) % points.length];
    return { x: (point.x + suivant.x) / 2, y: (point.y + suivant.y) / 2 };
  });
  let chemin = "M " + milieux[milieux.length - 1].x + " " + milieux[milieux.length - 1].y;
  points.forEach((point, indice) => {
    const milieu = milieux[indice];
    chemin += " Q " + point.x + " " + point.y + " " + milieu.x + " " + milieu.y;
  });
  return chemin + " Z";
}

export function creerGrapheCommunautesSimilitude({
  conteneur,
  statut,
  donnees,
  fabriqueCytoscape,
  afficherHalo = true
}) {
  const communautes = extraireCommunautes(donnees);
  if (!communautes.length) throw new Error("Aucun nœud de similitude à afficher.");
  const calculPositions = positionsDuGraphe(donnees, communautes);
  const coucheHalos = creerElementSvg("svg", {
    class: "simi-communautes-halos",
    "aria-hidden": "true"
  });
  const scene = document.createElement("div");
  scene.className = "simi-communautes-cytoscape";
  conteneur.replaceChildren(coucheHalos, scene);

  const graphe = fabriqueCytoscape({
    container: scene,
    elements: elementsDuGraphe(donnees, communautes, calculPositions.positions),
    layout: { name: "preset", fit: false },
    wheelSensitivity: 0.16,
    minZoom: 0.03,
    maxZoom: 6,
    autoungrabify: false,
    style: [
      {
        selector: "node",
        style: {
          "background-color": "data(couleur)",
          "background-opacity": 0.86,
          "border-color": "#ffffff",
          "border-width": 1.1,
          "width": "data(taille)",
          "height": "data(taille)",
          "label": "data(label)",
          "color": "#171717",
          "font-size": "mapData(tailleTexte, 0.78, 2.35, 10, 19)",
          "font-weight": 450,
          "text-wrap": "none",
          "text-valign": "center",
          "text-halign": "center",
          "text-outline-opacity": 0,
          "text-background-opacity": 0,
          "text-opacity": 0.96
        }
      },
      {
        selector: "edge",
        style: {
          "curve-style": "straight",
          "line-color": "#515151",
          "opacity": 0.64,
          "width": "data(largeur)",
          "label": "data(label)",
          "font-size": 10,
          "text-background-color": "#ffffff",
          "text-background-opacity": 0.85,
          "text-background-padding": 2
        }
      },
      {
        selector: "node:selected",
        style: { "border-color": "#253C63", "border-width": 3 }
      }
    ]
  });

  let halosVisibles = Boolean(afficherHalo);
  let dessinDemande = null;
  let detruit = false;

  function dessinerHalos() {
    dessinDemande = null;
    if (detruit) return;
    coucheHalos.replaceChildren();
    if (!halosVisibles) return;

    for (const communaute of communautes) {
      // Comme dans le rendu PNG, les groupes d'un seul mot n'ont pas d'enveloppe.
      if (communaute.membres.length < 2) continue;
      const points = [];
      for (const noeud of communaute.membres) {
        const collection = graphe.$id(String(noeud.id || noeud.label || ""));
        if (!collection.length) continue;
        const element = collection.first();
        const { x, y } = element.renderedPosition();
        const rayon = (Number(element.data("taille")) * graphe.zoom()) / 2 + 19;
        for (let indice = 0; indice < 12; indice += 1) {
          const angle = 2 * Math.PI * indice / 12;
          points.push({
            x: x + rayon * Math.cos(angle),
            y: y + rayon * Math.sin(angle)
          });
        }
      }
      const contour = cheminArrondi(enveloppeConvexe(points));
      if (!contour) continue;
      coucheHalos.appendChild(creerElementSvg("path", {
        d: contour,
        fill: communaute.couleur,
        "fill-opacity": 0.24,
        stroke: communaute.couleur,
        "stroke-opacity": 0.77,
        "stroke-width": 1.7,
        "stroke-linejoin": "round"
      }));
    }
  }

  function demanderDessin() {
    if (dessinDemande === null && !detruit) {
      dessinDemande = window.requestAnimationFrame(dessinerHalos);
    }
  }

  const quantiteNoeuds = graphe.nodes().length;
  const quantiteAretes = graphe.edges().length;
  const suffixe = calculPositions.positionsExactes
    ? " Coordonnées du PNG igraph."
    : " Ancien export : relancez l'analyse pour retrouver exactement les positions du PNG.";
  const resume = quantiteNoeuds + " nœuds, " + quantiteAretes + " arêtes, " +
    communautes.length + " communauté(s) calculée(s)." + suffixe +
    " Déplacez librement les nœuds.";
  statut.textContent = resume;

  graphe.on("position pan zoom", demanderDessin);
  graphe.on("mouseover", "node", (evenement) => {
    const noeud = evenement.target;
    statut.textContent = noeud.data("label") + " — fréquence : " +
      noeud.data("frequence") + " — " + noeud.data("groupe");
  });
  graphe.on("mouseout", "node", () => { statut.textContent = resume; });
  graphe.nodes().grabify();
  graphe.fit(undefined, 125);
  demanderDessin();

  const observateur = typeof ResizeObserver === "function"
    ? new ResizeObserver(() => {
        if (detruit) return;
        graphe.resize();
        demanderDessin();
      })
    : null;
  if (observateur) observateur.observe(conteneur);

  return {
    graphe,
    communautes: communautes.length,
    positionsExactes: calculPositions.positionsExactes,
    definirHalo(valeur) {
      halosVisibles = Boolean(valeur);
      demanderDessin();
    },
    detruire() {
      detruit = true;
      if (dessinDemande !== null) window.cancelAnimationFrame(dessinDemande);
      if (observateur) observateur.disconnect();
      if (!graphe.destroyed()) graphe.destroy();
    }
  };
}
