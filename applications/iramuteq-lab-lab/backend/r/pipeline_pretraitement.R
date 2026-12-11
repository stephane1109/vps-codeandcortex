# Dictionnaires, spaCy, nettoyage et construction du DFM.
# Les fonctions sont extraites sans modification de leur comportement.

normaliser_add_expression_df_batch <- function(df) {
  if (is.list(df) && !is.data.frame(df)) {
    if (!length(df)) return(NULL)
    if (all(vapply(df, is.list, logical(1)))) {
      rows <- lapply(df, function(entry) {
        data.frame(
          dic_mot = as.character(entry$dic_mot %||% ""),
          dic_norm = as.character(entry$dic_norm %||% ""),
          dic_morpho = as.character(entry$dic_morpho %||% ""),
          stringsAsFactors = FALSE
        )
      })
      df <- do.call(rbind, rows)
    } else {
      df <- tryCatch(as.data.frame(df, stringsAsFactors = FALSE), error = function(e) NULL)
    }
  }
  if (is.null(df) || !is.data.frame(df)) return(NULL)
  noms <- names(df)
  noms <- gsub("^\ufeff", "", noms, perl = TRUE)
  names(df) <- noms
  if (!all(c("dic_mot", "dic_norm") %in% names(df))) return(NULL)
  if (!"dic_morpho" %in% names(df)) df$dic_morpho <- ""
  df <- df[, c("dic_mot", "dic_norm", "dic_morpho"), drop = FALSE]
  df$dic_mot[is.na(df$dic_mot)] <- ""
  df$dic_norm[is.na(df$dic_norm)] <- ""
  df$dic_morpho[is.na(df$dic_morpho)] <- ""
  df$dic_mot <- tolower(trimws(as.character(df$dic_mot)))
  df$dic_mot <- gsub("[’`´ʼʹ]", "'", df$dic_mot, perl = TRUE)
  df$dic_norm <- tolower(trimws(as.character(df$dic_norm)))
  df$dic_norm <- gsub("[’`´ʼʹ]", "'", df$dic_norm, perl = TRUE)
  df$dic_morpho <- trimws(as.character(df$dic_morpho))
  df <- df[nzchar(df$dic_mot) & nzchar(df$dic_norm), , drop = FALSE]
  df <- df[!duplicated(df$dic_mot), , drop = FALSE]
  df
}
lire_add_expression_depuis_fichier_batch <- function(path_in) {
  if (is.null(path_in) || !nzchar(path_in) || !file.exists(path_in)) return(NULL)

  lecteurs <- list(
    function() utils::read.csv2(path_in, stringsAsFactors = FALSE, encoding = "UTF-8", na.strings = character()),
    function() utils::read.csv(path_in, stringsAsFactors = FALSE, encoding = "UTF-8", na.strings = character(), sep = ","),
    function() utils::read.csv(path_in, stringsAsFactors = FALSE, encoding = "UTF-8", na.strings = character(), sep = ";"),
    function() utils::read.delim(path_in, stringsAsFactors = FALSE, encoding = "UTF-8", na.strings = character(), sep = "\t")
  )

  for (lecteur in lecteurs) {
    df <- tryCatch(lecteur(), error = function(e) NULL)
    df_norm <- normaliser_add_expression_df_batch(df)
    if (!is.null(df_norm)) return(df_norm)
  }

  NULL
}
catalogue_dictionnaires <- function() {
  list(
    lexique_fr = list(fichier = "lexique_fr.txt", langue = "fr", libelle = "français", format = "tsv_iramuteq3", auxiliaires = c("être", "etre")),
    lexique_en = list(fichier = "lexique_en.txt", langue = "en", libelle = "anglais", format = "tsv", auxiliaires = "be"),
    lexique_sp = list(fichier = "lexique_sp.txt", langue = "es", libelle = "espagnol", format = "tsv", auxiliaires = c("ser", "estar")),
    lexique_it = list(fichier = "lexique_it.txt", langue = "it", libelle = "italien", format = "tsv", auxiliaires = "essere"),
    spacy = list(fichier = NA_character_, langue = "xx", libelle = "spaCy", format = "spacy", auxiliaires = character(0))
  )
}

normaliser_source_dictionnaire <- function(source_dictionnaire) {
  source <- trimws(as.character(source_dictionnaire %||% "lexique_fr")[[1]])
  if (!source %in% names(catalogue_dictionnaires())) "lexique_fr" else source
}

infos_dictionnaire <- function(source_dictionnaire) {
  catalogue_dictionnaires()[[normaliser_source_dictionnaire(source_dictionnaire)]]
}

preparer_documents_spacy <- function(textes, ids_docs, config) {
  modele <- scalar_chr(config$spacy_model, "")
  if (!grepl("^[a-z]{2,3}_[a-z0-9_]+_(sm|md|lg|trf)$", modele)) {
    stop("spaCy : indiquez un modèle valide, par exemple en_core_web_md.")
  }
  python <- Sys.which("python3")
  if (!nzchar(python)) stop("spaCy : exécutable python3 introuvable.")
  script <- file.path(repo_root, "backend", "gestion_spacy.py")
  if (!file.exists(script)) stop(paste0("spaCy : module introuvable : ", script))

  input_file <- tempfile("iramuteq-spacy-input-", fileext = ".tsv")
  docs_file <- tempfile("iramuteq-spacy-docs-", fileext = ".tsv")
  lexicon_file <- tempfile("iramuteq-spacy-lexicon-", fileext = ".tsv")
  on.exit(unlink(c(input_file, docs_file, lexicon_file), force = TRUE), add = TRUE)
  utils::write.table(
    data.frame(doc_id = ids_docs, text = as.character(textes), stringsAsFactors = FALSE),
    input_file,
    sep = "\t",
    quote = TRUE,
    row.names = FALSE,
    fileEncoding = "UTF-8"
  )

  morpho_selection <- unique(toupper(trimws(as.character(unlist(config$pos_lexique_a_conserver, use.names = FALSE)))))
  pos_conserves <- morpho_selection[nzchar(morpho_selection) & !(morpho_selection %in% c("NR", "AUTRE_FORME"))]
  cache_key <- paste(
    "spacy",
    modele,
    unname(tools::md5sum(input_file)),
    scalar_bool(config$lexique_utiliser_lemmes, TRUE),
    scalar_bool(config$retirer_stopwords, FALSE),
    scalar_bool(config$supprimer_ponctuation, FALSE),
    scalar_bool(config$supprimer_chiffres, FALSE),
    scalar_bool(config$filtrage_morpho, FALSE),
    paste(sort(pos_conserves), collapse = ","),
    scalar_bool(config$morpho_conserver_hors_lexique, TRUE),
    sep = "::"
  )
  if (exists(cache_key, envir = .iramuteq_runtime_cache, inherits = FALSE)) {
    return(get(cache_key, envir = .iramuteq_runtime_cache, inherits = FALSE))
  }

  args <- c(
    script,
    "--input", input_file,
    "--output-docs", docs_file,
    "--output-lexicon", lexicon_file,
    "--model", modele,
    "--batch-size", as.character(scalar_int(config$spacy_batch_size, 64L, 1L))
  )
  if (scalar_bool(config$lexique_utiliser_lemmes, TRUE)) args <- c(args, "--lemmatize")
  if (scalar_bool(config$retirer_stopwords, FALSE)) args <- c(args, "--remove-stopwords")
  if (scalar_bool(config$supprimer_ponctuation, FALSE)) args <- c(args, "--remove-punct")
  if (scalar_bool(config$supprimer_chiffres, FALSE)) args <- c(args, "--remove-numbers")
  if (scalar_bool(config$filtrage_morpho, FALSE)) {
    args <- c(args, "--filter-morpho", "--keep-pos", paste(pos_conserves, collapse = ","))
    if (scalar_bool(config$morpho_conserver_hors_lexique, TRUE) || any(c("NR", "AUTRE_FORME") %in% morpho_selection)) {
      args <- c(args, "--keep-unknown")
    }
  }

  sortie <- suppressWarnings(system2(python, args = args, stdout = TRUE, stderr = TRUE))
  statut <- attr(sortie, "status") %||% 0L
  if (!identical(as.integer(statut), 0L) || !file.exists(docs_file) || !file.exists(lexicon_file)) {
    stop(paste0("spaCy : échec du prétraitement. ", paste(sortie, collapse = " ")))
  }
  docs <- utils::read.delim(docs_file, sep = "\t", quote = "\"", stringsAsFactors = FALSE, encoding = "UTF-8")
  lexique <- utils::read.delim(lexicon_file, sep = "\t", quote = "\"", stringsAsFactors = FALSE, encoding = "UTF-8")
  idx <- match(ids_docs, as.character(docs$doc_id))
  textes_prepares <- as.character(docs$text[idx])
  textes_prepares[is.na(textes_prepares)] <- ""
  names(textes_prepares) <- ids_docs
  resultat <- list(textes = textes_prepares, lexique = lexique, modele = modele)
  assign(cache_key, resultat, envir = .iramuteq_runtime_cache)
  resultat
}

