# Rôle du fichier: afc.R porte une partie du pipeline d'analyse IRaMuTeQ-like.
# Ce script centralise une responsabilité métier/technique utilisée par l'application.
# Il facilite la maintenance en explicitant le périmètre et les points d'intégration.
# afc.R
# AFC (Analyse Factorielle des Correspondances) pour classes × termes et classes × variables étoilées
# Dépendance principale : FactoMineR (CA)
# Le fichier fournit les fonctions attendues par app.R, sans changer la logique globale :
# - calcul des tables de contingence
# - exécution de l'AFC
# - statistiques (fréquence, chi2, p-value)
# - tracés avec axes centrés (0 au centre) et limites symétriques
# - option anti-chevauchement des labels (placement en spirale + tests de collision)

verifier_factominer <- function() {
  if (!requireNamespace("FactoMineR", quietly = TRUE)) {
    stop("AFC : le package 'FactoMineR' n'est pas installé ou indisponible dans l'environnement.")
  }
}

.ajouter_log_si_disponible <- function(rv, message) {
  if (is.null(rv) || !nzchar(message)) return(invisible(NULL))

  if (exists("ajouter_log", mode = "function", inherits = TRUE)) {
    ajouter_log(rv, message)
    return(invisible(NULL))
  }

  rv$logs <- c(rv$logs, as.character(message))
  invisible(NULL)
}

# Limites symétriques autour de 0 pour centrer le graphe (0,0) au centre
calculer_lim_sym <- function(x, y, marge = 0.08) {
  x <- x[is.finite(x)]
  y <- y[is.finite(y)]
  if (length(x) == 0 || length(y) == 0) return(c(-1, 1))
  m <- max(abs(c(x, y)))
  if (!is.finite(m) || m == 0) m <- 1
  m <- m * (1 + marge)
  c(-m, m)
}

.normaliser_coords_trace_afc <- function(coords) {
  if (is.null(coords)) {
    return(NULL)
  }

  if (is.vector(coords)) {
    row_labels <- names(coords)
    return(matrix(
      as.numeric(coords),
      ncol = 1L,
      dimnames = list(row_labels, NULL)
    ))
  }

  if (is.matrix(coords) || is.data.frame(coords)) {
    return(as.matrix(coords))
  }

  NULL
}

.resoudre_axes_trace_afc <- function(coords, axes = c(1, 2)) {
  coords_mat <- .normaliser_coords_trace_afc(coords)
  if (is.null(coords_mat)) {
    return(NULL)
  }

  n_axes <- ncol(coords_mat)
  if (!is.finite(n_axes) || n_axes < 1) {
    return(NULL)
  }

  ax1 <- max(1L, min(as.integer(axes[1]), n_axes))
  has_second <- n_axes >= 2L && length(axes) >= 2L
  ax2 <- if (has_second) max(1L, min(as.integer(axes[2]), n_axes)) else ax1

  list(ax1 = ax1, ax2 = ax2, has_second = has_second, coords = coords_mat)
}

.extraire_coordonnees_trace_afc <- function(coords, axes = c(1, 2)) {
  resolved <- .resoudre_axes_trace_afc(coords, axes)
  if (is.null(resolved)) {
    stop("AFC : coordonnees insuffisantes pour le trace.")
  }

  coords_mat <- resolved$coords

  list(
    x = as.numeric(coords_mat[, resolved$ax1]),
    y = if (isTRUE(resolved$has_second)) as.numeric(coords_mat[, resolved$ax2]) else rep(0, nrow(coords_mat)),
    axes = resolved
  )
}

# Ajoute les positions effectivement calculees par l'AFC aux statistiques des
# termes. Aucun point n'est reconstruit pour les termes absents du plan.
ajouter_coordonnees_afc_aux_termes_iramuteq <- function(termes_df,
                                                        coords_termes,
                                                        colonne_terme = "Terme") {
  if (is.null(termes_df) || !is.data.frame(termes_df)) {
    return(termes_df)
  }

  n_lignes <- nrow(termes_df)
  x <- rep(NA_real_, n_lignes)
  y <- rep(NA_real_, n_lignes)

  if (!colonne_terme %in% names(termes_df) || is.null(coords_termes)) {
    termes_df$afc_x <- x
    termes_df$afc_y <- y
    return(termes_df)
  }

  coords_mat <- .normaliser_coords_trace_afc(coords_termes)
  if (is.null(coords_mat)) {
    termes_df$afc_x <- x
    termes_df$afc_y <- y
    return(termes_df)
  }

  noms_coords <- rownames(coords_mat)
  if (!nrow(coords_mat) || !ncol(coords_mat) ||
      is.null(noms_coords) || !length(noms_coords)) {
    termes_df$afc_x <- x
    termes_df$afc_y <- y
    return(termes_df)
  }

  normaliser_termes <- function(valeurs) {
    tolower(trimws(as.character(valeurs)))
  }
  index_coords <- match(
    normaliser_termes(termes_df[[colonne_terme]]),
    normaliser_termes(noms_coords)
  )
  positions_valides <- !is.na(index_coords)

  if (any(positions_valides)) {
    x[positions_valides] <- suppressWarnings(as.numeric(coords_mat[index_coords[positions_valides], 1L]))
    if (ncol(coords_mat) >= 2L) {
      y[positions_valides] <- suppressWarnings(as.numeric(coords_mat[index_coords[positions_valides], 2L]))
    } else {
      # Une AFC a un seul axe : le trace la represente avec y = 0.
      y[positions_valides] <- 0
    }
  }

  termes_df$afc_x <- x
  termes_df$afc_y <- y
  termes_df
}

.calculer_limites_trace_afc <- function(x, y, has_second_axis = TRUE) {
  xlim_use <- calculer_lim_sym(x, 0)
  if (isTRUE(has_second_axis)) {
    ylim_use <- calculer_lim_sym(y, 0)
  } else {
    amplitude <- max(abs(xlim_use))
    if (!is.finite(amplitude) || amplitude <= 0) amplitude <- 1
    y_half <- max(0.45, amplitude * 0.18)
    ylim_use <- c(-y_half, y_half)
  }

  list(xlim = xlim_use, ylim = ylim_use)
}

