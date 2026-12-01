# Vérifier l'harmonisation globale des catégories du lexique IRaMuTeQ.
# Une seule catégorie est associée à un lemme, quelle que soit sa flexion.
# Le test n'utilise aucune liste d'exclusion propre à un mot.

if (!requireNamespace("quanteda", quietly = TRUE)) stop("quanteda requis.")
if (!requireNamespace("Matrix", quietly = TRUE)) stop("Matrix requis.")

source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("iramuteqlite", "nettoyage_iramuteq.R"))
source(file.path("backend", "r", "pipeline_corpus.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))

log_info <- function(...) invisible(NULL)
repo_root <- getwd()

lexique_brut <- data.frame(
  c_mot = c("force", "forces", "bravo", "bravos", "con", "connes",
            "dommage", "dommages", "police", "policiers", "agir"),
  c_lemme = c("force", "force", "bravo", "bravo", "con", "con",
              "dommage", "dommage", "police", "police", "agir"),
  c_morpho = c("adj_ind", "nom", "ono", "nom", "pro_per", "nom",
               "ono", "nom", "nom", "nom", "ver"),
  stringsAsFactors = FALSE
)

lexique_corrige <- harmoniser_categories_lexique_iramuteq3(lexique_brut)
groupes <- split(lexique_corrige$c_morpho, lexique_corrige$c_lemme)
stopifnot(all(vapply(groupes, function(x) length(unique(x)) == 1L, logical(1))))
stopifnot(identical(lexique_corrige$c_morpho[lexique_corrige$c_mot == "forces"], "adj_ind"))
stopifnot(identical(lexique_corrige$c_morpho[lexique_corrige$c_mot == "bravos"], "ono"))
stopifnot(identical(lexique_corrige$c_morpho[lexique_corrige$c_mot == "connes"], "pro_per"))
stopifnot(identical(lexique_corrige$c_morpho[lexique_corrige$c_mot == "dommages"], "ono"))
stopifnot(identical(lexique_corrige$c_morpho[lexique_corrige$c_mot == "policiers"], "nom"))

correction <- attr(lexique_corrige, "harmonisation_morpho_iramuteq3")
stopifnot(correction$lemmes == 4L)
stopifnot(correction$formes == 4L)

# Le chargement normal corrige également la matrice active et trie les
# colonnes par fréquence décroissante, comme make_actives_nb de corpus.py.
charger_lexique <- function(repo_root, source_dictionnaire = "lexique_fr") {
  lexique_corrige
}
corpus <- quanteda::corpus(data.frame(
  doc_id = c("segment_1", "segment_2"),
  text = c(
    "forces bravos connes dommages police police police agir",
    "force bravo con dommage police agir"
  ),
  stringsAsFactors = FALSE
))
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
  morpho_conserver_hors_lexique = FALSE,
  retirer_stopwords = FALSE,
  min_docfreq = 1L
)
pipeline <- preparer_pipeline_chd(corpus, config)
stopifnot(identical(quanteda::featnames(pipeline$dfm_obj), c("police", "agir")))
stopifnot(!any(c("force", "bravo", "con", "dommage") %in%
              quanteda::featnames(pipeline$dfm_obj)))

# L'utilisateur garde le droit de sélectionner explicitement une catégorie
# normalement supplémentaire : le choix dans l'interface reste prioritaire.
config$pos_lexique_a_conserver <- c("NOM", "VER", "ADJ_IND")
pipeline_actives_exp <- preparer_pipeline_chd(corpus, config)
stopifnot("force" %in% quanteda::featnames(pipeline_actives_exp$dfm_obj))

cat("Harmonisation du lexique et ordre historique des colonnes : OK\n")
