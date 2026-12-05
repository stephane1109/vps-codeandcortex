# Vérification de l'arbre complet et des feuilles notées 0.
source(file.path("iramuteqlite", "arbre_divisions_chd.R"))

filiations <- vector("list", 11L)
filiations[[1L]] <- c(2L, 3L)
filiations[[2L]] <- c(4L, 5L)
filiations[[3L]] <- c(6L, 7L)
filiations[[6L]] <- c(8L, 9L)
filiations[[9L]] <- c(10L, 11L)

objet <- list(list_fille = filiations)
arbre <- preparer_arbre_divisions_chd(objet, c(4L, 5L, 8L, 9L))
stopifnot(nrow(arbre$aretes) == 10L)
stopifnot(setequal(arbre$feuilles, c(4L, 5L, 7L, 8L, 10L, 11L)))
stopifnot(identical(as.integer(arbre$etiquettes[["7"]]), 0L))
stopifnot(identical(as.integer(arbre$etiquettes[["10"]]), 4L))
stopifnot(identical(as.integer(arbre$etiquettes[["11"]]), 4L))
stopifnot(identical(as.integer(arbre$etiquettes[["4"]]), 1L))
stopifnot(identical(as.integer(arbre$etiquettes[["5"]]), 2L))
stopifnot(identical(as.integer(arbre$etiquettes[["8"]]), 3L))

# Le tracé doit fonctionner sur des périphériques raster et vectoriels.
fichier_png <- tempfile(fileext = ".png")
fichier_svg <- tempfile(fileext = ".svg")
grDevices::png(fichier_png, width = 1200, height = 750, res = 120)
tracer_arbre_divisions_chd(objet, c(4L, 5L, 8L, 9L), arbre)
grDevices::dev.off()
grDevices::svg(fichier_svg, width = 12, height = 7.5)
tracer_arbre_divisions_chd(objet, c(4L, 5L, 8L, 9L), arbre)
grDevices::dev.off()
stopifnot(file.exists(fichier_png), file.info(fichier_png)$size > 0L)
stopifnot(file.exists(fichier_svg), file.info(fichier_svg)$size > 0L)
unlink(c(fichier_png, fichier_svg))

cat("Arbre complet CHD et exports PNG/SVG : OK\n")


# Voie de production indépendante à partir des neuf divisions exportées.
diagnostics_test <- data.frame(
  phase = seq_len(5L),
  noeud_parent = c(1L, 2L, 3L, 6L, 9L),
  noeud_gauche = c(2L, 4L, 6L, 8L, 10L),
  noeud_droit = c(3L, 5L, 7L, 9L, 11L)
)
arbre_diagnostic <- preparer_arbre_divisions_depuis_diagnostics(
  diagnostics_test, c(4L, 5L, 8L, 9L)
)
stopifnot(nrow(arbre_diagnostic$aretes) == 10L)
stopifnot(setequal(arbre_diagnostic$feuilles, c(4L, 5L, 7L, 8L, 10L, 11L)))
stopifnot(identical(as.integer(arbre_diagnostic$etiquettes[["7"]]), 0L))
stopifnot(identical(as.integer(arbre_diagnostic$etiquettes[["10"]]), 4L))
fichier_png_diagnostic <- tempfile(fileext = ".png")
grDevices::png(fichier_png_diagnostic, width = 1200, height = 750, res = 120)
tracer_arbre_divisions_depuis_diagnostics(arbre_diagnostic)
grDevices::dev.off()
stopifnot(file.exists(fichier_png_diagnostic),
          file.info(fichier_png_diagnostic)$size > 0L)
unlink(fichier_png_diagnostic)

# Régression : une feuille sans ancêtre dans les terminales atteint la racine.
# Le parent de la racine est absent du vecteur nommé, sans erreur d'indexation.
arbre_sans_classe <- preparer_arbre_divisions_chd(objet, c(4L, 5L))
stopifnot(identical(as.integer(arbre_sans_classe$etiquettes[["7"]]), 0L))
stopifnot(identical(as.integer(arbre_sans_classe$etiquettes[["8"]]), 0L))
stopifnot(identical(as.integer(arbre_sans_classe$etiquettes[["10"]]), 0L))

