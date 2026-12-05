# Dendrogramme des profils lexicaux, d'après le principe de
# plot.dendro.prof() (IRaMuTeQ 3.0, Rscripts/Rgraph.R).
# La disposition reproduit les trois zones historiques : arbre descendant,
# pourcentages des classes, puis termes classés par leur chi-deux positif.
# Les structures CHD déjà calculées et les statistiques sont réutilisées.

preparer_dendrogramme_profils_iramuteq <- function(chd_obj,
                                                   terminales,
                                                   classes,
                                                   res_stats_df,
                                                   nb_mots = 60L) {
  if (!is.list(chd_obj) || !is.list(chd_obj$list_fille)) {
    stop("Dendrogramme lexical : filiations CHD absentes.")
  }

  terminales <- suppressWarnings(as.integer(terminales))
  terminales <- unique(terminales[is.finite(terminales) & terminales > 0L])
  if (length(terminales) < 2L) {
    stop("Dendrogramme lexical : au moins deux classes finales sont nécessaires.")
  }

  liste_filles <- chd_obj$list_fille
  identifiants <- names(liste_filles)
  if (is.null(identifiants) ||
      length(identifiants) != length(liste_filles) ||
      any(!nzchar(identifiants))) {
    identifiants <- as.character(seq_along(liste_filles))
  }

  lignes <- lapply(seq_along(liste_filles), function(i) {
    mere <- suppressWarnings(as.integer(identifiants[[i]]))
    filles <- suppressWarnings(as.integer(liste_filles[[i]]))
    filles <- filles[is.finite(filles) & filles > 0L]
    if (!is.finite(mere) || mere < 1L || !length(filles)) return(NULL)
    if (length(filles) != 2L || length(unique(filles)) != 2L) {
      stop("Dendrogramme lexical : bipartition CHD invalide.")
    }
    data.frame(mere = rep.int(mere, 2L), fille = filles)
  })
  lignes <- Filter(Negate(is.null), lignes)
  if (!length(lignes)) stop("Dendrogramme lexical : arbre sans divisions.")

  aretes <- unique(do.call(rbind, lignes))
  if (anyDuplicated(aretes$fille)) {
    stop("Dendrogramme lexical : une fille possède plusieurs mères.")
  }
  parents <- stats::setNames(as.integer(aretes$mere), as.character(aretes$fille))

  # Les classes retenues peuvent être des noeuds internes : couper sous chaque
  # terminale, puis ne conserver que les chemins vers les classes retenues.
  noeuds_conserves <- terminales
  for (terminale in terminales) {
    courant <- as.integer(terminale)
    visites <- integer(0)
    while (as.character(courant) %in% names(parents)) {
      if (courant %in% visites) {
        stop("Dendrogramme lexical : cycle dans l'arbre CHD.")
      }
      visites <- c(visites, courant)
      courant <- as.integer(parents[[as.character(courant)]])
      noeuds_conserves <- c(noeuds_conserves, courant)
    }
  }
  noeuds_conserves <- unique(noeuds_conserves)
  aretes <- aretes[
    aretes$mere %in% noeuds_conserves &
      aretes$fille %in% noeuds_conserves &
      !(aretes$mere %in% terminales),
    , drop = FALSE
  ]
  if (!nrow(aretes)) stop("Dendrogramme lexical : aucune liaison à afficher.")

  racines <- setdiff(unique(aretes$mere), unique(aretes$fille))
  if (length(racines) != 1L) {
    stop("Dendrogramme lexical : la racine CHD est ambiguë.")
  }
  enfants <- split(as.integer(aretes$fille), as.character(aretes$mere))
  ordre_terminales <- integer(0)
  positions <- list()
  profondeurs <- list()
  noeuds_visites <- integer(0)

  parcourir <- function(noeud, profondeur = 0L) {
    if (noeud %in% noeuds_visites) {
      stop("Dendrogramme lexical : cycle ou branche répétée.")
    }
    noeuds_visites <<- c(noeuds_visites, as.integer(noeud))
    cle <- as.character(noeud)
    profondeurs[[cle]] <<- as.numeric(profondeur)
    filles <- enfants[[cle]]
    if (noeud %in% terminales) {
      ordre_terminales <<- c(ordre_terminales, as.integer(noeud))
      positions[[cle]] <<- as.numeric(length(ordre_terminales))
      return(positions[[cle]])
    }
    if (is.null(filles) || !length(filles)) {
      stop("Dendrogramme lexical : branche sans classe terminale.")
    }
    xs <- vapply(filles, function(fille) parcourir(fille, profondeur + 1L), numeric(1))
    positions[[cle]] <<- mean(xs)
    positions[[cle]]
  }
  parcourir(as.integer(racines[[1L]]))
  if (!setequal(ordre_terminales, terminales)) {
    stop("Dendrogramme lexical : toutes les classes ne sont pas représentées.")
  }

  ordre_classes <- match(ordre_terminales, terminales)
  noms <- as.character(seq_along(terminales))
  classes <- suppressWarnings(as.integer(classes))
  classes <- classes[is.finite(classes) & classes > 0L]
  effectifs <- table(factor(classes, levels = seq_along(terminales)))
  total <- sum(effectifs)
  pourcentages <- stats::setNames(
    if (total > 0L) as.numeric(effectifs) * 100 / total else rep(0, length(terminales)),
    noms
  )

  nb_mots <- suppressWarnings(as.integer(nb_mots[[1L]]))
  if (!is.finite(nb_mots) || nb_mots < 1L) nb_mots <- 60L
  statistiques_ok <- is.data.frame(res_stats_df) &&
    all(c("Classe", "Terme", "chi2") %in% names(res_stats_df))
  mots_par_classe <- vector("list", length(terminales))
  names(mots_par_classe) <- noms

  if (statistiques_ok && nrow(res_stats_df)) {
    stats <- res_stats_df
    stats$Classe <- suppressWarnings(as.integer(stats$Classe))
    stats$Terme <- trimws(as.character(stats$Terme))
    stats$chi2 <- suppressWarnings(as.numeric(stats$chi2))
    stats <- stats[
      is.finite(stats$Classe) & stats$Classe > 0 &
        is.finite(stats$chi2) & stats$chi2 > 0 &
        !is.na(stats$Terme) & nzchar(stats$Terme),
      c("Classe", "Terme", "chi2"), drop = FALSE
    ]
    for (classe in seq_along(terminales)) {
      sous <- stats[stats$Classe == classe, , drop = FALSE]
      sous <- sous[order(-sous$chi2, sous$Terme), , drop = FALSE]
      sous <- sous[!duplicated(sous$Terme), , drop = FALSE]
      mots_par_classe[[as.character(classe)]] <- utils::head(sous, nb_mots)
    }
  }

  list(
    aretes = aretes,
    enfants = enfants,
    positions = positions,
    profondeurs = profondeurs,
    ordre_terminales = ordre_terminales,
    ordre_classes = as.integer(ordre_classes),
    pourcentages = pourcentages,
    mots_par_classe = mots_par_classe,
    nb_mots = nb_mots
  )
}

