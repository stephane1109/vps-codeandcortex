# Arbre des divisions de la classification descendante hiérarchique.
# La structure vient exclusivement des filiations de la CHD calculée.
# Contrairement au dendrogramme des classes, aucune branche n'est supprimée.

preparer_arbre_divisions_chd <- function(chd_obj, terminales) {
  if (!is.list(chd_obj) || !is.list(chd_obj$list_fille)) {
    stop("Arbre des divisions CHD : filiations indisponibles.")
  }

  filiations <- chd_obj$list_fille
  identifiants <- names(filiations)
  if (is.null(identifiants) || length(identifiants) != length(filiations) ||
      any(!nzchar(identifiants))) {
    identifiants <- as.character(seq_along(filiations))
  }

  aretes_liste <- lapply(seq_along(filiations), function(i) {
    mere <- suppressWarnings(as.integer(identifiants[[i]]))
    filles <- suppressWarnings(as.integer(filiations[[i]]))
    filles <- filles[is.finite(filles) & !is.na(filles) & filles > 0L]
    if (!is.finite(mere) || is.na(mere) || mere < 1L || !length(filles)) {
      return(NULL)
    }
    if (length(filles) != 2L || length(unique(filles)) != 2L) {
      stop("Arbre des divisions CHD : une bipartition doit avoir deux filles distinctes.")
    }
    data.frame(mere = rep.int(mere, 2L), fille = filles)
  })

  aretes_liste <- Filter(Negate(is.null), aretes_liste)
  if (!length(aretes_liste)) {
    stop("Arbre des divisions CHD : aucune division disponible.")
  }
  aretes <- unique(do.call(rbind, aretes_liste))
  if (anyDuplicated(aretes$fille)) {
    stop("Arbre des divisions CHD : une feuille possède plusieurs parents.")
  }
  racines <- setdiff(unique(aretes$mere), unique(aretes$fille))
  if (length(racines) != 1L) {
    stop("Arbre des divisions CHD : une racine unique est nécessaire.")
  }

  enfants <- split(as.integer(aretes$fille), as.character(aretes$mere))
  parents <- stats::setNames(as.integer(aretes$mere), as.character(aretes$fille))
  ordonnees <- new.env(parent = emptyenv())
  profondeurs <- new.env(parent = emptyenv())
  en_cours <- new.env(parent = emptyenv())
  compteur <- 0L
  feuilles <- integer(0)

  parcourir <- function(noeud, profondeur) {
    cle <- as.character(noeud)
    if (exists(cle, envir = en_cours, inherits = FALSE)) {
      stop("Arbre des divisions CHD : cycle détecté dans les filiations.")
    }
    assign(cle, TRUE, envir = en_cours)
    filles <- enfants[[cle]]
    if (is.null(filles) || !length(filles)) {
      compteur <<- compteur + 1L
      ordonnee <- as.numeric(compteur)
      feuilles <<- c(feuilles, as.integer(noeud))
    } else {
      positions <- vapply(filles, function(fille) {
        parcourir(fille, profondeur + 1L)
      }, numeric(1))
      ordonnee <- mean(positions)
    }
    assign(cle, ordonnee, envir = ordonnees)
    assign(cle, as.numeric(profondeur), envir = profondeurs)
    rm(list = cle, envir = en_cours)
    ordonnee
  }
  parcourir(racines[[1L]], 0L)

  tous_noeuds <- unique(c(aretes$mere, aretes$fille))
  if (length(ls(envir = ordonnees)) != length(tous_noeuds)) {
    stop("Arbre des divisions CHD : des branches ne sont pas reliées à la racine.")
  }

  terminaux <- suppressWarnings(as.integer(terminales))
  terminaux <- terminaux[is.finite(terminaux) & !is.na(terminaux) & terminaux > 0L]
  terminaux <- unique(terminaux)
  etiquettes <- vapply(feuilles, function(feuille) {
    courant <- as.integer(feuille)
    while (is.finite(courant) && !is.na(courant)) {
      position <- match(courant, terminaux)
      if (!is.na(position)) return(as.integer(position))
      # Un noeud racine ne possède pas de parent. L'indexation simple
      # renvoie NA au lieu de déclencher « subscript out of bounds ».
      mere <- parents[as.character(courant)]
      if (!length(mere) || is.na(mere)) break
      courant <- as.integer(mere)
    }
    0L
  }, integer(1))

  liste_noeuds <- as.character(tous_noeuds)
  liste_feuilles <- as.character(feuilles)
  list(
    aretes = aretes,
    enfants = enfants,
    racine = as.integer(racines[[1L]]),
    feuilles = feuilles,
    classes_terminales = stats::setNames(seq_along(terminaux), as.character(terminaux)),
    etiquettes = stats::setNames(etiquettes, liste_feuilles),
    ordonnees = stats::setNames(
      vapply(liste_noeuds, get, numeric(1), envir = ordonnees, inherits = FALSE),
      liste_noeuds
    ),
    profondeurs = stats::setNames(
      vapply(liste_noeuds, get, numeric(1), envir = profondeurs, inherits = FALSE),
      liste_noeuds
    )
  )
}


