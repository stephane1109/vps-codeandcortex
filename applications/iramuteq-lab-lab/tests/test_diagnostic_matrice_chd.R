# Contrôle de l'export de la matrice CHD et de l'ordre des données.
# À exécuter depuis la racine de l'application avec Rscript.

source(file.path("backend", "r", "pipeline_diagnostic_chd.R"))

if (!requireNamespace("Matrix", quietly = TRUE)) {
  stop("Le package Matrix est requis pour ce test.")
}
donnees <- matrix(
  c(2, 0, 1, 0, 3, 0, 0, 2, 5, 0, 0, 1),
  nrow = 4L,
  ncol = 3L,
  byrow = TRUE
)
dimnames(donnees) <- list(
  c("texte_1", "texte_2", "texte_3", "texte_4"),
  c("police", "manifestation", "reconnaissance")
)
matrice <- methods::as(Matrix::Matrix(donnees, sparse = TRUE), "dgCMatrix")
partitions <- cbind(
  phase_1 = c(2L, 3L, 2L, 3L),
  phase_2 = c(4L, 3L, 5L, 3L)
)
repertoire <- tempfile("diagnostic-chd-")
# Le test est exécuté au niveau du script, hors d’une fonction.
fichiers <- exporter_entrees_chd_iramuteq3(
  dfm_utilise = matrice,
  partitions = partitions,
  classes = c(1L, 2L, 1L, 2L),
  dossier_sortie = repertoire
)
stopifnot(length(fichiers) == 4L)
stopifnot(all(file.exists(unlist(fichiers, use.names = FALSE))))
matrice_rechargee <- Matrix::readMM(fichiers$chd_matrice_binaire)
stopifnot(identical(as.matrix(matrice_rechargee), unname(1 * (donnees > 0))))
formes <- utils::read.csv2(fichiers$chd_formes_actives)
stopifnot(identical(formes$forme, colnames(donnees)))
stopifnot(identical(formes$colonne, seq_len(ncol(donnees))))
stopifnot(all.equal(formes$occurrences, as.numeric(colSums(donnees))) == TRUE)
segments <- utils::read.csv2(fichiers$chd_segments_matrice)
stopifnot(identical(segments$segment_id, rownames(donnees)))
stopifnot(identical(segments$classe_finale, c(1L, 2L, 1L, 2L)))
effectifs <- utils::read.csv2(fichiers$chd_effectifs_par_division)
stopifnot(sum(effectifs$effectif[effectifs$phase == 1L]) == 4L)
stopifnot(sum(effectifs$effectif[effectifs$phase == 2L]) == 4L)
unlink(repertoire, recursive = TRUE)
cat("Matrice CHD diagnostique : export et relecture conformes.\n")
