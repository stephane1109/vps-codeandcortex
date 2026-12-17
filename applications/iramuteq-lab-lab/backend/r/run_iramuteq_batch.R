#!/usr/bin/env Rscript

suppressWarnings(options(stringsAsFactors = FALSE))
invisible(suppressWarnings(try(Sys.setlocale("LC_CTYPE", "en_US.UTF-8"), silent = TRUE)))

script_path <- local({
  args_all <- commandArgs(trailingOnly = FALSE)
  file_arg <- grep("^--file=", args_all, value = TRUE)
  if (!length(file_arg)) return("")
  sub("^--file=", "", file_arg[[1]])
})

runner_dir <- if (nzchar(script_path)) {
  normalizePath(dirname(script_path), winslash = "/", mustWork = TRUE)
} else {
  normalizePath(file.path(getwd(), "backend", "r"), winslash = "/", mustWork = TRUE)
}

source(file.path(runner_dir, "pipeline_utilitaires.R"), local = TRUE)
repo_root <- normalizePath(file.path(dirname(script_path %||% ""), "..", ".."), winslash = "/", mustWork = FALSE)
if (!dir.exists(file.path(repo_root, "iramuteqlite"))) {
  repo_root <- normalizePath(getwd(), winslash = "/", mustWork = TRUE)
}

required_packages <- c(
  "jsonlite", "quanteda", "Matrix", "dplyr", "wordcloud", "RColorBrewer",
  "FactoMineR", "igraph", "proxy", "htmltools", "htmlwidgets", "factoextra"
)
missing_packages <- required_packages[!vapply(required_packages, requireNamespace, quietly = TRUE, logical(1))]
if (length(missing_packages)) {
  stop(paste("Packages R manquants:", paste(missing_packages, collapse = ", ")))
}

