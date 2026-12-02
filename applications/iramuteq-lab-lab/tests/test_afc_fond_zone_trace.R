# Vérifier le fond gris dans la zone de tracé, et non uniquement dans les marges.
# À exécuter depuis la racine applications/iramuteq-lab-lab.

chemin_runner <- file.path("backend", "r", "run_iramuteq_batch.R")
lignes <- readLines(chemin_runner, warn = FALSE, encoding = "UTF-8")
code <- paste(lignes, collapse = "\n")
fichiers_png <- c(
  "afc_classes_png", "afc_termes_png", "afc_extremes_png",
  "chemin_png", "afc_vars_png", "chemin_png_illustr"
)

# Chaque export AFC doit régler à la fois le fond du périphérique et celui du tracé.
for (variable in fichiers_png) {
  motif <- paste0(
    "grDevices::png(", variable,
    ', width = 2000, height = 1600, res = 180, bg = "#F2F3F5")'
  )
  position <- regexpr(motif, code, fixed = TRUE)[[1L]]
  stopifnot(position > 0L)
  suite <- substr(code, position + nchar(motif), position + nchar(motif) + 175L)
  stopifnot(grepl('graphics::par(bg = "#F2F3F5")', suite, fixed = TRUE))
}

# Contrôle visuel automatisé du centre d'un graphique de base R.
# Le package facultatif png permet de lire la couleur d'un pixel.
if (requireNamespace("png", quietly = TRUE)) {
  fichier_test <- tempfile(fileext = ".png")
  grDevices::png(fichier_test, width = 400L, height = 320L, bg = "#F2F3F5")
  graphics::par(bg = "#F2F3F5")
  graphics::plot(
    0, 0, type = "n", xlim = c(-1, 1), ylim = c(-1, 1),
    xlab = "", ylab = "", xaxt = "n", yaxt = "n", bty = "n"
  )
  grDevices::dev.off()
  pixels <- png::readPNG(fichier_test)
  couleur_centrale <- as.numeric(pixels[160L, 200L, 1:3])
  attendu <- grDevices::col2rgb("#F2F3F5")[, 1L] / 255
  stopifnot(max(abs(couleur_centrale - attendu)) < (2 / 255))
  unlink(fichier_test)
}
cat("AFC : fond de la zone de tracé vérifié.\n")
