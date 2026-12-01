# Vérification du chemin original de classification simple d'IRaMuTeQ 3.0.
# Le module source reproduit textuellement find.terminales, make.classes et
# make_tree_tot, sans passer par Rchdtxt.
if (!requireNamespace("ape", quietly = TRUE)) {
  stop("Le package R ape est nécessaire aux tests de make.classes.")
}
source(file.path("iramuteqlite", "chd_iramuteq.R"))

# Arbre : ( (4,5), 3 ). La classe 3 contient dix UCE ; 4 et 5,
# six UCE chacune. Le seuil automatique arrondit 22/3 à 7.
etiquettes <- c(rep(3L, 10L), rep(4L, 6L), rep(5L, 6L))
n1 <- cbind(
  phase_1 = ifelse(etiquettes == 3L, 3L, 2L),
  phase_2 = etiquettes
)
liste_mere <- vector("list", 5L)
liste_mere[[2L]] <- 1L
liste_mere[[3L]] <- 1L
liste_mere[[4L]] <- 2L
liste_mere[[5L]] <- 2L
liste_fille <- vector("list", 5L)
liste_fille[[1L]] <- c(2L, 3L)
liste_fille[[2L]] <- c(4L, 5L)
arbre <- list(n1 = n1, list_mere = liste_mere, list_fille = liste_fille)

# Vérifier l'ordre des trois fonctions dans l'exécution effective.
resultat_auto <- executer_classification_simple_originale_iramuteq(
  chd_obj = arbre,
  k = 3L,
  mincl_mode = "auto"
)
stopifnot(identical(resultat_auto$mincl, 7L))
stopifnot(identical(resultat_auto$terminales, c(3L, 2L)))
stopifnot(identical(resultat_auto$classes, c(rep(1L, 10L), rep(2L, 12L))))
stopifnot(inherits(resultat_auto$arbre_classes, "phylo"))
stopifnot(inherits(resultat_auto$arbre_total, "phylo"))
stopifnot(nrow(resultat_auto$n1_historique) == 22L)
stopifnot(ncol(resultat_auto$n1_historique) == 1L)

# Un seuil manuel plus faible préserve les trois feuilles 3, 4 et 5.
resultat_manuel <- executer_classification_simple_originale_iramuteq(
  chd_obj = arbre,
  k = 3L,
  mincl_mode = "manuel",
  mincl = 5L
)
stopifnot(identical(resultat_manuel$mincl, 5L))
stopifnot(identical(resultat_manuel$terminales, c(3L, 4L, 5L)))
stopifnot(length(unique(resultat_manuel$classes)) == 3L)

# Le cas d'une CHD interrompue après moins de divisions que prévu conserve
# le mincl original : ce n'est pas un motif de rejet de l'arbre.
resultat_borne <- executer_classification_simple_originale_iramuteq(
  chd_obj = arbre,
  k = 10L,
  mincl_mode = "manuel",
  mincl = 5L
)
stopifnot(length(resultat_borne$classes) == 22L)

cat("Chaîne simple originale find.terminales -> make.classes : OK.\n")
