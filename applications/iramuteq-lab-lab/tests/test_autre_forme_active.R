# Vérifier que AUTRE_FORME (nr) participe à la matrice active de la CHD.
# Les catégories supplémentaires connues ne doivent jamais être réintroduites.

if (!requireNamespace("quanteda", quietly = TRUE)) stop("quanteda requis.")
if (!requireNamespace("Matrix", quietly = TRUE)) stop("Matrix requis.")

source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("iramuteqlite", "nettoyage_iramuteq.R"))
source(file.path("backend", "r", "pipeline_corpus.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))

log_info <- function(...) invisible(NULL)
repo_root <- getwd()

# Lexique minimal : catégorie active, catégorie supplémentaire, entrée sans
# catégorie, catégorie NR et cas ambigu NR / catégorie supplémentaire.
charger_lexique <- function(repo_root, source_dictionnaire = "lexique_fr") {
  data.frame(
    c_mot = c("police", "mais", "mystere", "fantome", "doublet", "doublet"),
    c_lemme = c("police", "mais", "mystere", "fantome", "doublet", "doublet"),
    c_morpho = c("NOM", "CON", "", "NR", "CON", "NR"),
    stringsAsFactors = FALSE
  )
}

corpus <- quanteda::corpus(data.frame(
  doc_id = c("segment_1", "segment_2"),
  text = c(
    "police mystere fantome neologisme mais doublet",
    "police mystere fantome neologisme mais doublet"
  ),
  stringsAsFactors = FALSE
))

config <- list(
  source_dictionnaire = "lexique_fr",
  expression_utiliser_dictionnaire = FALSE,
  nettoyage_caracteres = FALSE,
  supprimer_chiffres = FALSE,
  supprimer_apostrophes = FALSE,
  remplacer_tirets_espaces = FALSE,
  lexique_utiliser_lemmes = FALSE,
  filtrage_morpho = TRUE,
  pos_lexique_a_conserver = c("NOM"),
  morpho_conserver_hors_lexique = TRUE,
  retirer_stopwords = FALSE,
  min_docfreq = 1L
)

# Quand l'option est cochée, les formes nr sont bien des colonnes du DFM actif.
pipeline_actif <- preparer_pipeline_chd(corpus, config)
formes_actives <- quanteda::featnames(pipeline_actif$dfm_obj)
stopifnot(all(c("police", "mystere", "fantome", "neologisme") %in% formes_actives))
stopifnot(!("mais" %in% formes_actives))
stopifnot(!("doublet" %in% formes_actives))

# Quand l'option est décochée, seules les catégories choisies restent actives.
config$morpho_conserver_hors_lexique <- FALSE
pipeline_sans_nr <- preparer_pipeline_chd(corpus, config)
stopifnot(identical(quanteda::featnames(pipeline_sans_nr$dfm_obj), "police"))

# La nouvelle catégorie NR remplace l'ancien libellé dans les configurations.
config$pos_lexique_a_conserver <- c("NOM", "NR")
pipeline_nr <- preparer_pipeline_chd(corpus, config)
stopifnot(all(c("police", "mystere", "fantome", "neologisme") %in% quanteda::featnames(pipeline_nr$dfm_obj)))

# Les anciennes configurations contenant AUTRE_FORME restent compatibles.
config$pos_lexique_a_conserver <- c("NOM", "AUTRE_FORME")
pipeline_ancien <- preparer_pipeline_chd(corpus, config)
stopifnot(identical(quanteda::featnames(pipeline_nr$dfm_obj), quanteda::featnames(pipeline_ancien$dfm_obj)))

cat("Traitement actif de NR et compatibilité AUTRE_FORME : OK\n")
