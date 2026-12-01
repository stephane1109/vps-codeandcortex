# Contrôles des axes AFC sans filtre préalable des termes par p-value.
# Le seuil statistique ne doit pas modifier la table ni les coordonnées.
# Exécuter avec Rscript depuis la racine d'IRaMuTeQ-lab.

if (!requireNamespace("quanteda", quietly = TRUE) ||
    !requireNamespace("FactoMineR", quietly = TRUE)) {
  stop("Les packages quanteda et FactoMineR sont nécessaires.")
}
source(file.path("iramuteqlite", "afc_iramuteq.R"))

textes <- c(
  "manifestation manifestation police justice partage émotion",
  "police police ordre sécurité discours policier",
  "reconnaissance justice violence manifestation mobilisation",
  "ordre sécurité policier intervention politique",
  "reconnaissance reconnaissance respect mobilisation justice",
  "police sécurité ordre intervention",
  "manifestation mobilisation reconnaissance émotion",
  "sécurité violence policier ordre",
  "respect justice reconnaissance discours",
  "police violence manifestation ordre",
  "émotion mobilisation respect discours",
  "politique policier sécurité justice"
)
classes <- rep(c(1L, 2L, 3L), times = 4L)
tok <- quanteda::tokens(textes, remove_punct = TRUE)
dfm <- quanteda::dfm(tok)
nb_formes <- quanteda::nfeat(dfm)
stopifnot(nb_formes > 2L)

afc_complete <- executer_afc_classes(
  dfm_obj = dfm,
  groupes = classes,
  termes_cibles = NULL,
  max_termes = nb_formes,
  seuil_p = 0.05
)
afc_autre_seuil <- executer_afc_classes(
  dfm_obj = dfm,
  groupes = classes,
  termes_cibles = NULL,
  max_termes = nb_formes,
  seuil_p = 1
)
stopifnot(ncol(afc_complete$table) == nb_formes)
stopifnot(identical(afc_complete$table, afc_autre_seuil$table))
stopifnot(isTRUE(all.equal(afc_complete$rowcoord, afc_autre_seuil$rowcoord)))
stopifnot(isTRUE(all.equal(afc_complete$colcoord, afc_autre_seuil$colcoord)))
stopifnot(all(c("chi2", "p_value") %in% names(afc_complete$termes_stats)))

# Le graphique ne doit plus exclure un mot sur sa seule p-value.
objet_graphique <- afc_complete
objet_graphique$termes_stats$p_value[] <- 0.99
selection <- .selectionner_termes_trace_afc(objet_graphique, top_termes = 20L)
stopifnot(!is.null(selection))
stopifnot(length(selection$mots) > 0L)
cat("AFC : les axes et les mots affichables ne dépendent pas du seuil p.\n")
