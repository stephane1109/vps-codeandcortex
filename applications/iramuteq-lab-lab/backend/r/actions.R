#!/usr/bin/env Rscript

args <- commandArgs(trailingOnly = TRUE)
options(encoding = "UTF-8")

for (candidate in c("C.UTF-8", "en_US.UTF-8", "fr_FR.UTF-8")) {
  ok <- tryCatch(!is.na(suppressWarnings(Sys.setlocale("LC_CTYPE", candidate))), error = function(...) FALSE)
  if (isTRUE(ok)) break
}

read_option <- function(arguments, name, default = NULL) {
  key <- paste0("--", name)
  idx <- match(key, arguments)
  if (is.na(idx)) return(default)
  if (idx >= length(arguments)) return(default)
  arguments[[idx + 1L]]
}

output_json <- function(payload, status = 0L) {
  cat(jsonlite::toJSON(payload, auto_unbox = TRUE, pretty = TRUE, null = "null"))
  quit(save = "no", status = status)
}

if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Le package R jsonlite est requis pour actions.R.")
}

logs <- character(0)
log_info <- function(message) {
  logs <<- c(logs, as.character(message))
}

normalize_class_value <- function(value) {
  raw <- trimws(enc2utf8(as.character(value %||% "")))
  if (!nzchar(raw)) return("Sans classe")
  stripped <- sub("^classe\\s+", "", raw, ignore.case = TRUE)
  stripped <- sub(":$", "", stripped)
  stripped <- trimws(if (nzchar(stripped)) stripped else raw)
  numeric_value <- suppressWarnings(as.numeric(stripped))
  if (!is.na(numeric_value)) {
    if (abs(numeric_value - round(numeric_value)) < .Machine$double.eps^0.5) {
      return(as.character(as.integer(round(numeric_value))))
    }
    return(as.character(numeric_value))
  }
  stripped
}

`%||%` <- function(x, y) {
  if (is.null(x) || length(x) == 0) y else x
}

normalize_text_token <- function(value) {
  tolower(trimws(enc2utf8(as.character(value %||% ""))))
}

segment_contains_term <- function(segment, term) {
  term_norm <- normalize_text_token(term)
  if (!nzchar(term_norm)) return(FALSE)

  # Les expressions lexicales avec un souligné sont des tokens à part
  # entière dans la CHD : ne pas les scinder sur la ponctuation.
  segment_norm <- normalize_text_token(enc2utf8(as.character(segment)))
  tokens <- unlist(strsplit(segment_norm, "\\s+", perl = TRUE), use.names = FALSE)
  tokens <- gsub("^[[:punct:]]+|[[:punct:]]+$", "", tokens, perl = TRUE)
  any(tokens == term_norm)
}

# Les recherches portent sur les lemmes ; l'affichage reprend les formes
# conservées avant lemmatisation. Les anciens exports restent compatibles.
lire_table_segments_chd <- function(dossier_resultats, chemin_segments) {
  fichier <- file.path(dossier_resultats, ".internal", "segments_sources_chd.rds")
  table <- if (file.exists(fichier)) {
    tryCatch(readRDS(fichier), error = function(erreur) NULL)
  } else {
    NULL
  }
  colonnes <- c("segment_id", "classe", "texte_avant_lemmatisation",
                "texte_analyse", "document_source")
  if (!is.data.frame(table) || !all(colonnes %in% names(table))) {
    # Le CSV est inclus dans les archives téléchargées, à la différence
    # de l'index RDS interne. Sa lecture rétablit les mêmes recherches.
    fichier_csv <- file.path(dossier_resultats, "correspondance_segments_chd.csv")
    if (file.exists(fichier_csv)) {
      table <- tryCatch(
        utils::read.csv(fichier_csv, stringsAsFactors = FALSE,
                        fileEncoding = "UTF-8", check.names = FALSE),
        error = function(erreur) NULL
      )
    }
  }
  if (is.data.frame(table) && all(colonnes %in% names(table))) {
    table$classe <- vapply(table$classe, normalize_class_value, character(1))
    attr(table, "vue_originale") <- TRUE
    return(table)
  }
  if (file.exists(fichier)) {
    log_info("Index des segments incomplet : lecture de l'ancien export.")
  }

  groupes <- parse_segments_by_class(chemin_segments)
  classes <- rep(names(groupes), lengths(groupes))
  textes <- unlist(groupes, use.names = FALSE)
  table <- data.frame(
    segment_id = paste0("ancien_", seq_along(textes)),
    classe = classes,
    texte_avant_lemmatisation = textes,
    texte_analyse = textes,
    document_source = rep("", length(textes)),
    stringsAsFactors = FALSE
  )
  attr(table, "vue_originale") <- FALSE
  table
}

