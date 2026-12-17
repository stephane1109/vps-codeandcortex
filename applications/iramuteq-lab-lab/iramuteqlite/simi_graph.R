# Rôle du fichier: simi_graph.R centralise la construction et le tracé du graphe de similitudes.

if (!exists("%||%", mode = "function", inherits = TRUE)) {
  `%||%` <- function(x, y) {
    if (is.null(x) || length(x) == 0) y else x
  }
}

calculer_communautes_simi <- function(g, method = "edge_betweenness") {
  if (is.null(g) || !inherits(g, "igraph") || igraph::vcount(g) < 2 || igraph::ecount(g) < 1) {
    return(NULL)
  }

  tryCatch({
    if (identical(method, "fast_greedy")) {
      igraph::cluster_fast_greedy(g, weights = igraph::E(g)$weight)
    } else if (identical(method, "label_propagation")) {
      igraph::cluster_label_prop(g, weights = igraph::E(g)$weight)
    } else if (identical(method, "leading_eigen")) {
      igraph::cluster_leading_eigen(g, weights = igraph::E(g)$weight)
    } else if (identical(method, "multilevel")) {
      igraph::cluster_louvain(g, weights = igraph::E(g)$weight)
    } else if (identical(method, "walktrap")) {
      igraph::cluster_walktrap(g, weights = igraph::E(g)$weight)
    } else {
      # Reproduction du comportement IRaMuTeQ : edge.betweenness.community(g.toplot).
      # Le poids de chaque arête est transmis sans inversion, comme dans l'appel original.
      # Attention : igraph interprète ici les poids comme des distances.
      igraph::cluster_edge_betweenness(g, weights = igraph::E(g)$weight)
    }
  }, error = function(e) NULL)
}

normaliser_vecteur_simi <- function(x, min_out = 0, max_out = 1) {
  x <- as.numeric(x)
  if (!length(x) || all(!is.finite(x))) return(rep((min_out + max_out) / 2, length(x)))

  x_ok <- x[is.finite(x)]
  if (!length(x_ok)) return(rep((min_out + max_out) / 2, length(x)))

  xmin <- min(x_ok)
  xmax <- max(x_ok)
  if (!is.finite(xmin) || !is.finite(xmax) || identical(xmin, xmax)) {
    return(rep((min_out + max_out) / 2, length(x)))
  }

  min_out + ((x - xmin) / (xmax - xmin)) * (max_out - min_out)
}

normaliser_espacement_simi <- function(x, default = 1.7) {
  value <- suppressWarnings(as.numeric(x))
  if (!length(value) || !is.finite(value[[1]]) || is.na(value[[1]])) value <- default
  min(3, max(0.8, as.numeric(value[[1]])))
}

calculer_tailles_sommets_simi <- function(freq, min_out = 6, max_out = 42) {
  f <- suppressWarnings(as.numeric(freq))
  if (!length(f) || all(!is.finite(f))) return(rep((min_out + max_out) / 2, length(f)))
  f[!is.finite(f)] <- 0
  f <- pmax(f, 0)
  # Échelle perceptible: racine + normalisation (plus contrasté que log pur).
  f <- sqrt(f)
  as.numeric(normaliser_vecteur_simi(f, min_out, max_out))
}

calculer_largeurs_aretes_simi <- function(w, max_out = 6.5, min_out = 0.8, cap_out = 9) {
  w <- suppressWarnings(as.numeric(w))
  if (!length(w) || all(!is.finite(w))) return(rep(1, length(w)))
  w[!is.finite(w)] <- 0
  w <- pmax(w, 0)
  wmax <- max(w, na.rm = TRUE)
  if (!is.finite(wmax) || wmax <= 0) return(rep(1, length(w)))
  # Échelle proportionnelle directe à l'indice (sans compression log).
  widths <- (w / wmax) * max_out
  pmin(pmax(widths, min_out), cap_out)
}

supprimer_sommets_isoles_simi <- function(g) {
  if (is.null(g) || !inherits(g, "igraph") || igraph::vcount(g) == 0) {
    return(g)
  }
  deg <- igraph::degree(g)
  if (!length(deg) || !any(deg == 0)) {
    return(g)
  }
  igraph::delete_vertices(g, which(deg == 0))
}

