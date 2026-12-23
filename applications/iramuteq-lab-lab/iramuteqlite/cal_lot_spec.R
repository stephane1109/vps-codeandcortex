# Calcul en lot sur la même matrice lexicale que le calcul individuel.
calculer_lot_specificites <- function(source, formes, variable, output_dir) {
  formes <- unique(trimws(as.character(formes)))
  formes <- formes[nzchar(formes)]
  if (!length(formes) || length(formes) > 200L) stop("Saisissez entre 1 et 200 formes.")
  table_complete <- table_lexicale_par_modalite(source, variable)
  presentes <- formes[formes %in% rownames(table_complete)]
  absentes <- setdiff(formes, presentes)
  dir.create(output_dir, recursive = TRUE, showWarnings = FALSE)
  resultats <- lapply(seq_along(presentes), function(i) {
    terme <- presentes[[i]]
    dossier <- file.path(output_dir, sprintf("%03d_%s", i, safe_specificites_slug(terme)))
    ecrire_resultats_specificites(source, terme, variable, "hypergeo", dossier,
                                  table_complete = table_complete, significatifs_seulement = TRUE)$result
  })
  retenues <- presentes[vapply(resultats, nrow, integer(1)) > 0L]
  if (length(resultats)) {
    ecrire_csv_utf8_specificites(do.call(rbind, resultats),
                                 file.path(output_dir, "specificites_lot.csv"))
  }
  ecrire_csv_utf8_specificites(data.frame(forme = formes,
    statut = ifelse(formes %in% retenues, "significative", ifelse(formes %in% presentes, "non significative", "absente de la matrice"))),
    file.path(output_dir, "formes_demandees.csv"))
  list(n_calculees = length(retenues), n_absentes = length(absentes),
       absentes = as.list(absentes), variable = variable, seuil = 0.05)
}