# Fournir l'identifiant et le document source sans répéter le corpus complet.
construire_details_segments <- function(tableau) {
  lapply(seq_len(nrow(tableau)), function(i) {
    list(
      id = as.character(tableau$segment_id[[i]]),
      sourceDocument = as.character(tableau$document_source[[i]]),
      texteAnalyse = as.character(tableau$texte_analyse[[i]])
    )
  })
}

# Les formes fléchies permettent de surligner un lemme dans le texte lu.
lire_flexions_lemme <- function(dossier_resultats, lemme) {
  chemin <- file.path(dossier_resultats, "formes_associees_par_classe.csv")
  if (!file.exists(chemin)) return(unname(as.list(lemme)))
  table <- tryCatch(utils::read.csv(chemin, stringsAsFactors = FALSE,
                                    check.names = FALSE, fileEncoding = "UTF-8"),
                    error = function(erreur) NULL)
  if (is.null(table) || !all(c("lemme", "forme") %in% names(table))) {
    return(unname(as.list(lemme)))
  }
  formes <- unique(as.character(
    table$forme[normalize_text_token(table$lemme) == normalize_text_token(lemme)]
  ))
  formes <- unique(c(lemme, formes[!is.na(formes) & nzchar(formes)]))
  unname(as.list(formes))
}

parse_segments_by_class <- function(path) {
  if (!file.exists(path)) {
    stop("Le fichier segments_par_classe.txt est introuvable.")
  }

  lines <- strsplit(read_utf8_text(path), "\r?\n", perl = TRUE)[[1]]
  groups <- list()
  current_class <- NULL

  for (line in lines) {
    trimmed <- trimws(line)
    header_match <- regexec("^Classe\\s+(.+?)\\s*:\\s*$", trimmed, ignore.case = TRUE)
    header_parts <- regmatches(trimmed, header_match)[[1]]

    if (length(header_parts) > 1L) {
      current_class <- normalize_class_value(header_parts[[2]])
      if (is.null(groups[[current_class]])) groups[[current_class]] <- character(0)
      next
    }

    if (!nzchar(trimmed) || is.null(current_class)) next
    groups[[current_class]] <- c(groups[[current_class]], trimmed)
  }

  groups
}

read_stats_table <- function(path) {
  if (!file.exists(path)) {
    stop("Le fichier stats_par_classe.csv est introuvable.")
  }

  text <- read_utf8_text(path)
  if (!nzchar(trimws(text))) return(data.frame())
  utils::read.csv(
    text = paste0(text, "\n"),
    stringsAsFactors = FALSE,
    check.names = FALSE
  )
}

read_utf8_text <- function(path) {
  con <- file(path, open = "rb")
  on.exit(close(con), add = TRUE)
  bytes <- readBin(con, what = "raw", n = file.info(path)$size)
  text <- rawToChar(bytes)
  Encoding(text) <- "UTF-8"
  enc2utf8(text)
}

safe_numeric <- function(x) {
  value <- suppressWarnings(as.numeric(x))
  if (length(value) == 0L || is.na(value)) return(NULL)
  value
}

sort_class_labels <- function(labels) {
  labels <- unique(as.character(labels))
  numeric_values <- suppressWarnings(as.numeric(labels))
  numeric_idx <- !is.na(numeric_values)
  c(labels[numeric_idx][order(numeric_values[numeric_idx])], sort(labels[!numeric_idx]))
}