construire_graphe_similitudes <- function(dfm_obj,
                                         method = "cooc",
                                         seuil = NA_real_,
                                         max_tree = TRUE,
                                         top_terms = 200L,
                                         selected_terms = NULL,
                                         layout_type = "frutch",
                                         layout_spacing = 1.7,
                                         communities = FALSE,
                                         community_method = "edge_betweenness") {
  if (is.null(dfm_obj) || quanteda::ndoc(dfm_obj) < 2 || quanteda::nfeat(dfm_obj) < 2) {
    stop("DFM insuffisant pour construire un graphe de similitudes.")
  }

  mat_dfm <- as.matrix(dfm_obj)
  mat_bin <- ifelse(mat_dfm > 0, 1, 0)
  # Fréquences d'occurrence (et non présence/absence par document)
  # pour piloter la taille des sommets et des labels.
  freq <- colSums(mat_dfm)

  n_top <- suppressWarnings(as.integer(top_terms))
  if (length(n_top) != 1L || !is.finite(n_top) || is.na(n_top) || n_top < 5) n_top <- 200L
  n_top <- min(n_top, ncol(mat_bin))

  selected_terms <- unique(as.character(selected_terms))
  selected_terms <- selected_terms[!is.na(selected_terms)]
  selected_terms <- selected_terms[nzchar(selected_terms)]
  selected_terms <- intersect(selected_terms, colnames(mat_bin))

  if (length(selected_terms) > 0) {
    keep <- match(selected_terms, colnames(mat_bin))
    keep <- keep[is.finite(keep) & !is.na(keep)]
    mat_bin <- mat_bin[, keep, drop = FALSE]
    freq <- freq[keep]

    if (length(freq) > 1) {
      ord_sel <- order(freq, decreasing = TRUE)
      mat_bin <- mat_bin[, ord_sel, drop = FALSE]
      freq <- freq[ord_sel]
    }
  } else {
    ord <- order(freq, decreasing = TRUE)
    keep <- ord[seq_len(n_top)]
    mat_bin <- mat_bin[, keep, drop = FALSE]
    freq <- freq[keep]
  }

  method <- if (is.null(method) || !nzchar(method)) "cooc" else method
  if (identical(method, "jaccard")) method <- "Jaccard"
  if (identical(method, "cooccurrence")) method <- "cooc"

  cooc <- t(mat_bin) %*% mat_bin
  diag(cooc) <- 0

  proxy_disponible <- requireNamespace("proxy", quietly = TRUE)
  if (!isTRUE(proxy_disponible)) {
    stop("Le package 'proxy' est requis pour calculer les indices de similarité (cooccurrence + méthodes proxy).")
  }

  calcul_proxy <- function(x, proxy_method) {
    sim_proxy <- proxy::simil(x, method = proxy_method, by_rows = FALSE)
    sim_mat <- as.matrix(sim_proxy)
    mode(sim_mat) <- "numeric"
    sim_mat[!is.finite(sim_mat)] <- 0
    diag(sim_mat) <- 0
    sim_mat
  }

  if (identical(method, "cooc")) {
    sim <- calcul_proxy(
      mat_bin,
      function(x, y) {
        x <- as.numeric(x > 0)
        y <- as.numeric(y > 0)
        sum((x == 1) & (y == 1))
      }
    )
  } else {
    sim <- calcul_proxy(mat_bin, method)
  }

  sim[!is.finite(sim)] <- 0
  diag(sim) <- 0

  seuil_val <- suppressWarnings(as.numeric(seuil))
  if (length(seuil_val) != 1L || !is.finite(seuil_val)) {
    seuil_val <- NA_real_
  }

  # Construire le réseau initial avant la réduction et le filtrage.
  # IRaMuTeQ applique le seuil sur le graphe à afficher, après l'éventuel
  # calcul de l'arbre couvrant maximal (Rscripts/simi.R, do.simi).
  g <- igraph::graph_from_adjacency_matrix(
    sim, mode = "undirected", weighted = TRUE, diag = FALSE
  )

  # Préserver strictement le comportement historique des indicateurs de Burt :
  # ils utilisent le réseau complet filtré par le seuil, sans arbre couvrant.
  # Le déplacement du filtrage ne doit pas modifier ce module indépendant.
  graphe_complet_burt <- g
  if (is.finite(seuil_val) && igraph::ecount(graphe_complet_burt) > 0L) {
    aretes_burt_a_retirer <- which(
      igraph::E(graphe_complet_burt)$weight <= seuil_val
    )
    if (length(aretes_burt_a_retirer)) {
      graphe_complet_burt <- igraph::delete_edges(
        graphe_complet_burt, aretes_burt_a_retirer
      )
    }
  }
  if (igraph::vcount(graphe_complet_burt) > 0L) {
    noms_burt <- as.character(igraph::V(graphe_complet_burt)$name)
    igraph::V(graphe_complet_burt)$frequence <- as.numeric(
      freq[match(noms_burt, names(freq))]
    )
  }

  # Ordre de calcul conforme à IRaMuTeQ : arbre couvrant maximal d'abord.
  if (igraph::ecount(g) > 1L && isTRUE(max_tree)) {
    # Reproduction de Rscripts/simi.R, do.simi(), dans IRaMuTeQ 3.0.
    # Pour les cooccurrences : distance = 1 / poids.
    # Pour les autres indices : distance = 1 - poids.
    # Le retour aux poids initiaux s'effectue après l'arbre minimal.
    poids_originaux <- igraph::E(g)$weight
    if (identical(method, "cooc")) {
      igraph::E(g)$weight <- 1 / poids_originaux
    } else {
      igraph::E(g)$weight <- 1 - poids_originaux
    }
    g <- igraph::mst(g)
    if (identical(method, "cooc")) {
      igraph::E(g)$weight <- 1 / igraph::E(g)$weight
    } else {
      igraph::E(g)$weight <- 1 - igraph::E(g)$weight
    }
  }

  # Le seuil réglable dans Lab reste inchangé et conserve la règle <=.
  # Avec max_tree = FALSE, le résultat reste celui du filtrage antérieur.
  # Avec max_tree = TRUE, on filtre uniquement les arêtes de l'arbre obtenu.
  # Mémoriser les comptages pour diagnostiquer les relances avec un autre seuil.
  n_aretes_avant_seuil <- igraph::ecount(g)
  n_aretes_supprimees_seuil <- 0L
  if (is.finite(seuil_val) && n_aretes_avant_seuil > 0L) {
    aretes_a_retirer <- which(igraph::E(g)$weight <= seuil_val)
    n_aretes_supprimees_seuil <- length(aretes_a_retirer)
    if (n_aretes_supprimees_seuil > 0L) {
      g <- igraph::delete_edges(g, aretes_a_retirer)
    }
  }
  n_aretes_apres_seuil <- igraph::ecount(g)
  g <- supprimer_sommets_isoles_simi(g)

  if (igraph::vcount(g) > 0) {
    vnames <- igraph::V(g)$name
    vfreq <- freq[match(vnames, names(freq))]
    if (!any(is.finite(vfreq))) vfreq <- rep(1, length(vnames))
    vfreq[!is.finite(vfreq)] <- median(vfreq[is.finite(vfreq)], na.rm = TRUE)

    if (exists("simi_tailles_sommets_igraph", mode = "function", inherits = TRUE)) {
      igraph::V(g)$size <- as.numeric(simi_tailles_sommets_igraph(vfreq, min_out = 5, max_out = 58, power = 0.9))
    } else {
      igraph::V(g)$size <- as.numeric(calculer_tailles_sommets_simi(vfreq, min_out = 6, max_out = 42))
    }
    if (igraph::ecount(g) > 0) {
      igraph::E(g)$width <- as.numeric(calculer_largeurs_aretes_simi(igraph::E(g)$weight, max_out = 6.5, min_out = 0.8, cap_out = 9))
    }
  } else {
    vfreq <- numeric(0)
  }

  layout_spacing <- normaliser_espacement_simi(layout_spacing)

  lo <- switch(
    layout_type,
    frutch = igraph::layout_with_fr(
      g,
      niter = as.integer(600 * layout_spacing),
      start.temp = sqrt(max(1, igraph::vcount(g))) * layout_spacing
    ),
    kawa = igraph::layout_with_kk(g),
    circle = igraph::layout_in_circle(g),
    random = igraph::layout_on_grid(g),
    spirale = igraph::layout_with_fr(
      g,
      niter = as.integer(600 * layout_spacing),
      start.temp = sqrt(max(1, igraph::vcount(g))) * layout_spacing
    ),
    igraph::layout_with_fr(
      g,
      niter = as.integer(600 * layout_spacing),
      start.temp = sqrt(max(1, igraph::vcount(g))) * layout_spacing
    )
  )

  com <- NULL
  if (isTRUE(communities)) {
    com <- calculer_communautes_simi(g, method = community_method)
  }

  list(
    graph = g,
    graph_complet_burt = graphe_complet_burt,
    layout = lo,
    vertex_freq = vfreq,
    method = method,
    seuil = seuil_val,
    n_aretes_avant_seuil = n_aretes_avant_seuil,
    n_aretes_supprimees_seuil = n_aretes_supprimees_seuil,
    n_aretes_apres_seuil = n_aretes_apres_seuil,
    communities = com,
    community_method = if (isTRUE(communities)) community_method else NA_character_,
    max_tree = isTRUE(max_tree),
    layout_type = layout_type,
    n_composantes = if (igraph::vcount(g) > 0L) igraph::components(g)$no else 0L,
    layout_spacing = layout_spacing,
    n_terms_used = ncol(mat_bin),
    n_terms_total = ncol(mat_dfm),
    top_terms_requested = n_top
  )
}

