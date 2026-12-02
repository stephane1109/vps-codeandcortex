#!/usr/bin/env Rscript
# Vérifier la restitution des conjugaisons et la recherche sur les lemmes.
# Exécution depuis la racine du projet :
# Rscript tests/test_conservation_segments_sources.R

if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Le package jsonlite est requis.")
}

dossier <- tempfile("segments-sources-chd-")
dir.create(dossier)
dir.create(file.path(dossier, ".internal"))
on.exit(unlink(dossier, recursive = TRUE), add = TRUE)

tableau <- data.frame(
  segment_id = c("doc_1_seg1", "doc_1_seg2", "doc_2_seg1"),
  document_source = c("doc_1", "doc_1", "doc_2"),
  classe = c("1", "2", "1"),
  texte_avant_lemmatisation = c(
    "Je ne suis pas sûr qu il ait cassé et détruit .",
    "Ils ne cassent rien dans cette manifestation .",
    "Ce manifestant aurait cassé une vitre ."
  ),
  texte_analyse = c(
    "je ne être pas sûr qu il avoir casser et détruire .",
    "il ne casser rien dans cette manifestation .",
    "ce manifestant avoir casser une vitre ."
  ),
  stringsAsFactors = FALSE
)
saveRDS(tableau, file.path(dossier, ".internal", "segments_sources_chd.rds"))
utils::write.csv(data.frame(
  classe = c("1", "1", "2"),
  lemme = c("casser", "casser", "casser"),
  forme = c("cassé", "casser", "cassent"),
  occurrences = c(2L, 1L, 1L)
), file.path(dossier, "formes_associees_par_classe.csv"), row.names = FALSE)

fichier_script <- normalizePath(file.path("backend", "r", "actions.R"),
                                mustWork = TRUE)
executer <- function(action, classe = NULL) {
  arguments <- c(
    "--vanilla", shQuote(fichier_script),
    "--output-dir", shQuote(dossier),
    "--action", action,
    "--term", "casser"
  )
  if (!is.null(classe)) arguments <- c(arguments, "--class", classe)
  resultat <- suppressWarnings(system2(
    file.path(R.home("bin"), "Rscript"),
    args = arguments, stdout = TRUE, stderr = TRUE
  ))
  statut <- attr(resultat, "status")
  if (!is.null(statut) && statut != 0L) {
    stop(paste(resultat, collapse = "\n"))
  }
  jsonlite::fromJSON(paste(resultat, collapse = "\n"), simplifyVector = FALSE)
}

resultat_classe <- executer("segments-class", "1")
stopifnot(
  isTRUE(resultat_classe$success),
  isTRUE(resultat_classe$payload$texteAvantLemmatisation),
  identical(as.integer(resultat_classe$payload$count), 2L),
  grepl("ait cassé et détruit", resultat_classe$payload$segments[[1]], fixed = TRUE),
  grepl("avoir casser et détruire",
        resultat_classe$payload$details[[1]]$texteAnalyse, fixed = TRUE),
  identical(resultat_classe$payload$details[[1]]$sourceDocument, "doc_1"),
  "cassé" %in% unlist(resultat_classe$payload$formesAssociees)
)

resultat_toutes <- executer("segments-all-classes")
stopifnot(
  isTRUE(resultat_toutes$success),
  identical(as.integer(resultat_toutes$payload$totalSegments), 3L),
  identical(as.integer(resultat_toutes$payload$totalClasses), 2L)
)

# L'archive exportée conserve le CSV même si l'index RDS est absent.
utils::write.csv(tableau, file.path(dossier, "correspondance_segments_chd.csv"),
                 row.names = FALSE, fileEncoding = "UTF-8")
unlink(file.path(dossier, ".internal", "segments_sources_chd.rds"))
resultat_archive <- executer("segments-class", "1")
stopifnot(
  isTRUE(resultat_archive$success),
  isTRUE(resultat_archive$payload$texteAvantLemmatisation),
  grepl("ait cassé et détruit", resultat_archive$payload$segments[[1]], fixed = TRUE)
)

# Les résultats d'anciennes analyses restent consultables après déploiement.
unlink(file.path(dossier, "correspondance_segments_chd.csv"))
writeLines(c(
  "Classe 1:", "je ne être pas sûr qu il avoir casser .", "",
  "Classe 2:", "il casser rien .", ""
), file.path(dossier, "segments_par_classe.txt"), useBytes = TRUE)
resultat_ancien <- executer("segments-class", "1")
stopifnot(
  isTRUE(resultat_ancien$success),
  identical(resultat_ancien$payload$texteAvantLemmatisation, FALSE),
  identical(as.integer(resultat_ancien$payload$count), 1L)
)

cat("Test segments : formes fléchies, recherche lexicale et compatibilité OK\n")