# Le fichier lexique_fr.txt historique contient dix champs tabulés
# et une ligne vide entre deux entrées. Seuls les trois premiers champs
# sont utilisés pour la lemmatisation et les catégories morphologiques.
# Les autres champs sont ignorés, sans altérer la source originale.
lire_lexique_fr_original_iramuteq3 <- function(chemin) {
  noms_colonnes <- c("c_mot", "c_lemme", "c_morpho",
                     paste0("champ_", 4:10))
  donnees <- utils::read.delim(
    chemin,
    header = FALSE,
    sep = "\t",
    quote = "",
    comment.char = "",
    fill = TRUE,
    blank.lines.skip = TRUE,
    col.names = noms_colonnes,
    colClasses = c(rep("character", 3L), rep("NULL", 7L)),
    na.strings = character(0),
    fileEncoding = "UTF-8",
    stringsAsFactors = FALSE,
    check.names = FALSE
  )
  if (!nrow(donnees)) {
    stop("Le dictionnaire français IRaMuTeQ original est vide.")
  }
  donnees[, c("c_mot", "c_lemme", "c_morpho"), drop = FALSE]
}

charger_lexique <- function(repo_root, source_dictionnaire = "lexique_fr") {
  source_dictionnaire <- normaliser_source_dictionnaire(source_dictionnaire)
  infos <- infos_dictionnaire(source_dictionnaire)
  path <- file.path(repo_root, "dictionnaires", infos$fichier)
  if (!file.exists(path)) {
    stop(paste0("Fichier lexique introuvable: ", path))
  }

  cache_key <- paste0(source_dictionnaire, "::", normalizePath(path, winslash = "/", mustWork = TRUE))
  if (exists(cache_key, envir = .iramuteq_runtime_cache, inherits = FALSE)) {
    return(get(cache_key, envir = .iramuteq_runtime_cache, inherits = FALSE))
  }

  lexique <- if (identical(infos$format, "csv2")) {
    utils::read.csv2(path, stringsAsFactors = FALSE, encoding = "UTF-8")
  } else if (identical(infos$format, "tsv_iramuteq3")) {
    lire_lexique_fr_original_iramuteq3(path)
  } else {
    lexique_lines <- readLines(path, encoding = "UTF-8", warn = FALSE)
    lexique_connection <- textConnection(lexique_lines)
    on.exit(close(lexique_connection), add = TRUE)
    utils::read.delim(
      lexique_connection,
      header = FALSE,
      sep = "\t",
      quote = "\"",
      comment.char = "",
      col.names = c("c_mot", "c_lemme", "c_morpho"),
      stringsAsFactors = FALSE
    )
  }
  colonnes_requises <- c("c_mot", "c_lemme", "c_morpho")
  if (!all(colonnes_requises %in% names(lexique))) {
    stop(paste0("Le fichier ", infos$fichier, " doit contenir trois colonnes: mot, lemme et morphologie."))
  }

  lexique$c_mot <- as.character(lexique$c_mot)
  lexique$c_lemme <- as.character(lexique$c_lemme)
  Encoding(lexique$c_mot) <- "UTF-8"
  Encoding(lexique$c_lemme) <- "UTF-8"
  lexique$c_mot <- sub("^\xef\xbb\xbf", "", lexique$c_mot, useBytes = TRUE)
  lexique$c_mot <- tolower(trimws(lexique$c_mot))
  lexique$c_lemme <- tolower(trimws(lexique$c_lemme))
  lexique$c_morpho <- trimws(as.character(lexique$c_morpho))
  lexique <- lexique[nzchar(lexique$c_mot) & nzchar(lexique$c_lemme), c("c_mot", "c_lemme", "c_morpho"), drop = FALSE]
  lexique <- lexique[!duplicated(lexique$c_mot), , drop = FALSE]
  # Les catégories du TXT original sont conservées sans harmonisation.
  assign(cache_key, lexique, envir = .iramuteq_runtime_cache)
  lexique
}

# Lecture du dictionnaire historique d'expressions françaises.
# Trois champs lexicaux sont extraits ; genre et fréquences restent dans le TXT.
# Deux lignes historiques peuvent comporter moins de dix champs.
lire_expressions_fr_original_iramuteq3 <- function(chemin) {
  lignes <- readLines(chemin, encoding = "UTF-8", warn = FALSE)
  lignes <- lignes[nzchar(trimws(lignes))]
  champs <- strsplit(lignes, "\t", fixed = TRUE)
  longueurs <- lengths(champs)
  if (any(longueurs < 3L)) {
    stop(paste0("Expression française invalide à la ligne ", which(longueurs < 3L)[[1L]], " : trois champs minimum attendus."))
  }
  data.frame(
    dic_mot = vapply(champs, `[[`, character(1), 1L),
    dic_norm = vapply(champs, `[[`, character(1), 2L),
    dic_morpho = vapply(champs, `[[`, character(1), 3L),
    stringsAsFactors = FALSE
  )
}

charger_expressions <- function(repo_root, source_dictionnaire = "lexique_fr") {
  source_dictionnaire <- normaliser_source_dictionnaire(source_dictionnaire)
  chemins_candidats <- switch(
    source_dictionnaire,
    lexique_fr = file.path(repo_root, "dictionnaires", "expression_fr.txt"),
    lexique_en = file.path(repo_root, "dictionnaires", "expression_en.txt"),
    character(0)
  )
  if (!length(chemins_candidats)) {
    return(data.frame(dic_mot = character(0), dic_norm = character(0), stringsAsFactors = FALSE))
  }
  path <- chemins_candidats[file.exists(chemins_candidats)][1]
  if (is.na(path) || !nzchar(path)) {
    stop(
      paste0(
        "Fichier dictionnaire d'expressions introuvable. Chemins testés: ",
        paste(chemins_candidats, collapse = " | ")
      )
    )
  }

  cache_key <- paste0("expressions::", source_dictionnaire, "::", normalizePath(path, winslash = "/", mustWork = TRUE))
  if (exists(cache_key, envir = .iramuteq_runtime_cache, inherits = FALSE)) {
    return(get(cache_key, envir = .iramuteq_runtime_cache, inherits = FALSE))
  }

  expressions <- if (identical(source_dictionnaire, "lexique_fr")) {
    lire_expressions_fr_original_iramuteq3(path)
  } else {
    utils::read.delim(
      path,
      header = FALSE,
      sep = "\t",
      quote = "",
      comment.char = "",
      col.names = c("dic_mot", "dic_norm"),
      stringsAsFactors = FALSE
    )
  }
  colonnes_requises <- c("dic_mot", "dic_norm")
  if (!all(colonnes_requises %in% names(expressions))) {
    stop(paste0("Le fichier d'expressions ", basename(path), " doit contenir les colonnes dic_mot et dic_norm."))
  }

  expressions$dic_mot <- tolower(trimws(as.character(expressions$dic_mot)))
  expressions$dic_mot <- gsub("[’`´ʼʹ]", "'", expressions$dic_mot, perl = TRUE)
  expressions$dic_norm <- tolower(trimws(as.character(expressions$dic_norm)))
  expressions <- expressions[nzchar(expressions$dic_mot) & nzchar(expressions$dic_norm), c("dic_mot", "dic_norm"), drop = FALSE]
  # IRaMuTeQ 3.0 construit un dictionnaire Python : la dernière entrée homographe prévaut.
  # Les autres dictionnaires conservent leur priorité de première occurrence.
  garder_derniere <- identical(source_dictionnaire, "lexique_fr")
  expressions <- expressions[!duplicated(expressions$dic_mot, fromLast = garder_derniere), , drop = FALSE]
  attr(expressions, "source_file") <- path
  assign(cache_key, expressions, envir = .iramuteq_runtime_cache)
  expressions
}

