# Vérifier la priorité des homographes et les substitutions historiques d'IRaMuTeQ 3.0.
# Exécution depuis applications/iramuteq-lab-lab :
# Rscript tests/test_expressions_fr_substitutions_historiques.R

source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))
source(file.path("backend", "r", "methodeAho.R"))
log_info <- function(...) invisible(NULL)

# La dernière entrée du dictionnaire original doit être conservée.
expressions <- charger_expressions(getwd(), "lexique_fr")
stopifnot(nrow(expressions) == 4572L)
stopifnot(identical(basename(attr(expressions, "source_file")), "expression_fr.txt"))
stopifnot(identical(expressions$dic_norm[expressions$dic_mot == "court-circuits"], "court_circuits"))

# Les sorties attendues sont obtenues avec le code Python original :
# sorted(expressions.keys(), reverse=True), puis txt.replace(...).
textes <- c(
  "les court-circuits sont documentés.",
  "un raisonnement a fortiori sera utile.",
  "xxa fortioriyy",
  "des états-majors ont parlé.",
  "cette décision est prise à leur encontre.",
  "en situation in utero et autres cas.",
  "anti-nucléaires et néo-fascistes"
)
attendu <- c(
  "les court_circuits sont documentés.",
  "un raisonnement a_fortiori sera utile.",
  "xxa_fortioriyy",
  "des état_major ont parlé.",
  "cette décision est prise à_leur_encontre.",
  "en situation in_utero et autres cas.",
  "anti_nucléaire et néo_fasciste"
)

resultat_classique <- appliquer_dictionnaire_expressions(
  textes, expressions, traitement_historique = TRUE
)
stopifnot(identical(resultat_classique$textes, attendu))
stopifnot(identical(resultat_classique$n_patterns, 4572L))
stopifnot(identical(resultat_classique$n_occurrences, 8L))

# Le tri lexicographique se distingue ici du tri par longueur.
# « beta gamma » est traité avant « alpha beta », malgré la position des lignes.
expressions_croisees <- data.frame(
  dic_mot = c("alpha beta", "beta gamma"),
  dic_norm = c("premier", "second"),
  stringsAsFactors = FALSE
)
ordre_historique <- appliquer_dictionnaire_expressions(
  "alpha beta gamma", expressions_croisees, traitement_historique = TRUE
)
stopifnot(identical(ordre_historique$textes, "alpha second"))
ordre_initial <- appliquer_dictionnaire_expressions(
  "alpha beta gamma", expressions_croisees, traitement_historique = FALSE
)
stopifnot(identical(ordre_initial$textes, "premier gamma"))

# Les substitutions littérales peuvent s'appliquer à l'intérieur d'un mot.
expression_test <- data.frame(
  dic_mot = "a fortiori", dic_norm = "a_fortiori", stringsAsFactors = FALSE
)
stopifnot(identical(
  appliquer_dictionnaire_expressions("xxa fortioriyy", expression_test, TRUE)$textes,
  "xxa_fortioriyy"
))
stopifnot(identical(
  appliquer_dictionnaire_expressions("xxa fortioriyy", expression_test, FALSE)$textes,
  "xxa fortioriyy"
))

# Les deux options de calcul des expressions doivent conduire aux mêmes sorties.
if (requireNamespace("jsonlite", quietly = TRUE) && nzchar(Sys.which("python3"))) {
  resultat_aho <- appliquer_dictionnaire_expressions_aho(
    textes = textes,
    expressions_df = expressions,
    script_python = file.path("backend", "r", "methodeAho.py"),
    appliquer_natif = function(textes, expressions_df) {
      appliquer_dictionnaire_expressions(textes, expressions_df, traitement_historique = TRUE)
    },
    traitement_historique = TRUE
  )
  stopifnot(identical(resultat_aho$textes, resultat_classique$textes))
  stopifnot(identical(resultat_aho$n_patterns, resultat_classique$n_patterns))
  stopifnot(identical(resultat_aho$n_occurrences, resultat_classique$n_occurrences))
}
cat("Substitutions historiques des expressions françaises : tests terminés.\n")