source(file.path(repo_root, "iramuteqlite", "nettoyage_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "chd_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "autoCHD.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "discriminationsimple.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "chd_engine_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "iramuteq_bars.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "dendrogramme_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "dendrogramme_profils_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "arbre_divisions_chd.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "afc_helpers_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "variables_etoilees.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "afc_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "afc_morphologie_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "afc_extremes.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "graph_interactif.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "wordcloud_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "concordancier-iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "simi.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "simi_graph.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "simi_burt.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "simi_igraph.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "stats_chd.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "ui_chd_stats_mode_iramuteq.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "export_configuration_chd.R"), local = TRUE)
source(file.path(repo_root, "iramuteqlite", "calcul_specificites.R"), local = TRUE)
source(file.path(runner_dir, "pipeline_corpus.R"), local = TRUE)
source(file.path(runner_dir, "pipeline_pretraitement.R"), local = TRUE)
source(file.path(runner_dir, "pipeline_exports.R"), local = TRUE)
source(file.path(runner_dir, "pipeline_diagnostic_chd.R"), local = TRUE)
source(file.path(runner_dir, "pipeline_chronometrage.R"), local = TRUE)
args <- parse_args(commandArgs(trailingOnly = TRUE))
input_path <- normalizePath(scalar_chr(args$input), winslash = "/", mustWork = TRUE)
config_path <- normalizePath(scalar_chr(args$config), winslash = "/", mustWork = TRUE)
output_dir <- normalizePath(scalar_chr(args[["output-dir"]]), winslash = "/", mustWork = FALSE)
status_file <- normalizePath(scalar_chr(args[["status-file"]]), winslash = "/", mustWork = FALSE)
results_file <- normalizePath(scalar_chr(args[["results-file"]]), winslash = "/", mustWork = FALSE)

dir.create(output_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(dirname(status_file), recursive = TRUE, showWarnings = FALSE)
dir.create(dirname(results_file), recursive = TRUE, showWarnings = FALSE)

job_logs <- character(0)

run_batch <- function() {
  config <- jsonlite::fromJSON(config_path, simplifyVector = FALSE)
  analyses <- config$analyses %||% list(chd = TRUE, afc = TRUE, simi = TRUE)
  run_chd <- scalar_bool(analyses$chd, TRUE) || scalar_bool(analyses$afc, TRUE)
  run_afc <- scalar_bool(analyses$afc, TRUE)
  run_simi <- scalar_bool(analyses$simi, TRUE)

  if (!run_chd && run_simi) {
    log_info("Mode similitudes seul : classification CHD et AFC désactivées.")
  }

  artifacts <- list()
  chronometre <- creer_chronometre_pipeline(
    file.path(output_dir, "durees_etapes_analyse.csv"),
    journal = function(message) log_info(message)
  )
  on.exit(chronometre$fermer(), add = TRUE)
  artifacts$chronometrage <- relative_to_output(chronometre$chemin)
  chronometre$demarrer("analyse_complete", "Analyse complète", "total")

  write_status(state = "running", progress = 3, message = "Initialisation du runner batch.")
  log_info(paste0("output_dir = ", output_dir), progress = 4)
  log_info("Import du corpus.", progress = 8)
  corpus_md5 <- unname(tools::md5sum(input_path))
  log_info(paste0("MD5 fichier = ", corpus_md5), progress = 9)
  t_import <- proc.time()[["elapsed"]]
  chronometre$demarrer("importation", "Importation du corpus", "corpus")
  corpus_importe <- import_corpus_iramuteq(input_path)
  chronometre$terminer("importation")
  log_info(paste0("Nombre de documents importés : ", quanteda::ndoc(corpus_importe)), progress = 10)
  log_info(sprintf("Durée importation : %.2f s.", proc.time()[["elapsed"]] - t_import), progress = 10)
  # Préserver une copie exacte du fichier importé, avant tout nettoyage ou
  # découpage. Elle permet de consulter les formulations authentiques.
  chemin_corpus_original <- file.path(output_dir, "corpus_original_importe.txt")
  if (!file.copy(input_path, chemin_corpus_original, overwrite = TRUE)) {
    stop("Impossible de conserver une copie du corpus original importé.")
  }
  artifacts$corpus_original_importe <- relative_to_output(chemin_corpus_original)

  classif_mode <- scalar_chr(config$iramuteq_classif_mode, "simple")
  if (!classif_mode %in% c("simple", "double")) classif_mode <- "simple"
  requested_classes_mode <- scalar_chr(config$iramuteq_classes_mode, "manuel")
  legacy_classes_mode <- !requested_classes_mode %in% c("manuel", "discrimination_simple")
  classes_mode <- if (legacy_classes_mode) "manuel" else requested_classes_mode
  engine_classes_mode <- switch(
    classes_mode,
    discrimination_simple = "discrimination_simple_config",
    classes_mode
  )
  classes_mode_label <- switch(
    classes_mode,
    discrimination_simple = "CHD Opposition optimisée",
    "Normal"
  )
  # Les anciens exports peuvent encore contenir "classique". Le moteur utilise
  # désormais toujours le calcul vectorisé fondé sur les effectifs d'UCE.
  config$iramuteq_stats_mode <- "vectorise"
  config_chd <- config
  auto_discriminant_score_mode <- scalar_chr(config$iramuteq_discrimination_simple_score_mode, "afc_classes_direct")
  if (!auto_discriminant_score_mode %in% c("s_lexical", "afc_classes_direct")) {
    auto_discriminant_score_mode <- "afc_classes_direct"
  }
  auto_discriminant_score_label <- if (identical(auto_discriminant_score_mode, "afc_classes_direct")) {
    "Distance directe des classes AFC"
  } else {
    "Score S lexical"
  }
  if (identical(classes_mode, "discrimination_simple")) {
    config_chd$iramuteq_classes_mode <- "discrimination_simple_config"
    config_chd$iramuteq_discrimination_simple_profile <- scalar_chr(config$iramuteq_discrimination_simple_profile, "ciblee")
    config_chd$iramuteq_auto_top_n_afc <- NULL
    config_chd$iramuteq_discrimination_simple_score_mode <- auto_discriminant_score_mode
  }
  auto_k_min <- scalar_int(config$iramuteq_auto_k_min, 2L, 2L)
  # Préparer le corpus avant segmentation uniquement en mode IRaMuTeQ 3.0.
  mode_segmentation_applique <- normaliser_mode_segmentation(
    config$mode_segmentation,
    scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE)
  )
  # Une matrice RDS issue d'un ancien pipeline lexical ne doit jamais être
  # réutilisée après une correction de filtrage ou de lemmatisation.
  empreinte_pipeline_lexical <- unname(tools::md5sum(
    file.path(repo_root, "backend", "r", "pipeline_pretraitement.R")
  ))
  # Le cache n'est utilisé que s'il provient du même corpus et du même moteur.
  cache_preparation <- NULL
  chemin_cache <- scalar_chr(config$preparation_cache_fichier, "")
  if (nzchar(chemin_cache) && file.exists(chemin_cache)) {
    cache_lu <- tryCatch(readRDS(chemin_cache), error = function(e) NULL)
    if (is.list(cache_lu) &&
        identical(as.character(cache_lu$corpus_md5), as.character(corpus_md5)) &&
        identical(as.character(cache_lu$pipeline_md5), as.character(empreinte_pipeline_lexical)) &&
        !is.null(cache_lu$segmented_corpus) && !is.null(cache_lu$pipeline) &&
        !is.null(cache_lu$pipeline$tokens_avant_lemmatisation)) {
      cache_preparation <- cache_lu
      log_info("Réutilisation de la segmentation, de la préparation lexicale et de la DFM déjà calculées.", progress = 15)
    } else {
      log_info("Cache de préparation invalide : prétraitement recalculé.", progress = 15)
    }
  }

  if (is.null(cache_preparation)) {
  if (!run_chd && run_simi) {
    log_info("Similitudes : cache lexical absent ou incompatible ; recalcul du prétraitement uniquement, sans CHD.", progress = 15)
  }
  chronometre$demarrer("preparation_initiale", "Préparation avant segmentation", "corpus")
  preparation_initiale <- NULL
  corpus_a_segmenter <- corpus_importe
  if (identical(mode_segmentation_applique, "iramuteq_3")) {
    preparation_initiale <- preparer_corpus_avant_segmentation_iramuteq3(
      corpus_importe, config
    )
    corpus_a_segmenter <- preparation_initiale$corpus
  }
  chronometre$terminer("preparation_initiale")
  chronometre$demarrer("segmentation", "Segmentation du corpus", "corpus")
  t_segmentation <- proc.time()[["elapsed"]]
  if (identical(classif_mode, "double")) {
    segmented_corpus <- split_segments_double_rst(
      corpus_a_segmenter,
      rst1 = scalar_int(config$iramuteq_rst1, 12L, 2L),
      rst2 = scalar_int(config$iramuteq_rst2, 14L, 2L),
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE),
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE),
      force_split_on_strong_punct = scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE),
      mode_segmentation = config$mode_segmentation
    )
    log_info(
      paste0(
        "Segmentation CHD double (RST): rst1=",
        scalar_int(config$iramuteq_rst1, 12L, 2L),
        " | rst2=",
        scalar_int(config$iramuteq_rst2, 14L, 2L),
        "."
      ),
      progress = 16
    )
  } else {
    segmented_corpus <- split_segments(
      corpus_a_segmenter,
      segment_size = scalar_int(config$segment_size, 40L, 1L),
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE),
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE),
      force_split_on_strong_punct = scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE),
      mode_segmentation = config$mode_segmentation
    )
  }
  chronometre$terminer("segmentation")
  durees <- attr(segmented_corpus, "durees_segmentation")
  log_info(sprintf("Durée segmentation totale : %.2f s.", proc.time()[["elapsed"]] - t_segmentation), progress = 18)
  if (!is.null(durees)) {
    log_info(sprintf(
      "Détail segmentation : tokenisation %.2f s | découpage %.2f s | assemblage %.2f s.",
      durees[["tokenisation"]], durees[["decoupage"]], durees[["assemblage"]]
    ), progress = 18)
  }
  log_info(paste0("Corpus segmenté en ", quanteda::ndoc(segmented_corpus), " segments."), progress = 18)
  log_info(paste0("Nombre de segments analysés : ", quanteda::ndoc(segmented_corpus)), progress = 19)
  log_info(paste0("Nombre de segments après découpage : ", quanteda::ndoc(segmented_corpus)), progress = 20)

  chronometre$demarrer("matrice_dfm", "Préparation lexicale et DFM", "corpus")
  t_pretraitement <- proc.time()[["elapsed"]]
  pipeline <- preparer_pipeline_chd(segmented_corpus, config, preparation_initiale = preparation_initiale)
  } else {
    # Mesurer le chargement du cache dans la même étape sans recalculer la DFM.
    chronometre$demarrer("matrice_dfm", "Chargement de la préparation conservée", "corpus")
    t_pretraitement <- proc.time()[["elapsed"]]
    preparation_initiale <- cache_preparation$preparation_initiale
    segmented_corpus <- cache_preparation$segmented_corpus
    pipeline <- cache_preparation$pipeline
  }
  chronometre$terminer("matrice_dfm")
  log_info(sprintf("Durée préparation lexicale / DFM : %.2f s.",
                   proc.time()[["elapsed"]] - t_pretraitement), progress = 41)
  filtered_corpus <- pipeline$filtered_corpus
  dfm_obj <- pipeline$dfm_obj
  tok <- pipeline$tok
  textes_indexation <- pipeline$textes_indexation
  lexique_fr_df <- pipeline$lexique_fr_df
  corpus_stats <- pipeline$corpus_stats
  # La configuration originale française (configuration/key.cfg) donne
  # actives : nom, ver, adj, adv, nr. Le nettoyage des caractères autorisés
  # est distinct de la suppression supplémentaire de la ponctuation.
  # Ne jamais écraser une option explicitement choisie par l'utilisateur.
  if (identical(mode_segmentation_applique, "iramuteq_3") &&
      identical(classif_mode, "simple") &&
      identical(scalar_chr(config$source_dictionnaire, "lexique_fr"), "lexique_fr")) {
    if (!scalar_bool(config$remplacer_tirets_espaces, TRUE)) {
      log_info(
        "Écart IRaMuTeQ 3.0 : l'option « Remplacer les tirets par des espaces » est désactivée (original : activée)."
      )
    }
    if (scalar_bool(config$supprimer_ponctuation, FALSE)) {
      log_info(
        "IRaMuTeQ 3.0 : la ponctuation sert au découpage, puis est supprimée des UCE (keep_ponct = 0)."
      )
    }
    if (!scalar_bool(config$filtrage_morpho, TRUE)) {
      log_info(
        "Écart IRaMuTeQ 3.0 : filtrage des catégories grammaticales désactivé (original : formes actives uniquement)."
      )
    } else {
      categories <- unique(toupper(trimws(as.character(unlist(
        config$pos_lexique_a_conserver, use.names = FALSE
      )))))
      manquantes <- setdiff(c("NOM", "VER", "ADJ", "ADV"), categories)
      if (length(manquantes)) {
        log_info(paste0(
          "Écart IRaMuTeQ 3.0 : catégories actives manquantes : ",
          paste(manquantes, collapse = ", "),
          "."
        ))
      }
      if (!scalar_bool(config$morpho_conserver_hors_lexique, TRUE) &&
          !any(c("NR", "AUTRE_FORME") %in% categories)) {
        log_info(
          "Écart IRaMuTeQ 3.0 : les formes inconnues (catégorie historique nr) sont exclues."
        )
      }
    }
    if (scalar_bool(config$retirer_stopwords, FALSE)) {
      log_info(
        "Écart IRaMuTeQ 3.0 : retrait supplémentaire des stopwords Quanteda activé."
      )
    }
    if (scalar_bool(config$morpho_exclure_etre_verbe, FALSE)) {
      log_info("Le terme être et ses formes reconnues seront projetés comme AUX supplémentaires.")
    }
    if (scalar_bool(config$morpho_exclure_avoir_verbe, FALSE)) {
      log_info("Le terme avoir et ses formes reconnues seront projetés comme AUX supplémentaires.")
    }
    if (scalar_bool(config$morpho_forcer_verbes_sup, TRUE)) {
      log_info("VER_SUP : croire, devoir, dire, faire, falloir, pouvoir, savoir et vouloir traités comme formes supplémentaires.")
    }
  }

  log_info(paste0("DFM préparé : ", quanteda::ndoc(dfm_obj), " segments / ", quanteda::nfeat(dfm_obj), " termes."), progress = 42)
  log_info(
    "IRaMuTeQ-lab : paramètres de prétraitement / DFM (min_docfreq, stopwords, ponctuation, dictionnaire) appliqués dans backend/r/run_iramuteq_batch.R",
    progress = 43
  )
  log_info(
    paste0("Nombre de mots conservés pour l'analyse après prétraitements : ", length(unlist(tok, use.names = FALSE))),
    progress = 44
  )

  chd <- NULL
  classes_info <- NULL
  classes <- NULL
  res_stats_df <- NULL
  filtered_corpus_ok <- NULL
  dfm_ok <- NULL
  classes_ok <- NULL
  # Durée du seul moteur CHD, distincte du temps des exports et de l’AFC.
  duree_calcul_chd_secondes <- NA_real_

  if (run_chd) {
    log_info("Calcul CHD.", progress = 52)
    log_info("Mode : classification IRaMuTeQ-lab.", progress = 52)
    if (isTRUE(legacy_classes_mode)) {
      log_info("Un ancien mode de selection des classes n'est plus disponible ; execution en mode Normal.", progress = 52)
    }
    log_info(
      paste0(
        "Paramètres IRaMuTeQ-lab : k=",
        scalar_int(config$k_iramuteq, 10L, 2L),
        " | nombre_classes_mode=",
        classes_mode_label,
        if (identical(classes_mode, "discrimination_simple")) {
          paste0(" | k_min_auto=", auto_k_min, " | critere_selection=", auto_discriminant_score_label)
        } else {
          ""
        },
        " | mincl_mode=",
        scalar_chr(config_chd$iramuteq_mincl_mode, "auto"),
        if (identical(scalar_chr(config_chd$iramuteq_mincl_mode, "auto"), "manuel")) {
          paste0(" | mincl=", scalar_int(config_chd$iramuteq_mincl, 5L, 1L))
        } else {
          ""
        },
        " | classif_mode=",
        classif_mode,
        if (identical(classif_mode, "double")) {
          paste0(
            " | rst1=",
            scalar_int(config$iramuteq_rst1, 12L, 2L),
            " | rst2=",
            scalar_int(config$iramuteq_rst2, 14L, 2L)
          )
        } else {
          ""
        },
        " | mode_segmentation=",
        normaliser_mode_segmentation(
          config$mode_segmentation,
          scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE)
        ),
        " | segmenter_sur_ponctuation_forte=",
        ifelse(scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE), "1", "0"),
        " | svd_method=",
        scalar_chr(config$iramuteq_svd_method, "irlba"),
        " | max_formes=",
        scalar_int(config$iramuteq_max_formes, 20000L, 1L),
        " | stats_mode=",
        "vectorise"
      ),
      progress = 53
    )
    chronometre$demarrer("moteur_chd", "Calcul CHD", "chd")
    t_chd <- proc.time()[["elapsed"]]
    res_ira <- lancer_moteur_chd_iramuteq(
      dfm_obj = dfm_obj,
      k = scalar_int(config_chd$k_iramuteq, 10L, 2L),
      classes_mode = engine_classes_mode,
      mincl_mode = scalar_chr(config_chd$iramuteq_mincl_mode, "auto"),
      mincl = scalar_int(config_chd$iramuteq_mincl, 5L, 1L),
      classif_mode = classif_mode,
      svd_method = scalar_chr(config_chd$iramuteq_svd_method, "irlba"),
      mode_patate = FALSE,
      binariser = TRUE,
      rscripts_dir = file.path(repo_root, "iramuteqlite"),
      max_formes = scalar_int(config_chd$iramuteq_max_formes, 20000L, 1L),
      auto_stats_mode = "vectorise",
      auto_k_min = auto_k_min,
      auto_top_n_afc = if (identical(classes_mode, "discrimination_simple")) NULL else scalar_int(config_chd$iramuteq_auto_top_n_afc, 20L, 2L),
      auto_discriminant_score_mode = auto_discriminant_score_mode,
      auto_discriminant_base_config = if (identical(engine_classes_mode, "discrimination_simple_config")) config_chd else NULL,
      auto_discriminant_prepare_pipeline_fn = if (identical(engine_classes_mode, "discrimination_simple_config")) {
        function(config_variant) {
          pipeline_env <- environment(preparer_pipeline_chd)
          original_log_info <- get0("log_info", envir = pipeline_env, inherits = FALSE)
          if (is.function(original_log_info)) {
            assign("log_info", function(...) invisible(NULL), envir = pipeline_env)
            on.exit(assign("log_info", original_log_info, envir = pipeline_env), add = TRUE)
          }
          preparer_pipeline_chd(segmented_corpus, config_variant, preparation_initiale = preparation_initiale)
        }
      } else {
        NULL
      },
      auto_discriminant_log_fn = if (identical(engine_classes_mode, "discrimination_simple_config")) {
        log_info
      } else {
        NULL
      }
    )
    duree_calcul_chd_secondes <- chronometre$terminer("moteur_chd")
    chronometre$demarrer("post_chd_total", "Traitements post-CHD", "total")
    log_info(sprintf("Durée calcul CHD : %.2f s.",
                     proc.time()[["elapsed"]] - t_chd), progress = 59)
    res_ira$classes_mode <- classes_mode
    if (identical(classes_mode, "discrimination_simple") &&
        is.list(res_ira$auto_selection) &&
        is.list(res_ira$simple_discriminant_selection)) {
      res_ira$auto_selection$selected_configuration_metrics <- res_ira$simple_discriminant_selection$selected_metrics %||% NULL
      res_ira$auto_selection$search_profile <- res_ira$simple_discriminant_selection$search_profile %||% NULL
      res_ira$auto_selection$search_profile_label <- res_ira$simple_discriminant_selection$search_profile_label %||% NULL
      res_ira$auto_selection$total_configurations <- res_ira$simple_discriminant_selection$total_configurations %||% NA_integer_
      res_ira$auto_selection$successful_configurations <- res_ira$simple_discriminant_selection$successful_configurations %||% NA_integer_
      res_ira$auto_selection$unique_dfm_tested <- res_ira$simple_discriminant_selection$unique_dfm_tested %||% NA_integer_
      res_ira$auto_selection$reused_configurations <- res_ira$simple_discriminant_selection$reused_configurations %||% NA_integer_
      res_ira$auto_selection$unique_chd_tested <- res_ira$simple_discriminant_selection$unique_chd_tested %||% NA_integer_
      res_ira$auto_selection$reused_chd_configurations <- res_ira$simple_discriminant_selection$reused_chd_configurations %||% NA_integer_
    }
    chd <- res_ira$chd
    if (is.list(res_ira$selected_pipeline)) {
      filtered_corpus <- res_ira$selected_pipeline$filtered_corpus %||% filtered_corpus
      dfm_obj <- res_ira$selected_pipeline$dfm_obj %||% dfm_obj
      tok <- res_ira$selected_pipeline$tok %||% tok
      textes_indexation <- res_ira$selected_pipeline$textes_indexation %||% textes_indexation
      lexique_fr_df <- res_ira$selected_pipeline$lexique_fr_df %||% lexique_fr_df
      corpus_stats <- res_ira$selected_pipeline$corpus_stats %||% corpus_stats
      log_info(
        paste0(
          "Auto discriminante : pipeline retenu = ",
          quanteda::ndoc(dfm_obj),
          " segments / ",
          quanteda::nfeat(dfm_obj),
          " termes."
        ),
        progress = 60
      )
    }
    if (!is.null(res_ira$dfm_utilise)) {
      dfm_obj <- res_ira$dfm_utilise
    }
    if (is.list(res_ira$max_formes_info) &&
        all(c("max_formes", "n_feat_avant", "n_feat_apres") %in% names(res_ira$max_formes_info))) {
      log_info(
        paste0(
          "Nombre maximum de formes analysées appliqué (chd_iramuteq.R) = ",
          res_ira$max_formes_info$max_formes,
          " (",
          res_ira$max_formes_info$n_feat_avant,
          " -> ",
          res_ira$max_formes_info$n_feat_apres,
          ")."
        ),
        progress = 56
      )
    }
    if (is.list(res_ira$simple_discriminant_selection) &&
        is.data.frame(res_ira$simple_discriminant_selection$selected_metrics) &&
        nrow(res_ira$simple_discriminant_selection$selected_metrics)) {
      selected_discriminant <- res_ira$simple_discriminant_selection$selected_metrics[1, , drop = FALSE]
      selected_score_label <- if ("score_label" %in% names(selected_discriminant) &&
          !is.na(selected_discriminant$score_label[[1]]) && nzchar(selected_discriminant$score_label[[1]])) {
        as.character(selected_discriminant$score_label[[1]])
      } else {
        auto_discriminant_score_label
      }
      selected_score_value <- if ("score_selection" %in% names(selected_discriminant)) {
        suppressWarnings(as.numeric(selected_discriminant$score_selection[[1]]))
      } else {
        suppressWarnings(as.numeric(selected_discriminant$S[[1]] %||% NA_real_))
      }
      log_info(
        paste0(
          "Auto discriminante : configuration retenue ",
          as.character(selected_discriminant$configuration_id %||% ""),
          " (",
          as.character(selected_discriminant$profil_morpho %||% "morpho n/a"),
          ", lemmes=",
          as.character(selected_discriminant$lexique_utiliser_lemmes %||% "n/a"),
          ", stopwords=",
          as.character(selected_discriminant$retirer_stopwords %||% "n/a"),
          ", ponctuation=",
          as.character(selected_discriminant$supprimer_ponctuation %||% "n/a"),
          ", chiffres=",
          as.character(selected_discriminant$supprimer_chiffres %||% "n/a"),
          ", min_docfreq=",
          as.character(selected_discriminant$min_docfreq %||% "n/a"),
          ", classes retenues=",
          as.character(selected_discriminant$k_retenu %||% "n/a"),
          ", classes terminales phase 1=",
          as.character(selected_discriminant$k_max_explore %||% selected_discriminant$k_chd_retenu %||% "n/a"),
          ", ",
          selected_score_label,
          "=",
          format(round(selected_score_value, 4), nsmall = 4, trim = TRUE),
          ")."
        ),
        progress = 60
      )
    }
    classes <- as.integer(res_ira$classes)
    if (identical(res_ira$engine, "iramuteq-original-simple") &&
        is.list(res_ira$historique)) {
      log_info(
        paste0(
          "Classification simple IRaMuTeQ 3.0 : find.terminales puis make.classes ",
          "(mincl=", res_ira$mincl,
          ", classes conservées=", length(unique(classes[!is.na(classes) & classes > 0L])),
          ")."
        ),
        progress = 58
      )
      # Exporter les divisions CHD et la sélection finale par UCE.
      tryCatch({
        partitions <- as.matrix(res_ira$chd$n1)
        if (nrow(partitions) != quanteda::ndoc(dfm_obj) ||
            ncol(partitions) < 1L) {
          stop("Dimensions des partitions CHD incompatibles avec les segments.")
        }
        partitions_df <- as.data.frame(partitions, stringsAsFactors = FALSE)
        names(partitions_df) <- paste0("phase_", seq_len(ncol(partitions_df)))
        partitions_df <- cbind(
          data.frame(
            segment_id = as.character(quanteda::docnames(dfm_obj)),
            classe_finale = classes,
            stringsAsFactors = FALSE
          ),
          partitions_df
        )
        fichier_partitions <- file.path(output_dir, "chd_partitions_simple_original.csv")
        utils::write.csv2(partitions_df, fichier_partitions, row.names = FALSE)
        artifacts$chd_partitions_simple_original <- relative_to_output(fichier_partitions)

        fichier_terminales <- file.path(output_dir, "chd_terminales_simple_original.csv")
        utils::write.csv2(
          data.frame(
            classe = seq_along(res_ira$terminales),
            noeud_chd = as.integer(res_ira$terminales),
            mincl = rep.int(as.integer(res_ira$mincl), length(res_ira$terminales)),
            stringsAsFactors = FALSE
          ),
          fichier_terminales,
          row.names = FALSE
        )
        artifacts$chd_terminales_simple_original <- relative_to_output(fichier_terminales)

        # Conserver aussi la matrice réellement utilisée en entrée de CHD()
        # avec les noms et l'ordre exact des formes et des segments.
        chemins_entrees <- exporter_entrees_chd_iramuteq3(
          dfm_utilise = res_ira$dfm_utilise %||% dfm_obj,
          partitions = partitions,
          classes = classes,
          dossier_sortie = output_dir
        )
        for (nom_export in names(chemins_entrees)) {
          artifacts[[nom_export]] <- relative_to_output(chemins_entrees[[nom_export]])
        }

        # Exporter le statut de chaque lemme selon la première forme observée
        # avant lemmatisation. Cet audit rend explicite la distinction
        # active / supplémentaire de la version historique d'IRaMuTeQ.
        statuts_historiques <- pipeline$statuts_lemmes_historiques
        if (!is.null(statuts_historiques) && length(statuts_historiques)) {
          lemmes_historiques <- names(statuts_historiques)
          codes_historiques <- unname(as.character(statuts_historiques))
          formes_utilisees <- quanteda::featnames(res_ira$dfm_utilise %||% dfm_obj)
          fichier_statuts <- file.path(output_dir, "chd_statuts_lemmes_iramuteq3.csv")
          utils::write.csv2(
            data.frame(
              lemme = lemmes_historiques,
              categorie_premiere_forme = codes_historiques,
              dans_matrice_chd = lemmes_historiques %in% formes_utilisees,
              stringsAsFactors = FALSE
            ),
            fichier_statuts, row.names = FALSE
          )
          artifacts$chd_statuts_lemmes_iramuteq3 <- relative_to_output(fichier_statuts)
          log_info(paste0(
            "Audit morphologique historique : ", length(lemmes_historiques),
            " lemmes typés selon leur première forme ; ",
            sum(lemmes_historiques %in% formes_utilisees),
            " présents dans la matrice CHD."
          ))
        }

        # Exporter les critères des bipartitions calculées par le moteur
        # historique : cela permet de comparer les divisions dès la première.
        diagnostic_coupures <- res_ira$chd$diagnostics_divisions
        if (is.data.frame(diagnostic_coupures) && nrow(diagnostic_coupures) > 0L) {
          fichier_coupures <- file.path(output_dir, "chd_diagnostic_calcul_divisions.csv")
          utils::write.csv2(
            diagnostic_coupures, fichier_coupures, row.names = FALSE
          )
          artifacts$chd_diagnostic_calcul_divisions <- relative_to_output(fichier_coupures)
          log_info(paste0(
            "Audit CHD historique : ", nrow(diagnostic_coupures),
            " bipartitions détaillées exportées (effectifs, SVD, χ² et coupure)."
          ))
        }

        log_info(paste0(
          "Diagnostics avant CHD : ",
          nrow(partitions), " segments et ",
          ncol(res_ira$dfm_utilise %||% dfm_obj),
          " formes. Matrice binaire, formes actives, segments et effectifs exportés."
        ))
      }, error = function(e) {
        log_info(paste0("Exports de diagnostic CHD simple indisponibles : ", conditionMessage(e)))
      })
    }
    if (all(is.na(classes)) || length(unique(classes[classes > 0])) < 2) {
      stop("IRaMuTeQ-lab n'a pas pu produire au moins 2 classes exploitables.")
    }
    classes_info <- list(
      terminales = res_ira$terminales,
      mincl = res_ira$mincl,
      auto_selection = res_ira$auto_selection,
      simple_discriminant_selection = res_ira$simple_discriminant_selection
    )
    quanteda::docvars(filtered_corpus, "Classes") <- classes

    idx_ok <- !is.na(classes) & classes > 0
    nb_non_assignes <- sum(!idx_ok)
    if (nb_non_assignes > 0) {
      log_info(
        paste0(
          "Segments non assignés à une classe terminale (Classe 0 / NA) : ",
          nb_non_assignes,
          ". Exclusion des calculs CHD/AFC."
        )
      )
    }

    filtered_corpus_ok <- filtered_corpus[idx_ok]
    dfm_ok <- dfm_obj[idx_ok, ]
    classes_ok <- as.integer(quanteda::docvars(filtered_corpus_ok)$Classes)

    # Exporter les occurrences des formes originales regroupées sous chaque lemme.
    # Les effectifs sont calculés dans les segments réellement classés, avant lemmatisation.
    tryCatch({
      tokens_originaux <- pipeline$tokens_avant_lemmatisation
      if (is.null(tokens_originaux)) {
        log_info("Formes associées : anciens paramètres de préparation sans jetons originaux.")
      } else {
        ids_classes <- as.character(quanteda::docnames(dfm_ok))
        tokens_classes <- tokens_originaux[ids_classes]
        dfm_originel <- quanteda::dfm(tokens_classes)
        formes_origine <- quanteda::featnames(dfm_originel)
        lexique_associe <- pipeline$lexique_df
        lemmes_associes <- formes_origine
        # Le code grammatical est celui de la forme originale dans le lexique.
        # Il ne constitue pas un étiquetage morphosyntaxique en contexte.
        categories_formes <- rep("", length(formes_origine))
        if (is.data.frame(lexique_associe) &&
            all(c("c_mot", "c_morpho") %in% names(lexique_associe))) {
          indices_lexique <- match(formes_origine, as.character(lexique_associe$c_mot))
          reconnues <- !is.na(indices_lexique)
          categories_formes[reconnues] <- as.character(
            lexique_associe$c_morpho[indices_lexique[reconnues]]
          )
          if (isTRUE(pipeline$lemmatisation_appliquee) &&
              "c_lemme" %in% names(lexique_associe)) {
            lemmes_associes[reconnues] <- as.character(
              lexique_associe$c_lemme[indices_lexique[reconnues]]
            )
          }
        }
        categories_formes[is.na(categories_formes)] <- ""
        lemmes_associes[is.na(lemmes_associes) | !nzchar(lemmes_associes)] <-
          formes_origine[is.na(lemmes_associes) | !nzchar(lemmes_associes)]
        matrice_origine <- methods::as(dfm_originel, "dgCMatrix")
        classes_ordre <- sort(unique(classes_ok))
        tableaux_formes <- lapply(classes_ordre, function(numero_classe) {
          compte <- as.numeric(Matrix::colSums(
            matrice_origine[classes_ok == numero_classe, , drop = FALSE]
          ))
          indices <- which(compte > 0)
          if (!length(indices)) return(NULL)
          data.frame(
            classe = rep(as.character(numero_classe), length(indices)),
            lemme = lemmes_associes[indices],
            forme = formes_origine[indices],
            categorie_grammaticale = categories_formes[indices],
            occurrences = as.integer(compte[indices]),
            stringsAsFactors = FALSE
          )
        })
        tableaux_formes <- Filter(Negate(is.null), tableaux_formes)
        if (length(tableaux_formes)) {
          chemin_formes_associees <- file.path(output_dir, "formes_associees_par_classe.csv")
          utils::write.csv(
            do.call(rbind, tableaux_formes),
            chemin_formes_associees,
            row.names = FALSE,
            fileEncoding = "UTF-8"
          )
          artifacts$formes_associees_par_classe <- relative_to_output(chemin_formes_associees)
          log_info("Formes associées : fréquences originales par lemme et classe exportées.")
        }
      }
    }, error = function(erreur) {
      log_info(paste0("Formes associées indisponibles : ", conditionMessage(erreur)))
    })

    if (quanteda::ndoc(dfm_ok) < 2) stop("Apres classification, il reste moins de 2 segments classes (hors NA).")
    if (quanteda::nfeat(dfm_ok) < 2) stop("Apres classification, le DFM classe est trop pauvre (moins de 2 termes).")

    specificites_source <- exporter_source_specificites(
      dfm_obj = dfm_ok,
      corpus_obj = filtered_corpus_ok,
      classes = classes_ok,
      output_dir = output_dir,
      config = config
    )
    artifacts$variables_specificites <- relative_to_output(specificites_source$options)
    log_info("Données lexicales compactes préparées pour les analyses de spécificités par modalité.")

    if (scalar_bool(config$expression_utiliser_dictionnaire, FALSE)) {
      expression_df_log <- pipeline$expressions_actives_df
      if (!is.null(expression_df_log) &&
          is.data.frame(expression_df_log) &&
          nrow(expression_df_log) > 0 &&
          "dic_norm" %in% names(expression_df_log)) {
        expr_norm <- unique(tolower(trimws(as.character(expression_df_log$dic_norm))))
        expr_norm <- expr_norm[nzchar(expr_norm)]
        if (length(expr_norm) > 0) {
          feats_ok <- tolower(trimws(as.character(quanteda::featnames(dfm_ok))))
          expr_dans_dfm_ok <- intersect(expr_norm, feats_ok)
          log_info(
            paste0(
              "Expressions (dic_norm) conservées dans le DFM final CHD/AFC : ",
              length(expr_dans_dfm_ok),
              "/",
              length(expr_norm),
              "."
            )
          )
          if ("source_expr" %in% names(expression_df_log)) {
            expr_norm_user <- unique(tolower(trimws(as.character(expression_df_log$dic_norm[expression_df_log$source_expr == "user"]))))
            expr_norm_user <- expr_norm_user[nzchar(expr_norm_user)]
            if (length(expr_norm_user) > 0) {
              expr_user_dans_dfm_ok <- intersect(expr_norm_user, feats_ok)
              log_info(
                paste0(
                  "Expressions utilisateur conservées dans le DFM final CHD/AFC : ",
                  length(expr_user_dans_dfm_ok),
                  "/",
                  length(expr_norm_user),
                  "."
                )
              )
            }
          }
        }
      }
    }

    chronometre$demarrer("statistiques_chd", "Statistiques et CSV CHD", "chd")
    log_info("Statistiques CHD : calcul IRaMuTeQ-lab (contingence classe x terme).", progress = 58)
    res_stats_df <- construire_stats_classes_iramuteq(
      dfm_obj = dfm_ok,
      classes = classes_ok,
      max_p = 1,
      stats_mode = "vectorise"
    )
    res_stats_df$Classe <- normaliser_id_classe_local(res_stats_df$Classe)
    ord_stats <- with(
      res_stats_df,
      order(
        suppressWarnings(as.integer(Classe)),
        -suppressWarnings(as.numeric(chi2)),
        na.last = TRUE
      )
    )
    res_stats_df <- res_stats_df[ord_stats, , drop = FALSE]

    if (!is.null(lexique_fr_df) &&
        "Terme" %in% names(res_stats_df) &&
        exists("construire_type_lexique_fr", mode = "function", inherits = TRUE)) {
      res_stats_df$Type <- construire_type_lexique_fr(res_stats_df$Terme, lexique_fr_df)
      log_info(
        paste0(
          "Lexique ",
          infos_dictionnaire(pipeline$source_dictionnaire)$libelle,
          " utilisé pour typer les termes CHD : ",
          nrow(lexique_fr_df),
          " entrées."
        )
      )
    }
    if (scalar_bool(config$expression_utiliser_dictionnaire, FALSE) &&
        !is.null(pipeline$expressions_actives_df) &&
        "dic_norm" %in% names(pipeline$expressions_actives_df) &&
        "Terme" %in% names(res_stats_df)) {
      expr_stats_norm <- unique(tolower(trimws(as.character(pipeline$expressions_actives_df$dic_norm))))
      expr_stats_norm <- expr_stats_norm[nzchar(expr_stats_norm)]
      stats_terms <- unique(tolower(trimws(as.character(res_stats_df$Terme))))
      stats_terms <- stats_terms[nzchar(stats_terms)]
      expr_visibles_stats <- intersect(expr_stats_norm, stats_terms)
      log_info(
        paste0(
          "Expressions visibles dans les stats CHD exportées : ",
          length(expr_visibles_stats),
          "/",
          length(expr_stats_norm),
          "."
        )
      )
      if ("source_expr" %in% names(pipeline$expressions_actives_df)) {
        expr_user_stats_norm <- unique(tolower(trimws(as.character(
          pipeline$expressions_actives_df$dic_norm[pipeline$expressions_actives_df$source_expr == "user"]
        ))))
        expr_user_stats_norm <- expr_user_stats_norm[nzchar(expr_user_stats_norm)]
        if (length(expr_user_stats_norm) > 0) {
          expr_user_visibles_stats <- intersect(expr_user_stats_norm, stats_terms)
          log_info(
            paste0(
              "Expressions utilisateur visibles dans les stats CHD exportées : ",
              length(expr_user_visibles_stats),
              "/",
              length(expr_user_stats_norm),
              "."
            )
          )
        }
      }
    }
    stats_file <- file.path(output_dir, "stats_par_classe.csv")
    p_log <- if ("p_log" %in% names(res_stats_df)) res_stats_df$p_log else NULL
    res_stats_df$p_affiche <- formatter_p_affiche_batch(res_stats_df$p)
    res_stats_df$p_scientifique <- formatter_p_scientifique_batch(res_stats_df$p, p_log)
    res_stats_df$p_seuil_01 <- formatter_p_seuil_01_batch(res_stats_df$p)
    res_stats_df$p_log <- NULL

    # Identifier explicitement la classe de chaque forme dans le fichier global.
    # Conserver aussi la colonne historique Classe pour les traitements existants.
    res_stats_df <- data.frame(
      classe = as.integer(res_stats_df$Classe),
      res_stats_df,
      check.names = FALSE
    )
    # Reconstituer les profils des variables étoilées pour les inclure dans
    # le MÊME tableau que les formes lexicales, comme dans IRaMuTeQ.
    # La sélection des modalités du graphique AFC ne limite pas ces profils.
    # L'objet res_stats_df lexical reste inchangé pour le concordancier,
    # les réseaux lexicaux, les anti-profils et les autres traitements.
    stats_export_df <- res_stats_df
    stats_variables_etoilees <- tryCatch(
      construire_stats_variables_etoilees_chd(
        corpus_aligne = filtered_corpus_ok,
        classes = classes_ok
      ),
      error = function(e) {
        log_info(paste0(
          "Profils variables étoilées CHD indisponibles : ",
          conditionMessage(e)
        ))
        NULL
      }
    )
    if (is.data.frame(stats_variables_etoilees) &&
        nrow(stats_variables_etoilees) > 0L) {
      stats_variables_etoilees$Classe <- normaliser_id_classe_local(
        stats_variables_etoilees$Classe
      )
      log_p_modalites <- stats_variables_etoilees$p_log
      stats_variables_etoilees$p_affiche <- formatter_p_affiche_batch(
        stats_variables_etoilees$p
      )
      stats_variables_etoilees$p_scientifique <- formatter_p_scientifique_batch(
        stats_variables_etoilees$p, log_p_modalites
      )
      stats_variables_etoilees$p_seuil_01 <- formatter_p_seuil_01_batch(
        stats_variables_etoilees$p
      )
      stats_variables_etoilees$p_log <- NULL
      stats_variables_etoilees <- data.frame(
        classe = as.integer(stats_variables_etoilees$Classe),
        stats_variables_etoilees,
        check.names = FALSE
      )
      stats_export_df <- dplyr::bind_rows(
        stats_export_df, stats_variables_etoilees
      )
      stats_export_df <- stats_export_df[
        order(
          suppressWarnings(as.integer(stats_export_df$classe)),
          -suppressWarnings(as.numeric(stats_export_df$chi2)),
          na.last = TRUE
        ),
        , drop = FALSE
      ]
      log_info(paste0(
        "Profils CHD : ",
        length(unique(stats_variables_etoilees$Terme)),
        " modalités étoilées ajoutées aux tableaux des formes lexicales."
      ))
    }
    ecrire_csv_6_decimales(stats_export_df, stats_file, row.names = FALSE)
    artifacts$stats_par_classe <- relative_to_output(stats_file)

    # Exporter un fichier par classe, regroupant formes et variables étoilées.
    # Les formes/modalités absentes de la classe restent dans le fichier global.
    artifacts$stats_classes <- list()
    artifacts$antiprofils_classes <- list()
    classes_stats <- sort(unique(stats_export_df$classe[!is.na(stats_export_df$classe)]))
    for (numero_classe in classes_stats) {
      lignes_classe <- stats_export_df$classe == numero_classe &
        !is.na(stats_export_df$eff_st) & stats_export_df$eff_st > 0
      statistiques_classe <- stats_export_df[lignes_classe, , drop = FALSE]
      chemin_classe <- file.path(
        output_dir, paste0("stats_classe", numero_classe, ".csv")
      )
      ecrire_csv_6_decimales(statistiques_classe, chemin_classe, row.names = FALSE)
      artifacts$stats_classes[[paste0("classe", numero_classe)]] <-
        relative_to_output(chemin_classe)

      # L'anti-profil contient les formes significativement sous-représentées.
      # Inclure également les formes absentes de la classe (eff_st = 0),
      # dès lors que leur sous-représentation est statistiquement significative.
      lignes_antiprofil <- !is.na(res_stats_df$classe) &
        res_stats_df$classe == numero_classe &
        is.finite(res_stats_df$chi2) & res_stats_df$chi2 < 0 &
        !is.na(res_stats_df$p) & res_stats_df$p < 0.05
      antiprofil_classe <- res_stats_df[lignes_antiprofil, , drop = FALSE]
      antiprofil_classe <- antiprofil_classe[
        order(antiprofil_classe$chi2, na.last = TRUE),
        , drop = FALSE
      ]
      chemin_antiprofil <- file.path(
        output_dir, paste0("antiprofil_classe", numero_classe, ".csv")
      )
      ecrire_csv_6_decimales(antiprofil_classe, chemin_antiprofil, row.names = FALSE)
      artifacts$antiprofils_classes[[paste0("classe", numero_classe)]] <-
        relative_to_output(chemin_antiprofil)
    }
    log_info(paste0(
      "Statistiques CHD exportées : un fichier global, ",
      length(classes_stats), " fichier(s) de classe et ",
      length(artifacts$antiprofils_classes), " fichier(s) d'anti-profil."
    ))
    chronometre$terminer("statistiques_chd")

    # Reproduire le stockage des UCE d'IRaMuTeQ : les segments affichés
    # conservent leurs flexions. La version lemmatisée reste indexée par
    # le même identifiant pour les recherches et les calculs.
    ids_segments <- as.character(quanteda::docnames(filtered_corpus_ok))
    segments_vec <- as.character(filtered_corpus_ok)
    names(segments_vec) <- ids_segments
    segments_analyse <- segments_vec
    idx_chd <- match(ids_segments, names(textes_indexation))
    ok_chd <- !is.na(idx_chd)
    if (any(ok_chd)) {
      segments_analyse[ok_chd] <- as.character(textes_indexation[idx_chd[ok_chd]])
    }
    segments_by_class <- split(segments_vec, classes_ok)
    segments_analyses_by_class <- split(segments_analyse, classes_ok)
    segments_file <- file.path(output_dir, "segments_par_classe.txt")
    writeLines(unlist(lapply(names(segments_by_class), function(cl) c(paste0("Classe ", cl, ":"), unname(segments_by_class[[cl]]), ""))), segments_file)
    artifacts$segments_par_classe <- relative_to_output(segments_file)

    fichier_segments_analyse <- file.path(output_dir, "segments_analyses_par_classe.txt")
    writeLines(unlist(lapply(names(segments_analyses_by_class), function(cl) c(paste0("Classe ", cl, ":"), unname(segments_analyses_by_class[[cl]]), ""))), fichier_segments_analyse)
    artifacts$segments_analyses_par_classe <- relative_to_output(fichier_segments_analyse)

    # La table d'alignement n'altère ni la matrice DFM ni les classes.
    # Elle conserve un lien vers le document du fichier source inchangé.
    variables_segments <- quanteda::docvars(filtered_corpus_ok)
    documents_source <- if ("segment_source" %in% names(variables_segments)) {
      as.character(variables_segments$segment_source)
    } else {
      rep("", length(ids_segments))
    }
    documents_source[is.na(documents_source)] <- ""
    table_segments_sources <- data.frame(
      segment_id = ids_segments,
      document_source = documents_source,
      classe = as.character(classes_ok),
      texte_avant_lemmatisation = unname(segments_vec),
      texte_analyse = unname(segments_analyse),
      stringsAsFactors = FALSE
    )
    fichier_correspondance <- file.path(output_dir, "correspondance_segments_chd.csv")
    utils::write.csv(table_segments_sources, fichier_correspondance, row.names = FALSE, fileEncoding = "UTF-8")
    artifacts$correspondance_segments_chd <- relative_to_output(fichier_correspondance)

    dossier_interne <- file.path(output_dir, ".internal")
    dir.create(dossier_interne, showWarnings = FALSE, recursive = TRUE)
    saveRDS(table_segments_sources, file.path(dossier_interne, "segments_sources_chd.rds"), compress = "gzip")
    log_info("Segments CHD : textes avant lemmatisation, textes analysés et correspondance avec le corpus original conservés.")

    dendrogram_width <- clamp_int(
      scalar_int(config$chd_dendrogram_width_px, 1400L, 1200L),
      1200L,
      2400L
    )
    dendrogram_height <- clamp_int(
      scalar_int(config$chd_dendrogram_height_px, as.integer(round(dendrogram_width * 0.52)), 620L),
      620L,
      1400L
    )

    chronometre$demarrer("dendrogramme", "Dendrogramme IRaMuTeQ", "chd")
    chd_png <- file.path(output_dir, "dendrogramme_chd.png")
    grDevices::png(chd_png, width = dendrogram_width, height = dendrogram_height, res = 180)
    tracer_dendrogramme_iramuteq_ui(
      rv = list(
        res = list(
          chd = chd,
          terminales = classes_info$terminales,
          classes = classes
        ),
        filtered_corpus = filtered_corpus_ok,
        res_stats_df = res_stats_df
      ),
      top_n_terms = 4,
      orientation = "horizontal",
      style_affichage = "iramuteq_bars"
    )
    grDevices::dev.off()
    artifacts$dendrogramme_chd <- relative_to_output(chd_png)
    log_info("Export du dendrogramme IRaMuTeQ terminé.", progress = 63)
    chronometre$terminer("dendrogramme")

    # Export technique de l'arbre complet, y compris les branches notées 0.
    # Ce rendu n'est plus affiché dans l'interface et ne doit pas bloquer
    # les résultats CHD lorsque son export graphique rencontre une erreur.
    tryCatch({
    diagnostics_arbre <- chd$diagnostics_divisions
    mode_arbre_diagnostic <- is.data.frame(diagnostics_arbre) &&
      nrow(diagnostics_arbre) > 0L
    if (isTRUE(mode_arbre_diagnostic)) {
      donnees_arbre <- preparer_arbre_divisions_depuis_diagnostics(
        diagnostics_arbre, classes_info$terminales
      )
      log_info("Arbre des divisions CHD : construction depuis les bipartitions enregistrées.")
    } else {
      donnees_arbre <- preparer_arbre_divisions_chd(chd, classes_info$terminales)
      log_info("Arbre des divisions CHD : construction depuis les filiations historiques.")
    }
    largeur_arbre <- max(1400L, dendrogram_width)
    hauteur_arbre <- as.integer(max(
      720L, min(3200L, length(donnees_arbre$feuilles) * 55L)
    ))
    for (format_arbre in c("png", "svg")) {
      chemin_arbre <- file.path(output_dir, paste0("arbre_divisions_chd.", format_arbre))
      erreur_arbre <- NULL
      succes_arbre <- tryCatch({
        if (identical(format_arbre, "png")) {
          grDevices::png(
            chemin_arbre, width = largeur_arbre,
            height = hauteur_arbre, res = 140
          )
        } else {
          grDevices::svg(
            chemin_arbre, width = largeur_arbre / 110,
            height = hauteur_arbre / 110, pointsize = 12
          )
        }
        tryCatch({
          if (isTRUE(mode_arbre_diagnostic)) {
            tracer_arbre_divisions_depuis_diagnostics(donnees_arbre)
          } else {
            tracer_arbre_divisions_chd(chd, classes_info$terminales, donnees_arbre)
          }
        }, finally = grDevices::dev.off())
        isTRUE(file.exists(chemin_arbre) &&
                 file.info(chemin_arbre)$size > 0L)
      }, error = function(e) {
        erreur_arbre <<- conditionMessage(e)
        FALSE
      })
      if (isTRUE(succes_arbre)) {
        artifacts[[paste0("arbre_divisions_chd_", format_arbre)]] <-
          relative_to_output(chemin_arbre)
        log_info(paste0(
          "Arbre des divisions CHD : fichier ",
          basename(chemin_arbre), " généré (",
          file.info(chemin_arbre)$size, " octets)."
        ))
      } else {
        message_arbre <- paste0(
          "Arbre des divisions CHD : impossible de produire ",
          basename(chemin_arbre), if (is.null(erreur_arbre)) "" else
            paste0(" : ", erreur_arbre)
        )
        log_info(message_arbre)
        # L'échec est signalé, mais les autres résultats CHD restent disponibles.
      }
    }
    }, error = function(e) {
      log_info(paste0(
        "Arbre des divisions CHD : export technique indisponible : ",
        conditionMessage(e),
        ". La classification et les autres sorties sont conservées."
      ))
    })


    # Le graphique lexical reprend la disposition de plot.dendro.prof()
    # dans IRaMuTeQ 3.0, à partir de la CHD et des chi-deux déjà calculés.
    # Il ne remplace ni le dendrogramme actuel ni l'arbre des divisions.
    tryCatch({
      donnees_profils <- preparer_dendrogramme_profils_iramuteq(
        chd_obj = chd,
        terminales = classes_info$terminales,
        classes = classes,
        res_stats_df = res_stats_df,
        nb_mots = 60L
      )
      nombre_mots <- max(vapply(
        donnees_profils$mots_par_classe,
        function(x) if (is.data.frame(x)) nrow(x) else 0L,
        integer(1)
      ))
      largeur_profils <- as.integer(max(1800L, dendrogram_width))
      hauteur_profils <- as.integer(min(3600L, max(1700L, 750L + 46L * nombre_mots)))

      # Un seul export lexical : PNG. Effacer l'éventuel SVG résiduel.
      chemin_profils_svg <- file.path(output_dir, "dendrogramme_chd_profils.svg")
      if (file.exists(chemin_profils_svg)) unlink(chemin_profils_svg)
      chemin_profils_png <- file.path(output_dir, "dendrogramme_chd_profils.png")
      succes_profils <- tryCatch({
        grDevices::png(
          chemin_profils_png,
          width = largeur_profils,
          height = hauteur_profils,
          res = 150,
          bg = "white"
        )
        tryCatch(
          tracer_dendrogramme_profils_iramuteq(
            chd_obj = chd,
            terminales = classes_info$terminales,
            classes = classes,
            res_stats_df = res_stats_df,
            nb_mots = 60L,
            donnees = donnees_profils
          ),
          finally = grDevices::dev.off()
        )
        isTRUE(file.exists(chemin_profils_png) &&
                 file.info(chemin_profils_png)$size > 0L)
      }, error = function(e) {
        log_info(paste0(
          "Dendrogramme lexical IRaMuTeQ (png) indisponible : ",
          conditionMessage(e)
        ))
        FALSE
      })
      if (isTRUE(succes_profils)) {
        artifacts$dendrogramme_chd_profils_png <-
          relative_to_output(chemin_profils_png)
      }
      log_info("Dendrogramme lexical IRaMuTeQ : export PNG traité.")
    }, error = function(e) {
      log_info(paste0(
        "Dendrogramme lexical IRaMuTeQ indisponible : ", conditionMessage(e)
      ))
    })

    # Le dendrogramme factoextra n'est plus calculé ni exporté.
    # Le dendrogramme IRaMuTeQ demeure le seul rendu CHD.

    chronometre$demarrer("concordancier", "Concordancier HTML", "chd")
    html_file <- file.path(output_dir, "segments_par_classe.html")
    textes_index_ok <- textes_indexation[quanteda::docnames(dfm_ok)]
    names(textes_index_ok) <- quanteda::docnames(dfm_ok)
    args_concordancier <- list(
      chemin_sortie = html_file,
      segments_by_class = segments_by_class,
      res_stats_df = res_stats_df,
      max_p = if (scalar_bool(config$filtrer_affichage_pvalue, TRUE)) 0.05 else 1,
      filtrer_pvalue = scalar_bool(config$filtrer_affichage_pvalue, TRUE),
      textes_indexation = textes_index_ok,
      rv = list(lexique_fr_df = lexique_fr_df)
    )

    html_genere <- tryCatch(
      do.call(generer_concordancier_iramuteq_html, args_concordancier),
      error = function(e) {
        log_info(paste0("Concordancier HTML : échec de la première génération - ", e$message))
        NA_character_
      }
    )

    candidats_html <- unique(c(
      html_genere,
      html_file,
      file.path(output_dir, "concordancier.html")
    ))
    candidats_html <- candidats_html[is.character(candidats_html) & !is.na(candidats_html) & nzchar(candidats_html)]
    html_existants <- candidats_html[file.exists(candidats_html)]

    if (length(html_existants) == 0) {
      html_fallback <- file.path(output_dir, "concordancier.html")
      args_concordancier$chemin_sortie <- html_fallback
      log_info("Concordancier HTML introuvable après la première génération. Nouvelle tentative vers exports/concordancier.html.")
      html_retry <- tryCatch(
        do.call(generer_concordancier_iramuteq_html, args_concordancier),
        error = function(e) {
          log_info(paste0("Concordancier HTML : échec de la relance - ", e$message))
          NA_character_
        }
      )

      candidats_retry <- unique(c(html_retry, html_fallback, html_genere, html_file))
      candidats_retry <- candidats_retry[is.character(candidats_retry) & !is.na(candidats_retry) & nzchar(candidats_retry)]
      html_existants <- candidats_retry[file.exists(candidats_retry)]
    }

    if (length(html_existants) > 0) {
      artifacts$concordancier_html <- relative_to_output(html_existants[[1]])
      log_info(paste0("Concordancier HTML valide : ", html_existants[[1]]), progress = 66)
    } else {
      html_diag <- file.path(output_dir, "concordancier.html")
      diag_lines <- c(
        "<html><head><meta charset='utf-8'/>",
        "<style>body{font-family:Arial,sans-serif;line-height:1.5;padding:1rem 1.2rem;} code{background:#f7f7f7;padding:.1rem .3rem;border-radius:3px;}</style>",
        "</head><body>",
        "<h2>Concordancier indisponible</h2>",
        "<p>Le concordancier HTML n'a pas pu être généré automatiquement pour cette analyse.</p>",
        "<p>Vérifiez le journal de l'analyse puis relancez si nécessaire.</p>",
        paste0("<p><strong>Dossier d'exports :</strong> <code>", htmltools::htmlEscape(output_dir), "</code></p>"),
        "</body></html>"
      )
      ok_diag <- tryCatch({
        writeLines(diag_lines, html_diag, useBytes = TRUE)
        file.exists(html_diag)
      }, error = function(e) {
        log_info(paste0("Concordancier HTML : impossible d'écrire le fichier de diagnostic - ", e$message))
        FALSE
      })

      if (isTRUE(ok_diag)) {
        artifacts$concordancier_html <- relative_to_output(html_diag)
        log_info(paste0("Concordancier HTML de diagnostic généré : ", html_diag), progress = 66)
      } else {
        log_info("Concordancier HTML indisponible après toutes les tentatives.", progress = 66)
      }
    }

    chronometre$terminer("concordancier")
    chronometre$demarrer("wordcloud", "Nuages de mots", "chd")
    wordcloud_dir <- file.path(output_dir, "wordclouds")
    dir.create(wordcloud_dir, recursive = TRUE, showWarnings = FALSE)
    classes_uniques <- sort(unique(classes_ok))
    generer_wordclouds_iramuteq(
      res_stats_df = res_stats_df,
      classes_uniques = classes_uniques,
      wordcloud_dir = wordcloud_dir,
      top_n = scalar_int(config$top_n, 20L, 5L),
      filtrer_pvalue = scalar_bool(config$filtrer_affichage_pvalue, TRUE),
      max_p = 0.05
    )
    artifacts$wordclouds <- unname(vapply(list.files(wordcloud_dir, pattern = "\\.png$", full.names = TRUE), relative_to_output, character(1)))
    log_info("Mode IRaMuTeQ-lab : nuages de mots générés via wordcloud_iramuteq.R.", progress = 67)
    chronometre$terminer("wordcloud")

    if (is.list(res_ira$simple_discriminant_selection)) {
      tryCatch({
        discrimination_simple_exports <- exporter_discrimination_simple_iramuteq(res_ira$simple_discriminant_selection, output_dir)
        artifacts$discrimination_simple <- list(
          metrics_csv = relative_to_output(discrimination_simple_exports$metrics_csv),
          summary_json = relative_to_output(discrimination_simple_exports$summary_json),
          score_png = relative_to_output(discrimination_simple_exports$score_png)
        )
        log_info("Exports Auto discriminante generes.", progress = 69)
      }, error = function(e) {
        log_info(paste0("Exports Auto discriminante indisponibles : ", e$message))
      })
    }

    log_info("Exports CHD générés.", progress = 70)
  }

  if (run_afc && !is.null(classes)) {
    log_info("Calcul AFC.", progress = 74)
    chronometre$demarrer("afc_total", "Ensemble des traitements AFC", "total")
    afc_dir <- file.path(output_dir, "afc")
    dir.create(afc_dir, recursive = TRUE, showWarnings = FALSE)
    # Comme dans IRaMuTeQ 3.0, les formes actives retenues construisent
    # l'AFC sans filtrage préalable par p-value ni sélection des 400 premières
    # formes. Le filtre de significativité n'agit que sur les rendus optionnels.
    groupes_docs <- quanteda::docvars(filtered_corpus_ok)$Classes
    nb_formes_afc <- quanteda::nfeat(dfm_ok)
    log_info(paste0(
      "AFC : calcul factoriel sur les ", nb_formes_afc,
      " formes actives retenues, sans sélection préalable par p-value."
    ), progress = 75)

    chronometre$demarrer("afc_calcul", "Calcul AFC classes-termes", "afc")
    afc_obj <- executer_afc_classes(
      dfm_obj = dfm_ok,
      groupes = groupes_docs,
      termes_cibles = NULL,
      max_termes = nb_formes_afc,
      seuil_p = 0.05,
      rv = NULL
    )

    chronometre$terminer("afc_calcul")
    if (!is.null(afc_obj$termes_stats) && !is.null(res_stats_df)) {
      df_m <- afc_obj$termes_stats
      df_m$Classe_num <- suppressWarnings(as.numeric(gsub("^Classe\\s+", "", as.character(df_m$Classe_max))))
      rs <- res_stats_df

      rs2 <- rs[, intersect(c("Terme", "Classe", "chi2", "p", "frequency", "docprop", "lr"), names(rs)), drop = FALSE]
      rs2$Classe <- as.numeric(rs2$Classe)

      m <- merge(
        df_m,
        rs2,
        by.x = c("Terme", "Classe_num"),
        by.y = c("Terme", "Classe"),
        all.x = TRUE,
        suffixes = c("_global", "_stats")
      )

      if ("chi2" %in% names(m)) {
        df_m$chi2 <- ifelse(is.na(m$chi2), df_m$chi2, m$chi2)
      }
      if ("p" %in% names(m)) {
        df_m$p_value <- ifelse(is.na(m$p), df_m$p_value, m$p)
      }

      df_m$Classe_num <- NULL
      afc_obj$termes_stats <- df_m
    }

    chronometre$demarrer("afc_exemples", "Segments exemples AFC", "afc")
    afc_obj$termes_stats <- tryCatch(
      construire_segments_exemples_afc(afc_obj$termes_stats, dfm_obj = dfm_ok, corpus_obj = filtered_corpus_ok),
      error = function(e_seg) {
        log_info(paste0("AFC classes x termes : enrichissement des segments ignoré (", e_seg$message, ")."))
        afc_obj$termes_stats
      }
    )

    chronometre$terminer("afc_exemples")
    mots_reperes_axes_final <- NULL
    termes_reperes_axes_final <- character(0)
    if (identical(classes_mode, "discrimination_simple") &&
        is.list(res_ira$simple_discriminant_selection) &&
        !is.null(res_stats_df)) {
      mots_reperes_axes_final <- tryCatch(
        extraire_mots_reperes_axes_discrimination_simple_iramuteq(
          afc_obj = afc_obj,
          res_stats_df = res_stats_df,
          top_n = 5L,
          p_seuil = 0.05
        ),
        error = function(e_reperes) {
          log_info(paste0("Auto discriminante : mots reperes AFC indisponibles (", e_reperes$message, ")."))
          NULL
        }
      )
      if (is.data.frame(mots_reperes_axes_final) &&
          "terme" %in% names(mots_reperes_axes_final)) {
        termes_reperes_axes_final <- unique(as.character(mots_reperes_axes_final$terme))
        termes_reperes_axes_final <- termes_reperes_axes_final[
          !is.na(termes_reperes_axes_final) & nzchar(termes_reperes_axes_final)
        ]
      }
    }

    afc_classes_png <- NULL
    afc_termes_png <- NULL
    afc_extremes_png <- NULL
    termes_extremes_afc <- tryCatch(
      selectionner_termes_extremes_afc(
        afc_obj = afc_obj,
        stats_df = res_stats_df,
        top_n = 3L,
        p_seuil = 0.05
      ),
      error = function(e_extremes) {
        log_info(paste0("AFC termes extremes indisponible : ", e_extremes$message))
        data.frame(classe = character(), terme = character(), x = numeric(), y = numeric(), distance_origine = numeric(), chi2 = numeric(), p_value = numeric(), stringsAsFactors = FALSE)
      }
    )
    # Calculer d'abord les formes passives pour fixer une échelle commune
    # aux quatre graphiques AFC : classes, actifs, extrêmes, supplémentaires.
    chronometre$demarrer("afc_morphologie", "Projections grammaticales AFC", "afc")
    afc_morpho <- tryCatch({
      lexique_morpho <- lexique_fr_df
      if (is.null(lexique_morpho) &&
          !identical(scalar_chr(config$source_dictionnaire, "lexique_fr"), "spacy")) {
        lexique_morpho <- charger_lexique(
          repo_root, scalar_chr(config$source_dictionnaire, "lexique_fr")
        )
      }
      preparer_vues_morphologiques_afc(
        afc_obj = afc_obj,
        dfm_actif = dfm_ok,
        tok_corpus = tok,
        groupes = groupes_docs,
        lexique_df = lexique_morpho,
        frequence_minimale = scalar_int(config$min_docfreq, 3L, 1L),
        categories_supplementaires = if (identical(
          scalar_chr(config$source_dictionnaire, "lexique_fr"), "spacy"
        )) {
          # Les catégories du key.cfg ne s'appliquent pas aux POS universels spaCy.
          character(0)
        } else if ("pos_lexique_supplementaires" %in% names(config)) {
          unlist(config$pos_lexique_supplementaires, use.names = FALSE)
        } else {
          .categories_supplementaires_iramuteq3
        },
        categories_actives = unique(c(
          sub("^AUTRE_FORME$", "NR", toupper(unlist(config$pos_lexique_a_conserver, use.names = FALSE))),
          if (scalar_bool(config$morpho_conserver_hors_lexique, TRUE)) "NR"
        )),
        formes_auxiliaires_forcees = identifier_formes_auxiliaires_cochees(
          lexique_morpho, config, scalar_chr(config$source_dictionnaire, "lexique_fr")
        ),
        formes_verbes_sup_forcees = identifier_formes_verbes_sup_cochees(
          lexique_morpho, config, scalar_chr(config$source_dictionnaire, "lexique_fr")
        )
      )
    }, error = function(e) {
      log_info(paste0("AFC morphologique indisponible : ", conditionMessage(e)))
      NULL
    })

    chronometre$terminer("afc_morphologie")
    limites_afc_communes <- calculer_limites_communes_afc(
      afc_obj,
      coordonnees_supplementaires = if (is.list(afc_morpho) &&
        is.list(afc_morpho$supplementaires)) {
        afc_morpho$supplementaires$colcoord
      } else {
        NULL
      }
    )
    log_info(paste0(
      "AFC : échelle commune des quatre vues : X [",
      paste(round(limites_afc_communes$xlim, 4), collapse = ", "),
      "] ; Y [",
      paste(round(limites_afc_communes$ylim, 4), collapse = ", "),
      "]."
    ))

    if (coords_have_at_least_one_axis(afc_obj$rowcoord) && coords_have_at_least_one_axis(afc_obj$colcoord)) {
      activer_repel <- scalar_bool(config$afc_reduire_chevauchement, TRUE)
      affichage_ggrepel <- scalar_bool(config$afc_affichage_ggrepel, FALSE)
      log_info(paste0("Placement des étiquettes AFC : ", if (!activer_repel) "sans anti-chevauchement" else if (affichage_ggrepel) "ggrepel" else "spirale classique", "."))
      taille_sel <- scalar_chr(config$afc_taille_mots, "frequency")
      if (!taille_sel %in% c("frequency", "chi2")) taille_sel <- "frequency"
      top_termes <- 120L

      afc_classes_png <- file.path(afc_dir, "afc_classes.png")
      afc_termes_png <- file.path(afc_dir, "afc_termes.png")
      chronometre$demarrer("png_classes", "Graphique AFC classes", "afc")
      grDevices::png(afc_classes_png, width = 2000, height = 1600, res = 180, bg = "#F2F3F5")
      # Définir aussi le fond de la zone de tracé, et pas seulement les marges du PNG.
      graphics::par(bg = "#F2F3F5")
      tryCatch(
        tracer_afc_classes_seules(
          afc_obj,
          axes = c(1, 2),
          cex_labels = 1.05,
          top_termes = top_termes,
          termes_forces = termes_reperes_axes_final,
          xlim_zoom = limites_afc_communes$xlim,
          ylim_zoom = limites_afc_communes$ylim
        ),
        error = function(e) {
          plot.new()
          text(0.5, 0.5, paste0("AFC classes indisponible : ", e$message), cex = 1.0)
          log_info(paste0("AFC classes : rendu de secours utilise (", e$message, ")."))
        }
      )
      grDevices::dev.off()
      chronometre$terminer("png_classes")
      chronometre$demarrer("png_termes", "Graphique AFC termes et étiquettes", "afc")
      grDevices::png(afc_termes_png, width = 2000, height = 1600, res = 180, bg = "#F2F3F5")
      # Définir aussi le fond de la zone de tracé, et pas seulement les marges du PNG.
      graphics::par(bg = "#F2F3F5")
      tryCatch(
        tracer_afc_classes_termes(
          afc_obj,
          axes = c(1, 2),
          top_termes = top_termes,
          termes_forces = termes_reperes_axes_final,
          taille_sel = taille_sel,
          activer_repel = activer_repel,
          affichage_ggrepel = affichage_ggrepel,
          # Ne plus tracer de points sous les mots dans l'AFC des formes actives.
          afficher_points_termes = FALSE,
          fichier_non_traces = file.path(afc_dir, "afc_termes_notplotted.csv"),
          xlim_zoom = limites_afc_communes$xlim,
          ylim_zoom = limites_afc_communes$ylim
        ),
        error = function(e) {
          plot.new()
          text(0.5, 0.5, paste0("AFC termes indisponible : ", e$message), cex = 1.0)
          log_info(paste0("AFC termes : rendu de secours utilise (", e$message, ")."))
        }
      )
      grDevices::dev.off()
      chronometre$terminer("png_termes")
      chronometre$demarrer("png_extremes", "Graphique AFC termes extrêmes", "afc")
      afc_extremes_png <- file.path(afc_dir, "afc_termes_extremes.png")
      grDevices::png(afc_extremes_png, width = 2000, height = 1600, res = 180, bg = "#F2F3F5")
      # Définir aussi le fond de la zone de tracé, et pas seulement les marges du PNG.
      graphics::par(bg = "#F2F3F5")
      tryCatch(
        {
          # Reuse the official AFC terms renderer. Only its term list is
          # narrowed; coordinates, axes, colours and label placement stay identical.
          afc_extremes_obj <- afc_obj
          termes_extremes <- unique(as.character(termes_extremes_afc$terme))
          termes_extremes <- termes_extremes[!is.na(termes_extremes) & nzchar(termes_extremes)]
          normaliser_termes_extremes <- function(values) tolower(trimws(as.character(values)))
          keep_extremes <- normaliser_termes_extremes(afc_extremes_obj$termes_stats$Terme) %in% normaliser_termes_extremes(termes_extremes)
          afc_extremes_obj$termes_stats <- afc_extremes_obj$termes_stats[keep_extremes, , drop = FALSE]
          tracer_afc_classes_termes(
            afc_extremes_obj,
            axes = c(1, 2),
            top_termes = max(1L, length(termes_extremes)),
            termes_forces = termes_extremes,
            taille_sel = taille_sel,
            activer_repel = activer_repel,
            affichage_ggrepel = affichage_ggrepel,
            xlim_zoom = limites_afc_communes$xlim,
            ylim_zoom = limites_afc_communes$ylim
          )
        },
        error = function(e) {
          plot.new()
          text(0.5, 0.5, paste0("AFC termes extremes indisponible : ", e$message), cex = 1.0)
          log_info(paste0("AFC termes extremes : rendu de secours utilise (", e$message, ")."))
        }
      )
      grDevices::dev.off()
      chronometre$terminer("png_extremes")
      if (coords_have_two_axes(afc_obj$rowcoord) && coords_have_two_axes(afc_obj$colcoord)) {
        log_info("AFC classes x termes : calcul terminé.", progress = 78)
      } else {
        log_info("AFC classes x termes : un seul axe disponible, export PNG en projection 1D.", progress = 78)
      }
    } else {
      log_info("AFC classes/termes : aucun axe exploitable, graphiques PNG ignorés.")
    }

    chronometre$demarrer("afc_csv", "Exports CSV AFC", "afc")
    ecrire_csv_6_decimales(afc_obj$table, file.path(afc_dir, "table_classes_termes.csv"), row.names = TRUE)
    ecrire_csv_6_decimales(afc_obj$rowcoord, file.path(afc_dir, "coords_classes.csv"), row.names = TRUE)
    ecrire_csv_6_decimales(afc_obj$colcoord, file.path(afc_dir, "coords_termes.csv"), row.names = TRUE)
    ecrire_csv_6_decimales(afc_obj$termes_stats, file.path(afc_dir, "stats_termes.csv"), row.names = FALSE)
    ecrire_csv_6_decimales(termes_extremes_afc, file.path(afc_dir, "termes_extremes_afc.csv"), row.names = FALSE)
    chronometre$terminer("afc_csv")
    graph_interactif_file <- file.path(afc_dir, "graph_interactif.json")
    graph_interactif_leaflet_file <- file.path(afc_dir, "graph_interactif_leaflet.html")
    chronometre$demarrer("afc_json", "Graphe interactif AFC JSON", "afc")
    tryCatch(
      ecrire_graph_interactif_afc(
        coords_classes_file = file.path(afc_dir, "coords_classes.csv"),
        coords_termes_file = file.path(afc_dir, "coords_termes.csv"),
        stats_termes_file = file.path(afc_dir, "stats_termes.csv"),
        output_file = graph_interactif_file,
        seuil_p = 0.05,
        top_termes = 120L
      ),
      error = function(e) {
        graph_interactif_file <<- NULL
        log_info(paste0("Graphe AFC interactif indisponible : ", e$message))
      }
    )
    chronometre$terminer("afc_json")
    chronometre$demarrer("afc_leaflet", "Carte AFC Leaflet HTML", "afc")
    tryCatch(
      ecrire_graph_interactif_leaflet_afc(
        coords_classes_file = file.path(afc_dir, "coords_classes.csv"),
        coords_termes_file = file.path(afc_dir, "coords_termes.csv"),
        stats_termes_file = file.path(afc_dir, "stats_termes.csv"),
        output_file = graph_interactif_leaflet_file,
        seuil_p = 0.05,
        top_termes = 120L
      ),
      error = function(e) {
        graph_interactif_leaflet_file <<- NULL
        log_info(paste0("Carte AFC Leaflet indisponible : ", e$message))
      }
    )
    chronometre$terminer("afc_leaflet")
    if (identical(classes_mode, "discrimination_simple") &&
        is.list(res_ira$simple_discriminant_selection) &&
        is.data.frame(mots_reperes_axes_final)) {
      tryCatch(
        exporter_discrimination_simple_iramuteq(
          res_ira$simple_discriminant_selection,
          output_dir,
          mots_reperes_axes = mots_reperes_axes_final
        ),
        error = function(e_reperes_export) {
          log_info(paste0("Auto discriminante : synchronisation des mots reperes AFC ignoree (", e_reperes_export$message, ")."))
        }
      )
    }
    if (!is.null(afc_obj$ca$eig)) {
      ecrire_csv_6_decimales(as.data.frame(afc_obj$ca$eig), file.path(afc_dir, "valeurs_propres.csv"), row.names = TRUE)
    }

    artifacts$afc <- list(
      afc_classes_png = relative_to_output(afc_classes_png),
      afc_termes_png = relative_to_output(afc_termes_png),
      afc_termes_extremes_png = if (!is.null(afc_extremes_png)) relative_to_output(afc_extremes_png) else NULL,
      termes_extremes_afc_csv = relative_to_output(file.path(afc_dir, "termes_extremes_afc.csv")),
      graph_interactif_json = if (!is.null(graph_interactif_file)) relative_to_output(graph_interactif_file) else NULL,
      graph_interactif_leaflet_html = if (!is.null(graph_interactif_leaflet_file)) relative_to_output(graph_interactif_leaflet_file) else NULL,
      coords_termes_csv = relative_to_output(file.path(afc_dir, "coords_termes.csv")),
      termes_non_traces_csv = if (file.exists(file.path(afc_dir, "afc_termes_notplotted.csv"))) {
        relative_to_output(file.path(afc_dir, "afc_termes_notplotted.csv"))
      } else {
        NULL
      },
      stats_termes_csv = relative_to_output(file.path(afc_dir, "stats_termes.csv")),
      valeurs_propres_csv = relative_to_output(file.path(afc_dir, "valeurs_propres.csv"))
    )


    # Les catégories grammaticales sélectionnées comme supplémentaires
    # sont projetées passivement sur les axes factoriels des formes actives.
    # ADJ et ADV y figurent lorsqu'elles sont retirées des formes actives.
    # Aucun graphique particulier ADJ/ADV n'est créé.

    if (is.list(afc_morpho)) {
      repulsion_classique <- scalar_bool(config$afc_reduire_chevauchement, TRUE)
      utiliser_ggrepel <- scalar_bool(config$afc_affichage_ggrepel, FALSE)
      mode_taille <- scalar_chr(config$afc_taille_mots, "frequency")
      if (!mode_taille %in% c("frequency", "chi2")) mode_taille <- "frequency"

      exporter_vue_morphologique <- function(obj, nom, description) {
        if (is.null(obj) || is.null(obj$colcoord) ||
            nrow(obj$colcoord) < 2L || nrow(obj$termes_stats) < 2L) {
          log_info(paste0(description, " : nombre de termes insuffisant."))
          return(NULL)
        }
        chemin_png <- file.path(afc_dir, paste0("afc_", nom, ".png"))
        chemin_non_traces <- file.path(afc_dir, paste0("afc_", nom, "_notplotted.csv"))
        grDevices::png(chemin_png, width = 2000, height = 1600, res = 180, bg = "#F2F3F5")
        # Définir aussi le fond de la zone de tracé, et pas seulement les marges du PNG.
        graphics::par(bg = "#F2F3F5")
        ok_graphique <- tryCatch({
          tracer_afc_classes_termes(
            obj, axes = c(1, 2), top_termes = 120L,
            taille_sel = mode_taille,
            activer_repel = repulsion_classique,
            affichage_ggrepel = utiliser_ggrepel,
            xlim_zoom = limites_afc_communes$xlim,
            ylim_zoom = limites_afc_communes$ylim,
            fichier_non_traces = chemin_non_traces
          )
          TRUE
        }, error = function(e) {
          log_info(paste0(description, " : ", conditionMessage(e)))
          FALSE
        })
        grDevices::dev.off()
        if (!ok_graphique) {
          unlink(chemin_png)
          return(NULL)
        }
        chemin_coords <- file.path(afc_dir, paste0("coords_", nom, ".csv"))
        chemin_stats <- file.path(afc_dir, paste0("stats_", nom, ".csv"))
        ecrire_csv_6_decimales(obj$colcoord, chemin_coords, row.names = TRUE)
        ecrire_csv_6_decimales(obj$termes_stats, chemin_stats, row.names = FALSE)
        log_info(paste0(description, " : ", nrow(obj$colcoord), " formes disponibles."))
        list(
          png = relative_to_output(chemin_png),
          coords_csv = relative_to_output(chemin_coords),
          stats_csv = relative_to_output(chemin_stats),
          notplotted_csv = if (file.exists(chemin_non_traces)) {
            relative_to_output(chemin_non_traces)
          } else NULL
        )
      }

      artifacts$afc$formes_supplementaires <- exporter_vue_morphologique(
        afc_morpho$supplementaires,
        "formes_supplementaires", "AFC des formes supplémentaires"
      )
    }
    chronometre$demarrer("afc_variables", "AFC variables étoilées", "afc")
    afc_vars_obj <- tryCatch(
      executer_afc_variables_etoilees(
        corpus_aligne = filtered_corpus_ok,
        groupes = classes_ok,
        max_modalites = 400,
        # Le seuil fixe n'agit que sur les modalités dessinées.
        seuil_p = if (scalar_bool(config$filtrer_affichage_pvalue, TRUE)) 0.05 else 1,
        variables_etoilees = as_char_vec(config$afc_variables_etoilees, character(0)),
        modalites_etoilees = as_char_vec(config$afc_modalites_etoilees, character(0)),
        rv = NULL
      ),
      error = function(e) NULL
    )
    chronometre$terminer("afc_variables")
    if (!is.null(afc_vars_obj) && !is.null(afc_vars_obj$ca)) {
      activer_repel2 <- scalar_bool(config$afc_reduire_chevauchement, TRUE)
      affichage_ggrepel2 <- scalar_bool(config$afc_affichage_ggrepel, FALSE)
      top_mod <- 120L
      afc_vars_png <- file.path(afc_dir, "afc_variables_etoilees.png")
      chronometre$demarrer("png_modalites", "Graphique AFC variables étoilées", "afc")
      grDevices::png(afc_vars_png, width = 2000, height = 1600, res = 180, bg = "#F2F3F5")
      # Définir aussi le fond de la zone de tracé, et pas seulement les marges du PNG.
      graphics::par(bg = "#F2F3F5")
      tryCatch(
        {
          if (!coords_have_at_least_one_axis(afc_vars_obj$rowcoord) || !coords_have_at_least_one_axis(afc_vars_obj$colcoord)) {
            .tracer_modalites_etoilees_repli(
              afc_vars_obj$modalites_stats,
              top_modalites = top_mod,
              message = "Coordonnées AFC insuffisantes : affichage de secours par fréquence."
            )
          } else {
            if (!coords_have_two_axes(afc_vars_obj$rowcoord) || !coords_have_two_axes(afc_vars_obj$colcoord)) {
              log_info("AFC variables étoilées : un seul axe disponible, graphique de secours par fréquence.")
            }
            tracer_afc_variables_etoilees(
              afc_vars_obj,
              axes = c(1, 2),
              top_modalites = top_mod,
              activer_repel = activer_repel2,
              affichage_ggrepel = affichage_ggrepel2
            )
          }
        },
        error = function(e) {
          plot.new()
          text(0.5, 0.5, paste0("AFC variables etoilees indisponible : ", e$message), cex = 1.0)
          log_info(paste0("AFC variables etoilees : rendu de secours utilise (", e$message, ")."))
          try(
            .tracer_modalites_etoilees_repli(
              afc_vars_obj$modalites_stats,
              top_modalites = top_mod,
              message = "Projection AFC indisponible : affichage de secours par fréquence."
            ),
            silent = TRUE
          )
        }
      )
      grDevices::dev.off()
      chronometre$terminer("png_modalites")
      if (coords_have_at_least_one_axis(afc_vars_obj$rowcoord) && coords_have_at_least_one_axis(afc_vars_obj$colcoord)) {
        if (coords_have_two_axes(afc_vars_obj$rowcoord) && coords_have_two_axes(afc_vars_obj$colcoord)) {
          log_info("AFC variables étoilées : calcul terminé.", progress = 80)
        } else {
          log_info("AFC variables étoilées : un seul axe disponible, export PNG de secours généré.", progress = 80)
        }
      } else {
        log_info("AFC variables étoilées : coordonnées insuffisantes, export PNG de secours généré.", progress = 80)
      }
      # Présenter les statistiques exportées avec des libellés lisibles,
      # sans modifier les colonnes internes nécessaires aux graphiques AFC.
      stats_modalites_export <- afc_vars_obj$modalites_stats
      if ("frequency" %in% names(stats_modalites_export)) {
        # Les fréquences sont des effectifs de segments : aucune décimale.
        stats_modalites_export$frequency <- ifelse(
          is.na(stats_modalites_export$frequency),
          NA_character_,
          formatC(
            round(as.numeric(stats_modalites_export$frequency)),
            format = "f", digits = 0
          )
        )
        names(stats_modalites_export)[
          names(stats_modalites_export) == "frequency"
        ] <- "frequence"
      }
      names(stats_modalites_export)[
        names(stats_modalites_export) == "Classe_max"
      ] <- "Classe"
      ecrire_csv_6_decimales(
        stats_modalites_export,
        file.path(afc_dir, "stats_modalites.csv"),
        row.names = FALSE
      )
      if (!is.null(afc_vars_obj$ca$eig)) {
        ecrire_csv_6_decimales(as.data.frame(afc_vars_obj$ca$eig), file.path(afc_dir, "valeurs_propres_vars.csv"), row.names = TRUE)
      }
      artifacts$afc$afc_variables_png <- relative_to_output(afc_vars_png)
      artifacts$afc$stats_modalites_csv <- relative_to_output(file.path(afc_dir, "stats_modalites.csv"))
      artifacts$afc$valeurs_propres_vars_csv <- relative_to_output(file.path(afc_dir, "valeurs_propres_vars.csv"))
    }
    # Quatrième représentation d'IRaMuTeQ : variables illustratives
    # passives sur les axes de l'AFC lexicale, distincte de l'AFC autonome
    # des variables étoilées, conservée pour compatibilité.
    chronometre$demarrer("afc_illustratives", "Projection illustrative sur AFC lexicale", "afc")
    tryCatch({
      illustr <- preparer_vue_variables_illustratives_afc(
        afc_obj = afc_obj,
        corpus_aligne = filtered_corpus_ok,
        groupes = classes_ok,
        variables_etoilees = as_char_vec(config$afc_variables_etoilees, character(0)),
        modalites_etoilees = as_char_vec(config$afc_modalites_etoilees, character(0)),
        seuil_p = if (scalar_bool(config$filtrer_affichage_pvalue, TRUE)) 0.05 else 1
      )
      chemin_png_illustr <- file.path(afc_dir, "afc_variables_illustratives.png")
      grDevices::png(chemin_png_illustr, width = 2000, height = 1600, res = 180, bg = "#F2F3F5")
      # Définir aussi le fond de la zone de tracé, et pas seulement les marges du PNG.
      graphics::par(bg = "#F2F3F5")
      tryCatch(
        tracer_afc_variables_etoilees(
          illustr,
          axes = c(1, 2),
          top_modalites = 120L,
          activer_repel = scalar_bool(config$afc_reduire_chevauchement, TRUE),
          affichage_ggrepel = scalar_bool(config$afc_affichage_ggrepel, FALSE)
        ),
        finally = grDevices::dev.off()
      )
      chemin_coord_illustr <- file.path(afc_dir, "coords_variables_illustratives.csv")
      chemin_stats_illustr <- file.path(afc_dir, "stats_variables_illustratives.csv")
      ecrire_csv_6_decimales(illustr$colcoord, chemin_coord_illustr, row.names = TRUE)
      ecrire_csv_6_decimales(illustr$modalites_stats, chemin_stats_illustr, row.names = FALSE)
      artifacts$afc$variables_illustratives <- list(
        png = relative_to_output(chemin_png_illustr),
        coords_csv = relative_to_output(chemin_coord_illustr),
        stats_csv = relative_to_output(chemin_stats_illustr)
      )
      log_info("Variables étoilées projetées comme éléments illustratifs sur l'AFC lexicale.")
    }, error = function(e) {
      log_info(paste0("Projection AFC des variables illustratives indisponible : ", conditionMessage(e)))
    })
    chronometre$terminer("afc_illustratives")
    chronometre$terminer("afc_total")
  }

  if (run_simi) {
    log_info("Calcul similitudes.", progress = 84)
    simi_layout_spacing <- scalar_num(config$simi_layout_spacing, 1.7)
    if (!is.finite(simi_layout_spacing) || is.na(simi_layout_spacing)) simi_layout_spacing <- 1.7
    simi_layout_spacing <- min(3, max(0.8, simi_layout_spacing))
    simi <- construire_graphe_similitudes(
      dfm_obj = dfm_obj,
      method = scalar_chr(config$simi_method, "cooc"),
      seuil = if (is.null(config$simi_seuil) || !length(config$simi_seuil) || is.na(config$simi_seuil[[1]])) NA_real_ else scalar_num(config$simi_seuil, NA_real_),
      max_tree = scalar_bool(config$simi_max_tree, TRUE),
      top_terms = scalar_int(config$simi_top_terms, 200L, 5L),
      selected_terms = as_char_vec(config$simi_terms_selected, character(0)),
      layout_type = scalar_chr(config$simi_layout, "frutch"),
      layout_spacing = simi_layout_spacing,
      communities = scalar_bool(config$simi_communities, TRUE),
      community_method = scalar_chr(config$simi_community_method, "edge_betweenness")
    )
    # Diagnostic vérifiable dans le journal après chaque relance des similitudes.
    # Un seuil différent peut ne retirer aucune arête, selon les poids observés.
    etiquette_seuil <- if (is.finite(simi$seuil)) {
      format(simi$seuil, trim = TRUE, scientific = FALSE)
    } else {
      "aucun"
    }
    log_info(paste0(
      "Similitudes : seuil=", etiquette_seuil,
      ", arbre maximum=", if (isTRUE(simi$max_tree)) "oui" else "non",
      ", arêtes avant seuil=", simi$n_aretes_avant_seuil,
      ", arêtes supprimées=", simi$n_aretes_supprimees_seuil,
      ", arêtes finales=", simi$n_aretes_apres_seuil,
      ", mots retenus=", simi$n_terms_used, "."
    ), progress = 84)
    json_path <- file.path(output_dir, "simi_graph.json")
    simi_json <- tryCatch(
      {
        exporter_graphe_similitudes_cytoscape(
          simi = simi,
          chemin_sortie = json_path,
          edge_width_by_index = scalar_bool(config$simi_edge_width_by_index, TRUE),
          edge_labels = scalar_bool(config$simi_edge_labels, FALSE),
          halo = scalar_bool(config$simi_halo, TRUE),
          vertex_text_by_freq = scalar_bool(config$simi_vertex_text_by_freq, TRUE),
          info_text = paste0("Analyse de similitudes de Vergès - espacement ", simi_layout_spacing)
        )
        log_info("Graphe de similitudes JSON Cytoscape exporté.", progress = 85)
        json_path
      },
      error = function(e) {
        primary_message <- conditionMessage(e)
        log_info(paste0("Export JSON Cytoscape avec halos indisponible : ", primary_message, ". Nouvelle tentative sans halos."))
        fallback_json <- tryCatch(
          {
            exporter_graphe_similitudes_cytoscape(
              simi = simi,
              chemin_sortie = json_path,
              edge_width_by_index = scalar_bool(config$simi_edge_width_by_index, TRUE),
              edge_labels = scalar_bool(config$simi_edge_labels, FALSE),
              halo = FALSE,
              vertex_text_by_freq = scalar_bool(config$simi_vertex_text_by_freq, TRUE),
              info_text = paste0("Analyse de similitudes de Vergès - espacement ", simi_layout_spacing, " - sans halos")
            )
            log_info("Graphe de similitudes JSON Cytoscape exporté sans halos.", progress = 85)
            json_path
          },
          error = function(fallback_error) {
            diagnostic_message <- paste0(primary_message, " | repli sans halos : ", conditionMessage(fallback_error))
            log_info(paste0("Export JSON Cytoscape indisponible : ", diagnostic_message, ". Le PNG statique reste disponible."))
            if (requireNamespace("jsonlite", quietly = TRUE)) {
              diagnostic_payload <- list(
                schema = "iramuteq-lite.similitudes.cytoscape.v1",
                success = FALSE,
                error = diagnostic_message,
                nodes = list(),
                edges = list(),
                halos = list(),
                meta = list(
                  title = "Export JSON Cytoscape indisponible",
                  renderer = "cytoscape.js + rendu communautaire sur positions R",
                  layout_spacing = simi_layout_spacing
                )
              )
              diagnostic_path <- tryCatch(
                {
                  jsonlite::write_json(diagnostic_payload, json_path, auto_unbox = TRUE, pretty = TRUE, null = "null")
                  json_path
                },
                error = function(write_error) NULL
              )
              if (!is.null(diagnostic_path)) {
                log_info("Diagnostic JSON Cytoscape exporté.")
                return(diagnostic_path)
              }
            }
            NULL
          }
        )
        fallback_json
      }
    )
    simi_png <- file.path(output_dir, "simi_graph.png")
    simi_png_width <- as.integer(min(5200, max(2400, round(2200 * simi_layout_spacing))))
    simi_png_height <- as.integer(min(3900, max(1800, round(1650 * simi_layout_spacing))))
    grDevices::png(simi_png, width = simi_png_width, height = simi_png_height, res = 180)
    tracer_graphe_similitudes_igraph(
      g = simi$graph,
      layout = simi$layout,
      edge_labels = scalar_bool(config$simi_edge_labels, FALSE),
      edge_width_by_index = scalar_bool(config$simi_edge_width_by_index, TRUE),
      vertex_text_by_freq = scalar_bool(config$simi_vertex_text_by_freq, TRUE),
      vertex_freq = simi$vertex_freq,
      communities = simi$communities,
      halo = scalar_bool(config$simi_halo, TRUE),
      layout_spacing = simi_layout_spacing,
      info_text = paste0("Graphe de similitudes statique - espacement ", simi_layout_spacing)
    )
    grDevices::dev.off()
    artifacts$simi <- list(
      graph_json = relative_to_output(simi_json),
      graph_png = relative_to_output(simi_png)
    )

    # Analyse expérimentale de Burt, indépendante de l'option arbre maximal.
    # Les indicateurs ne doivent jamais bloquer l'analyse historique de similitudes.
    tryCatch({
      indicateurs_burt <- calculer_indicateurs_burt(simi$graph_complet_burt)
      indicateurs_burt <- enrichir_indicateurs_burt_communautes(
        simi$graph_complet_burt, indicateurs_burt
      )
      liens_burt <- exporter_liens_burt(simi$graph_complet_burt)
      fichier_burt_stats <- file.path(output_dir, "burt_indicateurs.csv")
      fichier_burt_liens <- file.path(output_dir, "burt_liens.csv")
      fichier_burt_png <- file.path(output_dir, "burt_contraintes.png")
      fichier_burt_reseau <- file.path(output_dir, "burt_reseau.png")
      # Exporter les comptages sans décimales, comme dans les tableaux CHD.
      indicateurs_burt_csv <- indicateurs_burt
      for (colonne_compte in c(
        "frequence", "degre", "communaute",
        "nombre_communautes_voisines", "liens_intercommunautaires"
      )) {
        valeurs_compte <- suppressWarnings(as.numeric(
          indicateurs_burt_csv[[colonne_compte]]
        ))
        indicateurs_burt_csv[[colonne_compte]] <- ifelse(
          is.na(valeurs_compte), NA_character_,
          formatC(round(valeurs_compte), format = "f", digits = 0)
        )
      }
      ecrire_csv_6_decimales(indicateurs_burt_csv, fichier_burt_stats, row.names = FALSE)
      ecrire_csv_6_decimales(liens_burt, fichier_burt_liens, row.names = FALSE)

      # Le réseau des ponts est le graphique principal du nouvel onglet.
      grDevices::png(
        fichier_burt_reseau, width = 2200, height = 1800,
        res = 180, bg = "#F2F3F5"
      )
      tryCatch(
        tracer_reseau_ponts_burt(
          simi$graph_complet_burt, indicateurs_burt
        ),
        error = function(erreur_reseau) {
          graphics::plot.new()
          graphics::text(
            0.5, 0.5,
            paste0("Réseau expérimental indisponible : ",
                   conditionMessage(erreur_reseau)),
            cex = 0.9
          )
          log_info(paste0(
            "Rendu réseau Burt indisponible, indicateurs conservés : ",
            conditionMessage(erreur_reseau)
          ))
        },
        finally = grDevices::dev.off()
      )

      # Conserver le graphique des contraintes comme diagnostic secondaire.
      grDevices::png(
        fichier_burt_png, width = 2000, height = 1400,
        res = 180, bg = "#F2F3F5"
      )
      tryCatch(
        tracer_indicateurs_burt(indicateurs_burt, maximum = 20L),
        finally = grDevices::dev.off()
      )
      artifacts$simi$burt_indicateurs_csv <- relative_to_output(fichier_burt_stats)
      artifacts$simi$burt_liens_csv <- relative_to_output(fichier_burt_liens)
      artifacts$simi$burt_reseau_png <- relative_to_output(fichier_burt_reseau)
      artifacts$simi$burt_contraintes_png <- relative_to_output(fichier_burt_png)
      log_info(paste0(
        "Burt expérimental : ", nrow(indicateurs_burt),
        " mots analysés ; ",
        sum(indicateurs_burt$mot_pont %in% TRUE),
        " mots-ponts potentiels, communautés Louvain sur le réseau complet."
      ), progress = 86)
    }, error = function(erreur_burt) {
      log_info(paste0(
        "Indicateurs de Burt indisponibles (analyse de similitudes conservée) : ",
        conditionMessage(erreur_burt)
      ))
    })
    log_info("Graphe de similitudes généré.", progress = 86)
  }

  if (isTRUE(run_chd) && is.list(classes_info)) {
    configuration_chd_path <- exporter_configuration_chd_iramuteq(
      config_requested = config,
      classes_mode = classes_mode,
      classes_mode_label = classes_mode_label,
      classes_info = classes_info,
      classes = classes_ok,
      input_path = input_path,
      corpus_md5 = corpus_md5,
      output_dir = output_dir
    )
    artifacts$configuration_chd <- relative_to_output(configuration_chd_path)
    log_info("Configuration CHD exportée dans configuration_chd.json.", progress = 94)
  }

  if (run_chd) chronometre$terminer("post_chd_total")
  duree_analyse_secondes <- chronometre$terminer("analyse_complete")
  log_info("Fichier de performance : durees_etapes_analyse.csv.")
  summary <- list(
    corpus = basename(input_path),
    n_texts = quanteda::ndoc(corpus_importe),
    # Indiquer le nombre de segments issus du découpage, avant les filtres
    # lexicaux, comme dans la synthèse du corpus d'IRaMuTeQ.
    n_segments = quanteda::ndoc(segmented_corpus),
    n_tokens = corpus_stats$n_tokens %||% 0,
    n_hapax = corpus_stats$n_hapax %||% 0,
    n_formes = corpus_stats$n_formes %||% 0,
    n_lemmes = corpus_stats$n_lemmes %||% NA_integer_,
    n_tokens_actifs = corpus_stats$n_tokens_actifs %||% 0,
    n_formes_actives = corpus_stats$n_formes_actives %||% 0,
    n_formes_supplementaires = corpus_stats$n_formes_supplementaires %||% NA_integer_,
    n_tokens_chd = corpus_stats$n_tokens_chd %||% 0,
    n_formes_chd = corpus_stats$n_formes_chd %||% quanteda::nfeat(dfm_obj),
    n_features = quanteda::nfeat(dfm_obj),
    n_classes = if (is.null(classes_ok)) 0L else length(unique(classes_ok)),
    duree_calcul_chd_secondes = duree_calcul_chd_secondes,
    duree_analyse_secondes = duree_analyse_secondes,
    classes_mode = classes_mode,
    classes_mode_label = classes_mode_label,
    auto_classes_selected = if (is.list(classes_info$auto_selection)) classes_info$auto_selection$k_selected %||% NA_integer_ else NA_integer_,
    auto_classes_min_requested = if (is.list(classes_info$auto_selection)) classes_info$auto_selection$k_min_requested %||% NA_integer_ else NA_integer_,
    auto_classes_max_requested = if (is.list(classes_info$auto_selection)) classes_info$auto_selection$k_max_requested %||% NA_integer_ else NA_integer_,
    auto_classes_max_tested = if (is.list(classes_info$auto_selection) && is.data.frame(classes_info$auto_selection$evaluation)) {
      suppressWarnings(max(as.integer(classes_info$auto_selection$evaluation$k), na.rm = TRUE))
    } else {
      NA_integer_
    },
    discrimination_simple_configuration = if (is.list(classes_info$simple_discriminant_selection) && is.data.frame(classes_info$simple_discriminant_selection$selected_metrics)) {
      classes_info$simple_discriminant_selection$selected_metrics$configuration_id[[1]] %||% NA_character_
    } else {
      NA_character_
    },
    discrimination_simple_score = if (is.list(classes_info$simple_discriminant_selection) && is.data.frame(classes_info$simple_discriminant_selection$selected_metrics)) {
      selected_metrics <- classes_info$simple_discriminant_selection$selected_metrics
      if ("score_selection" %in% names(selected_metrics)) {
        suppressWarnings(as.numeric(selected_metrics$score_selection[[1]]))
      } else {
        suppressWarnings(as.numeric(selected_metrics$S[[1]]))
      }
    } else {
      NA_real_
    },
    discrimination_simple_score_mode = if (is.list(classes_info$simple_discriminant_selection)) {
      classes_info$simple_discriminant_selection$score_mode %||% NA_character_
    } else {
      NA_character_
    },
    discrimination_simple_score_label = if (is.list(classes_info$simple_discriminant_selection)) {
      classes_info$simple_discriminant_selection$score_label %||% NA_character_
    } else {
      NA_character_
    },
    zipf = corpus_stats$zipf,
    output_dir = output_dir
  )

  # Exporter une synthèse lisible reprenant les indicateurs du logiciel IRaMuTeQ.
  # Les statistiques viennent du résumé réel ; la durée vient du chronomètre.
  # Cette étape ne modifie ni le corpus, ni la matrice, ni la classification.
  fichier_durees <- file.path(output_dir, "durees_etapes_analyse.csv")
  duree_totale_secondes <- NA_real_
  if (file.exists(fichier_durees)) {
    mesures_durees <- tryCatch(
      utils::read.csv(fichier_durees, stringsAsFactors = FALSE),
      error = function(erreur) NULL
    )
    if (is.data.frame(mesures_durees) &&
        all(c("code", "duree_secondes", "statut") %in% names(mesures_durees))) {
      indices_duree <- which(
        mesures_durees$code == "analyse_complete" &
          mesures_durees$statut == "terminee"
      )
      if (length(indices_duree)) {
        duree_totale_secondes <- suppressWarnings(as.numeric(
          mesures_durees$duree_secondes[tail(indices_duree, 1L)]
        ))
      }
    }
  }

  duree_lisible <- "indisponible"
  if (length(duree_totale_secondes) == 1L &&
      is.finite(duree_totale_secondes) && duree_totale_secondes >= 0) {
    duree_arrondie <- as.integer(round(duree_totale_secondes))
    heures <- duree_arrondie %/% 3600L
    minutes <- (duree_arrondie %% 3600L) %/% 60L
    secondes <- duree_arrondie %% 60L
    duree_lisible <- sprintf("%dh %dm %ds", heures, minutes, secondes)
  }

  nombre_segments <- as.integer(summary$n_segments)
  nombre_segments_classes <- if (is.null(classes)) {
    NA_integer_
  } else {
    as.integer(sum(!is.na(classes) & classes > 0L))
  }
  proportion_classee <- if (!is.na(nombre_segments_classes) &&
                            nombre_segments > 0L) {
    sprintf("%.2f", 100 * nombre_segments_classes / nombre_segments)
  } else {
    NA_character_
  }
  moyenne_formes_segment <- if (nombre_segments > 0L) {
    sprintf("%.6f", as.numeric(summary$n_tokens) / nombre_segments)
  } else {
    "indisponible"
  }

  infos_lignes <- c(
    "+-+-+-+-+-+-+-+-+-+",
    paste0(
      "|i|R|a|M|u|T|e|Q| Lab - ",
      format(Sys.time(), "%a %b %d %H:%M:%S %Y", tz = "Europe/Paris")
    ),
    "+-+-+-+-+-+-+-+-+-+",
    "",
    sprintf("Nombre de textes: %d", as.integer(summary$n_texts)),
    sprintf("Nombre de segments de texte: %d", nombre_segments),
    sprintf("Nombre de formes: %d", as.integer(summary$n_formes)),
    sprintf("Nombre d'occurrences: %d", as.integer(summary$n_tokens)),
    sprintf("Nombre d'hapax: %d", as.integer(summary$n_hapax)),
    sprintf("Nombre de lemmes: %d", as.integer(summary$n_lemmes)),
    sprintf("Nombre de formes actives: %d", as.integer(summary$n_formes_actives)),
    sprintf(
      "Nombre de formes supplémentaires: %d",
      as.integer(summary$n_formes_supplementaires)
    ),
    sprintf(
      "Nombre de formes actives avec une fréquence >= %d: %d",
      scalar_int(config$min_docfreq, 3L, 1L),
      as.integer(summary$n_formes_chd)
    ),
    paste0("Moyenne de formes par segment: ", moyenne_formes_segment),
    if (isTRUE(run_chd)) {
      sprintf("Nombre de classes: %d", as.integer(summary$n_classes))
    } else {
      "Nombre de classes: non calculé"
    },
    if (!is.na(nombre_segments_classes)) {
      sprintf(
        "%d segments classés sur %d (%s%%)",
        nombre_segments_classes, nombre_segments, proportion_classee
      )
    } else {
      "Segments classés: non calculés"
    },
    "",
    "###########################",
    paste0("temps : ", duree_lisible),
    "###########################"
  )

  chemin_infos <- file.path(output_dir, "infos.txt")
  writeLines(enc2utf8(infos_lignes), con = chemin_infos, useBytes = TRUE)
  artifacts$infos_txt <- relative_to_output(chemin_infos)
  log_info("Synthèse de l'analyse exportée dans infos.txt.", progress = 99)

  log_info("Analyse terminée.", progress = 100)
  payload <- list(
    success = TRUE,
    output_dir = output_dir,
    artifacts = artifacts,
    summary = summary,
    logs = job_logs
  )
  write_json_atomic(payload, results_file)
  write_status(state = "completed", progress = 100, message = "Analyse terminée.", extra = list(summary = summary, artifacts = artifacts))
  invisible(payload)
}