exporter_graphe_similitudes_cytoscape <- function(simi,
                                                  chemin_sortie,
                                                  edge_width_by_index = TRUE,
                                                  edge_labels = FALSE,
                                                  halo = TRUE,
                                                  vertex_text_by_freq = TRUE,
                                                  info_text = NULL) {
  g <- simi$graph
  if (is.null(g) || !inherits(g, "igraph")) {
    stop("Graphe de similitudes indisponible pour l'export Cytoscape.")
  }
  if (!requireNamespace("jsonlite", quietly = TRUE)) {
    stop("Le package 'jsonlite' est requis pour l'export Cytoscape.")
  }

  layout <- simi$layout
  if (is.null(layout) || !is.matrix(layout) || nrow(layout) != igraph::vcount(g)) {
    layout <- igraph::layout_with_fr(g)
  }
  layout <- as.matrix(layout)
  if (ncol(layout) < 2) layout <- cbind(layout, rep(0, nrow(layout)))

  layout_spacing <- normaliser_espacement_simi(simi$layout_spacing %||% 1.7)
  layout_xy <- igraph::norm_coords(
    layout[, 1:2, drop = FALSE],
    xmin = -550 * layout_spacing,
    xmax = 550 * layout_spacing,
    ymin = -420 * layout_spacing,
    ymax = 420 * layout_spacing
  )
  # Coordonnées complémentaires identiques à celles du PNG igraph.
  # On conserve x/y initiaux afin de ne pas modifier les deux anciens rendus.
  positions_png <- simi_calculer_positions_igraph(
    g = g, layout = layout, communities = simi$communities, halo = halo
  )
  positions_png <- igraph::norm_coords(
    positions_png,
    xmin = -550 * layout_spacing,
    xmax = 550 * layout_spacing,
    ymin = -420 * layout_spacing,
    ymax = 420 * layout_spacing
  )
  # L'axe vertical d'igraph est orienté vers le haut, celui de Cytoscape vers le bas.
  positions_png[, 2] <- -positions_png[, 2]

  # Disposition originale IRaMuTeQ 3.0 (sna + intergraph), réservée au
  # troisième graphique : le PNG et le Cytoscape existants sont inchangés.
  disposition_iramuteq <- simi_calculer_positions_iramuteq(g, layout)
  positions_iramuteq <- igraph::norm_coords(
    disposition_iramuteq$layout,
    xmin = -550 * layout_spacing, xmax = 550 * layout_spacing,
    ymin = -420 * layout_spacing, ymax = 420 * layout_spacing
  )
  positions_iramuteq[, 2] <- -positions_iramuteq[, 2]

  vnames <- as.character(igraph::V(g)$name)
  if (!length(vnames)) vnames <- as.character(seq_len(igraph::vcount(g)))

  vfreq <- suppressWarnings(as.numeric(simi$vertex_freq))
  if (!length(vfreq) || length(vfreq) != igraph::vcount(g)) {
    vfreq <- rep(1, igraph::vcount(g))
  }
  vfreq[!is.finite(vfreq)] <- 0

  vsize <- suppressWarnings(as.numeric(igraph::V(g)$size))
  if (!length(vsize) || length(vsize) != igraph::vcount(g) || all(!is.finite(vsize))) {
    vsize <- calculer_tailles_sommets_simi(vfreq, min_out = 28, max_out = 84)
  } else {
    vsize <- normaliser_vecteur_simi(vsize, min_out = 28, max_out = 84)
  }
  vsize[!is.finite(vsize)] <- 42

  # Tailles graphiques employées dans tracer_graphe_similitudes_igraph().
  taille_png <- simi_tailles_sommets_igraph(vfreq, min_out = 10, max_out = 72, power = 0.72)
  taille_texte_png <- if (isTRUE(vertex_text_by_freq)) {
    simi_tailles_labels_igraph(vfreq, min_out = 0.78, max_out = 2.35, power = 0.8)
  } else {
    rep(1, length(vfreq))
  }

  groups <- rep(1L, igraph::vcount(g))
  if (!is.null(simi$communities) && inherits(simi$communities, "communities")) {
    memb <- suppressWarnings(as.integer(igraph::membership(simi$communities)))
    if (length(memb) == igraph::vcount(g) && any(is.finite(memb))) {
      groups <- pmax(1L, memb)
    }
  }
  groups[!is.finite(groups)] <- 1L

  palette <- grDevices::hcl.colors(max(groups, 1L, na.rm = TRUE), palette = "Dark 3")
  colors <- palette[pmax(1L, pmin(length(palette), groups))]
  # IRaMuTeQ 3.0 applique rainbow(length(com)) aux communautés.
  palette_iramuteq <- grDevices::rainbow(max(groups, 1L, na.rm = TRUE))
  couleurs_iramuteq <- palette_iramuteq[pmax(1L, pmin(length(palette_iramuteq), groups))]

  nodes <- data.frame(
    id = vnames,
    label = vnames,
    frequency = vfreq,
    size = vsize,
    group = paste0("communaute_", groups),
    color = colors,
    color_iramuteq = couleurs_iramuteq,
    x = layout_xy[, 1],
    y = layout_xy[, 2],
    x_igraph = positions_png[, 1],
    y_igraph = positions_png[, 2],
    x_iramuteq = positions_iramuteq[, 1],
    y_iramuteq = positions_iramuteq[, 2],
    size_igraph = as.numeric(taille_png),
    label_size_igraph = as.numeric(taille_texte_png),
    stringsAsFactors = FALSE,
    check.names = FALSE
  )

  edges_raw <- igraph::as_data_frame(g, what = "edges")
  if (nrow(edges_raw) > 0) {
    edge_weight <- suppressWarnings(as.numeric(edges_raw$weight))
    edge_weight[!is.finite(edge_weight)] <- 0
    edge_width <- if (isTRUE(edge_width_by_index)) {
      calculer_largeurs_aretes_simi(edge_weight, max_out = 9, min_out = 1.2, cap_out = 10.5)
    } else {
      rep(1.6, length(edge_weight))
    }
    edges <- data.frame(
      id = paste0("e", seq_len(nrow(edges_raw))),
      source = as.character(edges_raw$from),
      target = as.character(edges_raw$to),
      weight = edge_weight,
      width = edge_width,
      width_igraph = if (isTRUE(edge_width_by_index)) {
        as.numeric(simi_largeurs_aretes_igraph(edge_weight, min_out = 0.8, max_out = 12, cap_out = 13.5))
      } else {
        rep(1, length(edge_weight))
      },
      label = if (isTRUE(edge_labels)) as.character(round(edge_weight, 3)) else "",
      stringsAsFactors = FALSE,
      check.names = FALSE
    )
  } else {
    edges <- data.frame(
      id = character(0),
      source = character(0),
      target = character(0),
      weight = numeric(0),
      width = numeric(0),
      width_igraph = numeric(0),
      label = character(0),
      stringsAsFactors = FALSE,
      check.names = FALSE
    )
  }

  # L'ancien rendu BubbleSets n'est plus affiché : on évite la duplication
  # des regroupements de nœuds. Le graphe communautaire construit ses halos
  # à partir des champs group et color_iramuteq déjà exportés.
  # Conserver une liste vide pour la compatibilité des anciens lecteurs JSON.
  halos <- list()

  payload <- list(
    schema = "iramuteq-lite.similitudes.cytoscape.v1",
    success = TRUE,
    nodes = nodes,
    edges = edges,
    halos = halos,
    meta = list(
      title = if (!is.null(info_text) && nzchar(as.character(info_text))) as.character(info_text) else "Analyse de similitudes de Vergès",
      renderer = "cytoscape.js + rendu communautaire sur positions R",
      igraph_layout = TRUE,
      igraph_layout_method = "simi_calculer_positions_igraph",
      iramuteq_layout_method = disposition_iramuteq$methode,
      iramuteq_layout_fallback_reason = disposition_iramuteq$raison,
      n_communautes = length(unique(groups)),
      n_composantes = simi$n_composantes %||% NA_integer_,
      community_method = simi$community_method %||% NA_character_,
      max_tree = simi$max_tree %||% NA,
      layout_type = simi$layout_type %||% NA_character_,
      n_aretes = igraph::ecount(g),
      vertex_text_by_freq = isTRUE(vertex_text_by_freq),
      method = simi$method %||% NA_character_,
      seuil = simi$seuil %||% NA_real_,
      n_aretes_avant_seuil = simi$n_aretes_avant_seuil %||% NA_integer_,
      n_aretes_supprimees_seuil = simi$n_aretes_supprimees_seuil %||% NA_integer_,
      n_aretes_apres_seuil = simi$n_aretes_apres_seuil %||% NA_integer_,
      layout_spacing = layout_spacing,
      n_terms_used = simi$n_terms_used %||% igraph::vcount(g),
      n_terms_total = simi$n_terms_total %||% igraph::vcount(g),
      top_terms_requested = simi$top_terms_requested %||% NA_integer_
    )
  )

  jsonlite::write_json(payload, chemin_sortie, auto_unbox = TRUE, pretty = TRUE, null = "null")
  invisible(chemin_sortie)
}

