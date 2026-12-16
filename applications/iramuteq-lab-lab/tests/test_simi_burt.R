# Tests de validation des indicateurs de Burt sur de petits réseaux connus.
# Exécution : Rscript tests/test_simi_burt.R depuis le dossier iramuteq-lab-lab.

fichier_fonctions <- file.path("iramuteqlite", "simi_burt.R")
if (!file.exists(fichier_fonctions)) {
  stop("Exécuter le test depuis la racine d'IRaMuTeQ-Lab.")
}
if (!requireNamespace("igraph", quietly = TRUE)) {
  stop("Le package igraph est indispensable aux tests.")
}
source(fichier_fonctions)

verifier_proximite <- function(obtenu, attendu, tolerance = 1e-8) {
  stopifnot(is.finite(obtenu), abs(obtenu - attendu) <= tolerance)
}

# Dans une étoile, le centre possède trois voisins indépendants.
etoile <- igraph::make_star(4L, mode = "undirected", center = 1L)
igraph::V(etoile)$name <- c("centre", "feuille_a", "feuille_b", "feuille_c")
igraph::V(etoile)$frequence <- c(100L, 10L, 10L, 10L)
igraph::E(etoile)$weight <- rep(1, igraph::ecount(etoile))
statistiques_etoile <- calculer_indicateurs_burt(etoile)
centre <- statistiques_etoile[statistiques_etoile$mot == "centre", , drop = FALSE]
stopifnot(nrow(centre) == 1L, centre$degre == 3L)
verifier_proximite(centre$contrainte_burt, 1 / 3)
verifier_proximite(centre$taille_effective, 3)
verifier_proximite(centre$efficacite, 1)
stopifnot(all(grepl(
  "Degré insuffisant",
  statistiques_etoile$interpretation[statistiques_etoile$degre == 1L]
)))

# Dans un triangle complet, les deux voisins de chaque mot sont redondants.
triangle <- igraph::make_full_graph(3L)
igraph::V(triangle)$name <- c("police", "violence", "manifestation")
igraph::E(triangle)$weight <- rep(1, igraph::ecount(triangle))
statistiques_triangle <- calculer_indicateurs_burt(triangle)
stopifnot(nrow(statistiques_triangle) == 3L)
stopifnot(all(abs(statistiques_triangle$taille_effective - 1) < 1e-8))
stopifnot(all(abs(statistiques_triangle$efficacite - 0.5) < 1e-8))
stopifnot(all(abs(statistiques_triangle$contrainte_burt - 1.125) < 1e-8))

# Les poids positifs sont conservés ; les poids négatifs sont ignorés.
graphe_pondere <- triangle
igraph::E(graphe_pondere)$weight <- c(10, 2, -1)
indicateurs_ponderes <- calculer_indicateurs_burt(graphe_pondere)
liens_ponderes <- exporter_liens_burt(graphe_pondere)
stopifnot(nrow(liens_ponderes) == 2L)
stopifnot(all(liens_ponderes$poids > 0))
stopifnot(all(indicateurs_ponderes$degre >= 1L))
stopifnot(all(is.finite(indicateurs_ponderes$contrainte_burt)))

# Un sommet isolé est conservé dans l'export, mais n'a pas d'indicateur défini.
isole <- igraph::add_vertices(etoile, 1L, name = "sans_voisin")
statistiques_isole <- calculer_indicateurs_burt(isole)
ligne_isolee <- statistiques_isole[statistiques_isole$mot == "sans_voisin", ]
stopifnot(nrow(ligne_isolee) == 1L, ligne_isolee$degre == 0L)
stopifnot(is.na(ligne_isolee$contrainte_burt))
stopifnot(is.na(ligne_isolee$taille_effective))

cat("Tests de Burt valides (étoile, triangle, poids, sommet isolé).\n")
