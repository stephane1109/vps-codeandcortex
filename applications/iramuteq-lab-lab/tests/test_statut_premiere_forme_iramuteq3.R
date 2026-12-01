# Vérifier la règle grammaticale historique : le statut d'un lemme
# correspond à celui de la première forme rencontrée dans le corpus.
# Cette règle empêche les flexions actives de réintroduire des formes
# supplémentaires comme "force", "bravo" ou "merci".

if (!requireNamespace("quanteda", quietly = TRUE)) stop("quanteda requis.")
if (!requireNamespace("Matrix", quietly = TRUE)) stop("Matrix requis.")

source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("iramuteqlite", "nettoyage_iramuteq.R"))
source(file.path("backend", "r", "pipeline_corpus.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))

log_info <- function(...) invisible(NULL)
repo_root <- getwd()

lexique_historique <- data.frame(
  c_mot = c("force", "forces", "bravo", "bravos", "merci", "mercis", "police"),
  c_lemme = c("force", "force", "bravo", "bravo", "merci", "merci", "police"),
  c_morpho = c("adj_ind", "nom", "ono", "nom", "ono", "nom", "nom"),
  stringsAsFactors = FALSE
)
charger_lexique <- function(repo_root, source_dictionnaire = "lexique_fr") {
  lexique_historique
}

config <- list(
  source_dictionnaire = "lexique_fr",
  mode_segmentation = "iramuteq_3",
  expression_utiliser_dictionnaire = FALSE,
  nettoyage_caracteres = FALSE,
  supprimer_chiffres = FALSE,
  supprimer_apostrophes = FALSE,
  remplacer_tirets_espaces = FALSE,
  lexique_utiliser_lemmes = TRUE,
  filtrage_morpho = TRUE,
  pos_lexique_a_conserver = c("NOM", "VER", "ADJ", "ADV"),
  morpho_conserver_hors_lexique = TRUE,
  retirer_stopwords = FALSE,
  min_docfreq = 1L
)

# Première occurrence supplémentaire : l'ensemble du lemme reste passif.
corpus_supplementaire <- quanteda::corpus(data.frame(
  doc_id = c("s1", "s2"),
  text = c(
    "force forces bravo bravos merci mercis police neologisme",
    "forces force bravos bravo mercis merci police neologisme"
  )
))
statuts <- determiner_statuts_lemmes_iramuteq3(
  quanteda::tokens(as.character(corpus_supplementaire)),
  lexique_historique,
  utiliser_lemmes = TRUE
)
stopifnot(identical(unname(statuts[c("force", "bravo", "merci")]),
                    c("ADJ_IND", "ONO", "ONO")))
pipeline_supplementaire <- preparer_pipeline_chd(corpus_supplementaire, config)
formes <- quanteda::featnames(pipeline_supplementaire$dfm_obj)
stopifnot(all(c("police", "neologisme") %in% formes))
stopifnot(!any(c("force", "bravo", "merci") %in% formes))

# Première occurrence nominale : le lemme entier est alors actif,
# même si une forme rencontrée ensuite possède un statut supplémentaire.
corpus_actif <- quanteda::corpus(data.frame(
  doc_id = c("s1", "s2"),
  text = c(
    "forces bravos mercis police neologisme",
    "force bravo merci police neologisme"
  )
))
pipeline_actif <- preparer_pipeline_chd(corpus_actif, config)
formes_actives <- quanteda::featnames(pipeline_actif$dfm_obj)
stopifnot(all(c("force", "bravo", "merci", "police", "neologisme") %in%
              formes_actives))

# Les anciens modes ne sont pas modifiés par la compatibilité IRaMuTeQ 3.0.
config$mode_segmentation <- "taille_fixe"
pipeline_ancien_mode <- preparer_pipeline_chd(corpus_supplementaire, config)
stopifnot(all(c("police", "neologisme") %in%
              quanteda::featnames(pipeline_ancien_mode$dfm_obj)))

cat("Statut grammatical du lemme selon la première forme IRaMuTeQ 3.0 : OK\n")