.selectionner_termes_trace_afc <- function(obj,
                                           axes = c(1, 2),
                                           top_termes = 120L,
                                           termes_forces = character(0)) {
  if (is.null(obj$colcoord) || is.null(obj$termes_stats)) return(NULL)

  cc <- obj$colcoord
  st <- obj$termes_stats
  coords_termes <- .extraire_coordonnees_trace_afc(cc, axes = axes)
  normaliser_termes <- function(valeurs) {
    termes <- trimws(as.character(valeurs))
    Encoding(termes) <- "UTF-8"
    termes <- tolower(termes)
    Encoding(termes) <- "UTF-8"
    termes
  }
  noms_coords_norm <- normaliser_termes(rownames(cc))

  st <- st[!is.na(st$Terme) & nzchar(st$Terme), , drop = FALSE]
  st <- st[normaliser_termes(st$Terme) %in% noms_coords_norm, , drop = FALSE]

  # Dans IRaMuTeQ, la sélection des mots pour le graphique repose sur
  # le χ² et non sur la p-value. Aucun filtrage de significativité n'est
  # appliqué ici, et les coordonnées déjà calculées ne sont jamais modifiées.
  if (!nrow(st)) return(NULL)
  if ("chi2" %in% names(st)) {
    score <- suppressWarnings(as.numeric(st$chi2))
    score[!is.finite(score)] <- -Inf
  } else {
    score <- suppressWarnings(as.numeric(st$frequency))
    score[!is.finite(score)] <- -Inf
  }
  st <- st[order(-score, na.last = TRUE), , drop = FALSE]
  if (!nrow(st)) return(NULL)

  # Conserver un nombre global d'étiquettes compatible avec les graphiques
  # de Lab ; l'ordre de priorité dépend désormais du χ².
  termes_selectionnes <- st
  if (!is.null(top_termes) && is.finite(top_termes) && nrow(st) > top_termes) {
    termes_selectionnes <- st[seq_len(top_termes), , drop = FALSE]
  }

  # Les mots reperes de l'Auto discriminante doivent toujours etre visibles,
  # meme s'ils ne font pas partie des termes les plus frequents du graphique.
  termes_forces <- unique(as.character(termes_forces))
  termes_forces <- termes_forces[!is.na(termes_forces) & nzchar(termes_forces)]
  index_force <- unique(match(normaliser_termes(termes_forces), normaliser_termes(st$Terme)))
  index_force <- index_force[is.finite(index_force) & !is.na(index_force)]
  if (length(index_force)) {
    lignes_forcees <- st[index_force, , drop = FALSE]
    lignes_forcees <- lignes_forcees[
      !normaliser_termes(lignes_forcees$Terme) %in% normaliser_termes(termes_selectionnes$Terme),
      ,
      drop = FALSE
    ]
    if (nrow(lignes_forcees)) {
      termes_selectionnes <- rbind(termes_selectionnes, lignes_forcees)
    }
  }

  st <- termes_selectionnes
  if (nrow(st) < 2L) return(NULL)

  mots <- st$Terme
  index_coords <- match(normaliser_termes(mots), noms_coords_norm)
  list(
    stats = st,
    mots = mots,
    x = coords_termes$x[index_coords],
    y = coords_termes$y[index_coords],
    axes = coords_termes$axes
  )
}

.etiquette_axe_y_afc <- function(axis_info) {
  if (isTRUE(axis_info$has_second)) {
    return(paste0("Axe ", axis_info$ax2))
  }
  "Projection 1D"
}

# Repulsion optionnelle des etiquettes : conserver les coordonnees factorielles.
# Les classes et les mots sont consideres simultanement dans le placement.
.tracer_afc_ggrepel <- function(
  x_termes, y_termes, termes, couleurs_termes, tailles_termes,
  x_classes, y_classes, noms_classes, limites_x, limites_y, axes,
  afficher_points_termes = TRUE
) {
  if (!requireNamespace("ggplot2", quietly = TRUE) ||
      !requireNamespace("ggrepel", quietly = TRUE)) {
    stop("Le mode ggrepel requiert les packages R ggplot2 et ggrepel.")
  }

  donnees_classes <- data.frame(
    x = as.numeric(x_classes), y = as.numeric(y_classes),
    etiquette = as.character(noms_classes),
    couleur = rep("black", length(x_classes)),
    taille = rep(3.5, length(x_classes)),
    stringsAsFactors = FALSE
  )
  donnees_termes <- data.frame(
    x = as.numeric(x_termes), y = as.numeric(y_termes),
    etiquette = as.character(termes),
    couleur = as.character(couleurs_termes),
    taille = as.numeric(tailles_termes) * 3.2,
    stringsAsFactors = FALSE
  )
  donnees_etiquettes <- rbind(donnees_classes, donnees_termes)

  graphique <- ggplot2::ggplot() +
    ggplot2::geom_hline(yintercept = 0, colour = "gray80", linewidth = 0.35) +
    ggplot2::geom_vline(xintercept = 0, colour = "gray80", linewidth = 0.35) +
    ggplot2::geom_point(
      data = donnees_classes,
      mapping = ggplot2::aes(x = x, y = y),
      colour = "black", size = 2.1
    )

  # Les points des mots sont facultatifs : leurs étiquettes restent affichées.
  if (isTRUE(afficher_points_termes)) {
    graphique <- graphique + ggplot2::geom_point(
      data = donnees_termes,
      mapping = ggplot2::aes(x = x, y = y, colour = couleur),
      size = 1.0
    )
  }

  graphique <- graphique +
    ggrepel::geom_text_repel(
      data = donnees_etiquettes,
      mapping = ggplot2::aes(
        x = x, y = y, label = etiquette, colour = couleur, size = taille
      ),
      box.padding = 0.22,
      point.padding = 0.12,
      max.overlaps = Inf,
      max.time = 0.35,
      max.iter = 1500L,
      seed = 42,
      min.segment.length = 0,
      segment.colour = "gray65",
      segment.size = 0.25,
      show.legend = FALSE
    ) +
    ggplot2::scale_colour_identity() +
    ggplot2::scale_size_identity() +
    ggplot2::coord_cartesian(
      xlim = limites_x, ylim = limites_y, expand = TRUE, clip = "off"
    ) +
    ggplot2::labs(
      x = paste0("Axe ", axes$ax1),
      y = .etiquette_axe_y_afc(axes)
    ) +
    ggplot2::theme_classic(base_size = 12) +
    ggplot2::theme(
      # Même gris clair que les exportations AFC en tracé classique.
      plot.background = ggplot2::element_rect(fill = "#F2F3F5", colour = NA),
      panel.background = ggplot2::element_rect(fill = "#F2F3F5", colour = NA),
      legend.position = "none",
      plot.margin = ggplot2::margin(20, 38, 20, 30)
    )

  print(graphique)
  invisible(graphique)
}

# Test de chevauchement rectangles
.rectangles_chevauchent <- function(r1, r2) {
  !(r1$xmax < r2$xmin || r2$xmax < r1$xmin || r1$ymax < r2$ymin || r2$ymax < r1$ymin)
}

# Placement anti-chevauchement des labels
# Technique : on place les mots un par un. Si collision avec un label déjà placé, on déplace le label le long d'une spirale
# (rayon croissant + angle) jusqu'à trouver une position non collisionnante, ou jusqu'à max_iter.
placer_labels_sans_chevauchement_spirale <- function(x, y, labels, cex_vec, max_iter = 220) {
  x <- as.numeric(x)
  y <- as.numeric(y)
  n <- length(labels)
  if (n == 0) return(list(x = x, y = y))

  if (length(cex_vec) == 1) cex_vec <- rep(cex_vec, n)
  cex_vec <- as.numeric(cex_vec)
  cex_vec[!is.finite(cex_vec)] <- 1

  usr <- par("usr")
  rx <- usr[2] - usr[1]
  ry <- usr[4] - usr[3]
  if (!is.finite(rx) || rx == 0) rx <- 1
  if (!is.finite(ry) || ry == 0) ry <- 1

  # Pas de déplacement relatif à l'étendue du graphe
  pas <- 0.012 * max(rx, ry)

  x2 <- x
  y2 <- y

  rects <- vector("list", n)

  for (i in seq_len(n)) {
    lab <- labels[i]
    cexi <- cex_vec[i]

    wi <- strwidth(lab, units = "user", cex = cexi)
    hi <- strheight(lab, units = "user", cex = cexi)

    if (!is.finite(wi) || wi == 0) wi <- 0.02 * rx
    if (!is.finite(hi) || hi == 0) hi <- 0.02 * ry

    xi <- x2[i]
    yi <- y2[i]

    ri <- list(
      xmin = xi - wi / 2, xmax = xi + wi / 2,
      ymin = yi - hi / 2, ymax = yi + hi / 2
    )

    collision <- FALSE
    if (i > 1) {
      for (j in seq_len(i - 1)) {
        if (!is.null(rects[[j]]) && .rectangles_chevauchent(ri, rects[[j]])) {
          collision <- TRUE
          break
        }
      }
    }

    if (!collision) {
      rects[[i]] <- ri
      next
    }

    # Recherche en spirale
    angle <- 0
    rayon <- pas

    trouve <- FALSE
    for (k in seq_len(max_iter)) {
      angle <- angle + 0.65
      rayon <- rayon + pas * 0.15

      xi_try <- x[i] + rayon * cos(angle)
      yi_try <- y[i] + rayon * sin(angle)

      ri_try <- list(
        xmin = xi_try - wi / 2, xmax = xi_try + wi / 2,
        ymin = yi_try - hi / 2, ymax = yi_try + hi / 2
      )

      collision2 <- FALSE
      if (i > 1) {
        for (j in seq_len(i - 1)) {
          if (!is.null(rects[[j]]) && .rectangles_chevauchent(ri_try, rects[[j]])) {
            collision2 <- TRUE
            break
          }
        }
      }

      if (!collision2) {
        x2[i] <- xi_try
        y2[i] <- yi_try
        rects[[i]] <- ri_try
        trouve <- TRUE
        break
      }
    }

    if (!trouve) {
      rects[[i]] <- ri
    }
  }

  list(x = x2, y = y2)
}


