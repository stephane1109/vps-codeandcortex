# Vérifier que le dendrogramme standard représente les divisions de la CHD.
# Une classification Ward.D2 des profils lexicaux ne doit pas remplacer cet arbre.

source(file.path("iramuteqlite", "chd_iramuteq.R"))

arbre_observe <- NULL
regroupement_ward_appele <- FALSE

# Intercepter le rendu sans ouvrir de périphérique graphique.
tracer_dendrogramme_iramuteq_bars <- function(edges_df, class_tip_keys,
                                              class_by_tip, ...) {
  arbre_observe <<- list(
    aretes = edges_df,
    feuilles = sort(as.integer(class_tip_keys)),
    classes = class_by_tip
  )
  invisible(NULL)
}
tracer_dendrogramme_iramuteq_bars_hclust <- function(...) {
  regroupement_ward_appele <<- TRUE
  TRUE
}

# Structure historique : ((4, 5), (8, 9)).
# Le noeud 7 n'appartient à aucune classe retenue.
# Les noeuds 10 et 11 sont des descendants du terminal 9 et doivent être coupés.
fils <- vector("list", 11L)
fils[[1L]] <- c(2L, 3L)
fils[[2L]] <- c(4L, 5L)
fils[[3L]] <- c(6L, 7L)
fils[[6L]] <- c(8L, 9L)
fils[[9L]] <- c(10L, 11L)

objet_chd <- list(
  n1 = matrix(c(2L, 3L, 4L, 5L), ncol = 1L),
  list_fille = fils
)

statistiques <- data.frame(
  Classe = c(1L, 2L, 3L, 4L),
  Terme = c("police", "manifestation", "liberte", "reconnaissance"),
  frequency = c(60, 75, 50, 90),
  stringsAsFactors = FALSE
)

tracer_dendrogramme_chd_iramuteq(
  chd_obj = objet_chd,
  terminales = c(4L, 5L, 8L, 9L),
  classes = rep(1:4, times = c(10L, 20L, 30L, 40L)),
  res_stats_df = statistiques,
  orientation = "horizontal",
  style_affichage = "iramuteq_bars"
)

stopifnot(!regroupement_ward_appele)
stopifnot(is.list(arbre_observe))
stopifnot(identical(arbre_observe$feuilles, c(4L, 5L, 8L, 9L)))

aretes <- arbre_observe$aretes
cles_aretes <- paste(aretes$parent, aretes$child, sep = "-")
stopifnot(setequal(
  cles_aretes,
  c("1-2", "1-3", "2-4", "2-5", "3-6", "6-8", "6-9")
))
stopifnot(!any(aretes$child %in% c(7L, 10L, 11L)))
stopifnot(identical(
  unname(as.integer(arbre_observe$classes[as.character(c(4L, 5L, 8L, 9L))])),
  1:4
))

cat("Dendrogramme CHD historique sans reclassement Ward.D2 : OK\n")
