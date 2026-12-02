#!/usr/bin/env Rscript
# Vérifier les catégories grammaticales et les effectifs des formes associées.
# Lancer depuis la racine du projet : Rscript tests/test_formes_associees_categories.R

if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Le package jsonlite est requis pour ce test.")
}

dossier <- tempfile("test-formes-associees-")
dir.create(dossier)
on.exit(unlink(dossier, recursive = TRUE), add = TRUE)

chemin_csv <- file.path(dossier, "formes_associees_par_classe.csv")
tableau <- data.frame(
  classe = c("1", "1", "2"),
  lemme = c("casser", "casser", "casser"),
  forme = c("casser", "casse", "casser"),
  categorie_grammaticale = c("VER", "VER", "VER"),
  occurrences = c(168L, 68L, 95L),
  stringsAsFactors = FALSE
)

executer_action <- function() {
  chemin_script <- normalizePath(
    file.path("backend", "r", "actions.R"), mustWork = TRUE
  )
  sortie <- suppressWarnings(system2(
    file.path(R.home("bin"), "Rscript"),
    args = c(
      "--vanilla", shQuote(chemin_script),
      "--output-dir", shQuote(dossier),
      "--action", "formes-associees",
      "--term", "casser",
      "--class", "1"
    ),
    stdout = TRUE, stderr = TRUE
  ))
  statut <- attr(sortie, "status")
  if (!is.null(statut) && statut != 0L) {
    stop(paste(sortie, collapse = "\n"))
  }
  jsonlite::fromJSON(paste(sortie, collapse = "\n"), simplifyVector = FALSE)
}

utils::write.csv(tableau, chemin_csv, row.names = FALSE, fileEncoding = "UTF-8")
resultat <- executer_action()
stopifnot(
  isTRUE(resultat$success),
  identical(resultat$action, "formes-associees"),
  identical(as.integer(resultat$payload$totalClasse), 236L),
  identical(as.integer(resultat$payload$totalClasses), 331L)
)

par_forme <- setNames(resultat$payload$formes,
                      vapply(resultat$payload$formes, function(x) x$forme, character(1)))
stopifnot(
  identical(par_forme$casser$categorie, "VER"),
  identical(par_forme$casse$categorie, "VER"),
  identical(as.integer(par_forme$casser$classe), 168L),
  identical(as.integer(par_forme$casser$total), 263L)
)

# Vérifier la compatibilité avec un export antérieur sans colonne grammaticale.
tableau$categorie_grammaticale <- NULL
utils::write.csv(tableau, chemin_csv, row.names = FALSE, fileEncoding = "UTF-8")
resultat_ancien <- executer_action()
par_forme_ancien <- setNames(
  resultat_ancien$payload$formes,
  vapply(resultat_ancien$payload$formes, function(x) x$forme, character(1))
)
stopifnot(
  isTRUE(resultat_ancien$success),
  identical(as.integer(resultat_ancien$payload$totalClasse), 236L),
  identical(as.integer(resultat_ancien$payload$totalClasses), 331L),
  nzchar(as.character(par_forme_ancien$casser$categorie))
)

cat("Test formes associées : catégories grammaticales et ancien export OK\n")
