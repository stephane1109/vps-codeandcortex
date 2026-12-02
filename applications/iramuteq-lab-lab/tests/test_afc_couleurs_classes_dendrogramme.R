# Vérifier la correspondance des couleurs entre l'AFC des classes et le dendrogramme CHD.
# Exécuter depuis la racine applications/iramuteq-lab-lab.
source(file.path("iramuteqlite", "afc_iramuteq.R"))

classes <- c("Classe 4", "Classe 1", "Classe 3", "Classe 2")
couleurs <- .couleurs_classes_dendrogramme_afc(classes)
stopifnot(identical(
  couleurs,
  c("#6d24e8", "#f1261c", "#66d8dd", "#64f041")
))

# La palette reste attachée au numéro, même si certaines classes sont absentes.
stopifnot(identical(
  .couleurs_classes_dendrogramme_afc(c("Classe 5", "Classe 9", "Classe 0", "inconnue")),
  c("#1225f5", "#f1261c", "black", "black")
))

# Vérifier l'attribution des couleurs aux mots selon la classe maximale.
# L'ordre des modalités n'a aucune incidence sur la couleur attribuée.
classes_afc <- c("Classe 4", "Classe 1", "Classe 3", "Classe 2")
classe_max_mots <- c("Classe 2", "Classe 4", "Classe 1", "Classe 3", "Classe 99")
palette_afc <- stats::setNames(
  .couleurs_classes_dendrogramme_afc(classes_afc), classes_afc
)
couleurs_mots <- unname(palette_afc[classe_max_mots])
couleurs_mots[is.na(couleurs_mots)] <- "gray40"
stopifnot(identical(
  couleurs_mots,
  c("#64f041", "#6d24e8", "#f1261c", "#66d8dd", "gray40")
))

# Contrôler que les deux modes de rendu utilisent les mêmes couleurs des mots.
corps_rendu <- paste(deparse(body(tracer_afc_classes_termes)), collapse = " ")
stopifnot(grepl("col_map <- stats::setNames", corps_rendu, fixed = TRUE))
stopifnot(grepl(".couleurs_classes_dendrogramme_afc(classes)", corps_rendu, fixed = TRUE))
stopifnot(grepl("couleurs_termes = col_m", corps_rendu, fixed = TRUE))
stopifnot(grepl("col = col_m[indices_visibles]", corps_rendu, fixed = TRUE))

# Les quatre premières couleurs correspondent au tableau défini dans
# tracer_dendrogramme_chd_iramuteq() : rouge, vert, cyan et violet.
cat("Couleurs AFC, mots actifs et dendrogramme : correspondance vérifiée.\n")
