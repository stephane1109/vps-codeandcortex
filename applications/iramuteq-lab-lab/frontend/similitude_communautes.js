// Troisième visualisation expérimentale de l'analyse de similitudes.
// Le nombre de communautés provient exclusivement des résultats de calcul.

const ESPACE_SVG = "http://www.w3.org/2000/svg";
const PALETTE = [
  "#467DA9", "#46977F", "#8975A4", "#B59B5A", "#C67D72",
  "#5F8DA3", "#9A9471", "#8B6C96", "#539A9C", "#BB8662"
];

function nombreBorne(valeur, valeurParDefaut, minimum, maximum) {
  const nombre = Number(valeur);
  return Number.isFinite(nombre) ? Math.min(maximum, Math.max(minimum, nombre)) : valeurParDefaut;
}

function extraireCommunautes(donnees) {
  const noeuds = Array.isArray(donnees?.nodes) ? donnees.nodes : [];
  const halos = Array.isArray(donnees?.halos) ? donnees.halos : [];
  const identifiants = new Set(noeuds.map((noeud) => String(noeud.id || noeud.label || "")));
  const correspondances = new Map();
  const couleursHalos = new Map();

  // L'export des communautés prime lorsqu'il est disponible.
  for (const halo of halos) {
    const identifiantGroupe = String(halo.id || halo.label || "");
    if (!identifiantGroupe || !Array.isArray(halo.nodes)) continue;
    couleursHalos.set(identifiantGroupe, String(halo.color || halo.stroke || ""));
    for (const identifiantNoeud of halo.nodes) {
      const id = String(identifiantNoeud);
      if (identifiants.has(id)) correspondances.set(id, identifiantGroupe);
    }
  }

  const groupes = new Map();
  for (const noeud of noeuds) {
    const id = String(noeud.id || noeud.label || "");
    if (!id) continue;
    const groupe = correspondances.get(id) || String(noeud.group ?? "communaute_1");
    if (!groupes.has(groupe)) groupes.set(groupe, []);
    groupes.get(groupe).push(noeud);
  }

  const communautes = Array.from(groupes, ([identifiant, membres]) => ({
    identifiant,
    membres: membres.slice().sort((a, b) => Number(b.frequency || 0) - Number(a.frequency || 0))
  }));

  communautes.sort((a, b) =>
    b.membres.length - a.membres.length ||
    a.identifiant.localeCompare(b.identifiant, "fr", { numeric: true })
  );

  communautes.forEach((communaute, indice) => {
    communaute.nom = "C" + (indice + 1);
    communaute.couleur = couleursHalos.get(communaute.identifiant) ||
      communaute.membres.find((noeud) => noeud.color)?.color ||
      PALETTE[indice % PALETTE.length];
  });
  return communautes;
}

function construireElements(donnees, communautes) {
  const espacement = nombreBorne(donnees?.meta?.layout_spacing, 1.7, 0.8, 3);
  const colonnes = Math.ceil(Math.sqrt(communautes.length));
  const rayonMaximal = Math.max(125, ...communautes.map((groupe) =>
    80 + 54 * Math.sqrt(groupe.membres.length) * Math.sqrt(espacement)
  ));
  const pas = 2 * rayonMaximal + 165 * espacement;
  const elements = [];
  const correspondanceGroupes = new Map();

  communautes.forEach((communaute, indice) => {
    const centreX = (indice % colonnes) * pas;
    const centreY = Math.floor(indice / colonnes) * pas;
    const limiteLibelles = Math.min(7, Math.max(2, Math.ceil(Math.sqrt(communaute.membres.length))));

    communaute.membres.forEach((noeud, rang) => {
      const id = String(noeud.id || noeud.label || "");
      const angle = rang * 2.399963229728653;
      const distance = rang === 0 ? 0 : (58 + 46 * Math.sqrt(rang)) * Math.sqrt(espacement);
      const taille = nombreBorne(noeud.size, 37, 17, 92);
      correspondanceGroupes.set(id, communaute);

      elements.push({
        group: "nodes",
        data: {
          id,
          label: String(noeud.label || id),
          etiquette: rang < limiteLibelles ? String(noeud.label || id) : "",
          frequence: nombreBorne(noeud.frequency, 0, 0, Number.MAX_SAFE_INTEGER),
          taille,
          groupe: communaute.nom,
          couleur: String(noeud.color || communaute.couleur)
        },
        position: {
          x: centreX + distance * Math.cos(angle),
          y: centreY + distance * Math.sin(angle)
        }
      });
    });
  });

  const identifiants = new Set(correspondanceGroupes.keys());
  const aretes = Array.isArray(donnees?.edges) ? donnees.edges : [];
  aretes.forEach((arete, indice) => {
    const source = String(arete.source || arete.from || "");
    const cible = String(arete.target || arete.to || "");
    if (!identifiants.has(source) || !identifiants.has(cible) || source === cible) return;
    elements.push({
      group: "edges",
      data: {
        id: "communaute_lien_" + indice,
        source,
        target: cible,
        poids: nombreBorne(arete.weight, 0, 0, Number.MAX_SAFE_INTEGER),
        largeur: nombreBorne(arete.width, 1.3, 0.7, 6)
      }
    });
  });
  return elements;
}