# Lire les catégories du dictionnaire pour les analyses antérieures qui ne
# possèdent pas encore cette colonne dans formes_associees_par_classe.csv.
# Cette lecture n'entraîne aucun nouveau calcul de classification.
retrouver_categories_formes_anciennes <- function(formes, dossier_resultats) {
  categories <- rep("", length(formes))
  if (!length(formes)) return(categories)

  fichier_configuration <- file.path(dossier_resultats, "configuration_chd.json")
  configuration <- if (file.exists(fichier_configuration)) {
    tryCatch(jsonlite::fromJSON(fichier_configuration, simplifyVector = FALSE),
             error = function(erreur) NULL)
  } else {
    NULL
  }
  source_dictionnaire <- configuration$configuration_effective$source_dictionnaire %||%
    configuration$configuration_demandee$source_dictionnaire %||% "lexique_fr"
  source_dictionnaire <- as.character(source_dictionnaire)[[1]]
  if (identical(source_dictionnaire, "spacy")) return(categories)

  arguments_complets <- commandArgs(trailingOnly = FALSE)
  chemin_script <- grep("^--file=", arguments_complets, value = TRUE)
  if (!length(chemin_script)) return(categories)
  dossier_scripts <- dirname(sub("^--file=", "", chemin_script[[1]]))
  dossier_projet <- normalizePath(
    file.path(dossier_scripts, "..", ".."), mustWork = FALSE
  )
  fichier_lexique_r <- file.path(dossier_scripts, "pipeline_pretraitement.R")
  if (!file.exists(fichier_lexique_r) ||
      !dir.exists(file.path(dossier_projet, "dictionnaires"))) {
    return(categories)
  }

  # Charger exactement les mêmes fonctions et règles de priorité lexicale
  # que celles utilisées pendant la préparation de la CHD.
  lexique <- tryCatch(local({
    .iramuteq_runtime_cache <- new.env(parent = emptyenv())
    source(fichier_lexique_r, local = TRUE, encoding = "UTF-8")
    charger_lexique(dossier_projet, source_dictionnaire)
  }), error = function(erreur) {
    log_info(paste0("Catégories grammaticales indisponibles : ", conditionMessage(erreur)))
    NULL
  })
  if (!is.data.frame(lexique) ||
      !all(c("c_mot", "c_morpho") %in% names(lexique))) {
    return(categories)
  }
  indices <- match(normalize_text_token(formes), normalize_text_token(lexique$c_mot))
  trouvees <- !is.na(indices)
  categories[trouvees] <- as.character(lexique$c_morpho[indices[trouvees]])
  categories[is.na(categories)] <- ""
  categories
}

action <- enc2utf8(read_option(args, "action"))
output_dir <- enc2utf8(read_option(args, "output-dir"))
term <- trimws(enc2utf8(as.character(read_option(args, "term", ""))))
class_label <- normalize_class_value(read_option(args, "class", ""))
max_segments <- suppressWarnings(as.integer(read_option(args, "max-segments", "300")))
if (is.na(max_segments) || max_segments < 1L) max_segments <- 300L

if (!nzchar(output_dir %||% "")) {
  output_json(list(success = FALSE, message = "Le dossier d'exports est requis.", logs = logs), status = 1L)
}

if (!nzchar(action %||% "")) {
  output_json(list(success = FALSE, message = "L'action demandée est requise.", logs = logs), status = 1L)
}

if (!nzchar(term)) {
  output_json(list(success = FALSE, message = "La forme sélectionnée est requise.", logs = logs), status = 1L)
}

output_dir <- normalizePath(output_dir, winslash = "/", mustWork = FALSE)
stats_path <- file.path(output_dir, "stats_par_classe.csv")
segments_path <- file.path(output_dir, "segments_par_classe.txt")

