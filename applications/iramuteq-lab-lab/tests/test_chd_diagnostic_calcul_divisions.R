# Vérifier le journal des bipartitions calculées par la CHD historique.
# Le diagnostic est un résultat additionnel : il ne modifie pas les classes.

if (!requireNamespace("Matrix", quietly = TRUE)) stop("Le package Matrix est requis.")

source(file.path("iramuteqlite", "anacor.R"))
source(file.path("iramuteqlite", "CHD.R"))

set.seed(123L)
donnees <- matrix(
  rbinom(24L * 8L, size = 1L, prob = 0.65),
  nrow = 24L,
  ncol = 8L
)
# Conserver des fréquences suffisantes pour la première division.
stopifnot(all(colSums(donnees) > 3L), all(rowSums(donnees) > 0L))
matrice <- methods::as(Matrix::Matrix(donnees, sparse = TRUE), "dgCMatrix")
rownames(matrice) <- as.character(seq_len(nrow(matrice)))

resultat <- CHD(
  data.in = matrice,
  x = 1L,
  mode.patate = TRUE,
  svd.method = "svdR"
)

stopifnot(is.matrix(resultat$n1))
stopifnot(nrow(resultat$n1) == nrow(donnees))
stopifnot(is.data.frame(resultat$diagnostics_divisions))
stopifnot(nrow(resultat$diagnostics_divisions) == 1L)
ligne <- resultat$diagnostics_divisions[1L, ]
stopifnot(identical(as.integer(ligne$phase), 1L))
stopifnot(identical(as.integer(ligne$noeud_parent), 1L))
stopifnot(identical(as.integer(ligne$noeud_gauche), 2L))
stopifnot(identical(as.integer(ligne$noeud_droit), 3L))
stopifnot(ligne$effectif_gauche + ligne$effectif_droit == nrow(donnees))
stopifnot(is.finite(ligne$valeur_singuliere))
stopifnot(is.finite(ligne$chi2_max_initial_relatif))
stopifnot(ligne$position_coupure_initiale >= 1L)

cat("Diagnostic des divisions du moteur historique CHD : OK\n")