# Reproduit la stratégie de stopoverlap() d'IRaMuTeQ 3.0
# (Rscripts/Rgraph.R) pour l'affichage classique des mots de l'AFC.
# Les étiquettes les plus grandes sont placées en premier. À partir de
# leur coordonnée factorielle, une spirale est explorée jusqu'à ce
# qu'aucune collision ne soit détectée. Un mot impossible à placer avant
# le rayon de sortie historique sqrt(0.5) n'est pas dessiné.
# Les coordonnées de l'AFC ne sont jamais modifiées.
.placer_mots_stopoverlap_iramuteq <- function(
    x, y, labels, cex_vec, angles_initiaux = NULL
) {
  x <- as.numeric(x)
  y <- as.numeric(y)
  labels <- as.character(labels)
  nombre <- length(labels)
  if (length(x) != nombre || length(y) != nombre) {
    stop("AFC stopoverlap : coordonnées et étiquettes de longueurs différentes.")
  }
  if (length(cex_vec) == 1L) cex_vec <- rep(cex_vec, nombre)
  cex_vec <- as.numeric(cex_vec)
  if (length(cex_vec) != nombre) {
    stop("AFC stopoverlap : nombre de tailles d'étiquettes incompatible.")
  }
  if (!is.null(angles_initiaux) && length(angles_initiaux) != nombre) {
    stop("AFC stopoverlap : nombre d'angles initiaux incompatible.")
  }
  if (!nombre) {
    return(list(
      x = x, y = y, garder = logical(0), ordre = integer(0),
      non_traces = data.frame(
        Terme = character(0), x_afc = numeric(0), y_afc = numeric(0),
        taille = numeric(0), indice = integer(0), stringsAsFactors = FALSE
      )
    ))
  }
  cex_vec[!is.finite(cex_vec) | cex_vec <= 0] <- 0.9

  # IRaMuTeQ : tri préalable par cex décroissant, sans modifier l'ordre
  # des termes conservé dans les tableaux de résultats.
  ordre <- order(-cex_vec, seq_len(nombre))
  x_affiche <- rep(NA_real_, nombre)
  y_affiche <- rep(NA_real_, nombre)
  garder <- rep(FALSE, nombre)
  rectangles <- vector("list", nombre)
  nombre_places <- 0L

  # Paramètres historiques de stopoverlap() : thetaStep=.1, rStep=.5.
  pas_angulaire <- 0.1
  pas_rayon <- 0.5 * pas_angulaire / (2 * pi)
  rayon_limite <- sqrt(0.5)

  for (i in ordre) {
    if (!is.finite(x[[i]]) || !is.finite(y[[i]]) ||
        is.na(labels[[i]]) || !nzchar(labels[[i]])) next

    largeur <- strwidth(labels[[i]], cex = cex_vec[[i]], units = "user")
    hauteur <- strheight(labels[[i]], cex = cex_vec[[i]], units = "user")
    if (!is.finite(largeur) || !is.finite(hauteur) ||
        largeur <= 0 || hauteur <= 0) next

    angle <- if (is.null(angles_initiaux)) {
      stats::runif(1L, min = 0, max = 2 * pi)
    } else {
      as.numeric(angles_initiaux[[i]])
    }
    if (!is.finite(angle)) angle <- 0
    rayon <- 0
    x_essai <- x[[i]]
    y_essai <- y[[i]]

    repeat {
      rect <- c(
        xmin = x_essai - largeur / 2,
        xmax = x_essai + largeur / 2,
        ymin = y_essai - hauteur / 2,
        ymax = y_essai + hauteur / 2
      )

      # Le contact entre deux rectangles n'est pas une collision : comme
      # le test natif d'IRaMuTeQ, les inégalités sont strictes.
      collision <- FALSE
      if (nombre_places > 0L) {
        for (j in seq_len(nombre_places)) {
          autre <- rectangles[[j]]
          if (rect[["xmin"]] < autre[["xmax"]] &&
              rect[["xmax"]] > autre[["xmin"]] &&
              rect[["ymin"]] < autre[["ymax"]] &&
              rect[["ymax"]] > autre[["ymin"]]) {
            collision <- TRUE
            break
          }
        }
      }

      if (!collision) {
        nombre_places <- nombre_places + 1L
        rectangles[[nombre_places]] <- rect
        x_affiche[[i]] <- x_essai
        y_affiche[[i]] <- y_essai
        garder[[i]] <- TRUE
        break
      }

      # Le programme original arrête la recherche lorsque r > sqrt(0.5).
      # Le mot est omis et n'occupe aucun rectangle sur le graphique.
      if (rayon > rayon_limite) break

      angle <- angle + pas_angulaire
      rayon <- rayon + pas_rayon
      x_essai <- x[[i]] + rayon * cos(angle)
      y_essai <- y[[i]] + rayon * sin(angle)
    }
  }

  exclus <- which(!garder)
  list(
    x = x_affiche,
    y = y_affiche,
    garder = garder,
    ordre = ordre,
    non_traces = data.frame(
      Terme = labels[exclus],
      x_afc = x[exclus],
      y_afc = y[exclus],
      taille = cex_vec[exclus],
      indice = exclus,
      stringsAsFactors = FALSE
    )
  )
}

# Calcul des résidus standardisés par colonne (terme/modalité) et par classe
.calculer_residus_standardises <- function(tab) {
  tab <- as.matrix(tab)
  if (any(tab < 0, na.rm = TRUE)) stop("AFC : table de contingence invalide (valeurs négatives).")
  n <- sum(tab)
  if (!is.finite(n) || n <= 0) stop("AFC : table de contingence vide (somme nulle).")

  rs <- rowSums(tab)
  cs <- colSums(tab)
  attendu <- outer(rs, cs) / n

  # Résidus standardisés : (O - E) / sqrt(E)
  res <- (tab - attendu) / sqrt(attendu)
  res[!is.finite(res)] <- 0
  list(attendu = attendu, residus = res)
}

# Statistiques globales d'association d'une colonne (terme/modalité) avec les classes
# chi2 et p_value : test sur la distribution observée vs attendue sur les classes
.calculer_stats_colonnes <- function(tab, seuil_p = 0.05) {
  tab <- as.matrix(tab)
  n <- sum(tab)
  rs <- rowSums(tab)
  cs <- colSums(tab)
  k <- nrow(tab)

  exp_mat <- outer(rs, cs) / n
  exp_mat[!is.finite(exp_mat)] <- 0

  out <- data.frame(
    feature = colnames(tab),
    frequency = as.numeric(cs),
    chi2 = NA_real_,
    p_value = NA_real_,
    Classe_max = NA_character_,
    resid_max = NA_real_,
    stringsAsFactors = FALSE
  )

  rr <- .calculer_residus_standardises(tab)$residus

  for (j in seq_len(ncol(tab))) {
    obs <- tab[, j]
    expv <- exp_mat[, j]

    # chi2 global sur classes
    good <- expv > 0
    if (sum(good) >= 2) {
      chi2j <- sum((obs[good] - expv[good])^2 / expv[good])
      df <- max(1, sum(good) - 1)
      pv <- suppressWarnings(stats::pchisq(chi2j, df = df, lower.tail = FALSE))
    } else {
      chi2j <- NA_real_
      pv <- NA_real_
    }

    out$chi2[j] <- as.numeric(chi2j)
    out$p_value[j] <- as.numeric(pv)

    # classe de surreprésentation : max résidu standardisé
    rj <- rr[, j]
    imax <- which.max(rj)
    out$Classe_max[j] <- rownames(tab)[imax]
    out$resid_max[j] <- rj[imax]

  }

  out
}