appliquer_dictionnaire_expressions <- function(textes, expressions_df, traitement_historique = FALSE) {
  if (is.null(textes) || length(textes) == 0 ||
      is.null(expressions_df) || !is.data.frame(expressions_df) || nrow(expressions_df) == 0) {
    return(list(textes = as.character(textes), n_patterns = 0L, n_occurrences = 0L))
  }
  textes_out <- as.character(textes)
  textes_out <- gsub("[’`´ʼʹ]", "'", textes_out, perl = TRUE)
  dic <- expressions_df
  # IRaMuTeQ 3.0 trie les clés par ordre lexicographique décroissant (Unicode).
  # Les autres langues conservent le tri initial par longueur décroissante.
  ord <- if (isTRUE(traitement_historique)) {
    order(enc2utf8(as.character(dic$dic_mot)), decreasing = TRUE, method = "radix")
  } else {
    order(nchar(dic$dic_mot), decreasing = TRUE)
  }
  dic <- dic[ord, , drop = FALSE]
  n_occurrences <- 0L

  construire_motif_regex_expression <- function(motif) {
    accent_map <- list(
      a = "aàáâäãå",
      e = "eèéêë",
      i = "iìíîï",
      o = "oòóôöõø",
      u = "uùúûü",
      y = "yÿ",
      c = "cç",
      n = "nñ"
    )
    chars <- strsplit(motif, "", fixed = TRUE)[[1]]
    out <- character(length(chars))
    for (k in seq_along(chars)) {
      ch <- chars[[k]]
      ch_l <- tolower(ch)
      if (ch == "'") {
        out[[k]] <- "['’`´ʼʹ]"
      } else if (ch_l %in% names(accent_map)) {
        out[[k]] <- paste0("[", accent_map[[ch_l]], "]")
      } else if (ch_l == "œ") {
        out[[k]] <- "(?:œ|oe)"
      } else {
        regex_chars <- c("\\", "^", "$", ".", "|", "?", "*", "+", "(", ")", "[", "]", "{", "}")
        out[[k]] <- if (ch %in% regex_chars) paste0("\\", ch) else ch
      }
    }
    paste0(out, collapse = "")
  }

  for (i in seq_len(nrow(dic))) {
    motif <- dic$dic_mot[[i]]
    remplacement <- dic$dic_norm[[i]]
    # L’équivalent de Python txt.replace() est une substitution littérale
    # sensible à la casse, y compris au milieu d’un mot, sans frontière regex.
    if (isTRUE(traitement_historique)) {
      matches <- gregexpr(motif, textes_out, fixed = TRUE)
    } else {
      motif_echappe <- construire_motif_regex_expression(motif)
      regex <- paste0("(?i)(?<![[:alnum:]_])", motif_echappe, "(?![[:alnum:]_])")
      matches <- gregexpr(regex, textes_out, perl = TRUE)
    }
    captures <- regmatches(textes_out, matches)
    captures_count <- sum(lengths(captures), na.rm = TRUE)
    if (captures_count > 0L) {
      remplacements <- lapply(captures, function(vals) {
        if (!length(vals)) return(character(0))
        rep(remplacement, length(vals))
      })
      regmatches(textes_out, matches) <- remplacements
      n_occurrences <- n_occurrences + as.integer(captures_count)
    }
    if (i < nrow(dic) && (i %% 250L) == 0L) {
      progress_pct <- 24L + as.integer(floor((i / nrow(dic)) * 3))
      log_info(
        paste0(
          "Application du dictionnaire d'expressions : ",
          i,
          "/",
          nrow(dic),
          " entrées traitées (",
          n_occurrences,
          " remplacement(s) détecté(s))."
        ),
        progress = progress_pct
      )
    }
  }
  list(textes = textes_out, n_patterns = nrow(dic), n_occurrences = as.integer(n_occurrences))
}

# Sélectionne les formes selon leur fréquence totale dans le corpus.
# La clé de configuration min_docfreq est conservée pour compatibilité.
filtrer_formes_par_occurrences <- function(dfm_obj, frequence_minimale) {
  quanteda::dfm_trim(dfm_obj, min_termfreq = frequence_minimale, termfreq_type = "count")
}

# Applique les dictionnaires d'expressions sans modifier les options existantes.
appliquer_expressions_configurees <- function(textes_orig, config,
                                             source_dictionnaire, infos_langue) {
  # Composer les accents Unicode avant le dictionnaire, y compris si celui-ci
  # est désactivé. Les formes lexicales restent identiques en NFC et en NFD.
  textes_orig <- stringi::stri_trans_nfc(as.character(textes_orig))
  expressions_actives_df <- NULL

  if (scalar_bool(config$expression_utiliser_dictionnaire, FALSE)) {
    expression_base_df <- charger_expressions(repo_root, source_dictionnaire)
    expression_base_df$source_expr <- "base"
    expressions_actives_df <- expression_base_df
    if (nrow(expression_base_df) > 0) {
      log_info(
        paste0(
          "Dictionnaire d'expressions ",
          infos_langue$libelle,
          " chargé : ",
          nrow(expression_base_df),
          " entrées (source=",
          attr(expression_base_df, "source_file") %||% "inconnue",
          ")."
        ),
        progress = 24
      )
    } else {
      log_info(
        paste0("Aucun dictionnaire d'expressions de base n'est fourni pour la langue ", infos_langue$libelle, "."),
        progress = 24
      )
    }

    add_expression_actif <- scalar_bool(config$utiliser_add_expression, FALSE) && identical(source_dictionnaire, "lexique_fr")
    expr_session_df <- NULL
    if (isTRUE(add_expression_actif) && !is.null(config$expression_annotations)) {
      expr_session_df <- normaliser_add_expression_df_batch(config$expression_annotations)
    }

    if (isTRUE(add_expression_actif) && (is.null(expr_session_df) || !nrow(expr_session_df))) {
      add_expression_path <- Sys.getenv("IRAMUTEQ_ADD_EXPRESSION_PATH", unset = "")
      if (!nzchar(add_expression_path)) {
        add_expression_path <- file.path(repo_root, "dictionnaires", "add_expression_fr.csv")
      }
      expr_session_df <- lire_add_expression_depuis_fichier_batch(add_expression_path)
      if (!is.null(expr_session_df) && nrow(expr_session_df) > 0) {
        log_info(
          paste0(
            "add_expression_fr.csv rechargé depuis le disque : ",
            nrow(expr_session_df),
            " entrées (",
            add_expression_path,
            ")."
          ),
          progress = 25
        )
      }
    }

    if (isTRUE(add_expression_actif) && !is.null(expr_session_df) && nrow(expr_session_df) > 0) {
      log_info(paste0("add_expression_fr.csv chargé : ", nrow(expr_session_df), " entrées utilisateur."), progress = 25)
      expr_session_df$source_expr <- "user"
      deja_base <- expr_session_df$dic_mot %in% expression_base_df$dic_mot
      expr_session_ajouts <- expr_session_df[!deja_base, c("dic_mot", "dic_norm", "source_expr"), drop = FALSE]
      expressions_actives_df <- rbind(
        expression_base_df[, c("dic_mot", "dic_norm", "source_expr"), drop = FALSE],
        expr_session_ajouts
      )
      expressions_actives_df <- expressions_actives_df[!duplicated(expressions_actives_df$dic_mot), , drop = FALSE]
      log_info(
        paste0(
          "Dictionnaire utilisateur ajouté au dictionnaire de base : +",
          nrow(expr_session_ajouts),
          " nouvelle(s) entrée(s) (",
          sum(deja_base),
          " déjà présentes ignorées)."
        ),
        progress = 26
      )
    } else if (isTRUE(add_expression_actif)) {
      log_info("add_expression_fr.csv active mais vide/invalide ; utilisation du dictionnaire de base uniquement.", progress = 25)
    } else {
      log_info("add_expression_fr.csv non activé ; utilisation du dictionnaire de base uniquement.", progress = 25)
    }

    log_info(
      paste0(
        "Dictionnaire d'expressions chargé : ",
        nrow(expressions_actives_df),
        " entrées actives."
      ),
      progress = 27
    )

    if (nrow(expressions_actives_df) > 0) {
      # Le comportement historique est réservé aux expressions françaises.
      traitement_historique <- identical(source_dictionnaire, "lexique_fr")
      appliquer_natif <- function(textes, expressions_df) {
        appliquer_dictionnaire_expressions(
          textes, expressions_df, traitement_historique = traitement_historique
        )
      }
      if (isTRUE(traitement_historique)) {
        log_info("IRaMuTeQ 3.0 : dernière entrée homographe, tri lexicographique décroissant et remplacement littéral.", progress = 27)
      }
      if (identical(scalar_chr(config$methode_dictionnaire_expressions, "classique"), "aho_corasick")) {
        source(file.path(repo_root, "backend", "r", "methodeAho.R"), local = TRUE)
        log_info("Dictionnaire d'expressions : méthode Aho-Corasick (présélection) et substitutions natives.", progress = 27)
        remplacements_expr <- tryCatch(
          appliquer_dictionnaire_expressions_aho(
            textes = textes_orig,
            expressions_df = expressions_actives_df,
            script_python = file.path(repo_root, "backend", "r", "methodeAho.py"),
            appliquer_natif = appliquer_natif,
            traitement_historique = traitement_historique
          ),
          error = function(e) {
            # Si l'indexation rapide échoue, appliquer le traitement classique
            # sans interrompre l'analyse ni perdre une fonctionnalité.
            log_info(paste0(
              "Présélection Aho-Corasick indisponible : ", conditionMessage(e),
              ". Repli sur la méthode classique."
            ))
            appliquer_natif(textes_orig, expressions_actives_df)
          }
        )
      } else {
        remplacements_expr <- appliquer_natif(textes_orig, expressions_actives_df)
      }
      textes_orig <- remplacements_expr$textes
      log_info(
        paste0(
          "Dictionnaire d'expressions appliqué avant analyse : ",
          remplacements_expr$n_occurrences,
          " occurrence(s) remplacée(s) via ",
          remplacements_expr$n_patterns,
          " entrée(s) du dictionnaire."
        ),
        progress = 28
      )
    }
  } else {
    log_info("Dictionnaire d'expressions désactivé (expression_utiliser_dictionnaire=0).", progress = 24)
  }

  list(textes = textes_orig, expressions_actives_df = expressions_actives_df)
}

