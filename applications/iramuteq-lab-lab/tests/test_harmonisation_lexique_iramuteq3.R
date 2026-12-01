# Vérifier l'usage du dictionnaire TXT original d'IRaMuTeQ.
# Ce test remplace l'ancien contrôle de l'harmonisation du CSV :
# aucune catégorie du dictionnaire historique ne doit être réattribuée.

source(file.path("backend", "r", "pipeline_utilitaires.R"))
source(file.path("iramuteqlite", "nettoyage_iramuteq.R"))
source(file.path("backend", "r", "pipeline_corpus.R"))
source(file.path("backend", "r", "pipeline_pretraitement.R"))

repertoire_racine <- getwd()
chemin_lexique <- file.path(repertoire_racine, "dictionnaires", "lexique_fr.txt")

stopifnot(file.exists(chemin_lexique))
stopifnot(identical(infos_dictionnaire("lexique_fr")$fichier, "lexique_fr.txt"))
stopifnot(identical(infos_dictionnaire("lexique_fr")$format, "tsv_iramuteq3"))

# Le fichier original possède dix champs tabulés ; seules les trois
# premières colonnes sont utilisées dans la matrice lexicale.
premiere_ligne <- readLines(chemin_lexique, n = 1L, encoding = "UTF-8")
stopifnot(length(strsplit(premiere_ligne, "\t", fixed = TRUE)[[1L]]) == 10L)

lexique_brut <- lire_lexique_fr_original_iramuteq3(chemin_lexique)
lexique <- charger_lexique(repertoire_racine, "lexique_fr")
stopifnot(nrow(lexique_brut) == 124719L)
stopifnot(nrow(lexique) == nrow(lexique_brut))
stopifnot(identical(names(lexique), c("c_mot", "c_lemme", "c_morpho")))
stopifnot(!anyDuplicated(lexique$c_mot))
stopifnot(!anyNA(lexique$c_mot))
stopifnot(!anyNA(lexique$c_lemme))
stopifnot(!anyNA(lexique$c_morpho))
stopifnot(all(lexique$c_mot == lexique_brut$c_mot))
stopifnot(all(lexique$c_lemme == lexique_brut$c_lemme))
stopifnot(all(lexique$c_morpho == lexique_brut$c_morpho))

# Les catégories qui divergeaient dans l'ancien CSV sont inchangées.
categorie_d_une_forme <- function(forme) {
  indice <- match(forme, lexique$c_mot)
  stopifnot(!is.na(indice))
  unname(lexique$c_morpho[[indice]])
}
stopifnot(identical(categorie_d_une_forme("force"), "adj_ind"))
stopifnot(identical(categorie_d_une_forme("forces"), "adj_ind"))
stopifnot(identical(categorie_d_une_forme("bravo"), "ono"))
stopifnot(identical(categorie_d_une_forme("bravos"), "ono"))
stopifnot(identical(categorie_d_une_forme("connes"), "pro_per"))
stopifnot(identical(categorie_d_une_forme("dommages"), "ono"))
stopifnot(identical(categorie_d_une_forme("alertes"), "ono"))

# Les autres langues conservent leurs formats précédents.
stopifnot(identical(infos_dictionnaire("lexique_en")$fichier, "lexique_en.txt"))
stopifnot(identical(infos_dictionnaire("lexique_sp")$fichier, "lexique_sp.txt"))
stopifnot(identical(infos_dictionnaire("lexique_it")$fichier, "lexique_it.txt"))

cat("Dictionnaire TXT IRaMuTeQ : chargement original et catégories préservées.\n")
