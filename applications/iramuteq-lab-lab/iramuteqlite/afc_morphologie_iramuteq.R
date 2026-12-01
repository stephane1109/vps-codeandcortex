# Deux vues lexicales de l'AFC IRaMuTeQ 3.0.
# Les adjectifs et adverbes actifs réutilisent leurs coordonnées AFC.
# Les formes supplémentaires sont projetées comme éléments passifs sur
# les axes déjà calculés ; elles ne contribuent jamais à ces axes.

.categories_supplementaires_iramuteq3 <- c(
  "ART_DEF", "PRE", "ADJ_DEM", "ONO", "PRO_PER", "VER_SUP",
  "ADJ_IND", "ADJ_POS", "AUX", "ADJ_INT", "PRO_IND", "PRO_DEM",
  "ART_IND", "PRO_POS", "NOM_SUP", "ADV_SUP", "ADJ_SUP",
  "ADJ_NUM", "PRO_REL", "CON", "NUM", "SW", "PRO"
)

# Le fichier key.cfg attribue le code 1 à NOM, VER, ADJ, ADV et NR.
.categories_actives_iramuteq3 <- c("NOM", "VER", "ADJ", "ADV", "NR")

# Typage des formes à partir de la morphologie du lexique.
# La lemmatisation peut avoir regroupé plusieurs flexions : on utilise
# d'abord le lemme, puis la forme, en privilégiant une catégorie active
# lorsqu'un lemme possède plusieurs analyses grammaticales possibles.
.typer_formes_morphologiques_afc <- function(formes, lexique_df,
                                            categories_actives = .categories_actives_iramuteq3) {
  formes <- tolower(trimws(as.character(formes)))
  types <- rep(NA_character_, length(formes))
  if (!is.null(lexique_df) && is.data.frame(lexique_df) &&
      all(c("c_mot", "c_lemme", "c_morpho") %in% names(lexique_df))) {
    mots <- tolower(trimws(as.character(lexique_df$c_mot)))
    lemmes <- tolower(trimws(as.character(lexique_df$c_lemme)))
    codes <- toupper(trimws(as.character(lexique_df$c_morpho)))
    priorites <- ifelse(codes %in% categories_actives, 0L, 1L)
    ordre <- order(priorites, seq_along(codes))
    mots <- mots[ordre]
    lemmes <- lemmes[ordre]
    codes <- codes[ordre]
    indices_lemmes <- match(formes, lemmes)
    connus <- !is.na(indices_lemmes)
    types[connus] <- codes[indices_lemmes[connus]]
    indices_mots <- match(formes[!connus], mots)
    types[!connus] <- codes[indices_mots]
  }
  # Les tokens exclusivement numériques sont de catégorie NUM, passive.
  types[grepl("^[0-9]+$", formes)] <- "NUM"
  types
}

# Transition barycentrique de l'AFC : G = profils %*% F / sqrt(lambda).
# La matrice F contient les coordonnées principales des classes.
# Une projection supplémentaire ne doit jamais provoquer une nouvelle CA.
.projeter_formes_supplementaires_afc <- function(tableau_sup, afc_obj) {
  tableau_sup <- as.matrix(tableau_sup)
  lignes_actives <- rownames(afc_obj$table)
  if (!identical(rownames(tableau_sup), lignes_actives)) {
    stop("AFC : classes supplémentaires et classes actives non alignées.")
  }
  coord_classes <- as.matrix(afc_obj$rowcoord)
  coord_classes <- coord_classes[lignes_actives, , drop = FALSE]
  valeurs_propres <- as.numeric(afc_obj$ca$eig[, 1L])
  nb_axes <- ncol(coord_classes)
  if (length(valeurs_propres) < nb_axes) {
    stop("AFC : valeurs propres insuffisantes pour la projection passive.")
  }
  ecarts_types <- sqrt(valeurs_propres[seq_len(nb_axes)])
  if (any(!is.finite(ecarts_types) | ecarts_types <= .Machine$double.eps)) {
    stop("AFC : valeur propre nulle, projection supplémentaire impossible.")
  }
  effectifs <- colSums(tableau_sup)
  if (any(!is.finite(effectifs) | effectifs <= 0)) {
    stop("AFC : forme supplémentaire sans occurrence.")
  }
  profils <- sweep(t(tableau_sup), 1L, effectifs, "/")
  coord <- sweep(profils %*% coord_classes, 2L, ecarts_types, "/")
  rownames(coord) <- colnames(tableau_sup)
  colnames(coord) <- colnames(coord_classes)
  coord
}

