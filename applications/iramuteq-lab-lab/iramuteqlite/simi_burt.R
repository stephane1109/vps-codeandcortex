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

# Ajouter une lecture intercommunautaire sans confondre faible contrainte et pont.
# Les communautés sont déterminées par Louvain sur le réseau pondéré complet.
# Un mot-pont potentiel touche, parmi ses voisins directs, au moins deux
# communautés distinctes et possède au moins un lien intercommunautaire.
enrichir_indicateurs_burt_communautes <- function(graphe_complet, indicateurs) {
  resultat <- indicateurs
  champs <- list(
    communaute = integer(nrow(resultat)),
    communautes_voisines = character(nrow(resultat)),
    nombre_communautes_voisines = integer(nrow(resultat)),
    liens_intercommunautaires = integer(nrow(resultat)),
    force_intercommunautaire = numeric(nrow(resultat)),
    intermediarite = numeric(nrow(resultat)),
    point_articulation = logical(nrow(resultat)),
    mot_pont = logical(nrow(resultat)),
    liaison_prioritaire = logical(nrow(resultat))
  )
  if (!nrow(resultat)) {
    for (nom in names(champs)) resultat[[nom]] <- champs[[nom]]
    return(resultat)
  }

  poids_bruts <- suppressWarnings(as.numeric(igraph::E(graphe_complet)$weight))
  graphe <- igraph::subgraph.edges(
    graphe_complet, eids = which(is.finite(poids_bruts) & poids_bruts > 0),
    delete.vertices = FALSE
  )
  noms <- as.character(igraph::V(graphe)$name)
  nb <- igraph::vcount(graphe)
  appartenance <- seq_len(nb)

  if (igraph::ecount(graphe) > 0L && nb >= 2L) {
    partitions <- igraph::cluster_louvain(
      graphe, weights = igraph::E(graphe)$weight
    )
    appartenance <- as.integer(igraph::membership(partitions))
  }
  matrice <- if (igraph::ecount(graphe) > 0L) {
    as.matrix(igraph::as_adjacency_matrix(
      graphe, attr = "weight", sparse = FALSE
    ))
  } else {
    matrix(0, nrow = nb, ncol = nb)
  }
  matrice[!is.finite(matrice) | matrice <= 0] <- 0
  diag(matrice) <- 0

  # Une forte cooccurrence signifie une relation plus courte pour le calcul
  # des chemins : l'intermédiarité emploie donc l'inverse des poids.
  intermediarite <- if (igraph::ecount(graphe) > 0L) {
    as.numeric(igraph::betweenness(
      graphe, directed = FALSE,
      weights = 1 / igraph::E(graphe)$weight, normalized = TRUE
    ))
  } else {
    rep(0, nb)
  }
  indice_mots <- match(as.character(resultat$mot), noms)
  if (anyNA(indice_mots)) {
    stop("Burt : les mots du tableau ne correspondent pas au réseau.")
  }

  communaute <- appartenance[indice_mots]
  communautes_voisines <- character(nrow(resultat))
  nombres_communautes <- integer(nrow(resultat))
  nombres_liens_externes <- integer(nrow(resultat))
  forces_externes <- numeric(nrow(resultat))
  mots_ponts <- logical(nrow(resultat))
  for (ligne in seq_along(indice_mots)) {
    i <- indice_mots[[ligne]]
    voisins <- which(matrice[i, ] > 0)
    groupes_voisins <- sort(unique(appartenance[voisins]))
    externes <- voisins[appartenance[voisins] != appartenance[[i]]]
    communautes_voisines[[ligne]] <- if (length(groupes_voisins)) {
      paste(paste0("C", groupes_voisins), collapse = ", ")
    } else {
      ""
    }
    nombres_communautes[[ligne]] <- length(groupes_voisins)
    nombres_liens_externes[[ligne]] <- length(externes)
    forces_externes[[ligne]] <- sum(matrice[i, externes])
    mots_ponts[[ligne]] <- length(voisins) >= 2L &&
      length(groupes_voisins) >= 2L && length(externes) >= 1L
  }

  resultat$communaute <- communaute
  resultat$communautes_voisines <- communautes_voisines
  resultat$nombre_communautes_voisines <- nombres_communautes
  resultat$liens_intercommunautaires <- nombres_liens_externes
  resultat$force_intercommunautaire <- forces_externes
  resultat$intermediarite <- intermediarite[indice_mots]
  # Un point d'articulation est défini sur le graphe complet non filtré
  # pour la visualisation. Sa suppression augmente les composantes connexes.
  # Pour le qualifier de mot-pont intercommunautaire, il faut que deux
  # composantes de taille >= 2, appartenant à des communautés différentes,
  # soient séparées par la suppression du mot.
  articulation <- rep(FALSE, nb)
  if (igraph::ecount(graphe) > 0L && nb >= 3L) {
    articulation[as.integer(igraph::articulation_points(graphe))] <- TRUE
  }
  pont_strict <- rep(FALSE, nb)
  for (i in which(articulation)) {
    sans_mot <- igraph::delete_vertices(graphe, i)
    comp <- igraph::components(sans_mot)
    valides <- which(comp$csize >= 2L)
    if (length(valides) < 2L) next
    groupes_restants <- appartenance[-i]
    groupes_dominants <- vapply(valides, function(k) {
      membres <- which(comp$membership == k)
      groupes <- groupes_restants[membres]
      as.integer(names(sort(table(groupes), decreasing = TRUE))[1L])
    }, integer(1L))
    pont_strict[[i]] <- length(unique(groupes_dominants)) >= 2L
  }

  resultat$point_articulation <- articulation[indice_mots]
  resultat$mot_pont <- pont_strict[indice_mots]

  # L'intermédiarité complète la recherche : une liaison importante peut
  # exister sans être un sommet d'articulation. Ne pas la présenter comme
  # un point de passage obligé ; conserver cette distinction dans le CSV.
  score_pont <- intermediarite[indice_mots]
  candidats_liaisons <- which(mots_ponts & !resultat$mot_pont &
                               is.finite(score_pont) & score_pont > 0 &
                               resultat$degre >= 2L)
  liaisons <- rep(FALSE, nrow(resultat))
  if (length(candidats_liaisons)) {
    classement <- candidats_liaisons[order(
      -score_pont[candidats_liaisons],
      resultat$contrainte_burt[candidats_liaisons],
      -forces_externes[candidats_liaisons],
      resultat$mot[candidats_liaisons], na.last = TRUE
    )]
    liaisons[head(classement, 6L)] <- TRUE
  }
  resultat$liaison_prioritaire <- liaisons
  resultat$interpretation <- ifelse(
    resultat$mot_pont,
    "Point d'articulation reliant plusieurs communautes lexicales",
    ifelse(resultat$liaison_prioritaire,
           "Mot de liaison : intermediarite elevee, sans articulation",
           ifelse(resultat$point_articulation,
                  "Point d'articulation local, sans separation de communautes",
                  ifelse(resultat$degre < 2L,
                         "Degre insuffisant pour un trou structural",
                         "Pas de point d'articulation intercommunautaire")))
  )

  # Les points d'articulation sont prioritaires, suivis des liaisons ;
  # la contrainte de Burt reste un diagnostic distinct.
  ordre <- order(
    !resultat$mot_pont, !resultat$liaison_prioritaire,
    -resultat$intermediarite, resultat$contrainte_burt,
    resultat$mot, na.last = TRUE
  )
  resultat[ordre, , drop = FALSE]
}

