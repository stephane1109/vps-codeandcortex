# La désactivation du filtre doit laisser les modalités visibles
# sans modifier les calculs des p-values ou les axes factoriels.

source(file.path("iramuteqlite", "afc_iramuteq.R"))

modalites <- data.frame(
  Modalite = c("oui", "non", "indetermine"),
  frequency = c(30L, 20L, 10L),
  p_value = c(0.001, 0.25, 0.99),
  stringsAsFactors = FALSE
)
avec_filtre <- .filtrer_modalites_significatives_pour_trace(modalites, 0.05)
sans_filtre <- .filtrer_modalites_significatives_pour_trace(modalites, 1)
stopifnot(identical(avec_filtre$Modalite, "oui"))
stopifnot(identical(sans_filtre$Modalite, modalites$Modalite))
stopifnot(identical(.resoudre_seuil_significativite_modalites_trace(1), 1))
stopifnot(identical(.resoudre_seuil_significativite_modalites_trace(0.05), 0.05))
cat("Affichage AFC variables étoilées : filtre facultatif conforme.\n")
