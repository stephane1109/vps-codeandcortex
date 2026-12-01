# Tests AFC : trois termes significatifs maximum par classe,
# sélectionnés selon la plus grande distance aux axes (0, 0).
# À lancer depuis la racine : Rscript tests/test_afc_trois_termes_extremes.R

source(file.path("iramuteqlite", "afc_extremes.R"))

termes <- c("ordre", "justice", "police", "manifestation", "classe",
            "liberte", "egalite", "solidarite", "conflit", "discours")
coordonnees <- matrix(
  c(0.1, 0.2,
    0.3, 0.4,
    0.5, 0.6,
    0.7, 0.8,
    0.9, 1.0,
    -0.1, -0.2,
    -0.3, -0.4,
    -0.5, -0.6,
    -0.7, -0.8,
    -0.9, -1.0),
  byrow = TRUE, ncol = 2,
  dimnames = list(termes, c("Dim 1", "Dim 2"))
)
afc <- list(colcoord = coordonnees)

statistiques <- data.frame(
  Terme = termes,
  Classe = rep(1:2, each = 5),
  p = rep(0.001, 10),
  chi2 = seq(20, 11),
  stringsAsFactors = FALSE
)
selection <- selectionner_termes_extremes_afc(afc, statistiques)
stopifnot(nrow(selection) == 6L)
stopifnot(identical(table(selection$classe),
                    structure(c(3L, 3L), dim = 2L,
                              dimnames = list(c("Classe 1", "Classe 2")))))
stopifnot(identical(
  selection$terme[selection$classe == "Classe 1"],
  c("classe", "manifestation", "police")
))
stopifnot(identical(
  selection$terme[selection$classe == "Classe 2"],
  c("discours", "conflit", "solidarite")
))
stopifnot(all(is.finite(selection$distance_origine)))
stopifnot(all(selection$p_value <= 0.05))

# Une ancienne demande de cinq termes ne doit plus pouvoir en représenter cinq.
selection_ancienne <- selectionner_termes_extremes_afc(
  afc, statistiques, top_n = 5L
)
stopifnot(nrow(selection_ancienne) == 6L)

# Les termes non significatifs ne doivent jamais être retenus.
statistiques$p[5L] <- 0.5
selection_significative <- selectionner_termes_extremes_afc(
  afc, statistiques
)
stopifnot(!"classe" %in% selection_significative$terme)
stopifnot(all(table(selection_significative$classe) <= 3L))
cat("AFC extrêmes : trois termes maximum par classe, ordre factoriel vérifié.\n")