arbre_diagnostic_sans_classe <- preparer_arbre_divisions_depuis_diagnostics(
  diagnostics_test, c(4L, 5L)
)
stopifnot(identical(as.integer(arbre_diagnostic_sans_classe$etiquettes[["7"]]), 0L))
stopifnot(identical(as.integer(arbre_diagnostic_sans_classe$etiquettes[["8"]]), 0L))
stopifnot(identical(as.integer(arbre_diagnostic_sans_classe$etiquettes[["10"]]), 0L))

cat("Feuilles CHD non retenues : ascension jusqu'à la racine sans erreur.\n")

# Les classes terminales ne doivent pas être répétées sur leurs descendants.
stopifnot(identical(as.integer(arbre$classes_terminales[["9"]]), 4L))
stopifnot(identical(as.integer(arbre_diagnostic$classes_terminales[["9"]]), 4L))
stopifnot(length(arbre$classes_terminales) == 4L)
stopifnot(length(arbre_diagnostic$classes_terminales) == 4L)
cat("Étiquetage des noeuds terminaux CHD : OK\n")

# Les classes retenues et les feuilles notées 0 ont la même abscisse.
# Les deux chemins de production dessinent le même alignement, y compris
# lorsqu'une classe terminale correspond à un noeud interne.
verifier_alignement_etiquettes <- function(donnees) {
  profondeur_max <- max(donnees$profondeurs)
  x_etiquette <- profondeur_max + 0.20
  stopifnot(is.finite(x_etiquette))
  stopifnot(x_etiquette > profondeur_max)
  stopifnot(length(donnees$classes_terminales) > 0L)
  stopifnot(any(donnees$etiquettes == 0L))
  stopifnot(all(
    as.character(names(donnees$classes_terminales)) %in%
      names(donnees$profondeurs)
  ))
  # La même abscisse est transmise à la fonction pour toutes les étiquettes.
  fichier_test <- tempfile(fileext = ".pdf")
  grDevices::pdf(fichier_test)
  graphics::plot.new()
  graphics::plot.window(
    xlim = c(-0.3, x_etiquette + 0.60),
    ylim = c(length(donnees$feuilles) + 0.6, 0.4)
  )
  tracer_etiquettes_terminaux_arbre_chd(donnees, x_etiquette = x_etiquette)
  grDevices::dev.off()
  stopifnot(file.exists(fichier_test))
  unlink(fichier_test)
}
verifier_alignement_etiquettes(arbre)
verifier_alignement_etiquettes(arbre_diagnostic)

# Contrôler les traits : les chiffres seuls ne suffisent pas à aligner l'arbre.
# Les noeuds internes retenus comme classes sont prolongés eux aussi.
verifier_prolongements_terminaux <- function(donnees) {
  x_etiquette <- max(donnees$profondeurs) + 0.20
  prolongements <- calculer_prolongements_terminaux_arbre_chd(
    donnees, x_etiquette = x_etiquette
  )
  nb_zero <- sum(as.integer(donnees$etiquettes) == 0L)
  stopifnot(nrow(prolongements) ==
              length(donnees$classes_terminales) + nb_zero)
  stopifnot(all(prolongements$x_fin == x_etiquette - 0.08))
  stopifnot(all(prolongements$x_debut < prolongements$x_fin))
  stopifnot(all(prolongements$ordonnee ==
                as.numeric(donnees$ordonnees[prolongements$noeud])))
  stopifnot(setequal(
    prolongements$noeud[prolongements$type == "classe"],
    names(donnees$classes_terminales)
  ))
  stopifnot(setequal(
    prolongements$noeud[prolongements$type == "zero"],
    names(donnees$etiquettes)[donnees$etiquettes == 0L]
  ))
  stopifnot("9" %in% prolongements$noeud[prolongements$type == "classe"])
}
verifier_prolongements_terminaux(arbre)
verifier_prolongements_terminaux(arbre_diagnostic)
cat("Branches CHD reliées aux étiquettes terminales : OK\\n")
cat("Alignement commun des classes et des feuilles 0 : OK\\n")
