# Vérifier la distinction entre nettoyage par caractères autorisés et
# suppression facultative de la ponctuation dans la configuration IRaMuTeQ.

source(file.path("iramuteqlite", "nettoyage_iramuteq.R"))

texte <- "Bonjour, monde! L'auteur-est ici? Mot_mot; 123. Test@#"
resultat <- appliquer_nettoyage_iramuteq(
  textes = texte,
  activer_nettoyage = TRUE,
  remplacer_tirets_espaces = FALSE,
  supprimer_apostrophes = FALSE
)
stopifnot(identical(
  resultat,
  "bonjour, monde! l'auteur-est ici? mot_mot; 123. test"
))
stopifnot(grepl("l'auteur-est", resultat, fixed = TRUE))
stopifnot(grepl("ici?", resultat, fixed = TRUE))
stopifnot(!grepl("@", resultat, fixed = TRUE))
stopifnot(!grepl("#", resultat, fixed = TRUE))

# Le remplacement des tirets, distinct de la liste des caractères autorisés,
# reste disponible lorsqu'il est explicitement sélectionné.
avec_tirets_remplaces <- appliquer_nettoyage_iramuteq(
  textes = texte,
  activer_nettoyage = TRUE,
  remplacer_tirets_espaces = TRUE,
  supprimer_apostrophes = FALSE
)
stopifnot(grepl("l'auteur est", avec_tirets_remplaces, fixed = TRUE))
stopifnot(grepl("bonjour,", avec_tirets_remplaces, fixed = TRUE))

cat("Nettoyage : ponctuation et tiret autorisés par le masque.\n")