# Préparer les statistiques avant la CHD en reprenant le prétraitement officiel.
# Conserver la segmentation et la matrice en cache pour la classification ultérieure.
preparer_resume_corpus_batch <- function() {
  config <- jsonlite::fromJSON(config_path, simplifyVector = FALSE)
  write_status(state = "running", progress = 5, message = "Importation du corpus.")
  corpus_importe <- import_corpus_iramuteq(input_path)
  classif_mode <- scalar_chr(config$iramuteq_classif_mode, "simple")
  if (!classif_mode %in% c("simple", "double")) classif_mode <- "simple"
  mode_segmentation <- normaliser_mode_segmentation(
    config$mode_segmentation,
    scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE)
  )
  write_status(state = "running", progress = 14, message = "Prétraitement du dictionnaire et du corpus.")
  preparation_initiale <- NULL
  corpus_a_segmenter <- corpus_importe
  if (identical(mode_segmentation, "iramuteq_3")) {
    preparation_initiale <- preparer_corpus_avant_segmentation_iramuteq3(corpus_importe, config)
    corpus_a_segmenter <- preparation_initiale$corpus
  }
  write_status(state = "running", progress = 28, message = "Segmentation du corpus.")
  if (identical(classif_mode, "double")) {
    segmented_corpus <- split_segments_double_rst(
      corpus_a_segmenter,
      rst1 = scalar_int(config$iramuteq_rst1, 12L, 2L),
      rst2 = scalar_int(config$iramuteq_rst2, 14L, 2L),
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE),
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE),
      force_split_on_strong_punct = scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE),
      mode_segmentation = config$mode_segmentation
    )
  } else {
    segmented_corpus <- split_segments(
      corpus_a_segmenter,
      segment_size = scalar_int(config$segment_size, 40L, 1L),
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE),
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE),
      force_split_on_strong_punct = scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE),
      mode_segmentation = config$mode_segmentation
    )
  }
  write_status(state = "running", progress = 55, message = "Calcul des formes, occurrences et hapax.")
  pipeline <- preparer_pipeline_chd(
    segmented_corpus, config, preparation_initiale = preparation_initiale
  )
  stats <- pipeline$corpus_stats
  resume <- list(
    n_segments = quanteda::ndoc(segmented_corpus),
    n_tokens = stats$n_tokens,
    n_formes = stats$n_formes,
    n_hapax = stats$n_hapax,
    n_lemmes = stats$n_lemmes,
    n_tokens_actifs = stats$n_tokens_actifs,
    n_formes_actives = stats$n_formes_actives,
    n_formes_supplementaires = stats$n_formes_supplementaires,
    n_tokens_chd = stats$n_tokens_chd,
    n_formes_chd = stats$n_formes_chd
  )
  # Le cache n'inclut ni résultat CHD ni paramètre de classification.
  chemin_cache <- file.path(output_dir, "preparation_corpus.rds")
  write_status(state = "running", progress = 88, message = "Conservation du prétraitement pour la CHD.")
  saveRDS(
    list(
      corpus_md5 = unname(tools::md5sum(input_path)),
      pipeline_md5 = unname(tools::md5sum(
        file.path(repo_root, "backend", "r", "pipeline_pretraitement.R")
      )),
      preparation_initiale = preparation_initiale,
      segmented_corpus = segmented_corpus,
      pipeline = pipeline
    ),
    chemin_cache,
    compress = "gzip"
  )
  write_json_atomic(list(success = TRUE, summary = resume, logs = job_logs), results_file)
  write_status(state = "completed", progress = 100, message = "Synthèse du corpus prête avant CHD.")
  invisible(resume)
}

