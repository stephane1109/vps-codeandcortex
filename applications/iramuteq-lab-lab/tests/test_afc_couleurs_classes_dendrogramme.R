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

# Les quatre premières couleurs correspondent au tableau défini dans
# tracer_dendrogramme_chd_iramuteq() : rouge, vert, cyan et violet.
cat("Couleurs AFC et dendrogramme : correspondance vérifiée.\n")