# Raccorder tous les traits terminaux à une même colonne, comme sur
# l'arbre complet du logiciel IRaMuTeQ. Conserver les filiations originales,
# sans imposer une longueur de branche selon le nombre de divisions.
calculer_prolongements_terminaux_arbre_chd <- function(donnees, x_etiquette = NULL) {
  if (is.null(x_etiquette)) {
    x_etiquette <- max(donnees$profondeurs) + 0.20
  }
  if (length(x_etiquette) != 1L || !is.finite(x_etiquette)) {
    stop("Arbre des divisions CHD : abscisse des étiquettes invalide.")
  }

  noeuds_classes <- names(donnees$classes_terminales)
  noeuds_classes <- noeuds_classes[
    noeuds_classes %in% names(donnees$profondeurs)
  ]
  feuilles_zero <- vapply(donnees$feuilles, function(feuille) {
    cle <- as.character(feuille)
    classe <- donnees$etiquettes[[cle]]
    length(classe) == 1L && !is.na(classe) && as.integer(classe) == 0L
  }, logical(1))
  noeuds_zero <- as.character(donnees$feuilles[feuilles_zero])
  noeuds <- c(noeuds_classes, noeuds_zero)
  if (!length(noeuds)) {
    return(data.frame(
      noeud = character(), type = character(),
      x_debut = numeric(), x_fin = numeric(), ordonnee = numeric(),
      stringsAsFactors = FALSE
    ))
  }

  # Un léger intervalle sépare la fin du trait du chiffre correspondant.
  x_fin <- as.numeric(x_etiquette - 0.08)
  x_debut <- as.numeric(donnees$profondeurs[noeuds])
  ordonnee <- as.numeric(donnees$ordonnees[noeuds])
  if (any(!is.finite(x_debut)) || any(!is.finite(ordonnee)) ||
      any(x_debut >= x_fin)) {
    stop("Arbre des divisions CHD : prolongement terminal invalide.")
  }

  data.frame(
    noeud = noeuds,
    type = c(rep.int("classe", length(noeuds_classes)),
             rep.int("zero", length(noeuds_zero))),
    x_debut = x_debut,
    x_fin = rep.int(x_fin, length(noeuds)),
    ordonnee = ordonnee,
    stringsAsFactors = FALSE
  )
}


# Une classe finale peut correspondre à un noeud interne de l'arbre.
# Afficher son identifiant sur ce noeud, une seule fois, et réserver 0
# aux seules feuilles sans classe finale. Ne pas dupliquer une classe
# sur toutes les feuilles descendantes du même noeud terminal.
tracer_etiquettes_terminaux_arbre_chd <- function(donnees, x_etiquette = NULL) {
  # Les classes et les feuilles non retenues partagent une abscisse
  # identique, indépendamment de la profondeur de leur noeud.
  if (is.null(x_etiquette)) {
    x_etiquette <- max(donnees$profondeurs) + 0.20
  }
  if (length(x_etiquette) != 1L || !is.finite(x_etiquette)) {
    stop("Arbre des divisions CHD : abscisse des étiquettes invalide.")
  }
  # Prolonger les traits eux-mêmes jusqu'aux chiffres, y compris les
  # feuilles notées 0 et les classes rattachées à un noeud interne.
  prolongements <- calculer_prolongements_terminaux_arbre_chd(
    donnees, x_etiquette = x_etiquette
  )
  if (nrow(prolongements) > 0L) {
    graphics::segments(
      x0 = prolongements$x_debut,
      y0 = prolongements$ordonnee,
      x1 = prolongements$x_fin,
      y1 = prolongements$ordonnee,
      col = "#6b7280", lwd = 1.7
    )
  }
  couleurs <- c(
    "#ef3028", "#3da535", "#18a3b8", "#7952c7",
    "#2452ce", "#c18718", "#ad4876", "#36786d"
  )
  terminales <- donnees$classes_terminales
  if (length(terminales)) {
    for (cle in names(terminales)) {
      if (!(cle %in% names(donnees$profondeurs))) next
      classe <- as.integer(terminales[[cle]])
      couleur <- couleurs[((classe - 1L) %% length(couleurs)) + 1L]
      graphics::text(
        x_etiquette, donnees$ordonnees[[cle]],
        labels = as.character(classe), adj = c(0, 0.5),
        col = couleur, font = 2L, cex = 1.0
      )
    }
  }
  for (feuille in donnees$feuilles) {
    cle <- as.character(feuille)
    if (as.integer(donnees$etiquettes[[cle]]) != 0L) next
    graphics::text(
      x_etiquette, donnees$ordonnees[[cle]],
      labels = "0", adj = c(0, 0.5),
      col = "#808080", font = 1L, cex = 1.0
    )
  }
  invisible(donnees)
}