# Alias de compatibilité utilisé explicitement par app.R.
fn_construire_simi <- function(...) {
  construire_graphe_similitudes(...)
}

tracer_graphe_similitudes <- function(g,
                                     layout = NULL,
                                     edge_labels = TRUE,
                                     edge_width_by_index = TRUE,
                                     vertex_text_by_freq = FALSE,
                                     vertex_freq = NULL,
                                     vertex_bubbles = TRUE,
                                     main = "Graphe de similitude",
                                     communities = NULL,
                                     halo = FALSE,
                                     zoom = 1,
                                     layout_spacing = 1.7,
                                     info_text = NULL) {
  if (is.null(g) || !inherits(g, "igraph") || igraph::vcount(g) == 0) {
    plot.new()
    text(0.5, 0.5, "Aucun graphe de similitude.\nCliquez sur 'Paramétrer' puis 'Lancer l'analyse de similitudes'.", cex = 1.0)
    return(invisible(NULL))
  }

  lo <- layout
  if (is.null(lo) || !is.matrix(lo) || nrow(lo) != igraph::vcount(g)) {
    lo <- igraph::layout_with_fr(g)
  }

  vertex_labels <- igraph::V(g)$name
  vertex_size <- igraph::V(g)$size
  if (is.null(vertex_size)) vertex_size <- 8
  vf <- suppressWarnings(as.numeric(vertex_freq))
  if (!length(vf) || length(vf) != igraph::vcount(g)) {
    vf <- suppressWarnings(as.numeric(vertex_size))
  }
  vertex_label_cex <- 0.95
  if (isTRUE(vertex_text_by_freq) && length(vf) == igraph::vcount(g)) {
    vertex_label_cex <- as.numeric(normaliser_vecteur_simi(sqrt(pmax(vf, 0)), 0.7, 2.2))
  }

  edge_width <- igraph::E(g)$width
  if (isTRUE(edge_width_by_index)) {
    edge_weight <- suppressWarnings(as.numeric(igraph::E(g)$weight))
    if (length(edge_weight) == igraph::ecount(g) && any(is.finite(edge_weight))) {
      edge_width <- as.numeric(calculer_largeurs_aretes_simi(edge_weight, max_out = 6.5, min_out = 0.8, cap_out = 9))
    } else if (is.null(edge_width) || length(edge_width) != igraph::ecount(g)) {
      edge_width <- 1
    }
  } else {
    edge_width <- 1
  }

  zoom <- suppressWarnings(as.numeric(zoom))
  if (!is.finite(zoom) || is.na(zoom) || zoom <= 0) zoom <- 1
  layout_spacing <- normaliser_espacement_simi(layout_spacing)

  edge_lab <- if (isTRUE(edge_labels)) round(igraph::E(g)$weight, 3) else NA

  vcol <- "#2C7FB8"
  mark_groups <- NULL
  mark_col <- NULL
  mark_border <- NULL
  if (!is.null(communities) && inherits(communities, "communities")) {
    memb <- igraph::membership(communities)
    memb <- as.integer(memb)
    if (length(memb) == igraph::vcount(g) && any(is.finite(memb))) {
      ncom <- max(memb, na.rm = TRUE)
      pal <- grDevices::hcl.colors(ncom, palette = "Dark 3")
      idx <- pmax(1L, pmin(length(pal), memb))
      vcol <- pal[idx]

      if (isTRUE(halo)) {
        mark_groups <- igraph::groups(communities)
        mark_col <- grDevices::adjustcolor(pal, alpha.f = 0.22)
        mark_border <- grDevices::adjustcolor(pal, alpha.f = 0.85)
      }
    }
  }

  old_par <- graphics::par(no.readonly = TRUE)
  on.exit(graphics::par(old_par), add = TRUE)
  graphics::par(mar = c(1.2, 1.2, 3.2, 1.2))

  lo_mat <- as.matrix(lo)
  if (ncol(lo_mat) < 2) {
    lo_mat <- cbind(lo_mat, rep(0, nrow(lo_mat)))
  }
  lo_plot <- lo_mat[, 1:2, drop = FALSE]
  lo_plot <- igraph::norm_coords(
    lo_plot,
    xmin = -layout_spacing,
    xmax = layout_spacing,
    ymin = -layout_spacing,
    ymax = layout_spacing
  )
  xlim_use <- c(-layout_spacing / zoom, layout_spacing / zoom)
  ylim_use <- c(-layout_spacing / zoom, layout_spacing / zoom)

  plot(
    g,
    layout = lo_plot,
    vertex.label = vertex_labels,
    vertex.label.cex = vertex_label_cex,
    vertex.size = vertex_size,
    vertex.shape = if (isTRUE(vertex_bubbles)) "circle" else "none",
    vertex.color = vcol,
    vertex.frame.color = "#1f4f7a",
    edge.width = edge_width,
    edge.color = grDevices::adjustcolor("#303030", alpha.f = 0.85),
    edge.label = edge_lab,
    edge.label.cex = 0.75,
    mark.groups = mark_groups,
    mark.col = mark_col,
    mark.border = mark_border,
    main = main,
    xlim = xlim_use,
    ylim = ylim_use,
    rescale = FALSE
  )

  if (!is.null(info_text) && nzchar(as.character(info_text))) {
    graphics::mtext(as.character(info_text), side = 3, line = 0.2, cex = 0.85, col = "#37474F")
  }
}

