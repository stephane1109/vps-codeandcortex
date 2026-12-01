# Projection passive AFC, sans nouveau calcul factoriel ni changement de classes.
# À exécuter depuis la racine du projet :
# Rscript tests/test_afc_morphologie_iramuteq.R

if (!requireNamespace("quanteda", quietly = TRUE) ||
    !requireNamespace("FactoMineR", quietly = TRUE) ||
    !requireNamespace("Matrix", quietly = TRUE)) {
  stop("Packages quanteda, FactoMineR et Matrix requis.")
}
source(file.path("iramuteqlite", "afc_iramuteq.R"))
source(file.path("iramuteqlite", "afc_morphologie_iramuteq.R"))

lexique <- data.frame(
  c_mot = c("rapide", "souvent", "police", "justice", "manifester",
            "mais", "jamais", "grand", "rarement"),
  c_lemme = c("rapide", "souvent", "police", "justice", "manifester",
              "mais", "jamais", "grand", "rarement"),
  c_morpho = c("ADJ", "ADV", "NOM", "NOM", "VER",
               "CON", "ADV_SUP", "ADJ", "ADV"),
  stringsAsFactors = FALSE
)
types <- .typer_formes_morphologiques_afc(
  c("rapide", "souvent", "mais", "jamais", "2027"), lexique
)
stopifnot(identical(types, c("ADJ", "ADV", "CON", "ADV_SUP", "NUM")))

textes <- c(
  "police rapide mais 2027",
  "police rapide souvent jamais",
  "justice souvent mais",
  "justice rarement mais 2027",
  "manifester grand jamais",
  "manifester grand rarement",
  "police rapide souvent",
  "justice souvent rarement",
  "manifester grand mais"
)
groupes <- rep(1:3, each = 3)
tok <- quanteda::tokens(textes, remove_punct = TRUE)
quanteda::docnames(tok) <- paste0("seg_", seq_along(textes))
dfm_tous <- quanteda::dfm(tok)
dfm_actif <- quanteda::dfm_select(
  dfm_tous,
  pattern = c("police", "rapide", "souvent", "justice",
              "manifester", "grand", "rarement"),
  selection = "keep"
)
afc <- executer_afc_classes(
  dfm_actif, groupes,
  max_termes = quanteda::nfeat(dfm_actif)
)
originales_classes <- afc$rowcoord
originales_termes <- afc$colcoord

vues <- preparer_vues_morphologiques_afc(
  afc_obj = afc,
  dfm_actif = dfm_actif,
  tok_corpus = tok,
  groupes = groupes,
  lexique_df = lexique
)
stopifnot(is.list(vues$supplementaires))
stopifnot(all(c("mais", "jamais", "2027") %in%
              rownames(vues$supplementaires$colcoord)))
stopifnot(identical(afc$rowcoord, originales_classes))
stopifnot(identical(afc$colcoord, originales_termes))
stopifnot(identical(vues$supplementaires$rowcoord, originales_classes))

# Une colonne passive identique à une colonne active doit avoir
# rigoureusement les mêmes coordonnées, à l'arrondi numérique près.
identique <- afc$table[, "rapide", drop = FALSE]
projection <- .projeter_formes_supplementaires_afc(identique, afc)
stopifnot(isTRUE(all.equal(
  unname(as.numeric(projection[1L, ])),
  unname(as.numeric(afc$colcoord["rapide", ])),
  tolerance = 1e-7
)))

# Après retrait de ADJ et ADV des formes actives, les deux catégories
# doivent passer en projection supplémentaire sur les axes inchangés.
dfm_sans_adj_adv <- quanteda::dfm_select(
  dfm_tous,
  pattern = c("police", "justice", "manifester"),
  selection = "keep"
)
afc_sans_adj_adv <- executer_afc_classes(
  dfm_sans_adj_adv, groupes, max_termes = quanteda::nfeat(dfm_sans_adj_adv)
)
classes_avant <- afc_sans_adj_adv$rowcoord
formes_avant <- afc_sans_adj_adv$colcoord
vues_sans_adj_adv <- preparer_vues_morphologiques_afc(
  afc_obj = afc_sans_adj_adv,
  dfm_actif = dfm_sans_adj_adv,
  tok_corpus = tok,
  groupes = groupes,
  lexique_df = lexique,
  categories_actives = c("NOM", "VER"),
  categories_supplementaires = c(
    "ADJ", "ADV", "CON", "ADV_SUP", "NUM"
  )
)
stopifnot(is.list(vues_sans_adj_adv$supplementaires))
stopifnot(all(c("rapide", "souvent", "grand", "rarement") %in%
              rownames(vues_sans_adj_adv$supplementaires$colcoord)))
stopifnot(!any(c("rapide", "souvent", "grand", "rarement") %in%
               rownames(afc_sans_adj_adv$colcoord)))
stopifnot(identical(afc_sans_adj_adv$rowcoord, classes_avant))
stopifnot(identical(afc_sans_adj_adv$colcoord, formes_avant))
stopifnot(identical(vues_sans_adj_adv$supplementaires$rowcoord, classes_avant))
cat("AFC morphologique : ADJ et ADV supplémentaires, axes inchangés.\n")