# Construire deux objets pour les fonctions graphiques AFC existantes.
# Aucune modification du moteur ggrepel ou de la classification CHD.
preparer_vues_morphologiques_afc <- function(
    afc_obj, dfm_actif, tok_corpus, groupes, lexique_df,
    frequence_minimale = 3L,
    categories_supplementaires = .categories_supplementaires_iramuteq3,
    categories_actives = .categories_actives_iramuteq3
) {
  if (is.null(afc_obj$rowcoord) || is.null(afc_obj$colcoord) ||
      is.null(afc_obj$termes_stats)) {
    stop("AFC morphologique : objet factoriel incomplet.")
  }
  categories_actives <- unique(toupper(trimws(as.character(categories_actives))))
  categories_supplementaires <- unique(toupper(trimws(as.character(categories_supplementaires))))
  categories_supplementaires <- setdiff(categories_supplementaires, categories_actives)
  formes_actives <- rownames(afc_obj$colcoord)
  types_actifs <- .typer_formes_morphologiques_afc(
    formes_actives, lexique_df, categories_actives = categories_actives
  )
  names(types_actifs) <- formes_actives
  formes_adj_adv <- formes_actives[types_actifs %in% c("ADJ", "ADV")]
  resultat <- list(adjectifs_adverbes = NULL, supplementaires = NULL)

  if (length(formes_adj_adv)) {
    vue_actifs <- afc_obj
    vue_actifs$colcoord <- afc_obj$colcoord[
      formes_adj_adv, , drop = FALSE
    ]
    vue_actifs$termes_stats <- afc_obj$termes_stats[
      as.character(afc_obj$termes_stats$Terme) %in% formes_adj_adv,
      , drop = FALSE
    ]
    vue_actifs$termes_stats$Categorie <- unname(types_actifs[
      as.character(vue_actifs$termes_stats$Terme)
    ])
    resultat$adjectifs_adverbes <- vue_actifs
  }

  if (is.null(tok_corpus) || !inherits(tok_corpus, "tokens")) {
    return(resultat)
  }
  noms_documents <- as.character(quanteda::docnames(dfm_actif))
  index_documents <- match(noms_documents, quanteda::docnames(tok_corpus))
  if (anyNA(index_documents) || length(groupes) != length(noms_documents)) {
    stop("AFC morphologique : segments non alignés avec les classes CHD.")
  }

  # Les tokens sont ceux de la préparation lexicale avant suppression
  # des catégories grammaticales supplémentaires.
  dfm_complet <- quanteda::dfm(tok_corpus[index_documents])
  formes <- quanteda::featnames(dfm_complet)
  types <- .typer_formes_morphologiques_afc(
    formes, lexique_df, categories_actives = categories_actives
  )
  frequences <- as.numeric(Matrix::colSums(dfm_complet))
  seuil <- suppressWarnings(as.integer(frequence_minimale))
  if (!length(seuil) || is.na(seuil) || seuil < 1L) seuil <- 3L

  # Une forme utilisée pour construire les axes ne peut pas être
  # projetée une seconde fois comme forme supplémentaire.
  retenir <- types %in% categories_supplementaires &
    !(formes %in% quanteda::featnames(dfm_actif)) &
    frequences >= seuil
  retenir[is.na(retenir)] <- FALSE
  if (!any(retenir)) return(resultat)

  dfm_sup <- quanteda::dfm_select(
    dfm_complet, pattern = formes[retenir],
    selection = "keep", valuetype = "fixed", case_insensitive = FALSE
  )
  classes_originales <- sub("^Classe ", "", rownames(afc_obj$table))
  codes_classes <- as.character(groupes)
  if (!all(codes_classes %in% classes_originales)) {
    stop("AFC morphologique : classes absentes de l'AFC active.")
  }
  par_classe <- quanteda::dfm_group(
    dfm_sup,
    groups = factor(codes_classes, levels = classes_originales)
  )
  effectifs_classes <- as.matrix(par_classe)
  classes_sorties <- match(rownames(effectifs_classes), classes_originales)
  if (anyNA(classes_sorties)) {
    stop("AFC morphologique : regroupement des classes incorrect.")
  }
  tableau_sup <- matrix(
    0, nrow = length(classes_originales), ncol = ncol(effectifs_classes),
    dimnames = list(rownames(afc_obj$table), colnames(effectifs_classes))
  )
  tableau_sup[classes_sorties, ] <- effectifs_classes
  tableau_sup <- tableau_sup[
    , colSums(tableau_sup) > 0, drop = FALSE
  ]
  if (!ncol(tableau_sup)) return(resultat)

  coords_sup <- .projeter_formes_supplementaires_afc(
    tableau_sup, afc_obj
  )
  stats_sup <- .calculer_stats_colonnes(tableau_sup, seuil_p = 0.05)
  names(stats_sup)[names(stats_sup) == "feature"] <- "Terme"
  stats_sup <- ajouter_coordonnees_afc_aux_termes_iramuteq(
    stats_sup, coords_sup
  )
  stats_sup$Categorie <- types[match(stats_sup$Terme, formes)]
  vue_sup <- afc_obj
  vue_sup$colcoord <- coords_sup
  vue_sup$termes_stats <- stats_sup
  vue_sup$tableau_supplementaire <- tableau_sup
  resultat$supplementaires <- vue_sup
  resultat
}

# Projection passive des modalités illustratives sur les axes lexicaux.
# La CA originale sert à calculer les coordonnées des classes et des mots ;
# aucune nouvelle analyse factorielle n'est effectuée pour les modalités.
preparer_vue_variables_illustratives_afc <- function(
    afc_obj, corpus_aligne, groupes,
    variables_etoilees = NULL, modalites_etoilees = NULL,
    max_modalites = 20000L, seuil_p = 0.05
) {
  tab <- calculer_table_classes_modalites(
    corpus_aligne = corpus_aligne, groupes = groupes,
    max_modalites = max_modalites,
    variables_etoilees = variables_etoilees,
    modalites_etoilees = modalites_etoilees
  )
  classes_actives <- rownames(afc_obj$table)
  if (!setequal(rownames(tab), classes_actives)) {
    stop("AFC illustrative : les classes ne correspondent pas aux axes lexicaux.")
  }
  tab <- tab[classes_actives, , drop = FALSE]
  coords <- .projeter_formes_supplementaires_afc(tab, afc_obj)
  stats <- .calculer_stats_colonnes(tab, seuil_p = seuil_p)
  names(stats)[names(stats) == "feature"] <- "Modalite"
  list(
    table = tab,
    ca = afc_obj$ca,
    rowcoord = afc_obj$rowcoord,
    colcoord = coords,
    modalites_stats = stats,
    variables_etoilees_selected = .normaliser_selection_variables_etoilees(variables_etoilees),
    seuil_p = seuil_p
  )
}
