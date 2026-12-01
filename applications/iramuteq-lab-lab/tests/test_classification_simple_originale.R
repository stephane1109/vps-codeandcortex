# Tests du branchement vers la sélection historique Rchdtxt.
# Cette simulation ne remplace pas un test de concordance avec IRaMuTeQ.

source(file.path("iramuteqlite", "chd_iramuteq.R"))
source(file.path("iramuteqlite", "chdtxt.R"))

# Reproduire le défaut sur un arbre contenant des feuilles 0 (sentinelles).
# addallfille() du script historique introduit ces marqueurs et getfille()
# tente ensuite de les traiter comme des indices dans la liste.
arbre_sentinnelles <- list(c(2L, 3L), c(4L, 5L))
liste_brute <- addallfille(arbre_sentinnelles)
stopifnot(identical(liste_brute[[4L]], 0))
erreur_origine <- tryCatch(
  getfille(liste_brute, 1L, NULL),
  error = function(e) conditionMessage(e)
)
stopifnot(is.character(erreur_origine))
stopifnot(grepl("less than one element", erreur_origine, fixed = TRUE))

liste_normalisee <- .normaliser_descendance_rchdtxt_iramuteq(arbre_sentinnelles)
stopifnot(length(liste_normalisee) == length(liste_brute))
stopifnot(is.null(liste_normalisee[[4L]]))
stopifnot(is.null(liste_normalisee[[5L]]))
stopifnot(setequal(getfille(liste_normalisee, 1L, NULL), c(2L, 3L, 4L, 5L)))


arbre_test <- list(
  n1 = matrix(rep(c(2L, 3L), 8L * 9L / 2L), nrow = 8L, ncol = 9L),
  list_mere = vector("list", 20L),
  list_fille = vector("list", 20L)
)

appel_observe <- NULL
Rchdtxt <- function(uceout, chd1, chd2, mincl, classif_mode, nbt) {
  stopifnot(identical(chd1, chd2))
  stopifnot(identical(as.integer(classif_mode), 1L))
  stopifnot(identical(as.integer(nbt), 9L))
  stopifnot(nrow(listuce1) == nrow(chd1$n1))
  stopifnot(identical(as.integer(listuce1[, 2L]), 0:7))
  stopifnot(is.character(uceout), length(uceout) == 1L)
  # L'exécuteur doit corriger les sentinelles dans le contexte historique.
  arbre_enfant <- addallfille(arbre_sentinnelles)
  stopifnot(is.null(arbre_enfant[[4L]]))
  stopifnot(setequal(getfille(arbre_enfant, 1L, NULL), c(2L, 3L, 4L, 5L)))

  appel_observe <<- list(mincl = mincl, nbt = nbt, mode = classif_mode)
  classes <- rep(1:4, each = 2L)
  list(
    n1 = matrix(rep(classes, 9L), ncol = 9L),
    coord_ok = cbind(c(2L, 4L, 6L, 8L), c(2L, 4L, 6L, 8L))
  )
}

stopifnot(!exists("listuce1", envir = .GlobalEnv, inherits = FALSE))
resultat_auto <- executer_classification_simple_originale_iramuteq(
  arbre_test,
  k = 10L,
  mincl_mode = "auto"
)
stopifnot(identical(appel_observe$mincl, 0L))
stopifnot(identical(resultat_auto$mincl, 1L))
stopifnot(identical(resultat_auto$classes, rep(1:4, each = 2L)))
stopifnot(identical(resultat_auto$terminales, c(2L, 4L, 6L, 8L)))
stopifnot(nrow(resultat_auto$n1_historique) == 8L)
stopifnot(!exists("listuce1", envir = .GlobalEnv, inherits = FALSE))

resultat_manuel <- executer_classification_simple_originale_iramuteq(
  arbre_test,
  k = 10L,
  mincl_mode = "manuel",
  mincl = 5L
)
stopifnot(identical(appel_observe$mincl, 5L))
stopifnot(identical(resultat_manuel$mincl, 5L))
stopifnot(identical(resultat_manuel$classes, resultat_auto$classes))

arbre_incomplet <- arbre_test
arbre_incomplet$n1 <- arbre_test$n1[, seq_len(8L), drop = FALSE]
erreur_phases <- tryCatch(
  executer_classification_simple_originale_iramuteq(arbre_incomplet, k = 10L),
  error = function(e) conditionMessage(e)
)
stopifnot(is.character(erreur_phases))
stopifnot(grepl("8 divisions sur 9", erreur_phases, fixed = TRUE))

cat("Classification simple historique Rchdtxt : tests de branchement OK.\n")
