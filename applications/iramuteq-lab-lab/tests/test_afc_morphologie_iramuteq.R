# Deux vues AFC morphologiques sans nouvelle AFC ni changement de classes.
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
stopifnot(is.list(vues$adjectifs_adverbes))
stopifnot(all(rownames(vues$adjectifs_adverbes$colcoord) %in%
              c("rapide", "souvent", "grand", "rarement")))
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
cat("AFC morphologique : axes inchangés, deux projections conformes.\n")