tracer_arbre_divisions_chd <- function(chd_obj, terminales, donnees = NULL) {
  if (is.null(donnees)) {
    donnees <- preparer_arbre_divisions_chd(chd_obj, terminales)
  }
  ancien_par <- graphics::par(no.readonly = TRUE)
  on.exit(graphics::par(ancien_par), add = TRUE)
  graphics::par(mar = c(3.1, 2.2, 3.2, 4.2), xaxs = "i", yaxs = "i")

  profondeur_max <- max(donnees$profondeurs)
  x_etiquette <- profondeur_max + 0.20
  nombre_feuilles <- length(donnees$feuilles)
  graphics::plot.new()
  graphics::plot.window(
    xlim = c(-0.3, x_etiquette + 0.60),
    ylim = c(nombre_feuilles + 0.6, 0.4)
  )
  graphics::title(main = "Arbre des divisions CHD", cex.main = 1.15)

  # Chaque division est une véritable relation mère-filles.
  # Les segments orthogonaux ne représentent pas une distance de Ward.
  for (mere in unique(donnees$aretes$mere)) {
    cle_mere <- as.character(mere)
    filles <- donnees$enfants[[cle_mere]]
    ordonnees_filles <- donnees$ordonnees[as.character(filles)]
    x_mere <- donnees$profondeurs[[cle_mere]]
    graphics::segments(
      x_mere, min(ordonnees_filles), x_mere, max(ordonnees_filles),
      col = "#6b7280", lwd = 1.7
    )
  }
  for (i in seq_len(nrow(donnees$aretes))) {
    mere <- as.character(donnees$aretes$mere[[i]])
    fille <- as.character(donnees$aretes$fille[[i]])
    graphics::segments(
      donnees$profondeurs[[mere]], donnees$ordonnees[[fille]],
      donnees$profondeurs[[fille]], donnees$ordonnees[[fille]],
      col = "#6b7280", lwd = 1.7
    )
  }

  tracer_etiquettes_terminaux_arbre_chd(donnees, x_etiquette = x_etiquette)
  graphics::mtext(
    "0 : feuille non attribuée à une classe finale",
    side = 1, line = 1.5, cex = 0.78, col = "#555555"
  )
  invisible(donnees)
}