# Alignement de l'ordre officiel : lower, firstclean, charact,
# expressions, apos et tiret, puis make_uces() sur le texte préparé.
preparer_corpus_avant_segmentation_iramuteq3 <- function(corpus_importe, config) {
  # NFC dès l'entrée : éviter que le nettoyage transforme un accent combinant
  # en espace et fragmente des formes comme "métier" en "me tier".
  textes <- stringi::stri_trans_nfc(as.character(corpus_importe))
  textes[is.na(textes)] <- ""
  textes <- tolower(gsub("\u00a0", " ", textes, fixed = TRUE))
  textes <- gsub("[’´ʼʹ]", "'", textes, perl = TRUE)
  textes <- gsub(intToUtf8(96L), "'", textes, fixed = TRUE)
  textes <- gsub("œ", "oe", textes, fixed = TRUE)
  # firstclean() : les points de suspension deviennent le marqueur £$£.
  # Il peut ensuite être éliminé par le nettoyage de caractères officiel.
  textes <- gsub("...", " £$£ ", textes, fixed = TRUE)
  textes <- gsub("…", " £$£ ", textes, fixed = TRUE)
  textes <- gsub("([?!.,;:])", " \\1 ", textes, perl = TRUE)

  # Caractères nettoyés avant les expressions, apostrophes/tirets ensuite.
  textes <- appliquer_nettoyage_iramuteq(
    textes = textes,
    activer_nettoyage = scalar_bool(config$nettoyage_caracteres, TRUE),
    forcer_minuscules = TRUE,
    supprimer_chiffres = scalar_bool(config$supprimer_chiffres, FALSE),
    supprimer_apostrophes = FALSE,
    remplacer_tirets_espaces = FALSE,
    compatibilite_corpus_iramuteq = FALSE
  )
  source_dictionnaire <- normaliser_source_dictionnaire(
    scalar_chr(config$source_dictionnaire, "lexique_fr")
  )
  infos_langue <- infos_dictionnaire(source_dictionnaire)
  expressions <- appliquer_expressions_configurees(
    textes, config, source_dictionnaire, infos_langue
  )
  textes <- appliquer_nettoyage_iramuteq(
    textes = expressions$textes,
    activer_nettoyage = FALSE,
    forcer_minuscules = TRUE,
    supprimer_chiffres = FALSE,
    supprimer_apostrophes = FALSE,
    remplacer_tirets_espaces = scalar_bool(config$remplacer_tirets_espaces, FALSE),
    compatibilite_corpus_iramuteq = scalar_bool(config$labbe_pretraitement_iramuteq, FALSE)
  )
  if (scalar_bool(config$supprimer_apostrophes, TRUE)) {
    # corpus.py::doapos() : l'auteur devient l auteur, sans perte de l'élision.
    textes <- gsub("'", " ", textes, fixed = TRUE)
    textes <- gsub("[[:space:]]+", " ", textes, perl = TRUE)
    textes <- trimws(textes)
  }
  corpus_prepare <- corpus_importe
  # quanteda >= 3 : remplacer les textes par l'opérateur [<-.
  # Les identifiants et les métadonnées du corpus sont conservés.
  corpus_prepare[] <- textes
  log_info("IRaMuTeQ 3.0 : nettoyage et expressions réalisés avant le découpage.", progress = 16)
  list(corpus = corpus_prepare,
       expressions_actives_df = expressions$expressions_actives_df,
       deja_nettoye = TRUE)
}

# Les statistiques générales doivent porter sur les formes du corpus,
# avant la lemmatisation et les sélections morphosyntaxiques de la CHD.
# Le logiciel officiel calcule gettotocc() et len(corpus.formes).
calculer_statistiques_generales_corpus <- function(tok) {
  frequences <- sort(
    as.numeric(Matrix::colSums(quanteda::dfm(tok))),
    decreasing = TRUE
  )
  frequences <- frequences[is.finite(frequences) & !is.na(frequences) & frequences > 0]
  list(
    n_tokens = sum(frequences),
    n_formes = length(frequences),
    n_hapax = sum(frequences == 1),
    frequences = frequences
  )
}


# Identifier les flexions des auxiliaires sélectionnés dans le lexique français.
# Ces formes quittent la matrice CHD active mais restent dans les tokens
# pour leur projection comme variables supplémentaires AUX.
identifier_formes_auxiliaires_cochees <- function(lexique_df, config, source_dictionnaire = "lexique_fr") {
  if (!identical(source_dictionnaire, "lexique_fr") ||
      is.null(lexique_df) || !is.data.frame(lexique_df) ||
      !all(c("c_mot", "c_lemme") %in% names(lexique_df))) {
    return(character(0))
  }
  lemmes <- character(0)
  if (scalar_bool(config$morpho_exclure_etre_verbe, FALSE)) {
    lemmes <- c(lemmes, "être", "etre")
  }
  if (scalar_bool(config$morpho_exclure_avoir_verbe, FALSE)) {
    lemmes <- c(lemmes, "avoir")
  }
  if (!length(lemmes)) return(character(0))
  lemmes_lexique <- tolower(trimws(as.character(lexique_df$c_lemme)))
  formes <- unique(c(
    tolower(trimws(as.character(lexique_df$c_mot[lemmes_lexique %in% lemmes]))),
    lemmes
  ))
  formes[!is.na(formes) & nzchar(formes)]
}