preview_simi_terms_batch <- function() {
  config <- jsonlite::fromJSON(config_path, simplifyVector = FALSE)

  write_status(state = "running", progress = 3, message = "Initialisation du preview similitudes.")
  log_info(paste0("output_dir = ", output_dir), progress = 4)
  log_info("Import du corpus.", progress = 8)
  corpus_importe <- import_corpus_iramuteq(input_path)
  log_info(paste0("Nombre de documents importés : ", quanteda::ndoc(corpus_importe)), progress = 10)

  classif_mode <- scalar_chr(config$iramuteq_classif_mode, "simple")
  if (!classif_mode %in% c("simple", "double")) classif_mode <- "simple"
  mode_segmentation_applique <- normaliser_mode_segmentation(
    config$mode_segmentation,
    scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE)
  )
  preparation_initiale <- NULL
  corpus_a_segmenter <- corpus_importe
  if (identical(mode_segmentation_applique, "iramuteq_3")) {
    preparation_initiale <- preparer_corpus_avant_segmentation_iramuteq3(
      corpus_importe, config
    )
    corpus_a_segmenter <- preparation_initiale$corpus
  }
  if (identical(classif_mode, "double")) {
    segmented_corpus <- split_segments_double_rst(
      corpus_a_segmenter,
      rst1 = scalar_int(config$iramuteq_rst1, 12L, 2L),
      rst2 = scalar_int(config$iramuteq_rst2, 14L, 2L),
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE),
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE),
      force_split_on_strong_punct = scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE),
      mode_segmentation = config$mode_segmentation
    )
  } else {
    segmented_corpus <- split_segments(
      corpus_a_segmenter,
      segment_size = scalar_int(config$segment_size, 40L, 1L),
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE),
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE),
      force_split_on_strong_punct = scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE),
      mode_segmentation = config$mode_segmentation
    )
  }

  pipeline <- preparer_pipeline_chd(segmented_corpus, config, preparation_initiale = preparation_initiale)
  simi_terms <- get_simi_terms_choices_batch(pipeline$dfm_obj)
  payload <- list(
    success = TRUE,
    terms = simi_terms$terms,
    ordered_terms = unname(as.character(simi_terms$ordered_terms)),
    logs = job_logs
  )
  write_json_atomic(payload, results_file)
  write_status(state = "completed", progress = 100, message = "Prévisualisation des similitudes terminée.")
  invisible(payload)
}

