# Vérifier l'intégration statistique des variables étoilées aux profils CHD.
# Exécution depuis la racine applications/iramuteq-lab-lab.
source(file.path("iramuteqlite", "afc_iramuteq.R"))
source(file.path("iramuteqlite", "stats_chd.R"))

classes <- c(rep(1L, 5L), rep(2L, 5L))
corpus <- quanteda::corpus(rep("discours observé", length(classes)))
quanteda::docvars(corpus, "*source") <- c(rep("Brut", 5L), rep("CNews", 5L))
quanteda::docvars(corpus, "*periode") <- rep("octobre", length(classes))
quanteda::docvars(corpus, "segment_source") <- paste0("document_", seq_along(classes))

stats <- construire_stats_variables_etoilees_chd(corpus, classes)

# Deux modalités source et une modalité période, dans chacune des deux classes.
stopifnot(nrow(stats) == 6L)
stopifnot(all(grepl("^\\*", stats$Terme)))
stopifnot(all(stats$Type == "variable étoilée"))
stopifnot(all(c("chi2", "p", "eff_st", "eff_total", "pourcentage", "Classe") %in% names(stats)))
stopifnot(!any(grepl("segment_source", stats$Terme, fixed = TRUE)))

brut_1 <- stats[stats$Classe == 1L & stats$Terme == "*source_Brut", , drop = FALSE]
brut_2 <- stats[stats$Classe == 2L & stats$Terme == "*source_Brut", , drop = FALSE]
stopifnot(nrow(brut_1) == 1L, nrow(brut_2) == 1L)
stopifnot(brut_1$eff_st == 5, brut_1$eff_total == 5)
stopifnot(brut_2$eff_st == 0, brut_2$eff_total == 5)
stopifnot(brut_1$pourcentage == 100, brut_2$pourcentage == 0)

# Le chi2 est signé selon le sens de l'association, sans correction de Yates.
p_attendue <- stats::pchisq(10, df = 1, lower.tail = FALSE)
stopifnot(isTRUE(all.equal(brut_1$chi2, 10, tolerance = 1e-12)))
stopifnot(isTRUE(all.equal(brut_2$chi2, -10, tolerance = 1e-12)))
stopifnot(isTRUE(all.equal(brut_1$p, p_attendue, tolerance = 1e-12)))
stopifnot(isTRUE(all.equal(brut_2$p, p_attendue, tolerance = 1e-12)))

# Une modalité constante reste présente, avec chi2 nul et p = 1.
periode <- stats[stats$Terme == "*periode_octobre", , drop = FALSE]
stopifnot(nrow(periode) == 2L, all(periode$chi2 == 0), all(periode$p == 1))

# Le comptage d'une seule modalité est permis pour le tableau CHD, sans
# modifier le minimum de deux modalités requis par l'AFC autonome.
corpus_unique <- quanteda::corpus(rep("discours observé", length(classes)))
quanteda::docvars(corpus_unique, "*source") <- rep("Brut", length(classes))
stats_uniques <- construire_stats_variables_etoilees_chd(corpus_unique, classes)
stopifnot(nrow(stats_uniques) == 2L)
stopifnot(all(stats_uniques$Terme == "*source_Brut"))

cat("Test profils CHD des variables étoilées : OK\n")
