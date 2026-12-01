# Tests de concordance du concordancier optimisé.
# Vérifier le surlignage, les variantes du lexique et le contenu du HTML.

source(file.path("iramuteqlite", "concordancier-iramuteq.R"))

ancienne_expansion <- function(termes, lexique_fr_df) {
  termes <- expandir_variantes_termes(termes)
  if (!length(termes)) return(character(0))
  if (is.null(lexique_fr_df) || !is.data.frame(lexique_fr_df) || nrow(lexique_fr_df) == 0L) {
    return(termes)
  }
  colonnes_requises <- c("c_mot", "c_lemme")
  if (!all(colonnes_requises %in% names(lexique_fr_df))) return(termes)
  lex <- lexique_fr_df[, colonnes_requises, drop = FALSE]
  lex$c_mot <- trimws(as.character(lex$c_mot))
  lex$c_lemme <- trimws(as.character(lex$c_lemme))
  idx_ok <- nzchar(lex$c_mot) & nzchar(lex$c_lemme)
  lex <- lex[idx_ok, , drop = FALSE]
  if (!nrow(lex)) return(termes)
  key_lemme <- .normaliser_cle_terme_concordancier(lex$c_lemme)
  key_mot <- .normaliser_cle_terme_concordancier(lex$c_mot)
  map_lemme_to_mot <- split(lex$c_mot[nzchar(key_lemme)], key_lemme[nzchar(key_lemme)])
  map_mot_to_lemme <- split(lex$c_lemme[nzchar(key_mot)], key_mot[nzchar(key_mot)])
  keys <- unique(.normaliser_cle_terme_concordancier(termes))
  keys <- keys[nzchar(keys)]
  formes <- unlist(map_lemme_to_mot[keys], use.names = FALSE)
  lemmes <- unlist(map_mot_to_lemme[keys], use.names = FALSE)
  expandir_variantes_termes(unique(c(termes, formes, lemmes)))
}

ancien_surlignage <- function(textes, motifs, prefix = "<span class='highlight'>", suffix = "</span>") {
  textes <- as.character(textes)
  if (!length(textes) || !length(motifs)) return(textes)
  out <- textes
  for (pat in motifs) {
    out <- vapply(out, function(txt) {
      tryCatch(
        gsub(pat, paste0(prefix, "\\1", suffix), txt, perl = TRUE),
        error = function(e) txt
      )
    }, character(1))
  }
  out
}

lexique <- data.frame(
  c_mot = c("police", "policiers", "manifestants", "manifestation", "émotions", "émotion", "reconnu"),
  c_lemme = c("police", "policier", "manifestant", "manifestation", "émotion", "émotion", "reconnaître"),
  stringsAsFactors = FALSE
)
index <- .construire_index_lexique_concordancier(lexique)
for (termes in list(
  c("policier", "émotion"),
  c("manifestant", "police", "reconnaître"),
  c("inconnu", "émotion"), character(0)
)) {
  attendu <- ancienne_expansion(termes, lexique)
  stopifnot(identical(expandir_termes_avec_lexique(termes, lexique), attendu))
  stopifnot(identical(expandir_termes_avec_lexique(termes, lexique, index), attendu))
}

textes <- c(
  "La police est présente.",
  "La police et les policiers.",
  "Émotions et manifestation publique.",
  "L'analyse de la reconnaissance.",
  "manifestation & <police>",
  "un segment sans les termes"
)
names(textes) <- paste0("segment_", seq_along(textes))
for (motifs in list(
  character(0), c("(?i)(police)"), c("(?i)(police)", "(?i)(manifestation)"),
  c("(?i)(émotion)", "(?i)(reconnaissance)", "(?i)(policier)"),
  c("(?i)(\\bpolice\\b)"),
  c("(")
)) {
  attendu <- ancien_surlignage(textes, motifs)
  obtenu <- surligner_vecteur_html_unicode(textes, motifs)
  stopifnot(identical(obtenu, attendu))
}
stopifnot(identical(
  surligner_vecteur_html_unicode(character(0), c("(?i)(police)")),
  character(0)
))
cat("Concordancier optimisé : index lexical et surlignage identiques.\n")