tracer_graphe_similitudes_plotly <- function(g,
                                            layout = NULL,
                                            edge_width_by_index = TRUE,
                                            vertex_freq = NULL,
                                            communities = NULL,
                                            info_text = NULL) {
  if (!requireNamespace("plotly", quietly = TRUE)) {
    return(NULL)
  }
  if (is.null(g) || !inherits(g, "igraph") || igraph::vcount(g) == 0) {
    return(plotly::plot_ly())
  }

  lo <- layout
  if (is.null(lo) || !is.matrix(lo) || nrow(lo) != igraph::vcount(g)) {
    lo <- igraph::layout_with_fr(g)
  }
  lo <- as.matrix(lo)
  if (ncol(lo) < 2) lo <- cbind(lo, rep(0, nrow(lo)))

  vnames <- igraph::V(g)$name
  vsize <- suppressWarnings(as.numeric(igraph::V(g)$size))
  if (!length(vsize) || length(vsize) != igraph::vcount(g)) {
    vsize <- calculer_tailles_sommets_simi(vertex_freq, min_out = 8, max_out = 34)
  }
  if (!length(vsize) || length(vsize) != igraph::vcount(g)) {
    vsize <- rep(12, igraph::vcount(g))
  }

  vcol <- rep("#2C7FB8", igraph::vcount(g))
  if (!is.null(communities) && inherits(communities, "communities")) {
    memb <- as.integer(igraph::membership(communities))
    if (length(memb) == igraph::vcount(g) && any(is.finite(memb))) {
      pal <- grDevices::hcl.colors(max(memb, na.rm = TRUE), palette = "Dark 3")
      vcol <- pal[pmax(1L, pmin(length(pal), memb))]
    }
  }

  nodes_df <- data.frame(
    name = vnames,
    x = lo[, 1],
    y = lo[, 2],
    size = vsize,
    color = vcol,
    stringsAsFactors = FALSE
  )

  edges_df <- igraph::as_data_frame(g, what = "edges")
  edge_width <- if (igraph::ecount(g) > 0 && isTRUE(edge_width_by_index)) {
    calculer_largeurs_aretes_simi(edges_df$weight, max_out = 6.5, min_out = 0.8, cap_out = 9)
  } else {
    rep(1, nrow(edges_df))
  }

  p <- plotly::plot_ly(source = "simi_plotly")

  if (nrow(edges_df) > 0) {
    idx_from <- match(edges_df$from, nodes_df$name)
    idx_to <- match(edges_df$to, nodes_df$name)
    for (i in seq_len(nrow(edges_df))) {
      if (!is.finite(idx_from[i]) || !is.finite(idx_to[i])) next
      p <- plotly::add_segments(
        p,
        x = nodes_df$x[idx_from[i]],
        y = nodes_df$y[idx_from[i]],
        xend = nodes_df$x[idx_to[i]],
        yend = nodes_df$y[idx_to[i]],
        inherit = FALSE,
        line = list(color = "rgba(48,48,48,0.80)", width = edge_width[i]),
        hoverinfo = "text",
        text = paste0(edges_df$from[i], " ↔ ", edges_df$to[i], "<br>Indice: ", round(edges_df$weight[i], 3)),
        showlegend = FALSE
      )
    }
  }

  p <- plotly::add_markers(
    p,
    data = nodes_df,
    x = ~x,
    y = ~y,
    text = ~name,
    hoverinfo = "text",
    marker = list(
      size = ~size,
      color = ~color,
      line = list(color = "#1f4f7a", width = 1)
    ),
    showlegend = FALSE
  )

  p <- plotly::layout(
    p,
    title = list(text = if (!is.null(info_text) && nzchar(as.character(info_text))) as.character(info_text) else "Graphe de similitude"),
    xaxis = list(title = "", showgrid = FALSE, zeroline = FALSE, showticklabels = FALSE, fixedrange = FALSE),
    yaxis = list(title = "", showgrid = FALSE, zeroline = FALSE, showticklabels = FALSE, fixedrange = FALSE, scaleanchor = "x"),
    dragmode = "pan"
  )
  plotly::config(p, displayModeBar = TRUE, scrollZoom = TRUE)
}

