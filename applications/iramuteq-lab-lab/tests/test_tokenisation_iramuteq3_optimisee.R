# Tests de concordance de la tokenisation IRaMuTeQ 3.0 optimisée.
# Aucun réglage du découpage, des poids de ponctuation ou de la CHD ne change.

source(file.path("backend", "r", "pipeline_corpus.R"))

reference_tokenisation <- function(texte) {
  mots <- strsplit(trimws(texte), "[[:space:]]+", perl = TRUE)[[1L]]
  mots[nzchar(mots)]
}

cas <- c(
  "",
  " ",
  " \\t\\n ",
  "un deux trois",
  "   mot   mot   ",
  "texte\\nautre\\ttexte   encore",
  "l'auteur aujourd'hui manifestation",
  "été çà œuf 123 £$£ : ; . ! ?",
  paste0(rep("ab", 140L), collapse = ""),
  paste(rep(c("mot", "police", "manifestation", "£$£", ";"), 220L), collapse = " ")
)

for (texte in cas) {
  attendu <- reference_tokenisation(texte)
  for (taille in c(2L, 3L, 5L, 13L, 64L, 65536L)) {
    obtenu <- .tokeniser_espaces_iramuteq3(texte, taille_bloc = taille)
    stopifnot(identical(obtenu, attendu))
  }
}

# Corpus artificiel long : franchissements multiples des frontières et cas
# d'un mot de taille supérieure au bloc.
long_mot <- paste(rep("accentué", 10000L), collapse = "")
long_texte <- paste0(
  "     ",
  paste(rep(c("police", "manifestation", "égalité", "!", ",", "article"), 22000L), collapse = " "),
  " ",
  long_mot,
  "     fin. "
)
attendu <- reference_tokenisation(long_texte)
stopifnot(length(attendu) > 100000L)
for (taille in c(127L, 4096L, 65536L)) {
  obtenu <- .tokeniser_espaces_iramuteq3(long_texte, taille_bloc = taille)
  stopifnot(identical(obtenu, attendu))
}

# Contrôle de bout en bout avec le mode de segmentation existant.
if (requireNamespace("quanteda", quietly = TRUE)) {
  corp <- quanteda::corpus(
    data.frame(doc_id = "doc_1", text = long_texte, stringsAsFactors = FALSE),
    text_field = "text"
  )
  segments_attendus <- .segmenter_iramuteq_3(attendu, taille_segment = 40L)
  segments_obtenus <- split_segments(
    corp,
    segment_size = 40L,
    mode_segmentation = "iramuteq_3",
    remove_punct = FALSE,
    remove_numbers = FALSE
  )
  stopifnot(identical(unname(as.character(segments_obtenus)), segments_attendus))
}

cat("Tokenisation optimisée : mêmes mots et mêmes segments qu'avant.\n")