mode <- scalar_chr(args$mode, "run")
if (identical(mode, "prepare_corpus")) {
  tryCatch(
    preparer_resume_corpus_batch(),
    error = function(e) {
      message <- conditionMessage(e)
      log_info(paste0("ERREUR préparation du corpus : ", message))
      write_status(state = "failed", progress = 100, message = message)
      write_json_atomic(list(success = FALSE, message = message, logs = job_logs), results_file)
      quit(save = "no", status = 1)
    }
  )
  quit(save = "no", status = 0)
}
if (identical(mode, "preview_simi_terms")) {
  tryCatch(
    preview_simi_terms_batch(),
    error = function(e) {
      message <- conditionMessage(e)
      log_info(paste0("ERREUR: ", message))
      write_status(state = "failed", progress = 100, message = message)
      payload <- list(success = FALSE, message = message, logs = job_logs)
      write_json_atomic(payload, results_file)
      quit(save = "no", status = 1)
    }
  )
  quit(save = "no", status = 0)
}

tryCatch(
  run_batch(),
  error = function(e) {
    log_info(paste0("ERREUR: ", conditionMessage(e)))
    write_status(state = "failed", progress = 100, message = conditionMessage(e))
    write_json_atomic(
      list(
        success = FALSE,
        output_dir = output_dir,
        message = conditionMessage(e),
        logs = job_logs
      ),
      results_file
    )
    quit(status = 1)
  }
)
