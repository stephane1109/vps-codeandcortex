# Contrôle de concordance lexicale avec le mode IRaMuTeQ 3.0.
# Les ponctuations guident les coupures, sans compter comme formes CHD.

if (!requireNamespace("quanteda", quietly = TRUE)) stop("quanteda requis.")
if (!requireNamespace("Matrix", quietly = TRUE)) stop("Matrix requis.")

source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("iramuteqlite", "nettoyage_iramuteq.R"))
source(file.path("backend", "r", "pipeline_corpus.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))

log_info <- function(...) invisible(NULL)
repo_root <- getwd()

config <- list(
  source_dictionnaire = "lexique_fr",
  expression_utiliser_dictionnaire = FALSE,
  nettoyage_caracteres = TRUE,
  supprimer_chiffres = FALSE,
  supprimer_apostrophes = TRUE,
  remplacer_tirets_espaces = FALSE,
  labbe_pretraitement_iramuteq = FALSE,
  lexique_utiliser_lemmes = FALSE,
  filtrage_morpho = FALSE,
  retirer_stopwords = FALSE,
  supprimer_ponctuation = FALSE,
  min_docfreq = 1L,
  mode_segmentation = "iramuteq_3"
)

corpus <- quanteda::corpus(
  data.frame(doc_id = "doc_1", text = "Le chat, le chien. Le chat ! Fin ?")
)
preparation <- preparer_corpus_avant_segmentation_iramuteq3(corpus, config)
segments <- split_segments(
  preparation$corpus,
  segment_size = 40L,
  mode_segmentation = "iramuteq_3",
  remove_punct = FALSE
)

# Les six caractères restent présents pendant le calcul des coupures.
stopifnot(grepl(" , ", as.character(segments)[[1L]], fixed = TRUE))
stopifnot(grepl(" . ", as.character(segments)[[1L]], fixed = TRUE))

resultat <- preparer_pipeline_chd(
  segments, config, preparation_initiale = preparation
)

# Sept mots, quatre formes et deux hapax, hors signes de ponctuation.
stopifnot(identical(as.numeric(resultat$corpus_stats$n_tokens), 7))
stopifnot(identical(as.integer(resultat$corpus_stats$n_formes), 4L))
stopifnot(identical(as.integer(resultat$corpus_stats$n_hapax), 2L))

separateurs <- c(".", ",", ";", ":", "?", "!", "£$£")
stopifnot(!any(separateurs %in% quanteda::featnames(quanteda::dfm(resultat$tok))))
stopifnot(!any(separateurs %in% quanteda::featnames(resultat$dfm_obj)))

# L'ancien mode à taille fixe conserve son réglage de ponctuation.
config$mode_segmentation <- "taille_fixe"
resultat_fixe <- preparer_pipeline_chd(
  segments, config, preparation_initiale = preparation
)
stopifnot("," %in% quanteda::featnames(quanteda::dfm(resultat_fixe$tok)))
stopifnot(resultat_fixe$corpus_stats$n_tokens > resultat$corpus_stats$n_tokens)

cat("Comptage historique : séparateurs exclus, autres modes conservés.\n")