# Reconstruction indépendante à partir du diagnostic des bipartitions CHD.
# Le diagnostic est calculé par CHD.R pendant les neuf divisions historiques.
# Cette voie de tracé évite de dépendre de la structure interne de list_fille.
preparer_arbre_divisions_depuis_diagnostics <- function(diagnostics, terminales) {
  colonnes <- c("noeud_parent", "noeud_gauche", "noeud_droit")
  if (!is.data.frame(diagnostics) || !nrow(diagnostics) ||
      !all(colonnes %in% names(diagnostics))) {
    stop("Arbre des divisions CHD : diagnostic des filiations absent ou incomplet.")
  }

  meres <- suppressWarnings(as.integer(diagnostics$noeud_parent))
  gauches <- suppressWarnings(as.integer(diagnostics$noeud_gauche))
  droites <- suppressWarnings(as.integer(diagnostics$noeud_droit))
  if (anyNA(c(meres, gauches, droites)) ||
      any(c(meres, gauches, droites) < 1L) ||
      any(gauches == droites) || anyDuplicated(meres)) {
    stop("Arbre des divisions CHD : identifiants de bipartition invalides.")
  }

  noeuds_fils <- as.integer(as.vector(t(cbind(gauches, droites))))
  noeuds_meres <- rep(meres, each = 2L)
  if (anyDuplicated(noeuds_fils)) {
    stop("Arbre des divisions CHD : un noeud possède plusieurs parents.")
  }
  racines <- setdiff(unique(meres), unique(noeuds_fils))
  if (length(racines) != 1L) {
    stop("Arbre des divisions CHD : racine absente ou multiple.")
  }

  enfants <- stats::setNames(
    lapply(seq_along(meres), function(i) c(gauches[[i]], droites[[i]])),
    as.character(meres)
  )
  parents <- stats::setNames(noeuds_meres, as.character(noeuds_fils))
  ordonnees <- new.env(parent = emptyenv())
  profondeurs <- new.env(parent = emptyenv())
  en_cours <- new.env(parent = emptyenv())
  feuilles <- integer(0)

  parcourir <- function(noeud, profondeur) {
    cle <- as.character(noeud)
    if (exists(cle, envir = en_cours, inherits = FALSE)) {
      stop("Arbre des divisions CHD : cycle de filiations détecté.")
    }
    assign(cle, TRUE, envir = en_cours)
    filles <- enfants[[cle]]
    if (is.null(filles) || !length(filles)) {
      feuilles <<- c(feuilles, noeud)
      position <- as.numeric(length(feuilles))
    } else {
      position <- mean(vapply(
        filles, function(fille) parcourir(fille, profondeur + 1L), numeric(1)
      ))
    }
    assign(cle, position, envir = ordonnees)
    assign(cle, as.numeric(profondeur), envir = profondeurs)
    rm(list = cle, envir = en_cours)
    position
  }
  parcourir(as.integer(racines[[1L]]), 0L)
  noeuds <- unique(c(meres, noeuds_fils))
  if (length(ls(envir = ordonnees)) != length(noeuds)) {
    stop("Arbre des divisions CHD : toutes les branches ne sont pas reliées.")
  }

  terminaux <- unique(suppressWarnings(as.integer(terminales)))
  terminaux <- unique(terminaux[!is.na(terminaux) & terminaux > 0L])
  classes <- vapply(feuilles, function(feuille) {
    courant <- as.integer(feuille)
    repeat {
      classe <- match(courant, terminaux)
      if (!is.na(classe)) return(as.integer(classe))
      # La racine n'est pas présente dans le vecteur des parents :
      # une recherche absente doit arrêter l'ascension sans erreur.
      parent <- parents[as.character(courant)]
      if (!length(parent) || is.na(parent)) break
      courant <- as.integer(parent)
    }
    0L
  }, integer(1))

  liste_noeuds <- as.character(noeuds)
  list(
    aretes = data.frame(mere = noeuds_meres, fille = noeuds_fils),
    enfants = enfants,
    feuilles = feuilles,
    classes_terminales = stats::setNames(seq_along(terminaux), as.character(terminaux)),
    etiquettes = stats::setNames(classes, as.character(feuilles)),
    ordonnees = stats::setNames(
      vapply(liste_noeuds, get, numeric(1), envir = ordonnees, inherits = FALSE),
      liste_noeuds
    ),
    profondeurs = stats::setNames(
      vapply(liste_noeuds, get, numeric(1), envir = profondeurs, inherits = FALSE),
      liste_noeuds
    )
  )
}

# Tracer le même arbre complet, y compris les feuilles sans classe finale.
# La géométrie provient ici des effectifs et filiations enregistrés par CHD.R.
tracer_arbre_divisions_depuis_diagnostics <- function(donnees) {
  if (is.null(donnees$aretes) || is.null(donnees$feuilles)) {
    stop("Arbre des divisions CHD : données de tracé manquantes.")
  }
  ancien_par <- graphics::par(no.readonly = TRUE)
  on.exit(graphics::par(ancien_par), add = TRUE)
  graphics::par(mar = c(3.1, 2.2, 3.2, 4.2), xaxs = "i", yaxs = "i")
  profondeur_max <- max(donnees$profondeurs)
  x_etiquette <- profondeur_max + 0.20
  nombre_feuilles <- length(donnees$feuilles)
  graphics::plot.new()
  graphics::plot.window(
    xlim = c(-0.3, x_etiquette + 0.60),
    ylim = c(nombre_feuilles + 0.6, 0.4)
  )
  graphics::title(main = "Arbre des divisions CHD", cex.main = 1.15)
  for (mere in unique(donnees$aretes$mere)) {
    cle <- as.character(mere)
    filles <- donnees$enfants[[cle]]
    ordonnees_filles <- donnees$ordonnees[as.character(filles)]
    x <- donnees$profondeurs[[cle]]
    graphics::segments(
      x, min(ordonnees_filles), x, max(ordonnees_filles),
      col = "#6b7280", lwd = 1.7
    )
    for (fille in filles) {
      nom_fille <- as.character(fille)
      graphics::segments(
        x, donnees$ordonnees[[nom_fille]],
        donnees$profondeurs[[nom_fille]], donnees$ordonnees[[nom_fille]],
        col = "#6b7280", lwd = 1.7
      )
    }
  }
  tracer_etiquettes_terminaux_arbre_chd(donnees, x_etiquette = x_etiquette)
  graphics::mtext(
    "0 : feuille non attribuée à une classe finale",
    side = 1, line = 1.5, cex = 0.78, col = "#555555"
  )
  invisible(donnees)
}