function creerElementSvg(nom, attributs) {
  const element = document.createElementNS(ESPACE_SVG, nom);
  Object.entries(attributs).forEach(([nomAttribut, valeur]) =>
    element.setAttribute(nomAttribut, String(valeur))
  );
  return element;
}

export function creerGrapheCommunautesSimilitude({
  conteneur,
  statut,
  donnees,
  fabriqueCytoscape,
  afficherHalo = true
}) {
  const communautes = extraireCommunautes(donnees);
  if (!communautes.length) throw new Error("Aucune communauté ni aucun nœud dans le résultat.");

  const coucheHalos = creerElementSvg("svg", {
    class: "simi-communautes-halos",
    "aria-hidden": "true"
  });
  const scene = document.createElement("div");
  scene.className = "simi-communautes-cytoscape";
  conteneur.replaceChildren(coucheHalos, scene);

  const graphe = fabriqueCytoscape({
    container: scene,
    elements: construireElements(donnees, communautes),
    layout: { name: "preset", fit: true, padding: 82 },
    wheelSensitivity: 0.16,
    minZoom: 0.05,
    maxZoom: 5,
    autoungrabify: false,
    style: [
      {
        selector: "node",
        style: {
          "background-color": "data(couleur)",
          "border-color": "#344458",
          "border-width": 1.35,
          "width": "data(taille)",
          "height": "data(taille)",
          "label": "data(etiquette)",
          "color": "#273445",
          "font-size": "mapData(taille, 17, 92, 12, 21)",
          "font-weight": 650,
          "text-wrap": "wrap",
          "text-max-width": 115,
          "text-valign": "top",
          "text-margin-y": -7,
          "text-background-color": "#ffffff",
          "text-background-opacity": 0.88,
          "text-background-padding": 2
        }
      },
      {
        selector: "edge",
        style: {
          "curve-style": "straight",
          "line-color": "#A7957D",
          "opacity": 0.68,
          "width": "data(largeur)"
        }
      },
      {
        selector: "node:selected",
        style: { "border-color": "#263B5B", "border-width": 3.5 }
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
      const positions = communaute.membres
        .map((noeud) => graphe.$id(String(noeud.id || noeud.label || "")))
        .filter((collection) => collection.length)
        .map((collection) => {
          const element = collection.first();
          const point = element.renderedPosition();
          const rayon = Number(element.data("taille")) * graphe.zoom() / 2;
          return { x: point.x, y: point.y, rayon };
        });
      if (!positions.length) continue;

      const minX = Math.min(...positions.map((point) => point.x - point.rayon));
      const maxX = Math.max(...positions.map((point) => point.x + point.rayon));
      const minY = Math.min(...positions.map((point) => point.y - point.rayon));
      const maxY = Math.max(...positions.map((point) => point.y + point.rayon));
      const centreX = (minX + maxX) / 2;
      const centreY = (minY + maxY) / 2;
      const rayon = Math.max(55, Math.hypot(maxX - minX, maxY - minY) / 2 + 35);

      const disque = creerElementSvg("circle", {
        cx: centreX,
        cy: centreY,
        r: rayon,
        fill: communaute.couleur,
        "fill-opacity": 0.095,
        stroke: communaute.couleur,
        "stroke-opacity": 0.56,
        "stroke-width": 1.7
      });
      const etiquette = creerElementSvg("text", {
        x: centreX,
        y: centreY - rayon - 12,
        "text-anchor": "middle",
        "font-size": 20,
        "font-weight": 700,
        fill: communaute.couleur
      });
      etiquette.textContent = communaute.nom;
      coucheHalos.append(disque, etiquette);
    }
  }

  function demanderDessin() {
    if (dessinDemande === null && !detruit) {
      dessinDemande = window.requestAnimationFrame(dessinerHalos);
    }
  }

  const nombreNoeuds = graphe.nodes().length;
  const nombreAretes = graphe.edges().length;
  const resume = nombreNoeuds + " nœuds, " + nombreAretes + " arêtes, " +
    communautes.length + " communauté(s) calculée(s). Déplacez les nœuds ; les halos suivent leurs positions.";
  statut.textContent = resume;

  graphe.on("position pan zoom", demanderDessin);
  graphe.on("mouseover", "node", (evenement) => {
    const noeud = evenement.target;
    statut.textContent = noeud.data("label") + " — fréquence : " +
      noeud.data("frequence") + " — " + noeud.data("groupe") + ".";
  });
  graphe.on("mouseout", "node", () => { statut.textContent = resume; });
  graphe.nodes().grabify();
  graphe.fit(undefined, 140);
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
