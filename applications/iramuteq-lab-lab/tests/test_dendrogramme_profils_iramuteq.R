# Contrôle de la disposition des profils et de l'ordre des classes.
source(file.path("iramuteqlite", "dendrogramme_profils_iramuteq.R"))

fils <- vector("list", 11L)
fils[[1L]] <- c(2L, 3L)
fils[[2L]] <- c(4L, 5L)
fils[[3L]] <- c(6L, 7L)
fils[[6L]] <- c(8L, 9L)
fils[[9L]] <- c(10L, 11L)

stats <- data.frame(
  Classe = c(1L, 1L, 1L, 2L, 2L, 3L, 4L, 4L),
  Terme = c("police", "policier", "absent", "justice", "manifestation",
            "reconnaissance", "liberte", "citoyen"),
  chi2 = c(98, 21, -6, 73, 31, 54, 41, 12),
  stringsAsFactors = FALSE
)
obj <- list(list_fille = fils)
ter <- c(4L, 5L, 8L, 9L)
classes <- rep(c(1L, 2L, 3L, 4L, 0L), times = c(21, 35, 27, 16, 1))

donnees <- preparer_dendrogramme_profils_iramuteq(obj, ter, classes, stats)
stopifnot(identical(donnees$ordre_terminales, ter))
stopifnot(identical(donnees$ordre_classes, 1:4))
stopifnot(nrow(donnees$aretes) == 7L)
stopifnot(abs(sum(donnees$pourcentages) - 100) < 1e-8)
stopifnot(!("absent" %in% donnees$mots_par_classe[["1"]]$Terme))
stopifnot(identical(as.character(donnees$mots_par_classe[["1"]]$Terme),
                    c("police", "policier")))

# Vérifier deux formats produits par le même graphique.
p_png <- tempfile(fileext = ".png")
p_svg <- tempfile(fileext = ".svg")
grDevices::png(p_png, width = 1800, height = 1800, res = 140)
tracer_dendrogramme_profils_iramuteq(obj, ter, classes, stats, donnees = donnees)
grDevices::dev.off()
grDevices::svg(p_svg, width = 12.8, height = 12.8)
tracer_dendrogramme_profils_iramuteq(obj, ter, classes, stats, donnees = donnees)
grDevices::dev.off()
stopifnot(file.exists(p_png), file.info(p_png)$size > 0)
stopifnot(file.exists(p_svg), file.info(p_svg)$size > 0)
unlink(c(p_png, p_svg))
cat("Dendrogramme lexical IRaMuTeQ : disposition et exports OK\n")