tracer_graphe_similitudes_visnetwork <- function(g,
                                                layout = NULL,
                                                edge_width_by_index = TRUE,
                                                edge_labels = TRUE,
                                                vertex_freq = NULL,
                                                communities = NULL,
                                                halo = FALSE,
                                                layout_spacing = 1.7,
                                                info_text = NULL) {
  if (!requireNamespace("visNetwork", quietly = TRUE)) {
    return(NULL)
  }
  if (is.null(g) || !inherits(g, "igraph") || igraph::vcount(g) == 0) {
    return(visNetwork::visNetwork(data.frame(id = character(0)), data.frame(from = character(0), to = character(0))))
  }

  lo <- layout
  if (is.null(lo) || !is.matrix(lo) || nrow(lo) != igraph::vcount(g)) {
    lo <- igraph::layout_with_fr(g)
  }
  lo <- as.matrix(lo)
  if (ncol(lo) < 2) lo <- cbind(lo, rep(0, nrow(lo)))
  layout_spacing <- normaliser_espacement_simi(layout_spacing)
  lo <- igraph::norm_coords(
    lo[, 1:2, drop = FALSE],
    xmin = -450 * layout_spacing,
    xmax = 450 * layout_spacing,
    ymin = -360 * layout_spacing,
    ymax = 360 * layout_spacing
  )

  vnames <- igraph::V(g)$name
  vsize <- suppressWarnings(as.numeric(igraph::V(g)$size))
  if (!length(vsize) || length(vsize) != igraph::vcount(g)) {
    vsize <- calculer_tailles_sommets_simi(vertex_freq, min_out = 8, max_out = 30)
  }
  # VisNetwork taille mieux avec un range plus serré.
  vsize <- as.numeric(normaliser_vecteur_simi(vsize, 14, 42))
  if (!length(vsize) || length(vsize) != igraph::vcount(g) || all(!is.finite(vsize))) {
    vsize <- rep(24, igraph::vcount(g))
  }
  vsize[!is.finite(vsize)] <- 24

  vcol <- rep("#2C7FB8", igraph::vcount(g))
  groups <- rep("g1", igraph::vcount(g))
  if (!is.null(communities) && inherits(communities, "communities")) {
    memb <- as.integer(igraph::membership(communities))
    if (length(memb) == igraph::vcount(g) && any(is.finite(memb))) {
      pal <- grDevices::hcl.colors(max(memb, na.rm = TRUE), palette = "Dark 3")
      idx <- pmax(1L, pmin(length(pal), memb))
      vcol <- pal[idx]
      groups <- paste0("g", idx)
    }
  }

  nodes <- data.frame(
    id = vnames,
    label = vnames,
    value = vsize,
    x = lo[, 1],
    y = lo[, 2],
    group = groups,
    stringsAsFactors = FALSE
  )
  nodes$physics <- TRUE
  nodes$fixed <- FALSE
  nodes$title <- nodes$label

  edges <- igraph::as_data_frame(g, what = "edges")
  if (nrow(edges) > 0) {
    w <- suppressWarnings(as.numeric(edges$weight))
    if (isTRUE(edge_width_by_index)) {
      w[!is.finite(w)] <- 0
      edges$width <- as.numeric(calculer_largeurs_aretes_simi(w, max_out = 8, min_out = 1, cap_out = 10))
    } else {
      edges$width <- 1.2
    }
    if (isTRUE(edge_labels)) {
      edges$title <- paste0(edges$from, " ↔ ", edges$to, "<br>Indice: ", round(edges$weight, 3))
    } else {
      edges$title <- paste0(edges$from, " ↔ ", edges$to)
    }
    edges$color <- "#4A4A4A"
  } else {
    edges$width <- numeric(0)
    edges$title <- character(0)
    edges$color <- character(0)
  }

  graph_height <- paste0(as.integer(min(1800, max(980, round(980 * layout_spacing)))), "px")
  spring_length <- as.integer(round(170 * layout_spacing))
  gravity <- -30 * layout_spacing
  central_gravity <- 0.005 / layout_spacing

  p <- visNetwork::visNetwork(nodes, edges, width = "100%", height = graph_height, main = info_text) |>
    visNetwork::visEdges(smooth = FALSE, color = list(color = "#4A4A4A", opacity = 0.8)) |>
    visNetwork::visNodes(shape = "dot", borderWidth = 1.2, font = list(size = 22)) |>
    visNetwork::visPhysics(
      solver = "forceAtlas2Based",
      forceAtlas2Based = list(
        gravitationalConstant = gravity,
        centralGravity = central_gravity,
        springLength = spring_length,
        springConstant = 0.045
      ),
      stabilization = list(iterations = 250)
    ) |>
    visNetwork::visLayout(randomSeed = 42, improvedLayout = TRUE) |>
    visNetwork::visInteraction(navigationButtons = TRUE, dragNodes = TRUE, dragView = TRUE, zoomView = TRUE, hover = TRUE) |>
    visNetwork::visOptions(highlightNearest = list(enabled = TRUE, degree = 1, hover = TRUE))

  ugr <- unique(groups)
  for (grp in ugr) {
    idx <- which(groups == grp)[1]
    col_grp <- vcol[idx]
    shadow_cfg <- if (isTRUE(halo) && length(ugr) > 1) {
      list(enabled = TRUE, color = grDevices::adjustcolor(col_grp, alpha.f = 0.45), size = 16, x = 0, y = 0)
    } else {
      FALSE
    }
    p <- visNetwork::visGroups(
      p,
      groupname = grp,
      color = list(background = col_grp, border = "#1f4f7a"),
      shadow = shadow_cfg
    )
  }

  p
}