# VER_SUP regroupe huit lemmes du dictionnaire français IRaMuTeQ.
# Une option explicite permet de les traiter comme formes supplémentaires,
# sans les retirer des tokens utilisés pour l'AFC passive.
identifier_formes_verbes_sup_cochees <- function(lexique_df, config, source_dictionnaire = "lexique_fr") {
  lemmes <- c(
    "croire", "devoir", "dire", "faire",
    "falloir", "pouvoir", "savoir", "vouloir"
  )
  if (!identical(source_dictionnaire, "lexique_fr") ||
      !scalar_bool(config$morpho_forcer_verbes_sup, TRUE) ||
      is.null(lexique_df) || !is.data.frame(lexique_df) ||
      !all(c("c_mot", "c_lemme") %in% names(lexique_df))) {
    return(character(0))
  }
  lemmes_lexique <- tolower(trimws(as.character(lexique_df$c_lemme)))
  formes <- unique(c(
    tolower(trimws(as.character(lexique_df$c_mot[lemmes_lexique %in% lemmes]))),
    lemmes
  ))
  formes[!is.na(formes) & nzchar(formes)]
}

# IRaMuTeQ 3.0 attribue au lemme le statut grammatical de sa première
# forme rencontrée dans le corpus (corpus.py : make_lems, classe Lem).
# Ne pas attribuer automatiquement un statut actif à tous les homographes
# lorsqu'une seule flexion du même lemme est active dans le dictionnaire.
determiner_statuts_lemmes_iramuteq3 <- function(tokens_avant_lemmatisation,
                                               lexique_df,
                                               utiliser_lemmes = TRUE) {
  if (is.null(lexique_df) || !is.data.frame(lexique_df) ||
      !all(c("c_mot", "c_lemme", "c_morpho") %in% names(lexique_df))) {
    stop("Statut grammatical historique : lexique incomplet.")
  }
  formes_observees <- unique(tolower(trimws(as.character(
    unlist(as.list(tokens_avant_lemmatisation), use.names = FALSE)
  ))))
  formes_observees <- formes_observees[
    !is.na(formes_observees) & nzchar(formes_observees)
  ]
  if (!length(formes_observees)) return(character(0))

  indices <- match(formes_observees, lexique_df$c_mot)
  reconnues <- !is.na(indices)
  lemmes <- formes_observees
  categories <- rep("NR", length(formes_observees))

  if (any(reconnues)) {
    lemmes[reconnues] <- tolower(trimws(as.character(
      lexique_df$c_lemme[indices[reconnues]]
    )))
    categories[reconnues] <- toupper(trimws(as.character(
      lexique_df$c_morpho[indices[reconnues]]
    )))
  }
  categories[is.na(categories) | !nzchar(categories)] <- "NR"
  categories[!reconnues & grepl("^[0-9]+$", formes_observees)] <- "NUM"
  lemmes[is.na(lemmes) | !nzchar(lemmes)] <- formes_observees[
    is.na(lemmes) | !nzchar(lemmes)
  ]

  cles <- if (isTRUE(utiliser_lemmes)) lemmes else formes_observees
  premieres_occurrences <- !duplicated(cles)
  stats::setNames(categories[premieres_occurrences], cles[premieres_occurrences])
}

# Reprendre les mots déjà délimités par la segmentation, sans appliquer
# une nouvelle tokenisation linguistique quand la lemmatisation est désactivée.
# L'objet tokens conserve les traitements aval : filtres, DFM et statistiques.
tokeniser_uce_sans_lemmatisation <- function(textes, ids_docs,
                                             supprimer_ponctuation = FALSE,
                                             supprimer_chiffres = FALSE) {
  if (length(textes) != length(ids_docs)) {
    stop("Tokenisation sans lemmatisation : nombre d'UCE et d'identifiants différent.")
  }
  liste_mots <- lapply(as.character(textes), function(texte) {
    if (is.na(texte) || !nzchar(trimws(texte))) return(character(0))
    mots <- strsplit(trimws(texte), "[[:space:]]+", perl = TRUE)[[1L]]
    if (isTRUE(supprimer_ponctuation)) {
      mots <- mots[!grepl("^[[:punct:]]+$", mots)]
    }
    if (isTRUE(supprimer_chiffres)) {
      mots <- mots[!grepl("^[0-9]+$", mots)]
    }
    mots
  })
  names(liste_mots) <- as.character(ids_docs)
  quanteda::as.tokens(liste_mots)
}