# Construit la table Classes × Termes à partir d'un dfm quanteda
calculer_table_classes_termes <- function(dfm_obj, groupes, termes_cibles = NULL, max_termes = 400) {
  if (!inherits(dfm_obj, "dfm")) stop("AFC : dfm_obj doit être un objet quanteda::dfm.")
  if (is.null(groupes) || length(groupes) != quanteda::ndoc(dfm_obj)) stop("AFC : 'groupes' doit avoir la même longueur que ndoc(dfm_obj).")

  g <- suppressWarnings(as.integer(groupes))
  g[!is.finite(g) | is.na(g) | g <= 0] <- NA_integer_

  keep <- !is.na(g)
  dfm2 <- dfm_obj[keep, ]
  g2 <- as.character(g[keep])

  if (quanteda::ndoc(dfm2) < 2) stop("AFC : pas assez de segments classés (hors NA).")

  # Sélection des termes
  if (!is.null(termes_cibles)) {
    termes_cibles <- unique(as.character(termes_cibles))
    termes_cibles <- termes_cibles[!is.na(termes_cibles) & nzchar(termes_cibles)]
    termes_cibles <- intersect(termes_cibles, quanteda::featnames(dfm2))
    if (length(termes_cibles) >= 2) {
      dfm2 <- dfm2[, termes_cibles]
    }
  }

  if (quanteda::nfeat(dfm2) > max_termes) {
    # Important : la réduction à `max_termes` (400 par défaut) se fait
    # sur les termes les plus fréquents dans le DFM (quanteda::topfeatures),
    # pas sur les meilleurs chi2. Le chi2 est calculé ensuite sur la table
    # classes × termes retenue pour l'AFC.
    top <- quanteda::topfeatures(dfm2, n = max_termes)
    dfm2 <- dfm2[, names(top)]
  }

  if (quanteda::nfeat(dfm2) < 2) stop("AFC : moins de 2 termes disponibles pour l'AFC.")

  dfm_g <- quanteda::dfm_group(dfm2, groups = g2)
  mat <- as.matrix(dfm_g)
  if (nrow(mat) < 2 || ncol(mat) < 2) stop("AFC : table Classes × Termes trop petite.")

  # Noms des classes pour affichage
  rn <- rownames(mat)
  rn2 <- paste0("Classe ", rn)
  rownames(mat) <- rn2

  mat
}

# Exécution AFC classes × termes
executer_afc_classes <- function(dfm_obj, groupes, termes_cibles = NULL, max_termes = 400, seuil_p = 0.05, rv = NULL) {
  verifier_factominer()

  tab <- calculer_table_classes_termes(
    dfm_obj = dfm_obj,
    groupes = groupes,
    termes_cibles = termes_cibles,
    max_termes = max_termes
  )

  ca <- FactoMineR::CA(tab, graph = FALSE)

  rowcoord <- ca$row$coord
  colcoord <- ca$col$coord

  # Stats des termes (globales sur la table AFC)
  st <- .calculer_stats_colonnes(tab, seuil_p = seuil_p)
  names(st)[names(st) == "feature"] <- "Terme"

  # Harmonisation : noms de classes déjà "Classe X"
  st$Classe_max <- as.character(st$Classe_max)
  # Dans .calculer_stats_colonnes, les classes sont rownames(tab), donc déjà "Classe X"
  st <- ajouter_coordonnees_afc_aux_termes_iramuteq(st, colcoord)

  list(
    table = tab,
    ca = ca,
    rowcoord = rowcoord,
    colcoord = colcoord,
    termes_stats = st,
    seuil_p = seuil_p
  )
}


# Les classes, formes actives et formes supplémentaires doivent utiliser
# des bornes X/Y identiques pour comparer leurs distances sur le plan AFC.
# Cette fonction ne transforme jamais leurs coordonnées factorielles.
calculer_limites_communes_afc <- function(afc_obj,
                                         coordonnees_supplementaires = NULL,
                                         axes = c(1, 2)) {
  points_classes <- .extraire_coordonnees_trace_afc(afc_obj$rowcoord, axes)
  points_actifs <- .extraire_coordonnees_trace_afc(afc_obj$colcoord, axes)
  points <- list(points_classes, points_actifs)
  if (!is.null(coordonnees_supplementaires) &&
      NROW(coordonnees_supplementaires) > 0L) {
    points[[length(points) + 1L]] <- .extraire_coordonnees_trace_afc(
      coordonnees_supplementaires, axes
    )
  }
  x <- unlist(lapply(points, function(partie) partie$x), use.names = FALSE)
  y <- unlist(lapply(points, function(partie) partie$y), use.names = FALSE)
  .calculer_limites_trace_afc(x, y, points_classes$axes$has_second)
}

# Palette utilisée par les barres du dendrogramme CHD IRaMuTeQ.
# L'identifiant de classe, et non son ordre d'affichage, détermine la couleur.
.couleurs_classes_dendrogramme_afc <- function(noms_classes) {
  noms <- as.character(noms_classes)
  ids <- suppressWarnings(as.integer(sub(
    "^Classe[[:space:]]+", "", trimws(noms), ignore.case = TRUE
  )))
  palette <- c(
    "#f1261c", # classe 1 : rouge
    "#64f041", # classe 2 : vert
    "#66d8dd", # classe 3 : cyan
    "#6d24e8", # classe 4 : violet
    "#1225f5", # classe 5 : bleu
    "#6f6f6f", # classe 6 : gris
    "#ff9800", # classe 7 : orange
    "#8bc34a"  # classe 8 : vert clair
  )
  couleurs <- rep("black", length(ids))
  valides <- !is.na(ids) & is.finite(ids) & ids > 0L
  couleurs[valides] <- palette[((ids[valides] - 1L) %% length(palette)) + 1L]
  couleurs
}