result <- tryCatch(
  {
    log_info(paste0("Action CHD demandée : ", action, " pour la forme '", term, "'."))

    if (identical(action, "chi2-class")) {
      stats_df <- read_stats_table(stats_path)
      if (!nrow(stats_df)) stop("Le tableau stats_par_classe.csv est vide.")

      class_column <- if ("Classe_brut" %in% names(stats_df)) "Classe_brut" else if ("Classe" %in% names(stats_df)) "Classe" else NULL
      if (is.null(class_column) || !"Terme" %in% names(stats_df)) {
        stop("Le fichier stats_par_classe.csv ne contient pas les colonnes attendues.")
      }

      classes_norm <- vapply(stats_df[[class_column]], normalize_class_value, character(1))
      term_values <- trimws(as.character(stats_df$Terme))
      term_idx <- which(term_values == term)
      if (!length(term_idx)) {
        stop("Aucune statistique n'a été trouvée pour cette forme.")
      }

      df_term <- stats_df[term_idx, , drop = FALSE]
      df_term$classLabel <- classes_norm[term_idx]
      df_term$chi2_numeric <- suppressWarnings(as.numeric(df_term$chi2))
      df_term$p_numeric <- suppressWarnings(as.numeric(df_term$p_value %||% df_term$p))
      df_term$eff_st_numeric <- suppressWarnings(as.numeric(df_term$eff_st))
      df_term$eff_total_numeric <- suppressWarnings(as.numeric(df_term$eff_total))
      df_term$frequency_numeric <- suppressWarnings(as.numeric(df_term$frequency))
      df_term$pourcentage_numeric <- suppressWarnings(as.numeric(df_term$pourcentage))
      df_term$docprop_numeric <- suppressWarnings(as.numeric(df_term$docprop))
      df_term$lr_numeric <- suppressWarnings(as.numeric(df_term$lr))

      if (nzchar(class_label) && !class_label %in% df_term$classLabel) {
        stop("Aucune statistique n'a été trouvée pour cette forme dans la classe sélectionnée.")
      }

      ordered_classes <- sort_class_labels(df_term$classLabel)
      df_term <- df_term[match(ordered_classes, df_term$classLabel), , drop = FALSE]
      classes_payload <- lapply(seq_len(nrow(df_term)), function(i) {
        row <- df_term[i, , drop = FALSE]
        list(
          classLabel = as.character(row$classLabel[[1]]),
          chi2 = safe_numeric(row$chi2_numeric),
          pValue = safe_numeric(row$p_numeric),
          effSt = safe_numeric(row$eff_st_numeric),
          effTotal = safe_numeric(row$eff_total_numeric),
          frequency = safe_numeric(row$frequency_numeric),
          pourcentage = safe_numeric(row$pourcentage_numeric),
          docprop = safe_numeric(row$docprop_numeric),
          lr = safe_numeric(row$lr_numeric),
          isSelected = identical(as.character(row$classLabel[[1]]), class_label)
        )
      })

      selected_row <- NULL
      if (nzchar(class_label)) {
        selected_idx <- match(class_label, df_term$classLabel)
        if (!is.na(selected_idx)) selected_row <- df_term[selected_idx, , drop = FALSE]
      }

      list(
        success = TRUE,
        action = action,
        term = term,
        classLabel = class_label,
        title = paste0("Forme : ", term),
        meta = "χ² par classe : comparaison de la forme entre toutes les classes",
        payload = list(
          term = term,
          selectedClassLabel = if (nzchar(class_label)) class_label else NULL,
          selectedChi2 = if (!is.null(selected_row)) safe_numeric(selected_row$chi2_numeric) else NULL,
          selectedPValue = if (!is.null(selected_row)) safe_numeric(selected_row$p_numeric) else NULL,
          type = trimws(as.character((selected_row %||% df_term[1, , drop = FALSE])$Type %||% "")),
          classes = classes_payload
        ),
        logs = unname(as.list(logs))
      )
    } else if (identical(action, "formes-associees")) {
      chemin_formes <- file.path(output_dir, "formes_associees_par_classe.csv")
      if (!file.exists(chemin_formes)) {
        stop("Le détail des formes originales est absent de cette analyse. Relancez la CHD pour générer l'export des formes associées.")
      }
      tableau <- utils::read.csv(
        chemin_formes,
        stringsAsFactors = FALSE,
        check.names = FALSE,
        fileEncoding = "UTF-8"
      )
      if (!all(c("classe", "lemme", "forme", "occurrences") %in% names(tableau))) {
        stop("Le fichier des formes associées ne contient pas les colonnes attendues.")
      }
      tableau$classe <- vapply(tableau$classe, normalize_class_value, character(1))
      correspondances <- tableau[
        normalize_text_token(tableau$lemme) == normalize_text_token(term), , drop = FALSE
      ]
      if (!nrow(correspondances)) {
        stop("Aucune forme originale n'a été retrouvée pour ce lemme dans les segments classés.")
      }
      resume_total <- stats::aggregate(
        occurrences ~ forme, data = correspondances, FUN = sum
      )
      resume_classe <- correspondances[
        correspondances$classe == class_label, , drop = FALSE
      ]
      resume_classe <- if (nrow(resume_classe)) {
        stats::aggregate(occurrences ~ forme, data = resume_classe, FUN = sum)
      } else {
        data.frame(forme = character(0), occurrences = integer(0))
      }
      toutes_formes <- sort(unique(c(resume_total$forme, resume_classe$forme)))
      if ("categorie_grammaticale" %in% names(correspondances)) {
        premiers_indices <- match(toutes_formes, as.character(correspondances$forme))
        categories_formes <- as.character(
          correspondances$categorie_grammaticale[premiers_indices]
        )
        categories_formes[is.na(categories_formes)] <- ""
      } else {
        categories_formes <- retrouver_categories_formes_anciennes(
          toutes_formes, output_dir
        )
      }
      donnees <- data.frame(
        forme = toutes_formes,
        categorie_grammaticale = categories_formes,
        occurrences_classe = as.integer(resume_classe$occurrences[match(toutes_formes, resume_classe$forme)]),
        occurrences_classes = as.integer(resume_total$occurrences[match(toutes_formes, resume_total$forme)]),
        stringsAsFactors = FALSE
      )
      donnees$occurrences_classe[is.na(donnees$occurrences_classe)] <- 0L
      donnees$occurrences_classes[is.na(donnees$occurrences_classes)] <- 0L
      donnees <- donnees[order(-donnees$occurrences_classe, -donnees$occurrences_classes, donnees$forme), ]
      list(
        success = TRUE,
        action = action,
        term = term,
        classLabel = class_label,
        title = paste0("Formes associées — ", term),
        meta = paste0("Classe ", class_label, " : ", sum(donnees$occurrences_classe),
                      " occurrences ; ensemble des classes : ",
                      sum(donnees$occurrences_classes), " occurrences."),
        payload = list(
          formes = lapply(seq_len(nrow(donnees)), function(i) {
            list(
              forme = as.character(donnees$forme[[i]]),
              categorie = as.character(donnees$categorie_grammaticale[[i]]),
              classe = as.integer(donnees$occurrences_classe[[i]]),
              total = as.integer(donnees$occurrences_classes[[i]])
            )
          }),
          totalClasse = as.integer(sum(donnees$occurrences_classe)),
          totalClasses = as.integer(sum(donnees$occurrences_classes))
        ),
        logs = unname(as.list(logs))
      )
    } else if (identical(action, "segments-class")) {
      tableau <- lire_table_segments_chd(output_dir, segments_path)
      selection <- tableau[tableau$classe == class_label, , drop = FALSE]
      selection <- selection[vapply(selection$texte_analyse, segment_contains_term,
                                    logical(1), term = term), , drop = FALSE]
      selection <- utils::head(selection, max_segments)

      list(
        success = TRUE,
        action = action,
        term = term,
        classLabel = class_label,
        title = paste0("Classe ", class_label, " - forme : ", term),
        meta = if (nrow(selection)) {
          paste0("Segments trouvés : ", nrow(selection))
        } else {
          "Aucun segment trouvé pour cette forme dans la classe sélectionnée."
        },
        payload = list(
          classLabel = class_label,
          count = nrow(selection),
          segments = unname(as.list(selection$texte_avant_lemmatisation)),
          details = construire_details_segments(selection),
          formesAssociees = lire_flexions_lemme(output_dir, term),
          texteAvantLemmatisation = isTRUE(attr(tableau, "vue_originale"))
        ),
        logs = unname(as.list(logs))
      )
    } else if (identical(action, "segments-all-classes")) {
      tableau <- lire_table_segments_chd(output_dir, segments_path)
      selection <- tableau[vapply(tableau$texte_analyse, segment_contains_term,
                                  logical(1), term = term), , drop = FALSE]
      class_labels <- sort_class_labels(unique(selection$classe))
      grouped_results <- lapply(class_labels, function(label) {
        par_classe <- selection[selection$classe == label, , drop = FALSE]
        if (!nrow(par_classe)) return(NULL)
        affiches <- utils::head(par_classe, max_segments)
        list(
          classLabel = label,
          count = nrow(par_classe),
          segments = unname(as.list(affiches$texte_avant_lemmatisation)),
          details = construire_details_segments(affiches)
        )
      })
      grouped_results <- Filter(Negate(is.null), grouped_results)

      total_segments <- sum(vapply(grouped_results, function(entry) entry$count %||% 0L, integer(1)))
      total_classes <- length(grouped_results)

      list(
        success = TRUE,
        action = action,
        term = term,
        classLabel = NULL,
        title = paste0("Forme : ", term),
        meta = if (total_segments > 0L) {
          paste0("Segments trouvés dans ", total_classes, " classe(s) : ", total_segments)
        } else {
          "Aucun segment trouvé pour cette forme dans les classes."
        },
        payload = list(
          totalClasses = total_classes,
          totalSegments = total_segments,
          classes = grouped_results,
          formesAssociees = lire_flexions_lemme(output_dir, term),
          texteAvantLemmatisation = isTRUE(attr(tableau, "vue_originale"))
        ),
        logs = unname(as.list(logs))
      )
    } else {
      stop("Action CHD non reconnue.")
    }
  },
  error = function(error) {
    list(
      success = FALSE,
      action = action,
      term = term,
      classLabel = if (nzchar(class_label)) class_label else NULL,
      message = conditionMessage(error),
      logs = unname(as.list(c(logs, paste0("Erreur : ", conditionMessage(error)))))
    )
  }
)

output_json(result, status = if (isTRUE(result$success)) 0L else 1L)
