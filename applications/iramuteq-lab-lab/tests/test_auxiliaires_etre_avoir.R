# Tests de classification d'être et avoir comme AUX supplémentaires.
# Commande : Rscript tests/test_auxiliaires_etre_avoir.R

if (!requireNamespace("quanteda", quietly = TRUE) ||
    !requireNamespace("FactoMineR", quietly = TRUE) ||
    !requireNamespace("Matrix", quietly = TRUE)) {
  stop("Packages quanteda, FactoMineR et Matrix requis.")
}
source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))
source(file.path("iramuteqlite", "afc_iramuteq.R"))
source(file.path("iramuteqlite", "afc_morphologie_iramuteq.R"))

lexique <- data.frame(
  c_mot = c("police", "justice", "manifestation", "être", "est",
            "sommes", "sont", "avoir", "ai", "ont", "avons"),
  c_lemme = c("police", "justice", "manifestation", rep("être", 4),
              rep("avoir", 4)),
  c_morpho = c("NOM", "NOM", "NOM", "VER", "VER", "AUX", "VER",
               "VER", "AUX", "VER", "AUX"),
  stringsAsFactors = FALSE
)
config <- list(morpho_exclure_etre_verbe = TRUE, morpho_exclure_avoir_verbe = TRUE)
formes <- identifier_formes_auxiliaires_cochees(lexique, config, "lexique_fr")
stopifnot(all(c("être", "est", "sommes", "sont", "avoir", "ai", "ont", "avons") %in% formes))
stopifnot(length(identifier_formes_auxiliaires_cochees(lexique, list())) == 0L)
stopifnot(length(identifier_formes_auxiliaires_cochees(lexique, config, "lexique_en")) == 0L)

textes <- c(
  "police est avoir", "police ont est", "police ai être",
  "justice sommes avoir", "justice est avons", "justice ai sont",
  "manifestation est avoir", "manifestation ont sommes", "manifestation être ai"
)
tok <- quanteda::tokens(textes, remove_punct = TRUE)
quanteda::docnames(tok) <- paste0("segment_", seq_along(textes))
dfm_total <- quanteda::dfm(tok)
mots <- quanteda::featnames(dfm_total)
dfm_actif <- quanteda::dfm_select(
  dfm_total, pattern = setdiff(mots, formes),
  selection = "keep", valuetype = "fixed"
)
stopifnot(!any(quanteda::featnames(dfm_actif) %in% formes))
stopifnot(all(c("est", "avoir", "ont", "ai", "être") %in% quanteda::featnames(dfm_total)))

classes <- rep(1:3, each = 3)
afc <- executer_afc_classes(dfm_actif, classes)
axes_avant <- afc$rowcoord
coords_avant <- afc$colcoord
vues <- preparer_vues_morphologiques_afc(
  afc_obj = afc, dfm_actif = dfm_actif, tok_corpus = tok,
  groupes = classes, lexique_df = lexique,
  categories_actives = c("NOM", "VER", "AUX"),
  categories_supplementaires = c("NUM", "ADV"),
  formes_auxiliaires_forcees = formes, frequence_minimale = 1L
)
stopifnot(is.list(vues$supplementaires))
stopifnot(all(c("être", "avoir", "est", "ont", "ai") %in% rownames(vues$supplementaires$colcoord)))
stopifnot(all(vues$supplementaires$termes_stats$Categorie %in% c("AUX")))
stopifnot(identical(afc$rowcoord, axes_avant))
stopifnot(identical(afc$colcoord, coords_avant))
cat("AUX : être et avoir conservés en projection passive, axes AFC inchangés.\n")