# Tracé AFC des classes uniquement
tracer_afc_classes_seules <- function(obj,
                                      axes = c(1, 2),
                                      cex_labels = 1.0,
                                      top_termes = 120L,
                                      termes_forces = character(0),
                                      xlim_zoom = NULL,
                                      ylim_zoom = NULL) {
  if (is.null(obj$ca) || is.null(obj$rowcoord)) stop("AFC classes : objet incomplet.")
  rc <- obj$rowcoord
  coords_classes <- .extraire_coordonnees_trace_afc(rc, axes = axes)
  x_c <- coords_classes$x
  y_c <- coords_classes$y
  axis_info <- coords_classes$axes
  # Même échelle que le graphe classes + termes pour ne pas accentuer visuellement
  # l'éloignement des classes dans le tracé limité aux centroïdes.
  termes_trace <- .selectionner_termes_trace_afc(
    obj,
    axes = axes,
    top_termes = top_termes,
    termes_forces = termes_forces
  )
  x_lim <- x_c
  y_lim <- y_c
  if (!is.null(termes_trace)) {
    x_lim <- c(x_lim, termes_trace$x)
    y_lim <- c(y_lim, termes_trace$y)
  }
  lim <- .calculer_limites_trace_afc(x_lim, y_lim, axis_info$has_second)
  if (!is.null(xlim_zoom) && length(xlim_zoom) == 2L && all(is.finite(xlim_zoom))) {
    lim$xlim <- as.numeric(xlim_zoom)
  }
  if (!is.null(ylim_zoom) && length(ylim_zoom) == 2L && all(is.finite(ylim_zoom))) {
    lim$ylim <- as.numeric(ylim_zoom)
  }
  label_pos <- if (isTRUE(axis_info$has_second)) rep(3, length(x_c)) else ifelse(seq_along(x_c) %% 2L == 0L, 1L, 3L)
  plot(
    0, 0,
    type = "n",
    xlab = paste0("Axe ", axis_info$ax1),
    ylab = .etiquette_axe_y_afc(axis_info),
    xlim = lim$xlim, ylim = lim$ylim
  )
  abline(h = 0, v = 0, col = "gray80")

  couleurs_classes <- .couleurs_classes_dendrogramme_afc(rownames(rc))
  points(x_c, y_c, pch = 19, cex = 1.3, col = couleurs_classes)
  text(x_c, y_c, labels = rownames(rc), pos = label_pos, cex = cex_labels, col = couleurs_classes)
}

# Tracé AFC classes + termes
# - couleurs des mots : selon la classe où ils sont le plus surreprésentés (Classe_max)
# - taille des mots : au choix (frequency ou chi2)
# - anti-chevauchement : option activer_repel
tracer_afc_classes_termes <- function(
  obj,
  axes = c(1, 2),
  top_termes = 120,
  termes_forces = character(0),
  taille_sel = c("frequency", "chi2"),
  activer_repel = TRUE,
  affichage_ggrepel = FALSE,
  cex_min = 0.8,
  cex_max = 2.0,
  repel_max_iter = 220,
  xlim_zoom = NULL,
  ylim_zoom = NULL,
  fichier_non_traces = NULL,
  afficher_points_termes = TRUE
) {
  if (is.null(obj$ca) || is.null(obj$rowcoord) || is.null(obj$colcoord) || is.null(obj$termes_stats)) {
    stop("AFC : objet incomplet (coordonnées / stats manquantes).")
  }

  taille_sel <- match.arg(taille_sel)

  rc <- obj$rowcoord
  coords_classes <- .extraire_coordonnees_trace_afc(rc, axes = axes)
  termes_trace <- .selectionner_termes_trace_afc(
    obj,
    axes = axes,
    top_termes = top_termes,
    termes_forces = termes_forces
  )
  if (is.null(termes_trace)) {
    plot.new()
    text(0.5, 0.5, "AFC : aucun terme disponible pour le graphique.", cex = 1.1)
    return(invisible(NULL))
  }

  st <- termes_trace$stats
  mots <- termes_trace$mots
  x_m <- termes_trace$x
  y_m <- termes_trace$y
  axis_info <- termes_trace$axes

  x_c <- coords_classes$x
  y_c <- coords_classes$y

  lim <- .calculer_limites_trace_afc(c(x_m, x_c), c(y_m, y_c), axis_info$has_second)
  xlim_use <- lim$xlim
  ylim_use <- lim$ylim
  if (!is.null(xlim_zoom) && length(xlim_zoom) == 2 && all(is.finite(xlim_zoom))) {
    xlim_use <- as.numeric(xlim_zoom)
  }
  if (!is.null(ylim_zoom) && length(ylim_zoom) == 2 && all(is.finite(ylim_zoom))) {
    ylim_use <- as.numeric(ylim_zoom)
  }


  # Couleurs des mots identiques au dendrogramme CHD, selon Classe_max.
  # La même variable col_m est utilisée dans les tracés classique et ggrepel.
  classes <- sort(unique(rownames(rc)))
  col_map <- stats::setNames(.couleurs_classes_dendrogramme_afc(classes), classes)
  col_m <- unname(col_map[as.character(st$Classe_max)])
  col_m[is.na(col_m)] <- "gray40"

  # Tailles
  poids <- if (taille_sel == "chi2") st$chi2 else st$frequency
  poids <- suppressWarnings(as.numeric(poids))
  poids[!is.finite(poids)] <- 0
  poids <- pmax(0, poids)

  if (max(poids) == min(poids)) {
    cex_vec <- rep((cex_min + cex_max) / 2, length(poids))
  } else {
    v <- sqrt(poids)
    v <- (v - min(v)) / (max(v) - min(v))
    cex_vec <- cex_min + v * (cex_max - cex_min)
  }

  if (isTRUE(activer_repel) && isTRUE(affichage_ggrepel)) {
    rendu_ggrepel <- tryCatch(
      {
        .tracer_afc_ggrepel(
          x_termes = x_m, y_termes = y_m, termes = mots,
          couleurs_termes = col_m, tailles_termes = cex_vec,
          x_classes = x_c, y_classes = y_c,
          noms_classes = rownames(rc),
          limites_x = xlim_use, limites_y = ylim_use, axes = axis_info,
          afficher_points_termes = afficher_points_termes
        )
        TRUE
      },
      error = function(e) {
        warning(paste0("Affichage ggrepel indisponible : ", conditionMessage(e)))
        FALSE
      }
    )
    if (isTRUE(rendu_ggrepel)) return(invisible(NULL))
  }

  # Tracé classique préservé si ggrepel est désactivé ou indisponible.
  plot(
    0, 0,
    type = "n",
    xlab = paste0("Axe ", axis_info$ax1),
    ylab = .etiquette_axe_y_afc(axis_info),
    xlim = xlim_use, ylim = ylim_use
  )
  abline(h = 0, v = 0, col = "gray80")
  points(x_c, y_c, pch = 19, cex = 1.25)
  text(
    x_c, y_c,
    labels = rownames(rc),
    pos = if (isTRUE(axis_info$has_second)) rep(3, length(x_c)) else ifelse(seq_along(x_c) %% 2L == 0L, 1L, 3L),
    cex = 1.0
  )

  x_lab <- x_m
  y_lab <- y_m
  garder_mots <- rep(TRUE, length(mots))
  ordre_mots <- seq_along(mots)

  if (isTRUE(activer_repel)) {
    # Placement classique IRaMuTeQ 3.0 : grand texte prioritaire,
    # spirale à rayon borné et omission des mots impossibles à placer.
    resultat_placement <- .placer_mots_stopoverlap_iramuteq(
      x = x_m, y = y_m, labels = mots, cex_vec = cex_vec
    )
    x_lab <- resultat_placement$x
    y_lab <- resultat_placement$y
    garder_mots <- resultat_placement$garder
    ordre_mots <- resultat_placement$ordre

    if (!is.null(fichier_non_traces) && nzchar(fichier_non_traces) &&
        nrow(resultat_placement$non_traces) > 0L) {
      utils::write.csv2(
        resultat_placement$non_traces, fichier_non_traces,
        row.names = FALSE
      )
    }
    # Contrairement au mode ggrepel, cette méthode classique ne trace
    # pas de lignes de liaison, comme dans le logiciel original.
  }

  indices_visibles <- ordre_mots[garder_mots[ordre_mots]]
  if (!length(indices_visibles)) return(invisible(NULL))

  # Les points lexicaux restent facultatifs ; les étiquettes, leurs
  # couleurs et leurs coordonnées factorielles sont toujours conservées.
  if (isTRUE(afficher_points_termes)) {
    points(
      x_m[indices_visibles], y_m[indices_visibles],
      pch = 16, cex = 0.5, col = col_m[indices_visibles]
    )
  }
  text(
    x_lab[indices_visibles], y_lab[indices_visibles],
    labels = mots[indices_visibles],
    cex = cex_vec[indices_visibles], col = col_m[indices_visibles]
  )
}

