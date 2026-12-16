# Analyse expérimentale des trous structuraux de Burt sur le réseau lexical.
# Les mesures s'appliquent au graphe de similitudes pondéré, avant l'arbre couvrant.
# Références : Burt (1992) ; Borgatti (1997) ; igraph::constraint().

calculer_indicateurs_burt <- function(graphe_complet) {
  if (is.null(graphe_complet) || !inherits(graphe_complet, "igraph")) {
    stop("Burt : le graphe complet des cooccurrences est indispensable.")
  }
  noms <- as.character(igraph::V(graphe_complet)$name)
  # Limiter le coût d'un produit matriciel dense sur les graphes volumineux.
  # Ce plafond ne modifie jamais l'analyse de similitudes principale.
  if (length(noms) > 1000L) {
    stop("Burt expérimental : plus de 1 000 mots ; réduisez la sélection.")
  }
  colonnes <- data.frame(
    mot = character(), frequence = numeric(), degre = integer(),
    force = numeric(), contrainte_burt = numeric(),
    taille_effective = numeric(), efficacite = numeric(),
    interpretation = character(), stringsAsFactors = FALSE
  )
  if (!length(noms)) return(colonnes)

  # Les poids nuls ou négatifs ne définissent pas des intensités de lien.
  # On ne les introduit pas dans les proportions de Burt.
  poids_bruts <- suppressWarnings(as.numeric(igraph::E(graphe_complet)$weight))
  garder_aretes <- is.finite(poids_bruts) & poids_bruts > 0
  graphe <- igraph::subgraph.edges(
    graphe_complet, eids = which(garder_aretes), delete.vertices = FALSE
  )
  degres <- as.integer(igraph::degree(graphe, mode = "all"))
  forces <- as.numeric(igraph::strength(
    graphe, mode = "all", weights = igraph::E(graphe)$weight
  ))
  frequences <- suppressWarnings(as.numeric(igraph::V(graphe)$frequence))
  if (length(frequences) != length(noms)) {
    frequences <- rep(NA_real_, length(noms))
  }

  # Mesure pondérée de la contrainte, conforme à igraph.
  contraintes <- rep(NA_real_, length(noms))
  if (igraph::ecount(graphe) > 0L) {
    contraintes <- suppressWarnings(as.numeric(
      igraph::constraint(graphe, weights = igraph::E(graphe)$weight)
    ))
  }
  contraintes[degres == 0L] <- NA_real_

  # Taille effective pondérée de Burt :
  # e(i) = somme_j{a_ij[1 - somme_q p_iq m_jq]}.
  # p_iq = w_iq / somme_k(w_ik), m_jq = w_jq / max_k(w_jk).
  # Les sommes portent sur les voisins du sommet i ; a_ij est binaire.
  poids <- if (igraph::ecount(graphe) > 0L) {
    as.matrix(igraph::as_adjacency_matrix(
      graphe, attr = "weight", sparse = FALSE
    ))
  } else {
    matrix(0, nrow = length(noms), ncol = length(noms))
  }
  poids[!is.finite(poids) | poids < 0] <- 0
  diag(poids) <- 0
  lignes_sommes <- rowSums(poids)
  lignes_max <- apply(poids, 1L, max)
  proportions <- poids / ifelse(lignes_sommes > 0, lignes_sommes, 1)
  proportions_max <- poids / ifelse(lignes_max > 0, lignes_max, 1)
  redondance <- proportions %*% t(proportions_max)
  taille_effective <- rowSums((poids > 0) * (1 - redondance))
  taille_effective[degres == 0L] <- NA_real_
  efficacite <- ifelse(degres > 0L, taille_effective / degres, NA_real_)

  # Une feuille du graphe n'est pas considérée comme un pont lexical.
  interpretation <- ifelse(
    degres < 2L,
    "Degré insuffisant pour interpréter un trou structural",
    "Interprétation structurale à vérifier dans le concordancier"
  )
  resultat <- data.frame(
    mot = as.character(igraph::V(graphe)$name),
    frequence = frequences,
    degre = degres,
    force = forces,
    contrainte_burt = contraintes,
    taille_effective = taille_effective,
    efficacite = efficacite,
    interpretation = interpretation,
    stringsAsFactors = FALSE
  )
  # Le tableau donne d'abord les termes analysables, par contrainte croissante.
  ordre <- order(
    resultat$degre < 2L, is.na(resultat$contrainte_burt),
    resultat$contrainte_burt, -resultat$taille_effective, resultat$mot,
    na.last = TRUE
  )
  resultat[ordre, , drop = FALSE]
}

exporter_liens_burt <- function(graphe_complet) {
  liens_vides <- data.frame(
    mot_1 = character(), mot_2 = character(), poids = numeric(),
    stringsAsFactors = FALSE
  )
  if (is.null(graphe_complet) || igraph::ecount(graphe_complet) < 1L) {
    return(liens_vides)
  }
  liens <- igraph::as_data_frame(graphe_complet, what = "edges")
  poids <- suppressWarnings(as.numeric(liens$weight))
  selection <- is.finite(poids) & poids > 0
  if (!any(selection)) return(liens_vides)
  data.frame(
    mot_1 = as.character(liens$from[selection]),
    mot_2 = as.character(liens$to[selection]),
    poids = poids[selection], stringsAsFactors = FALSE
  )
}

tracer_indicateurs_burt <- function(indicateurs, maximum = 20L) {
  admissibles <- indicateurs[
    is.finite(indicateurs$contrainte_burt) & indicateurs$degre >= 2L,
    , drop = FALSE
  ]
  if (!nrow(admissibles)) {
    graphics::plot.new()
    graphics::text(
      0.5, 0.5,
      "Aucun terme de degré >= 2 pour représenter la contrainte de Burt.",
      cex = 1.05
    )
    return(invisible(NULL))
  }

  selection <- head(admissibles, max(1L, as.integer(maximum)))
  selection <- selection[rev(seq_len(nrow(selection))), , drop = FALSE]
  valeurs <- as.numeric(selection$contrainte_burt)
  etiquettes <- as.character(selection$mot)
  graphiques_max <- max(valeurs, na.rm = TRUE)
  limite <- if (is.finite(graphiques_max) && graphiques_max > 0) {
    graphiques_max * 1.18
  } else 1

  ancienne_par <- graphics::par(no.readonly = TRUE)
  on.exit(graphics::par(ancienne_par), add = TRUE)
  graphics::par(
    mar = c(5, max(11, min(20, max(nchar(etiquettes), na.rm = TRUE) * 0.62)), 4, 3),
    bg = "#F2F3F5", fg = "#171717"
  )
  positions <- graphics::barplot(
    valeurs, names.arg = etiquettes, horiz = TRUE, las = 1,
    col = "#356DA6", border = NA, xlim = c(0, limite),
    xlab = "Contrainte de Burt (faible = liens moins redondants)",
    main = "Mots de faible contrainte structurale",
    cex.names = 0.9, cex.main = 1.35
  )
  graphics::text(
    x = valeurs + limite * 0.015, y = positions,
    labels = formatC(valeurs, digits = 3, format = "f"),
    pos = 4, cex = 0.78, col = "#171717"
  )
  graphics::mtext(
    "Réseau complet des liens retenus, avant arbre couvrant ; degré >= 2.",
    side = 1, line = 3.2, cex = 0.7, col = "#5f5a53"
  )
  invisible(NULL)
}
