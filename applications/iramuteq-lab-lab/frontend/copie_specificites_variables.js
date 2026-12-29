// Copie des résultats affichés du module des spécificités lexicales.
const COULEURS = {
  sur: { fond: "#dceeff", texte: "#174875" },
  sous: { fond: "#ffead5", texte: "#82400e" },
};

export function preparerCopieTableauSpecificites(entetes, lignes, methode = "") {
  const nettoyer = (valeur) => String(valeur ?? "").replace(/[\t\r\n]+/g, " ");
  const texte = [entetes, ...lignes]
    .map((ligne) => ligne.map(nettoyer).join("\t")).join("\n");
  const echapper = (valeur) => String(valeur ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const indiceScore = entetes.indexOf("score_specificite");
  const cellule = (valeur, balise, couleur = null) => {
    const style = "border:1px solid #d6c8b8;padding:5px 8px;text-align:left;" +
      (couleur ? "background-color:" + couleur.fond + ";color:" + couleur.texte + ";" : "");
    return "<" + balise + ' style="' + style + '">' +
      echapper(valeur) + "</" + balise + ">";
  };
  const corps = lignes.map((ligne) => {
    const brut = String(ligne[indiceScore] ?? "");
    const score = brut === "Inf" ? Infinity : brut === "-Inf" ? -Infinity : Number(brut);
    const couleur = score > 0 ? COULEURS.sur : score < 0 ? COULEURS.sous : null;
    return "<tr>" + ligne.map((valeur) => cellule(valeur, "td", couleur)).join("") + "</tr>";
  }).join("");
  const html = '<table style="border-collapse:collapse;font-family:Arial,sans-serif;">' +
    (methode ? "<caption>Spécificités lexicales — " + echapper(methode) + "</caption>" : "") +
    "<thead><tr>" + entetes.map((valeur) => cellule(valeur, "th")).join("") +
    "</tr></thead><tbody>" + corps + "</tbody></table>";
  return { texte, html };
}

export async function copierTableauSpecificites(entetes, lignes, methode = "") {
  const contenu = preparerCopieTableauSpecificites(entetes, lignes, methode);
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([contenu.html], {type: "text/html"}),
        "text/plain": new Blob([contenu.texte], {type: "text/plain"})
      })]);
      return;
    } catch (_erreur) {
      // Certains navigateurs n’acceptent que le texte tabulé.
    }
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(contenu.texte);
      return;
    } catch (_erreur) {
      // Repli pour les navigateurs sans accès à l’API Clipboard.
    }
  }
  const zone = document.createElement("textarea");
  zone.value = contenu.texte;
  zone.setAttribute("readonly", "");
  zone.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
  document.body.appendChild(zone);
  let reussie = false;
  try {
    zone.focus();
    zone.select();
    reussie = Boolean(document.execCommand?.("copy"));
  } finally {
    zone.remove();
  }
  if (!reussie) throw new Error("Le navigateur n’autorise pas la copie.");
}

// Convertir le véritable SVG en PNG sur fond blanc, sans dépendance externe.
export async function convertirCarteSpecificitesEnPng(svg) {
  const copie = svg.cloneNode(true);
  copie.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copie.setAttribute("font-family", globalThis.getComputedStyle?.(svg)?.fontFamily || "Arial, sans-serif");
  const fichier = new Blob([new XMLSerializer().serializeToString(copie)], {
    type: "image/svg+xml;charset=utf-8"
  });
  const adresse = URL.createObjectURL(fichier);
  try {
    const image = new Image();
    await new Promise((resoudre, rejeter) => {
      image.onload = resoudre;
      image.onerror = () => rejeter(new Error("Conversion de l’image impossible."));
      image.src = adresse;
    });
    const largeur = image.naturalWidth;
    const hauteur = image.naturalHeight;
    if (!largeur || !hauteur) throw new Error("Dimensions du graphique indisponibles.");
    const canevas = document.createElement("canvas");
    canevas.width = largeur * 2;
    canevas.height = hauteur * 2;
    const contexte = canevas.getContext("2d");
    if (!contexte) throw new Error("Conversion PNG indisponible.");
    contexte.fillStyle = "#ffffff";
    contexte.fillRect(0, 0, canevas.width, canevas.height);
    contexte.drawImage(image, 0, 0, canevas.width, canevas.height);
    return await new Promise((resoudre, rejeter) => {
      canevas.toBlob((png) => png ? resoudre(png) : rejeter(new Error("Conversion PNG impossible.")), "image/png");
    });
  } finally {
    URL.revokeObjectURL(adresse);
  }
}

export async function copierGraphiqueSpecificites(svg) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("Ce navigateur ne permet pas la copie directe des images.");
  }
  // Appeler l’API dès le clic, avec une promesse pour préserver l’activation utilisateur.
  await navigator.clipboard.write([new ClipboardItem({
    "image/png": convertirCarteSpecificitesEnPng(svg)
  })]);
}

export function creerBoutonCopieSpecificites(libelle, action) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "result-table-copy-button";
  bouton.textContent = libelle;
  bouton.setAttribute("aria-live", "polite");
  bouton.onclick = async () => {
    if (bouton.disabled) return;
    bouton.disabled = true;
    bouton.textContent = "Copie…";
    try {
      await action();
      bouton.textContent = "Copié";
      bouton.title = "";
    } catch (erreur) {
      bouton.textContent = "Copie impossible";
      bouton.title = erreur?.message || String(erreur);
    } finally {
      bouton.disabled = false;
    }
  };
  return bouton;
}