# Fallback : extraction de modalités depuis une ligne IRaMuTeQ (si docvars vides)
.normaliser_selection_variables_etoilees <- function(variables_etoilees = NULL) {
  vars <- unique(as.character(variables_etoilees))
  vars <- vars[!is.na(vars) & nzchar(vars)]
  vars <- gsub("^\\*", "", vars)
  vars <- trimws(vars)
  vars <- vars[nzchar(vars)]
  unique(tolower(vars))
}

.normaliser_selection_modalites_etoilees <- function(modalites_etoilees = NULL) {
  mods <- unique(as.character(modalites_etoilees))
  mods <- mods[!is.na(mods) & nzchar(mods)]
  mods <- gsub("^\\*", "", mods)
  mods <- trimws(mods)
  mods <- mods[nzchar(mods)]
  unique(tolower(mods))
}

.extraire_nom_variable_etoilee <- function(modalite) {
  mod <- gsub("^\\*", "", as.character(modalite))
  mod <- trimws(mod)
  if (!nzchar(mod)) return("")
  if (grepl("_", mod, fixed = TRUE)) {
    return(sub("_.*$", "", mod))
  }
  mod
}

.extraire_modalite_etoilee_normalisee <- function(modalite) {
  mod <- gsub("^\\*", "", as.character(modalite))
  mod <- trimws(mod)
  if (!nzchar(mod)) return("")
  tolower(mod)
}

.extraire_modalites_depuis_ligne_iramuteq <- function(textes, variables_etoilees = NULL, modalites_etoilees = NULL) {
  if (length(textes) == 0) return(vector("list", 0))
  variables_sel <- .normaliser_selection_variables_etoilees(variables_etoilees)
  modalites_sel <- .normaliser_selection_modalites_etoilees(modalites_etoilees)
  res <- vector("list", length(textes))
  for (i in seq_along(textes)) {
    tx <- textes[i]
    if (is.na(tx) || !nzchar(tx)) {
      res[[i]] <- character(0)
      next
    }
    # On cherche des tokens commençant par * dans les 400 premiers caractères
    head <- substr(tx, 1, 400)
    champs <- unlist(strsplit(trimws(head), "[[:space:]]+", perl = TRUE), use.names = FALSE)
    mods <- champs[grepl("^\\*[^*[:space:]]+$", champs, perl = TRUE)]
    mods <- unique(mods)
    mods <- mods[!is.na(mods) & nzchar(mods)]
    if (length(variables_sel) > 0 && length(mods) > 0) {
      noms_vars <- vapply(mods, .extraire_nom_variable_etoilee, character(1))
      mods <- mods[tolower(noms_vars) %in% variables_sel]
    }
    if (length(modalites_sel) > 0 && length(mods) > 0) {
      mods <- mods[vapply(mods, .extraire_modalite_etoilee_normalisee, character(1)) %in% modalites_sel]
    }
    res[[i]] <- mods
  }
  res
}

# Construction table Classes × Modalités à partir des docvars (ou fallback texte)
calculer_table_classes_modalites <- function(corpus_aligne, groupes, max_modalites = 400, variables_etoilees = NULL, modalites_etoilees = NULL, min_modalites = 2L) {
  if (is.null(corpus_aligne)) stop("AFC variables étoilées : corpus_aligne requis.")
  dv <- quanteda::docvars(corpus_aligne)
  variables_sel <- .normaliser_selection_variables_etoilees(variables_etoilees)
  modalites_sel <- .normaliser_selection_modalites_etoilees(modalites_etoilees)

  g <- suppressWarnings(as.integer(groupes))
  g[!is.finite(g) | is.na(g) | g <= 0] <- NA_integer_
  keep <- !is.na(g)
  if (sum(keep) < 2) stop("AFC variables étoilées : pas assez de segments classés (hors NA).")

  dv2 <- dv[keep, , drop = FALSE]
  g2 <- as.character(g[keep])

  # Colonnes candidates : on exclut les colonnes techniques
  exclure <- c("segment_source", "Classes")
  cols <- setdiff(colnames(dv2), exclure)
  cols <- cols[!is.na(cols) & nzchar(cols)]

  # Priorité aux variables étoilées importées depuis l'entête IRaMuTeQ.
  # Certains imports exposent les variables avec un nom préfixé "*".
  cols_etoilees <- cols[grepl("^\\*", cols)]
  if (length(cols_etoilees) > 0) {
    cols <- cols_etoilees
  }
  if (length(variables_sel) > 0 && length(cols) > 0) {
    cols <- cols[tolower(gsub("^\\*", "", cols)) %in% variables_sel]
  }

  modalites_par_seg <- NULL

  if (length(cols) > 0) {
    modalites_par_seg <- vector("list", nrow(dv2))
    for (i in seq_len(nrow(dv2))) {
      mods <- character(0)
      for (cn in cols) {
        if (is.na(cn) || !nzchar(cn)) next
        v <- dv2[i, cn]
        v <- as.character(v)
        v <- v[!is.na(v) & nzchar(v)]
        if (length(v) == 0) next
        v <- gsub("\\s+", " ", trimws(v), perl = TRUE)
        if (!nzchar(v)) next
        # Modalité de type "var=valeur"
        # Si la colonne est déjà une variable étoilée, on garde une modalité
        # compacte de type "*var_valeur" pour rester proche de la syntaxe IRaMuTeQ.
        if (isTRUE(grepl("^\\*", cn))) {
          val_norm <- gsub("\\s+", "_", v, perl = TRUE)
          val_norm <- gsub("[^\\p{L}\\p{M}\\p{N}_-]", "_", val_norm, perl = TRUE)
          val_norm <- gsub("_+", "_", val_norm, perl = TRUE)
          val_norm <- gsub("^_+|_+$", "", val_norm, perl = TRUE)
          if (nzchar(val_norm)) {
            modalite <- paste0(cn, "_", val_norm)
            if (length(modalites_sel) == 0 || .extraire_modalite_etoilee_normalisee(modalite) %in% modalites_sel) {
              mods <- c(mods, modalite)
            }
          }
        } else {
          mods <- c(mods, paste0(cn, "=", v))
        }
      }
      modalites_par_seg[[i]] <- unique(mods)
    }
  }

  # Fallback si aucune modalité trouvée via docvars
  if (is.null(modalites_par_seg) || all(vapply(modalites_par_seg, length, integer(1)) == 0)) {
    textes <- as.character(corpus_aligne)[keep]
    modalites_par_seg <- .extraire_modalites_depuis_ligne_iramuteq(
      textes,
      variables_etoilees = variables_sel,
      modalites_etoilees = modalites_sel
    )
  }

  all_mods <- unique(unlist(modalites_par_seg, use.names = FALSE))
  all_mods <- all_mods[!is.na(all_mods) & nzchar(all_mods)]
  if (length(modalites_sel) > 0 && length(all_mods) > 0) {
    all_mods <- all_mods[vapply(all_mods, .extraire_modalite_etoilee_normalisee, character(1)) %in% modalites_sel]
  }
  if (length(all_mods) < min_modalites) stop("AFC variables étoilées : aucune modalité détectée.")

  # Comptages classes × modalités (présence/absence par segment)
  classes <- unique(g2)
  classes <- classes[!is.na(classes)]
  classes <- sort(classes)

  tab <- matrix(0, nrow = length(classes), ncol = length(all_mods))
  rownames(tab) <- paste0("Classe ", classes)
  colnames(tab) <- all_mods

  # Remplissage
  for (i in seq_along(g2)) {
    cl <- g2[i]
    if (is.na(cl)) next
    mods <- modalites_par_seg[[i]]
    if (length(mods) == 0) next
    mods <- intersect(mods, all_mods)
    if (length(mods) == 0) next
    tab[paste0("Classe ", cl), mods] <- tab[paste0("Classe ", cl), mods] + 1L
  }

  # Filtrage éventuel top modalités par fréquence
  freq <- colSums(tab)
  keepm <- freq > 0
  tab <- tab[, keepm, drop = FALSE]
  if (ncol(tab) < min_modalites) stop("AFC variables étoilées : table trop pauvre après filtrage.")

  if (ncol(tab) > max_modalites) {
    ord <- order(colSums(tab), decreasing = TRUE)
    tab <- tab[, ord[seq_len(max_modalites)], drop = FALSE]
  }

  tab
}