tracer_dendrogramme_profils_iramuteq <- function(chd_obj,
                                                 terminales,
                                                 classes,
                                                 res_stats_df,
                                                 nb_mots = 60L,
                                                 donnees = NULL) {
  if (is.null(donnees)) {
    donnees <- preparer_dendrogramme_profils_iramuteq(
      chd_obj, terminales, classes, res_stats_df, nb_mots
    )
  }
  n <- length(donnees$ordre_classes)
  if (n < 2L) stop("Dendrogramme lexical : nombre de classes invalide.")

  # La palette est identique à celle du dendrogramme CHD existant.
  palette_classes <- c(
    "#f1261c", "#64d942", "#38cbd1", "#7840e8",
    "#244cf0", "#6b6b6b", "#f59f28", "#7bbd38"
  )
  couleurs <- palette_classes[((donnees$ordre_classes - 1L) %%
                                  length(palette_classes)) + 1L]

  # Même composition que Rgraph.R : une zone supérieure commune,
  # une zone de pourcentages commune et une colonne lexicale par classe.
  matrice <- matrix(1L, nrow = 3L, ncol = n)
  matrice[2L, ] <- 2L
  matrice[3L, ] <- seq.int(3L, n + 2L)
  graphics::layout(matrice, heights = c(2.0, 1.15, 6.0))
  on.exit(graphics::layout(1), add = TRUE)
  graphics::par(oma = c(0.4, 0.3, 0.6, 0.3))

  # Partie supérieure : filiations de la CHD, sans regroupement Ward.
  graphics::par(mar = c(0.2, 0.1, 0.5, 0.1))
  graphics::plot.new()
  graphics::plot.window(xlim = c(0.5, n + 0.5), ylim = c(0, 1))
  profondeur_max <- max(unlist(donnees$profondeurs, use.names = FALSE))
  if (!is.finite(profondeur_max) || profondeur_max < 1) profondeur_max <- 1
  hauteur_noeud <- function(noeud) {
    if (noeud %in% donnees$ordre_terminales) return(0.20)
    profondeur <- donnees$profondeurs[[as.character(noeud)]]
    0.92 - 0.64 * (profondeur / profondeur_max)
  }

  for (mere in unique(as.integer(donnees$aretes$mere))) {
    filles <- donnees$enfants[[as.character(mere)]]
    abscisses <- vapply(filles, function(fille) {
      donnees$positions[[as.character(fille)]]
    }, numeric(1))
    y_mere <- hauteur_noeud(mere)
    if (length(abscisses) > 1L) {
      graphics::segments(
        min(abscisses), y_mere, max(abscisses), y_mere,
        col = "#6b7280", lwd = 2.3
      )
    }
    for (fille in filles) {
      x_fille <- donnees$positions[[as.character(fille)]]
      graphics::segments(
        x_fille, y_mere, x_fille, hauteur_noeud(fille),
        col = "#6b7280", lwd = 2.3
      )
    }
  }
  graphics::text(
    seq_len(n), rep(0.06, n),
    labels = paste0("classe ", donnees$ordre_classes),
    col = couleurs, font = 2, cex = 0.92
  )

  # Zone centrale : effectifs des UCE retenues, rapportés aux UCE classées.
  graphics::par(mar = c(0, 0.1, 0, 0.1))
  graphics::plot.new()
  graphics::plot.window(xlim = c(0.5, n + 0.5), ylim = c(0, 1))
  pct <- as.numeric(donnees$pourcentages[as.character(donnees$ordre_classes)])
  pct[!is.finite(pct)] <- 0
  maximum <- max(c(1, pct))
  pour_i <- seq_len(n)
  profondeur_barre <- 0.78 * (pct / maximum)
  bas_barre <- 0.92 - profondeur_barre
  graphics::rect(
    pour_i - 0.42, bas_barre,
    pour_i + 0.42, rep(0.92, n),
    col = couleurs, border = "#5b5b5b", lwd = 1.3
  )
  graphics::text(
    pour_i,
    pmax(0.055, bas_barre - 0.055),
    labels = paste0(format(round(pct, 1), nsmall = 1), " %"),
    col = "#333333", cex = 0.86
  )

  # Zone inférieure : mots les plus caractéristiques (chi-deux positif).
  # Une taille modulée selon le chi-deux reprend le principe de norm.vec()
  # d'IRaMuTeQ, avec réduction automatique des mots trop longs.
  for (i in seq_len(n)) {
    classe <- as.character(donnees$ordre_classes[[i]])
    termes <- donnees$mots_par_classe[[classe]]
    graphics::par(mar = c(0.1, 0.2, 0.5, 0.2))
    graphics::plot.new()
    graphics::plot.window(xlim = c(0, 1), ylim = c(0, 1))
    if (is.null(termes) || !nrow(termes)) next

    chi <- as.numeric(termes$chi2)
    amplitude <- diff(range(chi))
    tailles <- if (is.finite(amplitude) && amplitude > 0) {
      0.81 + ((chi - min(chi)) / amplitude) * 0.70
    } else {
      rep(1.08, length(chi))
    }

    y <- 0.98
    for (j in seq_len(nrow(termes))) {
      mot <- as.character(termes$Terme[[j]])
      taille <- tailles[[j]]
      largeur <- graphics::strwidth(mot, cex = taille)
      if (is.finite(largeur) && largeur > 0.92) {
        taille <- max(0.46, taille * 0.92 / largeur)
      }
      hauteur <- graphics::strheight(mot, cex = taille)
      pas <- max(0.016, hauteur * 1.25)
      if (y - pas < 0.01) break
      graphics::text(
        0.04, y, labels = mot, adj = c(0, 1),
        col = couleurs[[i]], cex = taille, font = 2
      )
      y <- y - pas
    }
  }
  invisible(donnees)
}