# Préparer une vue lisible du réseau tout en conservant les calculs complets.
# Les sommets retenus comprennent les ponts prioritaires et leurs voisins
# intercommunautaires ; le reste de la place revient aux termes fréquents.
preparer_vue_reseau_burt <- function(graphe_complet, indicateurs,
                                     maximum_sommets = 55L,
                                     maximum_liens = 110L) {
  poids <- suppressWarnings(as.numeric(igraph::E(graphe_complet)$weight))
  graphe <- igraph::subgraph.edges(
    graphe_complet, eids = which(is.finite(poids) & poids > 0),
    delete.vertices = FALSE
  )
  noms <- as.character(igraph::V(graphe)$name)
  if (!length(noms)) return(graphe)

  maximum_sommets <- as.integer(max(20L, maximum_sommets))
  ponts <- as.character(head(
    indicateurs$mot[indicateurs$mot_pont %in% TRUE], 12L
  ))
  retenus <- unique(ponts)
  appartenance <- stats::setNames(
    as.integer(indicateurs$communaute), as.character(indicateurs$mot)
  )
  if (length(retenus) && igraph::ecount(graphe)) {
    matrice_vue <- as.matrix(igraph::as_adjacency_matrix(
      graphe, attr = "weight", sparse = FALSE
    ))
    for (mot in ponts) {
      sommet <- match(mot, noms)
      if (is.na(sommet)) next
      voisin_ids <- as.integer(igraph::neighbors(graphe, sommet))
      if (!length(voisin_ids)) next
      noms_voisins <- noms[voisin_ids]
      groupes <- unique(appartenance[noms_voisins])
      for (groupe in groupes) {
        candidats <- noms_voisins[appartenance[noms_voisins] == groupe]
        candidats <- candidats[!is.na(candidats)]
        if (!length(candidats)) next
        # Classer les voisins par force de leur relation avec le mot-pont.
        adj <- as.numeric(matrice_vue[sommet, match(candidats, noms)])
        meilleur <- candidats[which.max(adj)]
        retenus <- unique(c(retenus, meilleur))
        if (length(retenus) >= maximum_sommets) break
      }
      if (length(retenus) >= maximum_sommets) break
    }
  }

  frequences <- stats::setNames(
    suppressWarnings(as.numeric(indicateurs$frequence)),
    as.character(indicateurs$mot)
  )
  candidats <- noms[order(-frequences[noms], noms, na.last = TRUE)]
  retenus <- unique(c(retenus, candidats))
  retenus <- head(retenus, maximum_sommets)
  graphe_vue <- igraph::induced_subgraph(
    graphe, vids = which(noms %in% retenus)
  )

  if (igraph::ecount(graphe_vue) > maximum_liens) {
    donnees <- igraph::as_data_frame(graphe_vue, what = "edges")
    ponts_vue <- donnees$from %in% ponts | donnees$to %in% ponts
    groupes_differents <- appartenance[as.character(donnees$from)] !=
      appartenance[as.character(donnees$to)]
    priorite <- as.numeric(donnees$weight) *
      ifelse(ponts_vue & groupes_differents, 4, ifelse(ponts_vue, 2, 1))
    indices <- head(order(priorite, decreasing = TRUE), maximum_liens)
    graphe_vue <- igraph::subgraph.edges(
      graphe_vue, eids = indices, delete.vertices = FALSE
    )
  }
  graphe_vue
}

