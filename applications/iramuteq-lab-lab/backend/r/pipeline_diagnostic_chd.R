# Exporte la matrice binaire réellement transmise à CHD() en mode simple.
# Les valeurs, l'ordre des colonnes et l'ordre des UCE sont conservés.
# La matrice MatrixMarket doit être lue conjointement avec les deux CSV.
exporter_entrees_chd_iramuteq3 <- function(
    dfm_utilise,
    partitions,
    classes,
    dossier_sortie
) {
  if (is.null(dfm_utilise)) {
    stop("Diagnostic CHD : matrice lexicale absente.")
  }
  matrice <- methods::as(dfm_utilise, "dgCMatrix")
  if (nrow(matrice) != nrow(partitions) || nrow(matrice) != length(classes)) {
    stop("Diagnostic CHD : dimensions incompatibles entre matrice, arbre et classes.")
  }
  if (nrow(matrice) < 1L || ncol(matrice) < 1L) {
    stop("Diagnostic CHD : matrice vide.")
  }

  formes <- colnames(matrice)
  if (is.null(formes) || anyNA(formes) || any(!nzchar(formes))) {
    stop("Diagnostic CHD : noms des formes indisponibles.")
  }
  noms_segments <- rownames(matrice)
  if (is.null(noms_segments) || anyNA(noms_segments) || any(!nzchar(noms_segments))) {
    noms_segments <- as.character(seq_len(nrow(matrice)))
  }
  occurrences <- as.numeric(Matrix::colSums(matrice))

  matrice_binaire <- matrice
  if (length(matrice_binaire@x)) {
    matrice_binaire@x[] <- as.numeric(matrice_binaire@x > 0)
    matrice_binaire <- Matrix::drop0(matrice_binaire)
  }
  nb_uce <- as.numeric(Matrix::colSums(matrice_binaire))
  rownames(matrice_binaire) <- as.character(seq_len(nrow(matrice_binaire)))

  dir.create(dossier_sortie, showWarnings = FALSE, recursive = TRUE)
  fichier_matrice <- file.path(dossier_sortie, "chd_matrice_binaire.mtx")
  fichier_formes <- file.path(dossier_sortie, "chd_formes_actives.csv")
  fichier_segments <- file.path(dossier_sortie, "chd_segments_matrice.csv")
  fichier_effectifs <- file.path(dossier_sortie, "chd_effectifs_par_division.csv")

  Matrix::writeMM(matrice_binaire, fichier_matrice)
  utils::write.csv2(
    data.frame(
      colonne = seq_along(formes),
      forme = formes,
      occurrences = occurrences,
      uce_avec_forme = nb_uce,
      stringsAsFactors = FALSE
    ),
    fichier_formes,
    row.names = FALSE
  )
  utils::write.csv2(
    data.frame(
      ligne = seq_along(noms_segments),
      segment_id = noms_segments,
      classe_finale = as.integer(classes),
      stringsAsFactors = FALSE
    ),
    fichier_segments,
    row.names = FALSE
  )

  effectifs <- do.call(rbind, lapply(seq_len(ncol(partitions)), function(phase) {
    effectifs_phase <- table(partitions[, phase], useNA = "ifany")
    data.frame(
      phase = as.integer(phase),
      noeud_chd = names(effectifs_phase),
      effectif = as.integer(effectifs_phase),
      stringsAsFactors = FALSE
    )
  }))
  utils::write.csv2(effectifs, fichier_effectifs, row.names = FALSE)

  list(
    chd_matrice_binaire = fichier_matrice,
    chd_formes_actives = fichier_formes,
    chd_segments_matrice = fichier_segments,
    chd_effectifs_par_division = fichier_effectifs
  )
}