# Exécution AFC classes × variables étoilées
executer_afc_variables_etoilees <- function(corpus_aligne, groupes, max_modalites = 400, seuil_p = 0.05, variables_etoilees = NULL, modalites_etoilees = NULL, rv = NULL) {
  verifier_factominer()

  variables_sel <- .normaliser_selection_variables_etoilees(variables_etoilees)

  tab <- calculer_table_classes_modalites(
    corpus_aligne = corpus_aligne,
    groupes = groupes,
    max_modalites = max_modalites,
    variables_etoilees = variables_etoilees,
    modalites_etoilees = modalites_etoilees
  )

  .ajouter_log_si_disponible(
    rv,
    paste0(
      "AFC variables étoilées : table construite (",
      nrow(tab),
      " classes × ",
      ncol(tab),
      " modalités)."
    )
  )

  ca <- FactoMineR::CA(tab, graph = FALSE)
  rowcoord <- ca$row$coord
  colcoord <- ca$col$coord

  st <- .calculer_stats_colonnes(tab, seuil_p = seuil_p)
  names(st)[names(st) == "feature"] <- "Modalite"

  list(
    table = tab,
    ca = ca,
    rowcoord = rowcoord,
    colcoord = colcoord,
    modalites_stats = st,
    variables_etoilees_selected = variables_sel,
    seuil_p = seuil_p
  )
}

.selectionner_modalites_pour_trace <- function(st, top_modalites = 120, variables_etoilees = NULL) {
  st <- st[!is.na(st$Modalite) & nzchar(st$Modalite), , drop = FALSE]
  st <- st[order(-st$frequency), , drop = FALSE]

  if (nrow(st) == 0 || is.null(top_modalites) || !is.finite(top_modalites) || nrow(st) <= top_modalites) {
    return(st)
  }

  variables_sel <- .normaliser_selection_variables_etoilees(variables_etoilees)
  if (length(variables_sel) < 2) {
    return(st[seq_len(top_modalites), , drop = FALSE])
  }

  vars_modalites <- vapply(st$Modalite, .extraire_nom_variable_etoilee, character(1))
  vars_modalites <- tolower(vars_modalites)
  variables_presentes <- unique(vars_modalites[vars_modalites %in% variables_sel])

  if (length(variables_presentes) < 2) {
    return(st[seq_len(top_modalites), , drop = FALSE])
  }

  st$.row_id <- seq_len(nrow(st))
  quota_par_variable <- max(1L, floor(top_modalites / length(variables_presentes)))

  ids_retenus <- integer(0)
  for (variable in variables_presentes) {
    sous_ids <- st$.row_id[vars_modalites == variable]
    if (length(sous_ids) == 0) next
    ids_retenus <- c(ids_retenus, head(sous_ids, quota_par_variable))
  }
  ids_retenus <- unique(ids_retenus)

  if (length(ids_retenus) < top_modalites) {
    ids_restants <- setdiff(st$.row_id, ids_retenus)
    ids_retenus <- c(ids_retenus, head(ids_restants, top_modalites - length(ids_retenus)))
  }

  st <- st[match(ids_retenus, st$.row_id), , drop = FALSE]
  st <- st[!is.na(st$.row_id), , drop = FALSE]
  st$.row_id <- NULL
  st
}

.resoudre_seuil_significativite_modalites_trace <- function(seuil_p = NULL) {
  if (is.null(seuil_p) || !length(seuil_p)) return(0.05)
  seuil_num <- suppressWarnings(as.numeric(seuil_p[[1L]]))
  if (!length(seuil_num) || is.na(seuil_num) || !is.finite(seuil_num) || seuil_num <= 0) {
    return(0.05)
  }
  # Le choix « ne pas filtrer l'affichage » est représenté par 1.
  # Ce réglage n'intervient jamais dans le calcul des axes factoriels.
  if (seuil_num >= 1) return(1)
  min(seuil_num, 0.05)
}

.filtrer_modalites_significatives_pour_trace <- function(st, seuil_p = 0.05) {
  if (is.null(st) || !is.data.frame(st) || nrow(st) == 0) {
    return(st)
  }

  p_col <- if ("p_value" %in% names(st)) {
    "p_value"
  } else if ("p.value" %in% names(st)) {
    "p.value"
  } else {
    NULL
  }
  if (is.null(p_col)) {
    return(st)
  }

  seuil_use <- .resoudre_seuil_significativite_modalites_trace(seuil_p)
  p_vals <- suppressWarnings(as.numeric(st[[p_col]]))
  keep <- is.finite(p_vals) & !is.na(p_vals) & p_vals <= seuil_use
  st[keep, , drop = FALSE]
}

.tracer_modalites_etoilees_repli <- function(
  st,
  top_modalites = 120,
  titre = "Variables étoilées : modalités disponibles",
  message = "Projection AFC 2D indisponible ou instable : affichage de secours par fréquence."
) {
  if (is.null(st) || !is.data.frame(st) || nrow(st) == 0 || !"Modalite" %in% names(st)) {
    plot.new()
    text(0.5, 0.5, "Aucune modalité étoilée à afficher.", cex = 1.05)
    return(invisible(NULL))
  }

  st <- st[!is.na(st$Modalite) & nzchar(st$Modalite), , drop = FALSE]
  if (nrow(st) == 0) {
    plot.new()
    text(0.5, 0.5, "Aucune modalité étoilée à afficher.", cex = 1.05)
    return(invisible(NULL))
  }

  st$frequency_num <- suppressWarnings(as.numeric(st$frequency))
  st$chi2_num <- suppressWarnings(as.numeric(st$chi2))
  st$p_num <- suppressWarnings(as.numeric(st$p_value))
  st <- st[order(-st$frequency_num, -st$chi2_num, na.last = TRUE), , drop = FALSE]
  if (is.finite(top_modalites) && nrow(st) > top_modalites) {
    st <- st[seq_len(top_modalites), , drop = FALSE]
  }
  st <- st[rev(seq_len(nrow(st))), , drop = FALSE]

  valeurs <- st$frequency_num
  if (!any(is.finite(valeurs))) valeurs <- st$chi2_num
  valeurs[!is.finite(valeurs)] <- 0
  if (all(valeurs <= 0)) valeurs <- seq_len(nrow(st))

  labels <- as.character(st$Modalite)
  classes <- sort(unique(as.character(st$Classe_max[!is.na(st$Classe_max) & nzchar(st$Classe_max)])))
  if (length(classes) == 0) classes <- "Classe non déterminée"
  pal <- if (requireNamespace("RColorBrewer", quietly = TRUE) && length(classes) <= 8) {
    RColorBrewer::brewer.pal(max(3, length(classes)), "Set2")[seq_along(classes)]
  } else {
    grDevices::rainbow(length(classes))
  }
  col_map <- setNames(pal, classes)
  col_bars <- col_map[as.character(st$Classe_max)]
  col_bars[is.na(col_bars)] <- "gray55"

  old_par <- par(no.readonly = TRUE)
  on.exit(par(old_par), add = TRUE)
  marge_gauche <- min(18, max(8, max(nchar(labels), na.rm = TRUE) * 0.18 + 4))
  par(mar = c(5, marge_gauche, 4.2, 2))

  bp <- barplot(
    valeurs,
    names.arg = labels,
    horiz = TRUE,
    las = 1,
    col = col_bars,
    border = NA,
    xlab = "Fréquence",
    main = titre,
    cex.names = 0.9
  )
  grid(nx = NA, ny = NULL, col = "gray88", lty = "dotted")
  box()

  details <- character(nrow(st))
  for (i in seq_len(nrow(st))) {
    chi_txt <- if (is.finite(st$chi2_num[i])) paste0("χ²=", round(st$chi2_num[i], 2)) else ""
    p_txt <- if (is.finite(st$p_num[i])) paste0("p=", format.pval(st$p_num[i], digits = 2, eps = 0.001)) else ""
    parts <- c(chi_txt, p_txt)
    details[i] <- paste(parts[nzchar(parts)], collapse = " · ")
  }
  details[nzchar(details)] <- paste0("  ", details[nzchar(details)])
  if (any(nzchar(details))) {
    text(
      x = valeurs + max(valeurs, na.rm = TRUE) * 0.025,
      y = bp,
      labels = details,
      adj = 0,
      cex = 0.78,
      col = "gray35"
    )
  }

  if (nzchar(message)) {
    mtext(message, side = 3, line = 0.35, cex = 0.76, col = "gray35")
  }
  if (length(classes) > 0 && nrow(st) > 1) {
    legend("bottomright", legend = classes, fill = col_map[classes], bty = "n", cex = 0.75)
  }
  invisible(NULL)
}

