# Tests du branchement vers la sélection historique Rchdtxt.
# Cette simulation ne remplace pas un test de concordance avec IRaMuTeQ.

source(file.path("iramuteqlite", "chd_iramuteq.R"))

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
