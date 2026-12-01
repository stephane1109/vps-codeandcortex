# Vérification des projections illustratives sans altérer l'AFC active.
# Commande : Rscript tests/test_afc_illustratives_passives.R
if (!requireNamespace("quanteda", quietly = TRUE) ||
    !requireNamespace("FactoMineR", quietly = TRUE)) {
  stop("Packages quanteda et FactoMineR requis.")
}
source(file.path("iramuteqlite", "afc_iramuteq.R"))
source(file.path("iramuteqlite", "afc_morphologie_iramuteq.R"))

textes <- c(
  "police rapidité ordre", "police ordre contrôle", "police contrôle sécurité",
  "justice droit humain", "justice humain liberté", "justice droit liberté",
  "manifestation action soutien", "manifestation soutien public",
  "manifestation action public"
)
classes <- rep(1:3, each = 3)
corpus <- quanteda::corpus(textes)
quanteda::docvars(corpus, "*media") <- rep(c("presse", "public", "journaliste"), times = 3)
afc <- executer_afc_classes(
  quanteda::dfm(quanteda::tokens(textes)), classes,
  max_termes = 100L
)
coord_avant <- afc$colcoord
coord_classes_avant <- afc$rowcoord
vue <- preparer_vue_variables_illustratives_afc(afc, corpus, classes)
stopifnot(nrow(vue$colcoord) >= 2L)
stopifnot(identical(afc$colcoord, coord_avant))
stopifnot(identical(vue$rowcoord, coord_classes_avant))
stopifnot(identical(vue$ca$eig, afc$ca$eig))
stopifnot(all(is.finite(vue$colcoord)))

# Identité barycentrique : la ligne passive identique à une forme active
# retrouve ses coordonnées factorielles (à l'approximation numérique).
table_passive <- afc$table[, "police", drop = FALSE]
projection <- .projeter_formes_supplementaires_afc(table_passive, afc)
stopifnot(isTRUE(all.equal(
  unname(as.numeric(projection[1L, ])),
  unname(as.numeric(afc$colcoord["police", ])),
  tolerance = 1e-7
)))
cat("AFC illustrative : projection passive et axes lexicaux préservés.\n")
