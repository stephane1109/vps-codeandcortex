# Vérifier l'équivalence de la présélection Aho-Corasick et de la
# substitution classique pour les expressions et les documents représentatifs.
# Les deux méthodes doivent produire les mêmes textes et les mêmes effectifs.

if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Le package R jsonlite est requis.")
}
if (!nzchar(Sys.which("python3"))) {
  stop("Python 3 est requis pour tester la présélection Aho-Corasick.")
}

source(file.path("backend", "r", "pipeline_pretraitement.R"))
source(file.path("backend", "r", "methodeAho.R"))
log_info <- function(...) invisible(NULL)

dictionnaire <- data.frame(
  dic_mot = c(
    "police nationale",
    "police", "policier", "côte d'azur", "oeuvre",
    "manifestations", "manifestation", "réseaux sociaux",
    "réseau social", "reconnaissance", "reconnaître", "extrême droite",
    "motif (test)", "vidéo", "surlignage"
  ),
  dic_norm = c(
    "police_nationale",
    "police", "policier", "cote_azur", "oeuvre",
    "manifestation", "manifestation", "reseau_social",
    "reseau_social", "reconnaissance", "reconnaitre", "extreme_droite",
    "motif_test", "video", "surlignage"
  ),
  stringsAsFactors = FALSE
)
textes <- c(
  "La POLICE NATIONALE intervient avec la police.",
  "La Côte d'Azur et la côte d'azur.",
  "Une œuvre, une oeuvre et une ŒUVRE.",
  "Les manifestations sur les réseaux sociaux.",
  "Un policier reconnaît une reconnaissance.",
  "L'extrême droite. Motif (test).",
  "Aucune expression particulière ici.",
  "Les vidéos et la vidéo et le surlignage."
)
textes <- rep(textes, 3L)

res_classique <- appliquer_dictionnaire_expressions(
  textes, dictionnaire
)
res_aho <- appliquer_dictionnaire_expressions_aho(
  textes = textes,
  expressions_df = dictionnaire,
  script_python = file.path("backend", "r", "methodeAho.py"),
  appliquer_natif = appliquer_dictionnaire_expressions
)
stopifnot(identical(res_aho$textes, res_classique$textes))
stopifnot(identical(res_aho$n_patterns, res_classique$n_patterns))
stopifnot(identical(res_aho$n_occurrences, res_classique$n_occurrences))

cat("Aho-Corasick et classique : textes et effectifs concordants.\n")