# Représentation du réseau lexical : couleurs = communautés de Louvain ;
# cercles épais = mots-ponts potentiels, identifiés sur le graphe complet.
tracer_reseau_ponts_burt <- function(graphe_complet, indicateurs) {
  graphe <- preparer_vue_reseau_burt(graphe_complet, indicateurs)
  if (igraph::vcount(graphe) < 1L) {
    graphics::plot.new()
    graphics::text(0.5, 0.5, "Aucun réseau disponible pour Burt.")
    return(invisible(NULL))
  }
  noms <- as.character(igraph::V(graphe)$name)
  indices <- match(noms, as.character(indicateurs$mot))
  ponts <- indicateurs$mot_pont[indices] %in% TRUE
  groupes <- as.integer(indicateurs$communaute[indices])
  palette <- grDevices::hcl.colors(
    max(3L, length(unique(groupes))), palette = "Dark 3"
  )
  couleurs <- palette[match(groupes, sort(unique(groupes)))]
  frequences <- suppressWarnings(as.numeric(indicateurs$frequence[indices]))
  frequences[!is.finite(frequences)] <- 1
  tailles <- 7 + 7 * sqrt(pmax(0, frequences) / max(1, max(frequences)))
  if (igraph::ecount(graphe) > 0L) {
    couleurs_liens <- ifelse(
      groupes[as.matrix(igraph::ends(graphe, igraph::E(graphe), names = FALSE))[, 1]] !=
      groupes[as.matrix(igraph::ends(graphe, igraph::E(graphe), names = FALSE))[, 2]],
      "#D28B44AA", "#A7AFBA55"
    )
    poids <- as.numeric(igraph::E(graphe)$weight)
    largeur <- 0.3 + 1.5 * sqrt(poids / max(poids))
    disposition <- igraph::layout_with_fr(
      graphe, weights = poids, niter = 500
    )
  } else {
    couleurs_liens <- character()
    largeur <- numeric()
    disposition <- igraph::layout_in_circle(graphe)
  }
  ancienne_par <- graphics::par(no.readonly = TRUE)
  on.exit(graphics::par(ancienne_par), add = TRUE)
  graphics::par(bg = "#F2F3F5", mar = c(2.5, 2, 4, 2))
  graphics::plot(
    graphe, layout = disposition,
    vertex.color = couleurs,
    vertex.frame.color = ifelse(ponts, "#B42318", "#526277"),
    vertex.frame.width = ifelse(ponts, 3.5, 0.7),
    vertex.size = tailles, vertex.label = noms,
    vertex.label.cex = ifelse(ponts, 0.87, 0.68),
    vertex.label.color = "#192333",
    edge.color = couleurs_liens,
    edge.width = largeur,
    edge.curved = FALSE,
    main = "Mots-ponts entre communautés lexicales"
  )
  graphics::mtext(
    "Contour rouge : mot-pont potentiel ; couleurs : communautés de Louvain.",
    side = 1, line = 0.4, cex = 0.8
  )
  invisible(NULL)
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
