### Analyse morphosyntaxique avec Lexique (fr)

- Documentation OpenLexicon : <a href="https://openlexicon.fr/" target="_blank" rel="noopener noreferrer">OpenLexicon</a>

### Filtrage morphosyntaxique du lexique sélectionné

Les dictionnaires **lexique_fr**, **lexique_en**, **lexique_sp** et **lexique_it** utilisés ici proviennent d’**IRaMuTeQ**. Le filtrage repose sur leur colonne morphosyntaxique.

> Contrairement au logiciel IRaMuTeQ (où les catégories des formes sont interprétés comme `1 = active` et `2 = supplémentaire`), le filtrage proposé ici est **binaire**.

![Exemple : clés d'analyse logiciel IRaMuTeQ](images/cles_analyse_iramuteq.png)

Deux configurations principales dans l'interface sont possibles :
1. Si vous **ne cochez pas** le filtrage morphosyntaxique, **tout le corpus** est pris en compte.
2. Si vous **filtrez** sur des catégories morphosyntaxiques (voir la liste ci-dessous), l’analyse porte sur le **corpus filtré** par les catégories sélectionnées.

Pour la langue française, IRaMuTeQ-lab lit directement le dictionnaire
original `dictionnaires/lexique_fr.txt`. Ce fichier comporte dix champs
séparés par tabulations, avec des lignes vides entre les entrées.
Les trois premiers champs (forme, lemme, code morphosyntaxique) sont
utilisés sans convertir ni réattribuer les catégories du dictionnaire.
L'ancien `lexique_fr.csv` est conservé dans le dépôt, mais n'est plus
utilisé pour le lexique français. Les dictionnaires des autres langues
et les options morphologiques existantes restent inchangés.

Comme dans `corpus.py::make_lems()`, le statut du lemme en mode
historique est déterminé à partir de sa première forme observée
dans le corpus. Avec le TXT original, les flexions d'un même lemme
partagent déjà la même catégorie dans le lexique : aucune harmonisation
des catégories n'est appliquée au chargement.
L'export `chd_statuts_lemmes_iramuteq3.csv` permet de contrôler le statut
effectivement utilisé. Dans ce mode, les colonnes actives sont également
ordonnées par fréquence décroissante, conformément à
`corpus.py::make_actives_nb()`.

Option complémentaire :

- **NR (forme non reconnue)** : conserve comme formes actives de la CHD les termes absents du lexique ainsi que les entrées dont la catégorie morphosyntaxique est vide ou codée NR. Les formes reconnues sous une catégorie supplémentaire restent exclues de la matrice active, sauf sélection explicite de cette catégorie. Cette option peut notamment conserver des noms propres non catégorisés. Le code historique AUTRE_FORME reste accepté dans les configurations enregistrées.

Noms des catégories de Lexique_fr

- **NOM** : nom commun
- **NOM_SUP** : nom
- **VER** : verbe
- **VER_SUP** : verbe supplémentaire
- **AUX** : auxiliaire
- **ADJ** : adjectif
- **ADJ_SUP** : adjectif
- **ADJ_DEM** : adjectif démonstratif
- **ADJ_IND** : adjectif indéfini
- **ADJ_INT** : adjectif interrogatif
- **ADJ_NUM** : adjectif numéral
- **ADJ_POS** : adjectif possessif
- **ADV** : adverbe
- **ADV_SUP** : adverbe
- **PRE** : préposition
- **CON** : conjonction
- **ART_DEF** : article défini
- **ART_IND** : article indéfini
- **PRO_DEM** : pronom démonstratif
- **PRO_IND** : pronom indéfini
- **PRO_PER** : pronom personnel
- **PRO_POS** : pronom possessif
- **PRO_REL** : pronom relatif
- **ONO** : onomatopée

### Catégories POS spaCy

Lorsque la langue sélectionnée utilise spaCy, le filtrage morphosyntaxique repose sur les catégories POS universelles attribuées à chaque mot par le modèle de langue.

- Sans filtrage morphosyntaxique, toutes les catégories sont conservées.
- Avec le filtrage activé, seules les catégories POS cochées sont conservées.
- La sélection proposée par défaut est `NOUN`, `PROPN`, `VERB` et `ADJ`.
- La lemmatisation est indépendante du filtrage : elle remplace, si elle est activée, la forme du mot par son lemme spaCy.

- `NOUN` : nom commun, exporté comme `nom`.
- `PROPN` : nom propre, exporté comme `nom`.
- `VERB` : verbe, exporté comme `ver`.
- `AUX` : auxiliaire, exporté comme `aux`.
- `ADJ` : adjectif, exporté comme `adj`.
- `ADV` : adverbe, exporté comme `adv`.
- `ADP` : préposition ou postposition, exportée comme `pre`.
- `PRON` : pronom, exporté comme `pro`.
- `CCONJ` : conjonction de coordination, exportée comme `con`.
- `SCONJ` : conjonction de subordination, exportée comme `con`.
- `DET` : déterminant, exporté comme `AUTRE_FORME`.
- `INTJ` : interjection, exportée comme `AUTRE_FORME`.
- `NUM` : nombre, exporté comme `AUTRE_FORME`.
- `PART` : particule, exportée comme `AUTRE_FORME`.
- `PUNCT` : ponctuation, exportée comme `AUTRE_FORME`.
- `SYM` : symbole, exporté comme `AUTRE_FORME`.
- `X` : catégorie indéterminée, exportée comme `AUTRE_FORME`.

Pour spaCy uniquement, l'ancien code `AUTRE_FORME` peut désigner des POS sans correspondance spécifique. Il est distinct de `NR` (forme non reconnue par le lexique IRaMuTeQ) : `AUTRE_FORME` ne signifie donc pas nécessairement que spaCy n’a pas reconnu le mot. Cette valeur indique aussi qu’aucune correspondance IRaMuTeQ Lab spécifique n’est actuellement définie pour la catégorie POS spaCy concernée.