preparer_pipeline_chd <- function(segmented_corpus, config, preparation_initiale = NULL) {
  ids_docs <- as.character(quanteda::docnames(segmented_corpus))
  textes_orig <- as.character(segmented_corpus)
  source_dictionnaire <- normaliser_source_dictionnaire(scalar_chr(config$source_dictionnaire, "lexique_fr"))
  infos_langue <- infos_dictionnaire(source_dictionnaire)
  utiliser_spacy <- identical(source_dictionnaire, "spacy")
  if (isTRUE(utiliser_spacy)) {
    infos_langue$langue <- sub("_.*$", "", scalar_chr(config$spacy_model, "xx"))
  }
  if (is.list(preparation_initiale) && isTRUE(preparation_initiale$deja_nettoye)) {
    # Le nettoyage et les expressions ont déjà été appliqués avant découpage.
    expressions_actives_df <- preparation_initiale$expressions_actives_df
    textes_nettoyes <- textes_orig
    log_info("IRaMuTeQ 3.0 : préparation initiale réutilisée sans double nettoyage.", progress = 30)
  } else {
    # Les deux anciens modes gardent exactement leur ordre de traitement.
    expressions_preparees <- appliquer_expressions_configurees(
      textes_orig, config, source_dictionnaire, infos_langue
    )
    textes_orig <- expressions_preparees$textes
    expressions_actives_df <- expressions_preparees$expressions_actives_df
    log_info("Préparation du texte (nettoyage / minuscules).", progress = 30)
    textes_nettoyes <- appliquer_nettoyage_iramuteq(
      textes = textes_orig,
      activer_nettoyage = scalar_bool(config$nettoyage_caracteres, TRUE),
      forcer_minuscules = TRUE,
      supprimer_chiffres = scalar_bool(config$supprimer_chiffres, FALSE),
      supprimer_apostrophes = scalar_bool(config$supprimer_apostrophes, TRUE),
      remplacer_tirets_espaces = scalar_bool(config$remplacer_tirets_espaces, FALSE),
      compatibilite_corpus_iramuteq = scalar_bool(config$labbe_pretraitement_iramuteq, FALSE)
    )
  }
  textes_chd <- textes_nettoyes
  names(textes_chd) <- ids_docs

  spacy_pipeline <- NULL
  textes_tok <- textes_chd
  if (isTRUE(utiliser_spacy)) {
    log_info(paste0("spaCy : lancement du modèle ", scalar_chr(config$spacy_model, ""), "."), progress = 31)
    spacy_pipeline <- preparer_documents_spacy(textes_chd, ids_docs, config)
    textes_tok <- spacy_pipeline$textes
    log_info(
      paste0("spaCy : prétraitement terminé avec ", spacy_pipeline$modele, " ; ", nrow(spacy_pipeline$lexique), " formes observées."),
      progress = 32
    )
  } else if (scalar_bool(config$retirer_stopwords, FALSE) && identical(infos_langue$langue, "fr")) {
    textes_tok <- gsub(
      pattern = "(?i)\\b(?:[cdjlmnst]|qu)['’`´ʼʹ](?=[[:alpha:]])",
      replacement = "",
      x = textes_tok,
      perl = TRUE
    )
  }

  log_info("IRaMuTeQ-lite : préparation du texte exécutée via iramuteqlite/nettoyage_iramuteq.R", progress = 32)
  log_info(
    paste0(
      "Diagnostic du pipeline : dictionnaire=",
      source_dictionnaire,
      " | langue=",
      infos_langue$langue,
      " | filtrage_morpho=",
      ifelse(scalar_bool(config$filtrage_morpho, FALSE), "1", "0"),
      " | inclure_nr=",
      ifelse(
        scalar_bool(config$morpho_conserver_hors_lexique, TRUE) ||
          any(c("NR", "AUTRE_FORME") %in% toupper(trimws(as.character(unlist(config$pos_lexique_a_conserver, use.names = FALSE))))),
        "1",
        "0"
      ),
      " | retirer_stopwords=",
      ifelse(scalar_bool(config$retirer_stopwords, FALSE), "1", "0"),
      " | supprimer_ponctuation=",
      ifelse(scalar_bool(config$supprimer_ponctuation, FALSE), "1", "0"),
      " | mode_segmentation=",
      normaliser_mode_segmentation(
        config$mode_segmentation,
        scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE)
      ),
      " | segmenter_sur_ponctuation_forte=",
      ifelse(scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE), "1", "0"),
      " | supprimer_chiffres=",
      ifelse(scalar_bool(config$supprimer_chiffres, FALSE), "1", "0"),
      " | supprimer_apostrophes=",
      ifelse(scalar_bool(config$supprimer_apostrophes, TRUE), "1", "0"),
      " | remplacer_tirets_espaces=",
      ifelse(scalar_bool(config$remplacer_tirets_espaces, FALSE), "1", "0"),
      " | nettoyage_caracteres=",
      ifelse(scalar_bool(config$nettoyage_caracteres, TRUE), "1", "0")
    ),
    progress = 33
  )

  est_segmentation_officielle <- identical(
    normaliser_mode_segmentation(
      config$mode_segmentation,
      scalar_bool(config$segmenter_sur_ponctuation_forte, TRUE)
    ),
    "iramuteq_3"
  )
  # Le tokenizer de quanteda n'intervient que si la lemmatisation
  # par dictionnaire est demandée. Sinon, respecter les mots déjà délimités
  # par la segmentation, sans seconde tokenisation linguistique.
  lemmatisation_dictionnaire <- !isTRUE(utiliser_spacy) &&
    scalar_bool(config$lexique_utiliser_lemmes, TRUE)
  if (isTRUE(lemmatisation_dictionnaire)) {
    tok <- quanteda::tokens(
      textes_tok,
      # En mode officiel, les séparateurs sont déjà éliminés après découpage.
      remove_punct = scalar_bool(config$supprimer_ponctuation, FALSE) &&
        !est_segmentation_officielle,
      remove_numbers = scalar_bool(config$supprimer_chiffres, FALSE)
    )
  } else {
    tok <- tokeniser_uce_sans_lemmatisation(
      textes = textes_tok,
      ids_docs = ids_docs,
      supprimer_ponctuation = scalar_bool(config$supprimer_ponctuation, FALSE) &&
        !est_segmentation_officielle,
      supprimer_chiffres = scalar_bool(config$supprimer_chiffres, FALSE)
    )
    log_info(
      "Lemmatisation désactivée : UCE reprises sans seconde tokenisation quanteda.",
      progress = 33
    )
  }
  quanteda::docnames(tok) <- ids_docs
  tok <- quanteda::tokens_tolower(tok)

  # Compter toutes les formes avant lemmatisation, stopwords et morphologie.
  stats_corpus <- calculer_statistiques_generales_corpus(tok)
  log_info(
    paste0(
      "Statistiques générales du corpus (avant sélection morphosyntaxique) : ",
      stats_corpus$n_tokens, " occurrences ; ", stats_corpus$n_formes, " formes."
    ),
    progress = 34
  )

  lexique_df <- if (isTRUE(utiliser_spacy)) spacy_pipeline$lexique else NULL
  if (!isTRUE(utiliser_spacy) && (scalar_bool(config$lexique_utiliser_lemmes, TRUE) || scalar_bool(config$filtrage_morpho, FALSE))) {
    lexique_df <- charger_lexique(repo_root, source_dictionnaire)
    log_info(
      paste0("Lexique ", infos_langue$libelle, " chargé : ", nrow(lexique_df), " entrées."),
      progress = 34
    )
    if (identical(source_dictionnaire, "lexique_fr")) {
      log_info(
        "Lexique français : TXT original IRaMuTeQ, catégories grammaticales non modifiées.",
        progress = 34
      )
    }
  }

  # Capturer l'ordre d'apparition des formes AVANT le remplacement par leurs
  # lemmes. Après lemmatisation, cette information historique est perdue.
  statuts_lemmes_historiques <- NULL
  if (isTRUE(est_segmentation_officielle) &&
      identical(source_dictionnaire, "lexique_fr") &&
      scalar_bool(config$filtrage_morpho, FALSE) &&
      !is.null(lexique_df)) {
    statuts_lemmes_historiques <- determiner_statuts_lemmes_iramuteq3(
      tokens_avant_lemmatisation = tok,
      lexique_df = lexique_df,
      utiliser_lemmes = scalar_bool(config$lexique_utiliser_lemmes, TRUE)
    )
    log_info(paste0(
      "IRaMuTeQ 3.0 : catégories des lemmes déterminées par la première ",
      "forme rencontrée (", length(statuts_lemmes_historiques),
      " entrées lexicales)."
    ), progress = 34)
  }

  # Conserver les formes effectivement observées avant la lemmatisation.
  # Ce jeu de jetons sert uniquement à l'audit des formes associées, sans modifier la CHD.
  tokens_avant_lemmatisation <- tok

  if (!isTRUE(utiliser_spacy) && scalar_bool(config$lexique_utiliser_lemmes, TRUE) && !is.null(lexique_df)) {
    vocabulaire <- quanteda::featnames(quanteda::dfm(tok))
    idx <- match(vocabulaire, lexique_df$c_mot)
    a_remplacer <- !is.na(idx)
    if (any(a_remplacer)) {
      motifs <- vocabulaire[a_remplacer]
      remplacements <- lexique_df$c_lemme[idx[a_remplacer]]
      tok <- quanteda::tokens_replace(
        tok,
        pattern = motifs,
        replacement = remplacements,
        valuetype = "fixed",
        case_insensitive = FALSE
      )
      log_info(
        paste0("Lemmatisation ", source_dictionnaire, " appliquée sur ", length(motifs), " formes du vocabulaire."),
        progress = 34
      )
    }
  }

  if (!isTRUE(utiliser_spacy) && scalar_bool(config$retirer_stopwords, FALSE)) {
    stop_langue <- quanteda::stopwords(infos_langue$langue)
    n_feat_avant_stop <- quanteda::nfeat(quanteda::dfm(tok))
    tok <- quanteda::tokens_remove(tok, pattern = stop_langue, valuetype = "fixed", case_insensitive = TRUE)
    n_feat_apres_stop <- quanteda::nfeat(quanteda::dfm(tok))
    log_info(
      paste0(
        "Filtrage des stopwords quanteda(",
        infos_langue$langue,
        ") appliqué : ",
        n_feat_avant_stop,
        " -> ",
        n_feat_apres_stop,
        " termes uniques."
      ),
      progress = 36
    )
  }

  dfm_obj <- quanteda::dfm(tok)
  quanteda::docnames(dfm_obj) <- ids_docs

  # Nombre de lemmes distincts avant sélection des catégories grammaticales
  # et avant application du seuil minimal de fréquence de la CHD.
  nombre_lemmes <- as.integer(quanteda::nfeat(dfm_obj))

  source_dict_chd <- source_dictionnaire
  if (!isTRUE(utiliser_spacy) && scalar_bool(config$filtrage_morpho, FALSE)) {
    morpho_selection <- unique(toupper(trimws(as.character(unlist(config$pos_lexique_a_conserver, use.names = FALSE)))))
    # Compatibilité : les anciennes configurations enregistrées sous AUTRE_FORME
    # utilisent désormais le code historique NR du lexique IRaMuTeQ.
    morpho_selection[morpho_selection == "AUTRE_FORME"] <- "NR"
    inclure_autre_forme <- scalar_bool(config$morpho_conserver_hors_lexique, TRUE) || ("NR" %in% morpho_selection)
    if (isTRUE(inclure_autre_forme) && !("NR" %in% morpho_selection)) {
      morpho_selection <- c(morpho_selection, "NR")
    }
    morpho_selection_lexique <- setdiff(morpho_selection, "NR")

    if (length(morpho_selection_lexique) > 0 || isTRUE(inclure_autre_forme)) {
      lex <- lexique_df
      lex_morpho <- toupper(trimws(as.character(lex$c_morpho)))
      # Lorsque l'option VER_SUP est décochée, les huit lemmes du groupe
      # sont traités comme VER et peuvent participer à la CHD / AFC active.
      # L'option cochée (défaut) conserve leur statut supplémentaire.
      if (identical(source_dictionnaire, "lexique_fr") &&
          !scalar_bool(config$morpho_forcer_verbes_sup, TRUE)) {
        verbes_sup_lemmas <- c(
          "croire", "devoir", "dire", "faire",
          "falloir", "pouvoir", "savoir", "vouloir"
        )
        lemmes_du_lexique <- tolower(trimws(as.character(lex$c_lemme)))
        lex_morpho[lemmes_du_lexique %in% verbes_sup_lemmas] <- "VER"
      }
      idx <- nzchar(lex_morpho) & lex_morpho %in% morpho_selection_lexique
      termes_autorises <- unique(c(
        tolower(trimws(as.character(lex$c_mot[idx]))),
        tolower(trimws(as.character(lex$c_lemme[idx])))
      ))
      termes_autorises <- termes_autorises[nzchar(termes_autorises)]

      # NR est le code historique des formes non reconnues dans IRaMuTeQ.
      # Inclure les entrées absentes du lexique, mais aussi celles dont
      # c_morpho est vide, NR ou AUTRE_FORME. Ne jamais réintroduire
      # une forme également identifiée sous une catégorie grammaticale connue.
      idx_autre_forme <- is.na(lex_morpho) | !nzchar(lex_morpho) |
        lex_morpho %in% c("NR", "AUTRE_FORME")
      termes_autre_forme <- unique(c(
        tolower(trimws(as.character(lex$c_mot[idx_autre_forme]))),
        tolower(trimws(as.character(lex$c_lemme[idx_autre_forme])))
      ))
      termes_autre_forme <- termes_autre_forme[!is.na(termes_autre_forme) & nzchar(termes_autre_forme)]
      idx_categories_connues <- !idx_autre_forme
      termes_categories_connues <- unique(c(
        tolower(trimws(as.character(lex$c_mot[idx_categories_connues]))),
        tolower(trimws(as.character(lex$c_lemme[idx_categories_connues])))
      ))
      termes_categories_connues <- termes_categories_connues[
        !is.na(termes_categories_connues) & nzchar(termes_categories_connues)
      ]

      toutes_formes_lexique <- unique(c(
        tolower(trimws(as.character(lex$c_mot))),
        tolower(trimws(as.character(lex$c_lemme)))
      ))
      toutes_formes_lexique <- toutes_formes_lexique[nzchar(toutes_formes_lexique)]

      featnames_dfm <- quanteda::featnames(dfm_obj)
      featnames_norm <- tolower(trimws(as.character(featnames_dfm)))
      featnames_core <- gsub("^[[:punct:]]+|[[:punct:]]+$", "", featnames_norm, perl = TRUE)
      is_punct_feature <- !nzchar(featnames_core)

      in_selection <- (featnames_norm %in% termes_autorises) | (featnames_core %in% termes_autorises)
      in_lexique <- (featnames_norm %in% toutes_formes_lexique) | (featnames_core %in% toutes_formes_lexique)

      # Dans IRaMuTeQ 3.0, les chiffres (NUM) sont supplémentaires par
      # défaut et ne doivent pas entrer comme formes inconnues actives (NR).
      # Une sélection explicite de NUM en variables actives est néanmoins
      # respectée pour autoriser les configurations personnalisées.
      is_numeric_feature <- grepl("^[0-9]+$", featnames_core)
      keep_mask <- in_selection
      if ("NUM" %in% morpho_selection_lexique) {
        keep_mask <- keep_mask | is_numeric_feature
      }
      if (isTRUE(inclure_autre_forme)) {
        in_autre_forme_lexique <- (featnames_norm %in% termes_autre_forme) |
          (featnames_core %in% termes_autre_forme)
        in_categorie_connue <- (featnames_norm %in% termes_categories_connues) |
          (featnames_core %in% termes_categories_connues)
        formes_nr <- !in_lexique | (in_autre_forme_lexique & !in_categorie_connue)
        keep_mask <- keep_mask | (formes_nr & !is_punct_feature & !is_numeric_feature)
      }

      # En mode historique, le statut du lemme dépend exclusivement de la
      # première forme observée, comme dans corpus.py::make_lems().
      # L'ancienne union des lemmes actifs pouvait réintroduire des formes
      # supplémentaires : force (ADJ_IND), bravo / merci (ONO), etc.
      if (!is.null(statuts_lemmes_historiques)) {
        codes_grammaticaux <- unname(statuts_lemmes_historiques[featnames_norm])
        sans_code <- is.na(codes_grammaticaux)
        if (any(sans_code)) {
          codes_grammaticaux[sans_code] <- unname(
            statuts_lemmes_historiques[featnames_core[sans_code]]
          )
        }
        codes_grammaticaux[is.na(codes_grammaticaux)] <- "NR"

        # Conserver l'option existante de reclassement des huit VER_SUP en VER.
        if (identical(source_dictionnaire, "lexique_fr") &&
            !scalar_bool(config$morpho_forcer_verbes_sup, TRUE)) {
          verbes_reclasses <- c(
            "croire", "devoir", "dire", "faire",
            "falloir", "pouvoir", "savoir", "vouloir"
          )
          codes_grammaticaux[
            featnames_norm %in% verbes_reclasses &
              codes_grammaticaux == "VER_SUP"
          ] <- "VER"
        }

        keep_mask_historique <- codes_grammaticaux %in% morpho_selection_lexique |
          (codes_grammaticaux == "NR" & isTRUE(inclure_autre_forme) &
             !is_punct_feature & !is_numeric_feature)
        # Préserver une éventuelle sélection explicite de la catégorie NUM.
        if ("NUM" %in% morpho_selection_lexique) {
          keep_mask_historique <- keep_mask_historique | is_numeric_feature
        }
        # corpus.py::parse_active() classe les lemmes _..._ en supplémentaires,
        # indépendamment de leur catégorie dictionnaire.
        expressions_supplementaires <- grepl("^_.+_$", featnames_norm)
        keep_mask_historique[expressions_supplementaires] <- FALSE

        nb_ecarts <- sum(keep_mask != keep_mask_historique, na.rm = TRUE)
        if (nb_ecarts > 0L) {
          log_info(paste0(
            "Conformité IRaMuTeQ 3.0 : correction du statut grammatical de ",
            nb_ecarts, " lemmes selon leur première forme observée."
          ), progress = 38)
        }
        keep_mask <- keep_mask_historique
      }

      pattern_keep <- featnames_dfm[keep_mask]
      dfm_obj <- quanteda::dfm_select(
        dfm_obj,
        pattern = pattern_keep,
        selection = "keep",
        valuetype = "fixed",
        case_insensitive = FALSE
      )
      log_info("Filtrage morphosyntaxique appliqué.", progress = 38)
    } else {
      log_info("Filtrage morphosyntaxique activé sans catégorie c_morpho sélectionnée : étape ignorée.", progress = 38)
    }
  }

  # Les options AUX et VER_SUP écartent uniquement les formes correspondantes
  # du DFM actif. Les tokens demeurent disponibles pour les projections passives.
  formes_auxiliaires_forcees <- identifier_formes_auxiliaires_cochees(
    lexique_df, config, source_dictionnaire
  )
  formes_verbes_sup_forcees <- identifier_formes_verbes_sup_cochees(
    lexique_df, config, source_dictionnaire
  )

  # Après lemmatisation, le DFM contient des lemmes, pas des flexions.
  # Comparer ces lemmes à toutes les flexions des verbes supplémentaires
  # excluait à tort un homonyme actif : "faits" -> "fait" (NOM),
  # car "fait" est aussi la flexion de "faire" (VER_SUP).
  # Sans lemmatisation, conserver le filtrage historique des formes brutes.
  if (!isTRUE(utiliser_spacy) &&
      scalar_bool(config$lexique_utiliser_lemmes, TRUE) &&
      identical(source_dictionnaire, "lexique_fr")) {
    formes_auxiliaires_forcees <- intersect(
      formes_auxiliaires_forcees, c("être", "etre", "avoir")
    )
    formes_verbes_sup_forcees <- intersect(
      formes_verbes_sup_forcees,
      c("croire", "devoir", "dire", "faire",
        "falloir", "pouvoir", "savoir", "vouloir")
    )
    # Respecter le statut de la première forme observée dans IRaMuTeQ 3.0.
    # Une graphie nominale homonyme ne doit pas devenir VER_SUP par défaut.
    if (!is.null(statuts_lemmes_historiques) &&
        length(formes_verbes_sup_forcees)) {
      codes_verbes <- unname(
        statuts_lemmes_historiques[formes_verbes_sup_forcees]
      )
      formes_verbes_sup_forcees <- formes_verbes_sup_forcees[
        is.na(codes_verbes) | codes_verbes == "VER_SUP"
      ]
    }
  }
  formes_grammaticales_forcees <- unique(c(
    formes_auxiliaires_forcees, formes_verbes_sup_forcees
  ))
  if (length(formes_grammaticales_forcees)) {
    toutes_formes <- quanteda::featnames(dfm_obj)
    formes_nettoyees <- tolower(trimws(as.character(toutes_formes)))
    formes_nettoyees <- gsub(
      "^[[:punct:]]+|[[:punct:]]+$", "", formes_nettoyees, perl = TRUE
    )
    garder_formes <- !(formes_nettoyees %in% formes_grammaticales_forcees)
    if (any(!garder_formes)) {
      dfm_obj <- quanteda::dfm_select(
        dfm_obj, pattern = toutes_formes[garder_formes],
        selection = "keep", valuetype = "fixed", case_insensitive = FALSE
      )
      log_info(
        paste0(
          "Formes françaises réaffectées aux catégories AUX ou VER_SUP supplémentaires : ",
          sum(!garder_formes), " formes retirées du DFM actif, tokens conservés."
        ),
        progress = 38
      )
    }
  }

  # Statistiques actives avant seuil : distinctes des formes générales.
  frequences_actives <- sort(as.numeric(Matrix::colSums(dfm_obj)), decreasing = TRUE)
  frequences_actives <- frequences_actives[
    is.finite(frequences_actives) & !is.na(frequences_actives) & frequences_actives > 0
  ]
  # Les formes supplémentaires constituent le complément des lemmes
  # actifs avant le seuil de fréquence, sans modifier la matrice CHD.
  nombre_formes_actives <- as.integer(length(frequences_actives))
  nombre_formes_supplementaires <- as.integer(
    max(0L, nombre_lemmes - nombre_formes_actives)
  )
  log_info(paste0(
    "Vocabulaire lemmatisé : ", nombre_lemmes, " lemmes ; ",
    nombre_formes_actives, " formes actives ; ",
    nombre_formes_supplementaires, " formes supplémentaires (avant seuil de fréquence)."
  ), progress = 39)
  # La loi de Zipf reprend le vocabulaire général, sans filtrage morphologique.
  frequences_corpus <- stats_corpus$frequences
  zipf_df <- if (length(frequences_corpus) >= 2) {
    rang <- seq_along(frequences_corpus)
    fit <- tryCatch(stats::lm(log(frequences_corpus) ~ log(rang)), error = function(e) NULL)
    pred <- if (is.null(fit)) rep(NA_real_, length(frequences_corpus)) else as.numeric(exp(stats::predict(fit)))
    data.frame(
      rang = rang,
      frequence = frequences_corpus,
      pred = pred,
      log_rang = log(rang),
      log_frequence = log(frequences_corpus),
      log_pred = ifelse(is.na(pred), NA_real_, log(pred)),
      stringsAsFactors = FALSE
    )
  } else {
    NULL
  }

  # Le seuil concerne le nombre total d'occurrences de chaque forme,
  # et non le nombre de segments contenant cette forme.
  frequence_minimale <- scalar_int(config$min_docfreq, 3L, 1L)
  dfm_obj <- filtrer_formes_par_occurrences(dfm_obj, frequence_minimale)

  # corpus.py::make_actives_nb() trie les lemmes actifs par fréquence
  # décroissante, puis par ordre lexical décroissant à fréquence égale.
  # L'ordre des colonnes transmis à CHD() doit reproduire ce classement.
  # Ne pas modifier le comportement des autres modes historiques de l'application.
  if (isTRUE(est_segmentation_officielle) &&
      identical(source_dictionnaire, "lexique_fr") &&
      quanteda::nfeat(dfm_obj) > 1L) {
    frequences_formes <- as.numeric(Matrix::colSums(dfm_obj))
    noms_formes <- quanteda::featnames(dfm_obj)
    ordre_historique <- order(
      frequences_formes, noms_formes,
      decreasing = TRUE, method = "radix"
    )
    dfm_obj <- dfm_obj[, ordre_historique, drop = FALSE]
    log_info(
      "IRaMuTeQ 3.0 : colonnes actives ordonnées par fréquence décroissante.",
      progress = 40
    )
  }
  log_info(
    paste0(
      "Fréquence minimale des formes (occurrences totales) = ",
      frequence_minimale,
      " (clé de configuration min_docfreq)."
    ),
    progress = 40
  )
  included_segments <- as.character(quanteda::docnames(dfm_obj))
  included_segments <- included_segments[!is.na(included_segments) & nzchar(included_segments)]
  included_segments <- unique(included_segments)
  filtered_corpus <- segmented_corpus[included_segments]
  tok <- tok[included_segments]

  segment_source <- as.character(quanteda::docnames(dfm_obj))
  if ("segment_source" %in% names(quanteda::docvars(filtered_corpus))) {
    ss <- as.character(quanteda::docvars(filtered_corpus)$segment_source)
    idx_ss <- match(as.character(quanteda::docnames(dfm_obj)), as.character(quanteda::docnames(filtered_corpus)))
    ss_aligne <- ss[idx_ss]
    ok_ss <- !is.na(ss_aligne) & nzchar(trimws(ss_aligne))
    segment_source[ok_ss] <- ss_aligne[ok_ss]
  }
  quanteda::docvars(dfm_obj, "segment_source") <- segment_source

  cleaned <- supprimer_docs_vides_dfm(dfm_obj, filtered_corpus = filtered_corpus, tok = tok)
  if (cleaned$nb_vides > 0) {
    log_info(paste0("Segments vides supprimés du DFM : ", cleaned$nb_vides, "."))
  }
  textes_indexation <- vapply(as.list(cleaned$tok), function(x) paste(x, collapse = " "), FUN.VALUE = character(1))
  names(textes_indexation) <- as.character(quanteda::docnames(cleaned$dfm_obj))
  log_info(
    paste0(
      "Après suppression des segments vides : ",
      quanteda::ndoc(cleaned$dfm_obj),
      " docs ; ",
      quanteda::nfeat(cleaned$dfm_obj),
      " termes."
    ),
    progress = 41
  )

  list(
    filtered_corpus = cleaned$filtered_corpus,
    tok = cleaned$tok,
    tokens_avant_lemmatisation = tokens_avant_lemmatisation[quanteda::docnames(cleaned$dfm_obj)],
    lemmatisation_appliquee = scalar_bool(config$lexique_utiliser_lemmes, TRUE),
    dfm_obj = cleaned$dfm_obj,
    textes_indexation = textes_indexation,
    lexique_df = lexique_df,
    lexique_fr_df = lexique_df,
    source_dictionnaire = source_dictionnaire,
    langue = infos_langue$langue,
    expressions_actives_df = expressions_actives_df,
    statuts_lemmes_historiques = statuts_lemmes_historiques,
    corpus_stats = list(
      n_tokens = stats_corpus$n_tokens,
      n_formes = stats_corpus$n_formes,
      n_hapax = stats_corpus$n_hapax,
      n_lemmes = nombre_lemmes,
      n_tokens_actifs = sum(frequences_actives),
      n_formes_actives = nombre_formes_actives,
      n_formes_supplementaires = nombre_formes_supplementaires,
      n_tokens_chd = sum(Matrix::colSums(cleaned$dfm_obj)),
      n_formes_chd = quanteda::nfeat(cleaned$dfm_obj),
      zipf = if (is.null(zipf_df)) NULL else utils::head(zipf_df, 160L)
    )
  )
}
