# Tests du placement classique AFC conforme à stopoverlap() d'IRaMuTeQ 3.0.
# Le moteur ggrepel et les coordonnées factorielle ne sont pas modifiés.
# Exécuter depuis la racine d'IRaMuTeQ-lab : Rscript tests/test_afc_stopoverlap_original.R

source(file.path("iramuteqlite", "afc_iramuteq.R"))

fichier_graphique <- tempfile("test_stopoverlap_", fileext = ".pdf")
grDevices::pdf(fichier_graphique, width = 8, height = 8)
plot(c(-1, 1), c(-1, 1), type = "n", xlab = "Axe 1", ylab = "Axe 2")

# Dans un nuage très dense, le premier mot (le plus grand) est prioritaire ;
# les mots impossibles à placer doivent être exclus sans chevauchement.
mots <- paste0("manifestation_et_reconnaissance_", seq_len(36L))
x <- rep(0, length(mots))
y <- rep(0, length(mots))
tailles <- c(2.2, rep(1.6, length(mots) - 1L))
resultat <- .placer_mots_stopoverlap_iramuteq(
  x, y, mots, tailles, angles_initiaux = rep(0, length(mots))
)

stopifnot(length(resultat$garder) == length(mots))
stopifnot(resultat$ordre[[1L]] == 1L)
stopifnot(isTRUE(resultat$garder[[1L]]))
stopifnot(any(!resultat$garder))
stopifnot(sum(resultat$garder) + nrow(resultat$non_traces) == length(mots))
stopifnot(all(is.na(resultat$x[!resultat$garder])))
stopifnot(all(is.na(resultat$y[!resultat$garder])))
stopifnot(identical(resultat$non_traces$Terme, mots[!resultat$garder]))

# Vérifier qu'aucune paire de rectangles affichés ne se chevauche.
visibles <- which(resultat$garder)
if (length(visibles) >= 2L) {
  for (k in seq_len(length(visibles) - 1L)) {
    for (j in seq.int(k + 1L, length(visibles))) {
      i1 <- visibles[[k]]
      i2 <- visibles[[j]]
      largeur1 <- strwidth(mots[[i1]], cex = tailles[[i1]], units = "user")
      hauteur1 <- strheight(mots[[i1]], cex = tailles[[i1]], units = "user")
      largeur2 <- strwidth(mots[[i2]], cex = tailles[[i2]], units = "user")
      hauteur2 <- strheight(mots[[i2]], cex = tailles[[i2]], units = "user")
      collision <- (
        resultat$x[[i1]] - largeur1 / 2 < resultat$x[[i2]] + largeur2 / 2 &&
        resultat$x[[i1]] + largeur1 / 2 > resultat$x[[i2]] - largeur2 / 2 &&
        resultat$y[[i1]] - hauteur1 / 2 < resultat$y[[i2]] + hauteur2 / 2 &&
        resultat$y[[i1]] + hauteur1 / 2 > resultat$y[[i2]] - hauteur2 / 2
      )
      stopifnot(!collision)
    }
  }
}

# L'absence de répulsion conserve tous les mots et ne modifie aucun axe.
stopifnot(identical(x, rep(0, length(mots))))
stopifnot(identical(y, rep(0, length(mots))))

# Cas de base : deux mots éloignés ne doivent pas être déplacés.
simples <- .placer_mots_stopoverlap_iramuteq(
  c(-0.9, 0.9), c(-0.9, 0.9),
  c("police", "justice"), c(0.8, 0.8),
  angles_initiaux = c(0, 0)
)
stopifnot(all(simples$garder))
stopifnot(identical(simples$x, c(-0.9, 0.9)))
stopifnot(identical(simples$y, c(-0.9, 0.9)))

grDevices::dev.off()
unlink(fichier_graphique)
cat("AFC stopoverlap : placement prioritaire et exclusion sans collision vérifiés.\n")
