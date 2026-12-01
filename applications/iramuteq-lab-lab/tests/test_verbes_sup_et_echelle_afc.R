# Tests des huit verbes VER_SUP et de l'échelle AFC commune.
# Exécution depuis la racine du projet :
# Rscript tests/test_verbes_sup_et_echelle_afc.R

if (!requireNamespace("quanteda", quietly = TRUE) ||
    !requireNamespace("Matrix", quietly = TRUE) ||
    !requireNamespace("FactoMineR", quietly = TRUE)) {
  stop("Packages quanteda, Matrix et FactoMineR requis.")
}
source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))
source(file.path("iramuteqlite", "afc_iramuteq.R"))
source(file.path("iramuteqlite", "afc_morphologie_iramuteq.R"))

huit_lemmes <- c(
  "croire", "devoir", "dire", "faire",
  "falloir", "pouvoir", "savoir", "vouloir"
)
lexique <- data.frame(
  c_mot = c(huit_lemmes, "croyait", "devrait", "dit", "faisait",
            "fallait", "pouvait", "savait", "voulait",
            "police", "justice", "manifestation"),
  c_lemme = c(huit_lemmes, huit_lemmes, "police", "justice", "manifestation"),
  c_morpho = c(rep("VER", 8L), rep("VER_SUP", 8L), rep("NOM", 3L)),
  stringsAsFactors = FALSE
)
config <- list(morpho_forcer_verbes_sup = TRUE)
formes <- identifier_formes_verbes_sup_cochees(lexique, config)
stopifnot(all(huit_lemmes %in% formes))
stopifnot(all(c("croyait", "devrait", "dit", "faisait", "fallait",
                "pouvait", "savait", "voulait") %in% formes))
stopifnot(length(identifier_formes_verbes_sup_cochees(
  lexique, list(morpho_forcer_verbes_sup = FALSE)
)) == 0L)
stopifnot(length(identifier_formes_verbes_sup_cochees(
  lexique, config, "lexique_en"
)) == 0L)
stopifnot(all(huit_lemmes %in% identifier_formes_verbes_sup_cochees(
  lexique, list()
)))

textes <- c(
  "police croire pouvoir", "police devoir vouloir", "police savoir faire",
  "justice dire croire", "justice falloir savoir", "justice faire vouloir",
  "manifestation pouvoir devoir", "manifestation dire falloir",
  "manifestation croire savoir"
)
classes <- rep(1:3, each = 3L)
tokens <- quanteda::tokens(textes, remove_punct = TRUE)
quanteda::docnames(tokens) <- paste0("segment_", seq_along(textes))
dfm_total <- quanteda::dfm(tokens)
dfm_actif <- quanteda::dfm_select(
  dfm_total, pattern = c("police", "justice", "manifestation"),
  selection = "keep", valuetype = "fixed"
)
afc <- executer_afc_classes(
  dfm_actif, classes, max_termes = quanteda::nfeat(dfm_actif)
)
coords_actives <- afc$colcoord
coords_classes <- afc$rowcoord
vues <- preparer_vues_morphologiques_afc(
  afc_obj = afc, dfm_actif = dfm_actif, tok_corpus = tokens,
  groupes = classes, lexique_df = lexique,
  categories_actives = c("NOM", "VER"),
  categories_supplementaires = character(0),
  formes_verbes_sup_forcees = formes, frequence_minimale = 1L
)
stopifnot(is.list(vues$supplementaires))
stopifnot(all(huit_lemmes %in% rownames(vues$supplementaires$colcoord)))
stopifnot(all(vues$supplementaires$termes_stats$Categorie == "VER_SUP"))
stopifnot(identical(afc$rowcoord, coords_classes))
stopifnot(identical(afc$colcoord, coords_actives))

# Les quatre graphiques doivent reprendre les mêmes limites calculées
# sur les points actifs, les classes et l'ensemble des formes supplémentaires.
limites <- calculer_limites_communes_afc(
  afc, coordonnees_supplementaires = vues$supplementaires$colcoord
)
coordonnees_ensemble <- rbind(
  as.matrix(coords_classes)[, 1:2, drop = FALSE],
  as.matrix(coords_actives)[, 1:2, drop = FALSE],
  as.matrix(vues$supplementaires$colcoord)[, 1:2, drop = FALSE]
)
attendues <- .calculer_limites_trace_afc(
  coordonnees_ensemble[, 1L], coordonnees_ensemble[, 2L],
  has_second_axis = TRUE
)
stopifnot(isTRUE(all.equal(limites, attendues, tolerance = 0)))
stopifnot(all(limites$xlim[1] <= coordonnees_ensemble[, 1L]))
stopifnot(all(limites$xlim[2] >= coordonnees_ensemble[, 1L]))
stopifnot(all(limites$ylim[1] <= coordonnees_ensemble[, 2L]))
stopifnot(all(limites$ylim[2] >= coordonnees_ensemble[, 2L]))
cat("VER_SUP et AFC : huit lemmes et quatre graphiques à échelle commune.\n")