# Tracé AFC classes + variables étoilées
tracer_afc_variables_etoilees <- function(
  obj,
  axes = c(1, 2),
  top_modalites = 120,
  activer_repel = TRUE,
  affichage_ggrepel = FALSE,
  cex_min = 0.8,
  cex_max = 2.0,
  repel_max_iter = 220
) {
  if (is.null(obj$ca) || is.null(obj$rowcoord) || is.null(obj$colcoord) || is.null(obj$modalites_stats)) {
    stop("AFC variables étoilées : objet incomplet (coordonnées / stats manquantes).")
  }

  rc <- obj$rowcoord
  cc <- obj$colcoord
  st <- obj$modalites_stats
  seuil_trace <- .resoudre_seuil_significativite_modalites_trace(obj$seuil_p %||% 0.05)
  st <- .filtrer_modalites_significatives_pour_trace(st, seuil_p = seuil_trace)
  if (is.null(st) || !is.data.frame(st) || nrow(st) == 0) {
    plot.new()
    text(
      0.5,
      0.5,
      paste0(
        "Aucune modalité étoilée significative à afficher.\n",
        "(p.value <= ",
        format(signif(seuil_trace, 3), trim = TRUE),
        ")"
      ),
      cex = 1.02
    )
    return(invisible(NULL))
  }
  coords_classes <- .extraire_coordonnees_trace_afc(rc, axes = axes)
  coords_modalites <- .extraire_coordonnees_trace_afc(cc, axes = axes)
  axis_info <- coords_modalites$axes

  st <- .selectionner_modalites_pour_trace(
    st = st,
    top_modalites = top_modalites,
    variables_etoilees = obj$variables_etoilees_selected
  )

  st <- st[st$Modalite %in% rownames(cc), , drop = FALSE]
  if (nrow(st) < 2) {
    .tracer_modalites_etoilees_repli(
      st,
      top_modalites = top_modalites,
      titre = "Variables étoilées significatives",
      message = paste0(
        "Moins de deux modalités significatives sont projetables (p.value <= ",
        format(signif(seuil_trace, 3), trim = TRUE),
        ") : affichage de secours par fréquence."
      )
    )
    return(invisible(NULL))
  }

  mods <- st$Modalite
  x_m <- coords_modalites$x[match(mods, rownames(cc))]
  y_m <- coords_modalites$y[match(mods, rownames(cc))]

  if (!isTRUE(axis_info$has_second) || !any(is.finite(x_m)) || !any(is.finite(y_m))) {
    .tracer_modalites_etoilees_repli(
      st,
      top_modalites = top_modalites,
      titre = "Variables étoilées significatives",
      message = paste0(
        "AFC limitée à un seul axe ou coordonnées instables pour les modalités significatives (p.value <= ",
        format(signif(seuil_trace, 3), trim = TRUE),
        ") : affichage de secours par fréquence."
      )
    )
    return(invisible(NULL))
  }

  x_c <- coords_classes$x
  y_c <- coords_classes$y

  lim <- .calculer_limites_trace_afc(c(x_m, x_c), c(y_m, y_c), axis_info$has_second)


  # Réutiliser la palette des formes actives et des classes CHD.
  # La couleur dépend de l'identifiant de classe, pas de l'ordre d'affichage.
  classes <- sort(unique(rownames(rc)))
  col_map <- stats::setNames(.couleurs_classes_dendrogramme_afc(classes), classes)
  col_m <- unname(col_map[as.character(st$Classe_max)])
  col_m[is.na(col_m)] <- "gray40"

  # Tailles : fréquence globale des modalités
  poids <- suppressWarnings(as.numeric(st$frequency))
  poids[!is.finite(poids)] <- 0
  poids <- pmax(0, poids)

  if (max(poids) == min(poids)) {
    cex_vec <- rep((cex_min + cex_max) / 2, length(poids))
  } else {
    v <- sqrt(poids)
    v <- (v - min(v)) / (max(v) - min(v))
    cex_vec <- cex_min + v * (cex_max - cex_min)
  }

  if (isTRUE(activer_repel) && isTRUE(affichage_ggrepel)) {
    rendu_ggrepel <- tryCatch(
      {
        .tracer_afc_ggrepel(
          x_termes = x_m, y_termes = y_m, termes = mods,
          couleurs_termes = col_m, tailles_termes = cex_vec,
          x_classes = x_c, y_classes = y_c,
          noms_classes = rownames(rc),
          limites_x = lim$xlim, limites_y = lim$ylim, axes = axis_info
        )
        TRUE
      },
      error = function(e) {
        warning(paste0("Affichage ggrepel indisponible : ", conditionMessage(e)))
        FALSE
      }
    )
    if (isTRUE(rendu_ggrepel)) return(invisible(NULL))
  }

  # Tracé classique préservé si ggrepel est désactivé ou indisponible.
  plot(
    0, 0,
    type = "n",
    xlab = paste0("Axe ", axis_info$ax1),
    ylab = .etiquette_axe_y_afc(axis_info),
    xlim = lim$xlim, ylim = lim$ylim
  )
  abline(h = 0, v = 0, col = "gray80")
  points(x_c, y_c, pch = 19, cex = 1.25)
  text(
    x_c, y_c,
    labels = rownames(rc),
    pos = if (isTRUE(axis_info$has_second)) rep(3, length(x_c)) else ifelse(seq_along(x_c) %% 2L == 0L, 1L, 3L),
    cex = 1.0
  )

  x_lab <- x_m
  y_lab <- y_m
  if (isTRUE(activer_repel)) {
    coords <- placer_labels_sans_chevauchement_spirale(
      x = x_m, y = y_m, labels = mods, cex_vec = cex_vec,
      max_iter = repel_max_iter
    )
    x_lab <- coords$x
    y_lab <- coords$y
    # La méthode classique n'ajoute aucune ligne de liaison aux étiquettes.
  }

  points(x_lab, y_lab, pch = 16, cex = 0.5, col = col_m)
  text(x_lab, y_lab, labels = mods, cex = cex_vec, col = col_m)
}
