import { closeParameterDialogs, createProgressionController } from "./progression.js";
import { creerGrapheCommunautesSimilitude } from "./similitude_communautes.js?v=20261217-reproduction-iramuteq-v2";
import {
  initialiserIntermediariteStructurale,
  chargerIntermediariteStructurale,
  viderIntermediariteStructurale,
  activerIntermediariteStructurale
} from "./intermediarite_structurale.js?v=20261216-bulles-intermediaires";
import { initializeEnglishTranslation } from "./traduction_anglais.js?v=20261006-labbe-source-script";
import {
  DEFAULT_SPACY_POS_SELECTION,
  SPACY_POS_CATEGORIES,
  normalizeSpacyPosSelection
} from "./gestion_pos_spacy.js?v=20260927-pos1";

const CYTOSCAPE_ESM_URL = "https://cdn.jsdelivr.net/npm/cytoscape@3.30.4/+esm";
const CYTOSCAPE_FCOSE_ESM_URL = "https://cdn.jsdelivr.net/npm/cytoscape-fcose@2.2.0/+esm";
const CYTOSCAPE_BUBBLESETS_ESM_URL = "https://cdn.jsdelivr.net/npm/cytoscape-bubblesets@4.1.0/+esm";

let simiCytoscapeRuntimePromise = null;
let activeSimiCytoscape = null;
let activeSimiCytoscapeCommunautes = null;

const corpusFileInput = document.getElementById("corpusFile");
const importCorpusTabBtn = document.getElementById("importCorpusTabBtn");
const importCorpusTabFileInfo = document.getElementById("importCorpusTabFileInfo");
const downloadResultsBtn = document.getElementById("downloadResultsBtn");
const fileInfo = importCorpusTabFileInfo;
const downloadResultsStatus = document.getElementById("downloadResultsStatus");
const analysisHistory = document.getElementById("analysisHistory");
const purgeAnalysisHistoryBtn = document.getElementById("purgeAnalysisHistoryBtn");
const sidebarStatus = document.getElementById("sidebarStatus");
const sidebarStatusPill = document.querySelector(".status-pill");
const sidebarStatusDot = document.querySelector(".status-dot");
const releaseAccessBtn = document.getElementById("releaseAccessBtn");
const sidebarRuntimeStatus = document.getElementById("sidebarRuntimeStatus");
const progress = document.getElementById("progress");
const progressLabel = document.getElementById("progressLabel");
const runProgressDialog = document.getElementById("runProgressDialog");
const runProgressTitle = document.getElementById("runProgressTitle");
const runProgressMessage = document.getElementById("runProgressMessage");
const runProgressBar = document.getElementById("runProgressBar");
const runProgressValue = document.getElementById("runProgressValue");
const runProgressElapsed = document.getElementById("runProgressElapsed");
const stopAnalysisBtn = document.getElementById("stopAnalysisBtn");
const startupBootstrapDialog = document.getElementById("startupBootstrapDialog");
const startupBootstrapTitle = document.getElementById("startupBootstrapTitle");
const startupBootstrapMessage = document.getElementById("startupBootstrapMessage");
const startupBootstrapBar = document.getElementById("startupBootstrapBar");
const startupBootstrapValue = document.getElementById("startupBootstrapValue");
const imagePreviewDialog = document.getElementById("imagePreviewDialog");
const imagePreviewKicker = document.getElementById("imagePreviewKicker");
const imagePreviewTitle = document.getElementById("imagePreviewTitle");
const imagePreviewContent = document.getElementById("imagePreviewContent");
const imagePreviewCounter = document.getElementById("imagePreviewCounter");
const imagePreviewPrevBtn = document.getElementById("imagePreviewPrevBtn");
const imagePreviewNextBtn = document.getElementById("imagePreviewNextBtn");
const closeImagePreviewBtn = document.getElementById("closeImagePreviewBtn");
const multimodalFaceSelectionDialog = document.getElementById("multimodalFaceSelectionDialog");
const multimodalFaceSelectionStage = document.getElementById("multimodalFaceSelectionStage");
const multimodalFaceSelectionCoords = document.getElementById("multimodalFaceSelectionCoords");
const multimodalFaceSelectionSource = document.getElementById("multimodalFaceSelectionSource");
const closeMultimodalFaceSelectionBtn = document.getElementById("closeMultimodalFaceSelectionBtn");
const resetMultimodalFaceSelectionBtn = document.getElementById("resetMultimodalFaceSelectionBtn");
const saveMultimodalFaceSelectionBtn = document.getElementById("saveMultimodalFaceSelectionBtn");
const chdTermContextMenu = document.getElementById("chdTermContextMenu");
const termSegmentsDialog = document.getElementById("termSegmentsDialog");
const termSegmentsLoading = document.getElementById("termSegmentsLoading");
const termSegmentsLoadingLabel = document.getElementById("termSegmentsLoadingLabel");
const termSegmentsKicker = document.getElementById("termSegmentsKicker");
const termSegmentsTitle = document.getElementById("termSegmentsTitle");
const termSegmentsMeta = document.getElementById("termSegmentsMeta");
const termSegmentsList = document.getElementById("termSegmentsList");
const termSegmentsFooter = document.getElementById("termSegmentsFooter");
const termSegmentsStatus = document.getElementById("termSegmentsStatus");
const saveChi2PngBtn = document.getElementById("saveChi2PngBtn");
const buildSubcorpusBtn = document.getElementById("buildSubcorpusBtn");
const closeTermSegmentsBtn = document.getElementById("closeTermSegmentsBtn");
const specificitiesDialog = document.getElementById("specificitiesDialog");
const specificitiesDialogTitle = document.getElementById("specificitiesDialogTitle");
const specificitiesDialogMeta = document.getElementById("specificitiesDialogMeta");
const specificitiesVariable = document.getElementById("specificitiesVariable");
const specificitiesIndex = document.getElementById("specificitiesIndex");
const specificitiesDialogStatus = document.getElementById("specificitiesDialogStatus");
const specificitiesDialogResults = document.getElementById("specificitiesDialogResults");
const specificitiesDialogResultTitle = document.getElementById("specificitiesDialogResultTitle");
const specificitiesDialogResultSummary = document.getElementById("specificitiesDialogResultSummary");
const specificitiesDialogResultTable = document.getElementById("specificitiesDialogResultTable");
const specificitiesDialogResultGraph = document.getElementById("specificitiesDialogResultGraph");
const specificitiesDialogArchive = document.getElementById("specificitiesDialogArchive");
const runSpecificitiesBtn = document.getElementById("runSpecificitiesBtn");
const closeSpecificitiesBtn = document.getElementById("closeSpecificitiesBtn");
const openChronologyDialogBtn = document.getElementById("openChronologyDialogBtn");
const chronologyDialog = document.getElementById("chronologyDialog");
const chronologyMode = document.getElementById("chronologyMode");
const chronologyTimeVariable = document.getElementById("chronologyTimeVariable");
const chronologyComparisonVariable = document.getElementById("chronologyComparisonVariable");
const chronologyComparisonField = document.getElementById("chronologyComparisonField");
const chronologyModeHelp = document.getElementById("chronologyModeHelp");
const chronologyDialogStatus = document.getElementById("chronologyDialogStatus");
const runChronologyBtn = document.getElementById("runChronologyBtn");
const closeChronologyBtn = document.getElementById("closeChronologyBtn");
const openDistanceLabbeResultsDialogBtn = document.getElementById("openDistanceLabbeResultsDialogBtn");
const distanceLabbeDialog = document.getElementById("distanceLabbeDialog");
const distanceLabbeVariable = document.getElementById("distanceLabbeVariable");
const distanceLabbeDictionarySource = document.getElementById("distanceLabbeDictionarySource");
const distanceLabbeUseLemmas = document.getElementById("distanceLabbeUseLemmas");
const distanceLabbeDialogStatus = document.getElementById("distanceLabbeDialogStatus");
const runDistanceLabbeBtn = document.getElementById("runDistanceLabbeBtn");
const closeDistanceLabbeBtn = document.getElementById("closeDistanceLabbeBtn");
const logs = document.getElementById("logs");
const corpusPreview = document.getElementById("corpusPreview");
const preparationCorpusSummary = document.getElementById("preparationCorpusSummary");
const preparationCorpusParametres = document.getElementById("preparationCorpusParametres");
const preparationCorpusParametresContenu = document.getElementById("preparationCorpusParametresContenu");
const preparationCorpusStatus = document.getElementById("preparationCorpusStatus");
const nomCorpusImporte = document.getElementById("nomCorpusImporte");
const importCorpusProgressPanel = document.getElementById("importCorpusProgressPanel");
const importCorpusProgressTitle = document.getElementById("importCorpusProgressTitle");
const importCorpusProgressMessage = document.getElementById("importCorpusProgressMessage");
const importCorpusProgressBar = document.getElementById("importCorpusProgressBar");
const importCorpusProgressValue = document.getElementById("importCorpusProgressValue");
const importCorpusProgressClose = document.getElementById("importCorpusProgressClose");
const validerImportCorpusBtn = document.getElementById("validerImportCorpusBtn");
const statutValidationImport = document.getElementById("statutValidationImport");
const analysisSummary = document.getElementById("analysisSummary");
const zipfChart = document.getElementById("zipfChart");
const chdConfigDialog = document.getElementById("chdConfigDialog");
const chdConfigDialogContent = document.getElementById("chdConfigDialogContent");
const closeChdDialogBtn = document.getElementById("closeChdDialogBtn");
const launchChdDialogBtn = document.getElementById("launchChdDialogBtn");
const simiConfigDialog = document.getElementById("simiConfigDialog");
const simiConfigDialogContent = document.getElementById("simiConfigDialogContent");
const closeSimiDialogBtn = document.getElementById("closeSimiDialogBtn");
const launchSimiDialogBtn = document.getElementById("launchSimiDialogBtn");
const suiviConfigDialog = document.getElementById("suiviConfigDialog");
const suiviConfigDialogContent = document.getElementById("suiviConfigDialogContent");
const closeSuiviDialogBtn = document.getElementById("closeSuiviDialogBtn");
const launchSuiviDialogBtn = document.getElementById("launchSuiviDialogBtn");
const multimodalCompareAbConfigDialog = document.getElementById("multimodalCompareAbConfigDialog");
const multimodalCompareAbConfigDialogContent = document.getElementById("multimodalCompareAbConfigDialogContent");
const closeMultimodalCompareAbDialogBtn = document.getElementById("closeMultimodalCompareAbDialogBtn");
const applyMultimodalCompareAbDialogBtn = document.getElementById("applyMultimodalCompareAbDialogBtn");
const afcTermsZoomInBtn = document.getElementById("afcTermsZoomInBtn");
const afcTermsZoomOutBtn = document.getElementById("afcTermsZoomOutBtn");
const afcTermsZoomResetBtn = document.getElementById("afcTermsZoomResetBtn");
const afcInteractiveOpenBtn = document.getElementById("afcInteractiveOpenBtn");
const afcLeafletOpenBtn = document.getElementById("afcLeafletOpenBtn");
const afcLeafletDialog = document.getElementById("afcLeafletDialog");
const afcLeafletCloseBtn = document.getElementById("afcLeafletCloseBtn");
const afcLeafletFrame = document.getElementById("afcLeafletFrame");
const afcLeafletStatus = document.getElementById("afcLeafletStatus");
const afcInteractiveDialog = document.getElementById("afcInteractiveDialog");
const afcInteractiveCloseBtn = document.getElementById("afcInteractiveCloseBtn");
const afcInteractiveSearch = document.getElementById("afcInteractiveSearch");
const afcInteractiveShowClasses = document.getElementById("afcInteractiveShowClasses");
const afcInteractiveZoomInBtn = document.getElementById("afcInteractiveZoomInBtn");
const afcInteractiveZoomOutBtn = document.getElementById("afcInteractiveZoomOutBtn");
const afcInteractiveResetBtn = document.getElementById("afcInteractiveResetBtn");
const afcInteractiveStatus = document.getElementById("afcInteractiveStatus");
const afcInteractivePlot = document.getElementById("afcInteractivePlot");
const AFC_PLOT_CONTAINER_IDS = new Set(["afcClassesPlot", "afcTermsPlot", "afcSupplementaryPlot", "afcIllustrativePlot", "afcExtremesPlot", "afcVarsPlot"]);
const simiZoomInBtn = document.getElementById("simiZoomInBtn");
const simiZoomOutBtn = document.getElementById("simiZoomOutBtn");
const simiZoomResetBtn = document.getElementById("simiZoomResetBtn");
const simiZoomValue = document.getElementById("simiZoomValue");
const annotationImportBtn = document.getElementById("annotationImportBtn");
const annotationImportCsv = document.getElementById("annotationImportCsv");
const annotationDownloadCsvBtn = document.getElementById("annotationDownloadCsvBtn");
const annotationCorpusText = document.getElementById("annotationCorpusText");
const annotationCorpusColored = document.getElementById("annotationCorpusColored");
const annotationSelection = document.getElementById("annotationSelection");
const annotationNorm = document.getElementById("annotationNorm");
const annotationMorpho = document.getElementById("annotationMorpho");
const annotationAddEntryBtn = document.getElementById("annotationAddEntryBtn");
const annotationRemoveKey = document.getElementById("annotationRemoveKey");
const annotationRemoveEntryBtn = document.getElementById("annotationRemoveEntryBtn");
const annotationDictTable = document.getElementById("annotationDictTable");
const annotationSaveStatus = document.getElementById("annotationSaveStatus");
const helpMarkdownContent = document.getElementById("helpMarkdownContent");
const helpDiscriminationSimpleMarkdownContent = document.getElementById("helpDiscriminationSimpleMarkdownContent");
const helpMorphoMarkdownContent = document.getElementById("helpMorphoMarkdownContent");
const helpChronologyMarkdownContent = document.getElementById("helpChronologyMarkdownContent");
const helpDistanceLabbeMarkdownContent = document.getElementById("helpDistanceLabbeMarkdownContent");
const helpJsdMarkdownContent = document.getElementById("helpJsdMarkdownContent");
const helpSuiviMarkdownContent = document.getElementById("helpSuiviMarkdownContent");
const helpMultimodaleMarkdownContent = document.getElementById("helpMultimodaleMarkdownContent");
const multimodalYoutubeUrl = document.getElementById("multimodalYoutubeUrl");
const multimodalPickCookiesBtn = document.getElementById("multimodalPickCookiesBtn");
const multimodalCookiesFile = document.getElementById("multimodalCookiesFile");
const multimodalYoutubeStatus = document.getElementById("multimodalYoutubeStatus");
const multimodalCookiesStatus = document.getElementById("multimodalCookiesStatus");
const multimodalYoutubePreview = document.getElementById("multimodalYoutubePreview");
const multimodalPickAudioBtn = document.getElementById("multimodalPickAudioBtn");
const multimodalAudioFile = document.getElementById("multimodalAudioFile");
const multimodalAudioStatus = document.getElementById("multimodalAudioStatus");
const multimodalPickVideoBtn = document.getElementById("multimodalPickVideoBtn");
const multimodalVideoFile = document.getElementById("multimodalVideoFile");
const multimodalVideoStatus = document.getElementById("multimodalVideoStatus");
const multimodalPickOutputDirBtn = document.getElementById("multimodalPickOutputDirBtn");
const multimodalOutputDirStatus = document.getElementById("multimodalOutputDirStatus");
const multimodalExtractMp4 = document.getElementById("multimodalExtractMp4");
const multimodalExtractMp3 = document.getElementById("multimodalExtractMp3");
const multimodalExtractWav = document.getElementById("multimodalExtractWav");
const multimodalExtractSegments = document.getElementById("multimodalExtractSegments");
const multimodalExtractImages = document.getElementById("multimodalExtractImages");
const multimodalFrameRate1 = document.getElementById("multimodalFrameRate1");
const multimodalFrameRate25 = document.getElementById("multimodalFrameRate25");
const multimodalIntervalMode = document.getElementById("multimodalIntervalMode");
const multimodalExtractStartHours = document.getElementById("multimodalExtractStartHours");
const multimodalExtractStartMinutes = document.getElementById("multimodalExtractStartMinutes");
const multimodalExtractStartSeconds = document.getElementById("multimodalExtractStartSeconds");
const multimodalExtractEndHours = document.getElementById("multimodalExtractEndHours");
const multimodalExtractEndMinutes = document.getElementById("multimodalExtractEndMinutes");
const multimodalExtractEndSeconds = document.getElementById("multimodalExtractEndSeconds");
const multimodalFrameQualityLow = document.getElementById("multimodalFrameQualityLow");
const multimodalFrameQualityHigh = document.getElementById("multimodalFrameQualityHigh");
const multimodalExtractStatus = document.getElementById("multimodalExtractStatus");
const multimodalYtdlpRunStatus = document.getElementById("multimodalYtdlpRunStatus");
const multimodalAudioImportShortcutBtn = document.getElementById("multimodalAudioImportShortcutBtn");
const multimodalAudioAmplitudeFilterK = document.getElementById("multimodalAudioAmplitudeFilterK");
const multimodalAudioRunStatus = document.getElementById("multimodalAudioRunStatus");
const multimodalAudioPausesPlot = document.getElementById("multimodalAudioPausesPlot");
const multimodalAudioSpeechRatePlot = document.getElementById("multimodalAudioSpeechRatePlot");
const multimodalAudioAnomaliesPlot = document.getElementById("multimodalAudioAnomaliesPlot");
const multimodalAudioAnomaliesConcordancier = document.getElementById("multimodalAudioAnomaliesConcordancier");
const multimodalAudioTable = document.getElementById("multimodalAudioTable");
const multimodalImagesImportShortcutBtn = document.getElementById("multimodalImagesImportShortcutBtn");
const multimodalImagesFiles = document.getElementById("multimodalImagesFiles");
const multimodalImagesStatus = document.getElementById("multimodalImagesStatus");
const multimodalImagesGallery = document.getElementById("multimodalImagesGallery");
const multimodalMotionRunStatus = document.getElementById("multimodalMotionRunStatus");
const multimodalMotionTimelinePlot = document.getElementById("multimodalMotionTimelinePlot");
const multimodalMotionRawGallery = document.getElementById("multimodalMotionRawGallery");
const multimodalMotionMagnitudeGallery = document.getElementById("multimodalMotionMagnitudeGallery");
const multimodalMotionEntropyGallery = document.getElementById("multimodalMotionEntropyGallery");
const multimodalMotionHsvGallery = document.getElementById("multimodalMotionHsvGallery");
const multimodalMotionVectorsGallery = document.getElementById("multimodalMotionVectorsGallery");
const multimodalMotionOverlayGallery = document.getElementById("multimodalMotionOverlayGallery");
const multimodalMotionAnatomyGallery = document.getElementById("multimodalMotionAnatomyGallery");
const multimodalMotionWindowsTable = document.getElementById("multimodalMotionWindowsTable");
const multimodalMotionFramesTable = document.getElementById("multimodalMotionFramesTable");
const multimodalMotionAnatomyBackend = document.getElementById("multimodalMotionAnatomyBackend");
const multimodalMotionAnatomyMode = document.getElementById("multimodalMotionAnatomyMode");
const multimodalMotionFaceAnalysisMode = document.getElementById("multimodalMotionFaceAnalysisMode");
const multimodalSelectFaceBtn = document.getElementById("multimodalSelectFaceBtn");
const multimodalClearFaceSelectionBtn = document.getElementById("multimodalClearFaceSelectionBtn");
const multimodalFaceSelectionStatus = document.getElementById("multimodalFaceSelectionStatus");
const multimodalFramesRunStatus = document.getElementById("multimodalFramesRunStatus");
const multimodalPickSegmentsBtn = document.getElementById("multimodalPickSegmentsBtn");
const multimodalSegmentsFile = document.getElementById("multimodalSegmentsFile");
const multimodalSegmentsStatus = document.getElementById("multimodalSegmentsStatus");
const multimodalAlignAudioShortcutBtn = document.getElementById("multimodalAlignAudioShortcutBtn");
const multimodalAlignImageShortcutBtn = document.getElementById("multimodalAlignImageShortcutBtn");
const multimodalAlignOverlayImages = document.getElementById("multimodalAlignOverlayImages");
const multimodalAlignOverlaySegments = document.getElementById("multimodalAlignOverlaySegments");
const multimodalAlignOverlayAudio = document.getElementById("multimodalAlignOverlayAudio");
const multimodalAlignImageView = document.getElementById("multimodalAlignImageView");
const multimodalAlignTimelineScale = document.getElementById("multimodalAlignTimelineScale");
const multimodalAlignCurveMode = document.getElementById("multimodalAlignCurveMode");
const multimodalAlignOverlayStatus = document.getElementById("multimodalAlignOverlayStatus");
const multimodalAlignRunStatus = document.getElementById("multimodalAlignRunStatus");
const multimodalAlignSourcesStatus = document.getElementById("multimodalAlignSourcesStatus");
const multimodalAlignPreview = document.getElementById("multimodalAlignPreview");
const runMultimodalNodesBtn = document.getElementById("runMultimodalNodesBtn");
const multimodalNodesRunStatus = document.getElementById("multimodalNodesRunStatus");
const multimodalNodesSourcesStatus = document.getElementById("multimodalNodesSourcesStatus");
const multimodalNodesEventMode = document.getElementById("multimodalNodesEventMode");
const multimodalNodesEntropyK = document.getElementById("multimodalNodesEntropyK");
const multimodalNodesSummary = document.getElementById("multimodalNodesSummary");
const multimodalNodesGraph = document.getElementById("multimodalNodesGraph");
const multimodalNodesDetail = document.getElementById("multimodalNodesDetail");
const multimodalNodesTable = document.getElementById("multimodalNodesTable");
const multimodalEdgesTable = document.getElementById("multimodalEdgesTable");
const multimodalCompareYoutubeUrlA = document.getElementById("multimodalCompareYoutubeUrlA");
const multimodalCompareYoutubeUrlB = document.getElementById("multimodalCompareYoutubeUrlB");
const multimodalComparePickVideoABtn = document.getElementById("multimodalComparePickVideoABtn");
const multimodalComparePickVideoBBtn = document.getElementById("multimodalComparePickVideoBBtn");
const multimodalCompareSelectFaceABtn = document.getElementById("multimodalCompareSelectFaceABtn");
const multimodalCompareSelectFaceBBtn = document.getElementById("multimodalCompareSelectFaceBBtn");
const multimodalCompareClearFaceABtn = document.getElementById("multimodalCompareClearFaceABtn");
const multimodalCompareClearFaceBBtn = document.getElementById("multimodalCompareClearFaceBBtn");
const multimodalCompareVideoFileA = document.getElementById("multimodalCompareVideoFileA");
const multimodalCompareVideoFileB = document.getElementById("multimodalCompareVideoFileB");
const multimodalCompareStartHoursA = document.getElementById("multimodalCompareStartHoursA");
const multimodalCompareStartMinutesA = document.getElementById("multimodalCompareStartMinutesA");
const multimodalCompareStartSecondsA = document.getElementById("multimodalCompareStartSecondsA");
const multimodalCompareEndHoursA = document.getElementById("multimodalCompareEndHoursA");
const multimodalCompareEndMinutesA = document.getElementById("multimodalCompareEndMinutesA");
const multimodalCompareEndSecondsA = document.getElementById("multimodalCompareEndSecondsA");
const multimodalCompareStartHoursB = document.getElementById("multimodalCompareStartHoursB");
const multimodalCompareStartMinutesB = document.getElementById("multimodalCompareStartMinutesB");
const multimodalCompareStartSecondsB = document.getElementById("multimodalCompareStartSecondsB");
const multimodalCompareEndHoursB = document.getElementById("multimodalCompareEndHoursB");
const multimodalCompareEndMinutesB = document.getElementById("multimodalCompareEndMinutesB");
const multimodalCompareEndSecondsB = document.getElementById("multimodalCompareEndSecondsB");
const multimodalCompareSourceStatusA = document.getElementById("multimodalCompareSourceStatusA");
const multimodalCompareSourceStatusB = document.getElementById("multimodalCompareSourceStatusB");
const multimodalCompareFaceStatusA = document.getElementById("multimodalCompareFaceStatusA");
const multimodalCompareFaceStatusB = document.getElementById("multimodalCompareFaceStatusB");
const multimodalComparePreviewA = document.getElementById("multimodalComparePreviewA");
const multimodalComparePreviewB = document.getElementById("multimodalComparePreviewB");
const multimodalCompareFrameRate = document.getElementById("multimodalCompareFrameRate");
const multimodalComparePickOutputDirBtn = document.getElementById("multimodalComparePickOutputDirBtn");
const multimodalCompareOutputDirStatus = document.getElementById("multimodalCompareOutputDirStatus");
const runMultimodalCompareAbBtn = document.getElementById("runMultimodalCompareAbBtn");
const multimodalCompareAbRunStatus = document.getElementById("multimodalCompareAbRunStatus");
const multimodalCompareAbSummary = document.getElementById("multimodalCompareAbSummary");
const multimodalCompareAbAlignedView = document.getElementById("multimodalCompareAbAlignedView");
const multimodalCompareAbTimelineTable = document.getElementById("multimodalCompareAbTimelineTable");
const multimodalCompareAbIndicatorsTable = document.getElementById("multimodalCompareAbIndicatorsTable");
const multimodalCompareAbResultsCard = document.getElementById("multimodalCompareAbResultsCard");
const multimodalCompareAbToggleSettingsBtn = document.getElementById("multimodalCompareAbToggleSettingsBtn");
const multimodalCompareAbSettingsPanel = document.getElementById("multimodalCompareAbSettingsPanel");
const multimodalCompareAbSettingsContent = document.getElementById("multimodalCompareAbSettingsContent");
const runMultimodalYtdlpBtn = document.getElementById("runMultimodalYtdlpBtn");
const runMultimodalFramesBtn = document.getElementById("runMultimodalFramesBtn");
const runMultimodalAudioBtn = document.getElementById("runMultimodalAudioBtn");
const runMultimodalMotionBtn = document.getElementById("runMultimodalMotionBtn");
const runMultimodalAlignBtn = document.getElementById("runMultimodalAlignBtn");
const multimodalProgressDialog = document.getElementById("multimodalProgressDialog");
const multimodalProgressTitle = document.getElementById("multimodalProgressTitle");
const multimodalProgressMessage = document.getElementById("multimodalProgressMessage");
const multimodalProgressBar = document.getElementById("multimodalProgressBar");
const multimodalProgressValue = document.getElementById("multimodalProgressValue");
const suiviVariable = document.getElementById("suiviVariable");
const suiviFilterVariable = document.getElementById("suiviFilterVariable");
const suiviFilterModalite = document.getElementById("suiviFilterModalite");
const suiviInterviewsSelect = document.getElementById("suiviInterviewsSelect");
const suiviSelectAllBtn = document.getElementById("suiviSelectAllBtn");
const suiviClearAllBtn = document.getElementById("suiviClearAllBtn");
const suiviCorpusDisplay = document.getElementById("suiviCorpusDisplay");
const suiviModeNotice = document.getElementById("suiviModeNotice");
const suiviEmotionProfilesTabBtn = document.getElementById("suiviEmotionProfilesTabBtn");
const suiviEmotionProfilesTitle = document.getElementById("suiviEmotionProfilesTitle");
const suiviEmotionProfilesHelp = document.getElementById("suiviEmotionProfilesHelp");
const suiviValenceProfilesTitle = document.getElementById("suiviValenceProfilesTitle");
const suiviValenceProfilesHelp = document.getElementById("suiviValenceProfilesHelp");
const suiviSummaryCorpus = document.getElementById("suiviSummaryCorpus");
const suiviSummaryVariable = document.getElementById("suiviSummaryVariable");
const suiviSummaryFilter = document.getElementById("suiviSummaryFilter");
const suiviSummaryUnits = document.getElementById("suiviSummaryUnits");
const suiviSummaryOrder = document.getElementById("suiviSummaryOrder");
const suiviSummaryPreprocessing = document.getElementById("suiviSummaryPreprocessing");
const suiviSummaryMorpho = document.getElementById("suiviSummaryMorpho");

const topNavLinks = Array.from(document.querySelectorAll("[data-tab-target]"));
const panels = Array.from(document.querySelectorAll("[data-panel]"));
const chdSubNavLinks = Array.from(document.querySelectorAll("[data-subtab-target]"));
const chdSubPanels = Array.from(document.querySelectorAll("[data-subpanel]"));
const simiSubNavLinks = Array.from(document.querySelectorAll("[data-simi-subtab-target]"));
const simiSubPanels = Array.from(document.querySelectorAll("[data-simi-subpanel]"));
const suiviSubNavLinks = Array.from(document.querySelectorAll("[data-suivi-subtab-target]"));
const suiviSubPanels = Array.from(document.querySelectorAll("[data-suivi-subpanel]"));
const multimodalSubNavLinks = Array.from(document.querySelectorAll("[data-multimodal-subtab-target]"));
const multimodalSubPanels = Array.from(document.querySelectorAll("[data-multimodal-subpanel]"));
const motionResultTabLinks = Array.from(document.querySelectorAll("[data-motion-result-target]"));
const motionResultPanels = Array.from(document.querySelectorAll("[data-motion-result-panel]"));
const helpSubNavLinks = Array.from(document.querySelectorAll("[data-help-subtab-target]"));
const helpSubPanels = Array.from(document.querySelectorAll("[data-help-subpanel]"));
const chdConfigSourceCards = Array.from(document.querySelectorAll("[data-chd-config-source]"));
const simiConfigSourceCards = Array.from(document.querySelectorAll("[data-simi-config-source]"));
const suiviConfigSourceCards = Array.from(document.querySelectorAll("[data-suivi-config-source]"));
const afcAxisMarkers = document.getElementById("afcAxisMarkers");
const afcAxisMarkersCard = document.getElementById("afcAxisMarkersCard");

const resultContainers = {
  chdDendrogramme: document.getElementById("chdDendrogramme"),
  chdProfilsIramuteq: document.getElementById("chdProfilsIramuteq"),
  discriminationSimpleSummary: document.getElementById("discriminationSimpleSummary"),
  discriminationSimpleTable: document.getElementById("discriminationSimpleTable"),
  chdStatsTable: document.getElementById("chdStatsTable"),
  chdConcordancier: document.getElementById("chdConcordancier"),
  chdWordclouds: document.getElementById("chdWordclouds"),
  afcClassesPlot: document.getElementById("afcClassesPlot"),
  afcTermsPlot: document.getElementById("afcTermsPlot"),
  afcSupplementaryPlot: document.getElementById("afcSupplementaryPlot"),
  afcIllustrativePlot: document.getElementById("afcIllustrativePlot"),
  afcExtremesPlot: document.getElementById("afcExtremesPlot"),
  afcTermsTable: document.getElementById("afcTermsTable"),
  afcVarsPlot: document.getElementById("afcVarsPlot"),
  afcVarsTable: document.getElementById("afcVarsTable"),
  afcEigTable: document.getElementById("afcEigTable"),
  suiviMeta: document.getElementById("suiviMeta"),
  suiviIndicatorsTable: document.getElementById("suiviIndicatorsTable"),
  suiviEntropyPlot: document.getElementById("suiviEntropyPlot"),
  suiviRedundancyPlot: document.getElementById("suiviRedundancyPlot"),
  suiviEmotionProfilesPlot: document.getElementById("suiviEmotionProfilesPlot"),
  suiviEmotionProfilesTable: document.getElementById("suiviEmotionProfilesTable"),
  suiviValenceProfilesPlot: document.getElementById("suiviValenceProfilesPlot"),
  suiviValenceProfilesTable: document.getElementById("suiviValenceProfilesTable"),
  suiviJsdSuccessivePlot: document.getElementById("suiviJsdSuccessivePlot"),
  suiviJsdSuccessiveTable: document.getElementById("suiviJsdSuccessiveTable"),
  suiviJsdReferencePlot: document.getElementById("suiviJsdReferencePlot"),
  suiviJsdReferenceTable: document.getElementById("suiviJsdReferenceTable"),
  suiviRupturesPlot: document.getElementById("suiviRupturesPlot"),
  suiviRupturesTable: document.getElementById("suiviRupturesTable"),
  suiviTermsTable: document.getElementById("suiviTermsTable"),
  suiviContributionsTable: document.getElementById("suiviContributionsTable"),
  suiviFrisesEmergences: document.getElementById("suiviFrisesEmergences"),
  suiviDivergentBars: document.getElementById("suiviDivergentBars"),
  suiviWaterfalls: document.getElementById("suiviWaterfalls"),
  suiviMatrixPlot: document.getElementById("suiviMatrixPlot"),
  suiviMatrixTable: document.getElementById("suiviMatrixTable"),
  suiviWordclouds: document.getElementById("suiviWordclouds"),
  simiGraph: document.getElementById("simiGraph"),
  simiBurtPlot: document.getElementById("simiBurtPlot"),
  simiBurtNetworkPlot: document.getElementById("simiBurtNetworkPlot"),
  simiBurtTable: document.getElementById("simiBurtTable"),
  specificitiesSummary: document.getElementById("specificitiesSummary"),
  specificitiesTermTable: document.getElementById("specificitiesTermTable"),
  specificitiesPlot: document.getElementById("specificitiesPlot"),
  chronologySummary: document.getElementById("chronologySummary"),
  chronologyEvolutionPlot: document.getElementById("chronologyEvolutionPlot"),
  chronologyResidualsPlot: document.getElementById("chronologyResidualsPlot"),
  chronologyPercentagesTable: document.getElementById("chronologyPercentagesTable"),
  chronologySegmentsTable: document.getElementById("chronologySegmentsTable"),
  chronologyChi2Table: document.getElementById("chronologyChi2Table"),
  chronologyResidualsTable: document.getElementById("chronologyResidualsTable"),
  labbeSummary: document.getElementById("labbeSummary"),
  labbeDendrogram: document.getElementById("labbeDendrogram"),
  labbeHeatmap: document.getElementById("labbeHeatmap"),
  labbePairsTable: document.getElementById("labbePairsTable"),
  labbeMatrixTable: document.getElementById("labbeMatrixTable")
};

const RUNNING_ANALYSIS_STORAGE_KEY = "iramuteq-lite-running-analysis";
const TICKET_REFERENCE_STORAGE_KEY = "iramuteq-ticket-reference-v1";

const appState = {
  corpusFileName: null,
  exportsFolderName: null,
  outputDir: null,
  exportEntries: [],
  analysisHistory: [],
  activeAnalysisHistoryId: null,
  analysisHistoryRetentionDays: null,
  analysisHistoryPurgeInProgress: false,
  corpusText: "",
  corpusLoading: false,
  corpusLoadToken: 0,
  historySimiSource: null,
  afcStarredVariablesChoices: [],
  corpusStarredDocs: [],
  corpusStarredModalitiesByVariable: {},
  simiTermsChoices: [],
  simiTermsOrdered: [],
  simiTermsLoading: false,
  simiTermsError: null,
  objectUrls: [],
  bootstrapPromise: null,
  bootstrapReady: false,
  chdDendrogramFiles: new Map(),
  chdSegmentsByClass: new Map(),
  specificitiesRequest: null,
  chronologyRequest: null,
  chronologyVariables: [],
  chronologyAvailability: { crossed: false, iramuteq: false },
  distanceLabbeRequest: null,
  discriminationSimpleSummaryPayload: null,
  jsdConcordancierRows: [],
  suiviPresentation: {
    layer: "lexicale_brute",
    emotionLexicon: "",
    hasEmotionProfiles: false,
    hasValenceProfiles: false
  },
  multimodalLocalPaths: {
    cookies: "",
    audio: "",
    video: "",
    segments: "",
    imagesDir: ""
  },
  multimodalSelectedImageFiles: [],
  multimodalSelectedFaceSelection: null,
  multimodalImagePaths: [],
  multimodalSegmentsPreviewParsed: null,
  multimodalGeneratedPaths: {
    audio: "",
    video: "",
    segments: "",
    segmentsAligned: "",
    framesIndex: "",
    alignmentCsv: "",
    framesDir: "",
  },
  multimodalResults: {
    audio: null,
    mouvements: null,
    alignement: null,
    noeuds: null,
    segments: null
  },
  multimodalOutputDir: "",
  multimodalRunningScripts: {
    audio: false,
    mouvements: false,
    alignement: false,
    noeuds: false,
    extraction: false
  },
  multimodalPendingInputs: {
    cookies: false,
    audio: false,
    video: false,
    segments: false,
    images: false
  },
  multimodalInputErrors: {
    cookies: "",
    audio: "",
    video: "",
    segments: "",
    images: ""
  },
  multimodalComparisonAB: {
    outputDir: "",
    sources: {
      a: {
        preparedVideoPath: "",
        error: "",
        selectedFaceSelection: null,
        latestExtraction: null,
      },
      b: {
        preparedVideoPath: "",
        error: "",
        selectedFaceSelection: null,
        latestExtraction: null,
      },
    },
    running: false,
    result: null,
    settingsOpen: false,
    fullscreen: false,
  },
  afcTermsZoom: 1,
  afcInteractiveDataFile: null,
  afcLeafletHtmlFile: null,
  simiZoom: 1,
  imagePreviewItems: [],
  imagePreviewIndex: -1,
  expressionAnnotations: [],
  chdContextMenu: null,
  termSegmentsExport: null,
  termChartExport: null
};

const DEFAULT_TICKET_IDLE_RELEASE_MS = 900000;
let latestTicketSnapshot = normalizeTicketSnapshot({});
let analysisExecutionInProgress = false;
let idleReleaseTimerId = null;
let lastTicketInteractionAt = Date.now();
let ticketReleasedLocally = false;
let activeAnalysisJobId = "";
let identifiantRequeteActionChd = 0;
let analysisStopRequested = false;

const IRAMUTEQ_MORPHO_CATEGORIES = [
  "ADJ",
  "ADJ_DEM",
  "ADJ_IND",
  "ADJ_INT",
  "ADJ_NUM",
  "ADJ_POS",
  "ADJ_SUP",
  "ADV",
  "ADV_SUP",
  "ART_DEF",
  "ART_IND",
  "AUX",
  "CON",
  "NOM",
  "NOM_SUP",
  "ONO",
  "PRE",
  "PRO_DEM",
  "PRO_IND",
  "PRO_PER",
  "PRO_POS",
  "PRO_REL",
  "PRO",
  "NUM",
  "SW",
  "VER",
  "VER_SUP",
  "NR"
];

const IRAMUTEQ_SUPPLEMENTARY_DEFAULTS = ["ART_DEF","PRE","ADJ_DEM","ONO","PRO_PER","VER_SUP","ADJ_IND","ADJ_POS","AUX","ADJ_INT","PRO_IND","PRO_DEM","ART_IND","PRO_POS","NOM_SUP","ADV_SUP","ADJ_SUP","ADJ_NUM","PRO_REL","CON","NUM","SW","PRO"];

const ANNOTATION_MORPHO_CATEGORIES = IRAMUTEQ_MORPHO_CATEGORIES.filter(
  (category) => category !== "NR" && category !== "AUTRE_FORME"
);

const progression = createProgressionController({
  dialog: runProgressDialog,
  titleElement: runProgressTitle,
  messageElement: runProgressMessage,
  progressBarElement: runProgressBar,
  progressValueElement: runProgressValue,
  elapsedTimeElement: runProgressElapsed,
  mainProgressElement: progress,
  mainProgressLabelElement: progressLabel
});

const bootstrapProgression = createProgressionController({
  dialog: startupBootstrapDialog,
  titleElement: startupBootstrapTitle,
  messageElement: startupBootstrapMessage,
  progressBarElement: startupBootstrapBar,
  progressValueElement: startupBootstrapValue
});

const multimodalProgression = createProgressionController({
  dialog: multimodalProgressDialog,
  titleElement: multimodalProgressTitle,
  messageElement: multimodalProgressMessage,
  progressBarElement: multimodalProgressBar,
  progressValueElement: multimodalProgressValue
});

let multimodalFaceSelectionDraft = null;
let multimodalFaceSelectionSession = null;

function getTauriInvoke() {
  return window.__TAURI__?.core?.invoke ?? null;
}

function waitMs(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function setSidebarTicketStatus(message, state = "idle") {
  if (sidebarStatus) {
    sidebarStatus.textContent = message;
  }
  if (sidebarStatusDot) {
    sidebarStatusDot.classList.remove("is-idle", "is-active", "is-waiting", "is-error");
    sidebarStatusDot.classList.add(`is-${state}`);
  }
  if (sidebarStatusPill) {
    sidebarStatusPill.dataset.state = state;
  }
}

function setSidebarRuntimeStatus(message = "", state = "info") {
  if (!sidebarRuntimeStatus) return;
  sidebarRuntimeStatus.textContent = String(message || "");
  sidebarRuntimeStatus.classList.remove("is-error", "is-success", "is-warning");
  if (state === "error") {
    sidebarRuntimeStatus.classList.add("is-error");
  } else if (state === "success") {
    sidebarRuntimeStatus.classList.add("is-success");
  } else if (state === "warning") {
    sidebarRuntimeStatus.classList.add("is-warning");
  }
}

function normalizeTicketSnapshot(snapshot) {
  const ticketId = String(snapshot?.ticket_id || snapshot?.ticketId || "").trim();
  return {
    enabled: Boolean(snapshot?.enabled),
    ticket_id: ticketId,
    ticketId,
    statut: String(snapshot?.statut || "inconnu"),
    position: snapshot?.position ?? null,
    active: Number(snapshot?.active || 0),
    queued: Number(snapshot?.queued || 0),
    maxActive: Number(snapshot?.max_active || 0),
    ttlSeconds: Number(snapshot?.ttl_seconds || snapshot?.ttlSeconds || 0),
    waitRefreshMs: Number(snapshot?.wait_refresh_ms || 10000),
    heartbeatMs: Number(snapshot?.heartbeat_ms || 30000),
    idleReleaseMs: Number(snapshot?.idle_release_ms || DEFAULT_TICKET_IDLE_RELEASE_MS),
    released: typeof snapshot?.released === "boolean" ? snapshot.released : null,
    message: String(snapshot?.message || "")
  };
}

function normalizeTicketReference(value) {
  const ticketId = String(value || "").trim().toLowerCase();
  return /^[0-9a-f]{32}$/.test(ticketId) ? ticketId : "";
}

function readStoredTicketReference() {
  try {
    return normalizeTicketReference(window.sessionStorage.getItem(TICKET_REFERENCE_STORAGE_KEY));
  } catch (_error) {
    return "";
  }
}

function persistTicketReference(ticketId) {
  const normalizedTicketId = normalizeTicketReference(ticketId);
  if (!normalizedTicketId) return;
  try {
    window.sessionStorage.setItem(TICKET_REFERENCE_STORAGE_KEY, normalizedTicketId);
  } catch (_error) {
    // The running-analysis record remains a fallback when session storage is unavailable.
  }
}

function clearStoredTicketReference() {
  try {
    window.sessionStorage.removeItem(TICKET_REFERENCE_STORAGE_KEY);
  } catch (_error) {
    // Ignore private browsing and storage policy errors.
  }
}

function getTicketReferenceForRequest() {
  return normalizeTicketReference(latestTicketSnapshot?.ticket_id)
    || readStoredTicketReference()
    || normalizeTicketReference(readPersistedRunningAnalysis()?.ticketId);
}

function updateReleaseAccessButton(snapshot = latestTicketSnapshot) {
  if (!releaseAccessBtn) return;
  const canRelease = Boolean(snapshot?.enabled) && ["actif", "attente"].includes(String(snapshot?.statut || ""));
  releaseAccessBtn.disabled = !canRelease || analysisStopRequested;
  releaseAccessBtn.textContent = analysisStopRequested
    ? "Interruption..."
    : hasRecoverableAnalysis()
      ? "Arrêter et libérer l'accès"
      : "Libérer l'accès";
}

function hasRecoverableAnalysis() {
  return analysisExecutionInProgress || Boolean(readPersistedRunningAnalysis()?.jobId);
}

function updateStopAnalysisButton() {
  if (!stopAnalysisBtn) return;
  stopAnalysisBtn.disabled = !analysisExecutionInProgress || analysisStopRequested;
  stopAnalysisBtn.textContent = analysisStopRequested ? "Interruption..." : "Stopper l'analyse";
}

function resolveIdleReleaseMs(snapshot = latestTicketSnapshot) {
  return Math.max(60000, Number(snapshot?.idleReleaseMs || DEFAULT_TICKET_IDLE_RELEASE_MS));
}

function resolveTicketHeartbeatMs(snapshot = latestTicketSnapshot) {
  const configuredInterval = Math.max(15000, Number(snapshot?.heartbeatMs || 30000));
  const ttlMs = Number(snapshot?.ttlSeconds || 0) * 1000;
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    return Math.min(configuredInterval, 60000);
  }
  // Always refresh before half of the Redis TTL, leaving room for a slow poll.
  return Math.max(15000, Math.min(configuredInterval, Math.floor(ttlMs / 2)));
}

function rememberUserInteraction() {
  lastTicketInteractionAt = Date.now();
  scheduleIdleTicketRelease();
}

function rememberTicketSnapshot(snapshot) {
  const previousTicketId = String(latestTicketSnapshot?.ticket_id || "").trim();
  latestTicketSnapshot = normalizeTicketSnapshot(snapshot);
  const persistedTicketId = String(readPersistedRunningAnalysis()?.ticketId || "").trim();
  const ticketId = normalizeTicketReference(latestTicketSnapshot.ticket_id);
  if (ticketId) {
    latestTicketSnapshot.ticket_id = ticketId;
    latestTicketSnapshot.ticketId = ticketId;
    ticketReleasedLocally = false;
    persistTicketReference(ticketId);
  } else if (!latestTicketSnapshot.enabled && !ticketReleasedLocally) {
    const ticketIdToKeep = normalizeTicketReference(previousTicketId)
      || readStoredTicketReference()
      || normalizeTicketReference(persistedTicketId);
    if (ticketIdToKeep) {
      latestTicketSnapshot.ticket_id = ticketIdToKeep;
      latestTicketSnapshot.ticketId = ticketIdToKeep;
    }
  } else if (latestTicketSnapshot.enabled) {
    clearStoredTicketReference();
  }
  window.__APP_TICKET_CURRENT_ID__ = String(latestTicketSnapshot.ticket_id || "").trim();
  updateReleaseAccessButton(latestTicketSnapshot);
  scheduleIdleTicketRelease();
  return latestTicketSnapshot;
}

async function autoReleaseTicketAfterInactivity() {
  if (hasRecoverableAnalysis()) {
    return;
  }

  const hasLiveTicket = latestTicketSnapshot.enabled && ["actif", "attente"].includes(latestTicketSnapshot.statut);
  if (!hasLiveTicket) {
    return;
  }

  const idleReleaseMs = resolveIdleReleaseMs();
  if (Date.now() - lastTicketInteractionAt < idleReleaseMs) {
    scheduleIdleTicketRelease();
    return;
  }

  const snapshot = await releaseAnalysisTicket({ silent: true });
  if (snapshot && snapshot.released !== false) {
    setSidebarRuntimeStatus("Accès libéré automatiquement après inactivité.", "success");
    await refreshTicketSidebarStatus();
  }
}

function scheduleIdleTicketRelease() {
  if (idleReleaseTimerId) {
    window.clearTimeout(idleReleaseTimerId);
    idleReleaseTimerId = null;
  }

  if (hasRecoverableAnalysis()) {
    return;
  }

  const hasLiveTicket = latestTicketSnapshot.enabled && ["actif", "attente"].includes(latestTicketSnapshot.statut);
  if (!hasLiveTicket) {
    return;
  }

  const idleReleaseMs = resolveIdleReleaseMs();
  const remainingMs = Math.max(1000, idleReleaseMs - (Date.now() - lastTicketInteractionAt));
  idleReleaseTimerId = window.setTimeout(() => {
    void autoReleaseTicketAfterInactivity();
  }, remainingMs);
}

function releaseTicketOnPageHide() {
  if (hasRecoverableAnalysis()) {
    // The server job is independent from the page and remains recoverable on return.
    return;
  }
  if (!latestTicketSnapshot.enabled || !["actif", "attente"].includes(latestTicketSnapshot.statut)) {
    return;
  }
  const ticketId = getTicketReferenceForRequest();
  void fetch("/api/tickets/release", {
    method: "POST",
    credentials: "same-origin",
    keepalive: true,
    headers: ticketId
      ? { "X-App-Ticket-Id": ticketId }
      : undefined
  }).catch(() => {});
}

async function callTicketApi(path, { method = "GET", body = null } = {}) {
  const headers = body ? { "Content-Type": "application/json" } : {};
  const ticketId = getTicketReferenceForRequest();
  if (ticketId) {
    headers["X-App-Ticket-Id"] = ticketId;
  }
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: Object.keys(headers).length ? headers : undefined,
    body: body ? JSON.stringify(body) : undefined
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch (_error) {
    payload = {};
  }

  if (!response.ok) {
    const detail = payload?.detail || payload?.message || `Erreur HTTP ${response.status}`;
    throw new Error(String(detail));
  }
  return normalizeTicketSnapshot(payload);
}

function isAnalysisCancelledSnapshot(snapshot) {
  return Boolean(snapshot?.completed) &&
    !Boolean(snapshot?.success) &&
    String(snapshot?.state || "").trim().toLowerCase() === "cancelled";
}

async function abandonActiveAnalysis({ reason = "Analyse annulee par l'utilisateur.", silent = false } = {}) {
  const jobId = String(activeAnalysisJobId || readPersistedRunningAnalysis()?.jobId || "").trim();
  if (jobId) {
    clearPersistedRunningAnalysis(jobId);
  }

  const headers = { "Content-Type": "application/json" };
  const ticketId = getTicketReferenceForRequest();
  if (ticketId) {
    headers["X-App-Ticket-Id"] = ticketId;
  }

  const response = await fetch("/api/analysis/abandon", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    keepalive: Boolean(silent),
    headers,
    body: JSON.stringify({
      jobId: jobId || null,
      reason
    })
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch (_error) {
    payload = {};
  }

  if (!response.ok) {
    const detail = payload?.detail || payload?.message || `Erreur HTTP ${response.status}`;
    throw new Error(String(detail));
  }

  if (payload?.ticket) {
    ticketReleasedLocally = true;
    rememberTicketSnapshot(payload.ticket);
  }

  return payload;
}

async function refreshTicketSidebarStatus() {
  try {
    const snapshot = rememberTicketSnapshot(await callTicketApi("/api/tickets/status"));
    if (ticketReleasedLocally && snapshot.enabled && !["actif", "attente"].includes(snapshot.statut)) {
      if (snapshot.statut === "occupee") {
        setSidebarTicketStatus("Accès libéré pour cette session. Application reprise par un autre utilisateur.", "idle");
        return snapshot;
      }
      setSidebarTicketStatus("Accès libéré pour cette session.", "idle");
      return snapshot;
    }
    if (!snapshot.enabled) {
      setSidebarTicketStatus("Application disponible", "idle");
      return snapshot;
    }
    if (snapshot.statut === "actif") {
      setSidebarTicketStatus("Votre ticket est actif", "active");
      return snapshot;
    }
    if (snapshot.statut === "attente") {
      setSidebarTicketStatus(formatWaitingTicketMessage(snapshot, "File d'attente."), "waiting");
      return snapshot;
    }
    if (snapshot.statut === "occupee") {
      setSidebarTicketStatus(String(snapshot.message || "").trim() || "Application occupée", "waiting");
      return snapshot;
    }
    if (snapshot.statut === "erreur" || snapshot.statut === "refuse") {
      setSidebarTicketStatus(
        snapshot.statut === "refuse" ? "File d'attente pleine" : "Accès serveur indisponible",
        "error"
      );
      return snapshot;
    }
    setSidebarTicketStatus("Application disponible", "idle");
    return snapshot;
  } catch (error) {
    setSidebarTicketStatus("Statut utilisateur indisponible", "error");
    return rememberTicketSnapshot({ enabled: false, message: error?.message || String(error) });
  }
}

async function initialiseTicketSidebarOnOpen() {
  try {
    // The dashboard represents opened application sessions, not only launched jobs.
    await claimAnalysisTicket();
  } catch (error) {
    setSidebarTicketStatus("Accès serveur indisponible", "error");
    return rememberTicketSnapshot({ enabled: false, message: error?.message || String(error) });
  }
  return refreshTicketSidebarStatus();
}

async function claimAnalysisTicket() {
  return rememberTicketSnapshot(await callTicketApi("/api/tickets/claim", { method: "POST" }));
}

async function heartbeatAnalysisTicket() {
  return rememberTicketSnapshot(await callTicketApi("/api/tickets/heartbeat", { method: "POST" }));
}

async function releaseAnalysisTicket({ silent = false } = {}) {
  try {
    const releasedSnapshot = await callTicketApi("/api/tickets/release", { method: "POST" });
    if (releasedSnapshot.released === false) {
      if (!silent) {
        setSidebarTicketStatus("Aucun ticket réservé n'a été trouvé pour cette session.", "warning");
      }
      return releasedSnapshot;
    }
    ticketReleasedLocally = true;
    clearStoredTicketReference();
    const snapshot = rememberTicketSnapshot(releasedSnapshot);
    if (!silent) {
      await refreshTicketSidebarStatus();
    }
    return snapshot;
  } catch (error) {
    if (!silent) {
      setSidebarTicketStatus("Liberation du ticket impossible", "error");
    }
    return null;
  }
}

function formatWaitingTicketMessage(snapshot, fallback = "Application occupée.") {
  const baseMessage = String(snapshot?.message || "").trim() || fallback;
  return `${baseMessage} Position dans la file : ${snapshot?.position || "?"}.`;
}

async function waitForAnalysisTicket(progressionController, logger) {
  let snapshot = await claimAnalysisTicket();
  if (!snapshot.enabled) {
    setSidebarTicketStatus("Application disponible", "idle");
    logger("[info] Contrôle d'accès Redis inactif pour cette application.");
    return snapshot;
  }
  if (snapshot.statut === "erreur") {
    throw new Error("Contrôle d'accès temporairement indisponible.");
  }

  let lastWaitingMessage = "";
  while (snapshot.statut === "attente") {
    const waitingMessage = formatWaitingTicketMessage(snapshot);
    setSidebarTicketStatus(waitingMessage, "waiting");
    progressionController.set(8, waitingMessage);
    if (waitingMessage !== lastWaitingMessage) {
      logger(`[info] ${waitingMessage}`);
      lastWaitingMessage = waitingMessage;
    }
    await waitMs(snapshot.waitRefreshMs);
    snapshot = await claimAnalysisTicket();
  }

  if (snapshot.statut === "refuse") {
    throw new Error("File d'attente pleine pour cette application.");
  }

  if (snapshot.statut !== "actif") {
    throw new Error("Impossible d'obtenir un ticket actif pour lancer l'analyse.");
  }

  setSidebarTicketStatus("Ticket actif : analyse en cours", "active");
  progressionController.set(10, "Accès serveur obtenu. Lancement de l'analyse...");
  logger("[info] Ticket utilisateur actif. Lancement du job IRaMuTeQ-lab.");
  return snapshot;
}

async function openExternalUrl(url) {
  const safeUrl = String(url || "").trim();
  if (!safeUrl) return;

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    window.open(safeUrl, "_blank", "noopener,noreferrer");
    return;
  }

  try {
    await tauriInvoke("open_external_url", { url: safeUrl });
  } catch (error) {
    log(`[error] Ouverture du lien externe impossible : ${error?.message || String(error)}`);
  }
}

async function revealInFileManager(path) {
  const safePath = String(path || "").trim();
  if (!safePath) return;

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) return;

  try {
    await tauriInvoke("reveal_in_file_manager", { path: safePath });
  } catch (error) {
    log(`[error] Impossible d'ouvrir l'emplacement de l'archive : ${error?.message || String(error)}`);
  }
}

function setDownloadResultsStatus(message, { isError = false } = {}) {
  if (!downloadResultsStatus) return;
  downloadResultsStatus.textContent = message;
  downloadResultsStatus.classList.toggle("is-error", isError);
}

function artifactDataToText(artifact) {
  if (!artifact) return "";
  if (artifact.encoding === "base64") {
    const bytes = decodeBase64ToBytes(artifact.data || "");
    return new TextDecoder("utf-8").decode(bytes);
  }
  return String(artifact.data || "");
}

function artifactDataToObjectUrl(artifact) {
  if (!artifact) return "";
  const bits = artifact.encoding === "base64" ? [decodeBase64ToBytes(artifact.data || "")] : [artifact.data || ""];
  const blob = new Blob(bits, { type: artifact.mimeType || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  appState.objectUrls.push(url);
  return url;
}

function renderInlineMarkdown(text) {
  let html = String(text || "");
  html = html.replace(/`([^`]+)`/g, (_match, code) => `<code>${escapeHtml(code)}</code>`);
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, href) => {
    const safeHref = String(href || "").replace(/"/g, "&quot;");
    return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  return html;
}

function renderMathBlock(text) {
  const formula = String(text || "").replace(/\\\\/g, "\\").trim();
  if (formula.includes("\\sqrt") && formula.startsWith("d(i,j)")) {
    return "<div class=\"math-formula\" role=\"math\">d(i,j) = <span class=\"math-sqrt\">√<span class=\"math-radicand\">((x<sub>i</sub> - x<sub>j</sub>)<sup>2</sup> + (y<sub>i</sub> - y<sub>j</sub>)<sup>2</sup>)</span></span></div>";
  }
  if (formula.includes("\\min") && formula.startsWith("D_")) {
    return "<div class=\"math-formula\" role=\"math\">D<sub>direct</sub> = min<sub>i &lt; j</sub> d(i,j)</div>";
  }
  return `<div class="math-formula" role="math">${escapeHtml(formula)}</div>`;
}

async function renderMarkdownIntoContainer(container, markdownText, options = {}) {
  if (!container) return;

  const lines = String(markdownText || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let index = 0;

  const flushParagraph = (buffer) => {
    if (!buffer.length) return;
    blocks.push(`<p>${renderInlineMarkdown(buffer.join(" ").trim())}</p>`);
    buffer.length = 0;
  };

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed === "$$") {
      const formulaLines = [];
      index += 1;
      while (index < lines.length && lines[index].trim() !== "$$") {
        formulaLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length && lines[index].trim() === "$$") index += 1;
      blocks.push(renderMathBlock(formulaLines.join(" ")));
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      index += 1;
      continue;
    }

    const imageMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imageMatch) {
      const alt = imageMatch[1] || "";
      const imagePath = imageMatch[2] || "";
      let imageHtml = `<p>${escapeHtml(alt || imagePath)}</p>`;
      const tauriInvoke = getTauriInvoke();
      if (tauriInvoke) {
        try {
          const asset = await tauriInvoke("read_help_file", { relativePath: imagePath });
          const src = artifactDataToObjectUrl(asset);
          imageHtml = `<figure class="markdown-figure"><img src="${src}" alt="${escapeHtml(alt)}" /><figcaption>${escapeHtml(alt)}</figcaption></figure>`;
        } catch (error) {
          imageHtml = `<p class="markdown-image-error">Image introuvable : ${escapeHtml(imagePath)}</p>`;
          log(`[error] Lecture image d'aide impossible (${imagePath}) : ${error?.message || String(error)}`);
        }
      }
      blocks.push(imageHtml);
      index += 1;
      continue;
    }

    if (/^>\s+/.test(trimmed)) {
      const quoteLines = [];
      while (index < lines.length && /^>\s+/.test(lines[index].trim())) {
        quoteLines.push(lines[index].trim().replace(/^>\s+/, ""));
        index += 1;
      }
      blocks.push(`<blockquote>${renderInlineMarkdown(quoteLines.join(" "))}</blockquote>`);
      continue;
    }

    if (/^-\s+/.test(trimmed)) {
      const items = [];
      while (index < lines.length && /^-\s+/.test(lines[index].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[index].trim().replace(/^-\s+/, ""))}</li>`);
        index += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[index].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        index += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    const paragraph = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{1,6})\s+/.test(lines[index].trim()) &&
      !/^-\s+/.test(lines[index].trim()) &&
      !/^\d+\.\s+/.test(lines[index].trim()) &&
      !/^>\s+/.test(lines[index].trim()) &&
      !/^!\[/.test(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    flushParagraph(paragraph);
  }

  container.innerHTML = blocks.join("\n");
}

async function loadHelpMarkdown(container, relativePath) {
  if (!container) return;
  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    container.innerHTML = `<p>Le chargement de <code>${escapeHtml(relativePath)}</code> est disponible dans Tauri.</p>`;
    return;
  }

  try {
    const artifact = await tauriInvoke("read_help_file", { relativePath });
    const markdownText = artifactDataToText(artifact);
    await renderMarkdownIntoContainer(container, markdownText, { relativePath });
  } catch (error) {
    container.innerHTML = `<p>Impossible de lire <code>${escapeHtml(relativePath)}</code> : ${escapeHtml(error?.message || String(error))}</p>`;
    log(`[error] Lecture aide impossible (${relativePath}) : ${error?.message || String(error)}`);
  }
}

function updateDownloadResultsState() {
  const hasResults = Boolean(appState.outputDir) && Array.isArray(appState.exportEntries) && appState.exportEntries.length > 0;
  if (downloadResultsBtn) {
    downloadResultsBtn.disabled = !hasResults;
  }
  if (!hasResults) {
    setDownloadResultsStatus("Le téléchargement se fait depuis chaque analyse lancée.", { isError: false });
  }
}

function getAnalysisKindLabel(analysisKind) {
  if (analysisKind === "specificites") return "Calcul de spécificités";
  if (analysisKind === "chrono") return "Analyse chronologique";
  if (analysisKind === "labbe") return "Distance intertextuelle";
  if (analysisKind === "suivi") return "Trajectoire lexicale";
  if (analysisKind === "simi") return "Similitudes";
  if (analysisKind === "structural") return "Intermédiarité et trous structuraux";
  if (analysisKind === "multimodal_audio") return "Multimodal · Audio";
  if (analysisKind === "multimodal_mouvements") return "Multimodal · Mouvements";
  if (analysisKind === "multimodal_alignement") return "Multimodal · Alignement";
  if (analysisKind === "multimodal_noeuds") return "Multimodal · Noeuds";
  return "CHD";
}

function formatAnalysisDateTime(value) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(value));
  } catch (_error) {
    return "";
  }
}

function getAnalysisHistoryLabel(entry) {
  const kindLabel = getAnalysisKindLabel(entry?.analysisKind);
  if (entry?.analysisKind === "specificites") {
    const term = String(entry?.summary?.term || "").trim();
    const variable = String(entry?.summary?.variable_label || "").trim();
    const detail = [term ? `« ${term} »` : "", variable].filter(Boolean).join(" · ");
    const dateLabel = formatAnalysisDateTime(entry?.createdAt);
    return [kindLabel, detail, dateLabel].filter(Boolean).join(" · ");
  }
  if (entry?.analysisKind === "chrono") {
    const modeLabel = String(entry?.summary?.analysis_mode_label || kindLabel).trim();
    const timeVariable = String(entry?.summary?.time_variable_label || "").trim();
    const comparisonVariable = String(entry?.summary?.comparison_variable_label || "").trim();
    const detail = [timeVariable, comparisonVariable].filter(Boolean).join(" × ");
    const dateLabel = formatAnalysisDateTime(entry?.createdAt);
    return [modeLabel, detail, dateLabel].filter(Boolean).join(" · ");
  }
  if (entry?.analysisKind === "labbe") {
    const variable = String(entry?.summary?.variable_label || "").trim();
    const count = Number(entry?.summary?.n_textes) || 0;
    const detail = [variable, count ? `${count} textes` : ""].filter(Boolean).join(" · ");
    const dateLabel = formatAnalysisDateTime(entry?.createdAt);
    return [kindLabel, detail, dateLabel].filter(Boolean).join(" · ");
  }
  const dateLabel = formatAnalysisDateTime(entry?.createdAt);
  return dateLabel ? `${kindLabel} · ${dateLabel}` : kindLabel;
}

function sanitizeFilenameSegment(value) {
  return String(value || "")
    .trim()
    .replace(/\.[^.]+$/, "")
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function getAnalysisHistoryArchiveBaseName(entry) {
  // Nommer l'archive des spécificités à partir de la forme sélectionnée.
  if (entry?.analysisKind === "specificites") {
    const terme = String(entry?.summary?.term || "").normalize("NFC").trim();
    const forme = terme.replace(/[^\p{L}\p{N}_-]+/gu, "-")
      .replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "forme";
    return `specificité_${forme}`;
  }

  const corpusPart = sanitizeFilenameSegment(entry?.corpusName) ||
    (entry?.analysisKind === "chd" ? "corpus" : "iramuteq");
  const createdAt = entry?.createdAt ? new Date(entry.createdAt) : new Date();

  // La date UTC assure un nom identique dans le navigateur et sur le serveur.
  if (entry?.analysisKind === "chd") {
    const dateAnalyse = Number.isNaN(createdAt.getTime())
      ? "sans-date"
      : createdAt.toISOString().slice(0, 16).replace("T", "_").replace(":", "-");
    return `CHD_${corpusPart}_${dateAnalyse}`;
  }

  // Conserver les noms existants pour les autres types d'analyses.
  const kindPart = sanitizeFilenameSegment(getAnalysisKindLabel(entry?.analysisKind)) || "analyse";
  const datePart = Number.isNaN(createdAt.getTime())
    ? "resultats"
    : [
        createdAt.getFullYear(),
        String(createdAt.getMonth() + 1).padStart(2, "0"),
        String(createdAt.getDate()).padStart(2, "0"),
        String(createdAt.getHours()).padStart(2, "0"),
        String(createdAt.getMinutes()).padStart(2, "0")
      ].join("");
  return `${corpusPart}_${kindPart}_${datePart}`;
}

function isPersistentAnalysisHistoryAvailable() {
  return Boolean(window.__TAURI__?.isWebRuntime);
}

async function callAnalysisHistoryApi(path, { method = "GET", body = null } = {}) {
  const headers = body === null ? {} : { "Content-Type": "application/json" };
  const ticketId = String(latestTicketSnapshot?.ticket_id || window.__APP_TICKET_CURRENT_ID__ || "").trim();
  if (ticketId) headers["X-App-Ticket-Id"] = ticketId;
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers,
    body: body === null ? undefined : JSON.stringify(body)
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) {
    const detail = payload && typeof payload === "object" ? payload.detail || payload.message : payload;
    throw new Error(detail || `Erreur HTTP ${response.status}`);
  }
  return payload;
}

function normalizePersistentAnalysisHistoryEntry(value) {
  const analysisId = String(value?.id || value?.analysisId || "").trim();
  if (!analysisId) return null;
  return {
    id: analysisId,
    analysisId,
    persisted: true,
    jobId: String(value?.jobId || "").trim() || null,
    analysisKind: String(value?.analysisKind || "chd").trim() || "chd",
    createdAt: String(value?.createdAt || "").trim() || new Date().toISOString(),
    updatedAt: String(value?.updatedAt || "").trim(),
    expiresAt: String(value?.expiresAt || "").trim(),
    corpusName: String(value?.corpusName || "").trim(),
    folderName: String(value?.jobId || analysisId).trim(),
    outputDir: String(value?.outputDir || "").trim() || null,
    navigationTarget: String(value?.navigationTarget || "resultats_chd").trim() || "resultats_chd",
    status: String(value?.status || "running").trim().toLowerCase() || "running",
    completed: Boolean(value?.completed),
    success: typeof value?.success === "boolean" ? value.success : null,
    message: String(value?.message || "").trim(),
    summary: value?.summary || null,
    logs: Array.isArray(value?.logs) ? value.logs : [],
    artifactCount: Number(value?.artifactCount) || 0,
    artifacts: Array.isArray(value?.artifacts) ? value.artifacts : []
  };
}

function getAnalysisHistoryStatusLabel(entry) {
  if (!entry?.persisted) return "";
  if (!entry.completed) {
    if (entry.status === "queued") return "En attente";
    return "En cours";
  }
  if (entry.success) return "Terminée";
  if (entry.status === "cancelled") return "Arrêtée";
  return "En échec";
}

function getAnalysisHistoryMeta(entry) {
  const parts = [];
  const statusLabel = getAnalysisHistoryStatusLabel(entry);
  if (statusLabel) parts.push(statusLabel);
  if (entry?.persisted && entry?.expiresAt) {
    const expiryLabel = formatAnalysisDateTime(entry.expiresAt);
    if (expiryLabel) parts.push(`Conservée jusqu'au ${expiryLabel}`);
  }
  return parts.join(" · ");
}

function mergePersistentAnalysisHistory(entries) {
  const existingEntries = new Map(
    appState.analysisHistory.map((entry) => [String(entry?.id || ""), entry])
  );
  const persistentEntries = entries
    .map((entry) => normalizePersistentAnalysisHistoryEntry(entry))
    .filter(Boolean)
    .map((entry) => {
      const existing = existingEntries.get(entry.id);
      if (!existing) return entry;
      return {
        ...entry,
        outputDir: existing.outputDir || entry.outputDir,
        artifacts: Array.isArray(existing.artifacts) && existing.artifacts.length
          ? existing.artifacts
          : entry.artifacts
      };
    });
  const transientEntries = appState.analysisHistory.filter((entry) => !entry?.persisted);
  appState.analysisHistory = [...persistentEntries, ...transientEntries];
}

async function loadPersistentAnalysisHistory() {
  if (!isPersistentAnalysisHistoryAvailable()) return;
  try {
    const payload = await callAnalysisHistoryApi("/api/analyses");
    mergePersistentAnalysisHistory(Array.isArray(payload?.analyses) ? payload.analyses : []);
    appState.analysisHistoryRetentionDays = Number(payload?.retentionDays) || null;
    renderAnalysisHistory();

    const runningAnalysis = appState.analysisHistory.find((entry) => entry?.persisted && !entry.completed);
    if (runningAnalysis) {
      setSidebarRuntimeStatus("Une analyse se poursuit sur le serveur. Ouvrez sa ligne pour consulter son avancement.", "warning");
    }
  } catch (error) {
    log(`[info] Historique distant temporairement indisponible : ${error?.message || String(error)}`);
  }
}

function replaceAnalysisHistoryEntry(entry) {
  appState.analysisHistory = appState.analysisHistory.map((current) =>
    current.id === entry.id ? { ...current, ...entry } : current
  );
}

async function refreshPersistentAnalysisEntry(entry) {
  const payload = await callAnalysisHistoryApi(`/api/analyses/${encodeURIComponent(entry.analysisId)}`);
  const refreshed = normalizePersistentAnalysisHistoryEntry(payload?.analysis);
  if (!refreshed) {
    throw new Error("Réponse d'historique invalide.");
  }
  const existing = appState.analysisHistory.find((current) => current.id === refreshed.id);
  if (existing?.artifacts?.length) refreshed.artifacts = existing.artifacts;
  if (existing?.outputDir) refreshed.outputDir = existing.outputDir;
  replaceAnalysisHistoryEntry(refreshed);
  return { entry: refreshed, snapshot: payload?.snapshot || {} };
}

async function downloadPersistentAnalysisArchive(entry, pendingButton) {
  if (!entry?.analysisId || !entry.completed || !entry.success) return;
  const button = pendingButton instanceof HTMLButtonElement ? pendingButton : null;
  const defaultLabel = button?.textContent || "Télécharger";
  if (button) {
    button.disabled = true;
    button.textContent = "Téléchargement...";
  }
  try {
    const anchor = document.createElement("a");
    anchor.href = `/api/analyses/${encodeURIComponent(entry.analysisId)}/archive`;
    anchor.download = `${getAnalysisHistoryArchiveBaseName(entry)}.zip`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setDownloadResultsStatus("Téléchargement de l'archive lancé.", { isError: false });
    log(`[info] Téléchargement demandé : ${getAnalysisHistoryLabel(entry)}.`);
  } finally {
    window.setTimeout(() => {
      if (button) {
        button.disabled = false;
        button.textContent = defaultLabel;
      }
    }, 400);
  }
}

async function deletePersistentAnalysisEntry(entry) {
  if (!entry?.analysisId || !entry.completed) return;
  const confirmed = window.confirm(`Supprimer définitivement l'analyse « ${getAnalysisHistoryLabel(entry)} » et ses exports ?`);
  if (!confirmed) return;
  await callAnalysisHistoryApi(`/api/analyses/${encodeURIComponent(entry.analysisId)}`, { method: "DELETE" });
  // Informer les modules complémentaires uniquement après une suppression confirmée.
  window.dispatchEvent(new CustomEvent("iramuteq:historique-supprime", {
    detail: { analysisIds: [String(entry.id)] }
  }));
  const wasActive = appState.activeAnalysisHistoryId === entry.id;
  appState.analysisHistory = appState.analysisHistory.filter((current) => current.id !== entry.id);
  if (wasActive) {
    resetResultPanes();
  } else {
    renderAnalysisHistory();
  }
  setSidebarRuntimeStatus("Analyse supprimée définitivement.", "success");
  log(`[info] Analyse supprimée : ${getAnalysisHistoryLabel(entry)}.`);
}

function getPurgeableAnalysisHistoryEntries() {
  return appState.analysisHistory.filter((entry) =>
    entry?.persisted && entry?.completed && String(entry?.analysisId || "").trim()
  );
}

function updateAnalysisHistoryPurgeButton() {
  if (!purgeAnalysisHistoryBtn) return;

  const canPurge = isPersistentAnalysisHistoryAvailable() && getPurgeableAnalysisHistoryEntries().length > 0;
  purgeAnalysisHistoryBtn.hidden = !canPurge;
  purgeAnalysisHistoryBtn.disabled = Boolean(appState.analysisHistoryPurgeInProgress);
  purgeAnalysisHistoryBtn.textContent = appState.analysisHistoryPurgeInProgress
    ? "Purge en cours..."
    : "Purger mon historique";
}

async function purgePersistentAnalysisHistory() {
  if (!isPersistentAnalysisHistoryAvailable() || appState.analysisHistoryPurgeInProgress) return;

  const entries = getPurgeableAnalysisHistoryEntries();
  if (!entries.length) return;

  const countLabel = entries.length === 1 ? "cette analyse terminée" : `ces ${entries.length} analyses terminées`;
  const confirmed = window.confirm(
    `Supprimer définitivement ${countLabel} de votre historique et leurs exports ? Les analyses en cours seront conservées.`
  );
  if (!confirmed) return;

  appState.analysisHistoryPurgeInProgress = true;
  updateAnalysisHistoryPurgeButton();
  try {
    const payload = await callAnalysisHistoryApi("/api/analyses", { method: "DELETE" });
    const deletedIds = new Set(
      (Array.isArray(payload?.analysisIds) ? payload.analysisIds : [])
        .map((analysisId) => String(analysisId || "").trim())
        .filter(Boolean)
    );
    if (!deletedIds.size) {
      setSidebarRuntimeStatus("Aucune analyse terminée à purger.", "warning");
      return;
    }

    // Signaler la purge aux modules annexes sans modifier le calcul historique.
    window.dispatchEvent(new CustomEvent("iramuteq:historique-supprime", {
      detail: { analysisIds: [...deletedIds] }
    }));

    const activeWasDeleted = deletedIds.has(String(appState.activeAnalysisHistoryId || ""));
    appState.analysisHistory = appState.analysisHistory.filter((entry) => !deletedIds.has(String(entry?.id || "")));
    if (activeWasDeleted) {
      appState.activeAnalysisHistoryId = null;
      resetResultPanes();
    }
    renderAnalysisHistory();
    const deletedLabel = deletedIds.size === 1 ? "1 analyse supprimée définitivement." : `${deletedIds.size} analyses supprimées définitivement.`;
    setSidebarRuntimeStatus(deletedLabel, "success");
    log(`[info] Historique purgé : ${deletedLabel}`);
  } finally {
    appState.analysisHistoryPurgeInProgress = false;
    updateAnalysisHistoryPurgeButton();
  }
}

// Une CHD retrouvée dans l'historique fournit le corpus original et ses
// paramètres lexicaux aux similitudes, sans importer de nouveau fichier.
function restaurerSourceSimilitudesDepuisChdHistorique(entree, artefacts, configuration = null) {
  if (entree?.analysisKind !== "chd") return false;
  const fichierCorpus = (Array.isArray(artefacts) ? artefacts : []).find((fichier) =>
    String(fichier?.relativePath || "").replaceAll("\\", "/").split("/").pop() ===
      "corpus_original_importe.txt" && fichier.encoding === "utf8"
  );
  const texte = String(fichierCorpus?.data || "");
  if (!texte.trim()) {
    appState.historySimiSource = null;
    appState.corpusText = "";
    appState.corpusFileName = null;
    if (fileInfo) {
      fileInfo.textContent = "Cette CHD ne conserve pas le corpus original : source des similitudes indisponible.";
    }
    const information = document.getElementById("simiHistoriqueSourceInfo");
    if (information) {
      information.textContent = "Le corpus original n'est pas disponible dans cette CHD historique. " +
        "Les résultats restent consultables, mais la reconstruction des similitudes nécessite le corpus.";
    }
    log("[error] Corpus original absent des exports de cette CHD : aucune nouvelle CHD n'est nécessaire, mais le corpus doit être retrouvé.");
    return false;
  }

  // Remplacer toute ancienne sélection locale par le corpus exact du job.
  // Aucun événement change n'est généré sur le champ fichier.
  appState.corpusLoadToken += 1;
  appState.corpusLoading = false;
  if (corpusFileInput) corpusFileInput.value = "";
  reinitialiserPreparationCorpus();
  const nomCorpus = normalizeRuntimeCorpusName(entree.corpusName) || "corpus.txt";
  appState.corpusFileName = nomCorpus;
  appState.corpusText = texte;
  const metadonnees = extractStarredMetadataFromCorpusText(texte);
  appState.afcStarredVariablesChoices = metadonnees.variables;
  appState.corpusStarredDocs = metadonnees.docs;
  appState.corpusStarredModalitiesByVariable = metadonnees.modalitiesByVariable;
  // Le corpus est disponible en mémoire. L'ancien cache de préparation n'est
  // pas déclaré prêt : le serveur revalidera tout cache compatible.
  etatPreparationCorpus.corpusDejaImporte = true;
  etatPreparationCorpus.statut = "a_valider";
  const configOriginale = configuration && typeof configuration === "object" &&
    !Array.isArray(configuration) ? configuration : null;
  appState.historySimiSource = {
    analysisId: String(entree.id || entree.analysisId || ""),
    corpusName: nomCorpus,
    preparationConfig: configOriginale,
    corpusText: texte
  };

  if (fileInfo) {
    fileInfo.textContent = "Corpus restauré depuis la CHD historique : " +
      nomCorpus + " (" + getFileSizeLabel(new Blob([texte])) + ").";
  }
  if (corpusPreview) {
    corpusPreview.textContent = texte.slice(0, 4000).trim() || "Corpus restauré.";
  }
  if (annotationCorpusText) annotationCorpusText.value = texte;
  renderAnnotationPreview();
  renderAfcStarredVariablesPickers(document, { resetSelection: true });
  renderSuiviControls(document, { resetSelection: true });
  afficherSynthesePreparationCorpus();
  const information = document.getElementById("simiHistoriqueSourceInfo");
  if (information) {
    information.textContent = "Source active : CHD enregistrée « " + nomCorpus +
      " ». Corpus original et termes de la CHD réutilisés ; " +
      "aucune nouvelle classification CHD n'est nécessaire.";
  }
  log("[info] Source des similitudes restaurée depuis la CHD historique « " +
    nomCorpus + " » : corpus réutilisable sans réimportation ni nouvelle CHD.");
  if (!configOriginale) {
    log("[info] Les paramètres lexicaux d'origine sont absents de cet historique ; " +
      "les paramètres courants seront employés pour reconstruire la matrice.");
  }
  return true;
}

async function activatePersistentAnalysisHistoryEntry(entry) {
  let refreshed;
  try {
    refreshed = await refreshPersistentAnalysisEntry(entry);
  } catch (error) {
    log(`[error] Réouverture de l'analyse impossible : ${error?.message || String(error)}`);
    return;
  }

  const currentEntry = refreshed.entry;
  const snapshot = refreshed.snapshot;
  // La réouverture d'un mot ne remplace jamais la CHD active.
  if (currentEntry.analysisKind !== "specificites") {
    appState.activeAnalysisHistoryId = currentEntry.id;
  }
  renderAnalysisHistory();

  if (!snapshot?.completed) {
    renderAnalysisSummary(snapshot?.summary || null);
    setSidebarRuntimeStatus("Analyse toujours en cours sur le serveur.", "warning");
    log(`[info] ${snapshot?.message || "Analyse toujours en cours."}`);
    return;
  }

  if (!snapshot?.success) {
    renderAnalysisSummary(snapshot?.summary || null);
    setSidebarRuntimeStatus("Cette analyse n'a pas produit de résultats exploitables.", "error");
    log(`[error] ${snapshot?.message || "Analyse terminée sans résultats exploitables."}`);
    return;
  }

  try {
    const payload = await callAnalysisHistoryApi(`/api/analyses/${encodeURIComponent(currentEntry.analysisId)}/artifacts`);
    const artifacts = Array.isArray(payload?.artifacts) ? payload.artifacts : [];
    if (!artifacts.length) {
      throw new Error("Aucun export n'a été conservé pour cette analyse.");
    }

    const restoredEntry = normalizePersistentAnalysisHistoryEntry(payload?.analysis) || currentEntry;
    restoredEntry.outputDir = String(payload?.snapshot?.outputDir || currentEntry.outputDir || "").trim() || null;
    restoredEntry.artifacts = artifacts;
    restoredEntry.summary = payload?.snapshot?.summary || restoredEntry.summary;
    restoredEntry.logs = Array.isArray(payload?.snapshot?.logs) ? payload.snapshot.logs : restoredEntry.logs;
    replaceAnalysisHistoryEntry(restoredEntry);
    if (restoredEntry.analysisKind === "specificites") {
      afficherSpecificitesHistoriques(restoredEntry, artifacts);
      setSidebarRuntimeStatus("Résultat du mot restauré dans sa boîte de dialogue.", "success");
      renderAnalysisHistory();
      return;
    }
    if (restoredEntry.analysisKind !== "structural") {
      appState.outputDir = restoredEntry.outputDir;
    }

    const virtualFiles = artifacts.map((artifact) =>
      createVirtualFileFromArtifact(artifact, restoredEntry.folderName || restoredEntry.jobId || restoredEntry.id)
    );
    await handleExportsFolderSelection(virtualFiles, restoredEntry.navigationTarget || "resultats_chd");
    if (restoredEntry.analysisKind === "chd") {
      restaurerSourceSimilitudesDepuisChdHistorique(
        restoredEntry, artifacts, payload?.sourcePreparationConfig
      );
    } else {
      appState.historySimiSource = null;
      const information = document.getElementById("simiHistoriqueSourceInfo");
      if (information) {
        information.textContent = "Sélectionnez une CHD dans « Mes analyses » " +
          "pour utiliser son corpus et ses termes dans les similitudes.";
      }
    }
    if (restoredEntry.analysisKind !== "structural") {
      renderAnalysisSummary(restoredEntry.summary || null);
      renderZipfChart(restoredEntry.summary || null);
    }
    setSidebarRuntimeStatus("Résultats restaurés depuis votre historique.", "success");
    log(`[info] Résultats rechargés : ${getAnalysisHistoryLabel(restoredEntry)}.`);
    renderAnalysisHistory();
  } catch (error) {
    setSidebarRuntimeStatus("Restauration des exports impossible.", "error");
    log(`[error] Restauration des exports impossible : ${error?.message || String(error)}`);
  }
}

async function activateAnalysisHistoryEntry(entryId) {
  const entry = appState.analysisHistory.find((item) => item.id === entryId);
  if (!entry) {
    log("[error] Réouverture de l'analyse impossible : analyse introuvable.");
    return;
  }

  if (entry.persisted && entry.analysisId && isPersistentAnalysisHistoryAvailable()) {
    await activatePersistentAnalysisHistoryEntry(entry);
    return;
  }

  if (!Array.isArray(entry.artifacts) || !entry.artifacts.length) {
    log("[error] Réouverture de l'analyse impossible : aucun export mémorisé.");
    return;
  }

  if (entry.analysisKind === "specificites") {
    try {
      afficherSpecificitesHistoriques(entry, entry.artifacts);
      renderAnalysisHistory();
    } catch (erreur) {
      log(`[error] Réouverture des spécificités du mot impossible : ${erreur?.message || String(erreur)}`);
    }
    return;
  }

  appState.activeAnalysisHistoryId = entry.id;
  if (entry.analysisKind !== "structural") {
    appState.outputDir = entry.outputDir || null;
  }

  const virtualFiles = entry.artifacts.map((artifact) =>
    createVirtualFileFromArtifact(artifact, entry.folderName || entry.jobId || entry.id)
  );

  if (entry.navigationTarget === "multimodale") {
    log("[error] Cet historique provient de l'ancien module multimodal, retiré de cette version d'IRaMuTeQ-lab.");
    renderAnalysisHistory();
    return;
  }

  if (entry.navigationTarget === "suivi_longitudinal") {
    log("[error] Cet historique provient de l'ancien module de trajectoire longitudinale, retire de cette version d'IRaMuTeQ-lab.");
    renderAnalysisHistory();
    return;
  }

  await handleExportsFolderSelection(virtualFiles, entry.navigationTarget || "resultats_chd");
  if (entry.analysisKind === "chd") {
    restaurerSourceSimilitudesDepuisChdHistorique(
      entry, entry.artifacts, entry.sourcePreparationConfig || null
    );
  } else {
    appState.historySimiSource = null;
    const information = document.getElementById("simiHistoriqueSourceInfo");
    if (information) {
      information.textContent = "Sélectionnez une CHD dans « Mes analyses » " +
        "pour utiliser son corpus et ses termes dans les similitudes.";
    }
  }
  if (entry.analysisKind !== "structural") {
    renderAnalysisSummary(entry.summary || null);
    renderZipfChart(entry.summary || null);
  }

  void refreshTicketSidebarStatus();
  log(`[info] Résultats rechargés : ${getAnalysisHistoryLabel(entry)}.`);
  renderAnalysisHistory();
}

function getMultimodalScriptNameForHistoryKind(analysisKind) {
  if (analysisKind === "multimodal_audio") return "audio.py";
  if (analysisKind === "multimodal_mouvements") return "mouvements.py";
  if (analysisKind === "multimodal_alignement") return "alignement.py";
  if (analysisKind === "multimodal_noeuds") return "noeuds.py";
  return "";
}

function getMultimodalSubtabForHistoryKind(analysisKind) {
  if (analysisKind === "multimodal_audio") return "multimodale_audio";
  if (analysisKind === "multimodal_mouvements") return "multimodale_mouvements";
  if (analysisKind === "multimodal_alignement") return "multimodale_alignement";
  if (analysisKind === "multimodal_noeuds") return "multimodale_noeuds";
  return "multimodale_sources";
}

function getMultimodalHistoryKind(scriptName) {
  if (scriptName === "audio.py") return "multimodal_audio";
  if (scriptName === "mouvements.py") return "multimodal_mouvements";
  if (scriptName === "alignement.py") return "multimodal_alignement";
  if (scriptName === "noeuds.py") return "multimodal_noeuds";
  return "multimodal_audio";
}

function getAnalysisHistoryCorpusName(entry) {
  return String(entry?.corpusName || "").trim() || "Corpus sans nom";
}

function getAnalysisHistoryCorpusKey(corpusName) {
  return String(corpusName || "Corpus sans nom").trim().toLocaleLowerCase("fr-FR");
}

function groupAnalysisHistoryByCorpus(entries) {
  const groups = new Map();
  entries.forEach((entry) => {
    const corpusName = getAnalysisHistoryCorpusName(entry);
    const key = getAnalysisHistoryCorpusKey(corpusName);
    if (!groups.has(key)) {
      groups.set(key, { key, corpusName, entries: [] });
    }
    groups.get(key).entries.push(entry);
  });
  return Array.from(groups.values());
}

function createAnalysisHistoryItem(entry) {
  const item = document.createElement("div");
  item.className = `analysis-history-item${entry.id === appState.activeAnalysisHistoryId ? " is-active" : ""}`;

  const mainButton = document.createElement("button");
  mainButton.type = "button";
  mainButton.className = "analysis-history-item-main";

  const documentIcon = document.createElement("span");
  documentIcon.className = "analysis-history-document-icon";
  documentIcon.setAttribute("aria-hidden", "true");

  const content = document.createElement("span");
  content.className = "analysis-history-item-content";

  const title = document.createElement("span");
  title.className = "analysis-history-item-title";
  title.textContent = getAnalysisHistoryLabel(entry);

  const meta = document.createElement("span");
  meta.className = "analysis-history-item-meta";
  meta.textContent = getAnalysisHistoryMeta(entry);

  content.appendChild(title);
  if (meta.textContent) content.appendChild(meta);
  mainButton.appendChild(documentIcon);
  mainButton.appendChild(content);
  mainButton.addEventListener("click", () => {
    void activateAnalysisHistoryEntry(entry.id);
  });

  const actions = document.createElement("div");
  actions.className = "analysis-history-actions";

  if (!entry.persisted || (entry.completed && entry.success)) {
    const downloadButton = document.createElement("button");
    downloadButton.type = "button";
    downloadButton.className = "secondary-button analysis-history-download";
    downloadButton.textContent = "Télécharger";
    downloadButton.addEventListener("click", () => {
      if (entry.persisted && entry.analysisId) {
        void downloadPersistentAnalysisArchive(entry, downloadButton);
        return;
      }
      void downloadResultsArchive({
        outputDir: entry.outputDir,
        entryCount: Array.isArray(entry.artifacts) ? entry.artifacts.length : 0,
        archiveBaseName: getAnalysisHistoryArchiveBaseName(entry),
        pendingButton: downloadButton
      });
    });
    actions.appendChild(downloadButton);
  }

  if (entry.persisted && entry.completed) {
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "analysis-history-delete";
    deleteButton.textContent = "Supprimer";
    deleteButton.addEventListener("click", () => {
      void deletePersistentAnalysisEntry(entry).catch((error) => {
        setSidebarRuntimeStatus("Suppression impossible.", "error");
        log(`[error] Suppression de l'analyse impossible : ${error?.message || String(error)}`);
      });
    });
    actions.appendChild(deleteButton);
  }

  item.appendChild(mainButton);
  if (actions.childElementCount) item.appendChild(actions);
  return item;
}

function renderAnalysisHistory() {
  updateAnalysisHistoryPurgeButton();
  if (!analysisHistory) return;

  const existingFolders = new Set(
    Array.from(analysisHistory.querySelectorAll(".analysis-history-folder"))
      .map((folder) => String(folder.dataset.corpusKey || ""))
      .filter(Boolean)
  );
  const expandedFolders = new Set(
    Array.from(analysisHistory.querySelectorAll(".analysis-history-folder[open]"))
      .map((folder) => String(folder.dataset.corpusKey || ""))
      .filter(Boolean)
  );
  analysisHistory.innerHTML = "";

  if (!Array.isArray(appState.analysisHistory) || !appState.analysisHistory.length) {
    const empty = document.createElement("p");
    empty.className = "muted analysis-history-empty";
    const retentionDays = Number(appState.analysisHistoryRetentionDays) || 30;
    empty.textContent = `Vos analyses apparaîtront ici et resteront disponibles après reconnexion pendant ${retentionDays} jours.`;
    analysisHistory.appendChild(empty);
    return;
  }

  groupAnalysisHistoryByCorpus(appState.analysisHistory).forEach((group) => {
    const folder = document.createElement("details");
    folder.className = "analysis-history-folder";
    folder.dataset.corpusKey = group.key;
    folder.open = !existingFolders.has(group.key) || expandedFolders.has(group.key);

    const summary = document.createElement("summary");
    summary.className = "analysis-history-folder-summary";

    const folderIcon = document.createElement("span");
    folderIcon.className = "analysis-history-folder-icon";
    folderIcon.setAttribute("aria-hidden", "true");

    const corpusName = document.createElement("span");
    corpusName.className = "analysis-history-folder-name";
    corpusName.textContent = group.corpusName;

    const count = document.createElement("span");
    count.className = "analysis-history-folder-count";
    count.textContent = group.entries.length === 1 ? "1 analyse" : `${group.entries.length} analyses`;

    summary.appendChild(folderIcon);
    summary.appendChild(corpusName);
    summary.appendChild(count);

    const entries = document.createElement("div");
    entries.className = "analysis-history-folder-entries";
    group.entries.forEach((entry) => {
      entries.appendChild(createAnalysisHistoryItem(entry));
    });

    folder.appendChild(summary);
    folder.appendChild(entries);
    analysisHistory.appendChild(folder);
  });
}

function rememberAnalysisHistoryEntry(entry, { activer = true } = {}) {
  const persisted = Boolean(entry?.persisted || entry?.analysisId);
  if (!entry || (!persisted && (!Array.isArray(entry.artifacts) || !entry.artifacts.length))) {
    return;
  }

  const normalizedEntry = {
    id: entry.id || entry.analysisId || entry.jobId || `${entry.analysisKind || "chd"}-${Date.now()}`,
    analysisId: entry.analysisId || (persisted ? entry.id : null),
    persisted,
    jobId: entry.jobId || null,
    analysisKind: entry.analysisKind || "chd",
    createdAt: entry.createdAt || new Date().toISOString(),
    updatedAt: entry.updatedAt || "",
    expiresAt: entry.expiresAt || "",
    corpusName: entry.corpusName || appState.corpusFileName || "",
    folderName: entry.folderName || entry.jobId || "exports",
    outputDir: entry.outputDir || null,
    navigationTarget: entry.navigationTarget || "resultats_chd",
    status: entry.status || (persisted ? "running" : "completed"),
    completed: persisted ? Boolean(entry.completed) : true,
    success: typeof entry.success === "boolean" ? entry.success : (persisted ? null : true),
    message: entry.message || "",
    summary: entry.summary || null,
    logs: Array.isArray(entry.logs) ? entry.logs : [],
    artifactCount: Number(entry.artifactCount) || (Array.isArray(entry.artifacts) ? entry.artifacts.length : 0),
    artifacts: Array.isArray(entry.artifacts) ? entry.artifacts : []
  };

  appState.analysisHistory = [
    normalizedEntry,
    ...appState.analysisHistory.filter((item) => item.id !== normalizedEntry.id)
  ];
  if (activer) appState.activeAnalysisHistoryId = normalizedEntry.id;
  renderAnalysisHistory();
}

function normalizeRuntimeCorpusName(value) {
  const rawValue = String(value || "").trim();
  if (!rawValue) return "";
  const parts = rawValue.split(/[\\/]/);
  return String(parts[parts.length - 1] || "").trim();
}

function readPersistedRunningAnalysis() {
  try {
    const raw = window.localStorage.getItem(RUNNING_ANALYSIS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;

    const jobId = String(parsed.jobId || "").trim();
    if (!jobId) return null;

    return {
      jobId,
      corpusName: normalizeRuntimeCorpusName(parsed.corpusName),
      analysisKind: String(parsed.analysisKind || "chd").trim() || "chd",
      analysisId: String(parsed.analysisId || "").trim(),
      ticketId: String(parsed.ticketId || "").trim(),
      createdAt: String(parsed.createdAt || "").trim()
    };
  } catch (_error) {
    return null;
  }
}

function persistRunningAnalysis(entry) {
  const jobId = String(entry?.jobId || "").trim();
  if (!jobId) return;

  try {
    window.localStorage.setItem(
      RUNNING_ANALYSIS_STORAGE_KEY,
      JSON.stringify({
        jobId,
        corpusName: normalizeRuntimeCorpusName(entry?.corpusName),
        analysisKind: String(entry?.analysisKind || "chd").trim() || "chd",
        analysisId: String(entry?.analysisId || "").trim(),
        ticketId: String(entry?.ticketId || "").trim(),
        createdAt: String(entry?.createdAt || new Date().toISOString()).trim()
      })
    );
  } catch (_error) {
    // Ignore localStorage write errors and keep the analysis running.
  }
}

function restorePersistedTicketReference() {
  const ticketId = readStoredTicketReference()
    || normalizeTicketReference(readPersistedRunningAnalysis()?.ticketId);
  if (!ticketId || latestTicketSnapshot.ticket_id) return;
  latestTicketSnapshot.ticket_id = ticketId;
  latestTicketSnapshot.ticketId = ticketId;
  window.__APP_TICKET_CURRENT_ID__ = ticketId;
  persistTicketReference(ticketId);
}

function clearPersistedRunningAnalysis(expectedJobId = "") {
  try {
    const persisted = readPersistedRunningAnalysis();
    if (!persisted) return;

    const normalizedExpectedJobId = String(expectedJobId || "").trim();
    if (normalizedExpectedJobId && persisted.jobId !== normalizedExpectedJobId) {
      return;
    }

    window.localStorage.removeItem(RUNNING_ANALYSIS_STORAGE_KEY);
  } catch (_error) {
    // Ignore localStorage cleanup errors.
  }
}

function extractRunningAnalysisJobId(error) {
  const message = String(error?.message || error || "").trim();
  if (!message) return "";
  const match = message.match(/\bjob\s+([A-Za-z0-9_-]+)/i);
  return match ? String(match[1] || "").trim() : "";
}

function getResumableRunningAnalysis(jobId, corpusName) {
  const persisted = readPersistedRunningAnalysis();
  if (!persisted) return null;

  const normalizedJobId = String(jobId || "").trim();
  if (!normalizedJobId || persisted.jobId !== normalizedJobId) {
    return null;
  }

  const normalizedRequestedCorpus = normalizeRuntimeCorpusName(corpusName);
  if (
    normalizedRequestedCorpus &&
    persisted.corpusName &&
    persisted.corpusName !== normalizedRequestedCorpus
  ) {
    return null;
  }

  return persisted;
}

function splitCsvValues(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeStarredVariableName(value) {
  return String(value || "")
    .trim()
    .replace(/^\*/, "")
    .trim();
}

function getScopedSourceElement(scope, sourceId) {
  if (!scope) return null;
  return (
    scope.querySelector?.(`#${sourceId}`) ||
    scope.querySelector?.(`[data-source-id='${sourceId}']`) ||
    null
  );
}

function sortStarredModalities(values, order = "asc") {
  const uniqueValues = [...new Set((values || []).map((value) => String(value || "").trim()).filter(Boolean))];
  if (!uniqueValues.length) return [];

  const numericValues = uniqueValues.map((value) => Number(value));
  let sortedValues = [];
  if (numericValues.every((value) => Number.isFinite(value))) {
    sortedValues = [...uniqueValues].sort((left, right) => Number(left) - Number(right) || left.localeCompare(right));
  } else {
    const parsedDates = uniqueValues.map((value) => Date.parse(value));
    if (parsedDates.every((value) => Number.isFinite(value))) {
      sortedValues = [...uniqueValues].sort((left, right) => Date.parse(left) - Date.parse(right) || left.localeCompare(right));
    } else {
      sortedValues = [...uniqueValues].sort((left, right) =>
        left.localeCompare(right, undefined, { sensitivity: "base", numeric: true })
      );
    }
  }

  return order === "desc" ? sortedValues.reverse() : sortedValues;
}

function parseStarredToken(token) {
  const normalized = normalizeStarredVariableName(token);
  if (!normalized) return null;

  const separatorIndex = normalized.indexOf("_");
  if (separatorIndex === -1) {
    return {
      variable: normalized,
      value: "1"
    };
  }

  const variable = normalized.slice(0, separatorIndex).trim();
  const value = normalized.slice(separatorIndex + 1).trim() || "1";
  if (!variable) return null;
  return { variable, value };
}

function extractStarredMetadataFromCorpusText(text) {
  const variables = new Map();
  const modalitiesByVariable = new Map();
  const docs = [];
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const tokenPattern = /\*([A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9_-]*)/g;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("****")) return;

    const docEntry = { index: docs.length + 1, variables: {} };
    const matches = [...trimmed.matchAll(tokenPattern)].map((match) => `*${match[1]}`);
    matches.forEach((token) => {
      const parsed = parseStarredToken(token);
      if (!parsed) return;
      const variableName = parsed.variable;
      const key = variableName.toLowerCase();
      if (!variables.has(key)) {
        variables.set(key, variableName);
      }
      if (!modalitiesByVariable.has(key)) {
        modalitiesByVariable.set(key, new Set());
      }
      modalitiesByVariable.get(key).add(parsed.value);
      if (!docEntry.variables[key]) {
        docEntry.variables[key] = parsed.value;
      }
    });
    docs.push(docEntry);
  });

  const sortedVariables = [...variables.values()].sort((left, right) =>
    left.localeCompare(right, undefined, { sensitivity: "base" })
  );
  const normalizedModalities = {};
  modalitiesByVariable.forEach((values, key) => {
    normalizedModalities[key] = sortStarredModalities([...values]);
  });

  return {
    variables: sortedVariables,
    modalitiesByVariable: normalizedModalities,
    docs
  };
}

function extractStarredVariablesFromCorpusText(text) {
  return extractStarredMetadataFromCorpusText(text).variables;
}

function renderAfcStarredVariablesPicker(card, options = {}) {
  if (!card) return;

  const { resetSelection = false } = options;
  const hiddenInput = card.querySelector("[data-afc-starred-selected-input]");
  const select = card.querySelector("[data-afc-starred-available-select]");
  const list = card.querySelector("[data-afc-starred-selected-list]");
  if (!hiddenInput || !select || !list) return;

  const available = [...appState.afcStarredVariablesChoices];
  const allowedMap = new Map(available.map((value) => [value.toLowerCase(), value]));
  const currentSelection = splitCsvValues(hiddenInput.value)
    .map((value) => normalizeStarredVariableName(value))
    .filter(Boolean);

  let selected = currentSelection
    .map((value) => allowedMap.get(value.toLowerCase()) || null)
    .filter(Boolean);

  if (resetSelection) {
    selected = [...available];
  } else if (!selected.length && available.length) {
    selected = [...available];
  }

  hiddenInput.value = [...new Set(selected)].join(", ");

  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choisir une variable";
  select.appendChild(placeholder);

  available
    .filter((value) => !selected.some((selectedValue) => selectedValue.toLowerCase() === value.toLowerCase()))
    .forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });

  list.innerHTML = "";
  list.hidden = false;
  if (!available.length) {
    list.appendChild(createEmptyState("Aucune variable étoilée détectée dans le corpus."));
    hiddenInput.value = "";
    return;
  }

  if (!selected.length) {
    list.hidden = true;
    return;
  }

  selected.forEach((value) => {
    const chip = document.createElement("div");
    chip.className = "chip-item";

    const label = document.createElement("span");
    label.className = "chip-item-label";
    label.textContent = value;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "chip-item-remove";
    removeButton.setAttribute("aria-label", `Retirer ${value}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
      hiddenInput.value = selected.filter((item) => item.toLowerCase() !== value.toLowerCase()).join(", ");
      renderAfcStarredVariablesPicker(card);
    });

    chip.appendChild(label);
    chip.appendChild(removeButton);
    list.appendChild(chip);
  });
}

function renderAfcStarredVariablesPickers(scope = document, options = {}) {
  scope
    .querySelectorAll("[data-afc-starred-variables-card]")
    .forEach((card) => renderAfcStarredVariablesPicker(card, options));
}

function getSelectedMultiSelectValues(select) {
  if (!(select instanceof HTMLSelectElement)) return [];
  return Array.from(select.selectedOptions).map((option) => option.value).filter(Boolean);
}

const SUIVI_TRAJECTOIRE_PRIORITY = ["seance", "date", "mois", "annee", "phase", "temps"];
const SUIVI_FILTRE_PRIORITY = ["journal", "source", "locuteur", "patient", "service"];

function sortSuiviVariables(values, priorities = []) {
  const priorityMap = new Map(
    priorities.map((value, index) => [String(value || "").trim().toLowerCase(), index])
  );

  return [...values].sort((left, right) => {
    const leftNormalized = normalizeStarredVariableName(left).toLowerCase();
    const rightNormalized = normalizeStarredVariableName(right).toLowerCase();
    const leftPriority = priorityMap.has(leftNormalized) ? priorityMap.get(leftNormalized) : Number.POSITIVE_INFINITY;
    const rightPriority = priorityMap.has(rightNormalized) ? priorityMap.get(rightNormalized) : Number.POSITIVE_INFINITY;

    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }

    return String(left).localeCompare(String(right), undefined, {
      sensitivity: "base",
      numeric: true
    });
  });
}

function resolveSuiviVariableName(scope = document) {
  const explicitValue = normalizeStarredVariableName(getScopedSourceElement(scope, "suiviVariable")?.value || "");
  const available = sortSuiviVariables(appState.afcStarredVariablesChoices, SUIVI_TRAJECTOIRE_PRIORITY)
    .map((value) => normalizeStarredVariableName(value))
    .filter(Boolean);

  if (!available.length) return "";

  const availableMap = new Map(available.map((value) => [value.toLowerCase(), value]));
  if (explicitValue) {
    return availableMap.get(explicitValue.toLowerCase()) || explicitValue;
  }

  const priorities = SUIVI_TRAJECTOIRE_PRIORITY;
  for (const candidate of priorities) {
    const matched = availableMap.get(candidate);
    if (matched) return matched;
  }

  return available[0] || "";
}

function getStoredModalitiesForVariable(variableName) {
  const normalizedName = normalizeStarredVariableName(variableName).toLowerCase();
  if (!normalizedName) return [];
  return appState.corpusStarredModalitiesByVariable[normalizedName] || [];
}

function getStoredModalitiesWithCountsForVariable(variableName) {
  const normalizedName = normalizeStarredVariableName(variableName).toLowerCase();
  if (!normalizedName) return [];

  if (!Array.isArray(appState.corpusStarredDocs) || !appState.corpusStarredDocs.length) {
    return getStoredModalitiesForVariable(variableName).map((value) => ({
      value,
      count: null
    }));
  }

  const counts = new Map();
  appState.corpusStarredDocs.forEach((doc) => {
    const value = String(doc.variables?.[normalizedName] || "").trim();
    if (!value) return;
    counts.set(value, (counts.get(value) || 0) + 1);
  });

  return sortStarredModalities([...counts.keys()]).map((value) => ({
    value,
    count: counts.get(value) || 0
  }));
}

function getSuiviAvailableUnits(scope = document) {
  const variableName = resolveSuiviVariableName(scope);
  if (!variableName) return [];

  const chronologyOrder = String(getScopedSourceElement(scope, "suiviChronologyOrder")?.value || "asc").trim() || "asc";
  const filterVariableName = normalizeStarredVariableName(getScopedSourceElement(scope, "suiviFilterVariable")?.value || "");
  const filterModality = String(getScopedSourceElement(scope, "suiviFilterModalite")?.value || "").trim();

  if (!Array.isArray(appState.corpusStarredDocs) || !appState.corpusStarredDocs.length) {
    return sortStarredModalities(getStoredModalitiesForVariable(variableName), chronologyOrder);
  }

  let docs = [...appState.corpusStarredDocs];
  if (filterVariableName && filterModality) {
    docs = docs.filter((doc) => String(doc.variables?.[filterVariableName.toLowerCase()] || "").trim() === filterModality);
  }

  const units = docs
    .map((doc) => String(doc.variables?.[variableName.toLowerCase()] || "").trim())
    .filter(Boolean);

  return sortStarredModalities(units, chronologyOrder);
}

function getSuiviEffectivePreprocessingLabel(scope = document) {
  const globalUseLemmas = Boolean(document.getElementById("useLemmas")?.checked);
  return globalUseLemmas ? "lemmes" : "formes";
}

function getSuiviAnalysisLayer(scope = document) {
  const value = String(getScopedSourceElement(scope, "suiviAnalysisLayer")?.value || "lexicale_brute").trim();
  return value === "emotionnelle" ? "emotionnelle" : "lexicale_brute";
}

function getSuiviEmotionLexicon(scope = document) {
  const value = String(getScopedSourceElement(scope, "suiviEmotionLexicon")?.value || "feel").trim().toLowerCase();
  return value === "nrc" ? "nrc" : "feel";
}

function getMeaningfulSuiviNote(note) {
  const text = String(note || "").trim();
  if (!text) return "";
  if (/^analyse longitudinale disponible\.?$/i.test(text)) return "";
  return text;
}

function applySuiviPresentation() {
  const layer = String(appState.suiviPresentation?.layer || "lexicale_brute").trim();
  const emotionLexicon = String(appState.suiviPresentation?.emotionLexicon || "").trim().toUpperCase();
  const isEmotion = layer === "emotionnelle";
  const hasEmotionProfiles = Boolean(appState.suiviPresentation?.hasEmotionProfiles);
  const hasValenceProfiles = Boolean(appState.suiviPresentation?.hasValenceProfiles);
  const note = getMeaningfulSuiviNote(appState.suiviPresentation?.note);

  if (suiviModeNotice) {
    suiviModeNotice.innerHTML = isEmotion
      ? `Couche active : <strong>trajectoire émotionnelle</strong>. La divergence compare ici des distributions d'émotions reconnues par ${escapeHtml(emotionLexicon || "FEEL/NRC")}.${note ? ` <strong>Note :</strong> ${escapeHtml(note)}` : ""}`
      : `Couche active : <strong>trajectoire lexicale brute</strong>. La divergence compare directement les distributions de mots ou de lemmes après prétraitement.`;
  }

  if (suiviEmotionProfilesTabBtn) {
    suiviEmotionProfilesTabBtn.textContent = isEmotion ? "Profils émotionnels" : "Profils émotionnels";
  }

  if (suiviEmotionProfilesTitle) {
    suiviEmotionProfilesTitle.textContent = isEmotion
      ? `Profils émotionnels${emotionLexicon ? ` · ${emotionLexicon}` : ""}`
      : "Profils émotionnels";
  }
  if (suiviEmotionProfilesHelp) {
    suiviEmotionProfilesHelp.textContent = isEmotion
      ? "Chaque entretien est résumé par une distribution d'émotions. Cette vue aide à voir quelles émotions dominent, se diversifient ou se resserrent dans le temps."
      : "Disponible uniquement pour la trajectoire émotionnelle. En mode lexical brut, la trajectoire reste centrée sur les mots, les contributions et les concordanciers.";
  }
  if (suiviValenceProfilesTitle) {
    suiviValenceProfilesTitle.textContent = "Résumé de valence positive / négative";
  }
  if (suiviValenceProfilesHelp) {
    suiviValenceProfilesHelp.textContent = isEmotion
      ? hasValenceProfiles
        ? "Ce résumé secondaire agrège les émotions en valence positive et négative lorsque le lexique émotionnel le permet."
        : "Le lexique émotionnel courant ne fournit pas ici de résumé de valence suffisamment exploitable."
      : "Disponible uniquement pour la trajectoire émotionnelle.";
  }
}

function extractSuiviPresentationFromMeta(parsed) {
  const mapping = new Map();
  rowsFromParsedCsv(parsed).forEach((row) => {
    const key = String(row.Indicateur || "").trim();
    const value = String(row.Valeur || "").trim();
    if (key) mapping.set(key, value);
  });

  const layerValue = (mapping.get("Couche d'analyse") || "").toLowerCase();
  const layer = layerValue.includes("emotion") ? "emotionnelle" : "lexicale_brute";

  appState.suiviPresentation = {
    layer,
    emotionLexicon: String(mapping.get("Lexique émotionnel") || "").trim(),
    hasEmotionProfiles: layer === "emotionnelle",
    hasValenceProfiles: false,
    note: String(mapping.get("Note") || "").trim()
  };
  applySuiviPresentation();
}

function buildSuiviMorphoSummaryText() {
  const morphoActive = Boolean(document.getElementById("morphoFilter")?.checked);
  if (!morphoActive) {
    return "Inactif.";
  }

  const dictionarySelection = resolveDictionarySelection(document);
  const categories = splitCsvValues(
    document.getElementById(dictionarySelection.isSpacy ? "posKeepSpacy" : "posKeep")?.value || ""
  );
  const excludeEtre = Boolean(document.getElementById("excludeEtre")?.checked);
  const excludeAvoir = Boolean(document.getElementById("excludeAvoir")?.checked);
  const forceVerSup = Boolean(document.getElementById("forceVerSup")?.checked);
  const keepUnknownForms = Boolean(document.getElementById("keepUnknownForms")?.checked);
  const parts = ["Actif"];
  parts.push(
    categories.length
      ? `catégories : ${categories.join(", ")}`
      : "aucune catégorie c_morpho sélectionnée"
  );
  parts.push(`« être » → AUX : ${excludeEtre ? "oui" : "non"}`);
  parts.push(`« avoir » → AUX : ${excludeAvoir ? "oui" : "non"}`);
  parts.push(`8 verbes VER_SUP : ${forceVerSup ? "oui" : "non"}`);
  parts.push(`formes hors lexique : ${keepUnknownForms ? "oui" : "non"}`);
  return parts.join(" · ");
}

function updateSuiviSummary(scope = document) {
  const resolvedVariable = resolveSuiviVariableName(scope);
  const filterVariableName = normalizeStarredVariableName(getScopedSourceElement(scope, "suiviFilterVariable")?.value || "");
  const filterModality = String(getScopedSourceElement(scope, "suiviFilterModalite")?.value || "").trim();
  const interviewsSelect = getScopedSourceElement(scope, "suiviInterviewsSelect");
  const selectedUnits = getSelectedMultiSelectValues(interviewsSelect);
  const availableUnits = getSuiviAvailableUnits(scope);
  const chronologyOrder = String(getScopedSourceElement(scope, "suiviChronologyOrder")?.value || "asc").trim() || "asc";
  const dictionarySource = String(document.getElementById("dictionarySource")?.value || "lexique_fr").trim() || "lexique_fr";
  const previewUnits = selectedUnits.slice(0, 4);

  if (suiviSummaryCorpus) {
    suiviSummaryCorpus.textContent = appState.corpusFileName || "Aucun corpus chargé.";
  }
  if (suiviCorpusDisplay) {
    suiviCorpusDisplay.textContent = appState.corpusFileName || "Aucun corpus chargé.";
  }
  if (suiviSummaryVariable) {
    suiviSummaryVariable.textContent = resolvedVariable ? `*${resolvedVariable}` : "Détection automatique.";
  }
  if (suiviSummaryFilter) {
    suiviSummaryFilter.textContent = filterVariableName && filterModality
      ? `*${filterVariableName} = ${filterModality}`
      : "Aucun filtre.";
  }
  if (suiviSummaryUnits) {
    if (!availableUnits.length) {
      suiviSummaryUnits.textContent = "Aucun entretien disponible.";
    } else {
      const suffix = previewUnits.length
        ? ` (${previewUnits.join(", ")}${selectedUnits.length > previewUnits.length ? ", ..." : ""})`
        : "";
      suiviSummaryUnits.textContent = `${selectedUnits.length} entretien(s) sélectionné(s) sur ${availableUnits.length}${suffix}`;
    }
  }
  if (suiviSummaryOrder) {
    suiviSummaryOrder.textContent = chronologyOrder === "desc" ? "Décroissant." : "Croissant.";
  }
  if (suiviSummaryPreprocessing) {
    suiviSummaryPreprocessing.textContent = `${dictionarySource} · ${getSuiviEffectivePreprocessingLabel(scope)}`;
  }
  if (suiviSummaryMorpho) {
    suiviSummaryMorpho.textContent = buildSuiviMorphoSummaryText();
  }
}

function renderSuiviControls(scope = document, options = {}) {
  const { resetSelection = false } = options;
  const variableSelect = getScopedSourceElement(scope, "suiviVariable");
  const filterVariableSelect = getScopedSourceElement(scope, "suiviFilterVariable");
  const filterModalitySelect = getScopedSourceElement(scope, "suiviFilterModalite");
  const interviewsSelect = getScopedSourceElement(scope, "suiviInterviewsSelect");
  const chronologyOrderSelect = getScopedSourceElement(scope, "suiviChronologyOrder");
  const corpusDisplay = getScopedSourceElement(scope, "suiviCorpusDisplay");
  const analysisLayerSelect = getScopedSourceElement(scope, "suiviAnalysisLayer");
  const emotionLexiconSelect = getScopedSourceElement(scope, "suiviEmotionLexicon");
  const lexicalUnitSelect = getScopedSourceElement(scope, "suiviLexicalUnit");
  const lexicalUnitHelp = getScopedSourceElement(scope, "suiviLexicalUnitHelp");

  if (!(variableSelect instanceof HTMLSelectElement)) return;
  const isEmotionLayer = getSuiviAnalysisLayer(scope) === "emotionnelle";

  if (emotionLexiconSelect instanceof HTMLSelectElement) {
    emotionLexiconSelect.disabled = !isEmotionLayer;
  }
  if (lexicalUnitSelect instanceof HTMLSelectElement) {
    lexicalUnitSelect.disabled = isEmotionLayer;
    if (isEmotionLayer) {
      lexicalUnitSelect.value = "unigramme";
    }
  }
  if (lexicalUnitHelp) {
    lexicalUnitHelp.textContent = isEmotionLayer
      ? "En trajectoire émotionnelle, le calcul repose sur les mots/lemmes simples. Les bigrammes sont donc désactivés."
      : "Les bigrammes sont utiles pour la trajectoire lexicale brute. La trajectoire émotionnelle repose sur les mots/lemmes simples.";
  }
  if (analysisLayerSelect instanceof HTMLSelectElement) {
    analysisLayerSelect.title = isEmotionLayer
      ? "Mode émotionnel : distribution d'émotions reconnues par un lexique FEEL ou NRC."
      : "Mode lexical brut : distribution directe des mots ou lemmes.";
  }
  if (scope === document && suiviModeNotice) {
    const emotionLexicon = getSuiviEmotionLexicon(scope).toUpperCase();
    suiviModeNotice.innerHTML = isEmotionLayer
      ? `Couche sélectionnée : <strong>trajectoire émotionnelle</strong>. La divergence portera sur des distributions d'émotions reconnues par ${escapeHtml(emotionLexicon)}.`
      : `Couche sélectionnée : <strong>trajectoire lexicale brute</strong>. La divergence portera directement sur les distributions de mots ou de lemmes.`;
  }

  const available = sortSuiviVariables(appState.afcStarredVariablesChoices, SUIVI_TRAJECTOIRE_PRIORITY);
  const current = normalizeStarredVariableName(variableSelect.value);
  const normalizedAvailable = new Map(available.map((value) => [value.toLowerCase(), value]));
  const preserved = current ? normalizedAvailable.get(current.toLowerCase()) || "" : "";

  variableSelect.innerHTML = "";

  const autoOption = document.createElement("option");
  autoOption.value = "";
  autoOption.textContent = "Détection auto (priorité : *seance, *date, *mois, *annee, *phase)";
  variableSelect.appendChild(autoOption);

  available.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    variableSelect.appendChild(option);
  });

  variableSelect.value = preserved;
  const resolvedVariable = resolveSuiviVariableName(scope);

  if (corpusDisplay) {
    if (!appState.corpusFileName) {
      corpusDisplay.textContent = "Aucun corpus chargé.";
    } else if (resolvedVariable) {
      corpusDisplay.textContent = `${appState.corpusFileName} · variable retenue : *${resolvedVariable}`;
    } else {
      corpusDisplay.textContent = appState.corpusFileName;
    }
  }

  if (filterVariableSelect instanceof HTMLSelectElement) {
    const currentFilterVariable = normalizeStarredVariableName(filterVariableSelect.value);
    const preservedFilterVariable = currentFilterVariable
      ? normalizedAvailable.get(currentFilterVariable.toLowerCase()) || ""
      : "";
    const availableFilterVariables = sortSuiviVariables(available, SUIVI_FILTRE_PRIORITY);

    filterVariableSelect.innerHTML = "";
    const emptyFilterOption = document.createElement("option");
    emptyFilterOption.value = "";
    emptyFilterOption.textContent = "Aucun filtre";
    filterVariableSelect.appendChild(emptyFilterOption);

    availableFilterVariables.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      filterVariableSelect.appendChild(option);
    });

    filterVariableSelect.value = preservedFilterVariable;
  }

  if (filterModalitySelect instanceof HTMLSelectElement) {
    const selectedFilterVariable = normalizeStarredVariableName(filterVariableSelect?.value || "");
    const availableModalities = getStoredModalitiesWithCountsForVariable(selectedFilterVariable);
    const currentFilterModality = String(filterModalitySelect.value || "").trim();
    const preservedFilterModality = availableModalities.some(({ value }) => value === currentFilterModality)
      ? currentFilterModality
      : "";

    filterModalitySelect.innerHTML = "";
    const allModalitiesOption = document.createElement("option");
    allModalitiesOption.value = "";
    allModalitiesOption.textContent = selectedFilterVariable
      ? `Toutes les modalités de *${selectedFilterVariable}`
      : "Tous les sous-corpus";
    filterModalitySelect.appendChild(allModalitiesOption);

    availableModalities.forEach(({ value, count }) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = Number.isFinite(count) ? `${value} (${count})` : value;
      filterModalitySelect.appendChild(option);
    });

    filterModalitySelect.value = preservedFilterModality;
    filterModalitySelect.disabled = !availableModalities.length;
  }

  if (interviewsSelect instanceof HTMLSelectElement) {
    const selectedBefore = getSelectedMultiSelectValues(interviewsSelect);
    const availableUnits = getSuiviAvailableUnits(scope);
    const preservedUnits = resetSelection
      ? [...availableUnits]
      : selectedBefore.filter((value) => availableUnits.includes(value));
    const finalSelection = preservedUnits.length ? preservedUnits : [...availableUnits];

    interviewsSelect.innerHTML = "";
    availableUnits.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      option.selected = finalSelection.includes(value);
      interviewsSelect.appendChild(option);
    });

    interviewsSelect.disabled = !availableUnits.length;
  }

  if (chronologyOrderSelect instanceof HTMLSelectElement) {
    chronologyOrderSelect.disabled = !(interviewsSelect instanceof HTMLSelectElement) || interviewsSelect.options.length === 0;
  }

  if (scope === document) {
    updateSuiviSummary(scope);
  }
}

function renderSuiviVariableSelect(scope = document, options = {}) {
  renderSuiviControls(scope, options);
}

function resetSimiTermsState() {
  appState.simiTermsChoices = [];
  appState.simiTermsOrdered = [];
  appState.simiTermsLoading = false;
  appState.simiTermsError = null;
}

function syncSimiTermsChoicesFromChdStats(parsed) {
  resetSimiTermsState();

  if (!parsed || !Array.isArray(parsed.headers) || !Array.isArray(parsed.rows) || !parsed.rows.length) {
    return;
  }

  const termIndex = headerIndex(parsed.headers, ["terme", "forme"]);
  const frequencyIndex = headerIndex(parsed.headers, ["frequency", "occ_total", "occ_st", "eff_total"]);
  if (termIndex === -1 || frequencyIndex === -1) {
    return;
  }

  const termsMap = new Map();
  parsed.rows.forEach((row) => {
    const term = String(row[termIndex] || "").trim();
    if (!term || term.startsWith("*")) return;
    const frequency = Number.parseFloat(String(row[frequencyIndex] || "").replace(",", "."));
    const safeFrequency = Number.isFinite(frequency) ? frequency : 0;
    const existing = termsMap.get(term);
    if (!existing || safeFrequency > existing.frequency) {
      termsMap.set(term, {
        term,
        frequency: safeFrequency,
        label: `${term} (${Math.round(safeFrequency)})`
      });
    }
  });

  const choices = [...termsMap.values()].sort((left, right) => {
    if (right.frequency !== left.frequency) return right.frequency - left.frequency;
    return left.term.localeCompare(right.term, undefined, { sensitivity: "base" });
  });

  appState.simiTermsChoices = choices;
  appState.simiTermsOrdered = choices.map((choice) => choice.term);
}

function renderSimiTermsPicker(context, options = {}) {
  if (!context) return;
  const { resetSelection = false } = options;

  const hiddenInput = context.querySelector("[data-simi-terms-input]");
  const topTermsInput = context.querySelector("[data-simi-top-terms-input]");
  const meta = context.querySelector("[data-simi-terms-meta]");
  const list = context.querySelector("[data-simi-terms-list]");
  if (!hiddenInput || !topTermsInput || !meta || !list) return;

  list.innerHTML = "";

  const limit = Math.max(1, Number(topTermsInput.value) || 100);
  const choices = appState.simiTermsChoices.slice(0, limit);
  if (!choices.length) {
    meta.textContent = "Realisez d'abord une CHD pour alimenter les termes de similitudes.";
    list.appendChild(
      createEmptyState("Aucune CHD disponible. Lancez une CHD, puis revenez ici pour utiliser ses termes les plus fréquents.")
    );
    hiddenInput.value = "";
    return;
  }

  const currentSelection = splitCsvValues(hiddenInput.value);
  const allowedTerms = new Set(choices.map((choice) => choice.term));
  const selectedTerms = (resetSelection || !currentSelection.length
    ? choices.map((choice) => choice.term)
    : currentSelection).filter((term) => allowedTerms.has(term));

  hiddenInput.value = selectedTerms.join(", ");
  meta.textContent = `${selectedTerms.length} mot(s) retenu(s) sur ${choices.length} proposé(s) à partir des termes les plus fréquents de la CHD.`;

  if (!selectedTerms.length) {
    list.appendChild(createEmptyState("Aucun mot retenu. Le top des termes sera alors réappliqué par défaut."));
    return;
  }

  const choicesByTerm = new Map(choices.map((choice) => [choice.term, choice]));
  selectedTerms.forEach((term) => {
    const choice = choicesByTerm.get(term);
    if (!choice) return;

    const chip = document.createElement("div");
    chip.className = "selected-term-chip";

    const label = document.createElement("span");
    label.className = "selected-term-chip-label";
    label.textContent = choice.label;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "selected-term-chip-remove";
    removeButton.setAttribute("aria-label", `Exclure ${choice.term}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
      hiddenInput.value = selectedTerms.filter((item) => item !== term).join(", ");
      renderSimiTermsPicker(context);
    });

    chip.appendChild(label);
    chip.appendChild(removeButton);
    list.appendChild(chip);
  });
}

function renderSimiTermsPickers(scope = document, options = {}) {
  scope.querySelectorAll("[data-simi-config-card]").forEach((card) => renderSimiTermsPicker(card, options));
}

function getMorphoPickerSettings(card) {
  const scope = card?.closest("#chdConfigDialogContent") || document;
  const isSpacy = resolveDictionarySelection(scope).isSpacy;
  const isSupplementary = card?.dataset.morphoPickerRole === "supplementaire";
  const inputType = isSupplementary ? "supplementaire" : (isSpacy ? "spacy" : "iramuteq");
  const hiddenInput = card?.querySelector(`[data-morpho-selected-input="${inputType}"]`) || null;
  const categories = isSpacy && !isSupplementary ? SPACY_POS_CATEGORIES : IRAMUTEQ_MORPHO_CATEGORIES;
  return { categories, hiddenInput, isSpacy, isSupplementary, scope };
}

function renderMorphoPicker(card) {
  if (!card) return;
  const { categories, hiddenInput, isSpacy, isSupplementary } = getMorphoPickerSettings(card);
  if (isSupplementary) {
    // Les catégories c_morpho supplémentaires ne concernent pas les POS universels de spaCy.
    card.hidden = isSpacy;
    if (isSpacy) return;
  }
  const select = card.querySelector("[data-morpho-available-select]");
  const list = card.querySelector("[data-morpho-selected-list]");
  const label = card.querySelector("[data-morpho-picker-label]");
  const help = card.querySelector("[data-morpho-picker-help]");
  if (!hiddenInput || !select || !list) return;

  const selected = splitCsvValues(hiddenInput.value).map((value) => {
    const categorie = value.toUpperCase();
    return !isSpacy && categorie === "AUTRE_FORME" ? "NR" : categorie;
  });
  const uniqueSelected = isSpacy && !isSupplementary
    ? normalizeSpacyPosSelection(selected)
    : [...new Set(selected)].filter((value) => categories.includes(value));
  if (isSpacy && !isSupplementary && !uniqueSelected.length) uniqueSelected.push(...DEFAULT_SPACY_POS_SELECTION);
  hiddenInput.value = uniqueSelected.join(", ");

  if (label instanceof HTMLElement) {
    label.textContent = isSupplementary
      ? "Catégories c_morpho à conserver (variables supplémentaires)"
      : isSpacy
        ? "Catégories POS spaCy à conserver (variables actives)"
        : "Catégories c_morpho à conserver (variables actives)";
  }
  if (help instanceof HTMLElement) {
    help.textContent = isSupplementary
      ? "Catégories passives : projection sur les axes existants, sans participation à la CHD ni à la construction de l'AFC. Aucun nouveau calcul factoriel."
      : isSpacy
        ? "Catégories universelles lues directement dans token.pos_ par le modèle spaCy."
        : "Catégories actives utilisées pour construire la CHD et les axes factoriels. NR désigne les formes non reconnues par le lexique.";
  }

  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = isSupplementary
    ? "Choisir une catégorie supplémentaire"
    : isSpacy ? "Choisir un POS spaCy" : "Choisir une catégorie active";
  select.appendChild(placeholder);

  categories.filter((category) => !uniqueSelected.includes(category)).forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = !isSpacy && category === "NR" ? "NR (forme non reconnue)" : category;
    select.appendChild(option);
  });

  list.innerHTML = "";
  if (!uniqueSelected.length) {
    list.appendChild(createEmptyState("Aucune catégorie sélectionnée."));
    return;
  }

  uniqueSelected.forEach((category) => {
    const chip = document.createElement("div");
    chip.className = "chip-item";

    const label = document.createElement("span");
    label.className = "chip-item-label";
    label.textContent = !isSpacy && category === "NR" ? "NR (forme non reconnue)" : category;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "chip-item-remove";
    removeButton.setAttribute("aria-label", `Retirer ${category}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
      const scope = card.closest("#chdConfigDialogContent") || document;
      hiddenInput.value = uniqueSelected.filter((item) => item !== category).join(", ");

      // Comme dans IRaMuTeQ : une catégorie retirée des formes actives
      // passe parmi les formes supplémentaires, sans disparaître de l'AFC.
      // L'utilisateur peut ensuite l'exclure explicitement du second champ.
      if (!isSupplementary && !isSpacy && category !== "NR") {
        const entreeSupplementaire = scope.querySelector(
          '[data-morpho-selected-input="supplementaire"]'
        );
        if (entreeSupplementaire) {
          const valeurs = splitCsvValues(entreeSupplementaire.value)
            .map((valeur) => valeur.toUpperCase());
          if (!valeurs.includes(category)) {
            entreeSupplementaire.value = [...valeurs, category].join(", ");
          }
        }
      }
      renderMorphoPickers(scope);
      hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
    });

    chip.appendChild(label);
    chip.appendChild(removeButton);
    list.appendChild(chip);
  });
}

function renderMorphoPickers(scope = document) {
  scope.querySelectorAll("[data-chd-morpho-card]").forEach((card) => renderMorphoPicker(card));
}

function renderClassificationModeCard(card) {
  if (!card) return;
  const hiddenInput = card.querySelector("#classificationMode, [data-source-id='classificationMode']");
  const radios = Array.from(card.querySelectorAll("[data-classification-radio]"));
  const rstFields = card.querySelector("[data-rst-fields]");
  if (!hiddenInput || !radios.length || !rstFields) return;

  const currentValue = hiddenInput.value === "double" ? "double" : "simple";
  hiddenInput.value = currentValue;
  radios.forEach((radio) => {
    radio.checked = radio.value === currentValue;
  });
  rstFields.hidden = currentValue !== "double";
  rstFields.style.display = currentValue === "double" ? "grid" : "none";
}

function renderClassificationModeCards(scope = document) {
  scope.querySelectorAll("[data-classification-mode-card]").forEach((card) => renderClassificationModeCard(card));
}

const AUTO_DISCRIMINANT_PARAMETER_DEFINITIONS = {
  mincl: {
    toggleId: "autoDiscriminantVaryMincl",
    minId: "autoDiscriminantMinclMin",
    maxId: "autoDiscriminantMinclMax",
    lowerBound: 5,
    upperBound: 10,
    defaultEnabled: false,
    label: "mincl"
  },
  minDocfreq: {
    toggleId: "autoDiscriminantVaryMinDocfreq",
    minId: "autoDiscriminantMinDocfreqMin",
    maxId: "autoDiscriminantMinDocfreqMax",
    lowerBound: 2,
    upperBound: 5,
    defaultEnabled: true,
    label: "min_docfreq"
  },
  kMax: {
    toggleId: "autoDiscriminantVaryKMax",
    minId: "autoDiscriminantKMaxMin",
    maxId: "autoDiscriminantKMaxMax",
    lowerBound: 3,
    upperBound: 10,
    defaultEnabled: true,
    label: "classes terminales phase 1"
  }
};

const AUTO_DISCRIMINANT_SCORE_MODE_DEFINITIONS = {
  afc_classes_direct: {
    label: "Distance directe des classes AFC",
    description: "Critère recommandé : il compare directement les positions réelles de Classe 1, Classe 2, etc. sur les axes 1 et 2 de l'AFC (ca$row$coord), sans moyenne ni médiane de mots."
  },
  s_lexical: {
    label: "Score S lexical",
    description: "Option complémentaire : le score S compare les centres lexicaux construits à partir des mots significatifs et leur dispersion."
  }
};

function normalizeAutoDiscriminantScoreMode(value) {
  const mode = String(value || "").trim();
  return Object.hasOwn(AUTO_DISCRIMINANT_SCORE_MODE_DEFINITIONS, mode)
    ? mode
    : "afc_classes_direct";
}

function getAutoDiscriminantScoreModeDetails(value) {
  const mode = normalizeAutoDiscriminantScoreMode(value);
  return { mode, ...AUTO_DISCRIMINANT_SCORE_MODE_DEFINITIONS[mode] };
}

function findClassesModeControl(scope, id) {
  return scope?.querySelector(`#${id}, [data-source-id="${id}"]`) || null;
}

function applyChdDistanceDialogLayout(scope, isDistanceMode) {
  const dialogScope = scope?.closest("#chdConfigDialogContent");
  if (!dialogScope) return;

  const modeField = findClassesModeControl(dialogScope, "classesMode");
  const modeCard = modeField?.closest("[data-classes-mode-card]");
  const modeSection = modeCard?.closest("article.card.section-card");
  if (!modeSection) return;

  dialogScope.querySelectorAll("article.card.section-card").forEach((section) => {
    const keepForDistanceMode = section === modeSection || section.hasAttribute("data-distance-language-card");
    section.hidden = Boolean(isDistanceMode && !keepForDistanceMode);
    section.style.order = section === modeSection
      ? "-2"
      : section.hasAttribute("data-distance-language-card") ? "-1" : "";
  });

  const fieldsGrid = modeCard.parentElement;
  fieldsGrid?.querySelectorAll(":scope > .field").forEach((field) => {
    field.hidden = Boolean(isDistanceMode && field !== modeCard);
  });
  modeSection.hidden = false;
}

function readBoundedIntegerInput(input, lowerBound, upperBound, fallback) {
  const rawValue = Number(input?.value);
  const value = Number.isFinite(rawValue)
    ? Math.min(upperBound, Math.max(lowerBound, Math.round(rawValue)))
    : fallback;

  if (input instanceof HTMLInputElement) {
    input.min = String(lowerBound);
    input.max = String(upperBound);
    input.value = String(value);
  }
  return value;
}

function getAutoDiscriminantSettings(scope = document) {
  const settings = {};

  Object.entries(AUTO_DISCRIMINANT_PARAMETER_DEFINITIONS).forEach(([key, definition]) => {
    const toggle = findClassesModeControl(scope, definition.toggleId);
    const minInput = findClassesModeControl(scope, definition.minId);
    const maxInput = findClassesModeControl(scope, definition.maxId);
    const rawMin = readBoundedIntegerInput(minInput, definition.lowerBound, definition.upperBound, definition.lowerBound);
    const rawMax = readBoundedIntegerInput(maxInput, definition.lowerBound, definition.upperBound, definition.upperBound);
    const min = Math.min(rawMin, rawMax);
    const max = Math.max(rawMin, rawMax);

    if (minInput instanceof HTMLInputElement) minInput.value = String(min);
    if (maxInput instanceof HTMLInputElement) maxInput.value = String(max);

    settings[key] = {
      enabled: toggle instanceof HTMLInputElement ? toggle.checked : definition.defaultEnabled,
      min,
      max,
      label: definition.label
    };
  });

  return settings;
}

function getAutoDiscriminantScoreMode(scope = document) {
  const select = findClassesModeControl(scope, "autoDiscriminantScoreMode");
  const mode = normalizeAutoDiscriminantScoreMode(select?.value);
  if (select instanceof HTMLSelectElement) select.value = mode;
  return mode;
}

function countAutoDiscriminantConfigurations(settings) {
  return Object.values(settings).reduce(
    (count, parameter) => count * (parameter.enabled ? parameter.max - parameter.min + 1 : 1),
    1
  );
}

function describeAutoDiscriminantParameter(parameter, options = {}) {
  const label = options.manual && parameter.enabled ? `${parameter.label} manuel` : parameter.label;
  return parameter.enabled
    ? `${label} = ${parameter.min} à ${parameter.max}`
    : `${label} fixe`;
}

function renderClassesModeCard(card) {
  if (!card) return;
  const modeField = findClassesModeControl(card, "classesMode");
  const kInput = findClassesModeControl(card, "kIramuteq");
  const modeDescription = card.querySelector("[data-classes-mode-description]");
  const manualKField = card.querySelector("[data-manual-k-field]");
  const autoOptions = card.querySelector("[data-auto-discriminant-options]");
  const autoSummary = card.querySelector("[data-auto-discriminant-summary]");
  const autoWarning = card.querySelector("[data-auto-discriminant-warning]");
  const autoScoreHelp = card.querySelector("[data-auto-discriminant-score-help]");
  if (!(modeField instanceof HTMLSelectElement)) return;

  const isDiscriminationSimple = modeField.value === "discrimination_simple";
  if (kInput instanceof HTMLInputElement) {
    const manualK = Number(kInput.value);
    kInput.value = String(Number.isFinite(manualK) && manualK >= 2 ? Math.round(manualK) : 3);
    kInput.min = "2";
    kInput.removeAttribute("max");
  }

  if (manualKField instanceof HTMLElement) manualKField.hidden = isDiscriminationSimple;
  const modeScope = card.closest(".visually-hidden")
    || card.closest("#chdConfigDialogContent")
    || card.parentElement;
  applyChdDistanceDialogLayout(modeScope, isDiscriminationSimple);
  modeScope?.querySelectorAll("article.card.section-card").forEach((section) => {
    const containsClassesMode = Boolean(section.querySelector("[data-classes-mode-card]"));
    const isLanguageCard = section.hasAttribute("data-distance-language-card");
    if (!containsClassesMode) section.hidden = isDiscriminationSimple && !isLanguageCard;
    section.style.order = containsClassesMode ? "-2" : isLanguageCard ? "-1" : "";
    if (isLanguageCard) {
      section.querySelectorAll(":scope .field").forEach((field) => {
        if (!field.hasAttribute("data-distance-language-field")) {
          field.hidden = isDiscriminationSimple;
        }
      });
    }
  });
  const classesModeFields = card.parentElement;
  classesModeFields?.querySelectorAll(":scope > .field:not([data-classes-mode-card])").forEach((field) => {
    field.hidden = isDiscriminationSimple;
  });
  modeScope?.querySelectorAll("[data-hide-in-distance-mode]").forEach((field) => {
    field.hidden = isDiscriminationSimple;
  });
  const findModeScopedField = (id) => modeScope?.querySelector(`#${id}, [data-source-id="${id}"]`);
  const minDocfreqField = findModeScopedField("minFreq")?.closest(".field");
  const minclModeField = findModeScopedField("minclMode")?.closest(".field");
  const minclManualField = findModeScopedField("minclManual")?.closest(".field");
  if (autoOptions instanceof HTMLElement) {
    autoOptions.hidden = !isDiscriminationSimple;
    autoOptions.setAttribute("aria-hidden", String(!isDiscriminationSimple));
  }

  if (!isDiscriminationSimple) {
    modeScope?.querySelectorAll("article.card.section-card").forEach((section) => {
      section.hidden = false;
      const containsClassesMode = Boolean(section.querySelector("[data-classes-mode-card]"));
      section.style.order = containsClassesMode
        ? "-2"
        : section.hasAttribute("data-distance-language-card") ? "-1" : "";
    });
    classesModeFields?.querySelectorAll(":scope > .field:not([data-classes-mode-card])").forEach((field) => {
      field.hidden = false;
    });
    if (minDocfreqField) minDocfreqField.hidden = false;
    if (minclModeField) minclModeField.hidden = false;
    if (minclManualField) minclManualField.hidden = false;
    if (modeDescription instanceof HTMLElement) {
      modeDescription.textContent = "En mode Normal, vous choisissez tous les paramètres de la CHD avant le lancement.";
    }
    updateSpacyOptionsVisibility(modeScope || document);
    return;
  }

  const settings = getAutoDiscriminantSettings(card);
  if (minDocfreqField) minDocfreqField.hidden = settings.minDocfreq.enabled;
  if (minclModeField) minclModeField.hidden = true;
  if (minclManualField) minclManualField.hidden = true;
  const scoreDetails = getAutoDiscriminantScoreModeDetails(getAutoDiscriminantScoreMode(card));
  Object.entries(AUTO_DISCRIMINANT_PARAMETER_DEFINITIONS).forEach(([key, definition]) => {
    const option = card.querySelector(`[data-auto-discriminant-option="${key === "minDocfreq" ? "min_docfreq" : key === "kMax" ? "k_max" : key}"]`);
    const range = card.querySelector(`[data-auto-discriminant-range="${key === "minDocfreq" ? "min_docfreq" : key === "kMax" ? "k_max" : key}"]`);
    const enabled = settings[key].enabled;
    option?.classList.toggle("is-disabled", !enabled);
    range?.querySelectorAll("input").forEach((input) => {
      input.disabled = !enabled;
    });
  });

  const targetedChdCount = countAutoDiscriminantConfigurations(settings);
  const parametersDescription = [
    describeAutoDiscriminantParameter(settings.mincl, { manual: true }),
    describeAutoDiscriminantParameter(settings.minDocfreq),
    describeAutoDiscriminantParameter(settings.kMax)
  ].join(" ; ");

  if (modeDescription instanceof HTMLElement) {
    modeDescription.textContent = `En mode CHD distance optimisée, l'application simule les combinaisons que vous avez choisies, puis retient celle dont le critère « ${scoreDetails.label} » est le plus élevé.`;
  }
  if (autoScoreHelp instanceof HTMLElement) {
    autoScoreHelp.textContent = scoreDetails.description;
  }

  if (autoSummary instanceof HTMLElement) {
    autoSummary.textContent = targetedChdCount > 1
      ? `Grille prévue : ${parametersDescription}. Critère : ${scoreDetails.label}. ${targetedChdCount} configurations CHD seront comparées.`
      : `Grille prévue : ${parametersDescription}. Critère : ${scoreDetails.label}. 1 configuration CHD sera comparée.`;
  }
  if (autoWarning instanceof HTMLElement) {
    const isLargeGrid = targetedChdCount > 64;
    autoWarning.hidden = !isLargeGrid;
    autoWarning.textContent = isLargeGrid
      ? `${targetedChdCount} CHD sont demandées : le calcul peut être long, surtout pour un corpus volumineux.`
      : "";
  }
  updateSpacyOptionsVisibility(modeScope || document);
}

function renderClassesModeCards(scope = document) {
  scope.querySelectorAll("[data-classes-mode-card]").forEach((card) => renderClassesModeCard(card));
}

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const sourceId = target.dataset.sourceId || target.id;
  if (sourceId !== "classesMode") return;
  const scope = target.closest("#chdConfigDialogContent") || document;
  renderClassesModeCards(scope);
  if (scope instanceof HTMLElement && target.value === "discrimination_simple") {
    scope.scrollTop = 0;
  }
});

function resolveClassesModeConfig() {
  const classesMode = document.getElementById("classesMode").value;
  const autoKMin = 3;
  const kValue = Number(document.getElementById("kIramuteq").value);
  const autoDiscriminant = getAutoDiscriminantSettings(document);
  const autoDiscriminantScoreMode = getAutoDiscriminantScoreMode(document);
  const effectiveK = classesMode === "manuel"
    ? (Number.isFinite(kValue) && kValue >= 2 ? kValue : 3)
    : autoDiscriminant.kMax.max;

  return {
    classesMode,
    autoKMin,
    effectiveK,
    autoDiscriminant,
    autoDiscriminantScoreMode
  };
}

function buildAnalysesConfig(analysisKind = "chd") {
  const { classesMode } = resolveClassesModeConfig();
  switch (analysisKind) {
    case "suivi":
      return {
        chd: false,
        afc: false,
        simi: false,
        suivi: true
      };
    case "simi":
    case "structural":
      return {
        chd: false,
        afc: false,
        simi: true,
        suivi: false
      };
    case "chd":
    default:
      return {
        chd: true,
        afc: true,
        simi: false,
        suivi: false
      };
  }
}

const SPACY_MODEL_BY_DICTIONARY_SOURCE = Object.freeze({
  spacy_en: "en_core_web_md",
  spacy_de: "de_core_news_md",
  spacy_nl: "nl_core_news_md",
  spacy_pt: "pt_core_news_md",
  spacy_ca: "ca_core_news_md"
});

function resolveDictionarySelection(scope = document) {
  const root = scope?.querySelector ? scope : document;
  const findField = (id) => root.querySelector(`#${id}, [data-source-id="${id}"]`);
  const selectedSource = String(findField("dictionarySource")?.value || "lexique_fr").trim() || "lexique_fr";
  const presetModel = SPACY_MODEL_BY_DICTIONARY_SOURCE[selectedSource] || "";
  const customModel = String(findField("spacyModel")?.value || "").trim();
  const isSpacy = selectedSource === "spacy" || Boolean(presetModel);

  return {
    selectedSource,
    sourceDictionary: isSpacy ? "spacy" : selectedSource,
    spacyModel: presetModel || customModel,
    presetModel,
    isSpacy
  };
}

function computeDendrogramSizing() {
  const paneWidth = Math.round(resultContainers.chdDendrogramme?.getBoundingClientRect().width || 0);
  const viewportWidth = Math.round(window.innerWidth || 0);
  const baseWidth = paneWidth > 0 ? paneWidth : Math.max(960, viewportWidth - 180);
  const displayWidth = Math.max(880, Math.min(1600, baseWidth));
  const pixelRatio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const exportWidth = Math.max(1200, Math.min(2400, Math.round(displayWidth * pixelRatio)));
  const exportHeight = Math.max(620, Math.round(exportWidth * 0.52));

  return {
    displayWidth,
    exportWidth,
    exportHeight
  };
}

function syncDendrogramSizing() {
  const { displayWidth } = computeDendrogramSizing();
  resultContainers.chdDendrogramme?.style.setProperty("--dendrogram-display-width", `${displayWidth}px`);
}

function buildJobConfig(analysisKind = "chd") {
  const {
    classesMode,
    autoKMin,
    effectiveK,
    autoDiscriminant,
    autoDiscriminantScoreMode
  } = resolveClassesModeConfig();
  const discriminationSimpleProfile = classesMode === "discrimination_simple" ? "ciblee" : "equilibre";
  const simiThresholdText = String(document.getElementById("simiThreshold").value || "").trim();
  const simiThresholdValue = simiThresholdText === "" ? null : Number(simiThresholdText);
  const simiSpacingValue = Number(document.getElementById("simiSpacing")?.value);
  const simiSpacing = Number.isFinite(simiSpacingValue)
    ? Math.min(3, Math.max(0.8, simiSpacingValue))
    : 1.7;
  const dendrogramSizing = computeDendrogramSizing();
  const globalUseLemmas = document.getElementById("useLemmas").checked;
  const effectiveUseLemmas = globalUseLemmas;
  const dictionarySelection = resolveDictionarySelection(document);
  const dictionarySourceValue = dictionarySelection.sourceDictionary;
  const spacyModelValue = dictionarySelection.spacyModel;
  const morphoPosInput = document.getElementById(dictionarySelection.isSpacy ? "posKeepSpacy" : "posKeep");
  if (dictionarySourceValue === "spacy" && !/^[a-z]{2,3}_[a-z0-9_]+_(sm|md|lg|trf)$/.test(spacyModelValue)) {
    throw new Error("Indiquez un modèle spaCy valide, par exemple en_core_web_md.");
  }
  const expressionAnnotations = appState.expressionAnnotations.map((entry) => ({
    dic_mot: normalizeAnnotationSelectionValue(entry.dic_mot),
    dic_norm: normalizeAnnotationSelectionValue(entry.dic_norm),
    dic_morpho: String(entry.dic_morpho || "").trim()
  }));

  const modeSegmentation = document.getElementById("segmentMode")?.value || "iramuteq_3";

  return {
    analyses: buildAnalysesConfig(analysisKind),
    segment_size: Number(document.getElementById("segmentSize").value) || 40,
    mode_segmentation: modeSegmentation,
    segmenter_sur_ponctuation_forte: modeSegmentation !== "taille_fixe",
    min_docfreq: Number(document.getElementById("minFreq").value) || 1,
    // Le seuil statistique n'est pas un paramètre de construction de la CHD/AFC.
    filtrer_affichage_pvalue: document.getElementById("filterPvalue").checked,
    iramuteq_classes_mode: classesMode,
    iramuteq_discrimination_simple_profile: discriminationSimpleProfile,
    iramuteq_discrimination_simple_score_mode: autoDiscriminantScoreMode,
    iramuteq_auto_top_n_afc: classesMode === "discrimination_simple" ? null : 20,
    iramuteq_auto_k_min: autoKMin,
    iramuteq_discrimination_simple_vary_mincl: autoDiscriminant.mincl.enabled,
    iramuteq_discrimination_simple_mincl_min: autoDiscriminant.mincl.min,
    iramuteq_discrimination_simple_mincl_max: autoDiscriminant.mincl.max,
    iramuteq_discrimination_simple_vary_min_docfreq: autoDiscriminant.minDocfreq.enabled,
    iramuteq_discrimination_simple_min_docfreq_min: autoDiscriminant.minDocfreq.min,
    iramuteq_discrimination_simple_min_docfreq_max: autoDiscriminant.minDocfreq.max,
    iramuteq_discrimination_simple_vary_k_max: autoDiscriminant.kMax.enabled,
    iramuteq_discrimination_simple_k_max_min: autoDiscriminant.kMax.min,
    iramuteq_discrimination_simple_k_max_max: autoDiscriminant.kMax.max,
    k_iramuteq: effectiveK,
    iramuteq_max_formes: Number(document.getElementById("iramuteqMaxFormes").value) || 20000,
    iramuteq_mincl_mode: document.getElementById("minclMode").value,
    iramuteq_mincl: Number(document.getElementById("minclManual").value) || 5,
    iramuteq_classif_mode: document.getElementById("classificationMode").value,
    iramuteq_rst1: Number(document.getElementById("rst1").value) || 12,
    iramuteq_rst2: Number(document.getElementById("rst2").value) || 14,
    iramuteq_svd_method: document.getElementById("svdMethod").value,
    iramuteq_stats_mode: "vectorise",
    source_dictionnaire: dictionarySourceValue,
    spacy_model: spacyModelValue,
    spacy_batch_size: 64,
    lexique_utiliser_lemmes: effectiveUseLemmas,
    expression_utiliser_dictionnaire: document.getElementById("useExpressions").checked,
    methode_dictionnaire_expressions: document.getElementById("expressionMethod").value,
    utiliser_add_expression: document.getElementById("useAnnotationExpressions").checked,
    expression_annotations: expressionAnnotations,
    nettoyage_caracteres: document.getElementById("cleanChars").checked,
    supprimer_ponctuation: document.getElementById("removePunctuation").checked,
    supprimer_chiffres: document.getElementById("removeDigits").checked,
    supprimer_apostrophes: document.getElementById("removeApostrophes").checked,
    remplacer_tirets_espaces: document.getElementById("replaceHyphen").checked,
    retirer_stopwords: document.getElementById("removeStopwords").checked,
    filtrage_morpho: document.getElementById("morphoFilter").checked,
    pos_lexique_a_conserver: splitCsvValues(morphoPosInput?.value || ""),
    pos_lexique_supplementaires: splitCsvValues(document.getElementById("posKeepSupplementaires")?.value || ""),
    morpho_exclure_etre_verbe: document.getElementById("excludeEtre").checked,
    morpho_exclure_avoir_verbe: document.getElementById("excludeAvoir").checked,
    morpho_forcer_verbes_sup: document.getElementById("forceVerSup").checked,
    morpho_conserver_hors_lexique: document.getElementById("keepUnknownForms").checked,
    afc_reduire_chevauchement: document.getElementById("reduceOverlap").checked,
    afc_affichage_ggrepel: document.getElementById("afcGgrepelMode").checked,
    afc_taille_mots: document.getElementById("wordSizeMode").value,
    afc_variables_etoilees: splitCsvValues(document.getElementById("afcStarredVariables").value),
    suivi_variable_etoilee: normalizeStarredVariableName(document.getElementById("suiviVariable")?.value || ""),
    suivi_filtre_variable_etoilee: normalizeStarredVariableName(document.getElementById("suiviFilterVariable")?.value || ""),
    suivi_filtre_modalite: String(document.getElementById("suiviFilterModalite")?.value || "").trim(),
    suivi_modalites_selectionnees: getSelectedMultiSelectValues(document.getElementById("suiviInterviewsSelect")),
    suivi_ordre_chronologique: String(document.getElementById("suiviChronologyOrder")?.value || "asc").trim() || "asc",
    suivi_couche_analyse: String(document.getElementById("suiviAnalysisLayer")?.value || "lexicale_brute").trim() || "lexicale_brute",
    suivi_lexique_emotionnel: String(document.getElementById("suiviEmotionLexicon")?.value || "feel").trim() || "feel",
    suivi_unite_lexicale: String(document.getElementById("suiviLexicalUnit")?.value || "unigramme").trim() || "unigramme",
    suivi_top_terms: Math.max(3, Number(document.getElementById("suiviTopTerms")?.value) || 20),
    suivi_amplification_signal: Math.max(1, Number(document.getElementById("suiviSignalAmplification")?.value) || 1),
    top_n: Number(document.getElementById("topNWords").value) || 20,
    simi_method: document.getElementById("simiMethod").value,
    simi_seuil: simiThresholdValue !== null && Number.isFinite(simiThresholdValue) && simiThresholdValue >= 0 ? simiThresholdValue : null,
    simi_top_terms: Number(document.getElementById("simiTopTerms").value) || 100,
    simi_terms_selected: splitCsvValues(document.getElementById("simiTermsSelected").value),
    simi_max_tree: document.getElementById("simiMaxTree").checked,
    simi_layout: document.getElementById("simiLayout").value,
    simi_layout_spacing: simiSpacing,
    simi_edge_labels: document.getElementById("simiEdgeLabels").checked,
    simi_edge_width_by_index: document.getElementById("simiEdgeWidth").checked,
    simi_vertex_text_by_freq: document.getElementById("simiVertexText").checked,
    simi_communities: document.getElementById("simiCommunities").checked,
    simi_community_method: document.getElementById("simiCommunityMethod").value,
    simi_halo: document.getElementById("simiHalo").checked,
    chd_dendrogram_width_px: dendrogramSizing.exportWidth,
    chd_dendrogram_height_px: dendrogramSizing.exportHeight
  };
}

function decodeBase64ToBytes(base64Value) {
  const binary = window.atob(base64Value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function createVirtualFileFromArtifact(artifact, folderName) {
  const bits = artifact.encoding === "base64" ? [decodeBase64ToBytes(artifact.data)] : [artifact.data];
  const filename = artifact.relativePath.split("/").pop() || artifact.relativePath;
  const file = new File(bits, filename, {
    type: artifact.mimeType || "application/octet-stream"
  });
  Object.defineProperty(file, "virtualRelativePath", {
    value: `${folderName}/${artifact.relativePath}`,
    configurable: true
  });
  return file;
}

async function ensureDependenciesReady({
  progressionController = bootstrapProgression,
  closeProgressionOnComplete = true
} = {}) {
  if (appState.bootstrapPromise) {
    return appState.bootstrapPromise;
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    appState.bootstrapReady = true;
    return Promise.resolve({ success: true, message: "Bootstrap ignore hors Tauri." });
  }

  appState.bootstrapPromise = (async () => {
    progressionController.open(
      "Vérification de l'environnement",
      "Vérification des dépendances R et Python nécessaires au lancement."
    );
    progressionController.set(8, "Analyse des dépendances...");
    setSidebarRuntimeStatus("Verification des dependances");
    log("[info] Vérification des dépendances R et Python nécessaires au lancement.");

    try {
      progressionController.set(42, "Controle des dependances de l'image et installation si necessaire...");
      const payload = await tauriInvoke("bootstrap_dependencies");
      if (payload.success) {
        appState.bootstrapReady = true;
        if (Array.isArray(payload.installedNow) && payload.installedNow.length) {
          log(`[info] Dépendances installées : ${payload.installedNow.join(", ")}`);
        } else {
          log("[info] Dépendances R/Python déjà disponibles.");
        }
        if (payload.library) {
          log(`[info] Librairie R utilisateur: ${payload.library}`);
        }
        if (payload.rscript) {
          log(`[info] Rscript détecté : ${payload.rscript}`);
        }
        if (payload.python) {
          log(`[info] Python détecté : ${payload.python}`);
        }
        void refreshTicketSidebarStatus();
        progressionController.set(100, "Environnement prêt.");
      } else {
        appState.bootstrapReady = false;
        appState.bootstrapPromise = null;
        setSidebarRuntimeStatus("Packages incomplets (voir logs)", "error");
        const blockingMessage = payload.blockingMessage || payload.message || "Bootstrap des packages en échec.";
        const optionalMessage = payload.optionalMessage || "";
        const detailsMessage = payload.detailsMessage || "";

        log(`[error] ${blockingMessage}`);
        if (detailsMessage) {
          log(`[info] Détail bootstrap : ${detailsMessage}`);
        }
        if (!blockingMessage && Array.isArray(payload.missingAfter) && payload.missingAfter.length) {
          log(`[error] Dépendances encore manquantes : ${payload.missingAfter.join(", ")}`);
        }
        if (optionalMessage) {
          log(`[info] ${optionalMessage}`);
        }
        if (payload.rscript) {
          log(`[info] Rscript utilisé : ${payload.rscript}`);
        }
        if (payload.python) {
          log(`[info] Python utilisé : ${payload.python}`);
        }
        progressionController.set(100, "Certaines dépendances restent manquantes.");
      }
      if (closeProgressionOnComplete) {
        setTimeout(() => progressionController.close(), 320);
      }
      return payload;
    } catch (error) {
      appState.bootstrapReady = false;
      appState.bootstrapPromise = null;
      setSidebarRuntimeStatus("Packages incomplets (voir logs)", "error");
      log(`[error] Bootstrap impossible : ${error?.message || String(error)}`);
      progressionController.set(100, "Échec du bootstrap de démarrage.");
      if (closeProgressionOnComplete) {
        setTimeout(() => progressionController.close(), 400);
      }
      return { success: false, message: error?.message || String(error) };
    }
  })();

  return appState.bootstrapPromise;
}

function normaliserNomApplicationJournal(message) {
  // Harmoniser les anciens journaux sans modifier les noms techniques des fichiers.
  return String(message ?? "").replace(/IRaMuTeQ(?:-|\s+)Lite(?=$|[\s:;,)!?]|\.(?=\s|$))/gi, "IRaMuTeQ-lab");
}

function log(message) {
  logs.textContent += `\n${normaliserNomApplicationJournal(message)}`;
  logs.scrollTop = logs.scrollHeight;
}

function activateTopTab(target) {
  topNavLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.tabTarget === target);
  });

  panels.forEach((panel) => {
    const isActive = panel.dataset.panel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
  if (target === "annotation_expressions") renderAnnotationPreview();
  if (target === "similitudes") activerReseauBurtSiVisible();
  else arreterAnimationMotsPontsBurt();
  if (target === "intermediarite_structurale") activerIntermediariteStructurale();
}

function activateChdSubTab(target) {
  chdSubNavLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.subtabTarget === target);
  });

  chdSubPanels.forEach((panel) => {
    const isActive = panel.dataset.subpanel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function activateSimiSubTab(target) {
  simiSubNavLinks.forEach((lien) => {
    const actif = lien.dataset.simiSubtabTarget === target;
    lien.classList.toggle("is-active", actif);
    lien.setAttribute("aria-selected", String(actif));
  });
  simiSubPanels.forEach((panneau) => {
    const actif = panneau.dataset.simiSubpanel === target;
    panneau.classList.toggle("is-active", actif);
    panneau.hidden = !actif;
  });
  if (target === "burt") activerReseauBurtSiVisible();
  else arreterAnimationMotsPontsBurt();
}

function activerReseauBurtSiVisible() {
  const panel = document.querySelector('[data-panel="similitudes"]');
  const sousPanel = document.querySelector('[data-simi-subpanel="burt"]');
  if (panel?.hidden || sousPanel?.hidden) {
    arreterAnimationMotsPontsBurt();
    return;
  }
  if (instanceBurtCytoscape && !instanceBurtCytoscape.destroyed?.()) {
    synchroniserAnimationMotsPontsBurt();
    const reseau = instanceBurtCytoscape;
    window.requestAnimationFrame(() => {
      if (reseau.destroyed?.()) return;
      reseau.resize();
      reseau.fit(undefined, 55);
    });
  } else {
    void rendreReseauBurtInteractif();
  }
}

function activateSuiviSubTab(target) {
  suiviSubNavLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.suiviSubtabTarget === target);
  });

  suiviSubPanels.forEach((panel) => {
    const isActive = panel.dataset.suiviSubpanel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function activateMultimodalSubTab(target) {
  multimodalSubNavLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.multimodalSubtabTarget === target);
  });

  multimodalSubPanels.forEach((panel) => {
    const isActive = panel.dataset.multimodalSubpanel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function activateMotionResultTab(target) {
  motionResultTabLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.motionResultTarget === target);
  });

  motionResultPanels.forEach((panel) => {
    const isActive = panel.dataset.motionResultPanel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function revealMultimodalElement(element) {
  if (!(element instanceof HTMLElement)) return;
  window.setTimeout(() => {
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    try {
      element.focus({ preventScroll: true });
    } catch (_error) {
      // no-op
    }
  }, 60);
}

function activateHelpSubTab(target) {
  helpSubNavLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.helpSubtabTarget === target);
  });

  helpSubPanels.forEach((panel) => {
    const isActive = panel.dataset.helpSubpanel === target;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function normalizePath(value) {
  return value.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase();
}

function getRelativePath(file) {
  const rawPath = file.virtualRelativePath || file.webkitRelativePath || file.name;
  const parts = rawPath.replace(/\\/g, "/").split("/");
  return parts.length > 1 ? parts.slice(1).join("/") : parts[0];
}

function getFileSizeLabel(file) {
  const sizeKo = Math.max(1, Math.round(file.size / 1024));
  return `${sizeKo} Ko`;
}

function getNativeFilePath(file) {
  if (!file) return "";
  return String(file.path || file.absolutePath || "").trim();
}

function getSelectedFile(input) {
  return input?.files?.[0] || null;
}

function getMultimodalPreparedPath(slot) {
  return String(appState.multimodalLocalPaths?.[slot] || "").trim();
}

function setMultimodalPreparedPath(slot, value) {
  if (!appState.multimodalLocalPaths) return;
  appState.multimodalLocalPaths[slot] = String(value || "").trim();
}

function isMultimodalInputPending(slot) {
  return Boolean(appState.multimodalPendingInputs?.[slot]);
}

function setMultimodalInputPending(slot, value) {
  if (!appState.multimodalPendingInputs) return;
  appState.multimodalPendingInputs[slot] = Boolean(value);
}

function getMultimodalInputError(slot) {
  return String(appState.multimodalInputErrors?.[slot] || "").trim();
}

function setMultimodalInputError(slot, value) {
  if (!appState.multimodalInputErrors) return;
  appState.multimodalInputErrors[slot] = String(value || "").trim();
}

function getResolvedMultimodalPath(slot, file) {
  return getNativeFilePath(file) || getMultimodalPreparedPath(slot);
}

function getMultimodalGeneratedPath(slot) {
  return String(appState.multimodalGeneratedPaths?.[slot] || "").trim();
}

function setMultimodalGeneratedPath(slot, value) {
  if (!appState.multimodalGeneratedPaths) return;
  appState.multimodalGeneratedPaths[slot] = String(value || "").trim();
}

function getMultimodalComparisonSourceState(side) {
  const normalizedSide = side === "b" ? "b" : "a";
  return appState.multimodalComparisonAB?.sources?.[normalizedSide] || null;
}

function getMultimodalComparisonSelectFaceButton(side) {
  return side === "b" ? multimodalCompareSelectFaceBBtn : multimodalCompareSelectFaceABtn;
}

function getMultimodalComparisonClearFaceButton(side) {
  return side === "b" ? multimodalCompareClearFaceBBtn : multimodalCompareClearFaceABtn;
}

function getMultimodalComparisonFaceStatusElement(side) {
  return side === "b" ? multimodalCompareFaceStatusB : multimodalCompareFaceStatusA;
}

function getMultimodalComparisonVideoInput(side) {
  return side === "b" ? multimodalCompareVideoFileB : multimodalCompareVideoFileA;
}

function getMultimodalComparisonStatusElement(side) {
  return side === "b" ? multimodalCompareSourceStatusB : multimodalCompareSourceStatusA;
}

function getMultimodalComparisonYoutubeUrl(side) {
  const input = side === "b" ? multimodalCompareYoutubeUrlB : multimodalCompareYoutubeUrlA;
  return String(input?.value || "").trim();
}

function getMultimodalComparisonVideoFile(side) {
  return getSelectedFile(getMultimodalComparisonVideoInput(side));
}

function getMultimodalComparisonPreparedVideoPath(side) {
  return String(getMultimodalComparisonSourceState(side)?.preparedVideoPath || "").trim();
}

function setMultimodalComparisonPreparedVideoPath(side, value) {
  const target = getMultimodalComparisonSourceState(side);
  if (!target) return;
  target.preparedVideoPath = String(value || "").trim();
}

function getMultimodalComparisonFaceSelection(side) {
  const selection = getMultimodalComparisonSourceState(side)?.selectedFaceSelection;
  return selection && Array.isArray(selection.box) && selection.box.length === 4 ? selection : null;
}

function setMultimodalComparisonFaceSelection(side, selection) {
  const target = getMultimodalComparisonSourceState(side);
  if (!target) return;
  target.selectedFaceSelection = selection && Array.isArray(selection.box) && selection.box.length === 4
    ? {
        sourceName: String(selection.sourceName || "").trim(),
        sourceIndex: Number.isInteger(Number(selection.sourceIndex)) ? Number(selection.sourceIndex) : 0,
        box: selection.box.map((value) => Number(value || 0)),
      }
    : null;
}

function clearMultimodalComparisonFaceSelection(side, { rerender = true } = {}) {
  setMultimodalComparisonFaceSelection(side, null);
  if (rerender) {
    renderMultimodalWorkspace();
  }
}

function getMultimodalComparisonLatestExtraction(side) {
  return getMultimodalComparisonSourceState(side)?.latestExtraction || null;
}

function setMultimodalComparisonLatestExtraction(side, extraction) {
  const target = getMultimodalComparisonSourceState(side);
  if (!target) return;
  target.latestExtraction = extraction || null;
}

function resetMultimodalComparisonSourceRuntime(side, { rerender = true } = {}) {
  clearMultimodalComparisonFaceSelection(side, { rerender: false });
  setMultimodalComparisonLatestExtraction(side, null);
  if (rerender) {
    renderMultimodalWorkspace();
  }
}

function getMultimodalComparisonError(side) {
  return String(getMultimodalComparisonSourceState(side)?.error || "").trim();
}

function setMultimodalComparisonError(side, value) {
  const target = getMultimodalComparisonSourceState(side);
  if (!target) return;
  target.error = String(value || "").trim();
}

function getResolvedMultimodalComparisonVideoPath(side, file) {
  return getNativeFilePath(file) || getMultimodalComparisonPreparedVideoPath(side);
}

function getMultimodalComparisonSource(side) {
  const videoFile = getMultimodalComparisonVideoFile(side);
  if (videoFile) {
    const videoPath = getResolvedMultimodalComparisonVideoPath(side, videoFile);
    return videoPath ? { kind: "video_file", value: videoPath } : null;
  }

  const preparedVideoPath = getMultimodalComparisonPreparedVideoPath(side);
  if (preparedVideoPath) {
    return { kind: "video_file", value: preparedVideoPath };
  }

  const youtubeUrl = getMultimodalComparisonYoutubeUrl(side);
  if (youtubeUrl) {
    return { kind: "youtube", value: youtubeUrl };
  }

  return null;
}

function getMultimodalComparisonLabel(side) {
  const normalizedSide = side === "b" ? "b" : "a";
  const videoFile = getMultimodalComparisonVideoFile(normalizedSide);
  if (videoFile?.name) {
    return String(videoFile.name).replace(/\.[^.]+$/, "") || `Vidéo ${normalizedSide.toUpperCase()}`;
  }

  const resolvedPath = getMultimodalComparisonPreparedVideoPath(normalizedSide);
  if (resolvedPath) {
    const parts = resolvedPath.split(/[\\/]/).filter(Boolean);
    const lastPart = parts.at(-1) || "";
    return lastPart.replace(/\.[^.]+$/, "") || `Vidéo ${normalizedSide.toUpperCase()}`;
  }

  const youtubeUrl = getMultimodalComparisonYoutubeUrl(normalizedSide);
  const youtubeId = extractYouTubeVideoId(youtubeUrl);
  if (youtubeId) {
    return `youtube-${youtubeId}`;
  }

  return `Vidéo ${normalizedSide.toUpperCase()}`;
}

function isMultimodalComparisonAbRunning() {
  return Boolean(appState.multimodalComparisonAB?.running);
}

function setMultimodalComparisonAbRunning(value) {
  if (!appState.multimodalComparisonAB) return;
  appState.multimodalComparisonAB.running = Boolean(value);
}

function isMultimodalComparisonAbSettingsOpen() {
  return Boolean(appState.multimodalComparisonAB?.settingsOpen);
}

function setMultimodalComparisonAbSettingsOpen(value) {
  if (!appState.multimodalComparisonAB) return;
  appState.multimodalComparisonAB.settingsOpen = Boolean(value);
}

function isMultimodalComparisonAbFullscreen() {
  return Boolean(appState.multimodalComparisonAB?.fullscreen);
}

function setMultimodalComparisonAbFullscreen(value) {
  if (!appState.multimodalComparisonAB) return;
  appState.multimodalComparisonAB.fullscreen = Boolean(value);
}

function getMultimodalComparisonBaseOutputDir() {
  return String(appState.multimodalComparisonAB?.outputDir || "").trim();
}

function getMultimodalComparisonFrameRateValue() {
  const rawValue = Number(multimodalCompareFrameRate?.value ?? 1);
  return rawValue >= 25 ? 25 : 1;
}

function getMultimodalComparisonTimeInputs(side) {
  if (side === "b") {
    return {
      startHours: multimodalCompareStartHoursB,
      startMinutes: multimodalCompareStartMinutesB,
      startSeconds: multimodalCompareStartSecondsB,
      endHours: multimodalCompareEndHoursB,
      endMinutes: multimodalCompareEndMinutesB,
      endSeconds: multimodalCompareEndSecondsB,
    };
  }
  return {
    startHours: multimodalCompareStartHoursA,
    startMinutes: multimodalCompareStartMinutesA,
    startSeconds: multimodalCompareStartSecondsA,
    endHours: multimodalCompareEndHoursA,
    endMinutes: multimodalCompareEndMinutesA,
    endSeconds: multimodalCompareEndSecondsA,
  };
}

function hasAnyHmsValue({ hours, minutes, seconds } = {}) {
  return [hours, minutes, seconds].some((value) => String(value ?? "").trim() !== "");
}

function getMultimodalComparisonStartSec(side) {
  const inputs = getMultimodalComparisonTimeInputs(side);
  const hasStart = hasAnyHmsValue({
    hours: inputs.startHours?.value,
    minutes: inputs.startMinutes?.value,
    seconds: inputs.startSeconds?.value,
  });
  const hasEnd = hasAnyHmsValue({
    hours: inputs.endHours?.value,
    minutes: inputs.endMinutes?.value,
    seconds: inputs.endSeconds?.value,
  });
  if (!hasStart && !hasEnd) return null;
  return buildSecondsFromHms({
    hours: inputs.startHours?.value,
    minutes: inputs.startMinutes?.value,
    seconds: inputs.startSeconds?.value,
    defaultToZero: true,
  });
}

function getMultimodalComparisonEndSec(side) {
  const inputs = getMultimodalComparisonTimeInputs(side);
  const hasEnd = hasAnyHmsValue({
    hours: inputs.endHours?.value,
    minutes: inputs.endMinutes?.value,
    seconds: inputs.endSeconds?.value,
  });
  if (!hasEnd) return null;
  return buildSecondsFromHms({
    hours: inputs.endHours?.value,
    minutes: inputs.endMinutes?.value,
    seconds: inputs.endSeconds?.value,
    defaultToZero: false,
  });
}

function getMultimodalComparisonOutputDir() {
  const comparisonDir = getMultimodalComparisonBaseOutputDir();
  if (comparisonDir) {
    return comparisonDir.replace(/[\\/]+$/, "");
  }
  return `${getMultimodalOutputDir("comparaison_ab")}`;
}

function buildMultimodalComparisonCaseDirs(side) {
  const normalizedSide = side === "b" ? "b" : "a";
  const caseRoot = `${getMultimodalComparisonOutputDir()}/video_${normalizedSide}`;
  return {
    root: caseRoot,
    extraction: `${caseRoot}/extraction`,
    audio: `${caseRoot}/audio`,
    mouvements: `${caseRoot}/mouvements`,
    alignement: `${caseRoot}/alignement`,
  };
}

function findMultimodalResponsePath(response, predicate) {
  if (!response?.outputDir || !Array.isArray(response.files)) return "";
  const match = response.files.find((file) => predicate(String(file?.relativePath || "").replace(/\\/g, "/")));
  if (!match?.relativePath) return "";
  const baseDir = String(response.outputDir).replace(/[\\/]+$/, "");
  const relativePath = String(match.relativePath).replace(/^[/\\]+/, "").replace(/\\/g, "/");
  return `${baseDir}/${relativePath}`;
}

function findMultimodalResponseArtifact(response, predicate) {
  if (!Array.isArray(response?.files)) return null;
  return response.files.find((file) => predicate(String(file?.relativePath || "").replace(/\\/g, "/"))) || null;
}

function hydrateGeneratedMultimodalAssets(scriptName, response) {
  if (!response?.outputDir) return;

  if (scriptName === "alignement.py") {
    const preparedVideo = findMultimodalResponsePath(response, (path) => path.endsWith("downloads/source_video.mp4"));
    const preparedAudioMp3 = findMultimodalResponsePath(response, (path) => path.endsWith("audio/audio_source.mp3"));
    const preparedAudioWav = findMultimodalResponsePath(response, (path) => path.endsWith("audio/audio_source.wav"));
    const framesIndex = findMultimodalResponsePath(response, (path) => path.endsWith("frames_index.csv"));
    const sampleFrame = findMultimodalResponsePath(response, (path) => path.includes("/frames/") && /\.(png|jpe?g|bmp|webp)$/i.test(path));
    const alignmentCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_images_alignement.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_images_alignment.csv"));
    const alignedSegmentsCsv = findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_sync.csv"));
    const timelineJson = findMultimodalResponsePath(response, (path) => path.endsWith("timeline_multimodale.json"));
    if (preparedVideo) setMultimodalGeneratedPath("video", preparedVideo);
    if (preparedAudioMp3 || preparedAudioWav) {
      setMultimodalGeneratedPath("audio", preparedAudioMp3 || preparedAudioWav);
    }
    if (framesIndex) setMultimodalGeneratedPath("framesIndex", framesIndex);
    if (sampleFrame) {
      setMultimodalGeneratedPath("framesDir", sampleFrame.replace(/[/\\][^/\\]+$/, ""));
    }
    if (alignmentCsv) setMultimodalGeneratedPath("alignmentCsv", alignmentCsv);
    if (alignedSegmentsCsv) setMultimodalGeneratedPath("segmentsAligned", alignedSegmentsCsv);
    appState.multimodalResults.alignement = {
      outputDir: response.outputDir,
      files: Array.isArray(response.files) ? response.files : [],
      videoPath: preparedVideo,
      audioPath: preparedAudioMp3 || preparedAudioWav,
      audioMp3Path: preparedAudioMp3,
      audioWavPath: preparedAudioWav,
      framesDirPath: sampleFrame ? sampleFrame.replace(/[/\\][^/\\]+$/, "") : "",
      framesIndexPath: framesIndex,
      alignmentCsvPath: alignmentCsv,
      alignmentCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_images_alignement.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_images_alignment.csv")),
      alignedSegmentsCsvPath: alignedSegmentsCsv,
      alignedSegmentsCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_sync.csv")),
      timelineJsonPath: timelineJson,
      timelineJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("timeline_multimodale.json"))
    };
    appState.multimodalResults.segments = appState.multimodalResults.alignement;
  }

  if (scriptName === "audio.py") {
    const segmentsCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("transcription_segments_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("transcription_segments.csv"));
    const segmentsGlobalCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_global_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_global.csv"));
    const segmentsAnomaliesCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_anomalies_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_anomalies.csv"));
    const summaryJson = findMultimodalResponsePath(response, (path) => path.endsWith("audio_summary.json"));
    const segmentsTxt = findMultimodalResponsePath(response, (path) => path.endsWith("transcription_segments_timestamped.txt"));
    const segmentsGlobalTxt = findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_global_timestamped.txt"));
    const pausesCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_pauses_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_pauses.csv"));
    const pausesPng = findMultimodalResponsePath(response, (path) => path.endsWith("audio_pauses_altair.png"));
    const speechRatePng = findMultimodalResponsePath(response, (path) => path.endsWith("audio_speech_rate_altair.png"));
    const anomaliesPng = findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies_altair.png"));
    const anomaliesCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies.csv"));
    const anomaliesConcordancierCsv =
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies_concordancier_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies_concordancier.csv"));
    if (segmentsGlobalCsv || segmentsCsv) {
      setMultimodalGeneratedPath("segments", segmentsGlobalCsv || segmentsCsv);
    }
    appState.multimodalResults.audio = {
      outputDir: response.outputDir,
      segmentsCsvPath: segmentsCsv,
      segmentsGlobalCsvPath: segmentsGlobalCsv,
      segmentsAnomaliesCsvPath: segmentsAnomaliesCsv,
      summaryJsonPath: summaryJson,
      segmentsTxtPath: segmentsTxt,
      segmentsGlobalTxtPath: segmentsGlobalTxt,
      pausesCsvPath: pausesCsv,
      pausesPngPath: pausesPng,
      speechRatePngPath: speechRatePng,
      anomaliesPngPath: anomaliesPng,
      anomaliesCsvPath: anomaliesCsv,
      anomaliesConcordancierCsvPath: anomaliesConcordancierCsv,
      segmentsCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("transcription_segments_complet.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("transcription_segments.csv")),
      segmentsGlobalCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_global_complet.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_global.csv")),
      segmentsAnomaliesCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_anomalies_complet.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_anomalies.csv")),
      summaryJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_summary.json")),
      segmentsTxtArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("transcription_segments_timestamped.txt")),
      segmentsGlobalTxtArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_global_timestamped.txt")),
      pausesCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_pauses_complet.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_pauses.csv")),
      pausesPngArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_pauses_altair.png")),
      speechRatePngArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_speech_rate_altair.png")),
      anomaliesPngArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_anomalies_altair.png")),
      anomaliesCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_anomalies_complet.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_anomalies.csv")),
      anomaliesConcordancierCsvArtifact:
        findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_anomalies_concordancier_complet.csv")) ||
        findMultimodalResponseArtifact(response, (path) => path.endsWith("audio_anomalies_concordancier.csv"))
    };
  }

  if (scriptName === "mouvements.py") {
    const framesCsv = findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_frames.csv"));
    const multifaceCsv = findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_multivisage.csv"));
    const windowsCsv = findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_windows.csv"));
    const summaryJson = findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_summary.json"));
    const heatmapPng = findMultimodalResponsePath(response, (path) => path.endsWith("motion_heatmap.png"));
    const chartPng = findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_timeline_altair.png"));
    appState.multimodalResults.mouvements = {
      outputDir: response.outputDir,
      framesCsvPath: framesCsv,
      multifaceCsvPath: multifaceCsv,
      windowsCsvPath: windowsCsv,
      summaryJsonPath: summaryJson,
      heatmapPngPath: heatmapPng,
      chartPngPath: chartPng,
      artifacts: Array.isArray(response.files) ? response.files : [],
      framesCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("mouvements_frames.csv")),
      multifaceCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("mouvements_multivisage.csv")),
      windowsCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("mouvements_windows.csv")),
      summaryJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("mouvements_summary.json")),
      heatmapPngArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("motion_heatmap.png")),
      chartPngArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("mouvements_timeline_altair.png"))
    };
  }

  if (scriptName === "noeuds.py") {
    const graphJson = findMultimodalResponsePath(response, (path) => path.endsWith("noeuds_graphe.json"));
    const summaryJson = findMultimodalResponsePath(response, (path) => path.endsWith("noeuds_summary.json"));
    const nodesCsv = findMultimodalResponsePath(response, (path) => path.endsWith("noeuds_noeuds.csv"));
    const edgesCsv = findMultimodalResponsePath(response, (path) => path.endsWith("noeuds_liens.csv"));
    appState.multimodalResults.noeuds = {
      outputDir: response.outputDir,
      graphJsonPath: graphJson,
      summaryJsonPath: summaryJson,
      nodesCsvPath: nodesCsv,
      edgesCsvPath: edgesCsv,
      graphJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("noeuds_graphe.json")),
      summaryJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("noeuds_summary.json")),
      nodesCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("noeuds_noeuds.csv")),
      edgesCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("noeuds_liens.csv")),
    };
  }
}

function getMultimodalComparisonExtractionArtifacts(response) {
  const preparedVideo = findMultimodalResponsePath(response, (path) => path.endsWith("downloads/source_video.mp4"));
  const preparedAudioMp3 = findMultimodalResponsePath(response, (path) => path.endsWith("audio/audio_source.mp3"));
  const preparedAudioWav = findMultimodalResponsePath(response, (path) => path.endsWith("audio/audio_source.wav"));
  const framesIndex = findMultimodalResponsePath(response, (path) => path.endsWith("frames_index.csv"));
  const sampleFrame = findMultimodalResponsePath(
    response,
    (path) => /(^|\/)frames\/.+\.(png|jpe?g|bmp|webp)$/i.test(String(path || "").replace(/\\/g, "/"))
  );
  const outputDir = String(response?.outputDir || "").trim();
  const framesDirFallback = outputDir ? `${outputDir.replace(/[\\/]+$/, "")}/frames` : "";
  return {
    outputDir,
    videoPath: preparedVideo,
    audioMp3Path: preparedAudioMp3,
    audioWavPath: preparedAudioWav,
    audioPath: preparedAudioMp3 || preparedAudioWav,
    framesIndexPath: framesIndex,
    framesIndexArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("frames_index.csv")),
    framesDirPath: sampleFrame ? sampleFrame.replace(/[/\\][^/\\]+$/, "") : framesDirFallback,
    artifacts: Array.isArray(response.files) ? response.files : [],
  };
}

function buildMultimodalComparisonFaceSelectionSources(side, extractionArtifacts = getMultimodalComparisonLatestExtraction(side)) {
  const outputDir = String(extractionArtifacts?.outputDir || "").trim().replace(/[\\/]+$/, "");
  const artifacts = Array.isArray(extractionArtifacts?.artifacts) ? extractionArtifacts.artifacts : [];
  const frameArtifacts = artifacts
    .filter((artifact) => {
      const relativePath = String(artifact?.relativePath || "").replace(/\\/g, "/");
      return /(^|\/)frames\/.+\.(png|jpe?g|bmp|webp)$/i.test(relativePath);
    })
    .map((artifact) => {
      const relativePath = String(artifact.relativePath || "").replace(/^[/\\]+/, "").replace(/\\/g, "/");
      const filename = relativePath.split("/").pop() || `frame_${side}`;
      return {
        name: filename,
        sourceName: filename,
        absolutePath: outputDir ? `${outputDir}/${relativePath}` : "",
        artifact,
      };
    })
    .sort((left, right) => naturalCompareValues(left.name || "", right.name || ""))
    .map((sourceItem, index) => ({
      ...sourceItem,
      sourceIndex: index,
    }));

  if (frameArtifacts.length) {
    return frameArtifacts;
  }

  const framesIndexArtifact = extractionArtifacts?.framesIndexArtifact || null;
  if (!framesIndexArtifact) {
    return [];
  }

  return rowsFromParsedCsv(parseCsv(artifactDataToText(framesIndexArtifact)))
    .map((row, index) => {
      const framePath = String(row?.frame_path || "").trim();
      const filename = framePath.split(/[\\/]/).pop() || `frame_${side}_${index + 1}`;
      return {
        name: filename,
        sourceName: filename,
        absolutePath: framePath,
        sourceIndex: index,
      };
    })
    .filter((item) => item.absolutePath)
    .sort((left, right) => naturalCompareValues(left.name || "", right.name || ""))
    .map((sourceItem, index) => ({
      ...sourceItem,
      sourceIndex: index,
    }));
}

function hasValidMultimodalComparisonFaceSelection(side, sourceItems = buildMultimodalComparisonFaceSelectionSources(side)) {
  const selection = getMultimodalComparisonFaceSelection(side);
  if (!selection || !sourceItems.length) return false;
  const index = Number(selection.sourceIndex);
  if (!Number.isInteger(index) || index < 0 || index >= sourceItems.length) return false;
  const sourceItem = sourceItems[index];
  return String(selection.sourceName || "").trim() === String(sourceItem?.sourceName || sourceItem?.name || "").trim();
}

function updateMultimodalComparisonFaceSelectionStatus(side) {
  const statusElement = getMultimodalComparisonFaceStatusElement(side);
  if (!statusElement) return;
  const isBodyMode = multimodalMotionAnatomyMode?.value === "corps_entier";
  const isManualMode = multimodalMotionFaceAnalysisMode?.value === "manuel";
  const sourceItems = buildMultimodalComparisonFaceSelectionSources(side);
  const source = getMultimodalComparisonSource(side);
  const selection = getMultimodalComparisonFaceSelection(side);
  const sideLabel = side === "b" ? "B" : "A";

  if (isBodyMode) {
    setReadonlyStatus(statusElement, `La sélection manuelle ${sideLabel} est disponible uniquement en mode visage.`);
    return;
  }
  if (!isManualMode) {
    setReadonlyStatus(statusElement, `Active « sélection à la souris » pour choisir un visage ${sideLabel}.`);
    return;
  }
  if (!sourceItems.length) {
    if (source?.value) {
      setReadonlyStatus(statusElement, `Clique sur « Sélectionner le visage ${sideLabel} » pour préparer les images de référence puis choisir le visage.`);
    } else {
      setReadonlyStatus(statusElement, `Renseigne d'abord une source ${sideLabel} pour pouvoir sélectionner un visage.`);
    }
    return;
  }
  if (!selection || !hasValidMultimodalComparisonFaceSelection(side, sourceItems)) {
    setReadonlyStatus(statusElement, `Aucune sélection manuelle enregistrée pour ${sideLabel}.`);
    return;
  }

  const sourceName = String(selection.sourceName || sourceItems[0]?.name || "image").trim();
  const sourceIndex = Number.isInteger(Number(selection.sourceIndex)) ? Number(selection.sourceIndex) : 0;
  setReadonlyStatus(
    statusElement,
    `Visage ${sideLabel} sélectionné sur ${sourceName} (image ${sourceIndex + 1}/${Math.max(1, sourceItems.length)}). Point de départ du suivi : ${formatNormalizedFaceSelection(selection.box)}.`
  );
}

async function ensureMultimodalComparisonFaceSelectionSources(side) {
  const normalizedSide = side === "b" ? "b" : "a";
  const existingSources = buildMultimodalComparisonFaceSelectionSources(normalizedSide);
  if (existingSources.length) {
    return existingSources;
  }

  const extractionRequest = buildMultimodalComparisonExtractionRequest(normalizedSide);
  if (!extractionRequest) {
    return [];
  }

  const sideLabel = normalizedSide === "b" ? "B" : "A";
  const label = getMultimodalComparisonLabel(normalizedSide);
  const extractionResponse = await runMultimodalScript(extractionRequest, {
    title: `Sélection du visage ${sideLabel}`,
    message: `Extraction des images de référence pour ${label}...`,
    statusElement: getMultimodalComparisonFaceStatusElement(normalizedSide),
    actionButton: getMultimodalComparisonSelectFaceButton(normalizedSide),
    hydrateAssets: false,
    recordHistory: false,
    plannedStages: [
      `Préparation de la source ${sideLabel}...`,
      `Extraction des images ${sideLabel}...`,
      `Préparation de la sélection du visage ${sideLabel}...`,
    ],
  });
  if (!extractionResponse) {
    return [];
  }

  const extractionArtifacts = getMultimodalComparisonExtractionArtifacts(extractionResponse);
  setMultimodalComparisonLatestExtraction(normalizedSide, extractionArtifacts);
  renderMultimodalWorkspace();
  return buildMultimodalComparisonFaceSelectionSources(normalizedSide, extractionArtifacts);
}

async function openMultimodalComparisonFaceSelectionDialog(side) {
  const normalizedSide = side === "b" ? "b" : "a";
  const sourceItems = await ensureMultimodalComparisonFaceSelectionSources(normalizedSide);
  const sideLabel = normalizedSide === "b" ? "B" : "A";
  if (!sourceItems.length) {
    setReadonlyStatus(
      getMultimodalComparisonFaceStatusElement(normalizedSide),
      `Impossible de sélectionner le visage ${sideLabel} : aucune image de référence n'a pu être préparée.`,
      { isError: true }
    );
    return;
  }
  openMultimodalFaceSelectionDialogSession({
    sources: sourceItems,
    selection: getMultimodalComparisonFaceSelection(normalizedSide),
    onSave(selection) {
      setMultimodalComparisonFaceSelection(normalizedSide, selection);
      renderMultimodalWorkspace();
    },
    onClose() {
      renderMultimodalWorkspace();
    },
  });
}

async function ensureMultimodalComparisonFaceSelection(side, extractionArtifacts, label) {
  const normalizedSide = side === "b" ? "b" : "a";
  const sourceItems = buildMultimodalComparisonFaceSelectionSources(normalizedSide, extractionArtifacts);
  const sideLabel = normalizedSide === "b" ? "B" : "A";
  if (!sourceItems.length) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Impossible de préparer la sélection du visage pour la vidéo ${sideLabel} : aucune image extraite n'est disponible.`,
      { isError: true }
    );
    return false;
  }
  if (hasValidMultimodalComparisonFaceSelection(normalizedSide, sourceItems)) {
    return true;
  }
  setReadonlyStatus(
    multimodalCompareAbRunStatus,
    `Sélectionne le visage à suivre pour ${label}, puis valide la boîte de dialogue pour poursuivre.`,
  );
  return new Promise((resolve) => {
    openMultimodalFaceSelectionDialogSession({
      sources: sourceItems,
      selection: getMultimodalComparisonFaceSelection(normalizedSide),
      onSave(selection) {
        setMultimodalComparisonFaceSelection(normalizedSide, selection);
        renderMultimodalWorkspace();
        resolve(true);
      },
      onClose() {
        renderMultimodalWorkspace();
        resolve(false);
      },
    });
  });
}

function getMultimodalComparisonAudioArtifacts(response) {
  return {
    outputDir: response.outputDir,
    segmentsCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("transcription_segments_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("transcription_segments.csv")),
    segmentsGlobalCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_global_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_global.csv")),
    anomaliesCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_anomalies.csv")),
    pausesCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_pauses_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("audio_pauses.csv")),
    summaryJsonPath: findMultimodalResponsePath(response, (path) => path.endsWith("audio_summary.json")),
    artifacts: Array.isArray(response.files) ? response.files : [],
  };
}

function getMultimodalComparisonMotionArtifacts(response) {
  return {
    outputDir: response.outputDir,
    framesCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_frames_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_frames.csv")),
    windowsCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_windows_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_windows.csv")),
    summaryJsonPath: findMultimodalResponsePath(response, (path) => path.endsWith("mouvements_summary.json")),
    artifacts: Array.isArray(response.files) ? response.files : [],
  };
}

function getMultimodalComparisonAlignmentArtifacts(response) {
  return {
    outputDir: response.outputDir,
    alignedSegmentsCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_sync_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_texte_sync.csv")),
    alignedSegmentsCsvArtifact:
      findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_sync_complet.csv")) ||
      findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_texte_sync.csv")),
    alignmentCsvPath:
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_images_alignement_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_images_alignement.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_images_alignment_complet.csv")) ||
      findMultimodalResponsePath(response, (path) => path.endsWith("segments_images_alignment.csv")),
    alignmentCsvArtifact:
      findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_images_alignement_complet.csv")) ||
      findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_images_alignement.csv")) ||
      findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_images_alignment_complet.csv")) ||
      findMultimodalResponseArtifact(response, (path) => path.endsWith("segments_images_alignment.csv")),
    timelineJsonPath: findMultimodalResponsePath(response, (path) => path.endsWith("timeline_multimodale.json")),
    timelineJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("timeline_multimodale.json")),
    artifacts: Array.isArray(response.files) ? response.files : [],
  };
}

function hydrateMultimodalComparisonAbAssets(response, context = {}) {
  if (!appState.multimodalComparisonAB) return;
  appState.multimodalComparisonAB.result = {
    outputDir: response?.outputDir || "",
    summaryJsonPath: findMultimodalResponsePath(response, (path) => path.endsWith("comparaison_ab_summary.json")),
    timelineCsvPath: findMultimodalResponsePath(response, (path) => path.endsWith("comparaison_ab_timeline.csv")),
    indicatorsCsvPath: findMultimodalResponsePath(response, (path) => path.endsWith("comparaison_ab_indicateurs.csv")),
    timelineTxtPath: findMultimodalResponsePath(response, (path) => path.endsWith("comparaison_ab_timeline_timestamped.txt")),
    segmentsTxtAPath: findMultimodalResponsePath(response, (path) => path.endsWith("video_a_segments_timestamped.txt")),
    segmentsTxtBPath: findMultimodalResponsePath(response, (path) => path.endsWith("video_b_segments_timestamped.txt")),
    summaryJsonArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("comparaison_ab_summary.json")),
    timelineCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("comparaison_ab_timeline.csv")),
    indicatorsCsvArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("comparaison_ab_indicateurs.csv")),
    timelineTxtArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("comparaison_ab_timeline_timestamped.txt")),
    segmentsTxtAArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("video_a_segments_timestamped.txt")),
    segmentsTxtBArtifact: findMultimodalResponseArtifact(response, (path) => path.endsWith("video_b_segments_timestamped.txt")),
    files: Array.isArray(response?.files) ? response.files : [],
    caseA: context.caseA || null,
    caseB: context.caseB || null,
  };
}

function getMultimodalBaseOutputDir() {
  return String(appState.multimodalOutputDir || "").trim();
}

function getMultimodalOutputDir(subdir) {
  const baseDir = getMultimodalBaseOutputDir();
  if (!baseDir) {
    return `multimodale/exports/${subdir}`;
  }
  return `${baseDir.replace(/[\\/]+$/, "")}/${subdir}`;
}

function setCommandPreview(previewElement, buttonElement, command, emptyMessage) {
  if (!previewElement) return;
  const safeCommand = String(command || "").trim();
  previewElement.textContent = safeCommand || emptyMessage;
  previewElement.dataset.command = safeCommand;
  if (buttonElement) {
    buttonElement.disabled = !safeCommand;
    buttonElement.dataset.command = safeCommand;
  }
}

function setReadonlyStatus(element, message, { isError = false } = {}) {
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function formatSelectedFileStatus(file, emptyMessage, { preparedPath = "", pending = false } = {}) {
  if (!file) return emptyMessage;
  if (pending) {
    return `Préparation locale en cours pour ${file.name || "le fichier sélectionné"}...`;
  }
  const nativePath = getNativeFilePath(file);
  const label = nativePath || file.name || "Fichier sélectionné";
  if (preparedPath && !nativePath) {
    return `${label} (${getFileSizeLabel(file)}) · copie locale prête`;
  }
  return `${label} (${getFileSizeLabel(file)})`;
}

function getArchiveBaseName() {
  const rawName = String(appState.corpusFileName || "").trim();
  if (rawName) {
    return rawName.replace(/\.[^.]+$/, "") || rawName;
  }
  return appState.exportsFolderName || "iramuteq-resultats";
}

function getMultimodalYoutubeUrl() {
  return String(multimodalYoutubeUrl?.value || "").trim();
}

function extractYouTubeVideoId(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      return /^[A-Za-z0-9_-]{6,}$/.test(id) ? id : "";
    }
    if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      const watchId = parsed.searchParams.get("v");
      if (watchId && /^[A-Za-z0-9_-]{6,}$/.test(watchId)) {
        return watchId;
      }
      const pathParts = parsed.pathname.split("/").filter(Boolean);
      const candidate = pathParts.length >= 2 && ["embed", "shorts", "live"].includes(pathParts[0])
        ? pathParts[1]
        : "";
      return /^[A-Za-z0-9_-]{6,}$/.test(candidate) ? candidate : "";
    }
  } catch (_error) {
    return "";
  }

  return "";
}

function getMultimodalCookiesFile() {
  return getSelectedFile(multimodalCookiesFile);
}

function getMultimodalAudioFile() {
  return getSelectedFile(multimodalAudioFile);
}

function getMultimodalVideoFile() {
  return getSelectedFile(multimodalVideoFile);
}

function getMultimodalCookiesPath() {
  const file = getMultimodalCookiesFile();
  return getResolvedMultimodalPath("cookies", file);
}

function getMultimodalAudioPath() {
  const file = getMultimodalAudioFile();
  return getResolvedMultimodalPath("audio", file) || getMultimodalGeneratedPath("audio");
}

function getMultimodalVideoPath() {
  const file = getMultimodalVideoFile();
  return getResolvedMultimodalPath("video", file) || getMultimodalGeneratedPath("video");
}

function naturalCompareValues(left, right) {
  return String(left || "").localeCompare(String(right || ""), undefined, {
    numeric: true,
    sensitivity: "base"
  });
}

function getSelectedMultimodalImageFiles() {
  const selectedFiles = Array.isArray(appState.multimodalSelectedImageFiles)
    ? appState.multimodalSelectedImageFiles
    : [];
  const sourceFiles = selectedFiles.length ? selectedFiles : Array.from(multimodalImagesFiles?.files || []);
  return [...sourceFiles].sort((left, right) =>
    naturalCompareValues(left?.name || "", right?.name || "")
  );
}

function getMultimodalImagesDir() {
  return String(appState.multimodalLocalPaths?.imagesDir || "").trim() || getMultimodalGeneratedPath("framesDir");
}

function getMultimodalImagePaths() {
  return Array.isArray(appState.multimodalImagePaths) ? appState.multimodalImagePaths.filter(Boolean) : [];
}

function shouldPrepareMultimodalMp4() {
  return Boolean(multimodalExtractMp4?.checked);
}

function shouldPrepareMultimodalMp3() {
  return Boolean(multimodalExtractMp3?.checked);
}

function shouldPrepareMultimodalWav() {
  return Boolean(multimodalExtractWav?.checked);
}

function shouldPrepareMultimodalTimestampedSegments() {
  return Boolean(multimodalExtractSegments?.checked);
}

function shouldPrepareMultimodalImages() {
  return Boolean(multimodalExtractImages?.checked);
}

function hasSelectedMultimodalPreparationOutputs() {
  return (
    shouldPrepareMultimodalMp4() ||
    shouldPrepareMultimodalMp3() ||
    shouldPrepareMultimodalWav() ||
    shouldPrepareMultimodalTimestampedSegments() ||
    shouldPrepareMultimodalImages()
  );
}

function getMultimodalPreparationSource() {
  const videoFile = getMultimodalVideoFile();
  if (videoFile) {
    const videoPath = getMultimodalVideoPath();
    return videoPath ? { kind: "video_file", value: videoPath } : null;
  }

  const youtubeUrl = getMultimodalYoutubeUrl();
  if (youtubeUrl) {
    return { kind: "youtube", value: youtubeUrl };
  }

  return null;
}

function buildMultimodalYtdlpArgs() {
  const source = getMultimodalPreparationSource();
  const hasRequestedSourceOutputs =
    shouldPrepareMultimodalMp4() ||
    shouldPrepareMultimodalMp3() ||
    shouldPrepareMultimodalWav() ||
    shouldPrepareMultimodalImages();
  if (!source?.value || !hasRequestedSourceOutputs) return null;

  const cookiesFile = getMultimodalCookiesFile();
  const cookiesPath = getMultimodalCookiesPath();
  if (source.kind === "youtube" && cookiesFile && !cookiesPath) return null;
  const startSec = getMultimodalStartSec();
  const endSec = getMultimodalEndSec();
  const args = [
    "--source",
    source.value,
    "--output-dir",
    getMultimodalOutputDir("alignement"),
  ];
  if (source.kind === "youtube" && cookiesPath) {
    args.push("--cookies", cookiesPath);
  }
  if (startSec !== null) {
    args.push("--start-sec", String(startSec));
  }
  if (endSec !== null) {
    args.push("--end-sec", String(endSec));
  }
  if (shouldPrepareMultimodalMp4()) {
    args.push("--extract-mp4");
  }
  if (shouldPrepareMultimodalMp3()) {
    args.push("--extract-mp3");
  }
  if (shouldPrepareMultimodalWav()) {
    args.push("--extract-wav");
  }
  if (shouldPrepareMultimodalImages()) {
    args.push("--extract-frames", "--fps", String(getMultimodalFrameRateValue()), "--quality", getMultimodalFrameQualityValue());
  }
  return {
    scriptName: "alignement.py",
    args,
    outputDir: getMultimodalOutputDir("alignement"),
  };
}

function getPreferredAudioSource() {
  const audioFile = getMultimodalAudioFile();
  if (audioFile) {
    const audioPath = getMultimodalAudioPath();
    return audioPath ? { kind: "audio_file", value: audioPath } : null;
  }

  const preparedAudioPath = getMultimodalAudioPath();
  if (preparedAudioPath) {
    return { kind: "audio_file", value: preparedAudioPath };
  }

  const videoFile = getMultimodalVideoFile();
  if (videoFile) {
    const videoPath = getMultimodalVideoPath();
    return videoPath ? { kind: "video_file", value: videoPath } : null;
  }

  const preparedVideoPath = getMultimodalVideoPath();
  if (preparedVideoPath) {
    return { kind: "video_file", value: preparedVideoPath };
  }

  const youtubeUrl = getMultimodalYoutubeUrl();
  if (youtubeUrl) {
    return { kind: "youtube", value: youtubeUrl };
  }

  return null;
}

function getPreferredMotionSource() {
  const imagesDir = getMultimodalImagesDir();
  if (imagesDir) {
    return { kind: "images_dir", value: imagesDir };
  }

  return null;
}

function getPreferredAlignmentSource() {
  const imagesDir = getMultimodalImagesDir();
  if (imagesDir) {
    return { kind: "images_dir", value: imagesDir };
  }

  const videoFile = getMultimodalVideoFile();
  if (videoFile) {
    const videoPath = getMultimodalVideoPath();
    return videoPath ? { kind: "video_file", value: videoPath } : null;
  }

  const preparedVideoPath = getMultimodalVideoPath();
  if (preparedVideoPath) {
    return { kind: "video_file", value: preparedVideoPath };
  }

  const youtubeUrl = getMultimodalYoutubeUrl();
  if (youtubeUrl) {
    return { kind: "youtube", value: youtubeUrl };
  }

  return null;
}

function getSelectedMultimodalSegmentsFile() {
  return getSelectedFile(multimodalSegmentsFile);
}

function parsedToRowObjects(parsed) {
  if (!parsed?.headers?.length || !Array.isArray(parsed.rows)) {
    return [];
  }
  return parsed.rows.map((row) =>
    Object.fromEntries(parsed.headers.map((header, index) => [header, row[index] ?? ""]))
  );
}

function rowObjectsToParsed(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return { headers: [], rows: [] };
  }
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row || {}).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );
  return {
    headers,
    rows: rows.map((row) => headers.map((header) => row?.[header] ?? "")),
  };
}

function isValidAlignmentSegmentsParsed(parsed) {
  const headers = Array.isArray(parsed?.headers)
    ? parsed.headers.map((header) => String(header || "").trim().toLowerCase())
    : [];
  return ["start_sec", "end_sec", "text"].every((requiredHeader) => headers.includes(requiredHeader));
}

function isAnomalyOnlySegmentsFile(file) {
  const name = String(file?.name || "").trim().toLowerCase();
  return name.includes("segments_texte_anomalies");
}

function isValidAlignmentSegmentsSelection(file, parsed) {
  return Boolean(file) && isValidAlignmentSegmentsParsed(parsed) && !isAnomalyOnlySegmentsFile(file);
}

function isAlignmentAudioOverlayEnabled() {
  return Boolean(multimodalAlignOverlayAudio?.checked);
}

function getMultimodalSegmentsPath() {
  const selectedFile = getSelectedMultimodalSegmentsFile();
  if (
    selectedFile &&
    appState.multimodalSegmentsPreviewParsed?.headers?.length &&
    isValidAlignmentSegmentsSelection(selectedFile, appState.multimodalSegmentsPreviewParsed)
  ) {
    return getResolvedMultimodalPath("segments", selectedFile);
  }
  return getMultimodalGeneratedPath("segments");
}

function getMultimodalMotionFramesCsvPath() {
  return String(appState.multimodalResults?.mouvements?.framesCsvPath || "").trim();
}

function getMultimodalAudioAnomaliesCsvPath() {
  return String(appState.multimodalResults?.audio?.anomaliesCsvPath || "").trim();
}

function getMultimodalAudioPausesCsvPath() {
  return String(appState.multimodalResults?.audio?.pausesCsvPath || "").trim();
}

async function persistSelectedMultimodalFile(slot, input, statusElement) {
  const file = getSelectedFile(input);
  setMultimodalInputError(slot, "");

  if (!file) {
    setMultimodalPreparedPath(slot, "");
    setMultimodalInputPending(slot, false);
    renderMultimodalWorkspace();
    return "";
  }

  const nativePath = getNativeFilePath(file);
  if (nativePath) {
    setMultimodalPreparedPath(slot, nativePath);
    setMultimodalInputPending(slot, false);
    renderMultimodalWorkspace();
    return nativePath;
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    const message = `Impossible de préparer ${file.name || "ce fichier"} hors de l'application Tauri.`;
    setMultimodalPreparedPath(slot, "");
    setMultimodalInputError(slot, message);
    setMultimodalInputPending(slot, false);
    renderMultimodalWorkspace();
    return "";
  }

  setMultimodalInputPending(slot, true);
  setReadonlyStatus(statusElement, `Préparation locale de ${file.name || "ce fichier"}...`);

  try {
    const base64Data = await blobToBase64(file);
    const payload = await tauriInvoke("persist_multimodal_input", {
      slot,
      filename: file.name || `${slot}.bin`,
      data: base64Data,
    });
    const savedPath = String(payload?.savedPath || "").trim();
    setMultimodalPreparedPath(slot, savedPath);
    log(`[info] Fichier multimodal préparé (${slot}) : ${savedPath}`);
    return savedPath;
  } catch (error) {
    const message = error?.message || String(error);
    setMultimodalPreparedPath(slot, "");
    setMultimodalInputError(slot, `Préparation locale impossible : ${message}`);
    log(`[error] Préparation du fichier multimodal (${slot}) impossible : ${message}`);
    return "";
  } finally {
    setMultimodalInputPending(slot, false);
    renderMultimodalWorkspace();
  }
}

async function persistSelectedMultimodalComparisonVideo(side) {
  const normalizedSide = side === "b" ? "b" : "a";
  const input = getMultimodalComparisonVideoInput(normalizedSide);
  const statusElement = getMultimodalComparisonStatusElement(normalizedSide);
  const file = getSelectedFile(input);
  setMultimodalComparisonError(normalizedSide, "");
  resetMultimodalComparisonSourceRuntime(normalizedSide, { rerender: false });

  if (!file) {
    setMultimodalComparisonPreparedVideoPath(normalizedSide, "");
    renderMultimodalWorkspace();
    return "";
  }

  const nativePath = getNativeFilePath(file);
  if (nativePath) {
    setMultimodalComparisonPreparedVideoPath(normalizedSide, nativePath);
    renderMultimodalWorkspace();
    return nativePath;
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    const message = `Impossible de préparer la vidéo ${normalizedSide.toUpperCase()} hors de l'application Tauri.`;
    setMultimodalComparisonPreparedVideoPath(normalizedSide, "");
    setMultimodalComparisonError(normalizedSide, message);
    renderMultimodalWorkspace();
    return "";
  }

  setReadonlyStatus(statusElement, `Préparation locale de la vidéo ${normalizedSide.toUpperCase()}...`);

  try {
    const base64Data = await blobToBase64(file);
    const payload = await tauriInvoke("persist_multimodal_input", {
      slot: "video",
      filename: file.name || `video_${normalizedSide}.bin`,
      data: base64Data,
    });
    const savedPath = String(payload?.savedPath || "").trim();
    setMultimodalComparisonPreparedVideoPath(normalizedSide, savedPath);
    log(`[info] Vidéo comparaison ${normalizedSide.toUpperCase()} préparée : ${savedPath}`);
    return savedPath;
  } catch (error) {
    const message = error?.message || String(error);
    setMultimodalComparisonPreparedVideoPath(normalizedSide, "");
    setMultimodalComparisonError(normalizedSide, `Préparation locale impossible : ${message}`);
    log(`[error] Préparation de la vidéo ${normalizedSide.toUpperCase()} impossible : ${message}`);
    return "";
  } finally {
    renderMultimodalWorkspace();
  }
}

async function persistSelectedMultimodalImages() {
  const files = getSelectedMultimodalImageFiles();
  setMultimodalInputError("images", "");

  if (!files.length) {
    appState.multimodalSelectedImageFiles = [];
    appState.multimodalLocalPaths.imagesDir = "";
    appState.multimodalImagePaths = [];
    if (multimodalImagesFiles) {
      multimodalImagesFiles.value = "";
    }
    renderMultimodalWorkspace();
    return "";
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    setMultimodalInputError("images", "Impossible de préparer les images hors de l'application Tauri.");
    setMultimodalInputPending("images", false);
    renderMultimodalWorkspace();
    return "";
  }

  setMultimodalInputPending("images", true);
  if (multimodalImagesStatus) {
    setReadonlyStatus(multimodalImagesStatus, "Préparation locale des images...");
  }

  try {
    const payloadFiles = [];
    for (const file of files) {
      payloadFiles.push({
        filename: file.name || "image.bin",
        data: await blobToBase64(file)
      });
    }
    const payload = await tauriInvoke("persist_multimodal_image_batch", {
      files: payloadFiles
    });
    appState.multimodalLocalPaths.imagesDir = String(payload?.savedDir || "").trim();
    appState.multimodalImagePaths = Array.isArray(payload?.savedPaths)
      ? payload.savedPaths.map(String).sort((left, right) => naturalCompareValues(left, right))
      : [];
    return appState.multimodalLocalPaths.imagesDir;
  } catch (error) {
    const message = error?.message || String(error);
    setMultimodalInputError("images", `Préparation locale impossible : ${message}`);
    appState.multimodalLocalPaths.imagesDir = "";
    appState.multimodalImagePaths = [];
    return "";
  } finally {
    setMultimodalInputPending("images", false);
    renderMultimodalWorkspace();
  }
}

function getMultimodalFrameRateValue() {
  return multimodalFrameRate25?.checked ? 25 : 1;
}

function getMultimodalIntervalModeValue() {
  return multimodalIntervalMode?.value === "custom" ? "custom" : "full";
}

function getMultimodalStartSec() {
  if (getMultimodalIntervalModeValue() !== "custom") return null;
  return buildSecondsFromHms({
    hours: multimodalExtractStartHours?.value,
    minutes: multimodalExtractStartMinutes?.value,
    seconds: multimodalExtractStartSeconds?.value,
    defaultToZero: true,
  });
}

function getMultimodalEndSec() {
  if (getMultimodalIntervalModeValue() !== "custom") return null;
  return buildSecondsFromHms({
    hours: multimodalExtractEndHours?.value,
    minutes: multimodalExtractEndMinutes?.value,
    seconds: multimodalExtractEndSeconds?.value,
    defaultToZero: false,
  });
}

function getMultimodalFrameQualityValue() {
  return multimodalFrameQualityHigh?.checked ? "high" : "low";
}

function parseNonNegativeInteger(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback;
}

function buildSecondsFromHms({ hours, minutes, seconds, defaultToZero = false } = {}) {
  const rawHours = String(hours ?? "").trim();
  const rawMinutes = String(minutes ?? "").trim();
  const rawSeconds = String(seconds ?? "").trim();
  if (!rawHours && !rawMinutes && !rawSeconds) {
    return defaultToZero ? 0 : null;
  }
  const hh = parseNonNegativeInteger(rawHours || 0, 0);
  const mm = Math.min(59, parseNonNegativeInteger(rawMinutes || 0, 0));
  const ss = Math.min(59, parseNonNegativeInteger(rawSeconds || 0, 0));
  return (hh * 3600) + (mm * 60) + ss;
}

function formatHmsLabel(totalSeconds, { allowOpenEnded = false } = {}) {
  if (totalSeconds === null || totalSeconds === undefined) {
    return allowOpenEnded ? "fin" : "00:00:00";
  }
  const total = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function enforceExclusiveCheckboxPair(primary, secondary) {
  if (!(primary instanceof HTMLInputElement) || !(secondary instanceof HTMLInputElement)) return;
  primary.addEventListener("change", () => {
    if (primary.checked) {
      secondary.checked = false;
    } else if (!secondary.checked) {
      primary.checked = true;
    }
    renderMultimodalWorkspace();
  });
  secondary.addEventListener("change", () => {
    if (secondary.checked) {
      primary.checked = false;
    } else if (!primary.checked) {
      secondary.checked = true;
    }
    renderMultimodalWorkspace();
  });
}

function getMultimodalAudioAmplitudeFilterK() {
  const rawValue = Number(multimodalAudioAmplitudeFilterK?.value ?? 2.0);
  if (!Number.isFinite(rawValue) || rawValue < 0) return 2.0;
  return rawValue;
}

function buildMultimodalFrameExtractionArgs({ withSegments = false } = {}) {
  const source = getPreferredAlignmentSource();
  if (!source?.value) return null;

  const cookiesPath = source.kind === "youtube" ? getMultimodalCookiesPath() : "";
  const startSec = getMultimodalStartSec();
  const endSec = getMultimodalEndSec();
  const args = [
    "--source",
    source.value,
    "--fps",
    String(getMultimodalFrameRateValue()),
    "--quality",
    getMultimodalFrameQualityValue(),
    "--output-dir",
    getMultimodalOutputDir("alignement"),
  ];
  if (cookiesPath) {
    args.push("--cookies", cookiesPath);
  }
  if (startSec !== null) {
    args.push("--start-sec", String(startSec));
  }
  if (endSec !== null) {
    args.push("--end-sec", String(endSec));
  }
  if (withSegments) {
    const segmentsPath = getMultimodalSegmentsPath();
    if (!segmentsPath) return null;
    args.push("--segments-csv", segmentsPath);
    const motionFramesCsvPath = getMultimodalMotionFramesCsvPath();
    if (motionFramesCsvPath) {
      args.push("--motion-frames-csv", motionFramesCsvPath);
    }
    const audioAnomaliesCsvPath = getMultimodalAudioAnomaliesCsvPath();
    const audioPausesCsvPath = getMultimodalAudioPausesCsvPath();
    if (audioAnomaliesCsvPath && isAlignmentAudioOverlayEnabled()) {
      args.push("--audio-anomalies-csv", audioAnomaliesCsvPath);
    }
    if (audioPausesCsvPath && isAlignmentAudioOverlayEnabled()) {
      args.push("--audio-pauses-csv", audioPausesCsvPath);
    }
  }
  return {
    scriptName: "alignement.py",
    args,
    outputDir: getMultimodalOutputDir("alignement"),
  };
}

function buildMultimodalAlignArgs() {
  const request = buildMultimodalFrameExtractionArgs({ withSegments: true });
  if (!request) return null;
  if (multimodalAlignOverlayImages?.checked) request.args.push("--overlay-images");
  if (multimodalAlignOverlaySegments?.checked) request.args.push("--overlay-segments");
  if (multimodalAlignOverlayAudio?.checked) request.args.push("--overlay-audio");
  return request;
}

function buildMultimodalNodesArgs() {
  const alignResult = appState.multimodalResults?.alignement;
  const motionResult = appState.multimodalResults?.mouvements;
  const alignedCsv =
    String(alignResult?.alignmentCsvPath || "").trim() ||
    String(alignResult?.alignedSegmentsCsvPath || "").trim();
  const motionFramesCsv =
    String(motionResult?.framesCsvPath || "").trim();
  if (!alignedCsv || !motionFramesCsv) {
    return null;
  }
  const eventMode = String(multimodalNodesEventMode?.value || "threshold");
  const entropyK = Number(multimodalNodesEntropyK?.value);
  return {
    scriptName: "noeuds.py",
    args: [
      "--aligned-csv",
      alignedCsv,
      "--motion-frames-csv",
      motionFramesCsv,
      "--event-mode",
      eventMode,
      "--entropy-k",
      Number.isFinite(entropyK) ? String(entropyK) : "1.0",
      "--output-dir",
      getMultimodalOutputDir("noeuds"),
    ],
    outputDir: getMultimodalOutputDir("noeuds"),
  };
}

function buildMultimodalAudioArgs() {
  const source = getPreferredAudioSource();
  if (!source?.value) return null;

  const cookiesPath = source.kind === "youtube" ? getMultimodalCookiesPath() : "";
  const startSec = getMultimodalStartSec();
  const endSec = getMultimodalEndSec();
  const args = [
    "--source",
    source.value,
    "--output-dir",
    getMultimodalOutputDir("audio"),
  ];
  if (cookiesPath) {
    args.push("--cookies", cookiesPath);
  }
  if (startSec !== null) {
    args.push("--start-sec", String(startSec));
  }
  if (endSec !== null) {
    args.push("--end-sec", String(endSec));
  }
  args.push("--amplitude-filter-k", String(getMultimodalAudioAmplitudeFilterK()));
  args.push("--word-timestamps");
  return {
    scriptName: "audio.py",
    args,
    outputDir: getMultimodalOutputDir("audio"),
  };
}

function buildMultimodalMotionArgs() {
  const source = getPreferredMotionSource();
  if (!source?.value) return null;

  const cookiesPath = source.kind === "youtube" ? getMultimodalCookiesPath() : "";
  const startSec = getMultimodalStartSec();
  const endSec = getMultimodalEndSec();
  const args = [
    "--source",
    source.value,
    "--output-dir",
    getMultimodalOutputDir("mouvements"),
    "--sample-fps",
    String(getMultimodalFrameRateValue()),
    "--anatomy-backend",
    multimodalMotionAnatomyBackend?.value === "mediapipe" ? "mediapipe" : "opencv",
    "--anatomy-mode",
    multimodalMotionAnatomyMode?.value === "corps_entier" ? "corps_entier" : "visage",
    "--face-analysis-mode",
    multimodalMotionFaceAnalysisMode?.value === "multivisage"
      ? "multivisage"
      : multimodalMotionFaceAnalysisMode?.value === "manuel"
        ? "manuel"
        : "principal",
  ];
  const selectedFaceBox = getMultimodalSelectedFaceBoxArg();
  if (selectedFaceBox) {
    args.push("--selected-face-box", selectedFaceBox);
  }
  const selectedFaceSourceName = getMultimodalSelectedFaceSourceNameArg();
  if (selectedFaceSourceName) {
    args.push("--selected-face-source-name", selectedFaceSourceName);
  }
  const selectedFaceSourceIndex = getMultimodalSelectedFaceSourceIndexArg();
  if (selectedFaceSourceIndex) {
    args.push("--selected-face-source-index", selectedFaceSourceIndex);
  }
  if (cookiesPath) {
    args.push("--cookies", cookiesPath);
  }
  if (startSec !== null) {
    args.push("--start-sec", String(startSec));
  }
  if (endSec !== null) {
    args.push("--end-sec", String(endSec));
  }
  return {
    scriptName: "mouvements.py",
    args,
    outputDir: getMultimodalOutputDir("mouvements"),
  };
}

function buildMultimodalComparisonExtractionRequest(side) {
  const source = getMultimodalComparisonSource(side);
  if (!source?.value) return null;
  const caseDirs = buildMultimodalComparisonCaseDirs(side);
  const comparisonFps = getMultimodalComparisonFrameRateValue();
  const args = [
    "--source",
    source.value,
    "--output-dir",
    caseDirs.extraction,
    "--extract-mp4",
    "--extract-mp3",
    "--extract-frames",
    "--fps",
    String(comparisonFps),
    "--quality",
    getMultimodalFrameQualityValue(),
  ];
  const cookiesPath = source.kind === "youtube" ? getMultimodalCookiesPath() : "";
  const startSec = getMultimodalComparisonStartSec(side);
  const endSec = getMultimodalComparisonEndSec(side);
  if (cookiesPath) {
    args.push("--cookies", cookiesPath);
  }
  if (startSec !== null) {
    args.push("--start-sec", String(startSec));
  }
  if (endSec !== null) {
    args.push("--end-sec", String(endSec));
  }
  return {
    scriptName: "alignement.py",
    args,
    outputDir: caseDirs.extraction,
  };
}

function buildMultimodalComparisonAudioRequest(side, extractionArtifacts) {
  const caseDirs = buildMultimodalComparisonCaseDirs(side);
  const sourceValue =
    extractionArtifacts?.audioMp3Path ||
    extractionArtifacts?.videoPath ||
    getMultimodalComparisonSource(side)?.value ||
    "";
  if (!sourceValue) return null;
  return {
    scriptName: "audio.py",
    args: [
      "--source",
      sourceValue,
      "--output-dir",
      caseDirs.audio,
      "--amplitude-filter-k",
      String(getMultimodalAudioAmplitudeFilterK()),
      "--word-timestamps",
    ],
    outputDir: caseDirs.audio,
  };
}

function buildMultimodalComparisonMotionRequest(side, extractionArtifacts) {
  const caseDirs = buildMultimodalComparisonCaseDirs(side);
  const framesDir = String(extractionArtifacts?.framesDirPath || "").trim();
  if (!framesDir) return null;
  const anatomyMode = multimodalMotionAnatomyMode?.value === "corps_entier" ? "corps_entier" : "visage";
  const requestedFaceAnalysisMode = String(multimodalMotionFaceAnalysisMode?.value || "principal").trim();
  const faceAnalysisMode = requestedFaceAnalysisMode === "multivisage"
    ? "multivisage"
    : requestedFaceAnalysisMode === "manuel"
      ? "manuel"
      : "principal";
  const comparisonFps = getMultimodalComparisonFrameRateValue();
  const args = [
    "--source",
    framesDir,
    "--output-dir",
    caseDirs.mouvements,
    "--sample-fps",
    String(comparisonFps),
    "--anatomy-backend",
    multimodalMotionAnatomyBackend?.value === "mediapipe" ? "mediapipe" : "opencv",
    "--anatomy-mode",
    anatomyMode,
    "--face-analysis-mode",
    faceAnalysisMode,
  ];
  if (faceAnalysisMode === "manuel") {
    const selection = getMultimodalComparisonFaceSelection(side);
    const selectedFaceBox = formatFaceSelectionBoxArg(selection);
    const selectedFaceSourceName = formatFaceSelectionSourceNameArg(selection);
    const selectedFaceSourceIndex = formatFaceSelectionSourceIndexArg(selection);
    if (selectedFaceBox) {
      args.push("--selected-face-box", selectedFaceBox);
    }
    if (selectedFaceSourceName) {
      args.push("--selected-face-source-name", selectedFaceSourceName);
    }
    if (selectedFaceSourceIndex) {
      args.push("--selected-face-source-index", selectedFaceSourceIndex);
    }
  }
  return {
    scriptName: "mouvements.py",
    args,
    outputDir: caseDirs.mouvements,
  };
}

function buildMultimodalComparisonAlignRequest(side, extractionArtifacts, audioArtifacts, motionArtifacts) {
  const caseDirs = buildMultimodalComparisonCaseDirs(side);
  const framesDir = String(extractionArtifacts?.framesDirPath || "").trim();
  const segmentsCsvPath = String(audioArtifacts?.segmentsGlobalCsvPath || "").trim();
  if (!framesDir || !segmentsCsvPath) return null;
  const comparisonFps = getMultimodalComparisonFrameRateValue();
  const args = [
    "--source",
    framesDir,
    "--output-dir",
    caseDirs.alignement,
    "--fps",
    String(comparisonFps),
    "--quality",
    getMultimodalFrameQualityValue(),
    "--segments-csv",
    segmentsCsvPath,
  ];
  if (motionArtifacts?.framesCsvPath) {
    args.push("--motion-frames-csv", motionArtifacts.framesCsvPath);
  }
  if (audioArtifacts?.anomaliesCsvPath) {
    args.push("--audio-anomalies-csv", audioArtifacts.anomaliesCsvPath);
  }
  if (audioArtifacts?.pausesCsvPath) {
    args.push("--audio-pauses-csv", audioArtifacts.pausesCsvPath);
  }
  return {
    scriptName: "alignement.py",
    args,
    outputDir: caseDirs.alignement,
  };
}

function buildMultimodalComparisonAbRequest(caseA, caseB) {
  const outputDir = getMultimodalComparisonOutputDir();
  const alignedCsvA = String(caseA?.align?.alignedSegmentsCsvPath || "").trim();
  const alignedCsvB = String(caseB?.align?.alignedSegmentsCsvPath || "").trim();
  if (!alignedCsvA || !alignedCsvB) return null;
  const args = [
    "--aligned-csv-a",
    alignedCsvA,
    "--aligned-csv-b",
    alignedCsvB,
    "--label-a",
    String(caseA?.label || "Vidéo A"),
    "--label-b",
    String(caseB?.label || "Vidéo B"),
  ];
  const pausesCsvA = String(caseA?.audio?.pausesCsvPath || "").trim();
  const pausesCsvB = String(caseB?.audio?.pausesCsvPath || "").trim();
  if (pausesCsvA) {
    args.push("--audio-pauses-csv-a", pausesCsvA);
  }
  if (pausesCsvB) {
    args.push("--audio-pauses-csv-b", pausesCsvB);
  }
  args.push("--output-dir", outputDir);
  return {
    scriptName: "comparaison_ab.py",
    args,
    outputDir,
  };
}

function getParsedMotionSummary() {
  const artifact = appState.multimodalResults?.mouvements?.summaryJsonArtifact;
  if (!artifact) return null;
  try {
    return JSON.parse(artifactDataToText(artifact));
  } catch (_error) {
    return null;
  }
}

function updateMotionRunStatusFromSummary() {
  const summary = getParsedMotionSummary();
  if (!summary) return;

  const requestedBackend = String(summary.anatomy_backend_requested || "").trim();
  const effectiveBackend = String(summary.anatomy_backend_effective || "").trim();
  const faceAnalysisMode = String(summary.face_analysis_mode || "").trim();
  const manualIdentityBackend = String(summary.manual_identity_backend || "").trim();
  const manualIdentityWarning = String(summary.manual_identity_warning || "").trim();
  const multifaceRows = Number(summary.multiface_rows);
  const warning = String(summary.anatomy_backend_warning || "").trim();
  const motionRows = getParsedMotionRows() || [];
  const parts = [];

  if (requestedBackend && effectiveBackend) {
    if (requestedBackend === effectiveBackend) {
      parts.push(`backend ${effectiveBackend} utilisé`);
    } else {
      parts.push(`backend demandé ${requestedBackend}, fallback ${effectiveBackend}`);
    }
  }
  if (faceAnalysisMode) {
    parts.push(
      faceAnalysisMode === "multivisage"
        ? "mode multivisage"
        : faceAnalysisMode === "manuel"
          ? "mode sélection souris"
          : "mode visage principal"
    );
  }
  if (faceAnalysisMode === "manuel" && manualIdentityBackend) {
    parts.push(`ré-identification ${manualIdentityBackend}`);
  }
  if (faceAnalysisMode === "manuel" && motionRows.length) {
    const trackedRows = motionRows.filter((row) => {
      const status = String(row?.tracked_face_status || "").trim().toLowerCase();
      return Boolean(status) && status !== "attente image de référence";
    });
    const lockedRows = trackedRows.filter((row) => String(row?.tracked_face_locked || "").trim().toLowerCase() === "oui");
    const lostRows = trackedRows.filter((row) => String(row?.tracked_face_lost || "").trim().toLowerCase() === "oui");
    const confidenceValues = trackedRows
      .map((row) => Number(row?.tracked_face_confidence))
      .filter((value) => Number.isFinite(value) && value > 0);
    const identityValues = trackedRows
      .map((row) => Number(row?.tracked_face_identity_similarity))
      .filter((value) => Number.isFinite(value) && value > 0);
    if (trackedRows.length) {
      parts.push(`${lockedRows.length}/${trackedRows.length} transitions verrouillées`);
    }
    if (confidenceValues.length) {
      const confidenceMean = confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length;
      parts.push(`confiance moyenne ${(confidenceMean * 100).toFixed(0)}%`);
    }
    if (identityValues.length) {
      const identityMean = identityValues.reduce((sum, value) => sum + value, 0) / identityValues.length;
      parts.push(`similarité identité moyenne ${(identityMean * 100).toFixed(0)}%`);
    }
    if (lostRows.length) {
      parts.push(`${lostRows.length} transition(s) perdues`);
    }
  }
  if (Number.isFinite(multifaceRows) && multifaceRows > 0) {
    parts.push(`${multifaceRows} lignes exportées dans mouvements_multivisage.csv`);
  }
  if (warning) {
    parts.push(warning);
  }
  if (faceAnalysisMode === "manuel" && manualIdentityWarning) {
    parts.push(manualIdentityWarning);
  }

  if (parts.length) {
    setReadonlyStatus(multimodalMotionRunStatus, parts.join(" · "), {
      isError: requestedBackend === "mediapipe" && effectiveBackend !== "mediapipe",
    });
  }
}

function renderMultimodalJsonBlock(container, jsonText, emptyMessage) {
  clearContainer(container);

  if (!jsonText) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const pre = document.createElement("pre");
  pre.className = "readonly-field";
  try {
    pre.textContent = JSON.stringify(JSON.parse(jsonText), null, 2);
  } catch (_error) {
    pre.textContent = jsonText;
  }
  container.appendChild(pre);
}

function renderMultimodalAudioResults() {
  const audioResult = appState.multimodalResults?.audio;

  clearContainer(multimodalAudioPausesPlot);
  if (audioResult?.pausesPngArtifact) {
    const image = document.createElement("img");
    image.className = "result-image";
    image.alt = "Pauses avant segment";
    image.src = artifactDataToObjectUrl(audioResult.pausesPngArtifact);
    multimodalAudioPausesPlot.appendChild(image);
  } else {
    multimodalAudioPausesPlot.appendChild(createEmptyState("Aucun graphe des pauses n'est disponible."));
  }

  clearContainer(multimodalAudioSpeechRatePlot);
  if (audioResult?.speechRatePngArtifact) {
    const image = document.createElement("img");
    image.className = "result-image";
    image.alt = "Débit de parole";
    image.src = artifactDataToObjectUrl(audioResult.speechRatePngArtifact);
    multimodalAudioSpeechRatePlot.appendChild(image);
  } else {
    multimodalAudioSpeechRatePlot.appendChild(createEmptyState("Aucun graphe du débit de parole n'est disponible."));
  }

  clearContainer(multimodalAudioAnomaliesPlot);
  if (audioResult?.anomaliesPngArtifact) {
    const image = document.createElement("img");
    image.className = "result-image";
    image.alt = "Anomalies audio";
    image.src = artifactDataToObjectUrl(audioResult.anomaliesPngArtifact);
    multimodalAudioAnomaliesPlot.appendChild(image);
  } else {
    multimodalAudioAnomaliesPlot.appendChild(createEmptyState("Aucun graphe d'anomalies audio n'est disponible."));
  }

  renderTable(
    multimodalAudioAnomaliesConcordancier,
    audioResult?.anomaliesConcordancierCsvArtifact ? parseCsv(artifactDataToText(audioResult.anomaliesConcordancierCsvArtifact)) : null,
    {
      title: "Concordancier des segments synchronisés sur les anomalies",
      maxRows: 40,
      emptyMessage: "Aucun concordancier d'anomalies n'est disponible."
    }
  );

  renderTable(
    multimodalAudioTable,
    audioResult?.segmentsCsvArtifact ? parseCsv(artifactDataToText(audioResult.segmentsCsvArtifact)) : null,
    {
      title: "Segments transcrits et débit de parole",
      maxRows: 40,
      emptyMessage: "Aucun segment transcrit n'est disponible."
    }
  );
}

function getParsedMultimodalComparisonAbSummary() {
  const artifact = appState.multimodalComparisonAB?.result?.summaryJsonArtifact;
  if (!artifact) return null;
  try {
    const parsed = JSON.parse(artifactDataToText(artifact));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_error) {
    return null;
  }
}

function getParsedMultimodalComparisonAbTimeline() {
  const artifact = appState.multimodalComparisonAB?.result?.timelineCsvArtifact;
  if (!artifact) return null;
  return parseCsv(artifactDataToText(artifact));
}

function getParsedMultimodalComparisonAbTimelineRows() {
  const parsed = getParsedMultimodalComparisonAbTimeline();
  return parsed ? rowsFromParsedCsv(parsed) : [];
}

function getParsedMultimodalComparisonAbIndicators() {
  const artifact = appState.multimodalComparisonAB?.result?.indicatorsCsvArtifact;
  if (!artifact) return null;
  return parseCsv(artifactDataToText(artifact));
}

function remapParsedHeaders(parsed, headerMap = {}) {
  if (!parsed?.headers?.length || !Array.isArray(parsed.rows)) {
    return parsed;
  }
  return {
    headers: parsed.headers.map((header) => headerMap[header] || header),
    rows: parsed.rows,
  };
}

function selectAndRemapParsedHeaders(parsed, allowedHeaders = [], headerMap = {}) {
  if (!parsed?.headers?.length || !Array.isArray(parsed.rows)) {
    return parsed;
  }
  const selectedIndexes = parsed.headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => !allowedHeaders.length || allowedHeaders.includes(header));
  return {
    headers: selectedIndexes.map(({ header }) => headerMap[header] || header),
    rows: parsed.rows.map((row) => selectedIndexes.map(({ index }) => row[index] ?? "")),
  };
}

function getMultimodalComparisonCase(side) {
  const result = appState.multimodalComparisonAB?.result;
  if (!result) return null;
  return side === "b" ? result.caseB || null : result.caseA || null;
}

function getParsedMultimodalComparisonCaseMotionRows(side) {
  const caseData = getMultimodalComparisonCase(side);
  const framesCsvPath = String(caseData?.motion?.framesCsvPath || "").trim();
  if (!framesCsvPath) return [];
  const artifact = findArtifactForAbsolutePath(
    caseData?.motion?.artifacts || [],
    caseData?.motion?.outputDir || "",
    framesCsvPath
  );
  if (!artifact) return [];
  return rowsFromParsedCsv(parseCsv(artifactDataToText(artifact)));
}

function getParsedMultimodalComparisonCaseAlignmentRows(side) {
  const caseData = getMultimodalComparisonCase(side);
  const alignmentArtifact = caseData?.align?.alignmentCsvArtifact
    || findArtifactForAbsolutePath(
      caseData?.align?.artifacts || [],
      caseData?.align?.outputDir || "",
      caseData?.align?.alignmentCsvPath || ""
    );
  if (!alignmentArtifact) return [];
  return rowsFromParsedCsv(parseCsv(artifactDataToText(alignmentArtifact)));
}

function getParsedMultimodalComparisonCaseAudioAnomalyRows(side) {
  const caseData = getMultimodalComparisonCase(side);
  const anomalyArtifact = findArtifactForAbsolutePath(
    caseData?.audio?.artifacts || [],
    caseData?.audio?.outputDir || "",
    caseData?.audio?.anomaliesCsvPath || ""
  );
  if (!anomalyArtifact) return [];
  return rowsFromParsedCsv(parseCsv(artifactDataToText(anomalyArtifact)));
}

function getParsedMultimodalComparisonCasePauseRows(side) {
  const caseData = getMultimodalComparisonCase(side);
  const pauseArtifact = findArtifactForAbsolutePath(
    caseData?.audio?.artifacts || [],
    caseData?.audio?.outputDir || "",
    caseData?.audio?.pausesCsvPath || ""
  );
  if (!pauseArtifact) return [];
  return rowsFromParsedCsv(parseCsv(artifactDataToText(pauseArtifact)));
}

function getParsedMultimodalComparisonCaseTimelineData(side) {
  return buildAlignmentTimelineDataFromRows(
    getParsedMultimodalComparisonCaseAlignmentRows(side),
    getParsedMultimodalComparisonCaseMotionRows(side),
    getParsedMultimodalComparisonCaseAudioAnomalyRows(side),
    getParsedMultimodalComparisonCasePauseRows(side),
  );
}

function findMultimodalComparisonCaseMotionRow(side, frameId, timeSec) {
  const rows = getParsedMultimodalComparisonCaseMotionRows(side);
  if (!rows.length) return null;
  if (Number.isFinite(frameId)) {
    const byFrame = rows.find((row) => Number(row?.frame_index) === frameId);
    if (byFrame) return byFrame;
  }
  if (!Number.isFinite(timeSec)) return null;
  return getClosestMotionRowByTime(rows, timeSec);
}

function resolveMultimodalComparisonCaseImageSource(side, motionRow, requestedView) {
  const caseData = getMultimodalComparisonCase(side);
  const config = getAlignmentImageViewConfig(requestedView);
  const fallbackPath = String(motionRow?.frame_preview_path || motionRow?.image_path || "").trim();
  const requestedPath = String(motionRow?.[config.motionPathKey] || "").trim();
  const absolutePath = requestedPath || fallbackPath;
  const effectiveLabel = requestedPath ? config.label : "Image brute";
  const artifact = absolutePath
    ? findArtifactForAbsolutePath(caseData?.motion?.artifacts || [], caseData?.motion?.outputDir || "", absolutePath)
    : null;
  const src = artifact ? artifactDataToObjectUrl(artifact) : maybeCreateLocalFileUrl(absolutePath);
  return {
    src,
    label: effectiveLabel,
    absolutePath,
  };
}

function resolveMultimodalComparisonCaseImageSourceForMotionRow(side, motionRow, requestedView) {
  return resolveMultimodalComparisonCaseImageSource(side, motionRow, requestedView);
}

function formatComparisonNumber(value, digits = 3) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(digits) : "—";
}

function buildMultimodalComparisonAbMomentRows(rows) {
  const moments = [];
  let previousKey = "";
  rows.forEach((row) => {
    const key = [
      String(row.segment_a_id || "").trim(),
      String(row.segment_b_id || "").trim(),
      String(row.nearest_frame_a_id || "").trim(),
      String(row.nearest_frame_b_id || "").trim(),
      String(row.anomalie_audio_a || "").trim(),
      String(row.anomalie_audio_b || "").trim(),
    ].join("|");
    if (!key || key === previousKey) return;
    previousKey = key;
    moments.push(row);
  });
  return moments;
}

function renderMultimodalComparisonAbSummaryResult(container, summary) {
  clearContainer(container);
  if (!summary) {
    container.appendChild(createEmptyState("Aucun résumé de comparaison A/B n'est disponible."));
    return;
  }

  const block = document.createElement("div");
  block.className = "section-stack";

  const meta = document.createElement("div");
  meta.className = "readonly-field";
  meta.textContent = [
    `${summary?.labels?.a || "A"} · durée : ${Number(summary?.durations_sec?.a || 0).toFixed(2)} s · segments : ${summary?.counts?.segments_a ?? 0}`,
    `${summary?.labels?.b || "B"} · durée : ${Number(summary?.durations_sec?.b || 0).toFixed(2)} s · segments : ${summary?.counts?.segments_b ?? 0}`,
    `Écart mouvement moyen (B - A) : ${summary?.key_differences?.motion_mean_delta ?? ""}`,
    `Écart entropie directionnelle (B - A) : ${summary?.key_differences?.directional_entropy_delta ?? ""}`,
    `Écart débit de parole (B - A) : ${summary?.key_differences?.speech_rate_delta ?? ""}`,
    `Écart ratio anomalies audio (B - A) : ${summary?.key_differences?.audio_anomaly_rate_delta ?? ""}`,
  ].join("\n");
  block.appendChild(meta);
  container.appendChild(block);
}

function createMultimodalComparisonAbColumn(side, row, requestedView) {
  const label = side === "b" ? "Vidéo B" : "Vidéo A";
  const suffix = side === "b" ? "b" : "a";
  const section = document.createElement("section");
  section.className = "comparison-ab-column";

  const title = document.createElement("h5");
  title.textContent = label;
  section.appendChild(title);

  const frameId = Number(row[`nearest_frame_${suffix}_id`]);
  const timeSec = Number(row[`time_${suffix}_sec`]);
  const motionRow = findMultimodalComparisonCaseMotionRow(suffix, frameId, timeSec);
  if (motionRow) {
    const resolvedImage = resolveMultimodalComparisonCaseImageSource(suffix, motionRow, requestedView);
    if (resolvedImage.src) {
      section.appendChild(
        createPreviewableImage({
          src: resolvedImage.src,
          alt: `${label} · image synchronisée`,
          title: `${label} · image synchronisée`,
          kicker: `Comparaison A/B · ${resolvedImage.label}`,
        })
      );
      const caption = document.createElement("p");
      caption.className = "result-gallery-caption";
      caption.textContent = [
        Number.isFinite(frameId) ? `image ${frameId}` : "",
        Number.isFinite(timeSec) ? `${timeSec.toFixed(2)} s` : "",
        resolvedImage.label,
      ].filter(Boolean).join(" · ");
      section.appendChild(caption);
    }
  }

  const textBlock = document.createElement("p");
  textBlock.className = "comparison-ab-text";
  textBlock.textContent = String(row[`text_${suffix}`] || "").trim() || "Aucun segment actif à ce moment.";
  section.appendChild(textBlock);

  const meta = document.createElement("div");
  meta.className = "readonly-field";
  meta.textContent = [
    `Segment : ${String(row[`segment_${suffix}_id`] || "").trim() || "—"}`,
    `Temps : ${Number.isFinite(timeSec) ? `${timeSec.toFixed(2)} s` : "—"}`,
    `Débit de parole : ${formatComparisonNumber(row[`words_per_sec_${suffix}`], 2)}`,
    `Anomalie audio : ${String(row[`anomalie_audio_${suffix}`] || "").trim() || "non"}`,
    `Mouvement moyen : ${formatComparisonNumber(row[`motion_mean_${suffix}`])}`,
    `Entropie directionnelle : ${formatComparisonNumber(row[`entropy_${suffix}`])}`,
    `Direction : ${String(row[`direction_${suffix}`] || "").trim() || "—"}`,
  ].join("\n");
  section.appendChild(meta);

  return section;
}

function renderMultimodalComparisonAbAlignedView(container) {
  clearContainer(container);
  const summary = getParsedMultimodalComparisonAbSummary();
  const timelineA = getParsedMultimodalComparisonCaseTimelineData("a");
  const timelineB = getParsedMultimodalComparisonCaseTimelineData("b");
  const motionRowsA = getParsedMultimodalComparisonCaseMotionRows("a");
  const motionRowsB = getParsedMultimodalComparisonCaseMotionRows("b");
  const hasA = timelineA?.tracks && Object.values(timelineA.tracks).some((items) => Array.isArray(items) && items.length);
  const hasB = timelineB?.tracks && Object.values(timelineB.tracks).some((items) => Array.isArray(items) && items.length);

  if (!hasA && !hasB) {
    container.appendChild(createEmptyState("Aucune timeline d'alignement A/B n'est disponible."));
    return;
  }

  const sections = [
    {
      side: "a",
      heading: "Vidéo A",
      sourceLabel: String(summary?.labels?.a || "Vidéo A"),
      timeline: timelineA,
      motionRows: motionRowsA,
      emptyMessage: "Aucune timeline d'alignement n'est disponible pour la vidéo A.",
    },
    {
      side: "b",
      heading: "Vidéo B",
      sourceLabel: String(summary?.labels?.b || "Vidéo B"),
      timeline: timelineB,
      motionRows: motionRowsB,
      emptyMessage: "Aucune timeline d'alignement n'est disponible pour la vidéo B.",
    },
  ];

  const tables = document.createElement("div");
  tables.className = "comparison-ab-timeline-tables";

  sections.forEach((sectionConfig) => {
    const section = document.createElement("section");
    section.className = "card section-card comparison-ab-timeline-card";

    const header = document.createElement("div");
    header.className = "comparison-ab-timeline-header";

    const titleWrap = document.createElement("div");
    const title = document.createElement("h4");
    title.className = "comparison-ab-timeline-title";
    title.textContent = sectionConfig.heading;
    titleWrap.appendChild(title);

    const subtitle = document.createElement("p");
    subtitle.className = "comparison-ab-timeline-source";
    subtitle.textContent = sectionConfig.sourceLabel;
    titleWrap.appendChild(subtitle);

    header.appendChild(titleWrap);
    section.appendChild(header);

    const timelineContainer = document.createElement("div");
    timelineContainer.className = "comparison-ab-timeline-table";
    section.appendChild(timelineContainer);
    renderAlignmentTimelineLike(timelineContainer, {
      timeline: sectionConfig.timeline,
      motionRows: sectionConfig.motionRows,
      requestedView: getSelectedAlignmentImageView(),
      imageTrackViews: ["brute", "magnitude", "entropie", "hsv", "vecteurs", "superposition", "anatomie"],
      showAudioTrack: true,
      showPauseTrack: true,
      resolveMotionImageSource: (motionRow, view) =>
        resolveMultimodalComparisonCaseImageSourceForMotionRow(sectionConfig.side, motionRow, view),
      emptyMessage: sectionConfig.emptyMessage,
      kickerPrefix: "Comparaison A/B",
      summaryText: `Timeline multimodale · ${sectionConfig.heading}`,
      showAudioTrack: true,
      showPauseTrack: true,
      timelineScaleOverride: 180,
      curveModeOverride: "raw",
    });

    tables.appendChild(section);
  });

  container.appendChild(tables);
}

function createMultimodalComparisonAbSettingsBlock(title, lines = []) {
  const block = document.createElement("section");
  block.className = "comparison-ab-settings-block";

  const heading = document.createElement("h5");
  heading.textContent = title;
  block.appendChild(heading);

  lines
    .map((line) => String(line || "").trim())
    .filter(Boolean)
    .forEach((line) => {
      const field = document.createElement("p");
      field.className = "readonly-field";
      field.textContent = line;
      block.appendChild(field);
    });

  return block;
}

function getMultimodalComparisonFaceAnalysisLabel() {
  const anatomyMode = multimodalMotionAnatomyMode?.value === "corps_entier" ? "corps_entier" : "visage";
  if (anatomyMode === "corps_entier") {
    return "corps entier";
  }
  const rawValue = String(multimodalMotionFaceAnalysisMode?.value || "principal").trim();
  if (rawValue === "multivisage") return "multivisage";
  if (rawValue === "manual") return "sélection à la souris";
  return "visage principal";
}

function renderMultimodalComparisonAbSettings() {
  if (!multimodalCompareAbSettingsContent) return;
  clearContainer(multimodalCompareAbSettingsContent);

  const sections = document.createElement("div");
  sections.className = "comparison-ab-settings-sections";

  const comparisonFps = getMultimodalComparisonFrameRateValue();
  const qualityLabel = getMultimodalFrameQualityValue() === "high"
    ? "très haute définition (1920 px)"
    : "définition standard (1024 px)";
  const anatomyBackendLabel = multimodalMotionAnatomyBackend?.value === "mediapipe" ? "MediaPipe" : "OpenCV";
  const anatomyModeLabel = multimodalMotionAnatomyMode?.value === "corps_entier" ? "corps entier" : "visage";
  const startA = getMultimodalComparisonStartSec("a");
  const endA = getMultimodalComparisonEndSec("a");
  const startB = getMultimodalComparisonStartSec("b");
  const endB = getMultimodalComparisonEndSec("b");
  const sourceA = getMultimodalComparisonLabel("a");
  const sourceB = getMultimodalComparisonLabel("b");

  sections.appendChild(createMultimodalComparisonAbSettingsBlock("Extraction et comparaison", [
    `Vidéo A : ${sourceA} · ${startA === null && endA === null ? "toute la vidéo" : `${formatHmsLabel(startA)} → ${formatHmsLabel(endA, { allowOpenEnded: true })}`}`,
    `Vidéo B : ${sourceB} · ${startB === null && endB === null ? "toute la vidéo" : `${formatHmsLabel(startB)} → ${formatHmsLabel(endB, { allowOpenEnded: true })}`}`,
    `Cadence A/B : ${comparisonFps} image${comparisonFps > 1 ? "s" : ""}/seconde`,
    `Dossier de sortie : ${getMultimodalComparisonOutputDir()}`,
  ]));

  sections.appendChild(createMultimodalComparisonAbSettingsBlock("Audio", [
    `Anomalies audio : moyenne ± ${getMultimodalAudioAmplitudeFilterK()} écart-type`,
    "Fenêtre audio : 1 seconde",
    "Pistes audio rendues : anomalies audio et pauses",
  ]));

  sections.appendChild(createMultimodalComparisonAbSettingsBlock("Images et mouvements", [
    `Qualité d'image : ${qualityLabel}`,
    "Rendus affichés : image brute, magnitude, entropie directionnelle, HSV, vecteurs, superposition, annotée",
    `Backend anatomique : ${anatomyBackendLabel}`,
    `Zone d'analyse : ${anatomyModeLabel}`,
    `Analyse visage : ${getMultimodalComparisonFaceAnalysisLabel()}`,
  ]));

  sections.appendChild(createMultimodalComparisonAbSettingsBlock("Lecture de la timeline", [
    `Zoom timeline : ${getSelectedAlignmentTimelineScale()} px/seconde`,
    "Courbes indicateurs : brut",
    "Pistes affichées : images, texte, pauses, audio, mouvement moyen, entropie directionnelle",
  ]));

  multimodalCompareAbSettingsContent.appendChild(sections);
}

function renderMultimodalComparisonAbResults() {
  const result = appState.multimodalComparisonAB?.result;
  const summary = getParsedMultimodalComparisonAbSummary();

  if (multimodalCompareAbSettingsPanel) {
    multimodalCompareAbSettingsPanel.hidden = true;
  }
  if (multimodalCompareAbToggleSettingsBtn) {
    multimodalCompareAbToggleSettingsBtn.textContent = "Paramètres";
    multimodalCompareAbToggleSettingsBtn.setAttribute("aria-pressed", "false");
  }
  if (multimodalCompareAbResultsCard) {
    multimodalCompareAbResultsCard.classList.toggle("is-fullscreen", isMultimodalComparisonAbFullscreen());
  }
  if (document?.body) {
    document.body.classList.toggle("comparison-ab-fullscreen-open", isMultimodalComparisonAbFullscreen());
  }
  renderMultimodalComparisonAbSummaryResult(
    multimodalCompareAbSummary,
    summary
  );
  renderMultimodalComparisonAbAlignedView(multimodalCompareAbAlignedView);

  const labelA = String(summary?.labels?.a || "Vidéo A").trim() || "Vidéo A";
  const labelB = String(summary?.labels?.b || "Vidéo B").trim() || "Vidéo B";
  const timelineHeaderMap = {
    time_a_sec: `Repère début ${labelA} (s)`,
    time_a_end_sec: `Temps fin ${labelA} (s)`,
    segment_a_id: `Segment ${labelA}`,
    text_a: `Texte ${labelA}`,
    motion_mean_a: `Mouvement moyen ${labelA}`,
    entropy_a: `Entropie directionnelle ${labelA}`,
    motion_energy_a: `Énergie de mouvement ${labelA}`,
    words_per_sec_a: `Débit de parole ${labelA}`,
    anomalie_audio_a: `Anomalie audio ${labelA}`,
    direction_a: `Direction ${labelA}`,
    nearest_frame_a_id: `Image ${labelA}`,
    time_b_sec: `Repère début ${labelB} (s)`,
    time_b_end_sec: `Temps fin ${labelB} (s)`,
    segment_b_id: `Segment ${labelB}`,
    text_b: `Texte ${labelB}`,
    motion_mean_b: `Mouvement moyen ${labelB}`,
    entropy_b: `Entropie directionnelle ${labelB}`,
    motion_energy_b: `Énergie de mouvement ${labelB}`,
    words_per_sec_b: `Débit de parole ${labelB}`,
    anomalie_audio_b: `Anomalie audio ${labelB}`,
    direction_b: `Direction ${labelB}`,
    nearest_frame_b_id: `Image ${labelB}`,
  };
  const timelineVisibleHeaders = [
    "time_a_sec",
    "time_a_end_sec",
    "segment_a_id",
    "text_a",
    "motion_mean_a",
    "entropy_a",
    "motion_energy_a",
    "words_per_sec_a",
    "anomalie_audio_a",
    "direction_a",
    "nearest_frame_a_id",
    "time_b_sec",
    "time_b_end_sec",
    "segment_b_id",
    "text_b",
    "motion_mean_b",
    "entropy_b",
    "motion_energy_b",
    "words_per_sec_b",
    "anomalie_audio_b",
    "direction_b",
    "nearest_frame_b_id",
  ];

  const indicatorsHeaderMap = {
    indicator: "Indicateur",
    unite: "Unité",
    [`${labelA}_mean`]: `${labelA} · moyenne`,
    [`${labelA}_std`]: `${labelA} · écart-type`,
    [`${labelA}_min`]: `${labelA} · min`,
    [`${labelA}_max`]: `${labelA} · max`,
    [`${labelB}_mean`]: `${labelB} · moyenne`,
    [`${labelB}_std`]: `${labelB} · écart-type`,
    [`${labelB}_min`]: `${labelB} · min`,
    [`${labelB}_max`]: `${labelB} · max`,
    delta_b_minus_a: `Écart ${labelB} - ${labelA}`,
  };

  renderTable(
    multimodalCompareAbTimelineTable,
    result?.timelineCsvArtifact
      ? selectAndRemapParsedHeaders(getParsedMultimodalComparisonAbTimeline(), timelineVisibleHeaders, timelineHeaderMap)
      : null,
    {
      title: "Timeline A/B",
      maxRows: 101,
      emptyMessage: "Aucune timeline A/B n'est disponible.",
    }
  );

  renderTable(
    multimodalCompareAbIndicatorsTable,
    result?.indicatorsCsvArtifact
      ? remapParsedHeaders(getParsedMultimodalComparisonAbIndicators(), indicatorsHeaderMap)
      : null,
    {
      title: "Indicateurs comparés",
      maxRows: 40,
      emptyMessage: "Aucun tableau d'indicateurs comparés n'est disponible.",
    }
  );
}

function getParsedSegmentsSourceRows() {
  const selectedFile = getSelectedMultimodalSegmentsFile();
  if (
    selectedFile &&
    appState.multimodalSegmentsPreviewParsed?.headers?.length &&
    isValidAlignmentSegmentsParsed(appState.multimodalSegmentsPreviewParsed)
  ) {
    return parsedToRowObjects(appState.multimodalSegmentsPreviewParsed);
  }

  const audioSegmentsArtifact =
    appState.multimodalResults?.audio?.segmentsGlobalCsvArtifact
    || appState.multimodalResults?.audio?.segmentsCsvArtifact;
  if (audioSegmentsArtifact) {
    return parsedToRowObjects(parseCsv(artifactDataToText(audioSegmentsArtifact)));
  }

  if (appState.multimodalSegmentsPreviewParsed?.headers?.length) {
    return parsedToRowObjects(appState.multimodalSegmentsPreviewParsed);
  }

  return [];
}

function getParsedAudioAnomalyRows() {
  if (!isAlignmentAudioOverlayEnabled()) return [];
  const artifact = appState.multimodalResults?.audio?.anomaliesCsvArtifact;
  if (!artifact) return [];
  return parsedToRowObjects(parseCsv(artifactDataToText(artifact)));
}

function getParsedAudioPauseRows() {
  if (!isAlignmentAudioOverlayEnabled()) return [];
  const artifact = appState.multimodalResults?.audio?.pausesCsvArtifact;
  if (!artifact) return [];
  return parsedToRowObjects(parseCsv(artifactDataToText(artifact)));
}

function getClosestMotionRowByTime(rows, timeSec) {
  if (!Array.isArray(rows) || !rows.length || !Number.isFinite(timeSec)) return null;
  let bestRow = null;
  let bestDelta = Number.POSITIVE_INFINITY;
  rows.forEach((row) => {
    const rowTime = Number(row?.time_sec);
    if (!Number.isFinite(rowTime)) return;
    const delta = Math.abs(rowTime - timeSec);
    if (delta < bestDelta) {
      bestDelta = delta;
      bestRow = row;
    }
  });
  return bestRow;
}

function getMotionRowsWithinAlignmentSegment(row, motionRows) {
  if (!Array.isArray(motionRows) || !motionRows.length) return [];
  const startSec = Number(row?.start_sec);
  const endSec = Number(row?.end_sec);
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec)) return [];
  const rows = motionRows.filter((motionRow) => {
    const rowTime = Number(motionRow?.time_sec);
    return Number.isFinite(rowTime) && rowTime >= startSec && rowTime <= endSec;
  });
  const seen = new Set();
  return rows
    .sort((left, right) => Number(left?.time_sec || 0) - Number(right?.time_sec || 0))
    .filter((motionRow) => {
      const frameIndex = String(motionRow?.frame_index || "").trim();
      const imagePath = normalizePath(String(motionRow?.image_path || motionRow?.frame_preview_path || "").trim());
      const key = frameIndex || imagePath;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function parseAlignmentWordTimestamps(rawValue) {
  const source = Array.isArray(rawValue)
    ? rawValue
    : (() => {
      const text = String(rawValue || "").trim();
      if (!text) return [];
      try {
        return JSON.parse(text);
      } catch (_error) {
        return [];
      }
    })();

  if (!Array.isArray(source)) return [];
  return source
    .map((item) => {
      const startSec = Number(item?.start_sec ?? item?.start);
      const endSec = Number(item?.end_sec ?? item?.end);
      const word = String(item?.word || item?.text || "").trim();
      if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || !word) {
        return null;
      }
      return {
        start_sec: startSec,
        end_sec: Math.max(startSec, endSec),
        word,
      };
    })
    .filter(Boolean)
    .sort((left, right) => Number(left.start_sec) - Number(right.start_sec));
}

function buildApproxAlignmentWordItems(text, startSec, endSec) {
  const value = String(text || "").trim();
  const matches = Array.from(value.matchAll(/[A-Za-zÀ-ÿ0-9'’-]+/g));
  if (!matches.length || !Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) {
    return [];
  }
  const durationSec = endSec - startSec;
  return matches.map((match, index) => {
    const wordStartSec = startSec + ((index / matches.length) * durationSec);
    const wordEndSec = startSec + (((index + 1) / matches.length) * durationSec);
    return {
      start_sec: wordStartSec,
      end_sec: Math.max(wordStartSec, wordEndSec),
      word: String(match?.[0] || "").trim(),
    };
  });
}

function getAlignmentWordItems(row) {
  const parsedItems = parseAlignmentWordTimestamps(row?.word_items || row?.word_timestamps_json);
  if (parsedItems.length) {
    return parsedItems;
  }
  const startSec = Number(row?.start_sec);
  const endSec = Number(row?.end_sec);
  return buildApproxAlignmentWordItems(String(row?.text || ""), startSec, endSec);
}

function buildDerivedAlignmentRows() {
  const segmentRows = getParsedSegmentsSourceRows();
  const motionRows = getParsedMotionRows();
  if (!segmentRows.length || !motionRows?.length) {
    return [];
  }

  const anomalyRows = getParsedAudioAnomalyRows()
    .map((row) => ({
      startSec: Number(row?.start_sec),
      endSec: Number(row?.end_sec),
      anomalyFlag: String(row?.anomaly_flag || "").trim().toLowerCase() === "oui",
    }))
    .filter((row) => Number.isFinite(row.startSec) && Number.isFinite(row.endSec) && row.anomalyFlag);

  return segmentRows.map((segmentRow, index) => {
    const startSec = Number(segmentRow?.start_sec);
    const endSecRaw = Number(segmentRow?.end_sec);
    const normalizedStart = Number.isFinite(startSec) ? startSec : 0;
    const normalizedEnd = Number.isFinite(endSecRaw) ? endSecRaw : normalizedStart;
    const timestampSync = (normalizedStart + normalizedEnd) / 2;
    const framesInSegment = motionRows.filter((row) => {
      const rowTime = Number(row?.time_sec);
      return Number.isFinite(rowTime) && rowTime >= normalizedStart && rowTime <= normalizedEnd;
    });
    const nearestMotion = getClosestMotionRowByTime(motionRows, timestampSync);
    const nearestFrameTime = Number(nearestMotion?.time_sec);
    const nearestFrameId = Number(nearestMotion?.frame_index);
    const anomalyAudio = anomalyRows.some(
      (anomaly) => timestampSync >= anomaly.startSec && timestampSync <= anomaly.endSec
    );

    return {
      ...segmentRow,
      segment_id: String(segmentRow?.segment_id || segmentRow?.segmentId || index + 1),
      timestamp_sync: Number.isFinite(timestampSync) ? timestampSync.toFixed(6) : "",
      frame_count_sync: String(framesInSegment.length),
      first_frame_id_sync: framesInSegment[0]?.frame_index ?? "",
      first_frame_path_sync: framesInSegment[0]?.image_path || framesInSegment[0]?.frame_preview_path || "",
      last_frame_id_sync: framesInSegment.at(-1)?.frame_index ?? "",
      last_frame_path_sync: framesInSegment.at(-1)?.image_path || framesInSegment.at(-1)?.frame_preview_path || "",
      nearest_frame_id_sync: Number.isFinite(nearestFrameId) ? String(nearestFrameId) : "",
      nearest_frame_path_sync: nearestMotion?.image_path || nearestMotion?.frame_preview_path || "",
      nearest_frame_time_sec_sync: Number.isFinite(nearestFrameTime) ? nearestFrameTime.toFixed(6) : "",
      anomalie_audio_sync: anomalyAudio ? "oui" : "non",
    };
  });
}

function buildAlignmentTimelineDataFromRows(alignedRows, motionRows, anomalyRows, pauseRows = null) {
  const safeAlignedRows = Array.isArray(alignedRows) ? alignedRows : [];
  const safeMotionRows = Array.isArray(motionRows) ? motionRows : [];
  const safeAnomalyRows = Array.isArray(anomalyRows) ? anomalyRows : [];
  const safePauseRows = Array.isArray(pauseRows) ? pauseRows : [];

  const imageItems = safeMotionRows
    .map((row) => ({
      time_sec: Number(row?.time_sec),
      frame_index: Number(row?.frame_index),
      motion_mean: Number(row?.motion_mean),
      roi_directional_entropy: Number(row?.roi_directional_entropy),
      direction_label: String(row?.direction_label || "").trim(),
      row,
    }))
    .filter((item) => Number.isFinite(item.time_sec))
    .sort((left, right) => left.time_sec - right.time_sec);

  const frameTimeByIndex = new Map(
    imageItems
      .filter((item) => Number.isFinite(item.frame_index))
      .map((item) => [Number(item.frame_index), Number(item.time_sec)])
  );
  const frameDiffs = [];
  for (let index = 1; index < imageItems.length; index += 1) {
    const previousTime = Number(imageItems[index - 1]?.time_sec);
    const currentTime = Number(imageItems[index]?.time_sec);
    const diff = currentTime - previousTime;
    if (Number.isFinite(diff) && diff > 0) {
      frameDiffs.push(diff);
    }
  }
  const frameStepSec = frameDiffs.length
    ? frameDiffs.sort((left, right) => left - right)[Math.floor(frameDiffs.length / 2)]
    : 0;

  const textItems = safeAlignedRows
    .map((row) => ({
      segment_id: String(row?.segment_id || "").trim(),
      start_sec: Number(row?.start_sec),
      end_sec: Number(row?.end_sec),
      first_frame_id_sync: Number(row?.first_frame_id_sync),
      last_frame_id_sync: Number(row?.last_frame_id_sync),
      timestamp_sync: Number(row?.timestamp_sync),
      text: String(row?.text || "").trim(),
      anomalie_audio_sync: String(row?.anomalie_audio_sync || "").trim().toLowerCase(),
      pause_before_sec: Number(row?.pause_before_sec),
      pause_after_sec: Number(row?.pause_after_sec),
      word_timestamps_json: String(row?.word_timestamps_json || "").trim(),
      word_items: getAlignmentWordItems(row),
      row,
    }))
    .filter((item) => Number.isFinite(item.start_sec) && Number.isFinite(item.end_sec))
    .map((item) => {
      const pauseBeforeSec = Number.isFinite(item.pause_before_sec) && item.pause_before_sec > 0
        ? item.pause_before_sec
        : 0;
      const pauseAfterSec = Number.isFinite(item.pause_after_sec) && item.pause_after_sec > 0
        ? item.pause_after_sec
        : 0;
      const contextStartSec = Math.max(0, item.start_sec - pauseBeforeSec);
      const contextEndSec = item.end_sec + pauseAfterSec;
      const directFrameTimes = [
        frameTimeByIndex.get(Number(item.first_frame_id_sync)),
        frameTimeByIndex.get(Number(item.last_frame_id_sync)),
      ].filter((value) => Number.isFinite(value));
      const overlappingFrameTimes = imageItems
        .filter((frame) => Number(frame.time_sec) >= item.start_sec && Number(frame.time_sec) <= item.end_sec)
        .map((frame) => Number(frame.time_sec))
        .filter((value) => Number.isFinite(value));
      const candidateFrameTimes = directFrameTimes.length ? directFrameTimes : overlappingFrameTimes;
      const visualStartSec = candidateFrameTimes.length
        ? Math.min(...candidateFrameTimes)
        : item.start_sec;
      const visualEndBaseSec = candidateFrameTimes.length
        ? Math.max(...candidateFrameTimes)
        : item.end_sec;
      const visualEndSec = candidateFrameTimes.length && frameStepSec > 0
        ? Math.min(item.end_sec, visualEndBaseSec + frameStepSec)
        : item.end_sec;
      return {
        ...item,
        speech_duration_sec: Math.max(0, item.end_sec - item.start_sec),
        context_start_sec: contextStartSec,
        context_end_sec: contextEndSec,
        context_duration_sec: Math.max(0, contextEndSec - contextStartSec),
        visual_start_sec: visualStartSec,
        visual_end_sec: Math.max(visualStartSec, visualEndSec),
      };
    })
    .sort((left, right) => left.start_sec - right.start_sec);

  const pauseItems = safePauseRows.length
    ? safePauseRows
      .map((row) => ({
        kind: "silence",
        pause_id: Number(row?.pause_id),
        start_sec: Number(row?.start_sec),
        end_sec: Number(row?.end_sec),
        duration_sec: Number(row?.duration_sec),
      }))
      .filter((item) => Number.isFinite(item.start_sec) && Number.isFinite(item.end_sec) && item.end_sec > item.start_sec)
    : [];
  if (!pauseItems.length) {
    safeAlignedRows.forEach((row) => {
      const startSec = Number(row?.start_sec);
      const endSec = Number(row?.end_sec);
      const segmentId = String(row?.segment_id || "").trim();
      const pauseBeforeSec = Number(row?.pause_before_sec);
      if (Number.isFinite(startSec) && Number.isFinite(pauseBeforeSec) && pauseBeforeSec > 0) {
        pauseItems.push({
          kind: "before",
          segment_id: segmentId,
          start_sec: Math.max(0, startSec - pauseBeforeSec),
          end_sec: startSec,
          duration_sec: pauseBeforeSec,
        });
      }
      const pauseAfterSec = Number(row?.pause_after_sec);
      if (Number.isFinite(endSec) && Number.isFinite(pauseAfterSec) && pauseAfterSec > 0) {
        pauseItems.push({
          kind: "after",
          segment_id: segmentId,
          start_sec: endSec,
          end_sec: endSec + pauseAfterSec,
          duration_sec: pauseAfterSec,
        });
      }
    });
  }
  pauseItems.sort((left, right) => Number(left.start_sec || 0) - Number(right.start_sec || 0));

  const audioItems = safeAnomalyRows
    .map((row) => ({
      start_sec: Number(row?.start_sec),
      end_sec: Number(row?.end_sec),
      time_sec: Number(row?.time_sec),
      z_score: Number(row?.z_score),
      anomaly_flag: String(row?.anomaly_flag || "").trim().toLowerCase(),
      row,
    }))
    .filter((item) =>
      item.anomaly_flag === "oui"
      && Number.isFinite(item.start_sec)
      && Number.isFinite(item.end_sec)
    )
    .sort((left, right) => left.start_sec - right.start_sec);

  const durationCandidates = [
    ...imageItems.map((item) => item.time_sec),
    ...textItems.map((item) => item.end_sec),
    ...pauseItems.map((item) => item.end_sec),
    ...audioItems.map((item) => item.end_sec),
    ...textItems.map((item) => Number(item?.timestamp_sync) || ((Number(item?.start_sec) + Number(item?.end_sec)) / 2)),
    ...audioItems.map((item) => Number(item?.time_sec) || 0),
  ].filter((value) => Number.isFinite(value));
  const imageTimeValues = imageItems
    .map((item) => Number(item?.time_sec))
    .filter((value) => Number.isFinite(value));
  const firstImageTimeSec = imageTimeValues.length ? imageTimeValues[0] : Number.NaN;
  const lastImageTimeSec = imageTimeValues.length ? imageTimeValues[imageTimeValues.length - 1] : Number.NaN;
  const duration_sec = Number.isFinite(lastImageTimeSec) && lastImageTimeSec > 0
    ? lastImageTimeSec
    : (durationCandidates.length ? Math.max(...durationCandidates) : 0);
  const speechRateTrack = ensureTimelineTrackPointAtTime(
    prependTimelineTrackAnchor(
      textItems
        .flatMap((item) => {
          const startSec = Number(item?.start_sec);
          const endSec = Number(item?.end_sec);
          const value = Number(item?.row?.words_per_sec ?? item?.words_per_sec);
          const label = item.segment_id ? `segment ${item.segment_id}` : "segment";
          if (!Number.isFinite(startSec) || !Number.isFinite(value)) {
            return [];
          }
          const points = [
            {
              time_sec: startSec,
              value,
              label,
              row: item.row,
            },
          ];
          if (Number.isFinite(endSec) && endSec > startSec) {
            points.push({
              time_sec: endSec,
              value,
              label,
              row: item.row,
            });
          }
          return points;
        })
        .filter((item) => Number.isFinite(item.time_sec) && Number.isFinite(item.value)),
      firstImageTimeSec,
    ),
    firstImageTimeSec,
  );
  const motionTrack = prependTimelineTrackAnchor(
    imageItems
      .filter((item) => Number.isFinite(item.motion_mean))
      .map((item) => ({
        time_sec: item.time_sec,
        value: item.motion_mean,
        frame_index: item.frame_index,
        label: item.direction_label,
        row: item.row,
      })),
    firstImageTimeSec,
  );
  const entropyTrack = prependTimelineTrackAnchor(
    imageItems
      .filter((item) => Number.isFinite(item.roi_directional_entropy))
      .map((item) => ({
        time_sec: item.time_sec,
        value: item.roi_directional_entropy,
        frame_index: item.frame_index,
        label: item.direction_label,
        row: item.row,
      })),
    firstImageTimeSec,
  );

  return {
    duration_sec,
    tracks: {
      images: imageItems,
      text: textItems,
      pauses: pauseItems,
      audio_anomalies: audioItems,
      speech_rate: speechRateTrack,
      motion_mean: motionTrack,
      directional_entropy: entropyTrack,
    },
  };
}

function resolveTextTrackPauseLayout(item, pauseItems = [], durationSec = 0) {
  const speechStartSec = Number(item?.start_sec);
  const speechEndSec = Number(item?.end_sec);
  if (!Number.isFinite(speechStartSec) || !Number.isFinite(speechEndSec)) {
    return null;
  }

  const pauseBeforeFallback = Number.isFinite(Number(item?.pause_before_sec)) && Number(item.pause_before_sec) > 0
    ? Number(item.pause_before_sec)
    : 0;
  const pauseAfterFallback = Number.isFinite(Number(item?.pause_after_sec)) && Number(item.pause_after_sec) > 0
    ? Number(item.pause_after_sec)
    : 0;
  const contextStartSec = Number.isFinite(Number(item?.context_start_sec))
    ? Number(item.context_start_sec)
    : Math.max(0, speechStartSec - pauseBeforeFallback);
  const contextEndSec = Number.isFinite(Number(item?.context_end_sec))
    ? Number(item.context_end_sec)
    : speechEndSec + pauseAfterFallback;
  const toleranceSec = 0.35;

  const normalizedPauses = Array.isArray(pauseItems)
    ? pauseItems
      .map((pause) => ({
        ...pause,
        start_sec: Number(pause?.start_sec),
        end_sec: Number(pause?.end_sec),
      }))
      .filter((pause) => Number.isFinite(pause.start_sec) && Number.isFinite(pause.end_sec) && pause.end_sec > pause.start_sec)
    : [];

  const beforeCandidates = normalizedPauses.filter((pause) =>
    pause.end_sec >= contextStartSec - toleranceSec
    && pause.end_sec <= speechStartSec + toleranceSec
    && pause.start_sec < speechStartSec
  );
  const afterCandidates = normalizedPauses.filter((pause) =>
    pause.start_sec <= contextEndSec + toleranceSec
    && pause.start_sec >= speechEndSec - toleranceSec
    && pause.end_sec > speechEndSec
  );

  let beforePause = null;
  if (beforeCandidates.length) {
    const candidate = beforeCandidates.sort((left, right) => right.end_sec - left.end_sec)[0];
    beforePause = {
      startSec: Math.max(0, Math.min(candidate.start_sec, speechStartSec)),
      endSec: Math.min(speechStartSec, candidate.end_sec),
    };
  } else if (pauseBeforeFallback > 0) {
    beforePause = {
      startSec: Math.max(0, speechStartSec - pauseBeforeFallback),
      endSec: speechStartSec,
    };
  }

  let afterPause = null;
  if (afterCandidates.length) {
    const candidate = afterCandidates.sort((left, right) => left.start_sec - right.start_sec)[0];
    afterPause = {
      startSec: Math.max(speechEndSec, candidate.start_sec),
      endSec: candidate.end_sec,
    };
  } else if (pauseAfterFallback > 0) {
    afterPause = {
      startSec: speechEndSec,
      endSec: speechEndSec + pauseAfterFallback,
    };
  }

  if (beforePause && beforePause.endSec <= beforePause.startSec) {
    beforePause = null;
  }
  if (afterPause && afterPause.endSec <= afterPause.startSec) {
    afterPause = null;
  }

  let pauseSegments = normalizedPauses
    .filter((pause) =>
      pause.start_sec < contextEndSec + toleranceSec
      && pause.end_sec > contextStartSec - toleranceSec
    )
    .map((pause) => ({
      startSec: Math.max(0, Math.max(contextStartSec, pause.start_sec)),
      endSec: Math.max(0, Math.min(contextEndSec, pause.end_sec)),
    }))
    .filter((pause) => pause.endSec > pause.startSec);

  if (!pauseSegments.length) {
    pauseSegments = [beforePause, afterPause].filter(Boolean);
  }

  pauseSegments = mergePauseSegmentsForDisplay(pauseSegments);

  const laneStartSec = Math.max(0, Math.min(beforePause?.startSec ?? speechStartSec, speechStartSec));
  const laneEndSec = Math.min(
    Math.max(durationSec || 0, speechEndSec),
    Math.max(speechEndSec, afterPause?.endSec ?? speechEndSec),
  );

  return {
    laneStartSec,
    laneEndSec: Math.max(laneStartSec, laneEndSec),
    speechStartSec,
    speechEndSec,
    beforePause,
    afterPause,
    pauseSegments,
  };
}

function getParsedAlignmentRows() {
  const alignResult = appState.multimodalResults?.alignement;
  const alignmentArtifact = alignResult?.alignmentCsvArtifact;
  if (!alignmentArtifact) {
    const derivedRows = buildDerivedAlignmentRows();
    return derivedRows.length ? derivedRows : null;
  }

  const parsed = parseCsv(artifactDataToText(alignmentArtifact));
  if (!parsed?.headers?.length || !Array.isArray(parsed.rows) || !parsed.rows.length) {
    const derivedRows = buildDerivedAlignmentRows();
    return derivedRows.length ? derivedRows : null;
  }

  return parsed.rows.map((row) => {
    const mapped = {};
    parsed.headers.forEach((header, index) => {
      mapped[header] = row[index];
    });
    return mapped;
  });
}

function getSelectedAlignmentTimelineScale() {
  const value = Number(multimodalAlignTimelineScale?.value || 130);
  if (!Number.isFinite(value)) return 130;
  return Math.max(60, Math.min(220, value));
}

function getSelectedAlignmentCurveMode() {
  return "raw";
}

function buildDerivedAlignmentTimelineData() {
  const alignedRows = getParsedAlignmentRows() || [];
  const motionRows = getParsedMotionRows() || [];
  const anomalyRows = getParsedAudioAnomalyRows() || [];
  const pauseRows = getParsedAudioPauseRows() || [];
  return buildAlignmentTimelineDataFromRows(alignedRows, motionRows, anomalyRows, pauseRows);
}

function getParsedAlignmentTimelineData() {
  if (getParsedAudioPauseRows().length) {
    return buildDerivedAlignmentTimelineData();
  }
  const artifact = appState.multimodalResults?.alignement?.timelineJsonArtifact;
  if (artifact) {
    try {
      const parsed = JSON.parse(artifactDataToText(artifact));
      if (parsed && typeof parsed === "object") {
        if (parsed?.tracks?.pauses) {
          return parsed;
        }
      }
    } catch (_error) {
      // Fallback sur la reconstruction depuis les CSV.
    }
  }
  return buildDerivedAlignmentTimelineData();
}

function getParsedMotionRows() {
  const motionResult = appState.multimodalResults?.mouvements;
  const framesArtifact = motionResult?.framesCsvArtifact;
  if (!framesArtifact) return null;

  const parsed = parseCsv(artifactDataToText(framesArtifact));
  if (!parsed?.headers?.length || !Array.isArray(parsed.rows) || !parsed.rows.length) {
    return null;
  }

  return parsed.rows.map((row) => {
    const mapped = {};
    parsed.headers.forEach((header, index) => {
      mapped[header] = row[index];
    });
    return mapped;
  });
}

function getSelectedAlignmentImageView() {
  const value = String(multimodalAlignImageView?.value || "brute").trim().toLowerCase();
  return ["brute", "magnitude", "entropie", "hsv", "vecteurs", "superposition", "anatomie"].includes(value)
    ? value
    : "brute";
}

function getAlignmentImageViewConfig(view) {
  const configs = {
    brute: { label: "Image brute", motionPathKey: "frame_preview_path" },
    magnitude: { label: "Magnitude", motionPathKey: "magnitude_preview_path" },
    entropie: { label: "Entropie directionnelle", motionPathKey: "directional_entropy_preview_path" },
    hsv: { label: "HSV", motionPathKey: "hsv_preview_path" },
    vecteurs: { label: "Vecteurs", motionPathKey: "vectors_preview_path" },
    superposition: { label: "Superposition", motionPathKey: "overlay_preview_path" },
    anatomie: { label: "Annotée", motionPathKey: "annotated_preview_path" },
  };
  return configs[view] || configs.brute;
}

function getAlignmentFramePathCandidates(row) {
  const unique = [];
  [
    row?.nearest_frame_path_sync,
    row?.first_frame_path_sync,
    row?.last_frame_path_sync,
  ].forEach((value) => {
    const trimmed = String(value || "").trim();
    if (trimmed && !unique.includes(trimmed)) {
      unique.push(trimmed);
    }
  });
  return unique;
}

function findMotionRowForAlignmentRow(row, motionRows) {
  if (!Array.isArray(motionRows) || !motionRows.length) return null;

  const absoluteCandidates = getAlignmentFramePathCandidates(row).map((value) => normalizePath(value));
  const basenameCandidates = absoluteCandidates.map((value) => value.split("/").pop() || value);
  if (!absoluteCandidates.length) return null;

  return motionRows.find((motionRow) => {
    const rowCandidates = [
      motionRow?.image_path,
      motionRow?.frame_preview_path,
      motionRow?.magnitude_preview_path,
      motionRow?.directional_entropy_preview_path,
      motionRow?.hsv_preview_path,
      motionRow?.vectors_preview_path,
      motionRow?.overlay_preview_path,
      motionRow?.annotated_preview_path,
    ]
      .map((value) => String(value || "").trim())
      .filter(Boolean);

    return rowCandidates.some((candidate) => {
      const normalized = normalizePath(candidate);
      const basename = normalized.split("/").pop() || normalized;
      return absoluteCandidates.includes(normalized) || basenameCandidates.includes(basename);
    });
  }) || null;
}

function resolveAlignmentImageSource(row, requestedView, motionRows = null) {
  const alignResult = appState.multimodalResults?.alignement;
  const motionResult = appState.multimodalResults?.mouvements;
  const config = getAlignmentImageViewConfig(requestedView);
  const motionRow = findMotionRowForAlignmentRow(row, motionRows);
  const rawCandidates = getAlignmentFramePathCandidates(row);

  let absolutePath = "";
  let artifactOwner = null;
  let outputDir = "";
  let effectiveLabel = config.label;
  let fallbackNote = "";

  const motionPath = motionRow ? String(motionRow?.[config.motionPathKey] || "").trim() : "";
  if (motionPath) {
    absolutePath = motionPath;
    artifactOwner = motionResult?.artifacts || [];
    outputDir = motionResult?.outputDir || "";
  } else {
    absolutePath = rawCandidates[0] || "";
    artifactOwner = alignResult?.files || [];
    outputDir = alignResult?.outputDir || "";
    if (requestedView !== "brute") {
      effectiveLabel = "Image brute";
      fallbackNote = "Vue demandée indisponible pour cette image, image brute affichée.";
    }
  }

  const artifact = absolutePath ? findArtifactForAbsolutePath(artifactOwner, outputDir, absolutePath) : null;
  const src = artifact ? artifactDataToObjectUrl(artifact) : maybeCreateLocalFileUrl(absolutePath);

  return {
    src,
    absolutePath,
    label: effectiveLabel,
    fallbackNote,
  };
}

function resolveAlignmentImageSourceForMotionRow(motionRow, requestedView) {
  const motionResult = appState.multimodalResults?.mouvements;
  const config = getAlignmentImageViewConfig(requestedView);
  const fallbackPath = String(motionRow?.frame_preview_path || motionRow?.image_path || "").trim();
  const requestedPath = String(motionRow?.[config.motionPathKey] || "").trim();
  const absolutePath = requestedPath || fallbackPath;
  const effectiveLabel = requestedPath ? config.label : "Image brute";
  const fallbackNote = requestedPath || requestedView === "brute"
    ? ""
    : "Vue demandée indisponible pour cette image, image brute affichée.";
  const artifact = absolutePath
    ? findArtifactForAbsolutePath(motionResult?.artifacts || [], motionResult?.outputDir || "", absolutePath)
    : null;
  const src = artifact ? artifactDataToObjectUrl(artifact) : maybeCreateLocalFileUrl(absolutePath);
  return {
    src,
    absolutePath,
    label: effectiveLabel,
    fallbackNote,
  };
}

function getAlignedWordMatches(text) {
  return Array.from(String(text || "").matchAll(/[A-Za-zÀ-ÿ0-9'’-]+/g));
}

function getAlignmentHighlightedWordIndex(row, targetTimeOverride = null) {
  const wordItems = getAlignmentWordItems(row);
  const overrideTime = Number(targetTimeOverride);
  const nearestTime = Number(row?.nearest_frame_time_sec_sync);
  const targetTime = Number.isFinite(overrideTime)
    ? overrideTime
    : (Number.isFinite(nearestTime) ? nearestTime : NaN);
  if (wordItems.length && Number.isFinite(targetTime)) {
    const matchingIndex = wordItems.findIndex((item) => targetTime >= Number(item.start_sec) && targetTime <= Number(item.end_sec));
    if (matchingIndex >= 0) {
      return matchingIndex;
    }
    let bestIndex = 0;
    let bestDelta = Number.POSITIVE_INFINITY;
    wordItems.forEach((item, index) => {
      const midpoint = (Number(item.start_sec) + Number(item.end_sec)) / 2;
      const delta = Math.abs(midpoint - targetTime);
      if (delta < bestDelta) {
        bestDelta = delta;
        bestIndex = index;
      }
    });
    return bestIndex;
  }

  const text = String(row?.text || "").trim();
  const matches = getAlignedWordMatches(text);
  if (!matches.length) return -1;

  const startSec = Number(row?.start_sec);
  const endSec = Number(row?.end_sec);

  if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) {
    return 0;
  }

  const fallbackTargetTime = Number.isFinite(targetTime)
    ? targetTime
    : ((startSec + endSec) / 2);
  const normalized = Math.min(0.999999, Math.max(0, (fallbackTargetTime - startSec) / (endSec - startSec)));
  return Math.max(0, Math.min(matches.length - 1, Math.floor(normalized * matches.length)));
}

function createHighlightedAlignmentText(row, targetTimeOverride = null) {
  const text = String(row?.text || "").trim();
  const paragraph = document.createElement("p");
  paragraph.className = "multimodal-segment-sync-text-caption";

  if (!text) {
    paragraph.textContent = "[Segment sans texte]";
    return paragraph;
  }

  const matches = getAlignedWordMatches(text);
  const highlightedIndex = getAlignmentHighlightedWordIndex(row, targetTimeOverride);
  if (!matches.length || highlightedIndex < 0) {
    paragraph.textContent = text;
    return paragraph;
  }

  let cursor = 0;
  matches.forEach((match, index) => {
    const word = String(match[0] || "");
    const start = Number(match.index || 0);
    const end = start + word.length;
    if (start > cursor) {
      paragraph.appendChild(document.createTextNode(text.slice(cursor, start)));
    }
    if (index === highlightedIndex) {
      const mark = document.createElement("mark");
      mark.className = "multimodal-segment-sync-highlight";
      mark.textContent = word;
      paragraph.appendChild(mark);
    } else {
      paragraph.appendChild(document.createTextNode(word));
    }
    cursor = end;
  });
  if (cursor < text.length) {
    paragraph.appendChild(document.createTextNode(text.slice(cursor)));
  }
  return paragraph;
}

function truncateTimelineText(text, maxLength = 120) {
  const value = String(text || "").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function assignTimelineTokenLanes(tokens, pxPerSecond) {
  const laneEnds = [0, 0, 0];
  return tokens.map((token) => {
    const startSec = Number(token?.start_sec);
    const endSec = Number(token?.end_sec);
    const leftPx = Math.max(0, (startSec - Number(token.base_start_sec || 0)) * pxPerSecond);
    const widthPx = Math.max(
      token.kind === "pause" ? 34 : 22,
      Math.max(0, endSec - startSec) * pxPerSecond
    );
    let chosenLane = 0;
    let bestGap = Number.POSITIVE_INFINITY;
    laneEnds.forEach((laneEnd, laneIndex) => {
      const gap = Math.abs(leftPx - laneEnd);
      if (leftPx >= laneEnd - 6) {
        chosenLane = laneIndex;
        bestGap = -1;
        return;
      }
      if (bestGap >= 0 && gap < bestGap) {
        chosenLane = laneIndex;
        bestGap = gap;
      }
    });
    laneEnds[chosenLane] = leftPx + widthPx + 6;
    return {
      ...token,
      lane: chosenLane,
      leftPx,
      widthPx,
    };
  });
}

function buildReadablePauseLabel(durationSec) {
  const duration = Number(durationSec);
  if (!Number.isFinite(duration) || duration <= 0) return "pause audio";
  return `pause audio (${duration.toFixed(2)} s)`;
}

function getReadableTokenSeparator(previousToken, currentToken) {
  if (!previousToken || !currentToken) return "";
  if (previousToken.kind === "pause" || currentToken.kind === "pause") {
    return " - ";
  }
  const previousLabel = String(previousToken.label || "");
  const currentLabel = String(currentToken.label || "");
  if (currentLabel.startsWith("-") || previousLabel.endsWith("-")) {
    return "";
  }
  if (currentLabel.startsWith("'") || currentLabel.startsWith("’")) {
    return "";
  }
  if (previousLabel.endsWith("'") || previousLabel.endsWith("’")) {
    return "";
  }
  return " ";
}

function prependTimelineTrackAnchor(items, anchorTimeSec) {
  if (!Array.isArray(items) || !items.length) return items;
  const firstItem = items[0];
  const firstTimeSec = Number(firstItem?.time_sec);
  const normalizedAnchorSec = Number(anchorTimeSec);
  if (!Number.isFinite(normalizedAnchorSec) || !Number.isFinite(firstTimeSec) || normalizedAnchorSec >= firstTimeSec) {
    return items;
  }
  return [
    {
      ...firstItem,
      time_sec: normalizedAnchorSec,
    },
    ...items,
  ];
}

function ensureTimelineTrackPointAtTime(items, anchorTimeSec) {
  if (!Array.isArray(items) || !items.length) return items;
  const normalizedAnchorSec = Number(anchorTimeSec);
  if (!Number.isFinite(normalizedAnchorSec)) return items;

  const sortedItems = [...items].sort((left, right) => Number(left?.time_sec || 0) - Number(right?.time_sec || 0));
  if (sortedItems.some((item) => Math.abs(Number(item?.time_sec) - normalizedAnchorSec) < 0.000001)) {
    return sortedItems;
  }

  let carryItem = null;
  for (let index = 0; index < sortedItems.length; index += 1) {
    const current = sortedItems[index];
    const currentTimeSec = Number(current?.time_sec);
    const next = sortedItems[index + 1] || null;
    const nextTimeSec = Number(next?.time_sec);
    if (!Number.isFinite(currentTimeSec)) continue;
    if (currentTimeSec <= normalizedAnchorSec && (!Number.isFinite(nextTimeSec) || nextTimeSec >= normalizedAnchorSec)) {
      carryItem = current;
      break;
    }
  }

  if (!carryItem) {
    carryItem = sortedItems.find((item) => Number(item?.time_sec) >= normalizedAnchorSec) || sortedItems[sortedItems.length - 1];
  }
  if (!carryItem) {
    return sortedItems;
  }

  return [
    ...sortedItems,
    {
      ...carryItem,
      time_sec: normalizedAnchorSec,
    },
  ].sort((left, right) => Number(left?.time_sec || 0) - Number(right?.time_sec || 0));
}

function mergePauseSegmentsForDisplay(segments, gapToleranceSec = 0.08) {
  if (!Array.isArray(segments) || !segments.length) return [];
  const sorted = segments
    .map((segment) => ({
      ...segment,
      startSec: Number(segment?.startSec ?? segment?.start_sec),
      endSec: Number(segment?.endSec ?? segment?.end_sec),
    }))
    .filter((segment) => Number.isFinite(segment.startSec) && Number.isFinite(segment.endSec) && segment.endSec > segment.startSec)
    .sort((left, right) => left.startSec - right.startSec);

  if (!sorted.length) return [];

  const merged = [sorted[0]];
  for (let index = 1; index < sorted.length; index += 1) {
    const current = sorted[index];
    const previous = merged[merged.length - 1];
    if (current.startSec <= previous.endSec + gapToleranceSec) {
      previous.endSec = Math.max(previous.endSec, current.endSec);
      continue;
    }
    merged.push(current);
  }
  return merged;
}

function buildAlignmentReadableSpeechTokens(item, layout) {
  const speechStartSec = Number(layout?.speechStartSec);
  const speechEndSec = Number(layout?.speechEndSec);
  const wordItems = getAlignmentWordItems(item)
    .map((word, index) => ({
      kind: "word",
      order: index,
      start_sec: Number(word?.start_sec),
      end_sec: Number(word?.end_sec),
      label: String(word?.word || "").trim(),
    }))
    .filter((token) =>
      Number.isFinite(token.start_sec)
      && Number.isFinite(token.end_sec)
      && token.label
      && token.end_sec >= speechStartSec
      && token.start_sec <= speechEndSec
    );

  const pauseTokens = (Array.isArray(layout?.pauseSegments) ? layout.pauseSegments : [])
    .map((pause, index) => {
      const startSec = Math.max(speechStartSec, Number(pause?.startSec));
      const endSec = Math.min(speechEndSec, Number(pause?.endSec));
      const durationSec = Math.max(0, endSec - startSec);
      return {
        kind: "pause",
        order: index,
        start_sec: startSec,
        end_sec: endSec,
        duration_sec: durationSec,
        label: buildReadablePauseLabel(durationSec),
      };
    })
    .filter((token) => Number.isFinite(token.start_sec) && Number.isFinite(token.end_sec) && token.end_sec > token.start_sec);

  return [...wordItems, ...pauseTokens].sort((left, right) => {
    if (left.start_sec !== right.start_sec) {
      return left.start_sec - right.start_sec;
    }
    if (left.kind !== right.kind) {
      return left.kind === "pause" ? -1 : 1;
    }
    return left.order - right.order;
  });
}

function createAlignmentReadableTextLine(item, layout, targetTimeOverride = null) {
  const line = document.createElement("div");
  line.className = "multimodal-timeline-readable-text";
  const tokens = buildAlignmentReadableSpeechTokens(item, layout);
  if (!tokens.length) {
    line.textContent = truncateTimelineText(item?.text || "", 220);
    return line;
  }

  const highlightedWordIndex = getAlignmentHighlightedWordIndex(item, targetTimeOverride);
  let runningWordIndex = -1;
  tokens.forEach((token, index) => {
    if (index > 0) {
      line.appendChild(document.createTextNode(getReadableTokenSeparator(tokens[index - 1], token)));
    }
    if (token.kind === "pause") {
      const chip = document.createElement("span");
      chip.className = "multimodal-timeline-readable-token multimodal-timeline-readable-token--pause";
      chip.textContent = token.label;
      line.appendChild(chip);
    } else {
      runningWordIndex += 1;
      const chip = runningWordIndex === highlightedWordIndex
        ? document.createElement("mark")
        : document.createElement("span");
      chip.className = "multimodal-timeline-readable-token";
      if (runningWordIndex === highlightedWordIndex) {
        chip.classList.add("is-current");
      }
      chip.textContent = token.label;
      line.appendChild(chip);
    }
  });
  return line;
}

function createAlignmentTimedTextSlots(item, layout, imageItems, pxPerSecond) {
  const speechStartSec = Number(layout?.speechStartSec);
  const speechEndSec = Number(layout?.speechEndSec);
  if (!Number.isFinite(speechStartSec) || !Number.isFinite(speechEndSec) || speechEndSec <= speechStartSec) {
    return null;
  }

  const relevantTimes = Array.from(new Set(
    (Array.isArray(imageItems) ? imageItems : [])
      .map((image) => Number(image?.time_sec))
      .filter((timeSec) => Number.isFinite(timeSec) && timeSec >= speechStartSec && timeSec <= speechEndSec)
      .map((timeSec) => Number(timeSec.toFixed(6)))
  )).sort((left, right) => left - right);

  if (!relevantTimes.length) {
    return null;
  }

  const tokens = buildAlignmentReadableSpeechTokens(item, layout).map((token) => ({
    ...token,
    midpointSec: (Number(token.start_sec) + Number(token.end_sec)) / 2,
  }));

  const container = document.createElement("div");
  container.className = "multimodal-timeline-text-slots";

  relevantTimes.forEach((timeSec, index) => {
    const previousTimeSec = index > 0 ? relevantTimes[index - 1] : speechStartSec;
    const nextTimeSec = index < relevantTimes.length - 1 ? relevantTimes[index + 1] : speechEndSec;
    const slotStartSec = Math.max(speechStartSec, index > 0 ? (previousTimeSec + timeSec) / 2 : speechStartSec);
    const slotEndSec = Math.min(speechEndSec, index < relevantTimes.length - 1 ? (timeSec + nextTimeSec) / 2 : speechEndSec);
    if (!Number.isFinite(slotStartSec) || !Number.isFinite(slotEndSec) || slotEndSec <= slotStartSec) {
      return;
    }

    const slotTokens = tokens.filter((token) => {
      if (token.kind === "pause") {
        return Number(token.end_sec) > slotStartSec && Number(token.start_sec) < slotEndSec;
      }
      if (!Number.isFinite(token.midpointSec)) return false;
      if (index === relevantTimes.length - 1) {
        return token.midpointSec >= slotStartSec && token.midpointSec <= slotEndSec;
      }
      return token.midpointSec >= slotStartSec && token.midpointSec < slotEndSec;
    });

    const slot = document.createElement("div");
    slot.className = "multimodal-timeline-text-slot";
    slot.style.left = `${Math.max(0, (slotStartSec - speechStartSec) * pxPerSecond)}px`;
    slot.style.width = `${Math.max(44, (slotEndSec - slotStartSec) * pxPerSecond)}px`;
    slot.title = `image ${timeSec.toFixed(2)} s · ${slotStartSec.toFixed(2)} s → ${slotEndSec.toFixed(2)} s`;

    if (!slotTokens.length) {
      const fallbackPauseDurationSec = Math.max(0, slotEndSec - slotStartSec);
      if (fallbackPauseDurationSec >= 0.04) {
        const pauseChip = document.createElement("span");
        pauseChip.className = "multimodal-timeline-readable-token multimodal-timeline-readable-token--pause";
        pauseChip.textContent = buildReadablePauseLabel(fallbackPauseDurationSec);
        slot.appendChild(pauseChip);
      }
      container.appendChild(slot);
      return;
    }

    slotTokens.forEach((token, tokenIndex) => {
      if (tokenIndex > 0) {
        slot.appendChild(document.createTextNode(getReadableTokenSeparator(slotTokens[tokenIndex - 1], token)));
      }
      if (token.kind === "pause") {
        const pauseChip = document.createElement("span");
        pauseChip.className = "multimodal-timeline-readable-token multimodal-timeline-readable-token--pause";
        pauseChip.textContent = token.label;
        slot.appendChild(pauseChip);
      } else {
        const word = document.createElement("span");
        word.className = "multimodal-timeline-readable-token";
        word.textContent = token.label;
        slot.appendChild(word);
      }
    });

    container.appendChild(slot);
  });

  return container.childNodes.length ? container : null;
}

function renderStandalonePausesInTextLane(lane, pauseItems, textItems, pxPerSecond, displayDurationSec, trackHeight) {
  if (!lane || !Array.isArray(pauseItems) || !pauseItems.length) return;
  const speechIntervals = (Array.isArray(textItems) ? textItems : [])
    .map((item) => ({
      startSec: Number(item?.start_sec),
      endSec: Number(item?.end_sec),
    }))
    .filter((item) => Number.isFinite(item.startSec) && Number.isFinite(item.endSec) && item.endSec > item.startSec);

  mergePauseSegmentsForDisplay(
    pauseItems.map((item) => ({
      ...item,
      startSec: Number(item?.start_sec),
      endSec: Number(item?.end_sec),
    }))
  ).forEach((pause) => {
    const startSec = Number(pause?.startSec ?? pause?.start_sec);
    const endSec = Number(pause?.endSec ?? pause?.end_sec);
    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec || startSec >= displayDurationSec) {
      return;
    }

    const overlapsSpeech = speechIntervals.some((speech) => startSec < speech.endSec && endSec > speech.startSec);
    if (overlapsSpeech) return;

    const clippedEndSec = Math.min(endSec, displayDurationSec);
    const block = document.createElement("div");
    block.className = "multimodal-timeline-text-block multimodal-timeline-text-block--pause";
    block.style.left = `${Math.max(0, startSec * pxPerSecond)}px`;
    block.style.width = `${Math.max(42, Math.max(0, clippedEndSec - startSec) * pxPerSecond)}px`;
    block.style.top = `0px`;
    block.style.height = `${Math.max(92, trackHeight - 14)}px`;
    block.style.bottom = `0px`;
    block.title = `pause audio · ${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`;

    const blockTitle = document.createElement("strong");
    blockTitle.textContent = "pause audio";
    block.appendChild(blockTitle);

    const blockMeta = document.createElement("span");
    blockMeta.textContent = `${Math.max(0, endSec - startSec).toFixed(2)} s`;
    block.appendChild(blockMeta);

    lane.appendChild(block);
  });
}

function renderAlignmentTimelineLike(container, options = {}) {
  if (!container) return;
  const {
    emptyMessage = "Aucune timeline d’alignement n’est disponible pour le moment.",
    timeline = null,
    motionRows = null,
    requestedView = getSelectedAlignmentImageView(),
    imageTrackViews = null,
    summaryText = "",
    resolveMotionImageSource = (motionRow, view) => resolveAlignmentImageSourceForMotionRow(motionRow, view),
    kickerPrefix = "Alignement",
    showAudioTrack = Boolean(multimodalAlignOverlayAudio?.checked),
    showPauseTrack = Boolean(multimodalAlignOverlayAudio?.checked),
    timelineScaleOverride = null,
    curveModeOverride = "",
    timelineDurationOverride = null,
  } = options;
  clearContainer(container);

  const timelineData = timeline || {};
  const tracks = timelineData?.tracks || {};
  const imageItems = Array.isArray(tracks.images) ? tracks.images : [];
  const textItems = Array.isArray(tracks.text) ? tracks.text : [];
  const pauseItems = Array.isArray(tracks.pauses) ? tracks.pauses : [];
  const audioItems = Array.isArray(tracks.audio_anomalies) ? tracks.audio_anomalies : [];
  const speechRateItems = Array.isArray(tracks.speech_rate) ? tracks.speech_rate : [];
  const motionItems = Array.isArray(tracks.motion_mean) ? tracks.motion_mean : [];
  const entropyItems = Array.isArray(tracks.directional_entropy) ? tracks.directional_entropy : [];

  if (!imageItems.length && !textItems.length && !pauseItems.length && !audioItems.length && !speechRateItems.length && !motionItems.length && !entropyItems.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const effectiveMotionRows = Array.isArray(motionRows) ? motionRows : [];
  const pxPerSecond = Number.isFinite(Number(timelineScaleOverride))
    ? Math.max(60, Math.min(220, Number(timelineScaleOverride)))
    : getSelectedAlignmentTimelineScale();
  const requestedImageViews = Array.isArray(imageTrackViews) && imageTrackViews.length
    ? imageTrackViews
    : [requestedView];
  const imageTrackVisibility = requestedImageViews.map((view) => {
    const renderableItems = imageItems.filter((item) => {
      const motionRow = item?.row || effectiveMotionRows.find((row) => Number(row?.frame_index) === Number(item?.frame_index));
      if (!motionRow) return false;
      const resolvedImage = resolveMotionImageSource(motionRow, view);
      return Boolean(resolvedImage?.src);
    });
    const firstTimeSec = renderableItems.length
      ? Math.min(...renderableItems.map((item) => Number(item?.time_sec) || 0))
      : Number.NaN;
    const lastTimeSec = renderableItems.length
      ? Math.max(...renderableItems.map((item) => Number(item?.time_sec) || 0))
      : Number.NaN;
    return {
      view,
      renderableItems,
      firstTimeSec,
      lastTimeSec,
    };
  });
  const renderableImageEndSecs = imageTrackVisibility
    .map((entry) => Number(entry?.lastTimeSec))
    .filter((value) => Number.isFinite(value) && value > 0);
  const renderableImageStartSecs = imageTrackVisibility
    .map((entry) => Number(entry?.firstTimeSec))
    .filter((value) => Number.isFinite(value) && value >= 0);
  const renderedImageTimes = imageTrackVisibility
    .flatMap((entry) => Array.isArray(entry?.renderableItems) ? entry.renderableItems : [])
    .map((item) => Number(item?.time_sec))
    .filter((value) => Number.isFinite(value) && value >= 0);
  const firstRenderedImageTimeSec = renderedImageTimes.length
    ? Math.min(...renderedImageTimes)
    : Number.NaN;
  const lastRenderedImageTimeSec = renderedImageTimes.length
    ? Math.max(...renderedImageTimes)
    : Number.NaN;
  const lastImageTimeSec = Number.isFinite(lastRenderedImageTimeSec) && lastRenderedImageTimeSec > 0
    ? lastRenderedImageTimeSec
    : (imageItems.length ? Math.max(...imageItems.map((item) => Number(item?.time_sec) || 0)) : 0);
  const computedDurationSec = lastImageTimeSec > 0
    ? Math.max(1, lastImageTimeSec)
    : Math.max(
      1,
      Number(timelineData?.duration_sec || 0),
      ...textItems.map((item) => Number(item?.end_sec) || 0),
      ...pauseItems.map((item) => Number(item?.end_sec) || 0),
      ...audioItems.map((item) => Number(item?.end_sec) || 0),
    );
  const durationSec = Number.isFinite(Number(timelineDurationOverride)) && Number(timelineDurationOverride) > 0
    ? Number(timelineDurationOverride)
    : computedDurationSec;
  const firstVisibleImageTimeSec = Number.isFinite(firstRenderedImageTimeSec)
    ? firstRenderedImageTimeSec
    : (renderableImageStartSecs.length ? Math.min(...renderableImageStartSecs) : Number.NaN);
  const lastVisibleImageTimeSec = Number.isFinite(lastRenderedImageTimeSec)
    ? lastRenderedImageTimeSec
    : (renderableImageEndSecs.length ? Math.max(...renderableImageEndSecs) : Number.NaN);
  const imageThumbWidthPx = 60;
  const imageThumbHalfWidthPx = imageThumbWidthPx / 2;
  const displayDurationSec = Number.isFinite(lastVisibleImageTimeSec) && lastVisibleImageTimeSec > 0
    ? lastVisibleImageTimeSec
    : durationSec;
  const surfaceWidth = Math.ceil((displayDurationSec * pxPerSecond) + imageThumbHalfWidthPx + 8);
  const rulerHeightPx = 34;
  const imageTrackConfigs = requestedImageViews.map((view) => {
    const config = getAlignmentImageViewConfig(view);
    return {
      key: `images__${view}`,
      baseKey: "images",
      view,
      label: config.label,
      hint: "images synchronisées",
      height: 112,
      visible: Boolean(multimodalAlignOverlayImages?.checked) && imageItems.length > 0,
    };
  });

  const trackConfigs = [
    ...imageTrackConfigs,
    {
      key: "text",
      label: "Texte",
      hint: "segments horodatés",
      height: 132,
      visible: Boolean(multimodalAlignOverlaySegments?.checked) && textItems.length > 0,
    },
    {
      key: "pauses",
      label: "Pauses audio",
      hint: "pauses détectées",
      height: 42,
      visible: showPauseTrack && pauseItems.length > 0,
    },
    {
      key: "audio",
      label: "Audio",
      hint: "anomalies",
      height: 42,
      visible: showAudioTrack && audioItems.length > 0,
    },
    {
      key: "speech_rate",
      label: "Débit de parole",
      hint: "mots / seconde",
      height: 64,
      visible: speechRateItems.length > 0,
    },
    {
      key: "motion",
      label: "Mouvement",
      hint: "moyenne",
      height: 64,
      visible: motionItems.length > 0,
    },
    {
      key: "entropy",
      label: "Entropie",
      hint: "directionnelle",
      height: 64,
      visible: entropyItems.length > 0,
    },
  ].filter((track) => track.visible);

  if (!trackConfigs.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "multimodal-timeline";

  const summary = document.createElement("p");
  summary.className = "field-help";
  summary.textContent = summaryText
    || `Timeline multimodale · ${displayDurationSec.toFixed(2)} s · ${imageItems.length} image(s) · ${textItems.length} segment(s).`;
  wrapper.appendChild(summary);

  const shell = document.createElement("div");
  shell.className = "multimodal-timeline-shell";

  const labels = document.createElement("div");
  labels.className = "multimodal-timeline-labels";

  const scroll = document.createElement("div");
  scroll.className = "multimodal-timeline-scroll";

  const surfaces = document.createElement("div");
  surfaces.className = "multimodal-timeline-surfaces";
  surfaces.style.width = `${surfaceWidth}px`;

  const rulerLabel = document.createElement("div");
  rulerLabel.className = "multimodal-timeline-label multimodal-timeline-label--ruler";
  rulerLabel.textContent = "Temps";
  rulerLabel.style.height = `${rulerHeightPx}px`;
  labels.appendChild(rulerLabel);

  const ruler = document.createElement("div");
  ruler.className = "multimodal-timeline-ruler";
  ruler.style.height = `${rulerHeightPx}px`;
  ruler.style.width = `${surfaceWidth}px`;
  for (let second = 0; second <= Math.ceil(displayDurationSec); second += 1) {
    const tick = document.createElement("div");
    tick.className = "multimodal-timeline-tick";
    tick.style.left = `${second * pxPerSecond}px`;
    const text = document.createElement("span");
    text.textContent = `${second}s`;
    tick.appendChild(text);
    ruler.appendChild(tick);
  }
  surfaces.appendChild(ruler);

  const curveMode = String(curveModeOverride || "").trim().toLowerCase() === "raw"
    ? "raw"
    : String(curveModeOverride || "").trim().toLowerCase() === "smooth"
      ? "smooth"
      : getSelectedAlignmentCurveMode();

  const buildCurvePath = (points, smoothed) => {
    if (!points.length) return "";
    if (points.length === 1) {
      return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    }
    if (!smoothed) {
      return points.map((point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`
      ).join(" ");
    }
    let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let index = 1; index < points.length - 1; index += 1) {
      const current = points[index];
      const next = points[index + 1];
      const midX = (current.x + next.x) / 2;
      const midY = (current.y + next.y) / 2;
      path += ` Q ${current.x.toFixed(2)} ${current.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
    }
    const beforeLast = points[points.length - 2];
    const last = points[points.length - 1];
    path += ` Q ${beforeLast.x.toFixed(2)} ${beforeLast.y.toFixed(2)} ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
    return path;
  };

  const renderValueTrack = (lane, items, valueKey, trackKey) => {
    const chartHeight = Math.max(36, (Number.parseFloat(lane.style.height) || 80) - 8);
    const padX = 10;
    const padTop = 10;
    const padBottom = 12;
    const usableWidth = Math.max(24, surfaceWidth - (padX * 2));
    const usableHeight = Math.max(20, chartHeight - padTop - padBottom);
    const points = items
      .map((item) => {
        const rawTimeSec = Number(item?.time_sec);
        const value = Number(item?.[valueKey] ?? item?.value);
        if (!Number.isFinite(rawTimeSec) || !Number.isFinite(value)) return null;
        if (Number.isFinite(firstVisibleImageTimeSec) && rawTimeSec < firstVisibleImageTimeSec) return null;
        if (Number.isFinite(lastVisibleImageTimeSec) && rawTimeSec > lastVisibleImageTimeSec) return null;
        const timeSec = Math.max(0, Math.min(displayDurationSec, rawTimeSec));
        return {
          x: padX + ((Math.max(0, timeSec) / Math.max(displayDurationSec, 0.000001)) * usableWidth),
          value,
          timeSec,
          frameIndex: Number(item?.frame_index),
          label: String(item?.label || ""),
        };
      })
      .filter(Boolean);

    if (!points.length) return;

    const values = points.map((point) => point.value);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const range = Math.max(0.000001, maxValue - minValue);
    points.forEach((point) => {
      point.y = padTop + usableHeight - (((point.value - minValue) / range) * usableHeight);
      if (range <= 0.000001) {
        point.y = padTop + (usableHeight / 2);
      }
    });

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", `multimodal-timeline-chart-svg multimodal-timeline-chart-svg--${trackKey}`);
    svg.setAttribute("viewBox", `0 0 ${surfaceWidth} ${chartHeight}`);
    svg.setAttribute("preserveAspectRatio", "none");

    const midGuide = document.createElementNS(svgNS, "line");
    midGuide.setAttribute("class", "multimodal-timeline-chart-guide");
    midGuide.setAttribute("x1", "0");
    midGuide.setAttribute("x2", String(surfaceWidth));
    midGuide.setAttribute("y1", String(padTop + (usableHeight / 2)));
    midGuide.setAttribute("y2", String(padTop + (usableHeight / 2)));
    svg.appendChild(midGuide);

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("class", "multimodal-timeline-chart-path");
    path.setAttribute("d", buildCurvePath(points, curveMode === "smooth"));
    svg.appendChild(path);

    lane.appendChild(svg);
  };

  trackConfigs.forEach((track) => {
    const label = document.createElement("div");
    label.className = "multimodal-timeline-label multimodal-timeline-label--track";
    label.style.height = `${track.height}px`;
    const labelTitle = document.createElement("strong");
    labelTitle.textContent = track.label;
    label.appendChild(labelTitle);
    const labelHint = document.createElement("span");
    labelHint.textContent = track.hint;
    label.appendChild(labelHint);
    labels.appendChild(label);

    const lane = document.createElement("div");
    lane.className = `multimodal-timeline-lane multimodal-timeline-lane--${track.key}`;
    lane.style.height = `${track.height}px`;

    if (track.baseKey === "images" || String(track.key || "").startsWith("images__")) {
      const currentView = String(track.view || requestedView || "brute").trim() || "brute";
      imageItems.forEach((item, index) => {
        const itemTimeSec = Number(item?.time_sec);
        if (Number.isFinite(lastVisibleImageTimeSec) && itemTimeSec > lastVisibleImageTimeSec) return;
        if (Number.isFinite(itemTimeSec) && itemTimeSec > displayDurationSec) return;
        const motionRow = item?.row || effectiveMotionRows.find((row) => Number(row?.frame_index) === Number(item?.frame_index));
        if (!motionRow) return;
        const resolvedImage = resolveMotionImageSource(motionRow, currentView);
        if (!resolvedImage.src) return;
        const figure = document.createElement("figure");
        figure.className = "multimodal-timeline-image-item";
        const centeredLeftPx = (Number(item?.time_sec) * pxPerSecond) - imageThumbHalfWidthPx;
        figure.style.left = `${Math.max(0, Math.min(surfaceWidth - imageThumbWidthPx, centeredLeftPx))}px`;
        figure.appendChild(
          createPreviewableImage({
            src: resolvedImage.src,
            alt: `Image ${index + 1}`,
            title: Number.isFinite(item?.frame_index) ? `Image ${item.frame_index}` : `Image ${index + 1}`,
            kicker: `${kickerPrefix} · ${resolvedImage.label}`,
          })
        );
        const figcaption = document.createElement("figcaption");
        figcaption.textContent = Number.isFinite(item?.time_sec)
          ? `${Number(item.time_sec).toFixed(2)} s`
          : resolvedImage.label;
        figure.appendChild(figcaption);
        lane.appendChild(figure);
      });
    } else if (track.key === "text") {
      textItems.forEach((item, index) => {
        const layout = resolveTextTrackPauseLayout(item, pauseItems, displayDurationSec);
        if (!layout || layout.laneStartSec >= displayDurationSec) return;
        const group = document.createElement("div");
        group.className = "multimodal-timeline-text-group";
        const clippedLaneEndSec = Math.min(layout.laneEndSec, displayDurationSec);
        const groupWidth = Math.max(32, Math.max(0, clippedLaneEndSec - layout.laneStartSec) * pxPerSecond);
        group.style.left = `${Math.max(0, layout.laneStartSec * pxPerSecond)}px`;
        group.style.width = `${groupWidth}px`;
        group.style.height = `${Math.max(92, track.height - 14)}px`;

        const speechBlock = document.createElement("div");
        speechBlock.className = "multimodal-timeline-text-block multimodal-timeline-text-block--speech";
        const speechStartSec = Number(item?.start_sec);
        const speechEndSec = Number(item?.end_sec);
        const startSec = layout.speechStartSec;
        const endSec = layout.speechEndSec;
        const clippedEndSec = Math.min(endSec, displayDurationSec);
        const speechDurationSec = Number(item?.speech_duration_sec);
        const contextDurationSec = Number(item?.context_duration_sec);
        const speechLeftPx = Math.max(0, (startSec - layout.laneStartSec) * pxPerSecond);
        const speechWidthPx = Math.max(32, Math.max(0, clippedEndSec - startSec) * pxPerSecond);
        speechBlock.style.left = `${speechLeftPx}px`;
        speechBlock.style.width = `${speechWidthPx}px`;
        speechBlock.style.top = `0px`;
        speechBlock.style.bottom = `0px`;
        const tooltipParts = [`parole ${speechStartSec.toFixed(2)} s → ${speechEndSec.toFixed(2)} s`];
        if (Number.isFinite(startSec) && Number.isFinite(endSec) && (Math.abs(startSec - speechStartSec) > 0.001 || Math.abs(endSec - speechEndSec) > 0.001)) {
          tooltipParts.push(`images ${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`);
        }
        if (Number.isFinite(contextDurationSec) && contextDurationSec > 0) {
          tooltipParts.push(`total ${contextDurationSec.toFixed(2)} s`);
        } else if (Number.isFinite(speechDurationSec) && speechDurationSec > 0) {
          tooltipParts.push(`durée ${speechDurationSec.toFixed(2)} s`);
        }
        tooltipParts.push(String(item?.text || "").trim());
        speechBlock.title = tooltipParts.join(" · ");
        const blockTitle = document.createElement("strong");
        blockTitle.textContent = item.segment_id ? `Segment ${item.segment_id}` : `Segment ${index + 1}`;
        speechBlock.appendChild(blockTitle);
        const timedSlots = createAlignmentTimedTextSlots(item, layout, imageItems, pxPerSecond);
        speechBlock.appendChild(timedSlots || createAlignmentReadableTextLine(item, layout, null));

        group.appendChild(speechBlock);
        lane.appendChild(group);
      });
      renderStandalonePausesInTextLane(lane, pauseItems, textItems, pxPerSecond, displayDurationSec, track.height);
    } else if (track.key === "pauses") {
      mergePauseSegmentsForDisplay(
        pauseItems.map((item) => ({
          ...item,
          startSec: Number(item?.start_sec),
          endSec: Number(item?.end_sec),
        }))
      ).forEach((item) => {
        const startSec = Number(item?.startSec ?? item?.start_sec);
        const endSec = Number(item?.endSec ?? item?.end_sec);
        if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || startSec >= displayDurationSec) return;
        const clippedEndSec = Math.min(endSec, displayDurationSec);
        const block = document.createElement("div");
        block.className = "multimodal-timeline-audio-block";
        block.style.left = `${Math.max(0, startSec * pxPerSecond)}px`;
        block.style.width = `${Math.max(10, Math.max(0, clippedEndSec - startSec) * pxPerSecond)}px`;
        block.style.background = "linear-gradient(90deg, #6d7b88, #9aa7b2)";
        const pauseDurationSec = Math.max(0, endSec - startSec);
        const pauseKindLabel = "pause audio";
        block.title = `${pauseKindLabel} · ${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`;
        const blockTitle = document.createElement("strong");
        blockTitle.textContent = pauseKindLabel;
        block.appendChild(blockTitle);
        const blockMeta = document.createElement("span");
        blockMeta.textContent = Number.isFinite(pauseDurationSec)
          ? `${pauseDurationSec.toFixed(2)} s`
          : `${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`;
        block.appendChild(blockMeta);
        lane.appendChild(block);
      });
    } else if (track.key === "audio") {
      audioItems.forEach((item) => {
        const startSec = Number(item?.start_sec);
        const endSec = Number(item?.end_sec);
        if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || startSec >= displayDurationSec) return;
        const clippedEndSec = Math.min(endSec, displayDurationSec);
        const block = document.createElement("div");
        block.className = "multimodal-timeline-audio-block";
        block.style.left = `${Math.max(0, startSec * pxPerSecond)}px`;
        block.style.width = `${Math.max(10, Math.max(0, clippedEndSec - startSec) * pxPerSecond)}px`;
        const zScore = Number(item?.z_score);
        block.title = Number.isFinite(zScore)
          ? `Anomalie audio · ${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s · z-score ${zScore.toFixed(3)}`
          : `Anomalie audio · ${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`;
        const blockTitle = document.createElement("strong");
        blockTitle.textContent = "anomalie audio";
        block.appendChild(blockTitle);
        const blockMeta = document.createElement("span");
        blockMeta.textContent = Number.isFinite(zScore)
          ? `z-score ${zScore.toFixed(2)}`
          : `${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`;
        block.appendChild(blockMeta);
        lane.appendChild(block);
      });
    } else if (track.key === "speech_rate") {
      renderValueTrack(lane, speechRateItems, "value", "speech-rate");
    } else if (track.key === "motion") {
      renderValueTrack(lane, motionItems, "value", "motion");
    } else if (track.key === "entropy") {
      renderValueTrack(lane, entropyItems, "value", "entropy");
    }

    surfaces.appendChild(lane);
  });

  scroll.appendChild(surfaces);
  shell.appendChild(labels);
  shell.appendChild(scroll);
  wrapper.appendChild(shell);
  container.appendChild(wrapper);
}

function renderAlignmentTimeline(container, options = {}) {
  renderAlignmentTimelineLike(container, {
    ...options,
    timeline: getParsedAlignmentTimelineData(),
    motionRows: getParsedMotionRows() || [],
    requestedView: getSelectedAlignmentImageView(),
    resolveMotionImageSource: (motionRow, view) => resolveAlignmentImageSourceForMotionRow(motionRow, view),
    kickerPrefix: "Alignement",
  });
}

function renderAlignmentCards(container, options = {}) {
  if (!container) return;
  const { emptyMessage = "Le fichier d'alignement est vide ou illisible.", maxItems = null } = options;
  clearContainer(container);

  const parsedRows = getParsedAlignmentRows();
  if (!Array.isArray(parsedRows) || !parsedRows.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const gallery = document.createElement("div");
  gallery.className = "multimodal-segment-sync-list";

  const visibleRows = Number.isFinite(maxItems) ? parsedRows.slice(0, maxItems) : parsedRows;
  const requestedView = getSelectedAlignmentImageView();
  const motionRows = getParsedMotionRows();
  visibleRows.forEach((row, index) => {
    const card = document.createElement("article");
    card.className = "multimodal-segment-sync-card";

    const header = document.createElement("div");
    header.className = "multimodal-segment-sync-header";

    const title = document.createElement("h4");
    const segmentId = String(row.segment_id || row.segmentId || "").trim();
    title.textContent = segmentId ? `Segment ${segmentId}` : `Segment ${index + 1}`;
    header.appendChild(title);

    const meta = document.createElement("p");
    meta.className = "multimodal-segment-sync-meta";
    const startSec = Number(row.start_sec);
    const endSec = Number(row.end_sec);
    const frameCount = Number(row.frame_count_sync);
    const timeLabel = Number.isFinite(startSec) && Number.isFinite(endSec)
      ? `${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`
      : "Horodatage indisponible";
    const frameLabel = Number.isFinite(frameCount) ? `${frameCount} image(s)` : "0 image";
    meta.textContent = `${timeLabel} · ${frameLabel}`;
    header.appendChild(meta);
    card.appendChild(header);

    const body = document.createElement("div");
    body.className = "multimodal-segment-sync-body";

    const imageBlock = document.createElement("div");
    imageBlock.className = "multimodal-segment-sync-image";
    const segmentMotionRows = getMotionRowsWithinAlignmentSegment(row, motionRows);
    const segmentGallery = document.createElement("div");
    segmentGallery.className = "multimodal-alignment-segment-gallery";

    if (segmentMotionRows.length) {
      const timelineTitle = document.createElement("p");
      timelineTitle.className = "field-help";
      timelineTitle.textContent = `Timeline du segment : ${segmentMotionRows.length} image(s) dans l'ordre temporel.`;
      imageBlock.appendChild(timelineTitle);

      segmentMotionRows.forEach((motionRow, motionIndex) => {
        const resolvedImage = resolveAlignmentImageSourceForMotionRow(motionRow, requestedView);
        if (!resolvedImage.src) return;

        const item = document.createElement("figure");
        item.className = "multimodal-alignment-segment-gallery-item";
        item.appendChild(
          createPreviewableImage({
            src: resolvedImage.src,
            alt: `${title.textContent} · image ${motionIndex + 1}`,
            title: `${title.textContent} · image ${motionIndex + 1}`,
            kicker: `Alignement · ${resolvedImage.label}`
          })
        );
        const figcaption = document.createElement("figcaption");
        figcaption.className = "result-gallery-caption";
        const timeSec = Number(motionRow?.time_sec);
        const frameIndex = Number(motionRow?.frame_index);
        const parts = [resolvedImage.label];
        if (Number.isFinite(frameIndex)) parts.push(`image ${frameIndex}`);
        if (Number.isFinite(timeSec)) parts.push(`${timeSec.toFixed(2)} s`);
        figcaption.textContent = parts.join(" · ");
        item.appendChild(figcaption);
        if (resolvedImage.fallbackNote) {
          const fallback = document.createElement("p");
          fallback.className = "field-help";
          fallback.textContent = resolvedImage.fallbackNote;
          item.appendChild(fallback);
        }
        item.appendChild(createHighlightedAlignmentText(row, timeSec));
        segmentGallery.appendChild(item);
      });
      imageBlock.appendChild(segmentGallery);
    } else {
      const resolvedImage = resolveAlignmentImageSource(row, requestedView, motionRows);
      if (resolvedImage.src) {
        imageBlock.appendChild(
          createPreviewableImage({
            src: resolvedImage.src,
            alt: title.textContent,
            title: title.textContent,
            kicker: `Alignement · ${resolvedImage.label}`
          })
        );
      } else {
        imageBlock.appendChild(createEmptyState("Aucune image synchronisée disponible pour ce segment."));
      }
      imageBlock.appendChild(createHighlightedAlignmentText(row));
    }

    body.appendChild(imageBlock);

    card.appendChild(body);
    gallery.appendChild(card);
  });

  container.appendChild(gallery);
}

function renderAlignmentImageGroups(container, options = {}) {
  if (!container) return;
  const { emptyMessage = "Le fichier d'alignement est vide ou illisible." } = options;
  clearContainer(container);

  const parsedRows = getParsedAlignmentRows();
  if (!Array.isArray(parsedRows) || !parsedRows.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const requestedView = getSelectedAlignmentImageView();
  const motionRows = getParsedMotionRows();
  const groups = new Map();

  parsedRows.forEach((row, index) => {
    const resolvedImage = resolveAlignmentImageSource(row, requestedView, motionRows);
    const fallbackKey = getAlignmentFramePathCandidates(row).join("|") || `segment-${index + 1}`;
    const groupKey = resolvedImage.absolutePath || fallbackKey;
    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        resolvedImage,
        rows: [],
        sortTime: Number(row?.nearest_frame_time_sec_sync),
      });
    }
    groups.get(groupKey).rows.push(row);
  });

  const orderedGroups = Array.from(groups.values()).sort((left, right) => {
    const leftTime = Number.isFinite(left.sortTime) ? left.sortTime : Number.POSITIVE_INFINITY;
    const rightTime = Number.isFinite(right.sortTime) ? right.sortTime : Number.POSITIVE_INFINITY;
    return leftTime - rightTime;
  });

  if (!orderedGroups.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const gallery = document.createElement("div");
  gallery.className = "multimodal-segment-sync-list";

  orderedGroups.forEach((group, index) => {
    const card = document.createElement("article");
    card.className = "multimodal-segment-sync-card";

    const header = document.createElement("div");
    header.className = "multimodal-segment-sync-header";

    const title = document.createElement("h4");
    title.textContent = `Image ${index + 1}`;
    header.appendChild(title);

    const meta = document.createElement("p");
    meta.className = "multimodal-segment-sync-meta";
    meta.textContent = `${group.rows.length} segment(s) synchronisé(s)`;
    header.appendChild(meta);
    card.appendChild(header);

    const body = document.createElement("div");
    body.className = "multimodal-segment-sync-body";

    const imageBlock = document.createElement("div");
    imageBlock.className = "multimodal-segment-sync-image";

    if (group.resolvedImage.src) {
      imageBlock.appendChild(
        createPreviewableImage({
          src: group.resolvedImage.src,
          alt: title.textContent,
          title: title.textContent,
          kicker: `Alignement · ${group.resolvedImage.label}`
        })
      );

      const caption = document.createElement("p");
      caption.className = "result-gallery-caption";
      const groupTime = Number(group.sortTime);
      const captionParts = [group.resolvedImage.label];
      if (Number.isFinite(groupTime)) {
        captionParts.push(`temps image : ${groupTime.toFixed(2)} s`);
      }
      caption.textContent = captionParts.join(" · ");
      imageBlock.appendChild(caption);

      if (group.resolvedImage.fallbackNote) {
        const fallback = document.createElement("p");
        fallback.className = "field-help";
        fallback.textContent = group.resolvedImage.fallbackNote;
        imageBlock.appendChild(fallback);
      }

      const textList = document.createElement("div");
      textList.className = "multimodal-segment-sync-text-list";

      group.rows.forEach((row) => {
        const entry = document.createElement("div");
        entry.className = "multimodal-segment-sync-text-entry";

        const entryMeta = document.createElement("p");
        entryMeta.className = "multimodal-segment-sync-meta";
        const startSec = Number(row?.start_sec);
        const endSec = Number(row?.end_sec);
        entryMeta.textContent = Number.isFinite(startSec) && Number.isFinite(endSec)
          ? `${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`
          : "Horodatage indisponible";
        entry.appendChild(entryMeta);

        entry.appendChild(createHighlightedAlignmentText(row));

        textList.appendChild(entry);
      });

      imageBlock.appendChild(textList);
    } else {
      imageBlock.appendChild(createEmptyState("Aucune image synchronisée disponible pour cette vue."));
    }

    body.appendChild(imageBlock);
    card.appendChild(body);
    gallery.appendChild(card);
  });

  container.appendChild(gallery);
}

function renderMultimodalAlignmentResults() {
  renderAlignmentTimeline(multimodalAlignPreview, {
    emptyMessage: "Aucune timeline d'alignement n'est disponible pour le moment. Importe un CSV de segments et garde une séquence d'images analysée disponible.",
  });
}

function parseMultimodalNodesGraphPayload() {
  const result = appState.multimodalResults?.noeuds;
  const artifact = result?.graphJsonArtifact || null;
  if (!artifact) return null;
  try {
    return JSON.parse(artifactDataToText(artifact));
  } catch (_error) {
    return null;
  }
}

function formatNodeTimeLabel(node) {
  const startSec = Number(node?.start_sec);
  const endSec = Number(node?.end_sec);
  const timeSec = Number(node?.time_sec);
  if (Number.isFinite(startSec) && Number.isFinite(endSec) && endSec > startSec) {
    return `${startSec.toFixed(2)} s → ${endSec.toFixed(2)} s`;
  }
  if (Number.isFinite(timeSec)) {
    return `${timeSec.toFixed(2)} s`;
  }
  return "N/A";
}

function renderMultimodalNodesSummaryResult(container, payload) {
  clearContainer(container);
  const summary = payload?.summary || {};
  const selectionMode = String(summary?.selection_mode || "threshold");
  const cards = [
    ["Événements visuels", summary?.event_count],
    ["Segments texte", summary?.text_node_count],
    ["Liens", summary?.edge_count],
    ["Entropie max", summary?.max_entropy_peak],
    ["Mode", selectionMode === "local-peaks" ? "Pics locaux" : "Moyenne + kσ"],
  ];
  if (selectionMode !== "local-peaks") {
    cards.push(["Seuil entropie", summary?.entropy_threshold]);
  }
  const grid = document.createElement("div");
  grid.className = "comparison-ab-summary-grid";
  cards.forEach(([label, value]) => {
    const card = document.createElement("div");
    card.className = "comparison-ab-summary-card";
    const title = document.createElement("strong");
    title.textContent = String(label);
    const content = document.createElement("span");
    content.textContent = formatSummaryValue(value);
    card.append(title, content);
    grid.appendChild(card);
  });
  container.appendChild(grid);
  if (selectionMode === "local-peaks") {
    const note = document.createElement("p");
    note.className = "field-help";
    note.textContent = "Mode actif : pics locaux. Le graphe retient les sommets d'entropie par rapport à leurs voisines, puis regroupe les images consécutives.";
    container.appendChild(note);
  } else if (Number.isFinite(Number(summary?.mean_entropy_global)) && Number.isFinite(Number(summary?.std_entropy_global))) {
    const note = document.createElement("p");
    note.className = "field-help";
    note.textContent = `Sélection des événements : H ≥ μ + kσ, avec μ = ${Number(summary.mean_entropy_global).toFixed(3)}, σ = ${Number(summary.std_entropy_global).toFixed(3)}, k = ${Number(summary?.entropy_k ?? 1).toFixed(1)}.`;
    container.appendChild(note);
  }
}

function syncMultimodalNodesControls() {
  if (!multimodalNodesEntropyK) return;
  const eventMode = String(multimodalNodesEventMode?.value || "threshold");
  multimodalNodesEntropyK.disabled = eventMode === "local-peaks";
}

function renderMultimodalNodeDetail(container, payload, nodeId) {
  clearContainer(container);
  const nodes = Array.isArray(payload?.nodes) ? payload.nodes : [];
  const edges = Array.isArray(payload?.edges) ? payload.edges : [];
  const motionResult = appState.multimodalResults?.mouvements || null;
  const node = nodes.find((entry) => String(entry?.id) === String(nodeId)) || nodes[0] || null;
  if (!node) {
    container.appendChild(createEmptyState("Aucun nœud sélectionné."));
    return;
  }

  const title = document.createElement("h4");
  title.textContent = String(node?.label || "Nœud");
  container.appendChild(title);

  const meta = document.createElement("p");
  meta.className = "field-help";
  meta.textContent = `${node?.type === "event" ? "Événement visuel" : "Segment texte"} · ${formatNodeTimeLabel(node)}`;
  container.appendChild(meta);

  if (node?.type === "event") {
    const stablePreviewPaths = uniqueNonEmptyStrings([
      node?.entropy_preview_path,
      node?.frame_preview_path,
    ]);
    const previewPaths = stablePreviewPaths.length
      ? stablePreviewPaths
      : uniqueNonEmptyStrings([node?.image_path]);
    const previewUrls = previewPaths
      .map((path) => {
        const artifact = motionResult
          ? findArtifactForAbsolutePath(motionResult.artifacts, motionResult.outputDir, path)
          : null;
        return artifact ? artifactDataToObjectUrl(artifact) : maybeCreateLocalFileUrl(path);
      })
      .filter(Boolean);
    if (previewUrls.length) {
      const previewImage = createPreviewableImage({
        src: previewUrls[0],
        alt: String(node?.label || "Événement visuel"),
        title: String(node?.label || "Événement visuel"),
        kicker: "Noeuds"
      });
      let previewIndex = 0;
      previewImage.addEventListener("error", () => {
        previewIndex += 1;
        if (previewIndex < previewUrls.length) {
          previewImage.src = previewUrls[previewIndex];
        }
      }, { once: false });
      container.appendChild(previewImage);
    } else {
      container.appendChild(createEmptyState("Image d'événement introuvable."));
    }
    const list = document.createElement("dl");
    list.className = "motion-metrics-list";
    [
      ["Entropie pic", Number(node?.entropy_peak)],
      ["Entropie moyenne", Number(node?.entropy_mean)],
      ["Mouvement moyen", Number(node?.motion_mean)],
      ["Direction", String(node?.direction_label || "").trim()],
    ].forEach(([label, rawValue]) => {
      if (rawValue === "" || rawValue === null || rawValue === undefined) return;
      const dt = document.createElement("dt");
      dt.textContent = String(label);
      const dd = document.createElement("dd");
      dd.textContent = typeof rawValue === "number" && Number.isFinite(rawValue)
        ? rawValue.toFixed(3)
        : String(rawValue);
      list.append(dt, dd);
    });
    container.appendChild(list);
  } else {
    const text = document.createElement("p");
    text.className = "multimodal-node-text";
    text.textContent = String(node?.text || node?.text_excerpt || "").trim() || "Aucun texte.";
    container.appendChild(text);
  }

  const linkedEdges = edges.filter((edge) => String(edge?.source) === String(node.id) || String(edge?.target) === String(node.id));
  if (linkedEdges.length) {
    const related = document.createElement("div");
    related.className = "result-table-caption";
    related.textContent = `${linkedEdges.length} lien(s) associé(s).`;
    container.appendChild(related);
  }
}

function buildMultimodalNodesNetworkLayout(nodes, edges, width, height) {
  const margin = 64;
  const innerWidth = Math.max(240, width - (margin * 2));
  const innerHeight = Math.max(240, height - (margin * 2));
  const events = nodes.filter((node) => node?.type === "event");
  const texts = nodes.filter((node) => node?.type === "text");
  const degreeById = new Map();
  edges.forEach((edge) => {
    const sourceId = String(edge?.source || "");
    const targetId = String(edge?.target || "");
    if (sourceId) degreeById.set(sourceId, (degreeById.get(sourceId) || 0) + 1);
    if (targetId) degreeById.set(targetId, (degreeById.get(targetId) || 0) + 1);
  });

  const positionedNodes = nodes.map((node, index) => {
    const isEvent = node?.type === "event";
    const bucket = isEvent ? events : texts;
    const bucketIndex = Math.max(0, bucket.findIndex((entry) => String(entry?.id) === String(node?.id)));
    const count = Math.max(1, bucket.length);
    const ratio = count === 1 ? 0.5 : bucketIndex / (count - 1);
    const baseX = isEvent
      ? margin + (innerWidth * 0.28)
      : margin + (innerWidth * 0.72);
    const wave = Math.sin((ratio * Math.PI * 2) + (isEvent ? 0 : Math.PI / 3)) * Math.min(90, innerWidth * 0.12);
    const baseY = margin + (innerHeight * (0.12 + (ratio * 0.76)));
    return {
      ...node,
      x: baseX + wave,
      y: baseY,
      vx: 0,
      vy: 0,
      radius: isEvent ? 18 : 16,
      degree: degreeById.get(String(node?.id)) || 0,
      clusterX: baseX,
    };
  });

  const nodeById = new Map(positionedNodes.map((node) => [String(node.id), node]));
  const springs = edges
    .map((edge) => {
      const source = nodeById.get(String(edge?.source || ""));
      const target = nodeById.get(String(edge?.target || ""));
      if (!source || !target) return null;
      const isCrossType = source.type !== target.type;
      return {
        source,
        target,
        restLength: isCrossType ? 220 : 140,
        strength: isCrossType ? 0.022 : 0.014,
      };
    })
    .filter(Boolean);

  for (let iteration = 0; iteration < 180; iteration += 1) {
    for (let leftIndex = 0; leftIndex < positionedNodes.length; leftIndex += 1) {
      const left = positionedNodes[leftIndex];
      for (let rightIndex = leftIndex + 1; rightIndex < positionedNodes.length; rightIndex += 1) {
        const right = positionedNodes[rightIndex];
        let dx = right.x - left.x;
        let dy = right.y - left.y;
        let distanceSq = (dx * dx) + (dy * dy);
        if (distanceSq < 1) {
          dx = 0.5 - Math.random();
          dy = 0.5 - Math.random();
          distanceSq = (dx * dx) + (dy * dy);
        }
        const distance = Math.sqrt(distanceSq);
        const force = Math.min(3600, 1900 / distanceSq);
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;
        left.vx -= fx;
        left.vy -= fy;
        right.vx += fx;
        right.vy += fy;
      }
    }

    springs.forEach((spring) => {
      const dx = spring.target.x - spring.source.x;
      const dy = spring.target.y - spring.source.y;
      const distance = Math.max(1, Math.sqrt((dx * dx) + (dy * dy)));
      const delta = distance - spring.restLength;
      const force = delta * spring.strength;
      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;
      spring.source.vx += fx;
      spring.source.vy += fy;
      spring.target.vx -= fx;
      spring.target.vy -= fy;
    });

    positionedNodes.forEach((node) => {
      const pullX = (node.clusterX - node.x) * 0.008;
      const pullY = ((height / 2) - node.y) * 0.0015;
      node.vx += pullX;
      node.vy += pullY;
      node.vx *= 0.79;
      node.vy *= 0.79;
      node.x += node.vx;
      node.y += node.vy;
      node.x = Math.max(margin, Math.min(width - margin, node.x));
      node.y = Math.max(margin, Math.min(height - margin, node.y));
    });
  }

  return positionedNodes;
}

function renderMultimodalNodesGraphResult(container, detailContainer, payload) {
  clearContainer(container);
  const nodes = Array.isArray(payload?.nodes) ? payload.nodes : [];
  const edges = Array.isArray(payload?.edges) ? payload.edges : [];
  if (!nodes.length) {
    container.appendChild(createEmptyState("Aucun nœud n'a été calculé."));
    clearContainer(detailContainer);
    detailContainer.appendChild(createEmptyState("Aucun détail à afficher."));
    return;
  }

  const width = Math.max(980, Math.min(1560, 920 + (nodes.length * 26)));
  const height = Math.max(520, Math.min(920, 420 + (nodes.length * 18)));
  const positionedNodes = buildMultimodalNodesNetworkLayout(nodes, edges, width, height);
  const nodeById = new Map(positionedNodes.map((node) => [String(node.id), node]));

  const wrapper = document.createElement("div");
  wrapper.className = "multimodal-nodes-graph-wrap";
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "multimodal-nodes-graph");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const leftLabel = document.createElementNS(svgNS, "text");
  leftLabel.setAttribute("x", "46");
  leftLabel.setAttribute("y", "34");
  leftLabel.setAttribute("class", "multimodal-nodes-zone-label");
  leftLabel.textContent = "Événements visuels";
  svg.appendChild(leftLabel);

  const rightLabel = document.createElementNS(svgNS, "text");
  rightLabel.setAttribute("x", String(width - 210));
  rightLabel.setAttribute("y", "34");
  rightLabel.setAttribute("class", "multimodal-nodes-zone-label");
  rightLabel.textContent = "Segments texte liés";
  svg.appendChild(rightLabel);

  edges.forEach((edge) => {
    const source = nodeById.get(String(edge?.source));
    const target = nodeById.get(String(edge?.target));
    if (!source || !target) return;
    const path = document.createElementNS(svgNS, "path");
    const controlX = (source.x + target.x) / 2;
    const verticalLift = source.type === target.type ? 28 : 0;
    const controlY = ((source.y + target.y) / 2) - verticalLift;
    path.setAttribute("d", `M ${source.x} ${source.y} Q ${controlX} ${controlY} ${target.x} ${target.y}`);
    path.setAttribute("class", `multimodal-nodes-edge multimodal-nodes-edge--${String(edge?.type || "temporal")}`);
    svg.appendChild(path);
  });

  positionedNodes.forEach((node) => {
    const circle = document.createElementNS(svgNS, "circle");
    circle.setAttribute("cx", String(node.x));
    circle.setAttribute("cy", String(node.y));
    circle.setAttribute("r", String(node.radius + Math.min(6, node.degree)));
    circle.setAttribute("class", `multimodal-nodes-node multimodal-nodes-node--${node.type === "event" ? "event" : "text"}`);
    circle.style.cursor = "pointer";
    circle.addEventListener("click", () => renderMultimodalNodeDetail(detailContainer, payload, node.id));
    svg.appendChild(circle);

    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", String(node.x));
    label.setAttribute("y", String(node.y + 4));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("class", "multimodal-nodes-node-label");
    label.textContent = node.type === "event"
      ? `E${String(node.id).replace("event_", "")}`
      : `S${String(node.segment_id || node.id).replace("text_", "")}`;
    label.setAttribute("fill", node.type === "event" ? "#ffffff" : "#5a4838");
    label.style.cursor = "pointer";
    label.addEventListener("click", () => renderMultimodalNodeDetail(detailContainer, payload, node.id));
    svg.appendChild(label);

    const caption = document.createElementNS(svgNS, "text");
    caption.setAttribute("x", String(node.x));
    caption.setAttribute("y", String(node.y + node.radius + 18));
    caption.setAttribute("text-anchor", "middle");
    caption.setAttribute("class", "multimodal-nodes-node-caption");
    caption.textContent = node.type === "event"
      ? formatNodeTimeLabel(node)
      : String(node?.label || "");
    svg.appendChild(caption);
  });

  wrapper.appendChild(svg);
  container.appendChild(wrapper);
  renderMultimodalNodeDetail(detailContainer, payload, positionedNodes[0]?.id);
}

function renderMultimodalNodesResults() {
  syncMultimodalNodesControls();
  const result = appState.multimodalResults?.noeuds;
  const payload = parseMultimodalNodesGraphPayload();
  const nodesRequestReady = Boolean(buildMultimodalNodesArgs());

  if (multimodalNodesSourcesStatus) {
    if (result?.outputDir) {
      setReadonlyStatus(multimodalNodesSourcesStatus, `Graphe disponible : ${result.outputDir}`);
    } else if (!nodesRequestReady) {
      setReadonlyStatus(multimodalNodesSourcesStatus, "Lance d'abord l'alignement et garde les mouvements disponibles pour construire les nœuds.");
    } else {
      setReadonlyStatus(multimodalNodesSourcesStatus, "Les sources sont prêtes. Tu peux construire le graphe de nœuds.");
    }
  }

  if (!payload) {
    clearContainer(multimodalNodesSummary);
    clearContainer(multimodalNodesGraph);
    clearContainer(multimodalNodesDetail);
    clearContainer(multimodalNodesTable);
    clearContainer(multimodalEdgesTable);
    multimodalNodesSummary?.appendChild(createEmptyState("Aucun résumé de nœuds n'est disponible."));
    multimodalNodesGraph?.appendChild(createEmptyState("Aucun graphe de nœuds n'est disponible."));
    multimodalNodesDetail?.appendChild(createEmptyState("Aucun détail à afficher."));
    multimodalNodesTable?.appendChild(createEmptyState("Aucun tableau de nœuds n'est disponible."));
    multimodalEdgesTable?.appendChild(createEmptyState("Aucun tableau de liens n'est disponible."));
    return;
  }

  renderMultimodalNodesSummaryResult(multimodalNodesSummary, payload);
  renderMultimodalNodesGraphResult(multimodalNodesGraph, multimodalNodesDetail, payload);

  const nodes = Array.isArray(payload?.nodes) ? payload.nodes : [];
  const edges = Array.isArray(payload?.edges) ? payload.edges : [];
  renderTable(multimodalNodesTable, {
    headers: ["Nœud", "Type", "Repère (s)", "Entropie", "Extrait"],
    rows: nodes.map((node) => [
      String(node?.label || ""),
      node?.type === "event" ? "événement visuel" : "segment texte",
      Number.isFinite(Number(node?.time_sec)) ? Number(node.time_sec).toFixed(2) : "",
      Number.isFinite(Number(node?.entropy_peak)) ? Number(node.entropy_peak).toFixed(3) : "",
      String(node?.text_excerpt || node?.direction_label || "").slice(0, 120),
    ]),
  }, {
    title: "Nœuds",
    maxRows: 120,
  });

  renderTable(multimodalEdgesTable, {
    headers: ["Source", "Cible", "Type", "Poids", "Détail"],
    rows: edges.map((edge) => [
      String(edge?.source || ""),
      String(edge?.target || ""),
      String(edge?.type || ""),
      Number.isFinite(Number(edge?.weight)) ? Number(edge.weight).toFixed(3) : "",
      String(edge?.shared_terms || edge?.label || "").slice(0, 120),
    ]),
  }, {
    title: "Liens",
    maxRows: 160,
  });
}

function findMotionMetricsForImage({ file, index, rows, imagePaths = [] }) {
  if (!Array.isArray(rows) || !rows.length) return null;

  const candidates = [];
  const nativePath = getNativeFilePath(file);
  if (nativePath) candidates.push(normalizePath(nativePath));
  const preparedPath = String(imagePaths[index] || "").trim();
  if (preparedPath) candidates.push(normalizePath(preparedPath));
  const fileName = String(file?.name || "").trim().toLowerCase();
  if (fileName) candidates.push(fileName);

  return rows.find((row) => {
    const imagePath = String(row.image_path || row.imagePath || "").trim();
    if (!imagePath) return false;
    const normalized = normalizePath(imagePath);
    const basename = normalized.split("/").pop() || normalized;
    return candidates.some((candidate) => candidate && (normalized === candidate || basename === candidate));
  }) || null;
}

function findArtifactForAbsolutePath(artifacts, outputDir, absolutePath) {
  if (!Array.isArray(artifacts) || !outputDir || !absolutePath) return null;
  const expected = normalizePath(String(absolutePath));
  return artifacts.find((artifact) => {
    const relativePath = String(artifact?.relativePath || "").trim();
    if (!relativePath) return false;
    const candidate = normalizePath(
      `${String(outputDir).replace(/[\\/]+$/, "")}/${relativePath.replace(/^[/\\]+/, "")}`
    );
    return candidate === expected;
  }) || null;
}

function getMotionResultLabel(metrics, fallbackIndex = 1, pathKey = "") {
  const imagePath = String(metrics?.image_path || metrics?.frame_preview_path || "").trim();
  const fileName = imagePath ? imagePath.split(/[\\/]/).pop() : "";
  const timeSec = Number(metrics?.time_sec);
  const frameIndex = Number(metrics?.frame_index || fallbackIndex);
  const isReference = String(metrics?.frame_role || "") === "reference";
  const isRawView = pathKey === "frame_preview_path";

  if (!isRawView && Number.isFinite(frameIndex)) {
    const startIndex = Math.max(1, frameIndex - 1);
    const transitionLabel = `Transition ${startIndex}→${frameIndex}`;
    return Number.isFinite(timeSec)
      ? `${transitionLabel} · ${timeSec.toFixed(2)} s`
      : transitionLabel;
  }

  if (isReference) {
    return fileName ? `${fileName} · référence initiale` : `Image ${frameIndex} · référence initiale`;
  }

  if (fileName) {
    return Number.isFinite(timeSec) ? `${fileName} · ${timeSec.toFixed(2)} s` : fileName;
  }
  return Number.isFinite(timeSec)
    ? `Image ${frameIndex} · ${timeSec.toFixed(2)} s`
    : `Image ${frameIndex}`;
}

function buildMotionCaption(metrics) {
  const parts = [];
  const entropy = Number(metrics?.roi_directional_entropy);
  if (Number.isFinite(entropy) && Math.abs(entropy) > 1e-9) {
    parts.push(`entropie ${entropy.toFixed(3)}`);
  }
  if (String(metrics?.face_analysis_mode || "").trim().toLowerCase() === "manuel" && metrics?.tracked_face_status) {
    parts.push(`suivi ${String(metrics.tracked_face_status)}`);
  }
  return parts.join(" · ");
}

function buildImagePreviewItemFromElement(image, fallback = {}) {
  const title = String(image?.dataset?.previewTitle || image?.alt || fallback.title || "Image").trim() || "Image";
  const kicker = String(image?.dataset?.previewKicker || fallback.kicker || "Résultat").trim() || "Résultat";
  const src = String(image?.currentSrc || image?.src || fallback.src || "").trim();
  return { title, kicker, src };
}

function collectImagePreviewItems(sourceElement, fallbackItem = null) {
  if (!(sourceElement instanceof HTMLImageElement)) {
    return {
      items: fallbackItem?.src ? [fallbackItem] : [],
      index: fallbackItem?.src ? 0 : -1
    };
  }

  let scope = sourceElement.parentElement;
  while (scope && scope !== document.body) {
    const candidates = Array.from(scope.querySelectorAll('img[data-previewable="true"]'))
      .filter((node) => node instanceof HTMLImageElement);
    if (candidates.length > 1 && candidates.includes(sourceElement)) {
      return {
        items: candidates
          .map((image) => buildImagePreviewItemFromElement(image))
          .filter((item) => item.src),
        index: candidates.indexOf(sourceElement)
      };
    }
    scope = scope.parentElement;
  }

  const item = fallbackItem?.src
    ? fallbackItem
    : buildImagePreviewItemFromElement(sourceElement);
  return {
    items: item.src ? [item] : [],
    index: item.src ? 0 : -1
  };
}

function updateImagePreviewNavigationState() {
  const total = appState.imagePreviewItems.length;
  const index = appState.imagePreviewIndex;
  if (imagePreviewCounter) {
    imagePreviewCounter.textContent = total > 0 ? `Image ${index + 1} / ${total}` : "Image 0 / 0";
  }
  if (imagePreviewPrevBtn) {
    imagePreviewPrevBtn.disabled = !(total > 1 && index > 0);
  }
  if (imagePreviewNextBtn) {
    imagePreviewNextBtn.disabled = !(total > 1 && index < total - 1);
  }
}

function renderActiveImagePreview() {
  const item = appState.imagePreviewItems[appState.imagePreviewIndex] || null;
  if (imagePreviewKicker) {
    imagePreviewKicker.textContent = item?.kicker || "Résultat";
  }
  if (imagePreviewTitle) {
    imagePreviewTitle.textContent = item?.title || "Image";
  }
  if (imagePreviewContent) {
    imagePreviewContent.innerHTML = "";
    if (item?.src) {
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = item.title || "Image";
      imagePreviewContent.appendChild(image);
    }
  }
  updateImagePreviewNavigationState();
}

function navigateImagePreview(step) {
  const total = appState.imagePreviewItems.length;
  if (!total) return;
  const nextIndex = Math.max(0, Math.min(total - 1, appState.imagePreviewIndex + step));
  if (nextIndex === appState.imagePreviewIndex) return;
  appState.imagePreviewIndex = nextIndex;
  renderActiveImagePreview();
}

function registerPreviewableImage(image, { title = "", kicker = "Résultat" } = {}) {
  if (!(image instanceof HTMLImageElement)) return image;
  image.classList.add("is-clickable");
  image.dataset.previewable = "true";
  image.dataset.previewTitle = String(title || image.alt || "Image");
  image.dataset.previewKicker = String(kicker || "Résultat");
  image.addEventListener("click", () => {
    openImagePreview(
      image.dataset.previewTitle || image.alt || "Image",
      image.currentSrc || image.src,
      image.dataset.previewKicker || kicker || "Résultat",
      { sourceElement: image }
    );
  });
  return image;
}

function createPreviewableImage({ src, alt, title, kicker = "Analyse mouvements" }) {
  const image = document.createElement("img");
  image.alt = alt || title || "Image";
  image.src = src;
  return registerPreviewableImage(image, { title: title || alt || "Image", kicker });
}

function uniqueNonEmptyStrings(values) {
  const seen = new Set();
  const result = [];
  values.forEach((value) => {
    const normalized = String(value || "").trim();
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    result.push(normalized);
  });
  return result;
}

function createMotionViewCard({ label, artifact, fallbackPath = "", alt = "", caption = "", metrics = null }) {
  const card = document.createElement("article");
  card.className = "result-gallery-item";

  const heading = document.createElement("h4");
  heading.textContent = label;
  card.appendChild(heading);

  const href = artifact ? artifactDataToObjectUrl(artifact) : maybeCreateLocalFileUrl(fallbackPath);
  if (href) {
    card.appendChild(
      createPreviewableImage({
        src: href,
        alt: alt || label,
        title: label,
        kicker: "Analyse mouvements"
      })
    );
  }

  if (caption) {
    const text = document.createElement("p");
    text.className = "result-gallery-caption";
    text.textContent = caption;
    card.appendChild(text);
  }

  if (metrics) {
    appendMotionMetricList(card, metrics);
  }

  return card;
}

function renderMotionResultGallery(container, rows, artifacts, outputDir, pathKey, emptyMessage) {
  clearContainer(container);
  if (!Array.isArray(rows) || !rows.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const visibleRows = rows.filter((metrics) => String(metrics?.[pathKey] || "").trim());
  if (!visibleRows.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  const gallery = document.createElement("div");
  gallery.className = "result-gallery";

  visibleRows.forEach((metrics, index) => {
    const absolutePath = String(metrics?.[pathKey] || "").trim();
    const artifact = absolutePath ? findArtifactForAbsolutePath(artifacts, outputDir, absolutePath) : null;
    const label = getMotionResultLabel(metrics, index + 1, pathKey);
    const card = createMotionViewCard({
      label,
      artifact,
      fallbackPath: absolutePath,
      alt: `${pathKey} · ${label}`,
      caption: buildMotionCaption(metrics),
      metrics,
    });
    gallery.appendChild(card);
  });

  container.appendChild(gallery);
}

function appendMotionMetricList(container, metrics) {
  const list = document.createElement("dl");
  list.className = "motion-metrics-list";
  const backendLabels = {
    opencv_face_bbox: "OpenCV visage",
    hog_person_detector: "OpenCV corps",
    frame_fallback: "Fallback image entière",
    mediapipe_face_mesh: "MediaPipe Face Mesh",
    mediapipe_pose: "MediaPipe Pose",
    mediapipe_pose_fallback: "MediaPipe pose (fallback)"
  };
  const anatomyMode = String(metrics?.anatomy_mode || "").trim().toLowerCase();
  const faceAnalysisMode = String(metrics?.face_analysis_mode || "").trim().toLowerCase();
  const faceCount = Number(metrics?.face_count);
  const fields = [
    ["motion_mean", "Optical flow moyen"],
    ["motion_peak_p95", "Magnitude p95"],
    ["direction_label", "Direction"],
    ["roi_directional_entropy", "Entropie directionnelle"],
    ["roi_directional_entropy_norm", "Entropie directionnelle norm."],
  ];

  if (anatomyMode === "visage") {
    if (faceAnalysisMode === "manuel") {
      fields.push(
        ["tracked_face_status", "Suivi du visage"],
        ["tracked_face_confidence", "Confiance du suivi"],
        ["tracked_face_identity_similarity", "Similarité identité"],
        ["tracked_face_lost", "Visage perdu"],
      );
    }
    if (Number.isFinite(faceCount) && faceCount > 1) {
      fields.push(["face_count", "Visages détectés"]);
    }
    if (!Number.isFinite(faceCount) || faceCount > 0) {
      fields.push(
        ["roi_motion_energy", "Énergie visage"],
        ["mouth_opening", "Ouverture bouche"],
        ["left_right_asymmetry", "Asymétrie G/D"],
      );
    }
  } else if (anatomyMode === "corps_entier") {
    fields.push(
      ["roi_motion_energy", "Énergie corps"],
      ["body_center_displacement", "Déplacement centre corps"],
    );
  } else {
    fields.push(
      ["roi_motion_energy", "Énergie ROI"],
    );
  }

  const suppressZeroFields = new Set([
    "roi_motion_energy",
    "roi_directional_entropy",
    "roi_directional_entropy_norm",
    "mouth_opening",
    "left_right_asymmetry",
    "body_center_displacement",
    "tracked_face_confidence",
    "tracked_face_identity_similarity",
  ]);

  fields.forEach(([key, label]) => {
    const rawValue = metrics[key];
    if (rawValue === undefined || rawValue === null || rawValue === "") return;
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    const numericValue = Number(rawValue);
    if (key === "anatomy_backend" || key === "tracked_face_identity_backend") {
      dd.textContent = backendLabels[String(rawValue)] || String(rawValue);
    } else if ((key === "tracked_face_confidence" || key === "tracked_face_identity_similarity") && Number.isFinite(numericValue)) {
      dd.textContent = `${(numericValue * 100).toFixed(0)} %`;
    } else if (Number.isFinite(numericValue) && suppressZeroFields.has(key) && Math.abs(numericValue) < 1e-9) {
      return;
    } else if (Number.isFinite(numericValue) && key !== "face_count") {
      dd.textContent = numericValue.toFixed(3);
    } else {
      dd.textContent = String(rawValue);
    }
    list.appendChild(dt);
    list.appendChild(dd);
  });

  if (list.childElementCount) {
    container.appendChild(list);
  }
}

function createMotionGalleryCard({ title, rawArtifact, panelArtifact, metrics, rawAlt, panelAlt }) {
  const card = document.createElement("article");
  card.className = "result-gallery-item";

  const heading = document.createElement("h4");
  heading.textContent = title;
  card.appendChild(heading);

  if (rawArtifact) {
    const rawImage = document.createElement("img");
    rawImage.alt = rawAlt || title;
    rawImage.src = artifactDataToObjectUrl(rawArtifact);
    card.appendChild(rawImage);
  }

  if (panelArtifact) {
    const subtitle = document.createElement("p");
    subtitle.className = "result-gallery-subtitle";
    subtitle.textContent = "Magnitude · HSV · Superposition · Vecteurs";
    card.appendChild(subtitle);

    const analysisImage = document.createElement("img");
    analysisImage.className = "result-gallery-analysis-image";
    analysisImage.alt = panelAlt || `Analyse optique pour ${title}`;
    analysisImage.src = artifactDataToObjectUrl(panelArtifact);
    card.appendChild(analysisImage);
  }

  if (metrics) {
    appendMotionMetricList(card, metrics);
  }

  return card;
}

function renderMultimodalMotionResults() {
  const motionResult = appState.multimodalResults?.mouvements;
  const parsedFrames = motionResult?.framesCsvArtifact ? parseCsv(artifactDataToText(motionResult.framesCsvArtifact)) : null;
  const motionRows = parsedFrames?.headers?.length
    ? parsedFrames.rows.map((row) => {
        const mapped = {};
        parsedFrames.headers.forEach((header, index) => {
          mapped[header] = row[index];
        });
        return mapped;
      })
    : [];
  const hiddenMotionHeaders = [
    "motion_angle_deg",
    "contrast_std",
    "heat_x_norm",
    "heat_y_norm",
    "roi_center_x_norm",
    "roi_center_y_norm",
  ];
  const motionArtifacts = motionResult?.artifacts || [];
  const motionOutputDir = motionResult?.outputDir || "";

  clearContainer(multimodalMotionTimelinePlot);
  if (motionResult?.chartPngArtifact) {
    const image = document.createElement("img");
    image.className = "result-image";
    image.alt = "Timeline de l'analyse des mouvements";
    image.src = artifactDataToObjectUrl(motionResult.chartPngArtifact);
    multimodalMotionTimelinePlot.appendChild(image);
  } else {
    multimodalMotionTimelinePlot?.appendChild(createEmptyState("Aucune timeline mouvements n'est disponible."));
  }

  renderMotionResultGallery(
    multimodalMotionRawGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "frame_preview_path",
    "Aucune image brute n'est disponible."
  );
  renderMotionResultGallery(
    multimodalMotionMagnitudeGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "magnitude_preview_path",
    "Aucune vignette de magnitude n'est disponible."
  );
  renderMotionResultGallery(
    multimodalMotionEntropyGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "directional_entropy_preview_path",
    "Aucune vignette d'entropie directionnelle n'est disponible."
  );
  renderMotionResultGallery(
    multimodalMotionHsvGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "hsv_preview_path",
    "Aucune vignette HSV n'est disponible."
  );
  renderMotionResultGallery(
    multimodalMotionVectorsGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "vectors_preview_path",
    "Aucune vignette de vecteurs n'est disponible."
  );
  renderMotionResultGallery(
    multimodalMotionOverlayGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "overlay_preview_path",
    "Aucune vignette de superposition n'est disponible."
  );
  renderMotionResultGallery(
    multimodalMotionAnatomyGallery,
    motionRows,
    motionArtifacts,
    motionOutputDir,
    "annotated_preview_path",
    "Aucune vignette annotée n'est disponible."
  );

  renderTable(
    multimodalMotionWindowsTable,
    motionResult?.windowsCsvArtifact
      ? omitParsedColumns(parseCsv(artifactDataToText(motionResult.windowsCsvArtifact)), hiddenMotionHeaders)
      : null,
    {
      title: "Fenêtres temporelles",
      maxRows: 30,
      emptyMessage: "Aucune fenêtre temporelle n'est disponible."
    }
  );

  renderTable(
    multimodalMotionFramesTable,
    motionResult?.framesCsvArtifact
      ? omitParsedColumns(parseCsv(artifactDataToText(motionResult.framesCsvArtifact)), hiddenMotionHeaders)
      : null,
    {
      title: "Mesures par image",
      maxRows: 30,
      emptyMessage: "Aucune mesure par image n'est disponible."
    }
  );
}

function renderMultimodalImagesGallery() {
  clearContainer(multimodalImagesGallery);
  const files = getSelectedMultimodalImageFiles();

  if (!files.length) {
    multimodalImagesGallery.appendChild(createEmptyState("Aucune vignette disponible."));
    return;
  }

  const gallery = document.createElement("div");
  gallery.className = "result-gallery";
  files.forEach((file, index) => {
    const card = document.createElement("article");
    card.className = "result-gallery-item";
    const header = document.createElement("div");
    header.className = "result-gallery-item-header";

    const heading = document.createElement("h4");
    heading.textContent = file.name || `Image ${index + 1}`;
    header.appendChild(heading);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "result-gallery-remove-button";
    removeButton.setAttribute("aria-label", `Supprimer ${file.name || `l'image ${index + 1}`}`);
    removeButton.title = "Supprimer cette image";
    removeButton.textContent = "×";
    removeButton.addEventListener("click", async () => {
      appState.multimodalSelectedImageFiles = getSelectedMultimodalImageFiles().filter((_, fileIndex) => fileIndex !== index);
      clearMultimodalFaceSelection({ rerender: false });
      await persistSelectedMultimodalImages();
    });
    header.appendChild(removeButton);
    card.appendChild(header);

    const imageUrl = createObjectUrl(file);
    card.appendChild(
      createPreviewableImage({
        src: imageUrl,
        alt: file.name || `Image ${index + 1}`,
        title: file.name || `Image ${index + 1}`,
        kicker: "Images importées"
      })
    );
    gallery.appendChild(card);
  });
  multimodalImagesGallery.appendChild(gallery);
}

function renderMultimodalWorkspace() {
  const isCustomInterval = getMultimodalIntervalModeValue() === "custom";
  const extractsImages = shouldPrepareMultimodalImages();
  const isBodyMode = multimodalMotionAnatomyMode?.value === "corps_entier";
  const isManualFaceMode = multimodalMotionFaceAnalysisMode?.value === "manuel";
  [
    multimodalExtractStartHours,
    multimodalExtractStartMinutes,
    multimodalExtractStartSeconds,
    multimodalExtractEndHours,
    multimodalExtractEndMinutes,
    multimodalExtractEndSeconds,
  ].forEach((input) => {
    if (input) input.disabled = !isCustomInterval;
  });
  [multimodalFrameRate1, multimodalFrameRate25, multimodalFrameQualityLow, multimodalFrameQualityHigh].forEach((input) => {
    if (input) input.disabled = !extractsImages;
  });
  if (multimodalMotionFaceAnalysisMode) {
    multimodalMotionFaceAnalysisMode.disabled = isBodyMode;
    if (isBodyMode) {
      multimodalMotionFaceAnalysisMode.value = "principal";
    }
  }
  if (multimodalSelectFaceBtn) {
    multimodalSelectFaceBtn.disabled = isBodyMode || !isManualFaceMode || !getSelectedMultimodalImageFiles().length;
  }
  if (multimodalClearFaceSelectionBtn) {
    multimodalClearFaceSelectionBtn.disabled = !appState.multimodalSelectedFaceSelection;
  }
  updateMultimodalFaceSelectionStatus();

  if (multimodalYoutubeStatus) {
    const youtubeUrl = getMultimodalYoutubeUrl();
    setReadonlyStatus(
      multimodalYoutubeStatus,
      youtubeUrl ? `URL YouTube : ${youtubeUrl}` : "Aucune URL YouTube renseignée."
    );
  }

  if (multimodalYoutubePreview) {
    clearContainer(multimodalYoutubePreview);
    const youtubeUrl = getMultimodalYoutubeUrl();
    const videoId = extractYouTubeVideoId(youtubeUrl);
    if (!youtubeUrl) {
      multimodalYoutubePreview.appendChild(createEmptyState("Aperçu YouTube indisponible tant qu'aucune URL n'est renseignée."));
    } else if (!videoId) {
      multimodalYoutubePreview.appendChild(createEmptyState("Impossible d'afficher l'aperçu : l'URL YouTube n'est pas reconnue."));
    } else {
      const wrapper = document.createElement("div");
      wrapper.className = "multimodal-youtube-embed";
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
      iframe.title = "Lecteur YouTube multimodal";
      iframe.loading = "lazy";
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      wrapper.appendChild(iframe);
      multimodalYoutubePreview.appendChild(wrapper);
    }
  }

  if (multimodalCookiesStatus) {
    const errorMessage = getMultimodalInputError("cookies");
    if (errorMessage) {
      setReadonlyStatus(multimodalCookiesStatus, errorMessage, { isError: true });
    } else {
      setReadonlyStatus(
        multimodalCookiesStatus,
        formatSelectedFileStatus(
          getMultimodalCookiesFile(),
          "Aucun fichier cookies sélectionné.",
          {
            preparedPath: getMultimodalCookiesPath(),
            pending: isMultimodalInputPending("cookies"),
          }
        )
      );
    }
  }

  if (multimodalAudioStatus) {
    const errorMessage = getMultimodalInputError("audio");
    if (errorMessage) {
      setReadonlyStatus(multimodalAudioStatus, errorMessage, { isError: true });
    } else {
      const selectedAudio = getMultimodalAudioFile();
      const preparedAudioPath = getMultimodalAudioPath();
      setReadonlyStatus(
        multimodalAudioStatus,
        selectedAudio
          ? formatSelectedFileStatus(
              selectedAudio,
              "Aucun fichier audio sélectionné.",
              {
                preparedPath: preparedAudioPath,
                pending: isMultimodalInputPending("audio"),
              }
            )
          : preparedAudioPath
            ? `Piste audio préparée automatiquement : ${preparedAudioPath}`
            : "Aucun fichier audio sélectionné."
      );
    }
  }

  if (multimodalVideoStatus) {
    const errorMessage = getMultimodalInputError("video");
    if (errorMessage) {
      setReadonlyStatus(multimodalVideoStatus, errorMessage, { isError: true });
    } else {
      const selectedVideo = getMultimodalVideoFile();
      const preparedVideoPath = getMultimodalVideoPath();
      setReadonlyStatus(
        multimodalVideoStatus,
        selectedVideo
          ? formatSelectedFileStatus(
              selectedVideo,
              "Aucun fichier vidéo sélectionné.",
              {
                preparedPath: preparedVideoPath,
                pending: isMultimodalInputPending("video"),
              }
            )
          : preparedVideoPath
            ? `Vidéo préparée automatiquement : ${preparedVideoPath}`
            : "Aucun fichier vidéo sélectionné."
      );
    }
  }

  if (multimodalImagesStatus) {
    const errorMessage = getMultimodalInputError("images");
    if (errorMessage) {
      setReadonlyStatus(multimodalImagesStatus, errorMessage, { isError: true });
    } else {
      const files = getSelectedMultimodalImageFiles();
      const imagesDir = getMultimodalImagesDir();
      if (isMultimodalInputPending("images")) {
        setReadonlyStatus(multimodalImagesStatus, "Préparation locale des images...");
      } else if (files.length) {
        setReadonlyStatus(
          multimodalImagesStatus,
          `${files.length} image(s) sélectionnée(s)${imagesDir ? ` · dossier prêt : ${imagesDir}` : ""}`
        );
      } else if (imagesDir) {
        setReadonlyStatus(multimodalImagesStatus, `Séquence d'images prête : ${imagesDir}`);
      } else {
        setReadonlyStatus(multimodalImagesStatus, "Aucune image sélectionnée.");
      }
    }
    renderMultimodalImagesGallery();
  }

  if (multimodalSegmentsStatus) {
    const errorMessage = getMultimodalInputError("segments");
    if (errorMessage) {
      setReadonlyStatus(multimodalSegmentsStatus, errorMessage, { isError: true });
    } else {
      const selectedSegments = getSelectedMultimodalSegmentsFile();
      const preparedSegmentsPath = getMultimodalSegmentsPath();
      setReadonlyStatus(
        multimodalSegmentsStatus,
        selectedSegments
          ? formatSelectedFileStatus(
              selectedSegments,
              "Aucun CSV de segments sélectionné.",
              {
                preparedPath: preparedSegmentsPath,
                pending: isMultimodalInputPending("segments"),
              }
            )
          : preparedSegmentsPath
            ? `CSV texte utilisé automatiquement pour l'alignement : ${preparedSegmentsPath}`
            : "Aucun CSV de segments sélectionné."
      );
    }
  }

  if (multimodalAlignSourcesStatus) {
    const lines = [];
    const generatedVideo = getMultimodalGeneratedPath("video");
    const generatedAudio = getMultimodalGeneratedPath("audio");
    const generatedSegments = getMultimodalGeneratedPath("segments");
    const generatedAlignedSegments = getMultimodalGeneratedPath("segmentsAligned");
    const generatedFrames = getMultimodalGeneratedPath("framesIndex");
    const motionFramesCsv = getMultimodalMotionFramesCsvPath();
    const audioAnomaliesCsv = getMultimodalAudioAnomaliesCsvPath();
    if (generatedVideo) lines.push(`Vidéo MP4 : ${generatedVideo}`);
    if (generatedAudio) {
      lines.push(
        generatedAudio.toLowerCase().endsWith(".wav")
          ? `Piste WAV : ${generatedAudio}`
          : `Piste MP3 : ${generatedAudio}`
      );
    }
    if (generatedSegments) lines.push(`Segments audio bruts CSV (entrée) : ${generatedSegments}`);
    if (audioAnomaliesCsv) lines.push(`Anomalies audio CSV (entrée) : ${audioAnomaliesCsv}`);
    if (motionFramesCsv) lines.push(`Indicateurs mouvements CSV (entrée, référence temporelle visuelle) : ${motionFramesCsv}`);
    if (generatedAlignedSegments) lines.push(`CSV multimodal synchronisé (sortie) : ${generatedAlignedSegments}`);
    if (generatedFrames) lines.push(`Index des images : ${generatedFrames}`);
    if (generatedSegments && !generatedVideo && !getMultimodalImagesDir()) {
      lines.push("Limite actuelle : l'alignement image/texte nécessite soit une séquence d'images, soit une vidéo préparée. Avec un fichier audio seul, les segments sont bien produits mais il n'y a pas de support visuel à aligner.");
    }
    setReadonlyStatus(
      multimodalAlignSourcesStatus,
      lines.length
        ? lines.join("\n")
        : "Aucune source multimodale préparée pour l'alignement."
    );
  }

  if (multimodalAlignOverlayStatus) {
    const overlays = [];
    if (multimodalAlignOverlayImages?.checked) overlays.push("images");
    if (multimodalAlignOverlaySegments?.checked) overlays.push("segments de texte");
    if (multimodalAlignOverlayAudio?.checked) overlays.push("audio");
    setReadonlyStatus(
      multimodalAlignOverlayStatus,
      overlays.length
        ? `Superposition courante : ${overlays.join(", ")}.`
        : "Aucun indicateur sélectionné pour la superposition."
    );
  }

  [
    { side: "a", statusElement: multimodalCompareSourceStatusA },
    { side: "b", statusElement: multimodalCompareSourceStatusB },
  ].forEach(({ side, statusElement }) => {
    if (!statusElement) return;
    const errorMessage = getMultimodalComparisonError(side);
    if (errorMessage) {
      setReadonlyStatus(statusElement, errorMessage, { isError: true });
      return;
    }
    const source = getMultimodalComparisonSource(side);
    const file = getMultimodalComparisonVideoFile(side);
    const preparedVideoPath = getMultimodalComparisonPreparedVideoPath(side);
    const startSec = getMultimodalComparisonStartSec(side);
    const endSec = getMultimodalComparisonEndSec(side);
    const intervalLabel = startSec !== null || endSec !== null
      ? ` · intervalle ${formatHmsLabel(startSec)} → ${formatHmsLabel(endSec, { allowOpenEnded: true })}`
      : "";
    if (file) {
      setReadonlyStatus(
        statusElement,
        formatSelectedFileStatus(
          file,
          `Aucune source ${side.toUpperCase()} sélectionnée.`,
          {
            preparedPath: preparedVideoPath,
            pending: false,
          }
        ) + intervalLabel
      );
      return;
    }
    if (source?.kind === "youtube") {
      setReadonlyStatus(statusElement, `URL ${side.toUpperCase()} : ${source.value}${intervalLabel}`);
      return;
    }
    if (preparedVideoPath) {
      setReadonlyStatus(statusElement, `Vidéo ${side.toUpperCase()} prête : ${preparedVideoPath}${intervalLabel}`);
      return;
    }
    setReadonlyStatus(statusElement, `Aucune source ${side.toUpperCase()} sélectionnée.`);
  });

  ["a", "b"].forEach((side) => {
    const canManualSelect =
      multimodalMotionAnatomyMode?.value !== "corps_entier" &&
      multimodalMotionFaceAnalysisMode?.value === "manuel";
    const sourceAvailable = Boolean(getMultimodalComparisonSource(side)?.value);
    const selectButton = getMultimodalComparisonSelectFaceButton(side);
    const clearButton = getMultimodalComparisonClearFaceButton(side);
    if (selectButton) {
      selectButton.disabled = !canManualSelect || !sourceAvailable;
    }
    if (clearButton) {
      clearButton.disabled = !getMultimodalComparisonFaceSelection(side);
    }
    updateMultimodalComparisonFaceSelectionStatus(side);
  });

  renderMultimodalComparisonPreview("a");
  renderMultimodalComparisonPreview("b");

  if (multimodalCompareOutputDirStatus) {
    const comparisonDir = getMultimodalComparisonBaseOutputDir();
    setReadonlyStatus(
      multimodalCompareOutputDirStatus,
      comparisonDir
        ? `Dossier A/B choisi : ${comparisonDir}`
        : "Dossier A/B par défaut : multimodale/exports/comparaison_ab"
    );
  }

  if (multimodalOutputDirStatus) {
    const baseDir = getMultimodalBaseOutputDir();
    setReadonlyStatus(
      multimodalOutputDirStatus,
      baseDir
        ? `Dossier choisi : ${baseDir}`
        : "Dossier par défaut : multimodale/exports"
    );
  }

  if (multimodalExtractStatus) {
    const requestedOutputs = [];
    if (shouldPrepareMultimodalMp4()) requestedOutputs.push("MP4");
    if (shouldPrepareMultimodalMp3()) requestedOutputs.push("MP3");
    if (shouldPrepareMultimodalWav()) requestedOutputs.push("WAV");
    if (shouldPrepareMultimodalTimestampedSegments()) requestedOutputs.push("segments horodatés");
    if (shouldPrepareMultimodalImages()) {
      requestedOutputs.push(`${getMultimodalFrameRateValue()} fps`);
    }
    const qualityLabel = getMultimodalFrameQualityValue() === "high"
      ? "très haute définition (1920 px)"
      : "définition standard (1024 px)";
    const rateLabel = `${getMultimodalFrameRateValue()} image${getMultimodalFrameRateValue() > 1 ? "s" : ""} par seconde`;
    const startSec = getMultimodalStartSec();
    const endSec = getMultimodalEndSec();
    const intervalLabel = isCustomInterval
      ? `intervalle personnalisé (${formatHmsLabel(startSec)} → ${formatHmsLabel(endSec, { allowOpenEnded: true })})`
      : "toute la vidéo";
    setReadonlyStatus(
      multimodalExtractStatus,
      requestedOutputs.length
        ? `Préparation demandée : ${requestedOutputs.join(", ")} sur ${intervalLabel}${shouldPrepareMultimodalImages() ? `, en ${rateLabel}, en ${qualityLabel}` : ""}.`
        : "Aucun fichier de sortie n'est actuellement sélectionné."
    );
  }

  if (runMultimodalYtdlpBtn) {
    const hasExtractionRequest = Boolean(buildMultimodalYtdlpArgs());
    const hasSegmentsRequest = shouldPrepareMultimodalTimestampedSegments() && Boolean(buildMultimodalAudioArgs());
    runMultimodalYtdlpBtn.disabled = isMultimodalScriptRunning("extraction.py") || !(hasExtractionRequest || hasSegmentsRequest);
  }
  if (runMultimodalAudioBtn) {
    runMultimodalAudioBtn.disabled = isMultimodalScriptRunning("audio.py") || !buildMultimodalAudioArgs();
  }
  if (runMultimodalMotionBtn) {
    runMultimodalMotionBtn.disabled = isMultimodalScriptRunning("mouvements.py") || !buildMultimodalMotionArgs();
  }
  if (runMultimodalAlignBtn) {
    runMultimodalAlignBtn.disabled = isMultimodalScriptRunning("alignement.py") || !buildMultimodalAlignArgs();
  }
  if (runMultimodalNodesBtn) {
    runMultimodalNodesBtn.disabled = isMultimodalScriptRunning("noeuds.py") || !buildMultimodalNodesArgs();
  }
  if (runMultimodalCompareAbBtn) {
    runMultimodalCompareAbBtn.disabled = isMultimodalComparisonAbRunning()
      || !getMultimodalComparisonSource("a")
      || !getMultimodalComparisonSource("b")
      || Object.values(appState.multimodalRunningScripts || {}).some(Boolean);
  }

  renderMultimodalAudioResults();
  renderMultimodalMotionResults();
  renderMultimodalAlignmentResults();
  renderMultimodalNodesResults();
  renderMultimodalComparisonAbResults();
}

function getMultimodalProgressKey(scriptName) {
  if (scriptName === "mouvements.py") return "mouvements";
  return "";
}

function getMultimodalRunningKey(scriptName) {
  if (scriptName === "audio.py") return "audio";
  if (scriptName === "mouvements.py") return "mouvements";
  if (scriptName === "alignement.py") return "alignement";
  if (scriptName === "noeuds.py") return "noeuds";
  return "extraction";
}

function isMultimodalScriptRunning(scriptName) {
  const key = getMultimodalRunningKey(scriptName);
  return Boolean(appState.multimodalRunningScripts?.[key]);
}

function setMultimodalScriptRunning(scriptName, isRunning) {
  const key = getMultimodalRunningKey(scriptName);
  if (!appState.multimodalRunningScripts) {
    appState.multimodalRunningScripts = {};
  }
  appState.multimodalRunningScripts[key] = Boolean(isRunning);
}

function waitForNextPaintFrame() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

async function runMultimodalScript(request, options = {}) {
  const {
    title = "Traitement multimodal",
    message = "Execution en cours...",
    statusElement = null,
    actionButton = null,
    plannedStages = [],
    progressController = multimodalProgression,
    openProgress = true,
    closeProgressOnSuccess = true,
    closeProgressOnError = true,
    progressRange = [0, 100],
    hydrateAssets = true,
    recordHistory = true,
  } = options;
  if (!request?.scriptName || !Array.isArray(request.args) || !request.outputDir) {
    log("[error] Paramètres multimodaux incomplets.");
    setReadonlyStatus(statusElement, "Paramètres multimodaux incomplets.", { isError: true });
    return null;
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    log("[error] Les boutons multimodaux automatiques ne sont disponibles que dans Tauri.");
    setReadonlyStatus(statusElement, "Cette action n'est disponible que dans l'application Tauri.", { isError: true });
    return null;
  }

  if (isMultimodalScriptRunning(request.scriptName)) {
    const infoMessage = "Un traitement est déjà en cours pour cette analyse.";
    log(`[info] ${infoMessage}`);
    setReadonlyStatus(statusElement, infoMessage);
    return null;
  }

  setMultimodalScriptRunning(request.scriptName, true);

  if (actionButton) {
    actionButton.disabled = true;
  }
  setReadonlyStatus(statusElement, "Traitement en cours...");
  const progressStart = Number.isFinite(Number(progressRange?.[0])) ? Number(progressRange[0]) : 0;
  const progressEnd = Number.isFinite(Number(progressRange?.[1])) ? Number(progressRange[1]) : 100;
  const progressMin = Math.max(0, Math.min(100, progressStart));
  const progressMax = Math.max(progressMin, Math.min(100, progressEnd));
  const scaleProgress = (value) => {
    const clamped = Math.max(0, Math.min(100, Number(value) || 0));
    return Math.round(progressMin + ((progressMax - progressMin) * (clamped / 100)));
  };

  if (openProgress) {
    progressController.open(title, message);
  }
  progressController.set(scaleProgress(4), "Vérification de l'environnement Python...");
  await waitForNextPaintFrame();

  let stageTimer = null;
  let progressPoller = null;
  let stageIndex = 0;
  const stagePlan = Array.isArray(plannedStages) ? plannedStages.filter(Boolean) : [];
  const progressKey = getMultimodalProgressKey(request.scriptName);
  const tauriInvokeSafe = tauriInvoke;
  const advanceStage = () => {
    if (!stagePlan.length) return;
    const stage = stagePlan[Math.min(stageIndex, stagePlan.length - 1)];
    const progressValue = Math.min(88, 18 + (stageIndex * Math.max(8, Math.floor(62 / Math.max(1, stagePlan.length)))));
    progressController.set(scaleProgress(progressValue), stage);
    stageIndex += 1;
  };
  if (progressKey) {
    progressPoller = window.setInterval(async () => {
      try {
        const snapshot = await tauriInvokeSafe("read_multimodal_progress", {
          outputDir: request.outputDir,
          analysisKey: progressKey,
        });
        if (snapshot?.exists) {
          const value = Number(snapshot.progress);
          const messageText = String(snapshot.message || "").trim() || String(snapshot.stage || "").trim() || "Traitement multimodal en cours...";
          if (Number.isFinite(value)) {
            progressController.set(scaleProgress(Math.max(0, Math.min(100, Math.round(value)))), messageText);
          } else {
            progressController.set(scaleProgress(18), messageText);
          }
        }
      } catch (_error) {
      }
    }, 250);
  } else if (stagePlan.length) {
    advanceStage();
    stageTimer = window.setInterval(() => {
      if (stageIndex < stagePlan.length) {
        advanceStage();
      }
    }, 2200);
  }

  try {
    const bootstrap = await ensureDependenciesReady();
    if (!bootstrap?.success) {
      const bootstrapMessage = bootstrap?.message || "Le runtime Python n'est pas prêt.";
      log(`[error] ${bootstrapMessage}`);
      setReadonlyStatus(statusElement, bootstrapMessage, { isError: true });
      progressController.set(scaleProgress(0), "Environnement Python incomplet.");
      return null;
    }

    progressController.set(scaleProgress(8), "Préparation du script multimodal...");
    const response = await tauriInvoke("run_multimodal_script", {
      scriptName: request.scriptName,
      args: request.args,
      outputDir: request.outputDir,
    });

    progressController.set(scaleProgress(92), "Collecte des exports...");
    log(`[info] Script multimodal lancé : ${request.scriptName}`);
    if (Array.isArray(response.logs)) {
      response.logs.forEach((line) => log(line));
    }
    if (hydrateAssets) {
      hydrateGeneratedMultimodalAssets(request.scriptName, response);
    }
    if (recordHistory && Array.isArray(response.files) && response.files.length) {
      const folderName = `${request.scriptName.replace(/\.py$/, "")}-${Date.now()}`;
      const virtualFiles = response.files.map((artifact) => createVirtualFileFromArtifact(artifact, folderName));
      appState.outputDir = response.outputDir || null;
      renderResults(virtualFiles);
      rememberAnalysisHistoryEntry({
        id: `${request.scriptName}-${Date.now()}`,
        analysisKind: getMultimodalHistoryKind(request.scriptName),
        createdAt: new Date().toISOString(),
        corpusName: getAnalysisKindLabel(getMultimodalHistoryKind(request.scriptName)),
        folderName,
        outputDir: response.outputDir || null,
        navigationTarget: "multimodale",
        logs: Array.isArray(response.logs) ? response.logs : [],
        artifacts: response.files
      });
    }
    if (response.outputDir) {
      log(`[info] Exports multimodaux : ${response.outputDir}`);
    }
    setReadonlyStatus(
      statusElement,
      response.outputDir
        ? `Terminé. Exports écrits dans : ${response.outputDir}`
        : "Traitement terminé."
    );
    if (request.scriptName === "audio.py" && getMultimodalGeneratedPath("video") && getMultimodalGeneratedPath("segments")) {
      activateMultimodalSubTab("multimodale_alignement");
    }
    progressController.set(scaleProgress(100), "Traitement multimodal terminé.");
    if (closeProgressOnSuccess) {
      setTimeout(() => progressController.close(), 700);
    }
    return response;
  } catch (error) {
    log(`[error] ${error?.message || String(error)}`);
    setReadonlyStatus(statusElement, error?.message || String(error), { isError: true });
    progressController.set(scaleProgress(100), "Le traitement s'est arrêté sur une erreur.");
    if (closeProgressOnError) {
      progressController.close();
    }
    return null;
  } finally {
    setMultimodalScriptRunning(request.scriptName, false);
    if (stageTimer) {
      window.clearInterval(stageTimer);
    }
    if (progressPoller) {
      window.clearInterval(progressPoller);
    }
    renderMultimodalWorkspace();
  }
}

function getSubcorpusFileName({ term = "", classLabel = "", scope = "classe" } = {}) {
  const corpusBaseName = getArchiveBaseName();
  const normalizedTerm = String(term || "").trim() || "forme";
  const normalizedClass = String(classLabel || "").trim();
  if (scope === "classes") {
    return `${corpusBaseName}_sous-corpus_${normalizedTerm}_toutes-les-classes.txt`;
  }
  if (normalizedClass) {
    return `${corpusBaseName}_sous-corpus_${normalizedTerm}_classe-${normalizedClass}.txt`;
  }
  return `${corpusBaseName}_sous-corpus_${normalizedTerm}.txt`;
}

function slugifyExportPart(value, fallback = "element") {
  const source = String(value || "").trim();
  if (!source) return fallback;
  const normalized = source
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  return normalized || fallback;
}

function getJsdConcordancierFileName({ term = "", uniteDepart = "", uniteArrivee = "", modeComparaison = "" } = {}) {
  const corpusBaseName = getArchiveBaseName();
  const safeTerm = slugifyExportPart(term, "terme");
  const safeDepart = slugifyExportPart(uniteDepart, "depart");
  const safeArrivee = slugifyExportPart(uniteArrivee, "arrivee");
  const safeMode = slugifyExportPart(modeComparaison, "jsd");
  return `${corpusBaseName}_concordancier_jsd_${safeMode}_${safeTerm}_${safeDepart}_vers_${safeArrivee}.txt`;
}

async function downloadResultsArchive({ outputDir, entryCount = 0, archiveBaseName, pendingButton = null } = {}) {
  if (!outputDir || !entryCount) {
    log("[error] Aucun résultat disponible à télécharger.");
    setDownloadResultsStatus("Aucun résultat n'est disponible pour créer l'archive.", { isError: true });
    return;
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    log("[error] Le téléchargement des résultats n'est disponible que dans Tauri.");
    setDownloadResultsStatus("Cette action n'est disponible que dans l'application Tauri.", { isError: true });
    return;
  }

  const button = pendingButton instanceof HTMLButtonElement ? pendingButton : downloadResultsBtn;
  const defaultLabel = button?.textContent || "Télécharger";

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "Préparation...";
    }
    setSidebarRuntimeStatus("Preparation de l'archive");
    setDownloadResultsStatus("Création de l'archive des résultats en cours...", { isError: false });
    const safeArchiveBaseName = String(archiveBaseName || "").trim() || "iramuteq-resultats";
    log(`[info] Préparation de l'archive des résultats (${entryCount} fichier(s)).`);

    try {
      const payload = await tauriInvoke("save_results_archive", {
        outputDir,
        archiveName: `${safeArchiveBaseName}.zip`
      });
      setSidebarRuntimeStatus("Archive enregistree", "success");
      setDownloadResultsStatus(`Archive enregistrée : ${payload.savedPath || payload.filename}`, { isError: false });
      log(`[info] Archive des résultats enregistrée : ${payload.savedPath || payload.filename}`);
      await revealInFileManager(payload.savedPath || payload.filename);
      log("[info] Emplacement de l'archive ouvert dans le gestionnaire de fichiers.");
    } catch (nativeError) {
      log("[info] Enregistrement natif indisponible, tentative de téléchargement direct.");
      const payload = await tauriInvoke("download_results_archive", {
        outputDir,
        archiveName: `${safeArchiveBaseName}.zip`
      });
      const bytes = decodeBase64ToBytes(payload.data);
      const blob = new Blob([bytes], { type: payload.mimeType || "application/zip" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = payload.filename || `${safeArchiveBaseName}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setSidebarRuntimeStatus("Archive preparee", "success");
      setDownloadResultsStatus(
        `Le navigateur a préparé l'archive ${payload.filename || `${safeArchiveBaseName}.zip`}. Vérifie ton dossier Téléchargements.`,
        { isError: false }
      );
      log(`[info] Archive des résultats préparée : ${payload.filename || `${safeArchiveBaseName}.zip`}`);
      log(`[info] Cause du fallback : ${nativeError?.message || String(nativeError)}`);
    }
  } catch (error) {
    setSidebarRuntimeStatus("Echec du telechargement", "error");
    setDownloadResultsStatus(`Téléchargement impossible : ${error?.message || String(error)}`, { isError: true });
    log(`[error] Téléchargement des résultats impossible : ${error?.message || String(error)}`);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = defaultLabel;
    }
    updateDownloadResultsState();
  }
}

function getChi2ChartFileName(term = "") {
  const corpusBaseName = getArchiveBaseName();
  const normalizedTerm = String(term || "").trim() || "forme";
  return `${corpusBaseName}_chi2_${normalizedTerm}_classes.png`;
}

function setTermSegmentsSaveStatus(message, { isError = false } = {}) {
  if (!termSegmentsStatus) return;
  termSegmentsStatus.textContent = message || "";
  termSegmentsStatus.classList.toggle("is-error", isError);
}

function setTermSegmentsExportState({ segments = [], filename = "", visible = false } = {}) {
  const cleanSegments = Array.isArray(segments)
    ? segments
        .map((segment) => String(segment || "").trim())
        .filter(Boolean)
    : [];

  appState.termSegmentsExport = visible
    ? {
        segments: cleanSegments,
        filename: String(filename || "").trim()
      }
    : null;

  if (termSegmentsFooter) {
    termSegmentsFooter.hidden = !visible && !appState.termChartExport?.visible;
  }

  if (buildSubcorpusBtn) {
    buildSubcorpusBtn.hidden = !visible;
    buildSubcorpusBtn.disabled = !visible || !cleanSegments.length;
  }

  setTermSegmentsSaveStatus("");
}

function setTermChartExportState({ visible = false, filename = "" } = {}) {
  appState.termChartExport = visible
    ? {
        visible: true,
        filename: String(filename || "").trim()
      }
    : null;

  if (saveChi2PngBtn) {
    saveChi2PngBtn.hidden = !visible;
    saveChi2PngBtn.disabled = !visible;
  }

  if (termSegmentsFooter) {
    termSegmentsFooter.hidden = !visible && !appState.termSegmentsExport;
  }

  setTermSegmentsSaveStatus("");
}

function buildSubcorpusContent(segments) {
  if (!Array.isArray(segments)) return "";
  return segments
    .map((segment) => String(segment || "").trim())
    .filter(Boolean)
    .join("\n\n");
}

function clearObjectUrls() {
  appState.objectUrls.forEach((url) => URL.revokeObjectURL(url));
  appState.objectUrls = [];
}

function clearContainer(container) {
  if (!(container instanceof HTMLElement)) {
    return false;
  }
  container.innerHTML = "";
  return true;
}

function setContainerEmptyState(container, message) {
  if (!clearContainer(container)) {
    return false;
  }
  container.appendChild(createEmptyState(message));
  return true;
}

function createObjectUrl(file) {
  const url = URL.createObjectURL(file);
  appState.objectUrls.push(url);
  return url;
}

function maybeCreateLocalFileUrl(path) {
  const safePath = String(path || "").trim();
  if (!safePath) return "";
  const convertFileSrc = window.__TAURI__?.core?.convertFileSrc;
  if (typeof convertFileSrc === "function") {
    try {
      return String(convertFileSrc(safePath) || "").trim();
    } catch (_error) {
      return "";
    }
  }
  if (safePath.startsWith("/")) {
    return `file://${encodeURI(safePath)}`;
  }
  return "";
}

function createEmptyState(message) {
  const wrapper = document.createElement("div");
  wrapper.className = "empty-state";
  wrapper.textContent = message;
  return wrapper;
}

function createDiagnosticState(message) {
  const wrapper = document.createElement("div");
  wrapper.className = "empty-state diagnostic-state";
  wrapper.textContent = message;
  return wrapper;
}

function getNavigationTargetForAnalysisKind({ isSimiMode = false, isSuiviMode = false, isStructuralMode = false } = {}) {
  if (isStructuralMode) return "intermediarite_structurale";
  if (isSimiMode) return "similitudes";
  if (isSuiviMode) return "suivi_longitudinal";
  return "resultats_chd";
}

function texteDiagnosticStructurale(message) {
  const cible = document.getElementById("structuralSummary");
  if (cible) cible.textContent = String(message || "");
}

function renderAnalysisDiagnostic(message, navigationTarget = "resultats_chd") {
  const diagnosticText = String(message || "").trim() || "Aucun export exploitable n'a ete genere par l'analyse.";
  appState.discriminationSimpleSummaryPayload = null;
  clearContainer(afcAxisMarkers);
  if (afcAxisMarkersCard instanceof HTMLElement) {
    afcAxisMarkersCard.hidden = true;
  }
  let containers = [];

  if (navigationTarget === "intermediarite_structurale") {
    texteDiagnosticStructurale(diagnosticText);
  } else if (navigationTarget === "similitudes") {
    containers = [resultContainers.simiGraph];
  } else if (navigationTarget === "suivi_longitudinal") {
    containers = [resultContainers.suiviMeta, resultContainers.suiviIndicatorsTable, resultContainers.suiviEntropyPlot];
  } else {
    containers = [
      resultContainers.chdDendrogramme,
      resultContainers.discriminationSimpleSummary,
      resultContainers.discriminationSimpleTable,
      resultContainers.chdStatsTable,
      resultContainers.chdConcordancier,
      resultContainers.chdWordclouds,
      resultContainers.afcClassesPlot,
      resultContainers.afcTermsPlot
    ];
  }

  containers.filter(Boolean).forEach((container) => {
    clearContainer(container);
    container.appendChild(createDiagnosticState(diagnosticText));
  });

  activateTopTab(navigationTarget);
  if (navigationTarget === "resultats_chd") {
    activateChdSubTab("dendrogramme");
  } else if (navigationTarget === "suivi_longitudinal") {
    activateSuiviSubTab("suivi_indicateurs");
  }
}

function renderResults(files) {
  appState.exportEntries = files;
  updateDownloadResultsState();
  if (Array.isArray(files) && files.length > 0) {
    setDownloadResultsStatus("Les résultats sont prêts. Chaque analyse lancée peut être téléchargée depuis sa ligne.", {
      isError: false
    });
  }
}

function normalizeAnnotationApostrophes(value) {
  return String(value || "").replace(/[’`´ʼʹ]/g, "'");
}

function normalizeAnnotationSelectionValue(value) {
  return normalizeAnnotationApostrophes(String(value || "").trim().toLowerCase());
}

function buildAnnotationNormValue(value) {
  return normalizeAnnotationSelectionValue(value)
    .replace(/\s+/g, "_")
    .replace(/[^\p{L}\p{N}_]/gu, "");
}

function normalizeAnnotationMorphoValue(value) {
  const normalized = String(value || "").trim().toUpperCase();
  if (!normalized) {
    return "";
  }
  if (normalized === "NR" || normalized === "AUTRE_FORME") {
    return "";
  }
  return ANNOTATION_MORPHO_CATEGORIES.includes(normalized) ? normalized : "";
}

function populateAnnotationMorphoOptions() {
  if (!(annotationMorpho instanceof HTMLSelectElement)) return;

  const currentValue = normalizeAnnotationMorphoValue(annotationMorpho.value);
  annotationMorpho.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choisir une catégorie (optionnel)";
  annotationMorpho.appendChild(placeholder);

  ANNOTATION_MORPHO_CATEGORIES.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    annotationMorpho.appendChild(option);
  });

  annotationMorpho.value = currentValue;
}

function escapeAnnotationRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sortAnnotationEntries(entries) {
  return [...entries].sort((left, right) => left.dic_mot.localeCompare(right.dic_mot, undefined, { sensitivity: "base" }));
}

function updateAnnotationSelectionFields(value) {
  const selectedText = String(value || "").trim();
  if (!selectedText) return;
  if (annotationSelection) annotationSelection.value = selectedText;
  if (annotationNorm) annotationNorm.value = buildAnnotationNormValue(selectedText);
}

function getAnnotationSelectionFromTextarea() {
  if (!(annotationCorpusText instanceof HTMLTextAreaElement)) return "";
  const start = annotationCorpusText.selectionStart ?? 0;
  const end = annotationCorpusText.selectionEnd ?? 0;
  if (end <= start) return "";
  return annotationCorpusText.value.slice(start, end).trim();
}

function renderAnnotationDictionaryTable() {
  if (!annotationDictTable) return;
  if (!appState.expressionAnnotations.length) {
    clearContainer(annotationDictTable);
    annotationDictTable.appendChild(createEmptyState("Aucune entrée annotée."));
    return;
  }

  renderTable(
    annotationDictTable,
    {
      headers: ["dic_mot", "dic_norm", "dic_morpho"],
      rows: appState.expressionAnnotations.map((entry) => [
        entry.dic_mot,
        entry.dic_norm,
        entry.dic_morpho || ""
      ])
    },
    {
      title: "Dictionnaire d'expressions (session)",
      maxRows: 300,
      onCellClick: ({ row }) => ({
        clickable: true,
        onClick: () => {
          fillAnnotationEditor({
            dic_mot: row[0],
            dic_norm: row[1],
            dic_morpho: row[2]
          });
          log(`[info] Entrée chargée dans l'éditeur : ${row[0]}`);
        }
      })
    }
  );
}

function renderAnnotationPreview() {
  if (!annotationCorpusColored) return;
  // Ne pas reconstruire plusieurs centaines de milliers de mots dans un onglet masqué.
  const panneauAnnotation = document.querySelector('[data-panel="annotation_expressions"]');
  if (panneauAnnotation?.hidden) return;
  const text = annotationCorpusText?.value ?? appState.corpusText ?? "";

  clearContainer(annotationCorpusColored);

  if (!text.trim()) {
    annotationCorpusColored.textContent = "Aucun texte à annoter pour le moment.";
    return;
  }

  if (!appState.expressionAnnotations.length) {
    annotationCorpusColored.textContent = text;
    return;
  }

  const entries = sortAnnotationEntries(appState.expressionAnnotations)
    .map((entry) => entry.dic_mot)
    .filter(Boolean)
    .sort((left, right) => right.length - left.length);

  let html = escapeHtml(text);
  entries.forEach((entry) => {
    const normalized = normalizeAnnotationApostrophes(entry);
    const escaped = escapeAnnotationRegex(normalized).replace(/'/g, "['’`´ʼʹ]");
    const regex = new RegExp(`(?<![\\p{L}\\p{N}_])(${escaped})(?![\\p{L}\\p{N}_])`, "giu");
    html = html.replace(regex, "<span class=\"highlight\">$1</span>");
  });

  annotationCorpusColored.innerHTML = html;
}

function fillAnnotationEditor(entry = {}) {
  if (annotationSelection) annotationSelection.value = String(entry.dic_mot || "");
  if (annotationNorm) annotationNorm.value = String(entry.dic_norm || "");
  if (annotationMorpho) annotationMorpho.value = normalizeAnnotationMorphoValue(entry.dic_morpho);
  if (annotationRemoveKey) annotationRemoveKey.value = String(entry.dic_mot || "");
}

function setAnnotationSaveStatus(message, { isError = false } = {}) {
  if (!annotationSaveStatus) return;
  annotationSaveStatus.textContent = message;
  annotationSaveStatus.classList.toggle("is-error", isError);
}

function setAnnotationEntries(entries, { imported = false, persist = true } = {}) {
  const dedupedEntries = new Map();
  entries
    .map((entry) => ({
      dic_mot: normalizeAnnotationSelectionValue(entry.dic_mot),
      dic_norm: normalizeAnnotationSelectionValue(entry.dic_norm),
      dic_morpho: normalizeAnnotationMorphoValue(entry.dic_morpho)
    }))
    .filter((entry) => entry.dic_mot && entry.dic_norm)
    .forEach((entry) => {
      dedupedEntries.set(entry.dic_mot, entry);
    });

  appState.expressionAnnotations = sortAnnotationEntries([...dedupedEntries.values()]);

  renderAnnotationDictionaryTable();
  try {
    renderAnnotationPreview();
  } catch (error) {
    log(`[error] Prévisualisation d'annotation indisponible : ${error?.message || String(error)}`);
  }

  if (imported) {
    log(`[info] Dictionnaire d'annotation importé : ${appState.expressionAnnotations.length} entrée(s).`);
  }

  if (persist) {
    void persistAnnotationEntries();
  }
  if (appState.corpusText && document.getElementById("useAnnotationExpressions")?.checked) {
    invaliderImportationCorpus();
  }
}

function parseAnnotationCsv(text) {
  const parsed = parseCsv(text);
  if (!parsed.headers.length) return [];

  const normalizedHeaders = parsed.headers.map((header) => String(header || "").trim().toLowerCase());
  const motIndex = normalizedHeaders.indexOf("dic_mot");
  const normIndex = normalizedHeaders.indexOf("dic_norm");
  const morphoIndex = normalizedHeaders.indexOf("dic_morpho");
  if (motIndex === -1 || normIndex === -1) {
    throw new Error("Colonnes attendues: dic_mot et dic_norm.");
  }

  return parsed.rows
    .map((row) => ({
      dic_mot: row[motIndex] || "",
      dic_norm: row[normIndex] || "",
      dic_morpho: morphoIndex === -1 ? "" : normalizeAnnotationMorphoValue(row[morphoIndex])
    }))
    .filter((entry) => String(entry.dic_mot || "").trim() && String(entry.dic_norm || "").trim());
}

function buildAnnotationCsvContent() {
  const rows = [["dic_mot", "dic_norm", "dic_morpho"]];
  appState.expressionAnnotations.forEach((entry) => {
    rows.push([entry.dic_mot, entry.dic_norm, entry.dic_morpho || ""]);
  });

  return rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell || "").replaceAll("\"", "\"\"")}"`)
        .join(";")
    )
    .join("\n");
}

async function persistAnnotationEntries() {
  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) return;

  try {
    const payload = await tauriInvoke("write_annotation_dictionary_file", {
      content: buildAnnotationCsvContent()
    });
    log(`[info] Dictionnaire d'annotation sauvegardé : ${payload.entriesCount} entrée(s).`);
    setAnnotationSaveStatus(`Fichier enregistré dans Application Support : ${payload.path}`);
  } catch (error) {
    log(`[error] Sauvegarde du dictionnaire d'annotation impossible : ${error?.message || String(error)}`);
    setAnnotationSaveStatus(
      `Sauvegarde impossible : ${error?.message || String(error)}`,
      { isError: true }
    );
  }
}

async function resetAnnotationEntriesOnStartup() {
  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) return;

  try {
    const payload = await tauriInvoke("reset_annotation_dictionary_file");
    appState.expressionAnnotations = [];
    renderAnnotationDictionaryTable();
    renderAnnotationPreview();
    fillAnnotationEditor({});
    setAnnotationSaveStatus(`Le dictionnaire utilisateur sera enregistré ici : ${payload.path}`);
    if (payload?.removed) {
      log("[info] Dictionnaire utilisateur add_expression_fr.csv réinitialisé au démarrage.");
    }
  } catch (error) {
    log(`[error] Réinitialisation du dictionnaire d'annotation impossible : ${error?.message || String(error)}`);
    setAnnotationSaveStatus(
      `Initialisation du dictionnaire impossible : ${error?.message || String(error)}`,
      { isError: true }
    );
  }
}

function isAfcPlotContainer(container) {
  return container instanceof HTMLElement && AFC_PLOT_CONTAINER_IDS.has(container.id);
}

const afcInteractiveState = {
  data: null,
  svg: null,
  plotGroup: null,
  dataGroup: null,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  drag: null,
  tooltip: null
};

function createSvgElement(tagName, attributes = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tagName);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
  return element;
}

function closeAfcInteractiveTooltip() {
  afcInteractiveState.tooltip?.remove();
  afcInteractiveState.tooltip = null;
}

function showAfcInteractiveTooltip(event, term) {
  closeAfcInteractiveTooltip();
  const tooltip = document.createElement("div");
  tooltip.className = "afc-interactive-tooltip";
  const pValue = Number(term.p_value);
  const chi2 = Number(term.chi2);
  tooltip.textContent = [
    term.label,
    `Classe : ${term.classe || "non déterminée"}`,
    `x : ${Number(term.x).toFixed(4)}`,
    `y : ${Number(term.y).toFixed(4)}`,
    `χ² : ${Number.isFinite(chi2) ? chi2.toFixed(3) : "indisponible"}`,
    `p.value : ${Number.isFinite(pValue) ? pValue.toExponential(3) : "indisponible"}`
  ].join("\n");
  tooltip.style.left = `${Math.min(window.innerWidth - 330, event.clientX + 14)}px`;
  tooltip.style.top = `${Math.min(window.innerHeight - 160, event.clientY + 14)}px`;
  document.body.appendChild(tooltip);
  afcInteractiveState.tooltip = tooltip;
}

function updateAfcInteractiveTransform() {
  if (!(afcInteractiveState.dataGroup instanceof SVGGElement)) return;
  const originX = Number(afcInteractiveState.dataGroup.dataset.originX || 0);
  const originY = Number(afcInteractiveState.dataGroup.dataset.originY || 0);
  const scale = afcInteractiveState.scale;
  afcInteractiveState.dataGroup.removeAttribute("transform");
  afcInteractiveState.dataGroup.querySelectorAll("[data-base-x][data-base-y]").forEach((node) => {
    const baseX = Number(node.dataset.baseX);
    const baseY = Number(node.dataset.baseY);
    const x = originX + (baseX - originX) * scale + afcInteractiveState.offsetX;
    const y = originY + (baseY - originY) * scale + afcInteractiveState.offsetY;
    if (node.tagName.toLowerCase() === "circle") {
      node.setAttribute("cx", x);
      node.setAttribute("cy", y);
    } else {
      node.setAttribute("x", x);
      node.setAttribute("y", y);
      const baseFontSize = Number(node.dataset.baseFontSize || 13);
      node.setAttribute("font-size", Math.max(10, Math.min(24, baseFontSize * Math.sqrt(scale))));
    }
  });
}

function resetAfcInteractiveView() {
  afcInteractiveState.scale = 1;
  afcInteractiveState.offsetX = 0;
  afcInteractiveState.offsetY = 0;
  if (afcInteractiveSearch) afcInteractiveSearch.value = "";
  updateAfcInteractiveTransform();
  updateAfcInteractiveTermVisibility();
}

function setAfcInteractiveZoom(nextScale) {
  afcInteractiveState.scale = Math.min(5, Math.max(0.55, Number(nextScale) || 1));
  updateAfcInteractiveTransform();
}

function updateAfcInteractiveTermVisibility() {
  const query = String(afcInteractiveSearch?.value || "").trim().toLocaleLowerCase();
  const terms = afcInteractiveState.plotGroup?.querySelectorAll(".afc-interactive-term") || [];
  terms.forEach((termNode) => {
    const label = String(termNode.dataset.label || "").toLocaleLowerCase();
    const matches = !query || label.includes(query);
    termNode.style.opacity = matches ? "1" : "0.14";
  });
}

function renderAfcInteractiveSvg(data) {
  if (!(afcInteractivePlot instanceof HTMLElement)) return;
  clearContainer(afcInteractivePlot);
  closeAfcInteractiveTooltip();

  const classes = Array.isArray(data?.classes) ? data.classes : [];
  const terms = Array.isArray(data?.termes) ? data.termes : [];
  if (!classes.length && !terms.length) {
    afcInteractivePlot.appendChild(createEmptyState("Aucune coordonnée AFC interactive disponible."));
    return;
  }

  const width = 1000;
  const height = 650;
  const padding = { left: 78, right: 28, top: 32, bottom: 58 };
  const xValues = [...classes, ...terms].map((row) => Number(row.x)).filter(Number.isFinite);
  const yValues = [...classes, ...terms].map((row) => Number(row.y)).filter(Number.isFinite);
  const maxAbs = Math.max(1, ...xValues.map(Math.abs), ...yValues.map(Math.abs)) * 1.12;
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const mapX = (value) => padding.left + ((Number(value) + maxAbs) / (2 * maxAbs)) * innerWidth;
  const mapY = (value) => padding.top + (1 - ((Number(value) + maxAbs) / (2 * maxAbs))) * innerHeight;
  const originX = mapX(0);
  const originY = mapY(0);

  const svg = createSvgElement("svg", {
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: "xMidYMid meet"
  });
  afcInteractiveState.data = data;
  afcInteractiveState.svg = svg;
  afcInteractiveState.scale = 1;
  afcInteractiveState.offsetX = 0;
  afcInteractiveState.offsetY = 0;
  const plotGroup = createSvgElement("g");
  afcInteractiveState.plotGroup = plotGroup;
  svg.appendChild(plotGroup);

  plotGroup.appendChild(createSvgElement("rect", { x: 0, y: 0, width, height, fill: "#F2F3F5" }));
  plotGroup.appendChild(createSvgElement("line", { x1: padding.left, y1: originY, x2: width - padding.right, y2: originY, stroke: "#c9cdd1" }));
  plotGroup.appendChild(createSvgElement("line", { x1: originX, y1: padding.top, x2: originX, y2: height - padding.bottom, stroke: "#c9cdd1" }));

  const xAxisLabel = createSvgElement("text", { x: width - padding.right, y: height - 18, "text-anchor": "end", fill: "#4c5963", "font-size": 14 });
  xAxisLabel.textContent = data?.axes?.x || "Axe 1";
  plotGroup.appendChild(xAxisLabel);
  const yAxisLabel = createSvgElement("text", { x: 18, y: padding.top, fill: "#4c5963", "font-size": 14 });
  yAxisLabel.textContent = data?.axes?.y || "Axe 2";
  yAxisLabel.setAttribute("transform", `rotate(-90 18 ${padding.top})`);
  plotGroup.appendChild(yAxisLabel);

  const palette = ["#5b8c85", "#6f86b5", "#d77a57", "#9a78a8", "#c49a4a", "#4c8caa", "#bd6470", "#6b9b63"];
  const classLabels = classes.map((row) => String(row.label || ""));
  const classColors = new Map(classLabels.map((label, index) => [label, palette[index % palette.length]]));
  const dataGroup = createSvgElement("g", { class: "afc-interactive-data" });
  dataGroup.dataset.originX = originX;
  dataGroup.dataset.originY = originY;
  afcInteractiveState.dataGroup = dataGroup;
  plotGroup.appendChild(dataGroup);
  const classesGroup = createSvgElement("g", { class: "afc-interactive-classes" });
  classes.forEach((row) => {
    const x = mapX(row.x);
    const y = mapY(row.y);
    const point = createSvgElement("circle", { cx: x, cy: y, r: 6, fill: "#202b35" });
    point.dataset.baseX = x;
    point.dataset.baseY = y;
    classesGroup.appendChild(point);
    const label = createSvgElement("text", { x, y: y - 11, "text-anchor": "middle", fill: "#202b35", "font-size": 14, "font-weight": "700" });
    label.dataset.baseX = x;
    label.dataset.baseY = y - 11;
    label.dataset.baseFontSize = 14;
    label.textContent = row.label || "Classe";
    classesGroup.appendChild(label);
  });
  dataGroup.appendChild(classesGroup);

  const termsGroup = createSvgElement("g", { class: "afc-interactive-terms" });
  terms.forEach((term) => {
    const node = createSvgElement("text", {
      x: mapX(term.x),
      y: mapY(term.y),
      "text-anchor": "middle",
      fill: classColors.get(String(term.classe || "")) || "#5b6570",
      "font-size": 13,
      class: "afc-interactive-term"
    });
    node.dataset.baseX = mapX(term.x);
    node.dataset.baseY = mapY(term.y);
    node.dataset.baseFontSize = 13;
    node.dataset.label = String(term.label || "");
    node.textContent = String(term.label || "");
    node.addEventListener("mouseenter", (event) => {
      node.classList.add("is-highlighted");
      showAfcInteractiveTooltip(event, term);
    });
    node.addEventListener("mousemove", (event) => showAfcInteractiveTooltip(event, term));
    node.addEventListener("mouseleave", () => {
      node.classList.remove("is-highlighted");
      closeAfcInteractiveTooltip();
    });
    termsGroup.appendChild(node);
  });
  dataGroup.appendChild(termsGroup);

  svg.addEventListener("wheel", (event) => {
    event.preventDefault();
    const direction = event.deltaY < 0 ? 1.12 : 0.89;
    setAfcInteractiveZoom(afcInteractiveState.scale * direction);
  }, { passive: false });
  svg.addEventListener("pointerdown", (event) => {
    afcInteractiveState.drag = { x: event.clientX, y: event.clientY, offsetX: afcInteractiveState.offsetX, offsetY: afcInteractiveState.offsetY };
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    if (!afcInteractiveState.drag) return;
    afcInteractiveState.offsetX = afcInteractiveState.drag.offsetX + (event.clientX - afcInteractiveState.drag.x);
    afcInteractiveState.offsetY = afcInteractiveState.drag.offsetY + (event.clientY - afcInteractiveState.drag.y);
    updateAfcInteractiveTransform();
  });
  svg.addEventListener("pointerup", () => { afcInteractiveState.drag = null; });
  svg.addEventListener("pointercancel", () => { afcInteractiveState.drag = null; });
  afcInteractivePlot.appendChild(svg);
  updateAfcInteractiveTermVisibility();
  if (afcInteractiveStatus) {
    afcInteractiveStatus.textContent = `${terms.length} terme(s) significatif(s) affiché(s) (p.value ≤ 0,05).`;
  }
}

async function openAfcInteractiveExplorer(initialZoom = 1) {
  const file = appState.afcInteractiveDataFile;
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    renderAfcInteractiveSvg(data);
    setAfcInteractiveZoom(initialZoom);
    if (typeof afcInteractiveDialog?.showModal === "function") afcInteractiveDialog.showModal();
    else if (afcInteractiveDialog) afcInteractiveDialog.hidden = false;
  } catch (error) {
    log(`[error] Lecture du graphe AFC interactif impossible : ${error.message}`);
    if (afcInteractiveStatus) afcInteractiveStatus.textContent = "Impossible de charger les données AFC interactives.";
  }
}

async function openAfcLeafletExplorer() {
  const file = appState.afcLeafletHtmlFile;
  if (!file || !(afcLeafletFrame instanceof HTMLIFrameElement)) return;
  try {
    afcLeafletFrame.srcdoc = await file.text();
    if (afcLeafletStatus) afcLeafletStatus.textContent = "Graphique AFC interactif prêt.";
    if (typeof afcLeafletDialog?.showModal === "function") afcLeafletDialog.showModal();
    else if (afcLeafletDialog) afcLeafletDialog.hidden = false;
  } catch (error) {
    log(`[error] Lecture du graphique AFC Leaflet impossible : ${error.message}`);
    if (afcLeafletStatus) afcLeafletStatus.textContent = "Impossible de charger le graphique AFC interactif.";
  }
}

// Transformer un graphique image ou SVG en image PNG destinée au presse-papiers.
// Les coordonnées, les textes et la résolution du graphique restent inchangés.
async function convertirGraphiqueEnPng(source) {
  let fichier;
  if (source instanceof Blob) {
    fichier = source;
  } else if (source instanceof SVGElement) {
    const copieSvg = source.cloneNode(true);
    copieSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    fichier = new Blob([new XMLSerializer().serializeToString(copieSvg)], {
      type: "image/svg+xml;charset=utf-8"
    });
  } else if (source instanceof HTMLImageElement) {
    const reponse = await fetch(source.currentSrc || source.src);
    if (!reponse.ok) throw new Error("Image du graphique introuvable.");
    fichier = await reponse.blob();
  } else {
    throw new Error("Format de graphique non pris en charge.");
  }

  if (fichier.type === "image/png") return fichier;

  // Pour SVG/JPEG/WebP, fabriquer un PNG compatible avec le presse-papiers.
  const url = URL.createObjectURL(fichier);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Conversion du graphique impossible."));
      image.src = url;
    });
    const largeur = image.naturalWidth;
    const hauteur = image.naturalHeight;
    if (!largeur || !hauteur) throw new Error("Dimensions du graphique indisponibles.");
    const canevas = document.createElement("canvas");
    canevas.width = largeur;
    canevas.height = hauteur;
    const contexte = canevas.getContext("2d");
    if (!contexte) throw new Error("Conversion PNG indisponible.");
    contexte.drawImage(image, 0, 0);
    return await new Promise((resolve, reject) => {
      canevas.toBlob(
        (resultat) => resultat ? resolve(resultat) : reject(new Error("Conversion PNG impossible.")),
        "image/png"
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Copier l'image réelle, plutôt qu'une URL ou une capture de l'interface.
function creerBoutonCopieGraphique(obtenirSource, nomGraphique = "graphique") {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "result-table-copy-button result-graph-copy-button";
  bouton.title = "Copier l'image du graphique";
  bouton.setAttribute("aria-label", "Copier le graphique " + nomGraphique);

  const dessin = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [attribut, valeur] of Object.entries({
    viewBox: "0 0 24 24", width: "16", height: "16", fill: "none",
    stroke: "currentColor", "stroke-width": "1.8",
    "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true"
  })) dessin.setAttribute(attribut, valeur);
  const rectangle = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  for (const [attribut, valeur] of Object.entries({
    x: "8", y: "8", width: "13", height: "13", rx: "2"
  })) rectangle.setAttribute(attribut, valeur);
  const trace = document.createElementNS("http://www.w3.org/2000/svg", "path");
  trace.setAttribute("d", "M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3");
  dessin.append(rectangle, trace);

  const libelle = document.createElement("span");
  libelle.textContent = "Copier";
  libelle.setAttribute("aria-live", "polite");
  bouton.append(dessin, libelle);

  bouton.addEventListener("click", async () => {
    if (bouton.disabled) return;
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      libelle.textContent = "Copie non prise en charge";
      bouton.title = "Ce navigateur ne permet pas la copie directe des images.";
      return;
    }
    bouton.disabled = true;
    libelle.textContent = "Copie…";
    try {
      // Déclencher l'écriture directement depuis le clic ; le PNG peut être
      // produit de manière asynchrone sans perdre l'activation du navigateur.
      const source = obtenirSource();
      // Les graphes interactifs produisent leur PNG de manière asynchrone.
      // La copie est demandée dès le clic, avec une promesse pour préserver
      // l'activation utilisateur exigée par l'API du presse-papiers.
      const png = Promise.resolve(source).then(convertirGraphiqueEnPng);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": png })
      ]);
      libelle.textContent = "Copié";
    } catch (erreur) {
      libelle.textContent = "Copie impossible";
      log("[error] Copie du graphique impossible : " + (erreur?.message || String(erreur)));
    } finally {
      window.setTimeout(() => {
        libelle.textContent = "Copier";
        bouton.disabled = false;
      }, 1800);
    }
  });
  return bouton;
}

function ajouterCopieGraphiqueAuConteneur(conteneur, obtenirSource, titre = "graphique") {
  // Positionner le bouton sans déplacer ni redimensionner le tracé existant.
  conteneur.classList.add("has-graph-copy-toolbar");
  const barre = document.createElement("div");
  barre.className = "result-table-toolbar result-graph-toolbar";
  barre.appendChild(creerBoutonCopieGraphique(obtenirSource, titre));
  conteneur.appendChild(barre);
}

function renderImage(container, file, altText, emptyMessage = "Aucun fichier image disponible.") {
  if (!clearContainer(container)) {
    return;
  }

  if (!file) {
    setContainerEmptyState(container, emptyMessage);
    return;
  }

  const image = document.createElement("img");
  image.className = "result-image";
  if (isAfcPlotContainer(container)) {
    image.classList.add("afc-plot-image");
  }
  image.alt = altText;
  image.src = createObjectUrl(file);
  ajouterCopieGraphiqueAuConteneur(container, () => file, altText);
  container.appendChild(image);
  if (container === resultContainers.afcTermsPlot) {
    applyAfcTermsZoom();
  }
  if (container === resultContainers.simiGraph) {
    applySimiZoom();
  }
}

function makeResultImagePreviewable(container, title, contextLabel) {
  const image = container?.querySelector(".result-image");
  if (!(image instanceof HTMLImageElement)) return;
  registerPreviewableImage(image, { title, kicker: contextLabel });
}

function renderImageGallery(container, items, emptyMessage, options = {}) {
  if (!clearContainer(container)) {
    return;
  }
  const { previewKicker = "" } = options;

  if (!items.length) {
    setContainerEmptyState(container, emptyMessage);
    return;
  }

  const gallery = document.createElement("div");
  gallery.className = "result-gallery";

  items.forEach(({ title, file }) => {
    const card = document.createElement("article");
    card.className = "result-gallery-item";

    const heading = document.createElement("h4");
    heading.textContent = title;
    card.appendChild(heading);

    const image = document.createElement("img");
    image.alt = title;
    image.src = createObjectUrl(file);
    if (previewKicker) {
      registerPreviewableImage(image, { title, kicker: previewKicker });
    }
    ajouterCopieGraphiqueAuConteneur(card, () => file, title);
    card.appendChild(image);

    gallery.appendChild(card);
  });

  container.appendChild(gallery);
}

function renderSelectableChdDendrogram() {
  const file = appState.chdDendrogramFiles.get("iramuteq") || null;
  syncDendrogramSizing();
  renderImage(resultContainers.chdDendrogramme, file, "Dendrogramme CHD IRaMuTeQ");
}


function afficherDendrogrammeProfilsIramuteq() {
  const fichierPng = appState.chdDendrogramFiles.get("profils_png") || null;

  renderImage(
    resultContainers.chdProfilsIramuteq,
    fichierPng,
    "Dendrogramme lexical IRaMuTeQ",
    "Aucun dendrogramme lexical disponible. Relancez une CHD pour générer cet export."
  );
  makeResultImagePreviewable(
    resultContainers.chdProfilsIramuteq,
    "Dendrogramme lexical IRaMuTeQ",
    "Arbre, pourcentages et termes caractéristiques"
  );

  const conteneurExports = document.getElementById("chdProfilsIramuteqExports");
  if (!(conteneurExports instanceof HTMLElement)) return;
  conteneurExports.replaceChildren();

  for (const fichier of [fichierPng]) {
    if (!fichier) continue;
    const lien = document.createElement("a");
    lien.className = "secondary-button";
    lien.href = createObjectUrl(fichier);
    lien.download = "dendrogramme_chd_profils.png";
    lien.textContent = "Télécharger PNG";
    lien.style.display = "inline-flex";
    lien.style.alignItems = "center";
    lien.style.justifyContent = "center";
    lien.style.padding = "0.65rem 1rem";
    lien.style.textDecoration = "none";
    conteneurExports.appendChild(lien);
  }
}

function openImagePreview(title, src, kicker = "Résultat", options = {}) {
  const fallbackItem = {
    title: String(title || "Image"),
    src: String(src || ""),
    kicker: String(kicker || "Résultat")
  };
  let items = Array.isArray(options?.items)
    ? options.items.filter((item) => String(item?.src || "").trim())
    : [];
  let index = Number.isFinite(options?.index) ? Number(options.index) : 0;

  if (!items.length && options?.sourceElement instanceof HTMLImageElement) {
    const collected = collectImagePreviewItems(options.sourceElement, fallbackItem);
    items = collected.items;
    index = collected.index >= 0 ? collected.index : 0;
  }

  if (!items.length && fallbackItem.src) {
    items = [fallbackItem];
    index = 0;
  }

  appState.imagePreviewItems = items;
  appState.imagePreviewIndex = Math.max(0, Math.min(items.length - 1, index));
  renderActiveImagePreview();
  if (imagePreviewDialog && !imagePreviewDialog.open) {
    if (typeof imagePreviewDialog.showModal === "function") {
      imagePreviewDialog.showModal();
    } else if (typeof imagePreviewDialog.show === "function") {
      imagePreviewDialog.show();
    }
  }
}

function closeImagePreview() {
  if (imagePreviewDialog?.open) {
    imagePreviewDialog.close();
  }
  appState.imagePreviewItems = [];
  appState.imagePreviewIndex = -1;
  if (imagePreviewContent) {
    imagePreviewContent.innerHTML = "";
  }
  updateImagePreviewNavigationState();
}

function formatNormalizedFaceSelection(box) {
  if (!box || !Array.isArray(box) || box.length !== 4) return "";
  const [x1, y1, x2, y2] = box.map((value) => Number(value || 0));
  return `rectangle gauche ${(x1 * 100).toFixed(1)}%, droite ${(x2 * 100).toFixed(1)}%, haut ${(y1 * 100).toFixed(1)}%, bas ${(y2 * 100).toFixed(1)}%`;
}

function formatFaceSelectionBoxArg(selection) {
  if (!selection || !Array.isArray(selection.box) || selection.box.length !== 4) {
    return "";
  }
  return selection.box.map((value) => Number(value || 0).toFixed(6)).join(",");
}

function formatFaceSelectionSourceNameArg(selection) {
  return String(selection?.sourceName || "").trim();
}

function formatFaceSelectionSourceIndexArg(selection) {
  const value = Number(selection?.sourceIndex);
  return Number.isInteger(value) && value >= 0 ? String(value) : "";
}

function getActiveMultimodalFaceSelectionSessionSources() {
  if (Array.isArray(multimodalFaceSelectionSession?.sources) && multimodalFaceSelectionSession.sources.length) {
    return multimodalFaceSelectionSession.sources;
  }
  return getSelectedMultimodalImageFiles().map((file, index) => ({
    name: file?.name || `Image ${index + 1}`,
    file,
    sourceName: file?.name || `Image ${index + 1}`,
    sourceIndex: index,
  }));
}

function getActiveMultimodalFaceSelectionSessionSelection() {
  if (multimodalFaceSelectionSession && multimodalFaceSelectionSession.selection) {
    return multimodalFaceSelectionSession.selection;
  }
  return appState.multimodalSelectedFaceSelection;
}

function resolveMultimodalFaceSelectionSourceItemUrl(sourceItem) {
  if (!sourceItem) return "";
  if (sourceItem.file instanceof File) {
    return createObjectUrl(sourceItem.file);
  }
  if (sourceItem.artifact) {
    return artifactDataToObjectUrl(sourceItem.artifact);
  }
  return maybeCreateLocalFileUrl(sourceItem.absolutePath || sourceItem.path || "");
}

function getMultimodalSelectedFaceSourceIndex() {
  const selection = appState.multimodalSelectedFaceSelection;
  const value = Number(selection?.sourceIndex);
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

function getMultimodalSelectedFaceBoxArg() {
  return formatFaceSelectionBoxArg(appState.multimodalSelectedFaceSelection);
}

function getMultimodalSelectedFaceSourceNameArg() {
  return formatFaceSelectionSourceNameArg(appState.multimodalSelectedFaceSelection);
}

function getMultimodalSelectedFaceSourceIndexArg() {
  return formatFaceSelectionSourceIndexArg(appState.multimodalSelectedFaceSelection);
}

function clearMultimodalFaceSelection({ rerender = true } = {}) {
  appState.multimodalSelectedFaceSelection = null;
  multimodalFaceSelectionDraft = null;
  if (multimodalFaceSelectionCoords) {
    multimodalFaceSelectionCoords.textContent = "Aucune zone dessinée.";
  }
  if (rerender) {
    renderMultimodalWorkspace();
  }
}

function updateMultimodalFaceSelectionStatus() {
  if (!multimodalFaceSelectionStatus) return;
  const isBodyMode = multimodalMotionAnatomyMode?.value === "corps_entier";
  const isManualMode = multimodalMotionFaceAnalysisMode?.value === "manuel";
  const files = getSelectedMultimodalImageFiles();
  const sourceFile = files[0] || null;
  const selection = appState.multimodalSelectedFaceSelection;

  if (isBodyMode) {
    setReadonlyStatus(multimodalFaceSelectionStatus, "La sélection à la souris est disponible uniquement en mode visage.");
    return;
  }
  if (!sourceFile) {
    setReadonlyStatus(multimodalFaceSelectionStatus, "Importe d'abord une séquence d'images pour sélectionner un visage.");
    return;
  }
  if (!selection) {
    setReadonlyStatus(
      multimodalFaceSelectionStatus,
      isManualMode
        ? "Aucune sélection manuelle de visage. Clique sur « Sélectionner le visage à la souris »."
        : "Aucune sélection manuelle de visage."
    );
    return;
  }

  const sourceName = String(selection.sourceName || sourceFile.name || "image").trim();
  const sourceIndex = Number.isInteger(Number(selection.sourceIndex)) ? Number(selection.sourceIndex) : 0;
  setReadonlyStatus(
    multimodalFaceSelectionStatus,
    `Visage sélectionné sur ${sourceName} (image ${sourceIndex + 1}/${Math.max(1, files.length)}). Point de départ du suivi : ${formatNormalizedFaceSelection(selection.box)}.`
  );
}

function closeMultimodalFaceSelectionDialog() {
  if (multimodalFaceSelectionDialog?.open) {
    multimodalFaceSelectionDialog.close();
    return;
  }
  if (multimodalFaceSelectionStage) {
    multimodalFaceSelectionStage.innerHTML = "";
  }
  multimodalFaceSelectionSession = null;
}

function renderMultimodalFaceSelectionSurface(sourceItem) {
  if (!multimodalFaceSelectionStage) return;
  clearContainer(multimodalFaceSelectionStage);
  const activeSelection = getActiveMultimodalFaceSelectionSessionSelection();
  multimodalFaceSelectionDraft = Array.isArray(activeSelection?.box)
    ? [...activeSelection.box]
    : null;

  const imageSrc = resolveMultimodalFaceSelectionSourceItemUrl(sourceItem);
  if (!imageSrc) {
    multimodalFaceSelectionStage.appendChild(createEmptyState("Impossible d'afficher cette image de référence."));
    return;
  }
  const surface = document.createElement("div");
  surface.className = "multimodal-face-selection-surface";

  const image = document.createElement("img");
  image.src = imageSrc;
  image.alt = sourceItem?.name || sourceItem?.sourceName || "Image";
  surface.appendChild(image);

  const overlay = document.createElement("div");
  overlay.className = "multimodal-face-selection-overlay";
  surface.appendChild(overlay);

  const selectionBox = document.createElement("div");
  selectionBox.className = "multimodal-face-selection-box";
  overlay.appendChild(selectionBox);

  const applyDraft = () => {
    if (!multimodalFaceSelectionDraft) {
      selectionBox.hidden = true;
      if (multimodalFaceSelectionCoords) {
        multimodalFaceSelectionCoords.textContent = "Aucune zone dessinée.";
      }
      return;
    }
    const [x1, y1, x2, y2] = multimodalFaceSelectionDraft;
    selectionBox.hidden = false;
    selectionBox.style.left = `${x1 * 100}%`;
    selectionBox.style.top = `${y1 * 100}%`;
    selectionBox.style.width = `${(x2 - x1) * 100}%`;
    selectionBox.style.height = `${(y2 - y1) * 100}%`;
    if (multimodalFaceSelectionCoords) {
      multimodalFaceSelectionCoords.textContent = `Zone sélectionnée : ${formatNormalizedFaceSelection(multimodalFaceSelectionDraft)}`;
    }
  };

  let pointerId = null;
  let origin = null;
  const getNormalizedPoint = (event) => {
    const rect = overlay.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  overlay.addEventListener("pointerdown", (event) => {
    pointerId = event.pointerId;
    origin = getNormalizedPoint(event);
    multimodalFaceSelectionDraft = [origin.x, origin.y, origin.x, origin.y];
    overlay.setPointerCapture(pointerId);
    applyDraft();
  });

  overlay.addEventListener("pointermove", (event) => {
    if (pointerId === null || !origin) return;
    const point = getNormalizedPoint(event);
    multimodalFaceSelectionDraft = [
      Math.min(origin.x, point.x),
      Math.min(origin.y, point.y),
      Math.max(origin.x, point.x),
      Math.max(origin.y, point.y),
    ];
    applyDraft();
  });

  const finishSelection = () => {
    if (!multimodalFaceSelectionDraft) return;
    const [x1, y1, x2, y2] = multimodalFaceSelectionDraft;
    if ((x2 - x1) < 0.01 || (y2 - y1) < 0.01) {
      multimodalFaceSelectionDraft = null;
    }
    pointerId = null;
    origin = null;
    applyDraft();
  };

  overlay.addEventListener("pointerup", () => {
    finishSelection();
  });
  overlay.addEventListener("pointercancel", () => {
    finishSelection();
  });

  multimodalFaceSelectionStage.appendChild(surface);
  applyDraft();
}

function renderMultimodalFaceSelectionSourceOptions(sourceItems) {
  if (!multimodalFaceSelectionSource) return;
  multimodalFaceSelectionSource.innerHTML = "";
  sourceItems.forEach((sourceItem, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${index + 1}. ${sourceItem?.name || sourceItem?.sourceName || `image_${index + 1}`}`;
    multimodalFaceSelectionSource.appendChild(option);
  });
  const activeSelection = getActiveMultimodalFaceSelectionSessionSelection();
  const safeIndex = Math.min(
    Math.max(0, Number(activeSelection?.sourceIndex) || 0),
    Math.max(0, sourceItems.length - 1),
  );
  multimodalFaceSelectionSource.value = String(safeIndex);
}

function openMultimodalFaceSelectionDialogSession(session) {
  const sourceItems = Array.isArray(session?.sources) ? session.sources : [];
  const safeIndex = Math.min(
    Math.max(0, Number(session?.selection?.sourceIndex) || 0),
    Math.max(0, sourceItems.length - 1),
  );
  const sourceItem = sourceItems[safeIndex] || null;
  if (!sourceItem) {
    setReadonlyStatus(
      multimodalFaceSelectionStatus,
      "Importe d'abord une séquence d'images avant de sélectionner un visage.",
      { isError: true }
    );
    return;
  }
  multimodalFaceSelectionSession = {
    sources: sourceItems,
    selection: session?.selection || null,
    onSave: typeof session?.onSave === "function" ? session.onSave : null,
    onClose: typeof session?.onClose === "function" ? session.onClose : null,
    handled: false,
  };
  renderMultimodalFaceSelectionSourceOptions(sourceItems);
  renderMultimodalFaceSelectionSurface(sourceItem);
  if (multimodalFaceSelectionDialog && !multimodalFaceSelectionDialog.open) {
    if (typeof multimodalFaceSelectionDialog.showModal === "function") {
      multimodalFaceSelectionDialog.showModal();
    } else if (typeof multimodalFaceSelectionDialog.show === "function") {
      multimodalFaceSelectionDialog.show();
    }
  }
}

function openMultimodalFaceSelectionDialog() {
  const files = getSelectedMultimodalImageFiles();
  const sources = files.map((file, index) => ({
    name: file?.name || `Image ${index + 1}`,
    file,
    sourceName: file?.name || `Image ${index + 1}`,
    sourceIndex: index,
  }));
  openMultimodalFaceSelectionDialogSession({
    sources,
    selection: appState.multimodalSelectedFaceSelection,
    onSave(selection) {
      appState.multimodalSelectedFaceSelection = selection;
      renderMultimodalWorkspace();
    },
    onClose() {
      renderMultimodalWorkspace();
    },
  });
}

function applySimiZoom() {
  if (simiZoomValue) {
    simiZoomValue.textContent = `${Math.round(appState.simiZoom * 100)}%`;
  }

  const zoom = Math.min(3, Math.max(0.4, Number(appState.simiZoom) || 1));
  const graphesActifs = [
    activeSimiCytoscape,
    activeSimiCytoscapeCommunautes?.graphe
  ].filter((graphe) => graphe && typeof graphe.destroyed === "function" && !graphe.destroyed());

  if (graphesActifs.length) {
    for (const graphe of graphesActifs) {
      const extent = graphe.extent();
      const cadre = graphe.container()?.getBoundingClientRect();
      if (Math.abs(zoom - 1) <= 0.01) {
        graphe.fit(undefined, graphe === activeSimiCytoscapeCommunautes?.graphe ? 140 : 56);
      } else {
        graphe.zoom({
          level: zoom,
          renderedPosition: {
            x: Math.max(1, (cadre?.width || extent.w || 1) / 2),
            y: Math.max(1, (cadre?.height || extent.h || 1) / 2)
          }
        });
      }
    }
    return;
  }

  const mediaElements = Array.from(resultContainers.simiGraph?.querySelectorAll(".embedded-frame, .result-image") || []);
  if (!mediaElements.length) return;

  mediaElements.forEach((media) => {
    if (!(media instanceof HTMLElement)) return;
    media.classList.toggle("is-simi-zoomed", Math.abs(zoom - 1) > 0.01);
    media.style.removeProperty("width");
    media.style.removeProperty("max-width");

    if (Math.abs(zoom - 1) > 0.01) {
      media.style.width = `${Math.round(zoom * 100)}%`;
      media.style.maxWidth = "none";
    }
  });
}

function setSimiZoom(nextZoom) {
  const zoom = Math.min(3, Math.max(0.4, Number(nextZoom) || 1));
  appState.simiZoom = zoom;
  applySimiZoom();
}

function applyAfcTermsZoom() {
  const media = resultContainers.afcTermsPlot?.querySelector(".result-image");
  if (!(media instanceof HTMLElement)) return;

  const zoom = Math.min(3, Math.max(0.4, Number(appState.afcTermsZoom) || 1));
  media.classList.add("afc-plot-image");
  media.classList.toggle("is-afc-zoomed", Math.abs(zoom - 1) > 0.01);
  media.style.removeProperty("width");
  media.style.removeProperty("max-width");

  if (Math.abs(zoom - 1) > 0.01) {
    media.style.width = `${Math.round(zoom * 100)}%`;
    media.style.maxWidth = "none";
  }
}

function setAfcTermsZoom(nextZoom) {
  const zoom = Math.min(3, Math.max(0.4, Number(nextZoom) || 1));
  appState.afcTermsZoom = zoom;
  applyAfcTermsZoom();
}

function openTermSegmentsDialog(classLabel, term) {
  const normalizedClass = normalizeClassValue(classLabel);
  const normalizedTerm = String(term || "").trim();
  const segments = (appState.chdSegmentsByClass.get(normalizedClass) || [])
    .filter((segment) => segmentContainsTerm(segment, normalizedTerm))
    .slice(0, 300);
  const filename = getSubcorpusFileName({
    term: normalizedTerm,
    classLabel: normalizedClass,
    scope: "classe"
  });

  if (termSegmentsKicker) {
    termSegmentsKicker.textContent = "Segments trouvés";
  }

  if (termSegmentsTitle) {
    termSegmentsTitle.textContent = `Classe ${normalizedClass} - forme: ${normalizedTerm}`;
  }

  if (termSegmentsMeta) {
    termSegmentsMeta.textContent = segments.length
      ? `Segments trouvés : ${segments.length}`
      : "Aucun segment trouvé pour cette forme dans la classe sélectionnée.";
  }

  if (termSegmentsList) {
    termSegmentsList.innerHTML = "";

    if (!appState.chdSegmentsByClass.size) {
      termSegmentsList.appendChild(
        createEmptyState("Le fichier segments_par_classe.txt est absent ou vide dans les exports.")
      );
    } else if (!segments.length) {
      termSegmentsList.appendChild(
        createEmptyState("Aucun segment trouvé pour cette forme dans la classe sélectionnée.")
      );
    } else {
      segments.forEach((segment) => {
        const paragraph = document.createElement("p");
        paragraph.className = "segment-popup-item";
        paragraph.innerHTML = highlightSegmentTerm(segment, normalizedTerm);
        termSegmentsList.appendChild(paragraph);
      });
    }
  }

  setTermSegmentsExportState({
    segments,
    filename,
    visible: true
  });

  if (termSegmentsDialog && !termSegmentsDialog.open) {
    if (typeof termSegmentsDialog.showModal === "function") {
      termSegmentsDialog.showModal();
    } else if (typeof termSegmentsDialog.show === "function") {
      termSegmentsDialog.show();
    }
  }
}

function closeTermSegmentsDialog() {
  setTermSegmentsExportState();
  setTermChartExportState();
  if (termSegmentsDialog?.open) {
    termSegmentsDialog.close();
  }
}

function viderResultatsMotDialogue() {
  if (specificitiesDialogResults) specificitiesDialogResults.hidden = true;
  specificitiesDialogResultSummary?.replaceChildren();
  specificitiesDialogResultTable?.replaceChildren();
  specificitiesDialogResultGraph?.replaceChildren();
  if (specificitiesDialogArchive) {
    specificitiesDialogArchive.hidden = true;
    specificitiesDialogArchive.removeAttribute("href");
    specificitiesDialogArchive.removeAttribute("download");
  }
}

// Colorer uniquement la p-value, selon le seuil effectivement utilisé
// par le calcul des spécificités : p < 0,01 (non arrondi).
function classePValueSpecificites({ row, columnIndex, headers }) {
  const indiceValeur = headerIndex(headers, ["p_value"]);
  if (indiceValeur < 0 || columnIndex !== indiceValeur) return "";

  const indiceSeuil = headerIndex(headers, ["significativite_p_0_01"]);
  if (indiceSeuil >= 0) {
    const indication = String(row[indiceSeuil] ?? "")
      .replace(/\s+/g, "").replace(",", ".").toLowerCase();
    if (indication === "p<0.01") return "specificites-p-significative";
    if (indication === "p≥0.01" || indication === "p>=0.01") {
      return "specificites-p-non-significative";
    }
  }

  // Repli pour les anciens fichiers dépourvus de colonne de significativité.
  const brute = String(row[indiceValeur] ?? "").trim();
  if (brute.startsWith("<")) return "specificites-p-significative";
  const valeur = parseTableNumber(brute);
  if (!Number.isFinite(valeur)) return "";
  return valeur < 0.01
    ? "specificites-p-significative"
    : "specificites-p-non-significative";
}

function afficherResultatsMotDialogue(payload, terme, variable, index) {
  // Les données proviennent exclusivement de la route historique d'un mot.
  const fichiers = Array.isArray(payload?.files) ? payload.files : [];
  const trouver = (nom) => fichiers.find((fichier) =>
    String(fichier?.relativePath || "").split("/").pop() === nom
  );
  const fichierTableau = trouver("specificites_terme_modalites.csv");
  const fichierGraphique = trouver("graphique_specificites.png");
  const resume = payload?.summary || {};

  if (String(resume.term || "") !== terme ||
      String(resume.variable || "") !== variable ||
      String(resume.index || "") !== index) {
    throw new Error("Le serveur a renvoyé des spécificités qui ne correspondent pas au mot sélectionné.");
  }
  if (fichierTableau?.encoding !== "utf8" ||
      fichierGraphique?.encoding !== "base64" ||
      !fichierGraphique?.data) {
    throw new Error("Les résultats du mot sont incomplets : tableau CSV ou graphique manquant.");
  }

  viderResultatsMotDialogue();
  if (specificitiesDialogResultTitle) {
    specificitiesDialogResultTitle.textContent = `Spécificités de « ${terme} » par ${resume.variable_label || variable}`;
  }
  if (specificitiesDialogResultSummary) {
    const informations = [
      ["Mot", terme],
      ["Modalités comparées", resume.variable_label || variable],
      ["Indice", resume.index_label || index],
      ["Nombre de modalités", resume.n_modalities],
      ["Modalité la plus spécifique", resume.best_modality],
      ["Score maximal", resume.best_score]
    ];
    informations.forEach(([intitule, valeur]) => {
      const carte = document.createElement("article");
      carte.className = "summary-card";
      const titre = document.createElement("p");
      titre.className = "summary-label";
      titre.textContent = intitule;
      const detail = document.createElement("strong");
      detail.className = "summary-value";
      detail.textContent = formatSummaryValue(valeur);
      carte.append(titre, detail);
      specificitiesDialogResultSummary.appendChild(carte);
    });
  }
  const tableau = parseCsv(String(fichierTableau.data || ""));
  if (!tableau.headers.length || !tableau.rows.length) {
    throw new Error("Aucun résultat lexical disponible pour ce mot.");
  }
  renderTable(specificitiesDialogResultTable, tableau, {
    title: "specificites_terme_modalites.csv",
    maxRows: 500,
    emptyMessage: "Aucune spécificité calculée pour ce mot.",
    cellClassName: classePValueSpecificites
  });

  const image = document.createElement("img");
  image.src = `data:image/png;base64,${fichierGraphique.data}`;
  image.alt = `Graphique des spécificités de « ${terme} » selon les modalités sélectionnées`;
  image.className = "specificities-dialog-chart";
  specificitiesDialogResultGraph?.appendChild(image);

  const identifiant = String(payload?.analysisId || payload?.analysis?.id || "").trim();
  if (identifiant && specificitiesDialogArchive) {
    specificitiesDialogArchive.href = `/api/analyses/${encodeURIComponent(identifiant)}/archive`;
    specificitiesDialogArchive.download = `${getAnalysisHistoryArchiveBaseName({
      analysisKind: "specificites",
      summary: { term: terme }
    })}.zip`;
    specificitiesDialogArchive.hidden = false;
  }
  if (specificitiesDialogResults) specificitiesDialogResults.hidden = false;
}

function afficherSpecificitesHistoriques(entree, fichiers) {
  // Les spécificités d'un mot sont toujours restituées dans le dialogue.
  const resume = entree?.summary || {};
  const terme = String(resume.term || "").trim();
  const variable = String(resume.variable || "").trim();
  const indice = String(resume.index || "hypergeo").trim();
  if (!terme || !variable) {
    throw new Error("Les métadonnées du mot enregistré sont incomplètes.");
  }

  appState.specificitiesRequest = null;
  viderResultatsMotDialogue();
  if (specificitiesDialogTitle) {
    specificitiesDialogTitle.textContent = `Spécificités de « ${terme} » (historique)`;
  }
  if (specificitiesDialogMeta) {
    specificitiesDialogMeta.textContent = "Résultat conservé : le calcul initial n'est pas relancé.";
  }
  if (specificitiesVariable) {
    specificitiesVariable.replaceChildren();
    const option = document.createElement("option");
    option.value = variable;
    option.textContent = String(resume.variable_label || variable);
    specificitiesVariable.appendChild(option);
  }
  if (specificitiesIndex) specificitiesIndex.value = indice;
  if (runSpecificitiesBtn) runSpecificitiesBtn.disabled = true;
  if (specificitiesDialog && !specificitiesDialog.open) {
    if (typeof specificitiesDialog.showModal === "function") specificitiesDialog.showModal();
    else if (typeof specificitiesDialog.show === "function") specificitiesDialog.show();
  }

  afficherResultatsMotDialogue({
    analysisId: entree.analysisId || entree.id,
    summary: resume,
    files: fichiers
  }, terme, variable, indice);
  setSpecificitiesDialogStatus("Résultat du mot restauré depuis l'historique.");
}

function closeSpecificitiesDialog() {
  appState.specificitiesRequest = null;
  viderResultatsMotDialogue();
  if (specificitiesDialog?.open) specificitiesDialog.close();
}

function setSpecificitiesDialogStatus(message, { isError = false } = {}) {
  if (!specificitiesDialogStatus) return;
  specificitiesDialogStatus.textContent = String(message || "");
  specificitiesDialogStatus.classList.toggle("is-error", Boolean(isError));
}

async function openSpecificitiesDialog(classLabel, term) {
  const analysisId = String(appState.activeAnalysisHistoryId || "").trim();
  const entry = appState.analysisHistory.find((item) => String(item.id) === analysisId);
  if (!analysisId || !entry?.persisted || entry.analysisKind !== "chd") {
    log("[error] Le calcul des spécificités nécessite une CHD conservée dans l'arborescence.");
    return;
  }

  const normalizedTerm = String(term || "").trim();
  const normalizedClass = normalizeClassValue(classLabel);
  appState.specificitiesRequest = { analysisId, term: normalizedTerm, classLabel: normalizedClass };
  viderResultatsMotDialogue();
  if (specificitiesDialogTitle) specificitiesDialogTitle.textContent = `Calcul de spécificités de « ${normalizedTerm} »`;
  if (specificitiesDialogMeta) {
    specificitiesDialogMeta.textContent = `Terme significatif de la classe ${normalizedClass}. Choisissez les modalités à comparer.`;
  }
  if (specificitiesVariable) specificitiesVariable.innerHTML = "";
  if (runSpecificitiesBtn) runSpecificitiesBtn.disabled = true;
  setSpecificitiesDialogStatus("Lecture des variables et modalités disponibles...");

  if (specificitiesDialog && !specificitiesDialog.open) {
    if (typeof specificitiesDialog.showModal === "function") specificitiesDialog.showModal();
    else specificitiesDialog.show();
  }

  try {
    const payload = await callAnalysisHistoryApi(
      `/api/analyses/${encodeURIComponent(analysisId)}/specificities/options`
    );
    const variables = Array.isArray(payload?.variables) ? payload.variables : [];
    variables.forEach((variable) => {
      const option = document.createElement("option");
      option.value = String(variable?.id || "");
      const modalities = Array.isArray(variable?.modalities) ? variable.modalities : [];
      option.textContent = `${variable?.label || variable?.id} (${modalities.length} modalités)`;
      specificitiesVariable?.appendChild(option);
    });
    if (!variables.length) throw new Error("Aucune variable comportant au moins deux modalités n'est disponible.");
    if (runSpecificitiesBtn) runSpecificitiesBtn.disabled = false;
    setSpecificitiesDialogStatus("Prêt. Le calcul ne modifie pas la CHD existante.");
  } catch (error) {
    setSpecificitiesDialogStatus(error?.message || String(error), { isError: true });
    log(`[error] Spécificités indisponibles : ${error?.message || String(error)}`);
  }
}

async function runSpecificitiesFromDialog() {
  const request = appState.specificitiesRequest;
  if (!request?.analysisId || !request?.term) return;
  const variable = String(specificitiesVariable?.value || "").trim();
  const index = String(specificitiesIndex?.value || "hypergeo").trim();
  if (!variable) {
    setSpecificitiesDialogStatus("Sélectionnez les modalités à comparer.", { isError: true });
    return;
  }

  if (runSpecificitiesBtn) {
    runSpecificitiesBtn.disabled = true;
    runSpecificitiesBtn.textContent = "Calcul en cours...";
  }
  viderResultatsMotDialogue();
  setSpecificitiesDialogStatus("Construction du tableau lexical et calcul des spécificités...");

  try {
    const payload = await callAnalysisHistoryApi(
      `/api/analyses/${encodeURIComponent(request.analysisId)}/specificities`,
      {
        method: "POST",
        body: { term: request.term, variable, index }
      }
    );
    const entry = normalizePersistentAnalysisHistoryEntry(payload?.analysis);
    if (!entry) throw new Error("L'analyse calculée n'a pas pu être ajoutée à l'historique.");
    entry.outputDir = String(payload?.outputDir || "").trim() || null;
    entry.artifacts = Array.isArray(payload?.files) ? payload.files : [];
    entry.summary = payload?.summary || entry.summary;
    entry.logs = Array.isArray(payload?.logs) ? payload.logs : entry.logs;
    // Enregistrer le mot sans activer l'entrée ni quitter la CHD.
    rememberAnalysisHistoryEntry(entry, { activer: false });

    // Le calcul du mot reste visible dans SA boîte, indépendamment des variables étoilées.
    if (appState.specificitiesRequest === request && specificitiesDialog?.open) {
      afficherResultatsMotDialogue(payload, request.term, variable, index);
      setSpecificitiesDialogStatus(`Spécificités de « ${request.term} » calculées. Tableau et graphique affichés ci-dessous.`);
    }
    setSidebarRuntimeStatus("Analyse des spécificités terminée.", "success");
    log(`[info] Spécificités de « ${request.term} » ajoutées à l'arborescence.`);
  } catch (error) {
    setSpecificitiesDialogStatus(error?.message || String(error), { isError: true });
    log(`[error] Calcul des spécificités impossible : ${error?.message || String(error)}`);
  } finally {
    if (runSpecificitiesBtn && appState.specificitiesRequest === request) {
      runSpecificitiesBtn.disabled = false;
      runSpecificitiesBtn.textContent = "Calculer les spécificités";
    }
  }
}

function closeChronologyDialog() {
  appState.chronologyRequest = null;
  appState.chronologyVariables = [];
  appState.chronologyAvailability = { crossed: false, iramuteq: false };
  if (chronologyDialog?.open) chronologyDialog.close();
}

function setChronologyDialogStatus(message, { isError = false } = {}) {
  if (!chronologyDialogStatus) return;
  chronologyDialogStatus.textContent = String(message || "");
  chronologyDialogStatus.classList.toggle("is-error", Boolean(isError));
}

function chronologyVariableOptionLabel(variable) {
  const modalities = Array.isArray(variable?.modalities) ? variable.modalities : [];
  const sample = modalities.slice(0, 3).join(", ");
  const suffix = modalities.length > 3 ? ", …" : "";
  return `${variable?.label || variable?.id} (${modalities.length} modalités${sample ? ` : ${sample}${suffix}` : ""})`;
}

function refreshChronologyComparisonOptions() {
  if (!chronologyComparisonVariable) return;
  const mode = String(chronologyMode?.value || "crossed").trim();
  const selectedTime = String(chronologyTimeVariable?.value || "").trim();
  const isIramuteqView = mode === "iramuteq";
  if (chronologyComparisonField) chronologyComparisonField.hidden = isIramuteqView;
  if (chronologyModeHelp) {
    chronologyModeHelp.textContent = isIramuteqView
      ? "La vue IRaMuTeQ utilise une seule variable étoilée et présente les proportions ainsi que le χ² de chaque modalité par classe."
      : "La CHD n’est pas recalculée. L’analyse croisée mesure la répartition de ses classes dans chaque couple période × modalité de comparaison.";
  }
  const previousValue = String(chronologyComparisonVariable.value || "").trim();
  chronologyComparisonVariable.innerHTML = "";
  const candidates = appState.chronologyVariables.filter((variable) => String(variable?.id || "") !== selectedTime);
  candidates.forEach((variable) => {
    const option = document.createElement("option");
    option.value = String(variable?.id || "");
    option.textContent = chronologyVariableOptionLabel(variable);
    chronologyComparisonVariable.appendChild(option);
  });
  if (candidates.some((variable) => String(variable?.id || "") === previousValue)) {
    chronologyComparisonVariable.value = previousValue;
  }
  if (runChronologyBtn) {
    runChronologyBtn.disabled = isIramuteqView
      ? !selectedTime || !appState.chronologyAvailability.iramuteq
      : !selectedTime || !candidates.length || !appState.chronologyAvailability.crossed;
  }
}

async function openChronologyDialog() {
  const analysisId = String(appState.activeAnalysisHistoryId || "").trim();
  const entry = appState.analysisHistory.find((item) => String(item.id) === analysisId);
  if (!analysisId || !entry?.persisted || entry.analysisKind !== "chd") {
    log("[error] Sélectionnez d'abord une CHD terminée dans l'arborescence.");
    setSidebarRuntimeStatus("Sélectionnez une CHD terminée avant l'analyse chronologique.", "warning");
    return;
  }

  appState.chronologyRequest = { analysisId };
  appState.chronologyVariables = [];
  if (chronologyTimeVariable) chronologyTimeVariable.innerHTML = "";
  if (chronologyComparisonVariable) chronologyComparisonVariable.innerHTML = "";
  if (runChronologyBtn) runChronologyBtn.disabled = true;
  setChronologyDialogStatus("Lecture des variables étoilées disponibles...");

  if (chronologyDialog && !chronologyDialog.open) {
    if (typeof chronologyDialog.showModal === "function") chronologyDialog.showModal();
    else chronologyDialog.show();
  }

  try {
    const payload = await callAnalysisHistoryApi(
      `/api/analyses/${encodeURIComponent(analysisId)}/chronology/options`
    );
    const variables = Array.isArray(payload?.variables) ? payload.variables : [];
    if (!payload?.available || variables.length < 1) {
      throw new Error("Une variable étoilée comportant au moins deux modalités est nécessaire.");
    }
    appState.chronologyVariables = variables;
    appState.chronologyAvailability = {
      crossed: Boolean(payload?.crossed_available),
      iramuteq: Boolean(payload?.iramuteq_available)
    };
    if (chronologyMode) {
      const crossedOption = chronologyMode.querySelector('option[value="crossed"]');
      const iramuteqOption = chronologyMode.querySelector('option[value="iramuteq"]');
      if (crossedOption) crossedOption.disabled = !appState.chronologyAvailability.crossed;
      if (iramuteqOption) iramuteqOption.disabled = !appState.chronologyAvailability.iramuteq;
      chronologyMode.value = appState.chronologyAvailability.crossed ? "crossed" : "iramuteq";
    }
    variables.forEach((variable) => {
      const option = document.createElement("option");
      option.value = String(variable?.id || "");
      option.textContent = chronologyVariableOptionLabel(variable);
      chronologyTimeVariable?.appendChild(option);
    });
    const suggested = String(payload?.suggested_time_variable || "").trim();
    if (suggested && variables.some((variable) => String(variable?.id || "") === suggested)) {
      chronologyTimeVariable.value = suggested;
    }
    refreshChronologyComparisonOptions();
    setChronologyDialogStatus("Prêt. La CHD existante ne sera pas recalculée.");
  } catch (error) {
    setChronologyDialogStatus(error?.message || String(error), { isError: true });
    log(`[error] Analyse chronologique indisponible : ${error?.message || String(error)}`);
  }
}

async function runChronologyFromDialog() {
  const request = appState.chronologyRequest;
  if (!request?.analysisId) return;
  const analysisMode = String(chronologyMode?.value || "crossed").trim();
  const timeVariable = String(chronologyTimeVariable?.value || "").trim();
  const comparisonVariable = String(chronologyComparisonVariable?.value || "").trim();
  if (!timeVariable) {
    setChronologyDialogStatus("Sélectionnez une variable chronologique.", { isError: true });
    return;
  }
  if (analysisMode === "crossed" && (!comparisonVariable || timeVariable === comparisonVariable)) {
    setChronologyDialogStatus("Sélectionnez deux variables différentes.", { isError: true });
    return;
  }

  if (runChronologyBtn) {
    runChronologyBtn.disabled = true;
    runChronologyBtn.textContent = "Calcul en cours...";
  }
  setChronologyDialogStatus(
    analysisMode === "iramuteq"
      ? "Calcul de la vue chronologique IRaMuTeQ : proportions et χ²..."
      : "Croisement des classes, calcul des pourcentages et des tests χ²..."
  );

  try {
    const payload = await callAnalysisHistoryApi(
      `/api/analyses/${encodeURIComponent(request.analysisId)}/chronology`,
      {
        method: "POST",
        body: { analysisMode, timeVariable, comparisonVariable }
      }
    );
    const entry = normalizePersistentAnalysisHistoryEntry(payload?.analysis);
    if (!entry) throw new Error("L'analyse calculée n'a pas pu être ajoutée à l'historique.");
    entry.outputDir = String(payload?.outputDir || "").trim() || null;
    entry.artifacts = Array.isArray(payload?.files) ? payload.files : [];
    entry.summary = payload?.summary || entry.summary;
    entry.logs = Array.isArray(payload?.logs) ? payload.logs : entry.logs;
    rememberAnalysisHistoryEntry(entry);
    appState.outputDir = entry.outputDir;
    const virtualFiles = entry.artifacts.map((artifact) =>
      createVirtualFileFromArtifact(artifact, entry.folderName || entry.jobId || entry.id)
    );
    await handleExportsFolderSelection(virtualFiles, "chronologie_croisee");
    renderAnalysisSummary(entry.summary || null);
    closeChronologyDialog();
    const completedLabel = String(payload?.summary?.analysis_mode_label || "Analyse chronologique");
    setSidebarRuntimeStatus(`${completedLabel} terminée.`, "success");
    log(`[info] ${completedLabel} ajoutée à l'arborescence.`);
  } catch (error) {
    setChronologyDialogStatus(error?.message || String(error), { isError: true });
    log(`[error] Analyse chronologique impossible : ${error?.message || String(error)}`);
  } finally {
    if (runChronologyBtn) {
      runChronologyBtn.disabled = false;
      runChronologyBtn.textContent = "Lancer l’analyse chronologique";
    }
  }
}

function closeDistanceLabbeDialog() {
  appState.distanceLabbeRequest = null;
  if (distanceLabbeDialog?.open) distanceLabbeDialog.close();
}

function setDistanceLabbeDialogStatus(message, { isError = false } = {}) {
  if (!distanceLabbeDialogStatus) return;
  distanceLabbeDialogStatus.textContent = String(message || "");
  distanceLabbeDialogStatus.classList.toggle("is-error", Boolean(isError));
}

function distanceLabbeVariableOptionLabel(variable) {
  const modalities = Array.isArray(variable?.modalities) ? variable.modalities : [];
  const sample = modalities.slice(0, 3).join(", ");
  const suffix = modalities.length > 3 ? ", …" : "";
  return `${variable?.label || variable?.id} (${modalities.length} textes${sample ? ` : ${sample}${suffix}` : ""})`;
}

async function openDistanceLabbeDialog() {
  if (distanceLabbeVariable) distanceLabbeVariable.innerHTML = "";
  if (distanceLabbeDictionarySource) {
    const globalDictionary = String(document.getElementById("dictionarySource")?.value || "lexique_fr");
    const hasMatchingOption = Array.from(distanceLabbeDictionarySource.options).some(
      (option) => option.value === globalDictionary
    );
    distanceLabbeDictionarySource.value = hasMatchingOption ? globalDictionary : "lexique_fr";
  }
  if (distanceLabbeUseLemmas) distanceLabbeUseLemmas.checked = true;
  if (runDistanceLabbeBtn) runDistanceLabbeBtn.disabled = true;
  if (distanceLabbeDialog && !distanceLabbeDialog.open) {
    if (typeof distanceLabbeDialog.showModal === "function") distanceLabbeDialog.showModal();
    else distanceLabbeDialog.show();
  }

  const corpusName = String(appState.corpusFileName || "").trim();
  const corpusText = String(appState.corpusText || "");
  if (!corpusName || !corpusText.trim()) {
    appState.distanceLabbeRequest = null;
    setDistanceLabbeDialogStatus("Importez d’abord le corpus à comparer.", { isError: true });
    return;
  }

  const variables = appState.afcStarredVariablesChoices
    .map((name) => {
      const normalized = normalizeStarredVariableName(name);
      const modalities = appState.corpusStarredModalitiesByVariable[normalized.toLowerCase()] || [];
      return { id: `*${normalized}`, label: `*${normalized}`, modalities };
    })
    .filter((variable) => variable.modalities.length >= 2);
  if (!variables.length) {
    appState.distanceLabbeRequest = null;
    setDistanceLabbeDialogStatus(
      "Le corpus doit contenir une variable étoilée comportant au moins deux modalités.",
      { isError: true }
    );
    return;
  }

  variables.forEach((variable) => {
    const option = document.createElement("option");
    option.value = variable.id;
    option.textContent = distanceLabbeVariableOptionLabel(variable);
    distanceLabbeVariable?.appendChild(option);
  });
  appState.distanceLabbeRequest = { corpusName };
  if (runDistanceLabbeBtn) runDistanceLabbeBtn.disabled = false;
  setDistanceLabbeDialogStatus("Prêt. Chaque modalité de la variable devient un texte à comparer.");
}

async function runDistanceLabbeFromDialog() {
  const request = appState.distanceLabbeRequest;
  if (!request?.corpusName) return;
  const variable = String(distanceLabbeVariable?.value || "").trim();
  const selectedDictionary = String(distanceLabbeDictionarySource?.value || "lexique_fr").trim() || "lexique_fr";
  if (!variable) {
    setDistanceLabbeDialogStatus("Sélectionnez les textes ou modalités à comparer.", { isError: true });
    return;
  }
  if (runDistanceLabbeBtn) {
    runDistanceLabbeBtn.disabled = true;
    runDistanceLabbeBtn.textContent = "Calcul en cours...";
  }
  setDistanceLabbeDialogStatus("Réduction des longueurs et calcul des distances par paire...");
  try {
    const config = buildJobConfig("chd");
    const presetSpacyModel = SPACY_MODEL_BY_DICTIONARY_SOURCE[selectedDictionary] || "";
    config.source_dictionnaire = presetSpacyModel ? "spacy" : selectedDictionary;
    config.spacy_model = presetSpacyModel;
    config.lexique_utiliser_lemmes = Boolean(distanceLabbeUseLemmas?.checked);

    // La distance de Labbé possède son propre paramétrage lexical. Les filtres
    // de la dernière CHD ne doivent pas modifier silencieusement sa table.
    config.min_docfreq = 1;
    config.filtrage_morpho = false;
    config.pos_lexique_a_conserver = [];
    config.pos_lexique_supplementaires = [];
    config.morpho_exclure_etre_verbe = false;
    config.morpho_exclure_avoir_verbe = false;
    config.morpho_forcer_verbes_sup = false;
    config.morpho_conserver_hors_lexique = true;
    config.retirer_stopwords = false;
    config.supprimer_ponctuation = true;
    config.expression_utiliser_dictionnaire = false;
    config.utiliser_add_expression = false;

    const payload = await callAnalysisHistoryApi(
      "/api/distance-labbe",
      {
        method: "POST",
        body: {
          corpusName: request.corpusName,
          corpusText: appState.corpusText,
          config,
          variable
        }
      }
    );
    const entry = normalizePersistentAnalysisHistoryEntry(payload?.analysis);
    if (!entry) throw new Error("Le calcul n'a pas pu être ajouté à l'historique.");
    entry.outputDir = String(payload?.outputDir || "").trim() || null;
    entry.artifacts = Array.isArray(payload?.files) ? payload.files : [];
    entry.summary = payload?.summary || entry.summary;
    entry.logs = Array.isArray(payload?.logs) ? payload.logs : entry.logs;
    rememberAnalysisHistoryEntry(entry);
    appState.outputDir = entry.outputDir;
    const virtualFiles = entry.artifacts.map((artifact) =>
      createVirtualFileFromArtifact(artifact, entry.folderName || entry.jobId || entry.id)
    );
    await handleExportsFolderSelection(virtualFiles, "distance_intertextuelle");
    renderAnalysisSummary(entry.summary || null);
    closeDistanceLabbeDialog();
    setSidebarRuntimeStatus("Distance intertextuelle terminée.", "success");
    log("[info] Distance intertextuelle ajoutée à l'arborescence.");
  } catch (error) {
    setDistanceLabbeDialogStatus(error?.message || String(error), { isError: true });
    log(`[error] Distance intertextuelle impossible : ${error?.message || String(error)}`);
  } finally {
    if (runDistanceLabbeBtn) {
      runDistanceLabbeBtn.disabled = false;
      runDistanceLabbeBtn.textContent = "Calculer les distances";
    }
  }
}

async function saveCurrentSubcorpus() {
  const exportState = appState.termSegmentsExport;
  const content = buildSubcorpusContent(exportState?.segments || []);
  if (!content) {
    setTermSegmentsSaveStatus("Aucun segment n'est disponible pour construire le sous-corpus.", { isError: true });
    return;
  }

  const filename = String(exportState?.filename || "sous-corpus.txt").trim() || "sous-corpus.txt";
  const tauriInvoke = getTauriInvoke();

  try {
    if (buildSubcorpusBtn) {
      buildSubcorpusBtn.disabled = true;
      buildSubcorpusBtn.textContent = "Préparation...";
    }

    setTermSegmentsSaveStatus("Construction du sous-corpus en cours...");

    if (tauriInvoke) {
      const payload = await tauriInvoke("save_text_export", {
        content,
        filename
      });
      const savedPath = payload.savedPath || payload.filename;
      setTermSegmentsSaveStatus(`Sous-corpus enregistré : ${savedPath}`);
      log(`[info] Sous-corpus enregistré : ${savedPath}`);
      await revealInFileManager(savedPath);
      return;
    }

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setTermSegmentsSaveStatus(`Le navigateur a préparé ${filename}. Vérifie ton dossier Téléchargements.`);
  } catch (error) {
    const message = error?.message || String(error);
    setTermSegmentsSaveStatus(`Sous-corpus impossible à enregistrer : ${message}`, { isError: true });
    log(`[error] Construction du sous-corpus impossible : ${message}`);
  } finally {
    if (buildSubcorpusBtn) {
      buildSubcorpusBtn.disabled = !(appState.termSegmentsExport?.segments || []).length;
      buildSubcorpusBtn.textContent = "Construire un sous-corpus";
    }
  }
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",").pop() : "";
      if (!base64) {
        reject(new Error("Conversion base64 impossible."));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => {
      reject(reader.error || new Error("Lecture du blob impossible."));
    };
    reader.readAsDataURL(blob);
  });
}

async function buildChi2ChartPngBlob() {
  const svg = termSegmentsList?.querySelector(".chi2-comparison-chart");
  if (!(svg instanceof SVGElement)) {
    throw new Error("Le graphique χ² n'est pas disponible.");
  }

  const viewBox = svg.viewBox?.baseVal;
  const width = Math.max(400, Math.round(viewBox?.width || svg.clientWidth || 860));
  const height = Math.max(260, Math.round(viewBox?.height || svg.clientHeight || 360));
  const serializer = new XMLSerializer();
  const svgMarkup = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const image = await new Promise((resolve, reject) => {
      const nextImage = new Image();
      nextImage.onload = () => resolve(nextImage);
      nextImage.onerror = () => reject(new Error("Chargement du graphique impossible."));
      nextImage.src = svgUrl;
    });

    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas indisponible pour l'export PNG.");
    }

    context.fillStyle = "#fffaf7";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) {
          resolve(result);
          return;
        }
        reject(new Error("Création du PNG impossible."));
      }, "image/png");
    });

    return blob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function saveCurrentChi2Chart() {
  const chartState = appState.termChartExport;
  if (!chartState?.visible) {
    setTermSegmentsSaveStatus("Aucun graphique χ² n'est disponible à enregistrer.", { isError: true });
    return;
  }

  const filename = String(chartState.filename || "chi2-classes.png").trim() || "chi2-classes.png";
  const tauriInvoke = getTauriInvoke();

  try {
    if (saveChi2PngBtn) {
      saveChi2PngBtn.disabled = true;
      saveChi2PngBtn.textContent = "Préparation...";
    }

    setTermSegmentsSaveStatus("Préparation du graphique χ² en PNG...");
    const pngBlob = await buildChi2ChartPngBlob();

    if (tauriInvoke) {
      const base64Data = await blobToBase64(pngBlob);
      const payload = await tauriInvoke("save_png_export", {
        data: base64Data,
        filename
      });
      const savedPath = payload.savedPath || payload.filename;
      setTermSegmentsSaveStatus(`Graphique enregistré : ${savedPath}`);
      log(`[info] Graphique χ² enregistré : ${savedPath}`);
      await revealInFileManager(savedPath);
      return;
    }

    const url = URL.createObjectURL(pngBlob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setTermSegmentsSaveStatus(`Le navigateur a préparé ${filename}. Vérifie ton dossier Téléchargements.`);
  } catch (error) {
    const message = error?.message || String(error);
    setTermSegmentsSaveStatus(`Enregistrement du graphique impossible : ${message}`, { isError: true });
    log(`[error] Enregistrement du graphique χ² impossible : ${message}`);
  } finally {
    if (saveChi2PngBtn) {
      saveChi2PngBtn.disabled = !appState.termChartExport?.visible;
      saveChi2PngBtn.textContent = "Enregistrer en PNG";
    }
  }
}

function openTermResultDialog({ kicker, title, meta, contentNode, subcorpus = null }) {
  if (termSegmentsKicker) {
    termSegmentsKicker.textContent = kicker || "Résultat CHD";
  }

  if (termSegmentsTitle) {
    termSegmentsTitle.textContent = title || "Action CHD";
  }

  if (termSegmentsMeta) {
    termSegmentsMeta.textContent = meta || "";
  }

  if (termSegmentsList) {
    termSegmentsList.innerHTML = "";
    if (contentNode) {
      termSegmentsList.appendChild(contentNode);
    } else {
      termSegmentsList.appendChild(createEmptyState("Aucun résultat disponible."));
    }
  }

  if (subcorpus && typeof subcorpus === "object") {
    setTermSegmentsExportState({
      segments: subcorpus.segments || [],
      filename: subcorpus.filename || "",
      visible: true
    });
  } else {
    setTermSegmentsExportState();
  }

  setTermChartExportState();

  if (termSegmentsDialog && !termSegmentsDialog.open) {
    if (typeof termSegmentsDialog.showModal === "function") {
      termSegmentsDialog.showModal();
    } else if (typeof termSegmentsDialog.show === "function") {
      termSegmentsDialog.show();
    }
  }
}

function openJsdConcordancierDialog(modeComparaison, uniteDepart, uniteArrivee, term) {
  const mode = String(modeComparaison || "").trim();
  const depart = String(uniteDepart || "").trim();
  const arrivee = String(uniteArrivee || "").trim();
  const terme = String(term || "").trim();

  const concordanceRows = (appState.jsdConcordancierRows || []).filter(
    (row) =>
      row.Mode_comparaison === mode &&
      row.Unite_depart === depart &&
      row.Unite_arrivee === arrivee &&
      row.Terme === terme
  );

  const content = document.createElement("div");
  const groupedRows = new Map();
  const orderedUnits = [depart, arrivee].filter(Boolean);
  const exportSegments = [];

  concordanceRows.forEach((row) => {
    const unit = row.Unite || "Entretien";
    if (!groupedRows.has(unit)) {
      groupedRows.set(unit, []);
    }
    groupedRows.get(unit).push(row);
  });

  groupedRows.forEach((_segments, unit) => {
    if (!orderedUnits.includes(unit)) {
      orderedUnits.push(unit);
    }
  });

  if (!concordanceRows.length) {
    content.appendChild(
      createEmptyState("Aucun segment contenant ce terme n'a été retrouvé dans le concordancier JSD.")
    );
  } else {
    orderedUnits.forEach((unit) => {
      const rows = groupedRows.get(unit) || [];
      if (!rows.length) return;

      const sectionTitle = document.createElement("h4");
      sectionTitle.className = "result-table-section-title";
      sectionTitle.textContent = unit;
      content.appendChild(sectionTitle);

      rows.forEach((row) => {
        const sourceSegment = String(row.Segment_source || row.Segment || "").trim();
        const lexicalSegment = String(row.Segment_lexical || "").trim();
        if (sourceSegment) {
          exportSegments.push(sourceSegment);
        } else if (lexicalSegment) {
          exportSegments.push(lexicalSegment);
        }

        const paragraph = document.createElement("p");
        paragraph.className = "segment-popup-item";
        const renderedBlocks = [];

        if (sourceSegment) {
          renderedBlocks.push(highlightSegmentTerm(sourceSegment, formatJsdDisplayedTerm(terme, false)));
        }

        if (lexicalSegment && lexicalSegment !== sourceSegment) {
          renderedBlocks.push(
            `<span class="muted"><strong>Vue lexicale :</strong> ${highlightSegmentTerm(
              lexicalSegment,
              formatJsdDisplayedTerm(terme, true)
            )}</span>`
          );
        }

        paragraph.innerHTML = renderedBlocks.filter(Boolean).join("<br>");
        content.appendChild(paragraph);
      });
    });
  }

  const unitsCount = new Set(concordanceRows.map((row) => row.Unite).filter(Boolean)).size;
  const modeLabel = humanizeSuiviComparisonMode(mode);
  openTermResultDialog({
    kicker: "Concordancier JSD",
    title: `${terme} · ${depart} → ${arrivee}`,
    meta: concordanceRows.length
      ? `${modeLabel} · ${concordanceRows.length} segment(s) · ${unitsCount} entretien(s)`
      : `${modeLabel} · concordancier indisponible`,
    contentNode: content,
    subcorpus: concordanceRows.length
      ? {
          segments: exportSegments,
          filename: getJsdConcordancierFileName({
            term: terme,
            uniteDepart: depart,
            uniteArrivee: arrivee,
            modeComparaison: mode
          })
        }
      : null
  });
}

function humanizeSuiviComparisonMode(value) {
  const raw = String(value || "").trim();
  if (!raw) return "Comparaison";

  const normalized = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const compact = normalized.replace(/\s+/g, "");

  if (normalized === "premiere seance" || compact === "premiereseance") {
    return "Première séance";
  }
  if (normalized === "seance precedente" || compact === "seanceprecedente") {
    return "Séance précédente";
  }

  return raw.replaceAll("_", " ");
}

function formatSuiviGalleryTitle(path, prefix) {
  const cleaned = String(path || "")
    .replace(/^.*\//, "")
    .replace(/\.png$/i, "")
    .replace(new RegExp(`^${prefix}__`), "");

  if (!cleaned) return "";

  const parts = cleaned.split("__vers__");
  if (parts.length !== 2) {
    return cleaned.replaceAll("_", " ");
  }

  const [leftPart, uniteArriveeRaw] = parts;
  const leftChunks = leftPart.split("__");
  if (leftChunks.length !== 2) {
    return cleaned.replaceAll("_", " ");
  }

  const [modeRaw, uniteDepartRaw] = leftChunks;
  const mode = humanizeSuiviComparisonMode(modeRaw);
  const uniteDepart = uniteDepartRaw.replaceAll("_", " ");
  const uniteArrivee = uniteArriveeRaw.replaceAll("_", " ");
  return `${mode} · ${uniteDepart} → ${uniteArrivee}`;
}

function formatActionNumber(value, { digits = 3 } = {}) {
  const numeric = Number.parseFloat(value);
  if (!Number.isFinite(numeric)) return "N/A";
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(numeric);
}

function formatActionInteger(value) {
  const numeric = Number.parseFloat(value);
  if (!Number.isFinite(numeric)) return "N/A";
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(numeric);
}

function buildSegmentsContent(segments, term) {
  if (!Array.isArray(segments) || !segments.length) {
    return createEmptyState("Aucun segment trouvé.");
  }

  const fragment = document.createDocumentFragment();
  segments.forEach((segment) => {
    const paragraph = document.createElement("p");
    paragraph.className = "segment-popup-item";
    paragraph.innerHTML = highlightSegmentTerm(segment, term);
    fragment.appendChild(paragraph);
  });
  return fragment;
}

function buildSegmentsByClassesContent(classes, term) {
  if (!Array.isArray(classes) || !classes.length) {
    return createEmptyState("Aucun segment trouvé dans les classes.");
  }

  const wrapper = document.createElement("div");
  wrapper.className = "segments-popup-list";

  classes.forEach((entry) => {
    const section = document.createElement("section");
    section.className = "term-action-group";

    const heading = document.createElement("h3");
    heading.textContent = `Classe ${normalizeClassValue(entry.classLabel)}`;
    section.appendChild(heading);

    const meta = document.createElement("p");
    meta.className = "term-action-group-meta";
    meta.textContent = `${formatActionInteger(entry.count)} segment(s)`;
    section.appendChild(meta);

    section.appendChild(buildSegmentsContent(entry.segments || [], term));
    wrapper.appendChild(section);
  });

  return wrapper;
}

function formatChi2AxisTick(value) {
  const numeric = Number.parseFloat(value);
  if (!Number.isFinite(numeric)) return "";
  const abs = Math.abs(numeric);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits
  }).format(numeric);
}

function getNiceAxisStep(range, targetTicks = 6) {
  const safeRange = Math.max(1, Number.parseFloat(range) || 1);
  const roughStep = safeRange / Math.max(2, targetTicks);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;

  let multiplier = 10;
  if (normalized <= 1) multiplier = 1;
  else if (normalized <= 2) multiplier = 2;
  else if (normalized <= 5) multiplier = 5;

  return multiplier * magnitude;
}

function buildChi2Content(payload) {
  const classes = Array.isArray(payload?.classes) ? payload.classes : [];
  if (!classes.length) {
    return createEmptyState("Aucune valeur de χ² disponible pour cette forme.");
  }

  const wrapper = document.createElement("div");
  wrapper.className = "term-action-group";

  const chartWidth = 920;
  const chartHeight = 360;
  const values = classes.map((entry) => Number.parseFloat(entry?.chi2)).filter(Number.isFinite);
  const maxAbs = Math.max(1, ...values.map((value) => Math.abs(value)));
  const yMax = maxAbs * 1.12;
  const gridValues = [];
  const gridStep = getNiceAxisStep(yMax * 2, 6);
  for (let current = -Math.ceil(yMax / gridStep) * gridStep; current <= yMax + gridStep * 0.5; current += gridStep) {
    gridValues.push(current);
  }
  if (!gridValues.some((tick) => Math.abs(tick) < 1e-9)) {
    gridValues.push(0);
    gridValues.sort((left, right) => left - right);
  }

  const longestTickLabel = Math.max(...gridValues.map((tick) => formatChi2AxisTick(tick).length), 1);
  const margin = {
    top: 18,
    right: 28,
    bottom: 92,
    left: Math.max(76, 18 + longestTickLabel * 8)
  };
  const plotWidth = chartWidth - margin.left - margin.right;
  const plotHeight = chartHeight - margin.top - margin.bottom;
  const zeroY = margin.top + plotHeight * 0.5;
  const barSlot = plotWidth / Math.max(classes.length, 1);
  const barWidth = Math.min(60, Math.max(22, barSlot * 0.56));

  const yToPx = (value) => margin.top + ((yMax - value) / (2 * yMax)) * plotHeight;

  const svgParts = [
    `<svg viewBox="0 0 ${chartWidth} ${chartHeight}" class="chi2-comparison-chart" role="img" aria-label="χ² par classe pour la forme sélectionnée">`,
    `<rect x="0" y="0" width="${chartWidth}" height="${chartHeight}" fill="#fffaf7" rx="18" ry="18"></rect>`
  ];

  gridValues.forEach((tick) => {
    const y = yToPx(tick);
    const isZero = Math.abs(tick) < 1e-9;
    svgParts.push(
      `<line x1="${margin.left}" y1="${y}" x2="${chartWidth - margin.right}" y2="${y}" stroke="${isZero ? "#3b302c" : "#d9cfc8"}" stroke-width="${isZero ? 1.6 : 1}" stroke-dasharray="${isZero ? "" : "4 5"}"></line>`
    );
    svgParts.push(
      `<text x="${margin.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6f625b">${escapeHtml(formatChi2AxisTick(tick))}</text>`
    );
  });

  classes.forEach((entry, index) => {
    const value = Number.parseFloat(entry?.chi2);
    const safeValue = Number.isFinite(value) ? value : 0;
    const centerX = margin.left + index * barSlot + barSlot / 2;
    const y = yToPx(safeValue);
    const rectY = safeValue >= 0 ? y : zeroY;
    const rectHeight = Math.max(2, Math.abs(zeroY - y));
    const fill = entry?.isSelected ? "#c72318" : "#ef3b2d";
    const stroke = entry?.isSelected ? "#4b110d" : "#6b2019";
    const label = escapeHtml(`Classe ${normalizeClassValue(entry?.classLabel)}`);

    svgParts.push(
      `<rect x="${centerX - barWidth / 2}" y="${rectY}" width="${barWidth}" height="${rectHeight}" fill="${fill}" stroke="${stroke}" stroke-width="1.6" rx="2" ry="2"></rect>`
    );
    svgParts.push(
      `<text x="${centerX}" y="${chartHeight - 16}" text-anchor="end" transform="rotate(-65 ${centerX} ${chartHeight - 16})" font-size="11" fill="#2e2723">${label}</text>`
    );
  });

  svgParts.push(`</svg>`);

  const chart = document.createElement("div");
  chart.className = "chi2-comparison-chart-wrap";
  chart.innerHTML = svgParts.join("");
  wrapper.appendChild(chart);

  const selectedClassLabel = payload?.selectedClassLabel ? `Classe ${normalizeClassValue(payload.selectedClassLabel)}` : "Classe sélectionnée";
  const stats = [
    ["Classe", selectedClassLabel],
    ["χ²", formatActionNumber(payload?.selectedChi2)],
    ["p.value", formatActionNumber(payload?.selectedPValue, { digits: 6 })],
    ["Type", payload?.type || "N/A"]
  ];

  const grid = document.createElement("dl");
  grid.className = "term-stats-grid";

  stats.forEach(([label, value]) => {
    const card = document.createElement("div");
    card.className = "term-stat-card";

    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;

    card.append(dt, dd);
    grid.appendChild(card);
  });

  wrapper.appendChild(grid);
  return wrapper;
}

// Les codes proviennent du lexique et non d'une analyse syntaxique en contexte.
function formaterCategorieFormeAssociee(valeur) {
  const code = String(valeur ?? "").trim().toUpperCase();
  if (!code) return "Non renseignée";
  const libelles = {
    NOM: "Nom",
    VER: "Verbe",
    VER_SUP: "Verbe (supplémentaire)",
    ADJ: "Adjectif",
    ADV: "Adverbe",
    AUX: "Auxiliaire",
    DET: "Déterminant",
    PRO: "Pronom",
    PRON: "Pronom",
    PRE: "Préposition",
    PREP: "Préposition",
    CON: "Conjonction",
    CONJ: "Conjonction",
    NUM: "Numéral",
    ONO: "Onomatopée",
    INT: "Interjection",
    NR: "Non reconnue",
    AUTRE_FORME: "Non reconnue"
  };
  if (libelles[code]) return libelles[code];
  const categorieGenerale = code.split("_")[0];
  return libelles[categorieGenerale]
    ? `${libelles[categorieGenerale]} (${code})`
    : code;
}

function construireTableauFormesAssociees(payload) {
  const conteneur = document.createElement("div");
  const tableau = document.createElement("table");
  tableau.className = "results-table";
  const entete = document.createElement("thead");
  const ligneEntete = document.createElement("tr");
  ["Forme avant lemmatisation", "Catégorie grammaticale", "Occurrences dans la classe", "Occurrences dans les classes"].forEach((libelle) => {
    const cellule = document.createElement("th");
    cellule.textContent = libelle;
    ligneEntete.appendChild(cellule);
  });
  entete.appendChild(ligneEntete);
  tableau.appendChild(entete);
  const corps = document.createElement("tbody");
  (Array.isArray(payload?.formes) ? payload.formes : []).forEach((entree) => {
    const ligne = document.createElement("tr");
    [entree.forme, formaterCategorieFormeAssociee(entree.categorie), entree.classe, entree.total].forEach((valeur) => {
      const cellule = document.createElement("td");
      cellule.textContent = typeof valeur === "number"
        ? new Intl.NumberFormat("fr-FR").format(valeur)
        : String(valeur ?? "");
      ligne.appendChild(cellule);
    });
    corps.appendChild(ligne);
  });
  const total = document.createElement("tr");
  ["Total", "", payload?.totalClasse ?? 0, payload?.totalClasses ?? 0].forEach((valeur) => {
    const cellule = document.createElement("td");
    const fort = document.createElement("strong");
    fort.textContent = typeof valeur === "number"
      ? new Intl.NumberFormat("fr-FR").format(valeur)
      : String(valeur);
    cellule.appendChild(fort);
    total.appendChild(cellule);
  });
  corps.appendChild(total);
  tableau.appendChild(corps);
  conteneur.appendChild(tableau);
  const explication = document.createElement("p");
  explication.className = "field-help";
  explication.textContent = "La catégorie provient du dictionnaire lexical ; une forme ambiguë peut avoir un autre emploi grammatical selon le contexte.";
  conteneur.appendChild(explication);
  return conteneur;
}

// Afficher les énoncés observés sans modifier les données lexicales de la CHD.
// La recherche a déjà été effectuée dans la version analysée côté R.
function construireVueSegmentsChd({ classes, terme, formesAssociees, texteAvantLemmatisation, nomExport }) {
  const conteneur = document.createElement("div");
  conteneur.className = "segments-popup-list";
  const listes = Array.isArray(classes) ? classes : [];
  const formes = Array.isArray(formesAssociees) ? formesAssociees : [terme];
  const termesSurlignage = [...new Set(formes.map((forme) => String(forme || "").trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
  const expression = termesSurlignage.length
    ? new RegExp(
        "(?<![\\p{L}\\p{N}_])(" + termesSurlignage.map(escapeRegex).join("|") + ")(?![\\p{L}\\p{N}_])",
        "giu"
      )
    : null;
  let mode = "original";
  let colorationClassesActive = false;

  // Palette officielle des classes CHD, identique au dendrogramme R.
  const paletteClassesChd = [
    "#f1261c", "#64f041", "#66d8dd", "#6d24e8",
    "#1225f5", "#6f6f6f", "#ff9800", "#8bc34a"
  ];
  function couleurClasseChd(numeroClasse) {
    const numero = Number.parseInt(String(numeroClasse ?? "").match(/\d+/)?.[0] || "", 10);
    if (!Number.isInteger(numero) || numero < 1) return null;
    return paletteClassesChd[(numero - 1) % paletteClassesChd.length];
  }

  // Le surlignage utilise des nœuds texte afin de ne jamais interpréter
  // comme du HTML le contenu du corpus importé.
  function ajouterTexteSurligne(paragraphe, texte, motif) {
    const contenu = String(texte || "");
    if (!motif) {
      paragraphe.textContent = contenu;
      return;
    }
    motif.lastIndex = 0;
    let debut = 0;
    for (const resultat of contenu.matchAll(motif)) {
      const position = resultat.index;
      if (position < debut) continue;
      paragraphe.appendChild(document.createTextNode(contenu.slice(debut, position)));
      const marqueur = document.createElement("mark");
      marqueur.textContent = resultat[0];
      paragraphe.appendChild(marqueur);
      debut = position + resultat[0].length;
    }
    paragraphe.appendChild(document.createTextNode(contenu.slice(debut)));
  }

  const zoneSegments = document.createElement("div");
  zoneSegments.className = "segments-popup-list";
  const nombreSegments = listes.reduce(
    (total, entree) => total + (Array.isArray(entree?.segments) ? entree.segments.length : 0), 0
  );
  if (!nombreSegments) {
    conteneur.appendChild(createEmptyState("Aucun segment trouvé."));
    return conteneur;
  }

  const nomFichier = String(nomExport || "segments_chd.txt");
  function mettreAJourExport() {
    const segmentsExportes = listes.flatMap((classe) => {
      const elements = Array.isArray(classe?.segments) ? classe.segments : [];
      const details = Array.isArray(classe?.details) ? classe.details : [];
      return elements.map((texte, i) => mode === "analyse"
        ? String(details[i]?.texteAnalyse || texte)
        : String(texte));
    });
    const suffixe = mode === "analyse" ? "_lemmatise" : "";
    const fichier = suffixe ? nomFichier.replace(/\.txt$/i, suffixe + ".txt") : nomFichier;
    setTermSegmentsExportState({ visible: true, filename: fichier, segments: segmentsExportes });
  }

  function afficherSegments() {
    zoneSegments.replaceChildren();
    listes.forEach((entree, indiceClasse) => {
      const section = document.createElement("section");
      section.className = "term-action-group";
      if (listes.length > 1 || indiceClasse > 0) {
        const titre = document.createElement("h3");
        titre.textContent = "Classe " + normalizeClassValue(entree.classLabel);
        section.appendChild(titre);
        const description = document.createElement("p");
        description.className = "term-action-group-meta";
        description.textContent = formatActionInteger(entree.count) + " segment(s)";
        section.appendChild(description);
      }

      const segments = Array.isArray(entree?.segments) ? entree.segments : [];
      const details = Array.isArray(entree?.details) ? entree.details : [];
      segments.forEach((texte, indice) => {
        const paragraphe = document.createElement("p");
        paragraphe.className = "segment-popup-item";
        if (colorationClassesActive) {
          const couleur = couleurClasseChd(entree.classLabel);
          if (couleur) paragraphe.style.color = couleur;
        }
        const detail = details[indice] || {};
        const contenu = mode === "analyse" ? detail.texteAnalyse || texte : texte;
        ajouterTexteSurligne(paragraphe, contenu, mode === "analyse" ? new RegExp(
          "(?<![\\p{L}\\p{N}_])(" + escapeRegex(terme) + ")(?![\\p{L}\\p{N}_])", "giu"
        ) : expression);
        if (detail.sourceDocument || detail.id) {
          paragraphe.title = [detail.sourceDocument, detail.id].filter(Boolean).join(" · ");
        }
        section.appendChild(paragraphe);
      });
      zoneSegments.appendChild(section);
    });
  }

  // Bouton visible dans la boîte « Segments dans les classes ».
  // La bascule modifie seulement la présentation, pas le corpus ni l'export.
  const barreCouleurs = document.createElement("div");
  barreCouleurs.className = "term-action-display-modes";
  const boutonCouleurs = document.createElement("button");
  boutonCouleurs.type = "button";
  boutonCouleurs.className = "term-action-display-button";
  boutonCouleurs.textContent = "Mettre le texte en couleurs des classes";
  boutonCouleurs.setAttribute("aria-pressed", "false");
  boutonCouleurs.addEventListener("click", () => {
    colorationClassesActive = !colorationClassesActive;
    boutonCouleurs.setAttribute("aria-pressed", String(colorationClassesActive));
    boutonCouleurs.textContent = colorationClassesActive
      ? "Retirer les couleurs des classes"
      : "Mettre le texte en couleurs des classes";
    afficherSegments();
  });
  barreCouleurs.appendChild(boutonCouleurs);
  conteneur.appendChild(barreCouleurs);

  if (texteAvantLemmatisation) {
    const barre = document.createElement("div");
    barre.className = "term-action-display-modes";
    const boutons = [
      { id: "original", titre: "Avant lemmatisation" },
      { id: "analyse", titre: "Texte lemmatisé" }
    ];
    const controles = [];
    boutons.forEach(({ id, titre }) => {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "term-action-display-button";
      bouton.textContent = titre;
      bouton.addEventListener("click", () => {
        mode = id;
        controles.forEach(({ id: valeur, bouton: autre }) =>
          autre.setAttribute("aria-pressed", String(valeur === mode)));
        afficherSegments();
        mettreAJourExport();
      });
      controles.push({ id, bouton });
      barre.appendChild(bouton);
    });
    controles.forEach(({ id, bouton }) =>
      bouton.setAttribute("aria-pressed", String(id === mode)));
    conteneur.appendChild(barre);
    const note = document.createElement("p");
    note.className = "field-help";
    note.textContent = "La vue avant lemmatisation conserve les conjugaisons, mais le nettoyage initial peut avoir modifié la ponctuation. Le fichier corpus_original_importe.txt conserve le texte source sans transformation.";
    conteneur.appendChild(note);
  } else {
    const note = document.createElement("p");
    note.className = "field-help";
    note.textContent = "Cette analyse antérieure ne conserve pas les segments avant lemmatisation. Une nouvelle CHD permettra de les afficher.";
    conteneur.appendChild(note);
  }
  afficherSegments();
  conteneur.appendChild(zoneSegments);
  return conteneur;
}

function renderChdActionResult(result) {
  const action = String(result?.action || "");
  const term = String(result?.term || "").trim();
  const title = result?.title || "Action CHD";
  const meta = result?.meta || "";

  if (action === "formes-associees") {
    openTermResultDialog({
      kicker: "Formes associées",
      title,
      meta,
      contentNode: construireTableauFormesAssociees(result.payload || {})
    });
    return;
  }

  if (action === "chi2-class") {
    openTermResultDialog({
      kicker: "χ² par classe",
      title,
      meta,
      contentNode: buildChi2Content(result.payload || {})
    });
    setTermChartExportState({
      visible: true,
      filename: getChi2ChartFileName(term)
    });
    return;
  }

  if (action === "segments-all-classes") {
    const classes = result?.payload?.classes || [];
    const segments = classes.flatMap((entry) =>
      Array.isArray(entry?.segments) ? entry.segments.map((segment) => String(segment || "")) : []
    );
    const filename = getSubcorpusFileName({ term, scope: "classes" });
    openTermResultDialog({
      kicker: "Segments dans les classes",
      title,
      meta,
      contentNode: construireVueSegmentsChd({
        classes,
        terme: term,
        formesAssociees: result?.payload?.formesAssociees,
        texteAvantLemmatisation: result?.payload?.texteAvantLemmatisation,
        nomExport: filename
      }),
      subcorpus: { segments, filename }
    });
    return;
  }

  const segments = Array.isArray(result?.payload?.segments) ? result.payload.segments : [];
  const filename = getSubcorpusFileName({
    term,
    classLabel: result?.payload?.classLabel || result?.classLabel || "",
    scope: "classe"
  });
  openTermResultDialog({
    kicker: "Segments trouvés",
    title,
    meta,
    contentNode: construireVueSegmentsChd({
      classes: [{
        classLabel: result?.payload?.classLabel || result?.classLabel || "",
        count: result?.payload?.count || segments.length,
        segments,
        details: result?.payload?.details || []
      }],
      terme: term,
      formesAssociees: result?.payload?.formesAssociees,
      texteAvantLemmatisation: result?.payload?.texteAvantLemmatisation,
      nomExport: filename
    }),
    subcorpus: { segments, filename }
  });
}

function closeChdTermContextMenu() {
  appState.chdContextMenu = null;
  if (!chdTermContextMenu) return;
  chdTermContextMenu.hidden = true;
  chdTermContextMenu.style.left = "";
  chdTermContextMenu.style.top = "";
  chdTermContextMenu.style.visibility = "";
}

function openChdTermContextMenu({ event, term, classLabel }) {
  if (!chdTermContextMenu) return;

  event.preventDefault();
  event.stopPropagation();

  const normalizedClass = normalizeClassValue(classLabel);
  const normalizedTerm = String(term || "").trim();
  if (!normalizedTerm) return;

  appState.chdContextMenu = {
    term: normalizedTerm,
    classLabel: normalizedClass
  };

  chdTermContextMenu.hidden = false;
  chdTermContextMenu.style.left = "0px";
  chdTermContextMenu.style.top = "0px";
  chdTermContextMenu.style.visibility = "hidden";

  const menuRect = chdTermContextMenu.getBoundingClientRect();
  const left = Math.max(10, Math.min(event.clientX, window.innerWidth - menuRect.width - 10));
  const top = Math.max(10, Math.min(event.clientY, window.innerHeight - menuRect.height - 10));

  chdTermContextMenu.style.left = `${left}px`;
  chdTermContextMenu.style.top = `${top}px`;
  chdTermContextMenu.style.visibility = "visible";
}

// Ouvrir la fenêtre avant le travail sur le corpus pour rendre l'attente visible.
function afficherAttenteActionChd(action, selection) {
  const rechercheSegments = action === "segments-class" || action === "segments-all-classes";
  const rechercheFormes = action === "formes-associees";
  const forme = String(selection?.term || "").trim();
  const classe = normalizeClassValue(selection?.classLabel || "");

  if (termSegmentsKicker) {
    termSegmentsKicker.textContent = rechercheFormes ? "Formes associées" : (rechercheSegments ? "Recherche de segments" : "Calcul CHD");
  }
  if (termSegmentsTitle) {
    termSegmentsTitle.textContent = rechercheFormes ? `Formes associées — ${forme}` : action === "segments-all-classes"
      ? `Forme : ${forme} — toutes les classes`
      : `Classe ${classe} — forme : ${forme}`;
  }
  if (termSegmentsMeta) {
    termSegmentsMeta.textContent = "Recherche en cours…";
  }

  setTermSegmentsExportState();
  setTermChartExportState();
  termSegmentsList?.replaceChildren();

  if (termSegmentsLoadingLabel) {
    termSegmentsLoadingLabel.textContent = rechercheFormes ? "Chargement des formes associées…" : rechercheSegments
      ? "Chargement des segments…"
      : "Chargement des résultats…";
  }
  if (termSegmentsLoading) termSegmentsLoading.hidden = false;

  if (termSegmentsDialog && !termSegmentsDialog.open) {
    if (typeof termSegmentsDialog.showModal === "function") {
      termSegmentsDialog.showModal();
    } else if (typeof termSegmentsDialog.show === "function") {
      termSegmentsDialog.show();
    }
  }
}

function masquerAttenteActionChd() {
  if (termSegmentsLoading) termSegmentsLoading.hidden = true;
}

async function invokeChdAction(action) {
  const current = appState.chdContextMenu;
  closeChdTermContextMenu();

  if (!current?.term || !appState.outputDir) {
    log("[error] Action CHD impossible : aucune forme ou aucun dossier d'exports disponible.");
    return;
  }

  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    log("[error] Les actions CHD au clic droit sont disponibles uniquement dans l'application Tauri.");
    return;
  }

  const identifiantRequete = ++identifiantRequeteActionChd;
  afficherAttenteActionChd(action, current);

  try {
    log(`[info] Action CHD : ${action} pour la forme ${current.term}.`);
    const result = await tauriInvoke("run_chd_action", {
      outputDir: appState.outputDir,
      action,
      term: current.term,
      classLabel: current.classLabel
    });

    // Ne jamais afficher une réponse devenue obsolète après fermeture ou nouveau clic.
    if (identifiantRequete !== identifiantRequeteActionChd || !termSegmentsDialog?.open) return;

    if (Array.isArray(result?.logs)) {
      result.logs.forEach((line) => {
        if (line) log(`[info] ${line}`);
      });
    }
    renderChdActionResult(result);
    masquerAttenteActionChd();
  } catch (error) {
    if (identifiantRequete !== identifiantRequeteActionChd || !termSegmentsDialog?.open) return;
    masquerAttenteActionChd();
    const messageErreur = String(error?.message || error || "Erreur inconnue").trim();
    if (termSegmentsMeta) termSegmentsMeta.textContent = `Impossible de charger les résultats : ${messageErreur}`;
    termSegmentsList?.replaceChildren(
      createEmptyState(`Erreur de chargement : ${error?.message || String(error)}`)
    );
    log(`[error] Action CHD impossible : ${error?.message || String(error)}`);
  }
}

function createEmbeddedFrame(htmlText, className = "embedded-frame") {
  const iframe = document.createElement("iframe");
  iframe.className = className;
  iframe.srcdoc = htmlText;
  return iframe;
}

function getConcordancierInjectedStyle() {
  return `
<style>
  h1, h2, h3 {
    line-height: 1.08 !important;
    letter-spacing: 0;
  }
  h1 {
    font-size: 1rem !important;
    margin: 0 0 0.18rem !important;
  }
  h2 {
    font-size: 0.9rem !important;
    margin: 0 0 0.14rem !important;
  }
  h3 {
    font-size: 0.78rem !important;
    margin: 0 0 0.3rem !important;
    font-weight: 500 !important;
  }
  h2.classe-heading,
  .classe-heading {
    font-size: 1.8rem !important;
    line-height: 1.02 !important;
    color: #b42318 !important;
    font-weight: 700 !important;
    margin: 0 0 0.42rem !important;
  }
</style>`;
}

function buildConcordancierHtmlDocument(headHtml, bodyHtml) {
  return `<!DOCTYPE html><html><head>${headHtml || ""}${getConcordancierInjectedStyle()}</head><body>${bodyHtml || ""}</body></html>`;
}

function renderConcordancierFrame(container, htmlText, emptyMessage) {
  if (!clearContainer(container)) {
    return;
  }

  if (!htmlText) {
    setContainerEmptyState(container, emptyMessage);
    return;
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlText, "text/html");
    const classBlocks = Array.from(doc.querySelectorAll(".classe-bloc"));

    if (!classBlocks.length) {
      container.appendChild(createEmbeddedFrame(buildConcordancierHtmlDocument(doc.head?.innerHTML || "", doc.body?.innerHTML || htmlText)));
      return;
    }

    // Reprendre strictement la palette des classes utilisée pour la CHD R.
    const couleursClassesChd = [
      "#f1261c", "#64f041", "#66d8dd", "#6d24e8",
      "#1225f5", "#6f6f6f", "#ff9800", "#8bc34a"
    ];
    let texteEnCouleurs = false;
    const cadresClasses = [];

    const couleurPourClasse = (classe) => {
      const numero = Number.parseInt(String(classe), 10);
      return couleursClassesChd[(Number.isInteger(numero) && numero > 0 ? numero - 1 : 0) % couleursClassesChd.length];
    };

    const bodyChildren = Array.from(doc.body?.children || []);
    const firstBlock = classBlocks[0];
    const commonHeaderHtml = bodyChildren
      .slice(0, Math.max(0, bodyChildren.indexOf(firstBlock)))
      .map((node) => node.outerHTML)
      .join("");

    const tabs = document.createElement("div");
    tabs.className = "concordancier-class-tabs";

    const panneaux = document.createElement("div");
    panneaux.className = "concordancier-class-panels";

    const creerDocumentClasse = (blocHtml, couleur) => {
      // Ne pas modifier le surlignage des formes ni les textes d'origine.
      const styleColoration = texteEnCouleurs
        ? `<style>p.segment{color:${couleur} !important;}p.segment span.highlight{color:inherit !important;}</style>`
        : "";
      return buildConcordancierHtmlDocument(
        `${doc.head?.innerHTML || ""}${styleColoration}`,
        `${commonHeaderHtml}${blocHtml}`
      );
    };

    const boutonCouleurs = document.createElement("button");
    boutonCouleurs.type = "button";
    boutonCouleurs.className = "secondary-button";
    boutonCouleurs.textContent = "Mettre le texte en couleurs des classes";
    boutonCouleurs.setAttribute("aria-pressed", "false");
    boutonCouleurs.addEventListener("click", () => {
      texteEnCouleurs = !texteEnCouleurs;
      boutonCouleurs.setAttribute("aria-pressed", String(texteEnCouleurs));
      boutonCouleurs.textContent = texteEnCouleurs
        ? "Retirer les couleurs des classes"
        : "Mettre le texte en couleurs des classes";
      cadresClasses.forEach(({ cadre, blocHtml, couleur }) => {
        cadre.srcdoc = creerDocumentClasse(blocHtml, couleur);
      });
    });

    const barreOutils = document.createElement("div");
    barreOutils.className = "concordancier-class-toolbar";
    barreOutils.style.marginBottom = "0.75rem";
    barreOutils.appendChild(boutonCouleurs);

    const activerOngletClasse = (indiceActif) => {
      tabs.querySelectorAll(".concordancier-class-tab").forEach((button, index) => {
        button.classList.toggle("is-active", index === indiceActif);
      });
      panneaux.querySelectorAll(".concordancier-class-panel").forEach((panel, index) => {
        panel.hidden = index !== indiceActif;
        panel.classList.toggle("is-active", index === indiceActif);
      });
    };

    classBlocks.forEach((block, index) => {
      const heading = block.querySelector(".classe-heading, h2");
      const classLabel = String(heading?.textContent || `Classe ${index + 1}`).trim();
      const numeroClasse = classLabel.match(/\bclasse\s*(\d+)\b/i)?.[1] || String(index + 1);
      const couleur = couleurPourClasse(numeroClasse);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "secondary-button concordancier-class-tab";
      button.textContent = `Concor ${classLabel}`;
      button.addEventListener("click", () => activerOngletClasse(index));
      tabs.appendChild(button);

      const panel = document.createElement("div");
      panel.className = "concordancier-class-panel";
      panel.hidden = index !== 0;
      const blocHtml = block.outerHTML;
      const cadre = createEmbeddedFrame(
        creerDocumentClasse(blocHtml, couleur),
        "embedded-frame embedded-frame--concordancier"
      );
      cadresClasses.push({ cadre, blocHtml, couleur });
      panel.appendChild(cadre);
      panneaux.appendChild(panel);
    });

    container.appendChild(barreOutils);
    container.appendChild(tabs);
    container.appendChild(panneaux);
    activerOngletClasse(0);
  } catch (error) {
    log(`[error] Découpage du concordancier par classe impossible : ${error?.message || String(error)}`);
    container.appendChild(createEmbeddedFrame(`${getConcordancierInjectedStyle()}${htmlText}`));
  }
}

function renderHtmlFrame(container, htmlText, emptyMessage) {
  if (container === resultContainers.chdConcordancier) {
    renderConcordancierFrame(container, htmlText, emptyMessage);
    return;
  }

  if (!clearContainer(container)) {
    return;
  }

  if (!htmlText) {
    setContainerEmptyState(container, emptyMessage);
    return;
  }

  const iframe = createEmbeddedFrame(htmlText);
  container.appendChild(iframe);
  if (container === resultContainers.simiGraph) {
    applySimiZoom();
  }
}

function destroyActiveSimiCytoscape() {
  const cytoscapeDestroyed = typeof activeSimiCytoscape?.destroyed === "function"
    ? activeSimiCytoscape.destroyed()
    : false;
  if (activeSimiCytoscape && typeof activeSimiCytoscape.destroy === "function" && !cytoscapeDestroyed) {
    activeSimiCytoscape.destroy();
  }
  activeSimiCytoscape = null;
  if (activeSimiCytoscapeCommunautes) {
    activeSimiCytoscapeCommunautes.detruire();
    activeSimiCytoscapeCommunautes = null;
  }
}

async function loadSimiCytoscapeRuntime() {
  if (!simiCytoscapeRuntimePromise) {
    simiCytoscapeRuntimePromise = (async () => {
      const [cytoscapeModule, fcoseModule, bubbleSetsModule] = await Promise.all([
        import(CYTOSCAPE_ESM_URL),
        import(CYTOSCAPE_FCOSE_ESM_URL),
        import(CYTOSCAPE_BUBBLESETS_ESM_URL).catch((error) => ({ __loadError: error }))
      ]);

      const cytoscapeFactory = cytoscapeModule.default || cytoscapeModule.cytoscape || cytoscapeModule;
      const fcoseExtension = fcoseModule.default || fcoseModule;
      if (typeof cytoscapeFactory !== "function") {
        throw new Error("Cytoscape.js n'a pas pu être chargé.");
      }
      if (typeof fcoseExtension === "function" && typeof cytoscapeFactory.use === "function") {
        cytoscapeFactory.use(fcoseExtension);
      }

      let bubbleSetsAvailable = false;
      if (!bubbleSetsModule.__loadError) {
        const bubbleSetsExtension =
          bubbleSetsModule.default ||
          bubbleSetsModule.cytoscapeBubblesets ||
          bubbleSetsModule.cytoscapeBubbleSets ||
          bubbleSetsModule;
        if (typeof bubbleSetsExtension === "function" && typeof cytoscapeFactory.use === "function") {
          try {
            cytoscapeFactory.use(bubbleSetsExtension);
            bubbleSetsAvailable = true;
          } catch (error) {
            console.warn("Extension cytoscape-bubblesets indisponible", error);
          }
        }
      }

      return { cytoscape: cytoscapeFactory, bubbleSetsAvailable };
    })();
  }

  return simiCytoscapeRuntimePromise;
}

function buildSimiCytoscapeElements(payload) {
  const nodes = Array.isArray(payload?.nodes) ? payload.nodes : [];
  const edges = Array.isArray(payload?.edges) ? payload.edges : [];

  return [
    ...nodes.map((node) => ({
      data: {
        id: String(node.id || node.label || ""),
        label: String(node.label || node.id || ""),
        frequency: Number(node.frequency) || 0,
        size: Math.max(24, Math.min(92, Number(node.size) || 42)),
        group: String(node.group || "communaute_1"),
        color: String(node.color || "#2C7FB8")
      },
      position: {
        x: Number.isFinite(Number(node.x)) ? Number(node.x) : 0,
        y: Number.isFinite(Number(node.y)) ? Number(node.y) : 0
      }
    })),
    ...edges.map((edge, index) => ({
      data: {
        id: String(edge.id || `e${index + 1}`),
        source: String(edge.source || edge.from || ""),
        target: String(edge.target || edge.to || ""),
        weight: Number(edge.weight) || 0,
        width: Math.max(1, Math.min(12, Number(edge.width) || 1.6)),
        label: String(edge.label || "")
      }
    }))
  ];
}

function renderSimiBubbleSets(cy, payload, statusElement) {
  const halos = Array.isArray(payload?.halos) ? payload.halos : [];
  if (!halos.length || typeof cy?.bubbleSets !== "function") {
    return false;
  }

  const bubbleSets = cy.bubbleSets();
  let drawn = 0;
  halos.forEach((halo) => {
    const haloNodes = Array.isArray(halo.nodes) ? halo.nodes : [];
    let nodeCollection = cy.collection();
    haloNodes.forEach((nodeId) => {
      const match = cy.$id(String(nodeId));
      if (match.length) {
        nodeCollection = nodeCollection.union(match);
      }
    });
    if (!nodeCollection.length) return;

    const edgeCollection = nodeCollection.edgesWith(nodeCollection);
    const avoidNodes = cy.nodes().not(nodeCollection);
    try {
      bubbleSets.addPath(nodeCollection, edgeCollection, avoidNodes, {
        style: {
          fill: String(halo.fill || "rgba(44,127,184,0.18)"),
          stroke: String(halo.stroke || halo.color || "rgba(44,127,184,0.72)"),
          strokeWidth: 1.8,
          opacity: 0.96
        }
      });
      drawn += 1;
    } catch (error) {
      log(`[error] Halo Cytoscape indisponible (${halo.label || halo.id || "communauté"}): ${error?.message || String(error)}`);
    }
  });

  if (drawn > 0 && statusElement) {
    statusElement.textContent = `${statusElement.textContent} Halos communautaires BubbleSets actifs.`;
  }
  return drawn > 0;
}

async function renderCytoscapeSimilitudeGraph(stage, statusElement, graphJsonFile) {
  const payload = JSON.parse(await graphJsonFile.text());
  if (payload?.success === false || payload?.error) {
    const errorMessage = payload?.error
      ? `Export JSON Cytoscape indisponible : ${payload.error}`
      : "Export JSON Cytoscape indisponible.";
    stage.appendChild(createDiagnosticState(errorMessage));
    statusElement.textContent = "Le PNG statique reste disponible. Vérifiez les logs de l'analyse.";
    log(`[error] ${errorMessage}`);
    return;
  }

  const nodes = Array.isArray(payload?.nodes) ? payload.nodes : [];
  const edges = Array.isArray(payload?.edges) ? payload.edges : [];
  if (!nodes.length) {
    stage.appendChild(createEmptyState("Le JSON de similitudes ne contient aucun nœud."));
    return;
  }

  const { cytoscape } = await loadSimiCytoscapeRuntime();
  const layoutSpacing = Math.min(3, Math.max(0.8, Number(payload?.meta?.layout_spacing) || 1.7));
  const elements = buildSimiCytoscapeElements(payload);

  activeSimiCytoscape = cytoscape({
    container: stage,
    elements,
    wheelSensitivity: 0.16,
    minZoom: 0.08,
    maxZoom: 5,
    style: [
      {
        selector: "node",
        style: {
          "background-color": "data(color)",
          "border-color": "#1f4f7a",
          "border-width": 1.4,
          "color": "#1f2937",
          "font-size": "mapData(size, 24, 92, 12, 25)",
          "font-weight": 700,
          "height": "data(size)",
          "label": "data(label)",
          "overlay-padding": 6,
          "text-background-color": "#ffffff",
          "text-background-opacity": 0.76,
          "text-background-padding": 3,
          "text-halign": "center",
          "text-max-width": 130,
          "text-valign": "center",
          "text-wrap": "wrap",
          "width": "data(size)"
        }
      },
      {
        selector: "edge",
        style: {
          "color": "#334155",
          "curve-style": "straight",
          "font-size": 11,
          "label": "data(label)",
          "line-color": "#46515d",
          "opacity": 0.82,
          "text-background-color": "#ffffff",
          "text-background-opacity": 0.82,
          "text-background-padding": 2,
          "width": "data(width)"
        }
      },
      {
        selector: "node:selected",
        style: {
          "border-color": "#a32121",
          "border-width": 3
        }
      },
      {
        selector: "edge:selected",
        style: {
          "line-color": "#a32121",
          "opacity": 1
        }
      }
    ],
    layout: { name: "preset", fit: true, padding: 64 }
  });

  statusElement.textContent = `${nodes.length} nœud(s), ${edges.length} arête(s). Les nœuds sont déplaçables ; molette ou boutons pour zoomer.`;

  const layout = activeSimiCytoscape.layout({
    name: "fcose",
    quality: "default",
    animate: "end",
    animationDuration: 650,
    randomize: false,
    nodeDimensionsIncludeLabels: true,
    nodeRepulsion: 9000 * layoutSpacing,
    idealEdgeLength: 135 * layoutSpacing,
    edgeElasticity: 0.16,
    gravity: 0.22,
    numIter: 2500,
    fit: true,
    padding: 72
  });

  layout.one("layoutstop", () => {
    activeSimiCytoscape.fit(undefined, 64);
    window.requestAnimationFrame(() => {
      const hasHalos = renderSimiBubbleSets(activeSimiCytoscape, payload, statusElement);
      if (!hasHalos && Array.isArray(payload?.halos) && payload.halos.length) {
        statusElement.textContent = `${statusElement.textContent} Halos demandés, mais extension BubbleSets indisponible côté navigateur.`;
      }
      applySimiZoom();
    });
  });

  layout.run();
}

// Capturer l'état courant d'un graphe Cytoscape, après déplacement des nœuds.
// La copie porte sur la vue affichée et ne modifie pas les positions du réseau.
function obtenirGrapheCytoscapeActif(graphe, nom) {
  if (!graphe || typeof graphe.destroyed !== "function" || graphe.destroyed()) {
    throw new Error("Le graphique " + nom + " n'est pas encore disponible.");
  }
  return graphe;
}

// Convertir un Blob PNG/SVG en image pour une composition sur canevas.
async function chargerImagePourCopie(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Impossible de décoder le graphique à copier."));
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Le troisième graphe place les halos dans un SVG sous le canevas Cytoscape.
// Réunir les deux couches, sans modifier la géométrie des nœuds ou des liens.
async function capturerGrapheSimilitudeInteractif(graphe, coucheHalos = null) {
  const cy = obtenirGrapheCytoscapeActif(graphe, "de similitude");
  if (typeof cy.png !== "function") {
    throw new Error("L'export PNG de Cytoscape est indisponible.");
  }

  const pngReseau = cy.png({
    output: "blob",
    full: false,
    scale: 2,
    ...(coucheHalos ? {} : { bg: "#ffffff" })
  });
  const imageReseau = await chargerImagePourCopie(pngReseau);

  if (!(coucheHalos instanceof SVGElement)) {
    return pngReseau;
  }

  const cadre = coucheHalos.getBoundingClientRect();
  if (cadre.width <= 0 || cadre.height <= 0) {
    throw new Error("La zone des halos n'est pas visible.");
  }
  const copie = coucheHalos.cloneNode(true);
  copie.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copie.setAttribute("width", String(cadre.width));
  copie.setAttribute("height", String(cadre.height));
  copie.setAttribute("viewBox", "0 0 " + cadre.width + " " + cadre.height);
  const svg = new Blob([new XMLSerializer().serializeToString(copie)], {
    type: "image/svg+xml;charset=utf-8"
  });
  const imageHalos = await chargerImagePourCopie(svg);

  const canevas = document.createElement("canvas");
  canevas.width = imageReseau.naturalWidth;
  canevas.height = imageReseau.naturalHeight;
  const contexte = canevas.getContext("2d");
  if (!contexte) throw new Error("Canevas de copie non disponible.");
  contexte.fillStyle = "#ffffff";
  contexte.fillRect(0, 0, canevas.width, canevas.height);
  contexte.drawImage(imageHalos, 0, 0, canevas.width, canevas.height);
  contexte.drawImage(imageReseau, 0, 0, canevas.width, canevas.height);

  return await new Promise((resolve, reject) => {
    canevas.toBlob(
      (resultat) => resultat ? resolve(resultat) : reject(new Error("L'image ne peut pas être copiée.")),
      "image/png"
    );
  });
}

// Placer le bouton à droite du titre, sans recouvrir le tracé.
function creerEnteteCopieSimilitudes(titre, obtenirSource, nom) {
  const entete = document.createElement("div");
  entete.className = "simi-graph-heading";
  entete.append(titre, creerBoutonCopieGraphique(obtenirSource, nom));
  return entete;
}

async function renderSimilitudeGraphs(container, pngFile, graphJsonFile, htmlFile) {
  destroyActiveSimiCytoscape();
  if (!clearContainer(container)) {
    return;
  }

  if (!pngFile && !graphJsonFile && !htmlFile) {
    setContainerEmptyState(container, "Aucun graphe de similitudes exporté.");
    return;
  }

  const stack = document.createElement("div");
  stack.className = "simi-graph-stack";

  let cytoscapeTask = null;
  let communautesTask = null;
  if (graphJsonFile) {
    const cyBlock = document.createElement("section");
    cyBlock.className = "simi-graph-block";

    const cyTitle = document.createElement("h4");
    cyTitle.className = "simi-graph-title";
    cyTitle.textContent = "Graph intéractif (cytoscape.js)";

    const cyStage = document.createElement("div");
    cyStage.className = "simi-cytoscape-stage";

    const cyStatus = document.createElement("p");
    cyStatus.className = "field-help simi-cytoscape-status";
    cyStatus.textContent = "Chargement du graphe Cytoscape...";

    const cyEntete = creerEnteteCopieSimilitudes(
      cyTitle,
      () => capturerGrapheSimilitudeInteractif(activeSimiCytoscape),
      "Cytoscape"
    );
    cyBlock.append(cyEntete, cyStage, cyStatus);
    stack.appendChild(cyBlock);
    cytoscapeTask = renderCytoscapeSimilitudeGraph(cyStage, cyStatus, graphJsonFile).catch((error) => {
      cyStage.innerHTML = "";
      cyStage.appendChild(createDiagnosticState("Impossible d'afficher le graphe Cytoscape. Le PNG statique reste disponible."));
      cyStatus.textContent = `Erreur Cytoscape : ${error?.message || String(error)}`;
      log(`[error] Rendu Cytoscape indisponible (${graphJsonFile.name}): ${error?.message || String(error)}`);
    });
  }

  if (!graphJsonFile && pngFile) {
    const missingJsonBlock = document.createElement("section");
    missingJsonBlock.className = "simi-graph-block";

    const missingJsonTitle = document.createElement("h4");
    missingJsonTitle.className = "simi-graph-title";
    missingJsonTitle.textContent = "Cytoscape.js - JSON absent";

    const missingJsonMessage = document.createElement("p");
    missingJsonMessage.className = "field-help";
    missingJsonMessage.textContent = "Le fichier simi_graph.json n'a pas été trouvé dans les exports. Relancez l'analyse après redéploiement ; le PNG statique reste affiché en attendant.";

    missingJsonBlock.append(missingJsonTitle, missingJsonMessage);
    stack.appendChild(missingJsonBlock);
    log("[error] Graphe Cytoscape non affiché : simi_graph.json absent des exports.");
  }

  if (pngFile) {
    const pngBlock = document.createElement("section");
    pngBlock.className = "simi-graph-block";

    const pngTitle = document.createElement("h4");
    pngTitle.className = "simi-graph-title";
    pngTitle.textContent = "PNG igraph - rendu proportionnel";

    const image = document.createElement("img");
    image.className = "result-image";
    image.alt = "Graphe de similitudes PNG igraph";
    image.src = createObjectUrl(pngFile);

    const pngEntete = creerEnteteCopieSimilitudes(
      pngTitle, () => pngFile, "PNG igraph"
    );
    pngBlock.append(pngEntete, image);
    stack.appendChild(pngBlock);
  }

  // Troisième graphique : même réseau, communautés réellement calculées,
  // disposition communautaire, déplacement libre des nœuds et halos optionnels.
  if (graphJsonFile) {
    const blocCommunautes = document.createElement("section");
    blocCommunautes.className = "simi-graph-block";

    const titreCommunautes = document.createElement("h4");
    titreCommunautes.className = "simi-graph-title";
    titreCommunautes.textContent = "Graphe expérimental — communautés et halos";

    const controlesCommunautes = document.createElement("div");
    controlesCommunautes.className = "simi-communautes-controles";

    const etiquetteHalo = document.createElement("label");
    etiquetteHalo.className = "check-option";
    etiquetteHalo.htmlFor = "simiCommunautesHalo";
    const caseHalo = document.createElement("input");
    caseHalo.id = "simiCommunautesHalo";
    caseHalo.type = "checkbox";
    caseHalo.checked = Boolean(document.getElementById("simiHalo")?.checked);
    const texteHalo = document.createElement("span");
    texteHalo.textContent = "Afficher les halos des communautés";
    etiquetteHalo.append(caseHalo, texteHalo);

    controlesCommunautes.appendChild(etiquetteHalo);

    const sceneCommunautes = document.createElement("div");
    sceneCommunautes.className = "simi-communautes-stage";
    const statutCommunautes = document.createElement("p");
    statutCommunautes.className = "field-help simi-communautes-status";
    statutCommunautes.textContent = "Chargement de la vue communautaire...";

    const enteteCommunautes = creerEnteteCopieSimilitudes(
      titreCommunautes,
      () => capturerGrapheSimilitudeInteractif(
        activeSimiCytoscapeCommunautes?.graphe,
        sceneCommunautes.querySelector(".simi-communautes-halos")
      ),
      "communautés et halos"
    );
    blocCommunautes.append(enteteCommunautes, controlesCommunautes, sceneCommunautes, statutCommunautes);
    stack.appendChild(blocCommunautes);

    caseHalo.addEventListener("change", () => {
      activeSimiCytoscapeCommunautes?.definirHalo(caseHalo.checked);
      const reglageHalo = document.getElementById("simiHalo");
      if (reglageHalo) reglageHalo.checked = caseHalo.checked;
    });

    communautesTask = (async () => {
      const donnees = JSON.parse(await graphJsonFile.text());
      if (donnees?.success === false || donnees?.error) {
        throw new Error(String(donnees.error || "Export JSON indisponible"));
      }
      const { cytoscape } = await loadSimiCytoscapeRuntime();
      activeSimiCytoscapeCommunautes = creerGrapheCommunautesSimilitude({
        conteneur: sceneCommunautes,
        statut: statutCommunautes,
        donnees,
        fabriqueCytoscape: cytoscape,
        afficherHalo: caseHalo.checked
      });
    })().catch((error) => {
      sceneCommunautes.replaceChildren(
        createDiagnosticState("Le troisième graphe n'a pas pu être affiché. Les autres rendus restent disponibles.")
      );
      statutCommunautes.textContent = "Erreur du rendu communautaire : " + (error?.message || String(error));
      log("[error] Graphe communautaire expérimental : " + (error?.message || String(error)));
    });
  }

  if (!graphJsonFile && htmlFile) {
    const htmlBlock = document.createElement("section");
    htmlBlock.className = "simi-graph-block";

    const htmlTitle = document.createElement("h4");
    htmlTitle.className = "simi-graph-title";
    htmlTitle.textContent = "Ancien rendu interactif disponible dans cette archive";
    htmlBlock.appendChild(htmlTitle);

    try {
      htmlBlock.appendChild(createEmbeddedFrame(await htmlFile.text()));
    } catch (error) {
      const message = document.createElement("p");
      message.className = "field-help";
      message.textContent = "Impossible de lire le graphe HTML interactif.";
      htmlBlock.appendChild(message);
      log(`[error] Lecture HTML impossible (${htmlFile.name}): ${error.message}`);
    }

    stack.appendChild(htmlBlock);
  }

  container.appendChild(stack);
  await Promise.all([cytoscapeTask, communautesTask].filter(Boolean));
  applySimiZoom();
}

function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] || "";
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  return semicolonCount > commaCount ? ";" : ",";
}

function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (character === "\"") {
      if (inQuotes && text[index + 1] === "\"") {
        field += "\"";
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === delimiter && !inQuotes) {
      row.push(field);
      field = "";
      continue;
    }

    if ((character === "\n" || character === "\r") && !inQuotes) {
      if (character === "\r" && text[index + 1] === "\n") {
        index += 1;
      }

      row.push(field);
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = "";
      continue;
    }

    field += character;
  }

  row.push(field);
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function parseCsv(text) {
  const delimiter = detectDelimiter(text);
  const rows = parseDelimited(text, delimiter);

  if (!rows.length) {
    return { headers: [], rows: [] };
  }

  const headers = rows[0].map((cell, index) => {
    const value = String(cell ?? "");
    return index === 0 ? value.replace(/^\ufeff/, "") : value;
  });
  const body = rows.slice(1).map((row) => {
    const normalizedRow = [...row];
    while (normalizedRow.length < headers.length) {
      normalizedRow.push("");
    }
    return normalizedRow.slice(0, headers.length);
  });

  return { headers, rows: body };
}

function rowsFromParsedCsv(parsed) {
  if (!parsed?.headers?.length || !Array.isArray(parsed.rows)) {
    return [];
  }

  return parsed.rows.map((row) =>
    Object.fromEntries(parsed.headers.map((header, index) => [header, row[index] ?? ""]))
  );
}

function parseJsdConcordancierRows(parsed) {
  return rowsFromParsedCsv(parsed)
    .map((row) => ({
      Mode_comparaison: String(row.Mode_comparaison || "").trim(),
      Unite_depart: String(row.Unite_depart || "").trim(),
      Unite_arrivee: String(row.Unite_arrivee || "").trim(),
      Unite: String(row.Unite || "").trim(),
      Terme: String(row.Terme || "").trim(),
      Segment: String(row.Segment || "").trim(),
      Segment_source: String(row.Segment_source || "").trim(),
      Segment_lexical: String(row.Segment_lexical || "").trim()
    }))
    .filter((row) => row.Terme && (row.Segment || row.Segment_source || row.Segment_lexical));
}

function normalizeClassValue(rawValue) {
  const raw = String(rawValue || "").trim();
  if (!raw) return "Sans classe";
  const stripped = raw.replace(/^classe\s+/i, "").replace(/:$/, "").trim() || raw;
  const numeric = Number.parseFloat(stripped.replace(",", "."));
  if (Number.isFinite(numeric)) {
    return String(Number.isInteger(numeric) ? numeric : numeric);
  }
  return stripped;
}

function parseSegmentsByClassText(text) {
  const groups = new Map();
  let currentClass = null;

  String(text || "").split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    const headerMatch = trimmed.match(/^Classe\s+(.+?)\s*:\s*$/i);
    if (headerMatch) {
      currentClass = normalizeClassValue(headerMatch[1]);
      if (!groups.has(currentClass)) groups.set(currentClass, []);
      return;
    }
    if (!currentClass || !trimmed) return;
    groups.get(currentClass).push(trimmed);
  });

  return groups;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildLooseTermRegex(term, flags = "iu") {
  return new RegExp(`(^|[^\\p{L}\\p{N}_])(${escapeRegex(term)})($|[^\\p{L}\\p{N}_])`, flags);
}

function segmentContainsTerm(segment, term) {
  return buildLooseTermRegex(term).test(String(segment || ""));
}

function highlightSegmentTerm(segment, term) {
  const regex = buildLooseTermRegex(term, "giu");
  return String(segment || "").replace(
    regex,
    (_match, prefix, core, suffix) => `${escapeHtml(prefix)}<mark>${escapeHtml(core)}</mark>${escapeHtml(suffix)}`
  );
}

function formatJsdDisplayedTerm(term, lexical = false) {
  const raw = String(term || "").trim();
  if (!raw) return "";
  return lexical ? raw.replaceAll("_", " ") : raw;
}

function formatAfcEigenvalueCell({ cell, columnIndex }) {
  if (columnIndex === 0) {
    return { text: String(cell || "").replace(/^dim\s+/i, "dimension ") };
  }

  const raw = String(cell ?? "").trim();
  if (!raw) return { text: "" };
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value)) return { text: raw };

  return {
    text: new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value)
  };
}

// Préparer la copie de toutes les lignes, y compris les lignes masquées.
function extraireTexteCelluleCopieTableau(cellule, ligne, indiceLigne, indiceColonne, entetes, afficherCellule) {
  if (typeof afficherCellule === "function") {
    try {
      const rendu = afficherCellule({
        cell: cellule, row: ligne, rowIndex: indiceLigne,
        columnIndex: indiceColonne, headers: entetes
      });
      if (rendu?.text !== undefined && rendu.text !== null) return String(rendu.text);
      if (rendu?.html !== undefined && rendu.html !== null) {
        const element = document.createElement("span");
        element.innerHTML = String(rendu.html);
        return element.textContent ?? "";
      }
    } catch (erreur) {
      // Un formateur défaillant ne doit pas interdire la copie des données.
    }
  }
  return String(cellule ?? "");
}

function preparerContenuCopieTableau(tableau, options = {}) {
  const entetes = tableau.headers.map((entete, indice) =>
    String((Array.isArray(options.headerLabels) ? options.headerLabels[indice] : null) ?? entete ?? "")
  );
  const afficherCellule = typeof options.cellRenderer === "function" ? options.cellRenderer : null;
  const lignes = tableau.rows.map((ligne, indiceLigne) =>
    ligne.map((cellule, indiceColonne) =>
      extraireTexteCelluleCopieTableau(
        cellule, ligne, indiceLigne, indiceColonne, tableau.headers, afficherCellule
      )
    )
  );

  // Le TSV évite les décalages de colonnes lors du collage dans un tableur.
  const nettoyerCelluleTsv = (valeur) => String(valeur).replace(/[\t\r\n]+/g, " ");
  const texte = [entetes, ...lignes]
    .map((ligne) => ligne.map(nettoyerCelluleTsv).join("\t")).join("\n");

  // Le tableau HTML est destiné à Word et aux éditeurs de texte enrichi.
  // Les cellules sont échappées pour ne pas interpréter le contenu des corpus.
  const echapperHtml = (valeur) => String(valeur)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  const celluleHtml = (valeur, balise) =>
    "<" + balise + ' style="border:1px solid #d6c8b8;padding:5px 8px;text-align:left;">' +
    echapperHtml(valeur) + "</" + balise + ">";
  const html = '<table style="border-collapse:collapse;font-family:Arial,sans-serif;">' +
    "<thead><tr>" + entetes.map((entete) => celluleHtml(entete, "th")).join("") +
    "</tr></thead><tbody>" +
    lignes.map((ligne) => "<tr>" +
      ligne.map((valeur) => celluleHtml(valeur, "td")).join("") +
      "</tr>").join("") +
    "</tbody></table>";
  return { texte, html };
}

async function copierContenuTableauDansPressePapiers(contenu) {
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    try {
      const donnees = new ClipboardItem({
        "text/html": new Blob([contenu.html], { type: "text/html" }),
        "text/plain": new Blob([contenu.texte], { type: "text/plain" })
      });
      await navigator.clipboard.write([donnees]);
      return;
    } catch (erreur) {
      // Le navigateur peut refuser le HTML : essayer le texte tabulé.
    }
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(contenu.texte);
      return;
    } catch (erreur) {
      // Conserver un repli pour les environnements sans Clipboard API.
    }
  }

  const zone = document.createElement("textarea");
  zone.value = contenu.texte;
  zone.setAttribute("readonly", "");
  zone.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
  document.body.appendChild(zone);
  let copieReussie = false;
  try {
    zone.focus();
    zone.select();
    copieReussie = Boolean(document.execCommand?.("copy"));
  } finally {
    zone.remove();
  }
  if (!copieReussie) {
    throw new Error("Le navigateur n'autorise pas la copie dans le presse-papiers.");
  }
}

function creerBoutonCopieTableau(tableau, options = {}) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "result-table-copy-button";
  bouton.title = "Copier le tableau";
  bouton.setAttribute("aria-label", "Copier le tableau avec ses en-têtes et toutes ses lignes");

  const dessin = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [cle, valeur] of Object.entries({
    viewBox: "0 0 24 24", width: "16", height: "16", fill: "none",
    stroke: "currentColor", "stroke-width": "1.8",
    "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true"
  })) dessin.setAttribute(cle, valeur);
  const rectangle = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  for (const [cle, valeur] of Object.entries({
    x: "8", y: "8", width: "13", height: "13", rx: "2"
  })) rectangle.setAttribute(cle, valeur);
  const trace = document.createElementNS("http://www.w3.org/2000/svg", "path");
  trace.setAttribute("d", "M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3");
  dessin.append(rectangle, trace);

  const libelle = document.createElement("span");
  libelle.textContent = "Copier";
  libelle.setAttribute("aria-live", "polite");
  bouton.append(dessin, libelle);
  bouton.addEventListener("click", async () => {
    if (bouton.disabled) return;
    bouton.disabled = true;
    libelle.textContent = "Copie…";
    try {
      const contenu = preparerContenuCopieTableau(tableau, options);
      await copierContenuTableauDansPressePapiers(contenu);
      libelle.textContent = "Copié";
    } catch (erreur) {
      libelle.textContent = "Copie impossible";
      log("[error] Copie du tableau impossible : " + (erreur?.message || String(erreur)));
    } finally {
      window.setTimeout(() => {
        libelle.textContent = "Copier";
        bouton.disabled = false;
      }, 1800);
    }
  });
  return bouton;
}

function renderTable(container, parsed, options = {}) {
  if (!clearContainer(container)) {
    return;
  }

  if (!parsed || !parsed.headers.length) {
    setContainerEmptyState(container, options.emptyMessage || "Aucun tableau disponible.");
    return;
  }

  const title = options.title || null;
  const maxRows = Number.isFinite(options.maxRows) ? options.maxRows : 80;
  const visibleRows = parsed.rows.slice(0, maxRows);
  const onCellClick = typeof options.onCellClick === "function" ? options.onCellClick : null;
  const rowClassName = typeof options.rowClassName === "function" ? options.rowClassName : null;
  const cellClassName = typeof options.cellClassName === "function" ? options.cellClassName : null;
  const cellRenderer = typeof options.cellRenderer === "function" ? options.cellRenderer : null;

  const barreTableau = document.createElement("div");
  barreTableau.className = "result-table-toolbar";
  if (title) {
    const caption = document.createElement("p");
    caption.className = "result-table-caption";
    caption.textContent = parsed.rows.length > maxRows
      ? title + " · " + visibleRows.length + " lignes affichées sur " + parsed.rows.length
      : title + " · " + parsed.rows.length + " lignes";
    barreTableau.appendChild(caption);
  }
  if (options.copyable !== false) {
    barreTableau.appendChild(creerBoutonCopieTableau(parsed, options));
  }
  if (barreTableau.childElementCount > 0) {
    container.appendChild(barreTableau);
  }

  const wrap = document.createElement("div");
  wrap.className = "result-table-wrap";

  const table = document.createElement("table");
  table.className = "result-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const headerLabels = Array.isArray(options.headerLabels) ? options.headerLabels : [];
  parsed.headers.forEach((header, headerIndex) => {
    const th = document.createElement("th");
    const displayHeader = headerLabels[headerIndex] ?? header;
    th.textContent = displayHeader || " ";
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  visibleRows.forEach((row, rowIndex) => {
    const tr = document.createElement("tr");
    if (rowClassName) {
      const className = rowClassName({ row, rowIndex, headers: parsed.headers });
      if (className) {
        String(className)
          .split(/\s+/)
          .filter(Boolean)
          .forEach((name) => tr.classList.add(name));
      }
    }
    row.forEach((cell, columnIndex) => {
      const td = document.createElement("td");
      const payload = { cell, row, rowIndex, columnIndex, headers: parsed.headers };
      const renderedCell = cellRenderer ? cellRenderer(payload) : null;
      if (cellClassName) {
        const className = cellClassName(payload);
        if (className) {
          String(className)
            .split(/\s+/)
            .filter(Boolean)
            .forEach((name) => td.classList.add(name));
        }
      }
      if (renderedCell?.className) {
        String(renderedCell.className)
          .split(/\s+/)
          .filter(Boolean)
          .forEach((name) => td.classList.add(name));
      }
      if (onCellClick) {
        const clickPayload = payload;
        const cellOptions = onCellClick(clickPayload);
        if (cellOptions?.clickable) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "cell-button";
          if (cellOptions.className) {
            String(cellOptions.className)
              .split(/\s+/)
              .filter(Boolean)
              .forEach((name) => button.classList.add(name));
          }
          if (renderedCell?.html !== undefined) {
            button.innerHTML = renderedCell.html;
          } else {
            button.textContent = renderedCell?.text ?? cell;
          }
          button.addEventListener("click", () => cellOptions.onClick?.(clickPayload));
          if (typeof cellOptions.onContextMenu === "function") {
            button.addEventListener("contextmenu", (event) => {
              cellOptions.onContextMenu?.(event, clickPayload);
            });
          }
          td.appendChild(button);
        } else {
          if (renderedCell?.html !== undefined) {
            td.innerHTML = renderedCell.html;
          } else {
            td.textContent = renderedCell?.text ?? cell;
          }
        }
      } else {
        if (renderedCell?.html !== undefined) {
          td.innerHTML = renderedCell.html;
        } else {
          td.textContent = renderedCell?.text ?? cell;
        }
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  container.appendChild(wrap);
}

function omitParsedColumns(parsed, headersToOmit = []) {
  if (!parsed || !Array.isArray(parsed.headers) || !Array.isArray(parsed.rows)) {
    return parsed;
  }

  const omitSet = new Set(headersToOmit.map((header) => String(header || "")));
  const keptIndexes = parsed.headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => !omitSet.has(String(header || "")));

  return {
    headers: keptIndexes.map(({ header }) => header),
    rows: parsed.rows.map((row) => keptIndexes.map(({ index }) => row[index])),
  };
}

function formatSummaryValue(value) {
  if (value === null || value === undefined || value === "") return "N/A";
  if (typeof value === "number") return new Intl.NumberFormat("fr-FR").format(value);
  return String(value);
}

// Formater les durées sans les confondre avec un temps estimé.
function formaterDureeTraitement(millisecondes) {
  if (millisecondes === null || millisecondes === undefined || millisecondes === "") {
    return "Non mesuré";
  }
  const duree = Number(millisecondes);
  if (!Number.isFinite(duree) || duree < 0) return "Non mesuré";
  const secondesTotales = Math.max(0, Math.round(duree / 1000));
  const heures = Math.floor(secondesTotales / 3600);
  const minutes = Math.floor((secondesTotales % 3600) / 60);
  const secondes = secondesTotales % 60;
  if (heures > 0) {
    return `${heures} h ${String(minutes).padStart(2, "0")} min ${String(secondes).padStart(2, "0")} s`;
  }
  return `${minutes} min ${String(secondes).padStart(2, "0")} s`;
}

function getClassesModeLabel(mode) {
  if (mode === "discrimination_simple") return "CHD distance optimisée";
  return "Normal";
}

function renderAnalysisSummary(summary) {
  clearContainer(analysisSummary);

  if (!summary || typeof summary !== "object" || !Object.keys(summary).length) {
    analysisSummary.appendChild(createEmptyState("La synthèse du corpus apparaîtra après l'analyse."));
    return;
  }

  // Conserver les mêmes cartes et les mêmes données pour toutes les analyses.
  const creerGrilleIndicateurs = (indicateurs, styleCorpusChd = false) => {
    const grille = document.createElement("div");
    grille.className = "summary-grid";
    if (styleCorpusChd) grille.classList.add("summary-grid--corpus-chd");

    indicateurs.forEach(([libelle, valeur]) => {
      const carte = document.createElement("article");
      carte.className = "summary-card";

      const titre = document.createElement("p");
      titre.className = "summary-label";
      titre.textContent = libelle;

      const contenu = document.createElement("strong");
      contenu.className = "summary-value";
      contenu.textContent = formatSummaryValue(valeur);

      carte.appendChild(titre);
      carte.appendChild(contenu);
      grille.appendChild(carte);
    });

    return grille;
  };

  const isSpecificitiesSummary = Boolean(summary.term && summary.variable_label && summary.index_label);
  if (isSpecificitiesSummary) {
    analysisSummary.appendChild(creerGrilleIndicateurs([
      ["Terme étudié", summary.term],
      ["Modalités comparées", summary.variable_label],
      ["Indice", summary.index_label],
      ["Nombre de modalités", summary.n_modalities],
      ["Modalité la plus spécifique", summary.best_modality],
      ["Score maximal", summary.best_score]
    ]));
    return;
  }

  // Reprendre dans la CHD les sept indicateurs de l'importation.
  // La huitième carte indique les classes réellement obtenues par le calcul.
  // Les synthèses d'autres analyses conservent leur présentation antérieure.
  const indicateurs = [
    ["Nombre de segments de texte", summary.n_segments],
    ["Nombre d'occurrences", summary.n_tokens],
    ["Nombre de formes", summary.n_formes],
    ["Nombre d'hapax", summary.n_hapax]
  ];
  const estSyntheseChd = Object.prototype.hasOwnProperty.call(summary, "n_classes");
  if (estSyntheseChd) {
    // Mesure du moteur de classification, hors AFC et génération des exports.
    const dureeChd = Number.isFinite(Number(summary.duree_calcul_chd_secondes)) &&
      summary.duree_calcul_chd_secondes !== null
      ? formaterDureeTraitement(Number(summary.duree_calcul_chd_secondes) * 1000)
      : "Non mesuré";
    indicateurs.unshift(["Durée du calcul CHD", dureeChd]);
    indicateurs.push(
      ["Nombre de lemmes", summary.n_lemmes],
      ["Nombre de formes actives", summary.n_formes_actives],
      ["Nombre de formes supplémentaires", summary.n_formes_supplementaires],
      ["Nombre de classes", summary.n_classes]
    );
  }
  analysisSummary.appendChild(creerGrilleIndicateurs(indicateurs, estSyntheseChd));
}

function appendDiscriminationConfigurationDetails(container, configSource) {
  if (!container || !configSource || typeof configSource !== "object") return;

  const configId = String(configSource.configuration_id || configSource.id || "").trim();
  const profilMorpho = String(configSource.profil_morpho || "").trim();
  const minDocfreq = formatSummaryValue(configSource.min_docfreq);
  const mincl = formatSummaryValue(configSource.mincl);
  const minclMode = normalizeAsciiKey(configSource.mincl_mode ?? configSource.iramuteq_mincl_mode);
  const minclLabel = minclMode === "manuel"
    ? "mincl manuel testé"
    : "seuil mincl automatique appliqué";
  const kMaxExplore = formatSummaryValue(configSource.k_max_explore || configSource.kmax || configSource.k_max_requested);
  const normalizeYesNoValue = (value, yesLabel = "oui", noLabel = "non") => {
    const normalized = normalizeAsciiKey(value);
    if (["oui", "true", "1", "yes"].includes(normalized)) return yesLabel;
    if (["non", "false", "0", "no"].includes(normalized)) return noLabel;
    return "";
  };
  const lemmes = normalizeYesNoValue(configSource.lexique_utiliser_lemmes);
  const stopwords = normalizeYesNoValue(configSource.retirer_stopwords);
  const ponctuation = normalizeYesNoValue(configSource.supprimer_ponctuation);
  const chiffres = normalizeYesNoValue(configSource.supprimer_chiffres, "supprimés", "conservés");

  if (configId) {
    const configNote = document.createElement("p");
    configNote.className = "field-help";
    configNote.textContent = `Configuration retenue : ${configId}`;
    container.appendChild(configNote);
  }

  const fixedParts = [];
  if (profilMorpho) fixedParts.push(`profil morpho = ${profilMorpho}`);
  if (lemmes) fixedParts.push(`lemmes = ${lemmes}`);
  if (stopwords) fixedParts.push(`stopwords = ${stopwords}`);
  if (ponctuation) fixedParts.push(`ponctuation = ${ponctuation}`);
  if (chiffres) fixedParts.push(`chiffres = ${chiffres}`);

  if (fixedParts.length) {
    const variableNote = document.createElement("p");
    variableNote.className = "field-help";
    variableNote.textContent = `Autres paramètres de la configuration retenue : ${fixedParts.join(" ; ")}.`;
    container.appendChild(variableNote);
  }

  if (mincl !== "N/A" || minDocfreq !== "N/A" || kMaxExplore !== "N/A") {
    const testedNote = document.createElement("p");
    testedNote.className = "field-help";
    testedNote.textContent = `Paramètres retenus : ${minclLabel} = ${mincl} ; min_docfreq = ${minDocfreq} ; classes terminales phase 1 = ${kMaxExplore}.`;
    container.appendChild(testedNote);

    if (minclMode !== "manuel" && mincl !== "N/A") {
      const autoMinclNote = document.createElement("p");
      autoMinclNote.className = "field-help";
      autoMinclNote.textContent = "En mode mincl automatique, ce seuil est recalculé par la CHD pour chaque configuration. Il ne fait pas partie des paramètres croisés.";
      container.appendChild(autoMinclNote);
    }
  }
}

function renderDiscriminationSimpleSummary(container, payload) {
  if (!clearContainer(container)) return;

  const selected = payload?.selected;
  const selectedK = Number.parseInt(String(selected?.classes_retenues ?? selected?.k_retenu ?? ""), 10);
  const selectedManualK = Number.parseInt(String(selected?.k_chd_retenu ?? selected?.etape_chd ?? selectedK), 10);
  const manualReplayConfig = payload?.manual_replay_config && typeof payload.manual_replay_config === "object"
    ? payload.manual_replay_config
    : {};
  if (!selected || !Number.isFinite(selectedK)) {
    container.appendChild(createEmptyState("Aucune configuration CHD distance optimisée n'a été retenue pour cette analyse."));
    return;
  }

  const scoreDetails = getAutoDiscriminantScoreModeDetails(payload?.score_mode ?? selected?.score_mode ?? "s_lexical");
  const scoreLabel = String(payload?.score_label || selected?.score_label || scoreDetails.label).trim() || scoreDetails.label;
  const separationAfc = selected.score_selection
    ?? selected.separation_afc
    ?? selected.separation_robuste_afc
    ?? selected.separation_relative_afc
    ?? selected.score_discrimination
    ?? selected.S
    ?? selected.s
    ?? "N/A";
  const selectedMinclMode = normalizeAsciiKey(selected.mincl_mode ?? manualReplayConfig.iramuteq_mincl_mode);
  const selectedMinclLabel = selectedMinclMode === "manuel"
    ? "mincl manuel testé retenu"
    : "seuil mincl automatique appliqué";
  const metrics = [
    ["Configuration retenue", selected.configuration_id || "N/A"],
    [selectedMinclLabel, selected.mincl ?? "N/A"],
    ["min_docfreq testé retenu", selected.min_docfreq],
    ["Classes terminales phase 1 testées", selected.k_max_explore ?? selected.kmax ?? selected.k_max_requested ?? "N/A"],
    ["Classes retenues", selectedK],
    ["Classes terminales phase 1 à reprendre", Number.isFinite(selectedManualK) ? selectedManualK : "N/A"],
    ["Profil morpho", selected.profil_morpho || "N/A"],
    ["Configurations testées", payload?.total_configurations ?? "N/A"],
    ["Critère de sélection", scoreLabel],
    [scoreLabel, separationAfc]
  ];

  const grid = document.createElement("div");
  grid.className = "summary-grid";

  metrics.forEach(([label, value]) => {
    const card = document.createElement("article");
    card.className = "summary-card";

    const title = document.createElement("p");
    title.className = "summary-label";
    title.textContent = label;

    const body = document.createElement("strong");
    body.className = "summary-value";
    body.textContent = formatSummaryValue(value);

    card.appendChild(title);
    card.appendChild(body);
    grid.appendChild(card);
  });

  container.appendChild(grid);
  appendDiscriminationConfigurationDetails(container, selected);

  if (Number.isFinite(selectedManualK)) {
    const reproducibilityNote = document.createElement("p");
    reproducibilityNote.className = "field-help";
    reproducibilityNote.textContent = `Pour reproduire exactement cette analyse en mode Normal, reprenez la configuration retenue et fixez le nombre de classes terminales de la phase 1 à ${selectedManualK}. Ce paramètre ne fixe pas le nombre final de classes : celui-ci reste déterminé par la CHD et mincl.`;
    container.appendChild(reproducibilityNote);

    const replayButton = document.createElement("button");
    replayButton.type = "button";
    replayButton.className = "secondary-button discrimination-replay-button";
    replayButton.textContent = "Reprendre cette configuration en mode Normal";
    replayButton.addEventListener("click", () => {
      const setValue = (id, value) => {
        const field = document.getElementById(id);
        if (!field || value === undefined || value === null) return;
        field.value = String(value);
      };
      const setChecked = (id, value) => {
        const field = document.getElementById(id);
        if (!(field instanceof HTMLInputElement) || value === undefined || value === null) return;
        field.checked = value === true || ["true", "1", "oui", "yes"].includes(normalizeAsciiKey(value));
      };

      setValue("classesMode", "manuel");
      setValue("kIramuteq", selectedManualK);
      setValue("segmentSize", manualReplayConfig.segment_size);
      // Relire le booléen des anciennes configurations lorsque le mode manque.
      const anciennePonctuation = manualReplayConfig.segmenter_sur_ponctuation_forte;
      const modeRepris = manualReplayConfig.mode_segmentation || (
        anciennePonctuation === undefined || anciennePonctuation === null
          ? null
          : (anciennePonctuation === true ||
              ["true", "1", "oui", "yes"].includes(normalizeAsciiKey(anciennePonctuation))
                ? "ponctuation_prioritaire" : "taille_fixe")
      );
      setValue("segmentMode", modeRepris);
      setValue("minFreq", manualReplayConfig.min_docfreq ?? selected.min_docfreq);
      setChecked("filterPvalue", manualReplayConfig.filtrer_affichage_pvalue);
      setValue("iramuteqMaxFormes", manualReplayConfig.iramuteq_max_formes);
      setValue("minclMode", manualReplayConfig.iramuteq_mincl_mode ?? selected.mincl_mode);
      setValue("minclManual", manualReplayConfig.iramuteq_mincl ?? selected.mincl);
      setValue("classificationMode", manualReplayConfig.iramuteq_classif_mode);
      setValue("rst1", manualReplayConfig.iramuteq_rst1);
      setValue("rst2", manualReplayConfig.iramuteq_rst2);
      setValue("svdMethod", manualReplayConfig.iramuteq_svd_method);
      setValue("dictionarySource", manualReplayConfig.source_dictionnaire);
      setValue("expressionMethod", manualReplayConfig.methode_dictionnaire_expressions);
      setValue("spacyModel", manualReplayConfig.spacy_model);
      setChecked("useLemmas", manualReplayConfig.lexique_utiliser_lemmes);
      setChecked("cleanChars", manualReplayConfig.nettoyage_caracteres);
      setChecked("removePunctuation", manualReplayConfig.supprimer_ponctuation);
      setChecked("removeDigits", manualReplayConfig.supprimer_chiffres);
      setChecked("removeApostrophes", manualReplayConfig.supprimer_apostrophes);
      setChecked("replaceHyphen", manualReplayConfig.remplacer_tirets_espaces);
      setChecked("removeStopwords", manualReplayConfig.retirer_stopwords);
      setChecked("morphoFilter", manualReplayConfig.filtrage_morpho);
      const replayPosField = manualReplayConfig.source_dictionnaire === "spacy" ? "posKeepSpacy" : "posKeep";
      setValue(replayPosField, Array.isArray(manualReplayConfig.pos_lexique_a_conserver)
        ? manualReplayConfig.pos_lexique_a_conserver.join(", ")
        : manualReplayConfig.pos_lexique_a_conserver);
      if (Object.prototype.hasOwnProperty.call(manualReplayConfig, "pos_lexique_supplementaires")) {
        const supplements = manualReplayConfig.pos_lexique_supplementaires;
        setValue("posKeepSupplementaires", Array.isArray(supplements)
          ? supplements.join(", ")
          : supplements);
      } else {
        setValue("posKeepSupplementaires", IRAMUTEQ_SUPPLEMENTARY_DEFAULTS.join(", "));
      }
      setChecked("excludeEtre", manualReplayConfig.morpho_exclure_etre_verbe);
      setChecked("excludeAvoir", manualReplayConfig.morpho_exclure_avoir_verbe ?? false);
      setChecked("forceVerSup", manualReplayConfig.morpho_forcer_verbes_sup ?? true);
      setChecked("keepUnknownForms", manualReplayConfig.morpho_conserver_hors_lexique);
      setChecked("reduceOverlap", manualReplayConfig.afc_reduire_chevauchement);
      if (typeof manualReplayConfig.afc_affichage_ggrepel === "boolean") {
        setChecked("afcGgrepelMode", manualReplayConfig.afc_affichage_ggrepel);
      }
      setValue("wordSizeMode", manualReplayConfig.afc_taille_mots);

      renderClassesModeCards(document);
      renderClassificationModeCards(document);
      renderMorphoPickers(document);
      updateSpacyOptionsVisibility();
      renderAfcStarredVariablesPickers(document, { resetSelection: false });
      renderSuiviControls(document, { resetSelection: false });
      replayButton.disabled = true;
      replayButton.textContent = "Configuration normale reprise";
    });
    container.appendChild(replayButton);
  }

  const selectionNote = document.createElement("p");
  selectionNote.className = "field-help";
  selectionNote.textContent = `Le mode a exécuté ${formatSummaryValue(payload?.total_configurations) === "N/A" ? "plusieurs" : formatSummaryValue(payload?.total_configurations)} CHD ciblées du même corpus, puis a retenu la solution dont le critère « ${scoreLabel} » est le plus élevé.`;
  container.appendChild(selectionNote);
}

function formatDiscriminationSimpleAfcCoordinate(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "N/A";
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4
  }).format(number);
}

function renderDiscriminationSimpleAxisMarkers(container, payload) {
  if (!(container instanceof HTMLElement)) return false;
  clearContainer(container);

  const source = Array.isArray(payload?.selected_mots_reperes_axes)
    ? payload.selected_mots_reperes_axes
    : [];
  const terms = source.filter((item) => item && typeof item === "object" && String(item.terme || "").trim());
  if (!terms.length) return false;

  const section = document.createElement("section");
  section.className = "discrimination-simple-axis-markers";

  const explanation = document.createElement("p");
  explanation.className = "field-help";
  explanation.textContent = "Pour chaque classe, jusqu’à cinq termes significatifs les plus éloignés de l’origine sont affichés. L’axe dominant indique la coordonnée la plus forte en valeur absolue ; le signe (+ ou -) situe le terme sur l’un des deux pôles de l’axe.";
  section.appendChild(explanation);

  const tableContainer = document.createElement("div");
  const rows = terms.map((item) => {
    const axis = String(item.axe_dominant || "Axe").trim();
    const pole = String(item.pole || "").trim();
    return [
      String(item.classe || "Classe"),
      String(item.terme || ""),
      pole ? `${axis} (${pole})` : axis,
      formatDiscriminationSimpleAfcCoordinate(item.x),
      formatDiscriminationSimpleAfcCoordinate(item.y)
    ];
  });
  renderTable(
    tableContainer,
    {
      headers: ["classe", "mot significatif", "axe dominant", "x", "y"],
      rows
    },
    {
      maxRows: rows.length,
      emptyMessage: "Aucun mot repère AFC disponible."
    }
  );
  section.appendChild(tableContainer);
  container.appendChild(section);
  return true;
}

function extractDiscriminationSimpleCloneParsed(parsed) {
  if (!parsed || !Array.isArray(parsed.headers) || !Array.isArray(parsed.rows)) {
    return { headers: [], rows: [], rowClasses: [] };
  }

  const selectionColumnIndex = headerIndex(parsed.headers, ["selection"]);
  const scoreModeColumnIndex = headerIndex(parsed.headers, ["score_mode"]);
  const scoreLabelColumnIndex = headerIndex(parsed.headers, ["score_label"]);
  const scoreMode = scoreModeColumnIndex === -1
    ? "s_lexical"
    : normalizeAutoDiscriminantScoreMode(parsed.rows.find((row) => row?.[scoreModeColumnIndex])?.[scoreModeColumnIndex]);
  const scoreDetails = getAutoDiscriminantScoreModeDetails(scoreMode);
  const scoreLabel = scoreLabelColumnIndex === -1
    ? scoreDetails.label
    : String(parsed.rows.find((row) => row?.[scoreLabelColumnIndex])?.[scoreLabelColumnIndex] || scoreDetails.label);
  const scoreColumnIndex = headerIndex(parsed.headers, ["score_selection", "separation_afc", "separation_robuste_afc", "separation_relative_afc", "distance_minimale_afc", "score_discrimination", "s"]);
  const classesColumnIndex = headerIndex(parsed.headers, ["classes_retenues", "k_retenu"]);

  const rowsSource = parsed.rows.slice().sort((left, right) => {
    const leftSelection = normalizeAsciiKey(selectionColumnIndex === -1 ? "" : left[selectionColumnIndex]);
    const rightSelection = normalizeAsciiKey(selectionColumnIndex === -1 ? "" : right[selectionColumnIndex]);
    const selectionRank = (value) => {
      if (value === "retenue") return 0;
      if (value === "testee") return 1;
      if (value === "echec") return 2;
      return 3;
    };
    const rankDiff = selectionRank(leftSelection) - selectionRank(rightSelection);
    if (rankDiff !== 0) return rankDiff;

    const scoreDiff = parseTableNumber(right[scoreColumnIndex]) - parseTableNumber(left[scoreColumnIndex]);
    if (Number.isFinite(scoreDiff) && scoreDiff !== 0) return scoreDiff;

    const classesDiff = parseTableNumber(right[classesColumnIndex]) - parseTableNumber(left[classesColumnIndex]);
    if (Number.isFinite(classesDiff) && classesDiff !== 0) return classesDiff;

    return String(left[0] || "").localeCompare(String(right[0] || ""), undefined, { numeric: true });
  });

  const scoreColumnDef = {
    keys: ["score_selection", "separation_afc", "separation_robuste_afc", "separation_relative_afc", "distance_minimale_afc", "score_discrimination", "s"],
    label: scoreLabel
  };
  const columnDefs = [
    { keys: ["configuration_id"], label: "configuration" },
    { keys: ["mincl"], label: "seuil mincl appliqué" },
    { keys: ["min_docfreq"], label: "min_docfreq testé" },
    { keys: ["k_max_explore", "kmax", "k_iramuteq"], label: "classes phase 1 testées" },
    { keys: ["classes_retenues", "k_retenu"], label: "classes retenues" },
    scoreColumnDef,
    { keys: ["selection"], label: "statut" },
    { keys: ["mincl_mode"], label: "mode mincl" },
    { keys: ["n_segments"], label: "segments" },
    { keys: ["n_formes"], label: "formes" },
    { keys: ["classes_effectifs"], label: "effectifs classes" },
    { keys: ["classes_pourcentages"], label: "% classes" },
    { keys: ["erreur"], label: "erreur" }
  ]
    .map((def) => ({
      ...def,
      index: headerIndex(parsed.headers, def.keys)
    }))
    .filter((def) => def.index !== -1);

  const rowClasses = [];
  const rows = rowsSource.map((row) => {
    const selectionRaw = selectionColumnIndex === -1 ? "" : row[selectionColumnIndex];
    rowClasses.push(normalizeAsciiKey(selectionRaw) === "retenue" ? "is-auto-chd-selected" : "");

    return columnDefs.map((def) => {
      if (def.label === "effectifs classes" || def.label === "% classes") {
        return String(row[def.index] ?? "").replace(/\s*\|\s*/g, "\n");
      }
      return row[def.index];
    });
  });

  return {
    headers: columnDefs.map((def) => def.label),
    rows,
    rowClasses
  };
}

function getDiscriminationSimpleDistinctValues(parsed, keys, options = {}) {
  const index = headerIndex(parsed?.headers, keys);
  if (index === -1 || !Array.isArray(parsed?.rows)) return [];

  const rawValues = parsed.rows
    .map((row) => String(row?.[index] ?? "").trim())
    .filter((value) => value && !["na", "n/a", "null"].includes(normalizeAsciiKey(value)));

  if (!rawValues.length) return [];
  if (!options.numeric) return [...new Set(rawValues)];

  const numericValues = rawValues.map((value) => parseTableNumber(value));
  if (!numericValues.every(Number.isFinite)) return [...new Set(rawValues)];
  return [...new Set(numericValues)]
    .sort((left, right) => left - right)
    .map((value) => formatSummaryValue(value));
}

function appendDiscriminationSimpleTableContext(container, parsed) {
  if (!container || !parsed?.headers?.length) return;

  const minclValues = getDiscriminationSimpleDistinctValues(parsed, ["mincl"], { numeric: true });
  const minclModes = getDiscriminationSimpleDistinctValues(parsed, ["mincl_mode"]);
  const minDocfreqValues = getDiscriminationSimpleDistinctValues(parsed, ["min_docfreq"], { numeric: true });
  const kMaxValues = getDiscriminationSimpleDistinctValues(parsed, ["k_max_explore", "kmax", "k_iramuteq"], { numeric: true });
  const scoreModes = getDiscriminationSimpleDistinctValues(parsed, ["score_mode"]);
  const scoreLabels = getDiscriminationSimpleDistinctValues(parsed, ["score_label"]);
  const scoreLabel = scoreLabels.length === 1
    ? scoreLabels[0]
    : scoreModes.length === 1
      ? getAutoDiscriminantScoreModeDetails(scoreModes[0]).label
      : "Score S lexical";
  const context = document.createElement("div");
  context.className = "discrimination-simple-table-context";

  const testedParameters = document.createElement("p");
  testedParameters.className = "field-help";
  const minclMode = minclModes.length === 1 ? normalizeAsciiKey(minclModes[0]) : "";
  const minclDescription = minclMode === "auto"
    ? `seuil mincl automatique appliqué = ${minclValues.join(", ") || "non disponible"}`
    : minclMode === "manuel"
      ? `mincl manuel testé = ${minclValues.join(", ") || "non disponible"}`
      : `seuil mincl appliqué = ${minclValues.join(", ") || "non disponible"}`;
  const gridNote = minclMode === "auto"
    ? "Le seuil mincl automatique peut changer entre les lignes, car la CHD le recalcule pour chaque configuration."
    : "Une seule valeur signifie que le paramètre est resté fixe.";
  testedParameters.textContent = `Chaque ligne correspond à une CHD. ${minclDescription} ; min_docfreq = ${minDocfreqValues.join(", ") || "non disponible"} ; classes terminales phase 1 = ${kMaxValues.join(", ") || "non disponible"} ; critère de sélection = ${scoreLabel}. ${gridNote}`;
  context.appendChild(testedParameters);

  const fixedSettings = [
    ["profil morpho", ["profil_morpho"]],
    ["lemmes", ["lexique_utiliser_lemmes"]],
    ["stopwords", ["retirer_stopwords"]],
    ["ponctuation", ["supprimer_ponctuation"]],
    ["chiffres", ["supprimer_chiffres"]]
  ]
    .map(([label, keys]) => {
      const values = getDiscriminationSimpleDistinctValues(parsed, keys);
      return values.length === 1 ? `${label} = ${values[0]}` : "";
    })
    .filter(Boolean);

  if (fixedSettings.length) {
    const fixedParameters = document.createElement("p");
    fixedParameters.className = "field-help";
    fixedParameters.textContent = `Paramètres fixes communs à toutes les CHD : ${fixedSettings.join(" ; ")}.`;
    context.appendChild(fixedParameters);
  }

  container.insertBefore(context, container.firstChild);
}

function getDiscriminationSimpleNumericColumnIndexes(headers) {
  if (!Array.isArray(headers)) return [];
  const numericHeaders = new Set(["mincl_teste", "seuil_mincl_applique", "min_docfreq_teste", "k_max_teste", "classes_phase_1_testees", "mincl", "segments", "formes", "classes_retenues", "score_s_lexical", "distance_classes_afc", "distance_directe_des_classes_afc", "score_selection", "separation_afc", "separation_robuste_afc", "separation_relative_afc", "separation_minimale_afc", "distance_minimale_afc", "score_discrimination_afc"]);
  return headers.reduce((acc, header, index) => {
    const normalized = normalizeAsciiKey(header).replace(/\s+/g, "_");
    if (numericHeaders.has(normalized)) acc.push(index);
    return acc;
  }, []);
}

function renderDiscriminationSimpleMetrics(container, parsed, options = {}) {
  clearContainer(container);

  if (!parsed || !parsed.headers.length) {
    container.appendChild(createEmptyState(options.emptyMessage || "Aucun tableau CHD distance optimisée disponible."));
    return;
  }

  const cloneParsed = extractDiscriminationSimpleCloneParsed(parsed);
  const numericRenderer = createFixedNumericCellRenderer({
    digits: 4,
    numericColumns: getDiscriminationSimpleNumericColumnIndexes(cloneParsed.headers)
  });

  renderTable(
    container,
    { headers: cloneParsed.headers, rows: cloneParsed.rows },
    {
      title: options.title || "discrimination_simple_metrics.csv",
      maxRows: cloneParsed.rows.length,
      emptyMessage: options.emptyMessage,
      rowClassName: ({ rowIndex }) => cloneParsed.rowClasses[rowIndex] || "",
      cellRenderer: ({ cell, row, rowIndex, columnIndex, headers }) => {
        const numericCell = numericRenderer({ cell, row, rowIndex, columnIndex, headers });
        if (numericCell) return numericCell;

        const normalizedHeader = normalizeAsciiKey(headers[columnIndex]).replace(/\s+/g, "_");
        if (normalizedHeader === "effectifs_classes" || normalizedHeader === "%_classes") {
          return {
            text: String(cell ?? ""),
            className: "is-discrimination-simple-multiline"
          };
        }
        if (normalizedHeader === "profil_morpho" || normalizedHeader === "erreur") {
          return {
            text: String(cell ?? ""),
            className: "is-discrimination-simple-wrap-cell"
          };
        }
        return null;
      }
    }
  );

  appendDiscriminationSimpleTableContext(container, parsed);
}

async function renderDiscriminationSimpleExports(index) {
  appState.discriminationSimpleSummaryPayload = null;
  const summaryFile = findFile(index, [(path) => path.endsWith("discrimination_simple_summary.json")]);
  const metricsFile = findFile(index, [(path) => path.endsWith("discrimination_simple_metrics.csv")]);
  const manualModeMessage = "Cette analyse CHD n'a pas utilise le mode CHD distance optimisée.";

  if (!summaryFile && !metricsFile) {
    setContainerEmptyState(resultContainers.discriminationSimpleSummary, manualModeMessage);
    setContainerEmptyState(resultContainers.discriminationSimpleTable, manualModeMessage);
    return { active: false };
  }

  if (summaryFile) {
    try {
      const payload = JSON.parse(await summaryFile.text());
      appState.discriminationSimpleSummaryPayload = payload;
      renderDiscriminationSimpleSummary(resultContainers.discriminationSimpleSummary, payload);
    } catch (error) {
      setContainerEmptyState(resultContainers.discriminationSimpleSummary, "Impossible de lire le resume CHD distance optimisée.");
      log(`[error] Lecture JSON impossible (${summaryFile.name}) : ${error.message}`);
    }
  } else {
    setContainerEmptyState(resultContainers.discriminationSimpleSummary, "Le resume CHD distance optimisée est absent du dossier d'exports.");
  }

  if (!metricsFile) {
    setContainerEmptyState(resultContainers.discriminationSimpleTable, "Le tableau CHD distance optimisée est absent du dossier d'exports.");
    return { active: true };
  }

  try {
    const parsed = parseCsv(await metricsFile.text());
    renderDiscriminationSimpleMetrics(resultContainers.discriminationSimpleTable, parsed, {
      title: "discrimination_simple_metrics.csv",
      emptyMessage: "Le tableau CHD distance optimisée est vide."
    });
  } catch (error) {
    setContainerEmptyState(resultContainers.discriminationSimpleTable, "Impossible de lire les scores CHD distance optimisée.");
    log(`[error] Lecture CSV impossible (${metricsFile.name}) : ${error.message}`);
  }

  return { active: true };
}

function renderZipfChart(summary) {
  clearContainer(zipfChart);

  const zipf = Array.isArray(summary?.zipf) ? summary.zipf : [];
  if (!zipf.length) {
    zipfChart.appendChild(createEmptyState("Le graphique Zipf sera disponible après l'analyse."));
    return;
  }

  // Dimensions réelles et fixes du tracé SVG dans l'application.
  const width = 600;
  const height = 600;
  const padding = 65;
  const points = zipf
    .map((item) => ({
      x: Number(item.log_rang),
      y: Number(item.log_frequence),
      pred: Number(item.log_pred)
    }))
    .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y));

  if (points.length < 2) {
    zipfChart.appendChild(createEmptyState("Pas assez de points pour tracer la loi de Zipf."));
    return;
  }

  const maxX = Math.max(...points.map((item) => item.x));
  const maxY = Math.max(...points.map((item) => item.y));
  const minX = Math.min(...points.map((item) => item.x));
  const minY = Math.min(...points.map((item) => item.y));
  const scaleX = (value) =>
    padding + ((value - minX) / Math.max(1e-9, maxX - minX)) * (width - padding * 2);
  const scaleY = (value) =>
    height - padding - ((value - minY) / Math.max(1e-9, maxY - minY)) * (height - padding * 2);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", "zipf-svg");

  const plotLeft = padding;
  const plotRight = width - padding;
  const plotTop = padding;
  const plotBottom = height - padding;
  const gridSteps = 5;

  for (let index = 0; index <= gridSteps; index += 1) {
    const x = plotLeft + ((plotRight - plotLeft) / gridSteps) * index;
    const y = plotTop + ((plotBottom - plotTop) / gridSteps) * index;

    const vGrid = document.createElementNS("http://www.w3.org/2000/svg", "line");
    vGrid.setAttribute("x1", String(x));
    vGrid.setAttribute("y1", String(plotTop));
    vGrid.setAttribute("x2", String(x));
    vGrid.setAttribute("y2", String(plotBottom));
    vGrid.setAttribute("stroke", "#E6E6E6");
    vGrid.setAttribute("stroke-width", "1");
    vGrid.setAttribute("stroke-dasharray", "2 6");
    svg.appendChild(vGrid);

    const hGrid = document.createElementNS("http://www.w3.org/2000/svg", "line");
    hGrid.setAttribute("x1", String(plotLeft));
    hGrid.setAttribute("y1", String(y));
    hGrid.setAttribute("x2", String(plotRight));
    hGrid.setAttribute("y2", String(y));
    hGrid.setAttribute("stroke", "#E6E6E6");
    hGrid.setAttribute("stroke-width", "1");
    hGrid.setAttribute("stroke-dasharray", "2 6");
    svg.appendChild(hGrid);
  }

  const axes = [
    { x1: padding, y1: height - padding, x2: width - padding, y2: height - padding },
    { x1: padding, y1: padding, x2: padding, y2: height - padding }
  ];

  axes.forEach((axis) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    Object.entries(axis).forEach(([key, value]) => line.setAttribute(key, String(value)));
    line.setAttribute("stroke", "#8d867d");
    line.setAttribute("stroke-width", "1.5");
    svg.appendChild(line);
  });

  points.forEach((item) => {
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", String(scaleX(item.x)));
    dot.setAttribute("cy", String(scaleY(item.y)));
    dot.setAttribute("r", "4.6");
    dot.setAttribute("fill", "#2C7FB8");
    dot.setAttribute("fill-opacity", "0.7");
    svg.appendChild(dot);
  });

  const predPoints = points.filter((item) => Number.isFinite(item.pred));
  if (predPoints.length >= 2) {
    const predPolyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    predPolyline.setAttribute(
      "points",
      predPoints.map((item) => `${scaleX(item.x)},${scaleY(item.pred)}`).join(" ")
    );
    predPolyline.setAttribute("fill", "none");
    predPolyline.setAttribute("stroke", "#D7301F");
    predPolyline.setAttribute("stroke-width", "2.6");
    svg.appendChild(predPolyline);
  }

  const xTicks = [minX, (minX + maxX) / 2, maxX];
  const yTicks = [minY, (minY + maxY) / 2, maxY];

  xTicks.forEach((value) => {
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(scaleX(value)));
    label.setAttribute("y", String(height - padding + 28));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", "#5f5a53");
    label.setAttribute("font-size", "16");
    label.textContent = value.toFixed(2);
    svg.appendChild(label);
  });

  yTicks.forEach((value) => {
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", String(padding - 14));
    label.setAttribute("y", String(scaleY(value) + 5));
    label.setAttribute("text-anchor", "end");
    label.setAttribute("fill", "#5f5a53");
    label.setAttribute("font-size", "16");
    label.textContent = value.toFixed(2);
    svg.appendChild(label);
  });

  const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
  title.setAttribute("x", String(width / 2));
  title.setAttribute("y", "44");
  title.setAttribute("text-anchor", "middle");
  title.setAttribute("fill", "#171717");
  title.setAttribute("font-size", "28");
  title.setAttribute("font-weight", "700");
  title.textContent = "Loi de Zipf";
  svg.appendChild(title);

  const xLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
  xLabel.setAttribute("x", String(width / 2));
  xLabel.setAttribute("y", String(height - 24));
  xLabel.setAttribute("text-anchor", "middle");
  xLabel.setAttribute("fill", "#171717");
  xLabel.setAttribute("font-size", "21");
  xLabel.textContent = "log(rang)";
  svg.appendChild(xLabel);

  const yLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
  yLabel.setAttribute("x", "22");
  yLabel.setAttribute("y", String(height / 2));
  yLabel.setAttribute("text-anchor", "middle");
  yLabel.setAttribute("fill", "#171717");
  yLabel.setAttribute("font-size", "21");
  yLabel.setAttribute("transform", `rotate(-90 22 ${height / 2})`);
  yLabel.textContent = "log(fréquence)";
  svg.appendChild(yLabel);

  const legendX = width - 270;
  const legendY = 94;

  const pointLegend = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  pointLegend.setAttribute("cx", String(legendX));
  pointLegend.setAttribute("cy", String(legendY));
  pointLegend.setAttribute("r", "4.6");
  pointLegend.setAttribute("fill", "#2C7FB8");
  pointLegend.setAttribute("fill-opacity", "0.7");
  svg.appendChild(pointLegend);

  const pointLegendText = document.createElementNS("http://www.w3.org/2000/svg", "text");
  pointLegendText.setAttribute("x", String(legendX + 14));
  pointLegendText.setAttribute("y", String(legendY + 5));
  pointLegendText.setAttribute("fill", "#171717");
  pointLegendText.setAttribute("font-size", "16");
  pointLegendText.textContent = "Donnees";
  svg.appendChild(pointLegendText);

  const lineLegend = document.createElementNS("http://www.w3.org/2000/svg", "line");
  lineLegend.setAttribute("x1", String(legendX - 5));
  lineLegend.setAttribute("y1", String(legendY + 28));
  lineLegend.setAttribute("x2", String(legendX + 5));
  lineLegend.setAttribute("y2", String(legendY + 28));
  lineLegend.setAttribute("stroke", "#D7301F");
  lineLegend.setAttribute("stroke-width", "2.6");
  svg.appendChild(lineLegend);

  const lineLegendText = document.createElementNS("http://www.w3.org/2000/svg", "text");
  lineLegendText.setAttribute("x", String(legendX + 14));
  lineLegendText.setAttribute("y", String(legendY + 33));
  lineLegendText.setAttribute("fill", "#171717");
  lineLegendText.setAttribute("font-size", "16");
  lineLegendText.textContent = "Regression log-log";
  svg.appendChild(lineLegendText);

  ajouterCopieGraphiqueAuConteneur(zipfChart, () => svg, "Loi de Zipf");
  zipfChart.appendChild(svg);
}

async function renderCsvFromFile(container, file, options = {}) {
  if (!file) {
    clearContainer(container);
    container.appendChild(createEmptyState(options.emptyMessage || "Aucun fichier CSV disponible."));
    return;
  }

  try {
    const text = await file.text();
    renderTable(container, parseCsv(text), options);
  } catch (error) {
    clearContainer(container);
    container.appendChild(createEmptyState("Impossible de lire le tableau CSV."));
    log(`[error] Lecture CSV impossible (${file.name}): ${error.message}`);
  }
}

function createLabbeReadingKey(maxPair = null, matrix = false) {
  const key = document.createElement("div");
  key.className = "labbe-reading-key";

  const explanation = document.createElement("p");
  explanation.textContent = matrix
    ? "Chaque ligne et chaque colonne correspondent à une modalité de la variable choisie. Leur intersection donne la distance de Labbé ; la diagonale vaut 0 car elle compare une modalité avec elle-même."
    : "Chaque ligne compare deux modalités de la variable choisie. La distance de Labbé est comprise entre 0 et 1 : près de 0, les profils lexicaux sont proches ; plus la valeur augmente, plus leurs vocabulaires diffèrent. Elle se lit relativement aux autres distances du même corpus."
  key.appendChild(explanation);

  if (maxPair) {
    const highlight = document.createElement("p");
    highlight.className = "labbe-reading-key-highlight";
    const swatch = document.createElement("span");
    swatch.className = "labbe-reading-key-swatch";
    swatch.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    const text1 = maxPair.text1.replaceAll("_", " ");
    const text2 = maxPair.text2.replaceAll("_", " ");
    text.textContent = `Paire la plus distante : ${text1} / ${text2} (distance ${maxPair.distance.toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 4 })}).`;
    highlight.append(swatch, text);
    key.appendChild(highlight);
  }

  if (!matrix) {
    const details = document.createElement("p");
    details.className = "labbe-reading-key-details";
    details.textContent = "Nombre de mots : total des occurrences dans chaque modalité après le prétraitement. Formes comparées : nombre de formes lexicales participant effectivement au calcul de cette paire.";
    key.appendChild(details);
  }
  return key;
}

function isLabbeMaxPairCell(rowLabel, columnLabel, maxPair) {
  if (!maxPair) return false;
  return (
    (rowLabel === maxPair.text1 && columnLabel === maxPair.text2) ||
    (rowLabel === maxPair.text2 && columnLabel === maxPair.text1)
  );
}

async function renderLabbePairsTable(container, file) {
  if (!file) {
    setContainerEmptyState(container, "Aucune comparaison par paire disponible.");
    return null;
  }

  try {
    const parsed = parseCsv(await file.text());
    const text1Index = headerIndex(parsed.headers, ["texte_1"]);
    const text2Index = headerIndex(parsed.headers, ["texte_2"]);
    const distanceIndex = headerIndex(parsed.headers, ["distance_labbe"]);
    const occurrences1Index = headerIndex(parsed.headers, ["occurrences_texte_1"]);
    const occurrences2Index = headerIndex(parsed.headers, ["occurrences_texte_2"]);
    const retainedFormsIndex = headerIndex(parsed.headers, ["formes_retenues"]);
    const cautionIndex = headerIndex(parsed.headers, ["prudence"]);
    const maxDistance = parsed.rows.reduce((currentMax, row) => {
      const value = parseTableNumber(row[distanceIndex]);
      return Number.isFinite(value) ? Math.max(currentMax, value) : currentMax;
    }, Number.NEGATIVE_INFINITY);
    const maxRow = parsed.rows.find((row) => parseTableNumber(row[distanceIndex]) === maxDistance) || null;
    const maxPair = maxRow
      ? { text1: String(maxRow[text1Index] || ""), text2: String(maxRow[text2Index] || ""), distance: maxDistance }
      : null;
    const sortedRows = [...parsed.rows].sort((left, right) => {
      const leftDistance = parseTableNumber(left[distanceIndex]);
      const rightDistance = parseTableNumber(right[distanceIndex]);
      return (Number.isFinite(rightDistance) ? rightDistance : Number.NEGATIVE_INFINITY)
        - (Number.isFinite(leftDistance) ? leftDistance : Number.NEGATIVE_INFINITY);
    });
    const displayedIndexes = [
      text1Index,
      text2Index,
      distanceIndex,
      occurrences1Index,
      occurrences2Index,
      retainedFormsIndex,
      cautionIndex
    ];
    const displayedParsed = {
      headers: [
        "Modalité 1",
        "Modalité 2",
        "Distance de Labbé",
        "Nombre de mots 1",
        "Nombre de mots 2",
        "Formes comparées",
        "Avertissement"
      ],
      rows: sortedRows.map((row) => displayedIndexes.map((index) => index >= 0 ? row[index] : ""))
    };
    const displayedDistanceIndex = 2;
    const displayedTextIndexes = new Set([0, 1]);
    const numericCellRenderer = createFixedNumericCellRenderer({
      digits: 4,
      numericColumns: [2, 3, 4, 5]
    });

    renderTable(container, displayedParsed, {
      title: "Comparaisons par paire",
      maxRows: 2000,
      emptyMessage: "Aucune comparaison par paire disponible.",
      rowClassName: ({ row }) => parseTableNumber(row[displayedDistanceIndex]) === maxDistance
        ? "is-labbe-most-distant"
        : "",
      cellRenderer: (payload) => {
        if (displayedTextIndexes.has(payload.columnIndex)) {
          return { text: String(payload.cell || "").replaceAll("_", " ") };
        }
        return numericCellRenderer(payload);
      }
    });
    container.prepend(createLabbeReadingKey(maxPair, false));
    return maxPair;
  } catch (error) {
    setContainerEmptyState(container, "Impossible de lire les comparaisons de Labbé.");
    log(`[error] Lecture des comparaisons de Labbé impossible (${file.name}): ${error.message}`);
    return null;
  }
}

async function renderLabbeMatrixTable(container, file, maxPair) {
  if (!file) {
    setContainerEmptyState(container, "Aucune matrice de distances disponible.");
    return;
  }

  try {
    const parsed = parseCsv(await file.text());
    const rowLabelIndex = 0;
    const numericColumns = parsed.headers.map((_, index) => index).filter((index) => index > rowLabelIndex);
    const numericCellRenderer = createFixedNumericCellRenderer({ digits: 4, numericColumns });
    renderTable(container, parsed, {
      title: "Matrice complète des distances",
      maxRows: 500,
      emptyMessage: "Aucune matrice de distances disponible.",
      headerLabels: parsed.headers.map((header, index) => index === rowLabelIndex
        ? "Modalité"
        : String(header || "").replaceAll("_", " ")),
      cellClassName: ({ row, columnIndex, headers }) => {
        if (columnIndex === rowLabelIndex) return "";
        const rowLabel = String(row[rowLabelIndex] || "");
        const columnLabel = String(headers[columnIndex] || "");
        return isLabbeMaxPairCell(rowLabel, columnLabel, maxPair) ? "is-labbe-most-distant-cell" : "";
      },
      cellRenderer: (payload) => payload.columnIndex === rowLabelIndex
        ? { text: String(payload.cell || "").replaceAll("_", " ") }
        : numericCellRenderer(payload)
    });
    container.prepend(createLabbeReadingKey(maxPair, true));
  } catch (error) {
    setContainerEmptyState(container, "Impossible de lire la matrice de Labbé.");
    log(`[error] Lecture de la matrice de Labbé impossible (${file.name}): ${error.message}`);
  }
}

async function renderJsdCsvFromFile(container, file, options = {}) {
  if (!file) {
    setContainerEmptyState(container, options.emptyMessage || "Aucun tableau JSD disponible.");
    return;
  }

  try {
    const parsed = parseCsv(await file.text());
    const numericColumns = getJsdNumericColumnIndexes(parsed, options.mode || "generic");
    renderTable(container, parsed, {
      ...options,
      cellRenderer: createFixedNumericCellRenderer({
        digits: Number.isInteger(options.digits) ? options.digits : 4,
        numericColumns
      })
    });
  } catch (error) {
    setContainerEmptyState(container, "Impossible de lire le tableau CSV.");
    log(`[error] Lecture CSV impossible (${file.name}): ${error.message}`);
  }
}

async function renderJsdContributionsTable(container, file, options = {}) {
  if (!file) {
    setContainerEmptyState(container, options.emptyMessage || "Aucune contribution de termes n'est disponible.");
    return;
  }

  try {
    const parsed = parseCsv(await file.text());
    const termColumnIndex = headerIndex(parsed.headers, ["terme"]);
    const modeColumnIndex = headerIndex(parsed.headers, ["mode_comparaison"]);
    const departColumnIndex = headerIndex(parsed.headers, ["unite_depart"]);
    const arriveeColumnIndex = headerIndex(parsed.headers, ["unite_arrivee"]);
    const numericColumns = getJsdNumericColumnIndexes(parsed, "generic");
    const numericCellRenderer = createFixedNumericCellRenderer({ digits: 4, numericColumns });

    renderTable(container, parsed, {
      ...options,
      cellRenderer: (payload) => numericCellRenderer(payload),
      onCellClick: ({ row, columnIndex }) => {
        if (columnIndex !== termColumnIndex) return null;
        const termValue = String(row[termColumnIndex] || "").trim();
        if (!termValue) return null;
        return {
          clickable: true,
          onClick: () =>
            openJsdConcordancierDialog(
              row[modeColumnIndex] || "",
              row[departColumnIndex] || "",
              row[arriveeColumnIndex] || "",
              termValue
            )
        };
      }
    });
  } catch (error) {
    setContainerEmptyState(container, "Impossible de lire la table des contributions JSD.");
    log(`[error] Lecture CSV impossible (${file.name}): ${error.message}`);
  }
}

function headerIndex(headers, candidates) {
  const normalized = headers.map((header) => String(header || "").replace(/^\ufeff/, "").trim().toLowerCase());
  for (const candidate of candidates) {
    const index = normalized.indexOf(candidate.toLowerCase());
    if (index !== -1) return index;
  }
  return -1;
}

function sortClassLabels(labels) {
  return [...labels].sort((left, right) => {
    const leftNum = Number.parseInt(String(left).replace(/[^\d-]/g, ""), 10);
    const rightNum = Number.parseInt(String(right).replace(/[^\d-]/g, ""), 10);
    if (Number.isFinite(leftNum) && Number.isFinite(rightNum)) return leftNum - rightNum;
    return String(left).localeCompare(String(right), undefined, { numeric: true });
  });
}

function parseTableNumber(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return Number.NaN;
  const normalized = raw.replace(/\s+/g, "").replace(",", ".");
  return Number.parseFloat(normalized);
}

function formatTableNumber(value, digits) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "";
  return numeric.toFixed(digits);
}

function normalizeAsciiKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function isStrictNumericCellValue(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return false;
  return /^-?\d+(?:[.,]\d+)?(?:e[+-]?\d+)?$/i.test(raw);
}

function createFixedNumericCellRenderer({ digits = 4, numericColumns = [] } = {}) {
  const numericSet = new Set(
    Array.isArray(numericColumns)
      ? numericColumns.filter((index) => Number.isInteger(index) && index >= 0)
      : []
  );

  return ({ cell, columnIndex }) => {
    if (!numericSet.has(columnIndex)) return null;
    if (!isStrictNumericCellValue(cell)) return null;
    const numeric = parseTableNumber(cell);
    if (!Number.isFinite(numeric)) return null;
    return {
      text: Number.isInteger(numeric) ? String(numeric) : formatTableNumber(numeric, digits)
    };
  };
}

function getJsdNumericColumnIndexes(parsed, mode = "generic") {
  if (!parsed || !Array.isArray(parsed.headers)) return [];

  if (mode === "matrix") {
    return parsed.headers
      .map((_, index) => index)
      .filter((index) => index > 0);
  }

  const numericHeaderKeys = new Set([
    "tokens_total",
    "types_total",
    "entropie_lexicale",
    "entropie_normalisee",
    "redondance_relative",
    "divergence_jensen_shannon",
    "valeur_detection",
    "score_standardise",
    "frequence_relative_depart",
    "frequence_relative_arrivee",
    "difference_relative",
    "contribution_jensen_shannon"
  ]);

  return parsed.headers.reduce((acc, header, index) => {
    const normalizedHeader = normalizeAsciiKey(header).replace(/\s+/g, "_");
    if (numericHeaderKeys.has(normalizedHeader)) {
      acc.push(index);
    }
    return acc;
  }, []);
}

function formatScientificNumber(value, digits = 6) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "";
  if (numeric === 0) return "0";
  return numeric.toExponential(Math.max(0, digits - 1));
}

function formatChdPValue(value, digits = 6) {
  const numeric = parseTableNumber(value);
  if (!Number.isFinite(numeric)) return "";
  if (numeric === 0) return "< 1e-323";
  return formatTableNumber(numeric, digits);
}

function formatChdPScientificValue(value, pValue) {
  const text = String(value ?? "").trim();
  if (Number(pValue) === 0 && (!text || /^0(?:[.,]0*)?$/.test(text))) {
    return "< 1e-323";
  }
  return text || formatChdPValue(pValue);
}

function normalizeChdPThresholdValue(value) {
  return String(value ?? "").trim().replace(/^p\s*<=\s*/i, "p ≤ ");
}

function normalizeChdTypeValue(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  return ["", "na", "nan", "null", "undefined"].includes(normalized) ? "" : normalized;
}

function formatAfcFrequencyValue(value) {
  const numeric = parseTableNumber(value);
  if (!Number.isFinite(numeric)) return String(value ?? "");
  return Number.isInteger(numeric) ? String(numeric) : formatTableNumber(numeric, 6);
}

function highlightAfcSegment(segment, term) {
  const rawSegment = String(segment ?? "");
  const normalizedTerm = String(term ?? "").trim();
  if (!rawSegment.trim() || !normalizedTerm) {
    return escapeHtml(rawSegment);
  }

  const regex = buildLooseTermRegex(normalizedTerm, "giu");
  let found = false;
  const highlighted = rawSegment.replace(regex, (_match, prefix, core, suffix) => {
    found = true;
    return `${escapeHtml(prefix)}<span class="afc-highlight">${escapeHtml(core)}</span>${escapeHtml(suffix)}`;
  });

  return found ? highlighted : escapeHtml(rawSegment);
}

async function renderAfcTermsByClass(container, file, options = {}) {
  clearContainer(container);

  if (!file) {
    container.appendChild(createEmptyState(options.emptyMessage || "Le fichier afc/stats_termes.csv est absent."));
    return;
  }

  try {
    const parsed = parseCsv(await file.text());
    if (!parsed.headers.length) {
      container.appendChild(createEmptyState(options.emptyMessage || "Le fichier afc/stats_termes.csv est absent."));
      return;
    }

    const classIndex = headerIndex(parsed.headers, ["classe_max"]);
    const termIndex = headerIndex(parsed.headers, ["terme"]);
    const frequencyIndex = headerIndex(parsed.headers, ["frequency"]);
    const chi2Index = headerIndex(parsed.headers, ["chi2"]);
    const pValueIndex = headerIndex(parsed.headers, ["p_value"]);
    const afcXIndex = headerIndex(parsed.headers, ["afc_x", "afc x"]);
    const afcYIndex = headerIndex(parsed.headers, ["afc_y", "afc y"]);
    const segmentIndex = headerIndex(parsed.headers, ["segment_texte"]);
    const hasAfcCoordinates = afcXIndex !== -1 || afcYIndex !== -1;

    if (classIndex === -1 || termIndex === -1) {
      renderTable(container, parsed, {
        title: options.title || "stats_termes.csv",
        emptyMessage: options.emptyMessage
      });
      return;
    }

    const groups = new Map();
    parsed.rows.forEach((row) => {
      const classLabel = String(row[classIndex] || "").trim();
      if (!classLabel) return;
      if (!groups.has(classLabel)) groups.set(classLabel, []);
      groups.get(classLabel).push(row);
    });

    if (!groups.size) {
      container.appendChild(createEmptyState("AFC mots : aucune classe disponible."));
      return;
    }

    for (const classLabel of sortClassLabels(groups.keys())) {
      const section = document.createElement("section");
      section.className = "result-pane--spaced";

      const heading = document.createElement("h4");
      heading.className = "result-table-section-title";
      heading.textContent = classLabel;
      section.appendChild(heading);

      const rows = [...(groups.get(classLabel) || [])];
      if (chi2Index !== -1) {
        rows.sort((left, right) => parseTableNumber(right[chi2Index]) - parseTableNumber(left[chi2Index]));
      }

      const displayedRows = rows.map((row) => [
        termIndex === -1 ? "" : String(row[termIndex] ?? ""),
        frequencyIndex === -1 ? "" : formatAfcFrequencyValue(row[frequencyIndex]),
        chi2Index === -1 ? "" : formatTableNumber(parseTableNumber(row[chi2Index]), 6),
        pValueIndex === -1 ? "" : formatTableNumber(parseTableNumber(row[pValueIndex]), 6),
        ...(hasAfcCoordinates
          ? [
              afcXIndex === -1 ? "" : formatTableNumber(parseTableNumber(row[afcXIndex]), 6),
              afcYIndex === -1 ? "" : formatTableNumber(parseTableNumber(row[afcYIndex]), 6)
            ]
          : []),
        segmentIndex === -1 ? "" : String(row[segmentIndex] ?? "")
      ]);

      renderTable(
        section,
        {
          headers: [
            "Terme",
            "frequency",
            "chi2",
            "p_value",
            ...(hasAfcCoordinates ? ["AFC x", "AFC y"] : []),
            "Segment_texte"
          ],
          rows: displayedRows
        },
        {
          title: classLabel,
          maxRows: displayedRows.length,
          cellRenderer: ({ cell, row, columnIndex, headers }) => {
            const segmentColumnIndex = headerIndex(headers, ["segment_texte"]);
            const termColumnIndex = headerIndex(headers, ["terme"]);
            if (columnIndex === segmentColumnIndex) {
              return {
                html: highlightAfcSegment(cell, row[termColumnIndex]),
                className: "afc-segment-cell"
              };
            }
            return null;
          }
        }
      );

      container.appendChild(section);
    }
  } catch (error) {
    clearContainer(container);
    container.appendChild(createEmptyState("Impossible de lire la table AFC des termes."));
    log(`[error] Lecture AFC termes impossible (${file.name}) : ${error.message}`);
  }
}

function extractChdStatsCloneParsed(parsed, classLabel, options = {}) {
  const significanceThreshold = Number.isFinite(options.significanceThreshold)
    ? options.significanceThreshold
    : 0.05;

  if (!parsed?.headers?.length) {
    return {
      headers: ["Message"],
      rows: [["Statistiques indisponibles."]],
      rowClasses: []
    };
  }

  const classIndex = headerIndex(parsed.headers, ["classe"]);
  const termIndex = headerIndex(parsed.headers, ["terme"]);
  if (classIndex === -1 || termIndex === -1) {
    return {
      headers: ["Message"],
      rows: [["Statistiques indisponibles."]],
      rowClasses: []
    };
  }

  const chi2Index = headerIndex(parsed.headers, ["chi2"]);
  const frequencyIndex = headerIndex(parsed.headers, ["frequency"]);
  const effStIndex = headerIndex(parsed.headers, ["eff_st"]);
  const effTotalIndex = headerIndex(parsed.headers, ["eff_total"]);
  const percentageIndex = headerIndex(parsed.headers, ["pourcentage"]);
  const pIndex = headerIndex(parsed.headers, ["p", "p_value"]);
  const pDisplayIndex = headerIndex(parsed.headers, ["p_affiche", "p_value_affiche"]);
  const pScientificIndex = headerIndex(parsed.headers, ["p_scientifique"]);
  const pThresholdIndex = headerIndex(parsed.headers, ["p_seuil_01"]);
  const typeIndex = headerIndex(parsed.headers, ["type", "pos"]);

  let rows = parsed.rows.filter((row) => normalizeClassValue(row[classIndex]) === normalizeClassValue(classLabel));

  if (chi2Index !== -1) {
    rows = rows.filter((row) => {
      const chi2 = parseTableNumber(row[chi2Index]);
      return Number.isFinite(chi2) && chi2 > 0;
    });

    rows.sort((left, right) => {
      // Présenter les variables étoilées en tête de chaque tableau CHD.
      // Conserver ensuite l'ordre décroissant du χ² pour chaque catégorie.
      const gaucheEtoilee = String(left[termIndex] ?? "").trim().startsWith("*");
      const droiteEtoilee = String(right[termIndex] ?? "").trim().startsWith("*");
      if (gaucheEtoilee !== droiteEtoilee) return gaucheEtoilee ? -1 : 1;

      const rightChi2 = parseTableNumber(right[chi2Index]);
      const leftChi2 = parseTableNumber(left[chi2Index]);
      if (rightChi2 !== leftChi2) return rightChi2 - leftChi2;

      const rightFrequency = frequencyIndex === -1 ? Number.NEGATIVE_INFINITY : parseTableNumber(right[frequencyIndex]);
      const leftFrequency = frequencyIndex === -1 ? Number.NEGATIVE_INFINITY : parseTableNumber(left[frequencyIndex]);
      return rightFrequency - leftFrequency;
    });
  }

  if (!rows.length) {
    return {
      headers: ["Message"],
      rows: [["Aucun terme disponible pour cette classe avec les filtres actuels."]],
      rowClasses: []
    };
  }

  const cloneRows = rows.map((row, index) => {
    const frequency = frequencyIndex === -1 ? Number.NaN : parseTableNumber(row[frequencyIndex]);
    const effTotalRaw = effTotalIndex === -1 ? Number.NaN : parseTableNumber(row[effTotalIndex]);
    const effTotal = Number.isFinite(effTotalRaw) ? effTotalRaw : frequency;

    const docprop = headerIndex(parsed.headers, ["docprop"]) === -1
      ? Number.NaN
      : parseTableNumber(row[headerIndex(parsed.headers, ["docprop"])]);

    const effStRaw = effStIndex === -1 ? Number.NaN : parseTableNumber(row[effStIndex]);
    const effSt = Number.isFinite(effStRaw)
      ? effStRaw
      : (Number.isFinite(docprop) && Number.isFinite(effTotal) ? Math.round(docprop * effTotal) : Number.NaN);

    const percentageRaw = percentageIndex === -1 ? Number.NaN : parseTableNumber(row[percentageIndex]);
    const percentage = Number.isFinite(percentageRaw)
      ? percentageRaw
      : (Number.isFinite(effSt) && Number.isFinite(effTotal) && effTotal > 0 ? (100 * effSt) / effTotal : Number.NaN);

    const chi2 = chi2Index === -1 ? Number.NaN : parseTableNumber(row[chi2Index]);
    const pValue = pIndex === -1 ? Number.NaN : parseTableNumber(row[pIndex]);
    const pDisplayValue = pDisplayIndex === -1
      ? formatChdPValue(pValue)
      : String(row[pDisplayIndex] ?? "").trim();
    const pScientificValue = pScientificIndex === -1
      ? formatChdPValue(pValue)
      : formatChdPScientificValue(row[pScientificIndex], pValue);
    const pThresholdValue = pThresholdIndex === -1
      ? (Number.isFinite(pValue) && pValue <= 0.01 ? "p ≤ 0.01" : "")
      : normalizeChdPThresholdValue(row[pThresholdIndex]);
    const typeValue = typeIndex === -1 ? "" : normalizeChdTypeValue(row[typeIndex]);
    const isSignificant05 = Number.isFinite(pValue) && pValue <= 0.05;
    const isNonSignificantForDisplay = Number.isFinite(pValue) && pValue > significanceThreshold && !isSignificant05;

    return {
      values: [
        String(index),
        String(row[termIndex] ?? ""),
        Number.isFinite(effSt) ? String(Math.round(effSt)) : "",
        Number.isFinite(effTotal) ? String(Math.round(effTotal)) : "",
        formatTableNumber(percentage, 2),
        formatTableNumber(chi2, 3),
        pDisplayValue,
        pScientificValue,
        pThresholdValue,
        typeValue
      ],
      nonSignificant: isNonSignificantForDisplay,
      significant: isSignificant05
    };
  });

  return {
    headers: [
      "num",
      "forme",
      "eff. s.t.",
      "eff. total",
      "pourcentage",
      "chi2",
      "p.value",
      "p.value (sci.)",
      "seuil p",
      "Type"
    ],
    rows: cloneRows.map((entry) => entry.values),
    rowClasses: cloneRows.map((entry) => (entry.nonSignificant ? "is-chd-non-significant" : "")),
    significantRows: cloneRows.map((entry) => Boolean(entry.significant))
  };
}

function renderChdStatsByClass(container, parsed, options = {}) {
  clearContainer(container);

  if (!parsed || !parsed.headers.length) {
    container.appendChild(createEmptyState(options.emptyMessage || "Aucune statistique CHD disponible."));
    return;
  }

  const classColumnIndex = headerIndex(parsed.headers, ["classe", "classe_brut"]);
  if (classColumnIndex === -1) {
    renderTable(container, parsed, options);
    return;
  }

  const groups = new Map();
  parsed.rows.forEach((row) => {
    const rawClass = String(row[classColumnIndex] || "").trim();
    const classLabel = normalizeClassValue(rawClass);
    if (!groups.has(classLabel)) groups.set(classLabel, []);
    groups.get(classLabel).push(row);
  });

  if (!groups.size) {
    renderTable(container, parsed, options);
    return;
  }

  const tabs = document.createElement("div");
  tabs.className = "local-tabs";

  const searchField = document.createElement("div");
  searchField.className = "stats-table-search";
  searchField.innerHTML = `
    <label for="chdStatsSearch">Rechercher</label>
    <input id="chdStatsSearch" type="search" placeholder="Rechercher une forme ou une variable étoilée" autocomplete="off" />
  `;
  const searchInput = searchField.querySelector("input");

  const panelsWrap = document.createElement("div");
  panelsWrap.className = "local-tab-panels";

  const descriptors = sortClassLabels(groups.keys()).map((label) => ({
    label: label === "Sans classe" ? label : `Classe ${label}`,
    rows: groups.get(label)
  }));

  descriptors.forEach((descriptor, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `local-tab-button${index === 0 ? " is-active" : ""}`;
    button.textContent = descriptor.label;

    const panel = document.createElement("section");
    panel.className = `local-tab-panel${index === 0 ? " is-active" : ""}`;
    panel.hidden = index !== 0;

    const cloneParsed = extractChdStatsCloneParsed(parsed, descriptor.label, {
      significanceThreshold: 0.05
    });

    renderTable(
      panel,
      { headers: cloneParsed.headers, rows: cloneParsed.rows },
      {
        title: descriptor.label,
        maxRows: cloneParsed.rows.length,
        emptyMessage: options.emptyMessage,
        rowClassName: ({ rowIndex }) => cloneParsed.rowClasses[rowIndex] || "",
        cellClassName: ({ rowIndex, columnIndex, headers }) => {
          const isNonSignificant = cloneParsed.rowClasses[rowIndex] === "is-chd-non-significant";
          const isSignificant = Boolean(cloneParsed.significantRows?.[rowIndex]);
          const termColumnIndex = headerIndex(headers, ["forme", "terme"]);
          const pValueColumnIndexes = [
            headerIndex(headers, ["p.value", "p_value", "p"]),
            headerIndex(headers, ["p.value (sci.)"]),
            headerIndex(headers, ["seuil p"])
          ].filter((value) => value !== -1);
          if (isSignificant && (columnIndex === termColumnIndex || pValueColumnIndexes.includes(columnIndex))) {
            return "is-chd-significant-cell";
          }
          if (isNonSignificant && (columnIndex === termColumnIndex || pValueColumnIndexes.includes(columnIndex))) {
            return "is-chd-non-significant-cell";
          }
          return "";
        },
        onCellClick: ({ cell, rowIndex, columnIndex, headers }) => {
          const termColumnIndex = headerIndex(headers, ["forme", "terme"]);
          if (columnIndex !== termColumnIndex) return null;
          const termValue = String(cell || "").trim();
          // Les modalités étoilées sont des métadonnées et non des mots du corpus :
          // elles figurent dans les profils, mais n'ouvrent pas un concordancier lexical.
          if (!termValue || termValue.startsWith("*")) return null;
          const isNonSignificant = cloneParsed.rowClasses[rowIndex] === "is-chd-non-significant";
          const isSignificant = Boolean(cloneParsed.significantRows?.[rowIndex]);
          return {
            clickable: true,
            className: isSignificant
              ? "is-chd-significant-cell"
              : (isNonSignificant ? "is-chd-non-significant-cell" : ""),
            onClick: () => {
              if (isSignificant) {
                void openSpecificitiesDialog(normalizeClassValue(descriptor.label), termValue);
              } else {
                openTermSegmentsDialog(normalizeClassValue(descriptor.label), termValue);
              }
            },
            onContextMenu: (event) =>
              openChdTermContextMenu({
                event,
                term: termValue,
                classLabel: normalizeClassValue(descriptor.label)
              })
          };
        }
      }
    );

    button.addEventListener("click", () => {
      tabs.querySelectorAll(".local-tab-button").forEach((item) => item.classList.remove("is-active"));
      panelsWrap.querySelectorAll(".local-tab-panel").forEach((item) => {
        item.classList.remove("is-active");
        item.hidden = true;
      });
      button.classList.add("is-active");
      panel.classList.add("is-active");
      panel.hidden = false;
    });

    tabs.appendChild(button);
    panelsWrap.appendChild(panel);
  });

  searchInput?.addEventListener("input", () => {
    const query = String(searchInput.value || "").trim().toLocaleLowerCase();
    container.querySelectorAll("table tbody tr").forEach((row) => {
      const matches = !query || row.textContent.toLocaleLowerCase().includes(query);
      row.hidden = !matches;
    });
  });

  container.appendChild(searchField);
  container.appendChild(tabs);
  container.appendChild(panelsWrap);
}

async function renderCombinedTables(container, descriptors, emptyMessage) {
  clearContainer(container);

  const available = descriptors.filter((descriptor) => descriptor.file);
  if (!available.length) {
    container.appendChild(createEmptyState(emptyMessage));
    return;
  }

  for (const descriptor of available) {
    const section = document.createElement("section");
    section.className = "result-pane--spaced";

    try {
      const text = await descriptor.file.text();
      renderTable(section, parseCsv(text), {
        title: descriptor.title,
        maxRows: descriptor.maxRows || 60,
        headerLabels: descriptor.headerLabels,
        cellRenderer: descriptor.cellRenderer,
        emptyMessage
      });
    } catch (error) {
      section.appendChild(createEmptyState(`Lecture impossible pour ${descriptor.title}.`));
      log(`[error] Lecture CSV impossible (${descriptor.file.name}): ${error.message}`);
    }

    container.appendChild(section);
  }
}

function isLongitudinalUiAvailable() {
  return [
    resultContainers.suiviMeta,
    resultContainers.suiviIndicatorsTable,
    resultContainers.suiviEntropyPlot
  ].every((container) => container instanceof HTMLElement);
}

async function renderLongitudinalExports(index) {
  if (!isLongitudinalUiAvailable()) {
    appState.jsdConcordancierRows = [];
    appState.suiviPresentation = {
      layer: "lexicale_brute",
      emotionLexicon: "",
      hasEmotionProfiles: false,
      hasValenceProfiles: false,
      note: ""
    };
    return;
  }

  appState.jsdConcordancierRows = [];
  appState.suiviPresentation = {
    layer: "lexicale_brute",
    emotionLexicon: "",
    hasEmotionProfiles: false,
    hasValenceProfiles: false,
    note: ""
  };

  const suiviMetaFile = findFile(index, [(path) => path.endsWith("sante/suivi_meta.csv")]);
  if (suiviMetaFile) {
    try {
      const parsedMeta = parseCsv(await suiviMetaFile.text());
      extractSuiviPresentationFromMeta(parsedMeta);
      renderTable(resultContainers.suiviMeta, parsedMeta, {
        title: "suivi_meta.csv",
        emptyMessage: "Aucune métadonnée de suivi n'est disponible."
      });
    } catch (error) {
      setContainerEmptyState(resultContainers.suiviMeta, "Aucune métadonnée de suivi n'est disponible.");
      log(`[error] Lecture CSV impossible (${suiviMetaFile.name}) : ${error.message}`);
      applySuiviPresentation();
    }
  } else {
    setContainerEmptyState(resultContainers.suiviMeta, "Aucune métadonnée de suivi n'est disponible.");
    applySuiviPresentation();
  }

  await renderJsdCsvFromFile(
    resultContainers.suiviIndicatorsTable,
    findFile(index, [(path) => path.endsWith("sante/indicateurs_entretiens.csv")]),
    {
      title: "indicateurs_entretiens.csv",
      emptyMessage: "Aucun indicateur par entretien n'a été calculé."
    }
  );

  renderImage(
    resultContainers.suiviEntropyPlot,
    findFile(index, [(path) => path.endsWith("sante/entropie_lexicale.png")]),
    "Entropie lexicale par entretien"
  );
  makeResultImagePreviewable(resultContainers.suiviEntropyPlot, "Entropie lexicale", "Trajectoire lexicale");

  renderImage(
    resultContainers.suiviRedundancyPlot,
    findFile(index, [(path) => path.endsWith("sante/redondance_relative.png")]),
    "Redondance relative par entretien"
  );
  makeResultImagePreviewable(resultContainers.suiviRedundancyPlot, "Redondance relative", "Trajectoire lexicale");

  const emotionProfilesPlotFile = findFile(index, [(path) => path.endsWith("sante/profils_emotionnels.png")]);
  const valenceProfilesPlotFile = findFile(index, [(path) => path.endsWith("sante/profils_valence.png")]);
  appState.suiviPresentation.hasEmotionProfiles = Boolean(emotionProfilesPlotFile);
  appState.suiviPresentation.hasValenceProfiles = Boolean(valenceProfilesPlotFile);
  applySuiviPresentation();
  const suiviNote = getMeaningfulSuiviNote(appState.suiviPresentation.note);
  const emotionEmptyMessage = appState.suiviPresentation.layer === "emotionnelle"
    ? (suiviNote || "Aucun profil émotionnel n'est disponible pour cette trajectoire.")
    : "Disponible uniquement pour la trajectoire émotionnelle.";
  const valenceEmptyMessage = appState.suiviPresentation.layer === "emotionnelle"
    ? (suiviNote || "Aucun résumé de valence n'est disponible pour cette trajectoire.")
    : "Disponible uniquement pour la trajectoire émotionnelle.";

  renderImage(
    resultContainers.suiviEmotionProfilesPlot,
    emotionProfilesPlotFile,
    "Profils émotionnels",
    emotionEmptyMessage
  );
  makeResultImagePreviewable(resultContainers.suiviEmotionProfilesPlot, "Profils émotionnels", "Trajectoire lexicale");

  await renderJsdCsvFromFile(
    resultContainers.suiviEmotionProfilesTable,
    findFile(index, [(path) => path.endsWith("sante/profils_emotionnels.csv")]),
    {
      mode: "matrix",
      title: "profils_emotionnels.csv",
      emptyMessage: emotionEmptyMessage
    }
  );

  renderImage(
    resultContainers.suiviValenceProfilesPlot,
    valenceProfilesPlotFile,
    "Résumé de valence positive / négative",
    valenceEmptyMessage
  );
  makeResultImagePreviewable(resultContainers.suiviValenceProfilesPlot, "Résumé de valence positive / négative", "Trajectoire lexicale");

  await renderJsdCsvFromFile(
    resultContainers.suiviValenceProfilesTable,
    findFile(index, [(path) => path.endsWith("sante/profils_valence.csv")]),
    {
      mode: "matrix",
      title: "profils_valence.csv",
      emptyMessage: valenceEmptyMessage
    }
  );

  renderImage(
    resultContainers.suiviJsdSuccessivePlot,
    findFile(index, [(path) => path.endsWith("sante/divergence_jensen_shannon_successive.png")]),
    "Divergence de Jensen-Shannon entre séances successives"
  );
  makeResultImagePreviewable(
    resultContainers.suiviJsdSuccessivePlot,
    "Divergence de Jensen-Shannon entre séances successives",
    "Trajectoire lexicale"
  );

  await renderJsdCsvFromFile(
    resultContainers.suiviJsdSuccessiveTable,
    findFile(index, [(path) => path.endsWith("sante/divergence_jensen_shannon_successive.csv")]),
    {
      title: "divergence_jensen_shannon_successive.csv",
      emptyMessage: "Aucune divergence de Jensen-Shannon entre séances successives n'a été calculée."
    }
  );

  renderImage(
    resultContainers.suiviJsdReferencePlot,
    findFile(index, [(path) => path.endsWith("sante/divergence_jensen_shannon_reference.png")]),
    "Divergence de Jensen-Shannon par rapport à la première séance"
  );
  makeResultImagePreviewable(
    resultContainers.suiviJsdReferencePlot,
    "Divergence de Jensen-Shannon par rapport à la première séance",
    "Trajectoire lexicale"
  );

  await renderJsdCsvFromFile(
    resultContainers.suiviJsdReferenceTable,
    findFile(index, [(path) => path.endsWith("sante/divergence_jensen_shannon_reference.csv")]),
    {
      title: "divergence_jensen_shannon_reference.csv",
      emptyMessage: "Aucune divergence de Jensen-Shannon par rapport à la première séance n'a été calculée."
    }
  );

  renderImage(
    resultContainers.suiviRupturesPlot,
    findFile(index, [(path) => path.endsWith("sante/detection_ruptures_discursives.png")]),
    "Détection explicite des ruptures discursives"
  );
  makeResultImagePreviewable(
    resultContainers.suiviRupturesPlot,
    "Détection explicite des ruptures discursives",
    "Trajectoire lexicale"
  );

  await renderJsdCsvFromFile(
    resultContainers.suiviRupturesTable,
    findFile(index, [(path) => path.endsWith("sante/detection_ruptures_discursives.csv")]),
    {
      title: "detection_ruptures_discursives.csv",
      emptyMessage: "Aucune détection explicite des ruptures n'est disponible."
    }
  );

  await renderJsdCsvFromFile(
    resultContainers.suiviTermsTable,
    findFile(index, [(path) => path.endsWith("sante/termes_evolution.csv")]),
    {
      title: "termes_evolution.csv",
      emptyMessage: "Aucun terme en évolution n'a été calculé."
    }
  );

  const jsdConcordancierFile = findFile(index, [(path) => path.endsWith("sante/concordancier_jsd.csv")]);
  if (jsdConcordancierFile) {
    try {
      appState.jsdConcordancierRows = parseJsdConcordancierRows(parseCsv(await jsdConcordancierFile.text()));
    } catch (error) {
      appState.jsdConcordancierRows = [];
      log(`[error] Lecture du concordancier JSD impossible (${jsdConcordancierFile.name}) : ${error.message}`);
    }
  }

  await renderJsdContributionsTable(
    resultContainers.suiviContributionsTable,
    findFile(index, [(path) => path.endsWith("sante/contributions_divergence_jensen_shannon.csv")]),
    {
      title: "contributions_divergence_jensen_shannon.csv",
      emptyMessage: "Aucune contribution des termes à la divergence n'a été calculée."
    }
  );

  const suiviFriseEmergencesFiles = findFiles(
    index,
    (path) => path.endsWith(".png") && path.includes("sante/frises_emergences/")
  )
    .sort((left, right) => left.path.localeCompare(right.path, undefined, { numeric: true }))
    .map(({ path, file }) => {
      const modeRaw = String(path || "")
        .replace(/^.*\//, "")
        .replace(/\.png$/i, "")
        .replace(/^frise_emergences__/, "");
      const modeTitle = (() => {
        const human = humanizeSuiviComparisonMode(modeRaw);
        if (human === "Première séance") {
          return "Première séance vs toutes les autres";
        }
        if (human === "Séance précédente") {
          return "Comparaisons entre séances successives";
        }
        return human;
      })();
      return {
        file,
        title: `Frise des émergences · ${modeTitle}`
      };
    });

  renderImageGallery(
    resultContainers.suiviFrisesEmergences,
    suiviFriseEmergencesFiles,
    "Aucune frise des émergences disponible pour la trajectoire lexicale.",
    { previewKicker: "Trajectoire lexicale" }
  );

  const suiviDivergentBarFiles = findFiles(
    index,
    (path) => path.endsWith(".png") && path.includes("sante/barres_divergentes/")
  )
    .sort((left, right) => left.path.localeCompare(right.path, undefined, { numeric: true }))
    .map(({ path, file }) => {
      return {
        file,
        title: formatSuiviGalleryTitle(path, "barres_divergentes") || "Barres divergentes"
      };
    });

  renderImageGallery(
    resultContainers.suiviDivergentBars,
    suiviDivergentBarFiles,
    "Aucune barre divergente disponible pour la trajectoire lexicale.",
    { previewKicker: "Trajectoire lexicale" }
  );

  const suiviWaterfallFiles = findFiles(
    index,
    (path) => path.endsWith(".png") && path.includes("sante/waterfalls/")
  )
    .sort((left, right) => left.path.localeCompare(right.path, undefined, { numeric: true }))
    .map(({ path, file }) => {
      return {
        file,
        title: formatSuiviGalleryTitle(path, "waterfall") || "Waterfall"
      };
    });

  renderImageGallery(
    resultContainers.suiviWaterfalls,
    suiviWaterfallFiles,
    "Aucun waterfall de contribution disponible pour la trajectoire lexicale.",
    { previewKicker: "Trajectoire lexicale" }
  );

  renderImage(
    resultContainers.suiviMatrixPlot,
    findFile(index, [(path) => path.endsWith("sante/matrice_divergence_jensen_shannon.png")]),
    "Matrice de divergence de Jensen-Shannon"
  );
  makeResultImagePreviewable(
    resultContainers.suiviMatrixPlot,
    "Matrice de divergence de Jensen-Shannon",
    "Trajectoire lexicale"
  );

  await renderJsdCsvFromFile(
    resultContainers.suiviMatrixTable,
    findFile(index, [(path) => path.endsWith("sante/matrice_divergence_jensen_shannon.csv")]),
    {
      mode: "matrix",
      title: "matrice_divergence_jensen_shannon.csv",
      emptyMessage: "La matrice de divergence de Jensen-Shannon est indisponible."
    }
  );

  const suiviWordcloudFiles = findFiles(
    index,
    (path) => path.endsWith(".png") && path.includes("sante/wordclouds/")
  )
    .sort((left, right) => left.path.localeCompare(right.path, undefined, { numeric: true }))
    .map(({ path, file }) => ({
      file,
      title: path
        .replace(/^.*sante\/wordclouds\//, "")
        .replace("_wordcloud.png", "")
        .replaceAll("_", " ")
    }));

  renderImageGallery(
    resultContainers.suiviWordclouds,
    suiviWordcloudFiles,
    "Aucun nuage de mots disponible pour le suivi.",
    { previewKicker: "Trajectoire lexicale" }
  );
}


const CLES_PREPARATION_CORPUS = [
  "segment_size", "mode_segmentation", "segmenter_sur_ponctuation_forte",
  "iramuteq_classif_mode", "iramuteq_rst1", "iramuteq_rst2",
  "min_docfreq", "source_dictionnaire", "spacy_model", "spacy_batch_size",
  "lexique_utiliser_lemmes", "expression_utiliser_dictionnaire",
  "methode_dictionnaire_expressions", "utiliser_add_expression",
  "expression_annotations", "nettoyage_caracteres", "supprimer_ponctuation",
  "supprimer_chiffres", "supprimer_apostrophes", "remplacer_tirets_espaces",
  "retirer_stopwords", "filtrage_morpho", "pos_lexique_a_conserver",
  "morpho_exclure_etre_verbe", "morpho_exclure_avoir_verbe",
  "morpho_forcer_verbes_sup", "morpho_conserver_hors_lexique",
  "labbe_pretraitement_iramuteq"
];
const CHAMPS_PREPARATION_CORPUS = new Set([
  "segmentSize", "segmentMode",
  "minFreq", "dictionarySource", "spacyModel", "useLemmas", "useExpressions",
  "expressionMethod", "useAnnotationExpressions", "cleanChars",
  "removePunctuation", "removeDigits", "removeApostrophes",
  "replaceHyphen", "removeStopwords", "morphoFilter", "posKeep", "posKeepSpacy",
  "excludeEtre", "excludeAvoir", "forceVerSup", "keepUnknownForms"
]);
const etatPreparationCorpus = {
  revision: 0, signature: "", signaturePrete: "", synthese: null,
  cacheId: "", minuterie: null, statut: "vide",
  corpusDejaImporte: false,
  dureeTraitementMs: null, preparationReutilisee: false,
  horloge: null, debutHorloge: 0, masquageDialogue: null,
  configurationEnCours: null, configurationValidee: null
};

function normaliserConfigurationImportCorpus(configuration) {
  // L'importation constitue des segments indépendamment du mode CHD.
  // La CHD double conserve ses options et recalculera les unités RST si nécessaire.
  return {
    ...configuration,
    iramuteq_classif_mode: "simple",
    iramuteq_rst1: 12,
    iramuteq_rst2: 14
  };
}

function signaturePreparationLocale(configuration) {
  const importation = normaliserConfigurationImportCorpus(configuration);
  const champs = {};
  CLES_PREPARATION_CORPUS.forEach((nom) => {
    champs[nom] = importation[nom] ?? null;
  });
  return JSON.stringify(champs);
}

function afficherDialogueTraitementImport(etat, message, avancement = null) {
  // Montrer les étapes réellement signalées par le moteur, sans progression fictive.
  if (!importCorpusProgressPanel) return;
  if (etatPreparationCorpus.masquageDialogue) {
    clearTimeout(etatPreparationCorpus.masquageDialogue);
    etatPreparationCorpus.masquageDialogue = null;
  }
  if (etat === "masque") {
    importCorpusProgressPanel.hidden = true;
    if (etatPreparationCorpus.horloge) clearInterval(etatPreparationCorpus.horloge);
    etatPreparationCorpus.horloge = null;
    etatPreparationCorpus.debutHorloge = 0;
    return;
  }
  const traitementEnCours = etat === "calcul" || etat === "lecture";
  if (traitementEnCours && !etatPreparationCorpus.debutHorloge) {
    etatPreparationCorpus.debutHorloge = performance.now();
    etatPreparationCorpus.horloge = setInterval(() => {
      if (!importCorpusProgressPanel.hidden && importCorpusProgressValue) {
        const secondes = Math.round((performance.now() - etatPreparationCorpus.debutHorloge) / 1000);
        const valeur = importCorpusProgressValue.dataset.avancement || "Traitement en cours";
        importCorpusProgressValue.textContent = `${valeur} · ${secondes} s écoulées`;
      }
    }, 1000);
  }
  if (!traitementEnCours && etatPreparationCorpus.horloge) {
    clearInterval(etatPreparationCorpus.horloge);
    etatPreparationCorpus.horloge = null;
    etatPreparationCorpus.debutHorloge = 0;
  }
  importCorpusProgressPanel.hidden = false;
  importCorpusProgressPanel.dataset.state = etat;
  if (importCorpusProgressClose) importCorpusProgressClose.hidden = traitementEnCours;
  if (importCorpusProgressTitle) {
    importCorpusProgressTitle.textContent = etat === "termine" ? "Importation terminée"
      : etat === "erreur" ? "Erreur d'importation" : "Importation du corpus";
  }
  if (importCorpusProgressMessage) importCorpusProgressMessage.textContent = message;
  if (importCorpusProgressBar) {
    if (Number.isFinite(avancement)) {
      importCorpusProgressBar.value = Math.max(0, Math.min(100, avancement));
    } else {
      importCorpusProgressBar.removeAttribute("value");
    }
  }
  if (importCorpusProgressValue) {
    const libelleAvancement = Number.isFinite(avancement)
      ? `${Math.round(avancement)} %` : "Traitement en cours";
    importCorpusProgressValue.dataset.avancement = libelleAvancement;
    const secondes = etatPreparationCorpus.debutHorloge
      ? Math.round((performance.now() - etatPreparationCorpus.debutHorloge) / 1000) : null;
    importCorpusProgressValue.textContent = secondes === null
      ? libelleAvancement : `${libelleAvancement} · ${secondes} s écoulées`;
  }
  if (etat === "termine") {
    // Une confirmation de fin reste brièvement lisible puis disparaît.
    etatPreparationCorpus.masquageDialogue = setTimeout(() => {
      if (importCorpusProgressPanel.dataset.state === "termine") {
        afficherDialogueTraitementImport("masque", "");
      }
    }, 5000);
  }
}


function construireRecapitulatifParametresImport(configuration) {
  // Afficher les réglages réellement validés, et non les choix modifiés depuis.
  const ouiNon = (valeur) => valeur ? "oui" : "non";
  const categorie = (valeurs) => Array.isArray(valeurs)
    ? (valeurs.length ? valeurs.join(", ") : "aucune")
    : String(valeurs || "aucune");
  const modesSegmentation = {
    iramuteq_3: "IRaMuTeQ",
    ponctuation_prioritaire: "ponctuation prioritaire",
    taille_fixe: "taille fixe"
  };
  const dictionnaires = {
    lexique_fr: "français (IRaMuTeQ)",
    lexique_en: "anglais (IRaMuTeQ)",
    lexique_sp: "espagnol (IRaMuTeQ)",
    lexique_it: "italien (IRaMuTeQ)"
  };
  const modeSegmentation = modesSegmentation[configuration.mode_segmentation]
    || String(configuration.mode_segmentation || "non précisé");
  const langueLexique = configuration.source_dictionnaire === "spacy"
    ? `spaCy (${configuration.spacy_model || "modèle non précisé"})`
    : dictionnaires[configuration.source_dictionnaire]
      || String(configuration.source_dictionnaire || "non précisé");
  const expressions = configuration.expression_utiliser_dictionnaire
    ? `oui (${configuration.methode_dictionnaire_expressions === "aho_corasick"
      ? "Aho-Corasick" : "méthode classique"})`
    : "non";
  const lignes = [
    ["Segmentation",
      `mode : ${modeSegmentation} ; taille : ${configuration.segment_size} ; fréquence minimale : ${configuration.min_docfreq}`],
    ["Dictionnaire",
      `langue/lexique : ${langueLexique} ; lemmatisation : ${ouiNon(configuration.lexique_utiliser_lemmes)} ; expressions : ${expressions} ; dictionnaire personnel : ${ouiNon(configuration.utiliser_add_expression)}`],
    ["Nettoyage",
      `caractères : ${ouiNon(configuration.nettoyage_caracteres)} ; ponctuation supprimée : ${ouiNon(configuration.supprimer_ponctuation)} ; chiffres supprimés : ${ouiNon(configuration.supprimer_chiffres)} ; élisions traitées : ${ouiNon(configuration.supprimer_apostrophes)} ; tirets remplacés : ${ouiNon(configuration.remplacer_tirets_espaces)} ; stopwords retirés : ${ouiNon(configuration.retirer_stopwords)}`],
    ["Morphosyntaxe",
      `filtrage : ${ouiNon(configuration.filtrage_morpho)} ; catégories actives : ${categorie(configuration.pos_lexique_a_conserver)} ; catégories supplémentaires : ${categorie(configuration.pos_lexique_supplementaires)}`],
    ["Formes particulières",
      `être → AUX : ${ouiNon(configuration.morpho_exclure_etre_verbe)} ; avoir → AUX : ${ouiNon(configuration.morpho_exclure_avoir_verbe)} ; verbes VER_SUP : ${ouiNon(configuration.morpho_forcer_verbes_sup)} ; formes inconnues (NR) conservées : ${ouiNon(configuration.morpho_conserver_hors_lexique)}`]
  ];
  return lignes;
}

function afficherRecapitulatifParametresImport(valide) {
  if (!preparationCorpusParametres || !preparationCorpusParametresContenu) return;
  const configuration = etatPreparationCorpus.configurationValidee;
  preparationCorpusParametres.hidden = !valide || !configuration;
  preparationCorpusParametresContenu.replaceChildren();
  if (preparationCorpusParametres.hidden) return;
  construireRecapitulatifParametresImport(configuration).forEach(([libelle, details]) => {
    const ligne = document.createElement("p");
    const titre = document.createElement("strong");
    titre.textContent = `${libelle} : `;
    ligne.append(titre, document.createTextNode(details));
    preparationCorpusParametresContenu.appendChild(ligne);
  });
}

function afficherSynthesePreparationCorpus() {
  if (!preparationCorpusSummary || !preparationCorpusStatus) return;
  if (nomCorpusImporte) {
    nomCorpusImporte.textContent = appState.corpusFileName || "Aucun corpus sélectionné";
  }
  clearContainer(preparationCorpusSummary);
  const resume = etatPreparationCorpus.synthese;
  const valide = etatPreparationCorpus.statut === "pret" && Boolean(resume);
  afficherRecapitulatifParametresImport(valide);
  if (valide) {
    const grille = document.createElement("div");
    grille.className = "summary-grid";
    const tempsImportation = etatPreparationCorpus.preparationReutilisee
      ? "Cache réutilisé"
      : formaterDureeTraitement(etatPreparationCorpus.dureeTraitementMs);
    const statistiques = [
      ["Durée de l'importation et du traitement", tempsImportation],
      ["Nombre de segments de texte", resume.n_segments],
      ["Nombre d'occurrences", resume.n_tokens],
      ["Nombre de formes", resume.n_formes],
      ["Nombre d'hapax", resume.n_hapax],
      ["Nombre de lemmes", resume.n_lemmes],
      ["Nombre de formes actives", resume.n_formes_actives],
      ["Nombre de formes supplémentaires", resume.n_formes_supplementaires]
    ];
    statistiques.forEach(([libelle, valeur]) => {
      const carte = document.createElement("article");
      carte.className = "summary-card";
      const titre = document.createElement("p");
      titre.className = "summary-label";
      titre.textContent = libelle;
      const nombre = document.createElement("strong");
      nombre.className = "summary-value";
      nombre.textContent = formatSummaryValue(valeur);
      carte.append(titre, nombre);
      grille.appendChild(carte);
    });
    preparationCorpusSummary.appendChild(grille);
    preparationCorpusStatus.textContent = "Statistiques générales calculées avant la classification CHD.";
  } else {
    preparationCorpusStatus.textContent = etatPreparationCorpus.statut === "calcul"
      ? "Préparation lexicale en cours : segmentation, dictionnaire et comptages avant la CHD..."
      : etatPreparationCorpus.statut === "erreur"
        ? etatPreparationCorpus.message || "Préparation indisponible : relancez le calcul."
        : appState.corpusText && etatPreparationCorpus.corpusDejaImporte
          ? "Corpus conservé : les nouveaux paramètres seront calculés automatiquement lors de la prochaine CHD."
          : appState.corpusText
            ? "Statistiques à actualiser après une modification des paramètres de préparation."
            : "Importez un corpus pour calculer sa synthèse avant la CHD.";
  }
  if (statutValidationImport) {
    statutValidationImport.textContent = valide
      ? "Corpus importé et préparé : paramètres validés. Vous pouvez lancer la CHD."
      : etatPreparationCorpus.statut === "calcul"
        ? "Validation en cours : le corpus est préparé avant toute classification."
        : etatPreparationCorpus.statut === "erreur"
          ? "Échec de préparation : vérifiez le message ci-dessous, puis validez à nouveau."
          : appState.corpusText && etatPreparationCorpus.corpusDejaImporte
            ? "Corpus déjà importé. Une nouvelle CHD est possible sans réimportation."
            : appState.corpusText
              ? "Importation non validée. Vérifiez les paramètres du corpus, puis cliquez sur « Importer »."
              : "Sélectionnez un fichier, puis validez les paramètres d'importation.";
  }
  if (validerImportCorpusBtn) {
    validerImportCorpusBtn.disabled = !appState.corpusText || appState.corpusLoading || etatPreparationCorpus.statut === "calcul";
    validerImportCorpusBtn.textContent = etatPreparationCorpus.statut === "calcul"
      ? "Importation en cours..."
      : "Importer";
  }
  document.querySelectorAll("[data-preparation-corpus-dialog-summary]").forEach((element) => {
    if (!valide) {
      element.textContent = preparationCorpusStatus.textContent;
      return;
    }
    const limite = Number(document.getElementById("iramuteqMaxFormes")?.value) || 20000;
    const formesDisponibles = Number(resume.n_formes_chd || 0);
    element.textContent =
      `Corpus : ${formatSummaryValue(resume.n_formes)} formes totales, ` +
      `${formatSummaryValue(resume.n_formes_actives)} formes actives, ` +
      `${formatSummaryValue(formesDisponibles)} formes dans la matrice CHD. ` +
      `Limite sélectionnée : ${formatSummaryValue(limite)} formes. ` +
      "La limite ne modifie pas le vocabulaire disponible.";
    if (document.getElementById("classificationMode")?.value === "double") {
      element.textContent += " En classification double, les unités RST sont reconstruites lors de la CHD : les effectifs de segments peuvent différer.";
    }
  });
}

function reinitialiserPreparationCorpus() {
  etatPreparationCorpus.revision += 1;
  if (etatPreparationCorpus.minuterie) clearTimeout(etatPreparationCorpus.minuterie);
  etatPreparationCorpus.minuterie = null;
  etatPreparationCorpus.signature = "";
  etatPreparationCorpus.signaturePrete = "";
  etatPreparationCorpus.synthese = null;
  etatPreparationCorpus.cacheId = "";
  etatPreparationCorpus.configurationValidee = null;
  etatPreparationCorpus.configurationEnCours = null;
  etatPreparationCorpus.statut = "vide";
  etatPreparationCorpus.corpusDejaImporte = false;
  etatPreparationCorpus.dureeTraitementMs = null;
  etatPreparationCorpus.preparationReutilisee = false;
  afficherDialogueTraitementImport("masque", "");
  afficherSynthesePreparationCorpus();
}

function invaliderImportationCorpus() {
  // Une modification des paramètres n'entraîne pas de calcul avant validation.
  etatPreparationCorpus.revision += 1;
  if (etatPreparationCorpus.minuterie) clearTimeout(etatPreparationCorpus.minuterie);
  etatPreparationCorpus.minuterie = null;
  etatPreparationCorpus.signature = "";
  etatPreparationCorpus.signaturePrete = "";
  etatPreparationCorpus.cacheId = "";
  etatPreparationCorpus.synthese = null;
  etatPreparationCorpus.configurationValidee = null;
  etatPreparationCorpus.configurationEnCours = null;
  etatPreparationCorpus.statut = "a_valider";
  etatPreparationCorpus.dureeTraitementMs = null;
  etatPreparationCorpus.preparationReutilisee = false;
  afficherDialogueTraitementImport("masque", "");
  afficherSynthesePreparationCorpus();
}

function programmerPreparationCorpus(delai = 0) {
  if (!appState.corpusText || appState.corpusLoading) return;
  let configuration;
  try {
    configuration = normaliserConfigurationImportCorpus(buildJobConfig("chd"));
  } catch (error) {
    etatPreparationCorpus.statut = "erreur";
    etatPreparationCorpus.message = `Configuration incomplète : ${error.message}`;
    afficherDialogueTraitementImport("erreur", etatPreparationCorpus.message);
    afficherSynthesePreparationCorpus();
    return;
  }
  const signature = signaturePreparationLocale(configuration);
  if (signature === etatPreparationCorpus.signaturePrete && etatPreparationCorpus.synthese) {
    etatPreparationCorpus.statut = "pret";
    etatPreparationCorpus.configurationValidee = configuration;
    afficherSynthesePreparationCorpus();
    afficherDialogueTraitementImport("termine",
      "Le corpus est déjà préparé. Aucun nouveau calcul n'a été lancé.", 100);
    return;
  }
  if (signature === etatPreparationCorpus.signature && etatPreparationCorpus.statut === "calcul") return;
  etatPreparationCorpus.signature = signature;
  etatPreparationCorpus.signaturePrete = "";
  etatPreparationCorpus.cacheId = "";
  etatPreparationCorpus.synthese = null;
  etatPreparationCorpus.configurationValidee = null;
  etatPreparationCorpus.configurationEnCours = configuration;
  etatPreparationCorpus.statut = "calcul";
  etatPreparationCorpus.dureeTraitementMs = null;
  etatPreparationCorpus.preparationReutilisee = false;
  afficherDialogueTraitementImport("calcul", "Initialisation de la préparation lexicale…");
  etatPreparationCorpus.revision += 1;
  const revision = etatPreparationCorpus.revision;
  if (etatPreparationCorpus.minuterie) clearTimeout(etatPreparationCorpus.minuterie);
  etatPreparationCorpus.minuterie = setTimeout(
    () => { void lancerPreparationCorpus(revision, configuration); }, delai
  );
  afficherSynthesePreparationCorpus();
}

function terminerPreparationCorpus(revision, jobId, resume, depuisCache, debutTraitement = null) {
  // La préparation est terminée seulement après la réception des statistiques.
  if (revision !== etatPreparationCorpus.revision) return;
  etatPreparationCorpus.cacheId = jobId;
  etatPreparationCorpus.signaturePrete = etatPreparationCorpus.signature;
  etatPreparationCorpus.synthese = resume;
  etatPreparationCorpus.configurationValidee = etatPreparationCorpus.configurationEnCours;
  etatPreparationCorpus.configurationEnCours = null;
  etatPreparationCorpus.statut = "pret";
  // Le temps porte sur la préparation réellement exécutée, pas sur un cache.
  const debutPreparation = etatPreparationCorpus.debutHorloge || debutTraitement;
  etatPreparationCorpus.preparationReutilisee = Boolean(depuisCache);
  etatPreparationCorpus.dureeTraitementMs = depuisCache || !Number.isFinite(debutPreparation)
    ? null
    : Math.max(0, performance.now() - debutPreparation);
  // Un corpus validé reste disponible pour de nouvelles CHD, même si les
  // paramètres de préparation sont modifiés entre deux analyses.
  etatPreparationCorpus.corpusDejaImporte = true;
  afficherSynthesePreparationCorpus();
  const nom = appState.corpusFileName || "corpus";
  const duree = Number.isFinite(debutTraitement)
    ? ` en ${((performance.now() - debutTraitement) / 1000).toFixed(1)} s` : "";
  afficherDialogueTraitementImport("termine",
    depuisCache
      ? `Corpus « ${nom} » : résultats précédents réutilisés, sans nouveau calcul.`
      : `Corpus « ${nom} » : préparation terminée${duree}.`,
    100);
}

async function lancerPreparationCorpus(revision, configuration) {
  if (revision !== etatPreparationCorpus.revision || !appState.corpusText) return;
  const invoquer = getTauriInvoke();
  if (!invoquer) {
    etatPreparationCorpus.statut = "erreur";
    etatPreparationCorpus.message = "Le moteur R n'est pas accessible pour cette préparation.";
    afficherDialogueTraitementImport("erreur", etatPreparationCorpus.message);
    afficherSynthesePreparationCorpus();
    return;
  }
  try {
    const session = await invoquer("start_corpus_preparation", {
      corpusName: appState.corpusFileName || "corpus.txt",
      corpusText: appState.corpusText,
      config: configuration
    });
    if (revision !== etatPreparationCorpus.revision) return;
    const jobId = String(session?.jobId || "");
    if (!jobId) throw new Error("Identifiant de préparation absent.");
    if (session?.reused === "completed" && session.summary) {
      // La réponse contient déjà les statistiques : aucune attente ni nouvelle requête.
      terminerPreparationCorpus(revision, jobId, session.summary, true);
      return;
    }
    const depuisCache = session?.reused === "completed";
    if (depuisCache) {
      afficherDialogueTraitementImport("calcul", "Récupération des résultats préparés…");
    }
    const debutTraitement = performance.now();
    let statut;
    do {
      // Interroger immédiatement : un corpus déjà préparé répond sans nouveau calcul.
      if (statut) await waitMs(1500);
      if (revision !== etatPreparationCorpus.revision) return;
      statut = await invoquer("read_corpus_preparation_status", { jobId });
      if (revision !== etatPreparationCorpus.revision) return;
      if (statut && !statut.completed) {
        const messageEtape = statut.message || "Préparation du corpus en cours…";
        preparationCorpusStatus.textContent = messageEtape;
        afficherDialogueTraitementImport("calcul", messageEtape,
          Number.isFinite(Number(statut.progress)) ? Number(statut.progress) : null);
      }
    } while (statut && !statut.completed);
    if (!statut?.success || !statut.summary) {
      throw new Error(statut?.message || "La préparation du corpus a échoué.");
    }
    terminerPreparationCorpus(revision, jobId, statut.summary, depuisCache, debutTraitement);
  } catch (error) {
    if (revision !== etatPreparationCorpus.revision) return;
    const message = String(error?.message || error);
    if (/préparation.*déjà en cours|préparation différée/i.test(message)) {
      // Un seul calcul préparatoire à la fois sur le serveur.
      etatPreparationCorpus.signature = "";
      etatPreparationCorpus.minuterie = setTimeout(() => programmerPreparationCorpus(0), 4000);
      return;
    }
    etatPreparationCorpus.statut = "erreur";
    etatPreparationCorpus.message = `Préparation impossible : ${message}`;
    afficherDialogueTraitementImport("erreur", etatPreparationCorpus.message);
    afficherSynthesePreparationCorpus();
  }
}

async function loadCorpusPreview(file, loadToken) {
  try {
    const text = await file.text();
    if (loadToken !== appState.corpusLoadToken) return false;
    const starredMetadata = extractStarredMetadataFromCorpusText(text);
    appState.corpusText = text;
    appState.afcStarredVariablesChoices = starredMetadata.variables;
    appState.corpusStarredDocs = starredMetadata.docs;
    appState.corpusStarredModalitiesByVariable = starredMetadata.modalitiesByVariable;
    const preview = text.slice(0, 4000).trim();
    corpusPreview.textContent = preview || "Le fichier est vide.";
    renderAfcStarredVariablesPickers(document, { resetSelection: true });
    renderSuiviControls(document, { resetSelection: true });
    return true;
  } catch (error) {
    if (loadToken !== appState.corpusLoadToken) return false;
    appState.corpusText = "";
    appState.afcStarredVariablesChoices = [];
    appState.corpusStarredDocs = [];
    appState.corpusStarredModalitiesByVariable = {};
    corpusPreview.textContent = "Impossible de lire un apercu du fichier.";
    renderAfcStarredVariablesPickers(document, { resetSelection: true });
    renderSuiviControls(document, { resetSelection: true });
    log(`[error] Lecture du fichier impossible: ${error.message}`);
    return false;
  }
}

function syncFieldValue(source, target) {
  if (!source || !target) return;
  if (source instanceof HTMLSelectElement && target instanceof HTMLSelectElement && source.multiple && target.multiple) {
    const selectedValues = new Set(Array.from(source.selectedOptions).map((option) => option.value));
    Array.from(target.options).forEach((option) => {
      option.selected = selectedValues.has(option.value);
    });
    return;
  }
  if (source instanceof HTMLInputElement && target instanceof HTMLInputElement) {
    if (source.type === "checkbox" || source.type === "radio") {
      target.checked = source.checked;
      return;
    }
  }
  if ("value" in target) {
    target.value = source.value;
    return;
  }

  if (source instanceof HTMLElement && target instanceof HTMLElement) {
    target.textContent = source.textContent;
  }
}

function applyDialogValuesToSource() {
  const dialogFields = chdConfigDialogContent.querySelectorAll("[data-source-id]");
  dialogFields.forEach((dialogField) => {
    const source = document.getElementById(dialogField.dataset.sourceId);
    if (!source) return;

    if (dialogField instanceof HTMLSelectElement && source instanceof HTMLSelectElement && dialogField.multiple && source.multiple) {
      const selectedValues = new Set(Array.from(dialogField.selectedOptions).map((option) => option.value));
      Array.from(source.options).forEach((option) => {
        option.selected = selectedValues.has(option.value);
      });
      source.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    if (dialogField instanceof HTMLInputElement && source instanceof HTMLInputElement) {
      if (dialogField.type === "checkbox" || dialogField.type === "radio") {
        source.checked = dialogField.checked;
        if (dialogField.type !== "radio" || dialogField.checked) {
          source.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } else {
        source.value = dialogField.value;
        source.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }

    if ("value" in dialogField && "value" in source) {
      source.value = dialogField.value;
      source.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  renderClassesModeCards(document);
  renderClassificationModeCards(document);
}

function applyDialogValues(dialogContent) {
  const dialogFields = dialogContent.querySelectorAll("[data-source-id]");
  dialogFields.forEach((dialogField) => {
    const source = document.getElementById(dialogField.dataset.sourceId);
    if (!source) return;

    if (dialogField instanceof HTMLSelectElement && source instanceof HTMLSelectElement && dialogField.multiple && source.multiple) {
      const selectedValues = new Set(Array.from(dialogField.selectedOptions).map((option) => option.value));
      Array.from(source.options).forEach((option) => {
        option.selected = selectedValues.has(option.value);
      });
      source.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    if (dialogField instanceof HTMLInputElement && source instanceof HTMLInputElement) {
      if (dialogField.type === "checkbox" || dialogField.type === "radio") {
        source.checked = dialogField.checked;
        if (dialogField.type !== "radio" || dialogField.checked) {
          source.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } else {
        source.value = dialogField.value;
        source.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }

    if ("value" in dialogField && "value" in source) {
      source.value = dialogField.value;
      source.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  renderClassesModeCards(document);
  renderClassificationModeCards(document);
}

function populateChdConfigDialog() {
  chdConfigDialogContent.innerHTML = "";

  chdConfigSourceCards.forEach((card) => {
    const clone = card.cloneNode(true);
    clone.removeAttribute("data-chd-config-source");

    clone.querySelectorAll("[id]").forEach((element) => {
      const originalId = element.id;
      element.dataset.sourceId = originalId;
      element.id = `${originalId}__dialog`;

      const source = document.getElementById(originalId);
      if (source) {
        syncFieldValue(source, element);
      }
    });

    clone.querySelectorAll("label[for]").forEach((label) => {
      label.htmlFor = `${label.htmlFor}__dialog`;
    });

    chdConfigDialogContent.appendChild(clone);
  });
}

function populateConfigDialog(dialogContent, sourceCards, suffix = "__dialog") {
  dialogContent.innerHTML = "";

  sourceCards.forEach((card) => {
    const clone = card.cloneNode(true);
    clone.removeAttribute("data-chd-config-source");
    clone.removeAttribute("data-simi-config-source");
    clone.removeAttribute("data-suivi-config-source");

    clone.querySelectorAll("[id]").forEach((element) => {
      const originalId = element.id;
      element.dataset.sourceId = originalId;
      element.id = `${originalId}${suffix}`;

      const source = document.getElementById(originalId);
      if (source) {
        syncFieldValue(source, element);
      }
    });

    clone.querySelectorAll("label[for]").forEach((label) => {
      label.htmlFor = `${label.htmlFor}${suffix}`;
    });

    clone.querySelectorAll("input[type='radio'][name]").forEach((radio) => {
      radio.name = `${radio.name}${suffix}`;
    });

    dialogContent.appendChild(clone);
  });
}

function resetChdConfigDialogScroll() {
  chdConfigDialog.scrollTop = 0;
  chdConfigDialogContent.scrollTop = 0;
  const dialogCard = chdConfigDialog.querySelector(".dialog-card");
  if (dialogCard) dialogCard.scrollTop = 0;
}

function openChdConfigDialog(modeInitial = "manuel") {
  if (!chdConfigDialog || !chdConfigDialogContent) {
    log("[error] Boîte de dialogue CHD introuvable dans l'interface.");
    return;
  }
  try {
    // La première importation est obligatoire, mais ne doit pas être
    // redemandée pour chaque nouvelle CHD sur le même corpus.
    const importationValidee = Boolean(appState.corpusText) &&
      etatPreparationCorpus.corpusDejaImporte;
    if (!importationValidee) {
      activateTopTab("corpus");
      afficherSynthesePreparationCorpus();
      log("[info] Validez une première fois l'importation du corpus avant de choisir les paramètres CHD.");
      return;
    }
    const signatureActuelle = signaturePreparationLocale(buildJobConfig("chd"));
    if (etatPreparationCorpus.signaturePrete !== signatureActuelle) {
      log("[info] Paramètres lexicaux modifiés : la prochaine CHD recalculera automatiquement la préparation, sans réimporter le corpus.");
    }
    // La segmentation, le dictionnaire et le nettoyage sont réglés uniquement
    // dans l'onglet « Importer le corpus ». La CHD conserve ses propres options.
    populateConfigDialog(chdConfigDialogContent, chdConfigSourceCards, "__dialog");
    // Le bouton d’origine définit le mode initial, sans modifier les réglages enregistrés.
    const selecteurMode = findClassesModeControl(chdConfigDialogContent, "classesMode");
    if (selecteurMode instanceof HTMLSelectElement) {
      selecteurMode.value = modeInitial === "discrimination_simple" ? "discrimination_simple" : "manuel";
    }
    renderAfcStarredVariablesPickers(chdConfigDialogContent);
    renderClassesModeCards(chdConfigDialogContent);
    renderClassificationModeCards(chdConfigDialogContent);
    afficherSynthesePreparationCorpus();

    if (typeof chdConfigDialog.showModal === "function") {
      chdConfigDialog.showModal();
    } else if (typeof chdConfigDialog.show === "function") {
      chdConfigDialog.show();
    } else {
      chdConfigDialog.setAttribute("open", "");
    }

    resetChdConfigDialogScroll();
    window.requestAnimationFrame(() => {
      resetChdConfigDialogScroll();
      window.requestAnimationFrame(resetChdConfigDialogScroll);
    });
  } catch (error) {
    log(`[error] Ouverture de la boîte CHD impossible : ${error?.message || String(error)}`);
  }
}

function closeChdConfigDialog() {
  if (chdConfigDialog.open) {
    chdConfigDialog.close();
  }
}

async function openSimiConfigDialog() {
  populateConfigDialog(simiConfigDialogContent, simiConfigSourceCards, "__simi_dialog");
  renderSimiTermsPickers(simiConfigDialogContent);
  if (typeof simiConfigDialog.showModal === "function") {
    simiConfigDialog.showModal();
  }
}

function closeSimiConfigDialog() {
  if (simiConfigDialog.open) {
    simiConfigDialog.close();
  }
}

function openSuiviConfigDialog() {
  populateConfigDialog(suiviConfigDialogContent, suiviConfigSourceCards, "__suivi_dialog");
  renderMorphoPickers(suiviConfigDialogContent);
  renderSuiviControls(suiviConfigDialogContent, { resetSelection: false });
  if (typeof suiviConfigDialog.showModal === "function") {
    suiviConfigDialog.showModal();
  }
}

function closeSuiviConfigDialog() {
  if (suiviConfigDialog.open) {
    suiviConfigDialog.close();
  }
}

function createMultimodalCompareAbDialogBoundControl(sourceId, suffix = "__compare_ab_dialog") {
  const source = document.getElementById(sourceId);
  if (!source) return null;
  const clone = source.cloneNode(true);
  clone.dataset.sourceId = sourceId;
  clone.id = `${sourceId}${suffix}`;
  syncFieldValue(source, clone);
  return clone;
}

function createMultimodalCompareAbDialogField(labelText, sourceId) {
  const wrapper = document.createElement("label");
  wrapper.className = "field";
  wrapper.append(document.createTextNode(labelText));
  const control = createMultimodalCompareAbDialogBoundControl(sourceId);
  if (control) {
    wrapper.appendChild(control);
  }
  return wrapper;
}

function createMultimodalCompareAbDialogCheckboxPair(title, leftConfig, rightConfig) {
  const section = document.createElement("div");

  const titleNode = document.createElement("span");
  titleNode.className = "field-label";
  titleNode.textContent = title;
  section.appendChild(titleNode);

  const grid = document.createElement("div");
  grid.className = "form-grid";

  [leftConfig, rightConfig].forEach((config) => {
    const label = document.createElement("label");
    label.className = "checkbox-field";
    const input = createMultimodalCompareAbDialogBoundControl(config.sourceId);
    if (input) {
      label.appendChild(input);
    }
    const text = document.createElement("span");
    text.textContent = config.label;
    label.appendChild(text);
    grid.appendChild(label);
  });

  section.appendChild(grid);
  return section;
}

function getMultimodalComparisonPreviewContainer(side) {
  return side === "b" ? multimodalComparePreviewB : multimodalComparePreviewA;
}

function renderMultimodalComparisonPreview(side) {
  const container = getMultimodalComparisonPreviewContainer(side);
  if (!container) return;

  clearContainer(container);

  const videoFile = getMultimodalComparisonVideoFile(side);
  const source = getMultimodalComparisonSource(side);
  const youtubeUrl = getMultimodalComparisonYoutubeUrl(side);
  const videoId = extractYouTubeVideoId(youtubeUrl);

  if (source?.kind === "youtube") {
    if (!youtubeUrl) {
      container.appendChild(createEmptyState(`Aperçu ${side.toUpperCase()} indisponible tant qu'aucune URL n'est renseignée.`));
      return;
    }
    if (!videoId) {
      container.appendChild(createEmptyState(`Impossible d'afficher l'aperçu ${side.toUpperCase()} : l'URL YouTube n'est pas reconnue.`));
      return;
    }
    const wrapper = document.createElement("div");
    wrapper.className = "multimodal-youtube-embed";
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
    iframe.title = `Lecteur YouTube comparaison ${side.toUpperCase()}`;
    iframe.loading = "lazy";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    wrapper.appendChild(iframe);
    container.appendChild(wrapper);
    return;
  }

  if (source?.kind === "video_file") {
    const nativePath = getResolvedMultimodalComparisonVideoPath(side, videoFile);
    const localUrl = maybeCreateLocalFileUrl(nativePath) || (videoFile ? createObjectUrl(videoFile) : "");
    if (!localUrl) {
      container.appendChild(createEmptyState(`Impossible d'afficher l'aperçu vidéo ${side.toUpperCase()}.`));
      return;
    }
    const video = document.createElement("video");
    video.className = "multimodal-compare-video-preview-player";
    video.src = localUrl;
    video.controls = true;
    video.preload = "metadata";
    video.playsInline = true;
    container.appendChild(video);
    return;
  }

  container.appendChild(createEmptyState(`Aperçu ${side.toUpperCase()} indisponible tant qu'aucune source n'est renseignée.`));
}

function updateMultimodalCompareAbDialogFaceMode(dialogRoot = multimodalCompareAbConfigDialogContent) {
  if (!dialogRoot) return;
  const anatomyModeField = dialogRoot.querySelector('[data-source-id="multimodalMotionAnatomyMode"]');
  const faceModeField = dialogRoot.querySelector('[data-source-id="multimodalMotionFaceAnalysisMode"]');
  if (!(faceModeField instanceof HTMLSelectElement)) return;
  const disableFaceMode = anatomyModeField instanceof HTMLSelectElement && anatomyModeField.value === "corps_entier";
  faceModeField.disabled = disableFaceMode;
  if (disableFaceMode) {
    faceModeField.value = "principal";
  }
}

function populateMultimodalCompareAbConfigDialog() {
  if (!multimodalCompareAbConfigDialogContent) return;
  multimodalCompareAbConfigDialogContent.innerHTML = "";

  const fragment = document.createDocumentFragment();

  const comparisonSection = document.createElement("article");
  comparisonSection.className = "card";
  comparisonSection.innerHTML = "<h3>Comparaison A/B</h3>";
  comparisonSection.appendChild(createMultimodalCompareAbDialogField("Cadence A/B", "multimodalCompareFrameRate"));
  const outputStatus = document.createElement("p");
  outputStatus.className = "readonly-field";
  outputStatus.textContent = `Dossier de sortie : ${getMultimodalComparisonOutputDir()}`;
  comparisonSection.appendChild(outputStatus);
  fragment.appendChild(comparisonSection);

  const audioSection = document.createElement("article");
  audioSection.className = "card";
  audioSection.innerHTML = "<h3>Audio</h3>";
  audioSection.appendChild(createMultimodalCompareAbDialogField("Facteur k des anomalies audio", "multimodalAudioAmplitudeFilterK"));
  const audioHelp = document.createElement("p");
  audioHelp.className = "readonly-field";
  audioHelp.textContent = "Lecture : moyenne ± k écart-type, sur des fenêtres d'1 seconde.";
  audioSection.appendChild(audioHelp);
  fragment.appendChild(audioSection);

  const renderSection = document.createElement("article");
  renderSection.className = "card";
  renderSection.innerHTML = "<h3>Rendu des images</h3>";
  renderSection.appendChild(createMultimodalCompareAbDialogCheckboxPair(
    "Qualité des images",
    { sourceId: "multimodalFrameQualityLow", label: "Définition standard (1024 px)" },
    { sourceId: "multimodalFrameQualityHigh", label: "Très haute définition (1920 px)" }
  ));
  fragment.appendChild(renderSection);

  const motionSection = document.createElement("article");
  motionSection.className = "card";
  motionSection.innerHTML = "<h3>Mouvements</h3>";
  motionSection.appendChild(createMultimodalCompareAbDialogField("Backend anatomique", "multimodalMotionAnatomyBackend"));
  motionSection.appendChild(createMultimodalCompareAbDialogField("Zone d'analyse", "multimodalMotionAnatomyMode"));
  motionSection.appendChild(createMultimodalCompareAbDialogField("Analyse des visages", "multimodalMotionFaceAnalysisMode"));
  fragment.appendChild(motionSection);

  multimodalCompareAbConfigDialogContent.appendChild(fragment);

  const anatomyModeField = multimodalCompareAbConfigDialogContent.querySelector('[data-source-id="multimodalMotionAnatomyMode"]');
  anatomyModeField?.addEventListener("change", () => {
    updateMultimodalCompareAbDialogFaceMode(multimodalCompareAbConfigDialogContent);
  });
  updateMultimodalCompareAbDialogFaceMode(multimodalCompareAbConfigDialogContent);
}

function openMultimodalCompareAbConfigDialog() {
  if (!multimodalCompareAbConfigDialog || !multimodalCompareAbConfigDialogContent) return;
  try {
    populateMultimodalCompareAbConfigDialog();
    if (typeof multimodalCompareAbConfigDialog.showModal === "function") {
      multimodalCompareAbConfigDialog.showModal();
    } else if (typeof multimodalCompareAbConfigDialog.show === "function") {
      multimodalCompareAbConfigDialog.show();
    } else {
      multimodalCompareAbConfigDialog.setAttribute("open", "");
    }
  } catch (error) {
    log(`[error] Ouverture de la boîte de dialogue Comparaison A/B impossible : ${error?.message || String(error)}`);
  }
}

function closeMultimodalCompareAbConfigDialog() {
  if (multimodalCompareAbConfigDialog?.open) {
    multimodalCompareAbConfigDialog.close();
  }
}

function buildExportsIndex(fileList) {
  const entries = fileList.map((file) => ({
    file,
    relativePath: getRelativePath(file),
    normalizedPath: normalizePath(getRelativePath(file))
  }));

  const index = new Map(entries.map((entry) => [entry.normalizedPath, entry.file]));

  return { entries, index };
}

function findFile(index, predicates) {
  for (const [path, file] of index.entries()) {
    if (predicates.some((predicate) => predicate(path))) {
      return file;
    }
  }
  return null;
}

function findFiles(index, predicate) {
  return Array.from(index.entries())
    .filter(([path]) => predicate(path))
    .map(([path, file]) => ({ path, file }));
}

async function safeRenderExportSection(label, renderCallback) {
  try {
    await renderCallback();
    return true;
  } catch (error) {
    log(`[error] Rendu exports impossible (${label}) : ${error?.message || String(error)}`);
    return false;
  }
}

async function renderSpecificitiesExports(index) {
  const summaryFile = findFile(index, [(path) => path.endsWith("resume_specificites.json")]);
  const tableFile = findFile(index, [(path) => path.endsWith("specificites_terme_modalites.csv")]);
  const plotFile = findFile(index, [(path) => path.endsWith("graphique_specificites.png")]);

  if (!summaryFile && !tableFile && !plotFile) {
    setContainerEmptyState(resultContainers.specificitiesSummary, "Ouvrez une analyse de spécificités depuis l'arborescence.");
    setContainerEmptyState(resultContainers.specificitiesTermTable, "Aucun tableau de spécificités chargé.");
    setContainerEmptyState(resultContainers.specificitiesPlot, "Aucun graphique de spécificités chargé.");
    return false;
  }

  if (summaryFile) {
    const summary = JSON.parse(await summaryFile.text());
    clearContainer(resultContainers.specificitiesSummary);
    const metrics = [
      ["Terme", summary.term],
      ["Modalités comparées", summary.variable_label],
      ["Indice", summary.index_label],
      ["Nombre de modalités", summary.n_modalities],
      ["Modalité la plus spécifique", summary.best_modality],
      ["Score maximal", summary.best_score]
    ];
    const grid = document.createElement("div");
    grid.className = "summary-grid";
    metrics.forEach(([label, value]) => {
      const card = document.createElement("article");
      card.className = "summary-card";
      const title = document.createElement("p");
      title.className = "summary-label";
      title.textContent = label;
      const body = document.createElement("strong");
      body.className = "summary-value";
      body.textContent = formatSummaryValue(value);
      card.append(title, body);
      grid.appendChild(card);
    });
    resultContainers.specificitiesSummary.appendChild(grid);
  }

  if (tableFile) {
    const displayedTable = omitParsedColumns(parseCsv(await tableFile.text()), [
      "tokens_modalite",
      "tokens_corpus",
      "frequence_relative_pour_mille"
    ]);
    renderTable(resultContainers.specificitiesTermTable, displayedTable, {
      title: "specificites_terme_modalites.csv",
      maxRows: 500,
      emptyMessage: "Aucun résultat de spécificité disponible.",
      cellClassName: classePValueSpecificites
    });
  }
  renderImage(resultContainers.specificitiesPlot, plotFile, "Graphique des spécificités par modalité");
  makeResultImagePreviewable(resultContainers.specificitiesPlot, "Calcul de spécificités", "Lexicométrie");
  return true;
}

function renderChronologySegmentsTable(container, parsed) {
  if (!clearContainer(container)) return;
  if (!parsed?.headers?.length || !parsed?.rows?.length) {
    setContainerEmptyState(
      container,
      "Aucun segment associé n’est disponible. Relancez la CHD avec la version actuelle pour créer cet export."
    );
    return;
  }

  const headerIndexes = new Map(
    parsed.headers.map((header, index) => [String(header || "").trim().toLocaleLowerCase(), index])
  );
  const periodIndex = headerIndexes.get("periode");
  const comparisonIndex = headerIndexes.get("modalite_comparaison");
  const classIndex = headerIndexes.get("classe");
  const controls = document.createElement("div");
  controls.className = "chronology-segment-filters";
  const tableContainer = document.createElement("div");
  const status = document.createElement("p");
  status.className = "muted";

  const createSelect = (labelText, columnIndex) => {
    const label = document.createElement("label");
    label.textContent = labelText;
    const select = document.createElement("select");
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "Toutes";
    select.appendChild(allOption);
    if (Number.isInteger(columnIndex)) {
      const values = [...new Set(parsed.rows.map((row) => String(row[columnIndex] || "").trim()).filter(Boolean))]
        .sort((left, right) => left.localeCompare(right, "fr", { numeric: true }));
      values.forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
      });
    }
    label.appendChild(select);
    controls.appendChild(label);
    return select;
  };

  const periodSelect = createSelect("Période", periodIndex);
  const comparisonSelect = createSelect("Modalité", comparisonIndex);
  const classSelect = createSelect("Classe", classIndex);
  const searchLabel = document.createElement("label");
  searchLabel.textContent = "Rechercher";
  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.placeholder = "Mot ou expression dans les segments";
  searchInput.autocomplete = "off";
  searchLabel.appendChild(searchInput);
  controls.appendChild(searchLabel);

  const applyFilters = () => {
    const query = String(searchInput.value || "").trim().toLocaleLowerCase();
    const rows = parsed.rows.filter((row) => {
      if (periodSelect.value && String(row[periodIndex] || "") !== periodSelect.value) return false;
      if (comparisonSelect.value && String(row[comparisonIndex] || "") !== comparisonSelect.value) return false;
      if (classSelect.value && String(row[classIndex] || "") !== classSelect.value) return false;
      return !query || row.some((cell) => String(cell || "").toLocaleLowerCase().includes(query));
    });
    status.textContent = `${rows.length} segment(s) correspondant aux filtres. Jusqu’à 300 lignes sont affichées.`;
    renderTable(tableContainer, { headers: parsed.headers, rows }, {
      maxRows: 300,
      emptyMessage: "Aucun segment ne correspond aux filtres sélectionnés."
    });
  };

  [periodSelect, comparisonSelect, classSelect].forEach((select) => {
    select.addEventListener("change", applyFilters);
  });
  searchInput.addEventListener("input", applyFilters);
  container.append(controls, status, tableContainer);
  applyFilters();
}

async function renderChronologyExports(index) {
  const summaryFile = findFile(index, [(path) => path.endsWith("resume_chronologie.json")]);
  let summary = null;
  if (summaryFile) {
    summary = JSON.parse(await summaryFile.text());
  }
  const isIramuteqView = String(summary?.analysis_mode || "crossed") === "iramuteq";
  const percentagesName = isIramuteqView ? "vue_chronologique_proportions.csv" : "chronologie_croisee_pourcentages.csv";
  const chi2Name = isIramuteqView ? "vue_chronologique_chi2.csv" : "chronologie_croisee_chi2.csv";
  const detailName = isIramuteqView ? "vue_chronologique_test_global.csv" : "chronologie_croisee_residus.csv";
  const primaryPlotName = isIramuteqView ? "vue_chronologique_proportions.png" : "chronologie_croisee_evolution.png";
  const secondaryPlotName = isIramuteqView ? "vue_chronologique_chi2.png" : "chronologie_croisee_residus.png";
  const percentagesFile = findFile(index, [(path) => path.endsWith(percentagesName)]);
  const chi2File = findFile(index, [(path) => path.endsWith(chi2Name)]);
  const residualsFile = findFile(index, [(path) => path.endsWith(detailName)]);
  const segmentsFile = findFile(index, [(path) => path.endsWith("chronologie_croisee_segments.csv")]);
  const evolutionPlot = findFile(index, [(path) => path.endsWith(primaryPlotName)]);
  const residualsPlot = findFile(index, [(path) => path.endsWith(secondaryPlotName)]);

  if (!summaryFile && !percentagesFile && !evolutionPlot) {
    setContainerEmptyState(resultContainers.chronologySummary, "Ouvrez une analyse chronologique depuis l'arborescence.");
    setContainerEmptyState(resultContainers.chronologyEvolutionPlot, "Aucun graphique d'évolution chargé.");
    setContainerEmptyState(resultContainers.chronologyResidualsPlot, "Aucune carte des écarts chargée.");
    setContainerEmptyState(resultContainers.chronologyPercentagesTable, "Aucun tableau chronologique chargé.");
    setContainerEmptyState(resultContainers.chronologySegmentsTable, "Aucun segment chronologique chargé.");
    setContainerEmptyState(resultContainers.chronologyChi2Table, "Aucun test χ² chronologique chargé.");
    setContainerEmptyState(resultContainers.chronologyResidualsTable, "Aucun tableau des écarts chargé.");
    return false;
  }

  if (summary) {
    clearContainer(resultContainers.chronologySummary);
    const metrics = [
      ["Mode", summary.analysis_mode_label],
      ["Variable temporelle", summary.time_variable_label],
      ["Périodes", summary.n_periods],
      ["Classes CHD", summary.n_classes],
      ["UCE analysées", summary.n_uce],
      ["Textes représentés", summary.n_documents]
    ];
    if (!isIramuteqView) {
      metrics.splice(2, 0, ["Variable de comparaison", summary.comparison_variable_label]);
      metrics.splice(4, 0, ["Modalités comparées", summary.n_comparison_modalities]);
    }
    const grid = document.createElement("div");
    grid.className = "summary-grid";
    metrics.forEach(([label, value]) => {
      const card = document.createElement("article");
      card.className = "summary-card";
      const title = document.createElement("p");
      title.className = "summary-label";
      title.textContent = label;
      const body = document.createElement("strong");
      body.className = "summary-value";
      body.textContent = formatSummaryValue(value);
      card.append(title, body);
      grid.appendChild(card);
    });
    resultContainers.chronologySummary.appendChild(grid);
  }

  const labels = isIramuteqView
    ? {
        page: "Vue chronologique IRaMuTeQ",
        primaryPlot: "Proportions par modalité",
        primaryCopy: "Répartition des classes dans chaque modalité de la variable sélectionnée.",
        secondaryPlot: "χ² par classe et modalité",
        secondaryCopy: "Le bleu indique une surreprésentation de la classe ; le rouge une sous-représentation.",
        primaryTable: "Effectifs et proportions",
        chi2Table: "χ² par classe et modalité",
        detailTable: "Test χ² global"
      }
    : {
        page: "Analyse chronologique croisée",
        primaryPlot: "Évolution des classes",
        primaryCopy: "Pourcentage de chaque classe dans chaque couple période × modalité de comparaison.",
        secondaryPlot: "Écarts aux effectifs attendus",
        secondaryCopy: "Le bleu indique une surreprésentation de la classe ; le rouge une sous-représentation.",
        primaryTable: "Effectifs et pourcentages",
        chi2Table: "Tests χ² chronologiques",
        detailTable: "Détail des écarts"
      };
  const dynamicLabels = {
    chronologyResultsTitle: labels.page,
    chronologyPrimaryPlotTitle: labels.primaryPlot,
    chronologyPrimaryPlotCopy: labels.primaryCopy,
    chronologySecondaryPlotTitle: labels.secondaryPlot,
    chronologySecondaryPlotCopy: labels.secondaryCopy,
    chronologyPrimaryTableTitle: labels.primaryTable,
    chronologyChi2TableTitle: labels.chi2Table,
    chronologyDetailTableTitle: labels.detailTable
  };
  Object.entries(dynamicLabels).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });
  const primaryTableCard = document.getElementById("chronologyPrimaryTableCard");
  const segmentsCard = document.getElementById("chronologySegmentsCard");
  if (primaryTableCard) primaryTableCard.hidden = !isIramuteqView;
  if (segmentsCard) segmentsCard.hidden = isIramuteqView;

  renderImage(resultContainers.chronologyEvolutionPlot, evolutionPlot, labels.primaryPlot);
  renderImage(resultContainers.chronologyResidualsPlot, residualsPlot, labels.secondaryPlot);
  makeResultImagePreviewable(resultContainers.chronologyEvolutionPlot, labels.primaryPlot, labels.page);
  makeResultImagePreviewable(resultContainers.chronologyResidualsPlot, labels.secondaryPlot, labels.page);

  if (isIramuteqView) {
    await renderCsvFromFile(resultContainers.chronologyPercentagesTable, percentagesFile, {
      title: percentagesName,
      maxRows: 1000,
      emptyMessage: "Aucun pourcentage chronologique disponible."
    });
  } else if (segmentsFile) {
    renderChronologySegmentsTable(resultContainers.chronologySegmentsTable, parseCsv(await segmentsFile.text()));
  } else {
    setContainerEmptyState(
      resultContainers.chronologySegmentsTable,
      "Aucun segment associé n’est disponible. Relancez la CHD avec la version actuelle pour créer cet export."
    );
  }
  await renderCsvFromFile(resultContainers.chronologyChi2Table, chi2File, {
    title: chi2Name,
    maxRows: 500,
    emptyMessage: "Aucun test χ² chronologique calculable."
  });
  await renderCsvFromFile(resultContainers.chronologyResidualsTable, residualsFile, {
    title: detailName,
    maxRows: 1000,
    emptyMessage: "Aucun résidu chronologique calculable."
  });
  return true;
}

// Ne pas partager le moteur Cytoscape avec le graphe de similitudes principal.
let instanceBurtCytoscape = null;
let donneesBurtReseau = null;
let versionBurtReseau = 0;
let minuterieAnimationMotsPontsBurt = null;
let animationMotsPontsBurtActive = !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

// Un contour pulsé, sans disparition des mots ni clignotement des étiquettes.
// Le PNG demeure statique et les mesures lexicales ne sont jamais modifiées.
function arreterAnimationMotsPontsBurt() {
  if (minuterieAnimationMotsPontsBurt !== null) {
    window.clearInterval(minuterieAnimationMotsPontsBurt);
    minuterieAnimationMotsPontsBurt = null;
  }
  const cy = instanceBurtCytoscape;
  if (cy && !cy.destroyed?.()) {
    cy.nodes(".simi-burt-pulsation").removeClass("simi-burt-pulsation");
  }
}

function synchroniserAnimationMotsPontsBurt() {
  const cy = instanceBurtCytoscape;
  const bouton = document.getElementById("simiBurtBlinkToggle");
  const description = document.getElementById("simiBurtBlinkDescription");
  const panneau = document.querySelector('[data-panel="similitudes"]');
  const sousPanneau = document.querySelector('[data-simi-subpanel="burt"]');
  const peutAfficher = Boolean(cy && !cy.destroyed?.() &&
    !panneau?.hidden && !sousPanneau?.hidden);
  const stricts = peutAfficher
    ? cy.nodes('node[type = "mot"][pont = 1]') : null;
  const liaisons = peutAfficher
    ? cy.nodes('node[type = "mot"][liaison = 1]') : null;
  // Quand il n'y a pas de pont strict, seule la liaison orange est animée ;
  // cela ne constitue pas un point d'articulation.
  const animes = stricts?.length ? stricts : liaisons;
  const nature = stricts?.length ? "mots-ponts stricts" : "mots de liaison";
  const reduireMouvement = Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
  if (bouton) {
    bouton.disabled = !animes?.length;
    bouton.textContent = animationMotsPontsBurtActive
      ? "Arrêter le clignotement" : "Faire clignoter les mots";
    bouton.setAttribute("aria-pressed", String(animationMotsPontsBurtActive));
  }
  if (description) {
    description.textContent = !animes?.length
      ? "Aucun mot-pont strict ni mot de liaison à signaler dans ce réseau."
      : reduireMouvement && !animationMotsPontsBurtActive
        ? "Animation désactivée pour respecter la préférence de réduction des mouvements."
        : animes.length + " " + nature + " " +
          (animationMotsPontsBurtActive ? "signalés par un contour pulsé." :
            "avec un contour fixe (animation arrêtée).");
  }
  arreterAnimationMotsPontsBurt();
  if (!peutAfficher || !animationMotsPontsBurtActive || !animes?.length) return;
  let phaseVisible = false;
  minuterieAnimationMotsPontsBurt = window.setInterval(() => {
    if (cy.destroyed?.() || panneau?.hidden || sousPanneau?.hidden) {
      arreterAnimationMotsPontsBurt();
      return;
    }
    phaseVisible = !phaseVisible;
    if (phaseVisible) animes.addClass("simi-burt-pulsation");
    else animes.removeClass("simi-burt-pulsation");
  }, 900);
}

function detruireReseauBurtInteractif() {
  arreterAnimationMotsPontsBurt();
  versionBurtReseau += 1;
  if (instanceBurtCytoscape && typeof instanceBurtCytoscape.destroy === "function") {
    if (!instanceBurtCytoscape.destroyed?.()) instanceBurtCytoscape.destroy();
  }
  instanceBurtCytoscape = null;
  donneesBurtReseau = null;
  const cadre = document.getElementById("simiBurtNetwork");
  const statut = document.getElementById("simiBurtNetworkStatus");
  const legende = document.getElementById("simiBurtNetworkLegend");
  if (legende) legende.replaceChildren();
  if (cadre) cadre.replaceChildren();
  if (statut) statut.textContent = "";
}

// La vue réseau est un sous-ensemble lisible ; les statistiques R restent
// calculées sur tous les sommets et tous les liens retenus après le seuil.
function preparerElementsReseauBurt(statistiques, liens) {
  const indiceMot = headerIndex(statistiques.headers, ["mot"]);
  const indiceGroupe = headerIndex(statistiques.headers, ["communaute"]);
  const indicePont = headerIndex(statistiques.headers, ["mot_pont"]);
  const indiceArticulation = headerIndex(statistiques.headers, ["point_articulation"]);
  const indiceLiaison = headerIndex(statistiques.headers, ["liaison_prioritaire"]);
  const indiceFrequence = headerIndex(statistiques.headers, ["frequence"]);
  const indiceContrainte = headerIndex(statistiques.headers, ["contrainte_burt"]);
  const indiceVoisins = headerIndex(statistiques.headers, ["communautes_voisines"]);
  const indiceInter = headerIndex(statistiques.headers, ["intermediarite"]);
  const indiceLiensEx = headerIndex(statistiques.headers, ["liens_intercommunautaires"]);

  if ([indiceMot, indiceGroupe, indicePont, indiceArticulation, indiceLiaison]
      .some((indice) => indice < 0)) {
    throw new Error(
      "Les résultats précédents ne contiennent pas les nouveaux indicateurs " +
      "d'articulation. Relancez une analyse de similitudes."
    );
  }
  const estVrai = (valeur) => /^true$/i.test(String(valeur ?? "").trim());
  const tousLesMots = statistiques.rows.map((ligne) => ({
    mot: String(ligne[indiceMot] ?? "").trim(),
    groupe: Math.round(parseTableNumber(ligne[indiceGroupe])),
    pont: estVrai(ligne[indicePont]),
    articulation: estVrai(ligne[indiceArticulation]),
    liaison: estVrai(ligne[indiceLiaison]),
    frequence: indiceFrequence < 0 ? 0 : parseTableNumber(ligne[indiceFrequence]),
    contrainte: indiceContrainte < 0 ? Number.NaN : parseTableNumber(ligne[indiceContrainte]),
    groupesVoisins: indiceVoisins < 0 ? "" : String(ligne[indiceVoisins] ?? ""),
    intermediarite: indiceInter < 0 ? Number.NaN : parseTableNumber(ligne[indiceInter]),
    liensExternes: indiceLiensEx < 0 ? 0 : parseTableNumber(ligne[indiceLiensEx])
  })).filter((mot) => mot.mot && Number.isFinite(mot.groupe));
  const index = new Map(tousLesMots.map((mot) => [mot.mot, mot]));

  const indiceMot1 = headerIndex(liens.headers, ["mot_1"]);
  const indiceMot2 = headerIndex(liens.headers, ["mot_2"]);
  const indicePoids = headerIndex(liens.headers, ["poids"]);
  if ([indiceMot1, indiceMot2, indicePoids].some((indice) => indice < 0)) {
    throw new Error("Le CSV des liens ne contient pas les colonnes attendues.");
  }
  const toutesAretes = liens.rows.map((ligne) => ({
    source: String(ligne[indiceMot1] ?? "").trim(),
    target: String(ligne[indiceMot2] ?? "").trim(),
    poids: parseTableNumber(ligne[indicePoids])
  })).filter((lien) =>
    lien.source !== lien.target && index.has(lien.source) &&
    index.has(lien.target) && Number.isFinite(lien.poids) && lien.poids > 0
  );

  // Les points d'articulation ont été établis sur le graphe complet en R.
  // La vue est un extrait explicatif : ne jamais recalculer leur statut ici.
  const importance = (mot) => Math.max(0, mot.intermediarite || 0);
  const ponts = tousLesMots.filter((mot) => mot.pont)
    .sort((a, b) => importance(b) - importance(a));
  const liaisons = tousLesMots.filter((mot) => mot.liaison)
    .sort((a, b) => importance(b) - importance(a));
  const prioritaires = [...ponts.slice(0, 8), ...liaisons.slice(0, 6)];
  const selection = new Set(prioritaires.map((mot) => mot.mot));

  // Préserver les voisinages qui matérialisent la traversée des communautés.
  const proches = (mot) => toutesAretes.flatMap((lien) => {
    const autre = lien.source === mot.mot ? lien.target
      : lien.target === mot.mot ? lien.source : "";
    return autre ? [{ mot: index.get(autre), poids: lien.poids }] : [];
  }).sort((a, b) => b.poids - a.poids);
  for (const mot of prioritaires) {
    const groupesVus = new Set();
    for (const voisin of proches(mot)) {
      if (groupesVus.has(voisin.mot.groupe)) continue;
      selection.add(voisin.mot.mot);
      groupesVus.add(voisin.mot.groupe);
      if (selection.size >= 24) break;
    }
    if (selection.size >= 24) break;
  }

  // Des îlots peuplés sont plus lisibles qu'un amas de mots fréquents.
  const groupesCandidats = [...new Set(tousLesMots.map((mot) => mot.groupe))]
    .map((groupe) => ({
      groupe,
      utilite: tousLesMots.filter((mot) => mot.groupe === groupe &&
        (mot.pont || mot.liaison)).length,
      force: tousLesMots.filter((mot) => mot.groupe === groupe)
        .reduce((maximum, mot) => Math.max(maximum, mot.frequence || 0), 0)
    }))
    .sort((a, b) => b.utilite - a.utilite || b.force - a.force)
    .slice(0, 6).map((entree) => entree.groupe);
  const groupesRetenus = new Set([
    ...prioritaires.map((mot) => mot.groupe),
    ...groupesCandidats
  ]);
  for (const groupe of groupesRetenus) {
    const mots = tousLesMots.filter((mot) => mot.groupe === groupe)
      .sort((a, b) => (b.frequence || 0) - (a.frequence || 0) ||
        a.mot.localeCompare(b.mot, "fr"));
    for (const mot of mots.slice(0, 4)) selection.add(mot.mot);
  }
  // Les termes prioritaires sont inamovibles lors de la limitation graphique.
  const selectionPrioritaire = new Set(prioritaires.map((mot) => mot.mot));
  const retenus = [...selection].sort((a, b) => {
    const x = index.get(a), y = index.get(b);
    return Number(selectionPrioritaire.has(b)) - Number(selectionPrioritaire.has(a)) ||
      importance(y) - importance(x) || (y.frequence || 0) - (x.frequence || 0);
  }).slice(0, 36);
  const visibles = new Set(retenus);
  const motsVisibles = tousLesMots.filter((mot) => visibles.has(mot.mot));
  const groupes = [...new Set(motsVisibles.map((mot) => mot.groupe))]
    .sort((a, b) => a - b);
  const couleurs = [
    "#397DB9", "#2B947A", "#9369A5", "#B68437",
    "#CC6B75", "#6F8E44", "#4A8492", "#A97856"
  ];
  const palette = new Map(groupes.map((groupe, indice) => [
    groupe, couleurs[indice % couleurs.length]
  ]));
  const candidates = toutesAretes.filter((lien) =>
    visibles.has(lien.source) && visibles.has(lien.target)
  );
  const estExterne = (lien) =>
    index.get(lien.source).groupe !== index.get(lien.target).groupe;
  const estPrioritaire = (lien) =>
    selectionPrioritaire.has(lien.source) || selectionPrioritaire.has(lien.target);
  const classer = (a, b) =>
    (Number(estPrioritaire(b)) - Number(estPrioritaire(a))) ||
    b.poids - a.poids;
  // Afficher les vrais liens intercommunautaires sans les confondre
  // avec les connexions internes. Le sous-graphe reste volontairement réduit.
  const externes = candidates.filter(estExterne).sort(classer).slice(0, 14);
  const internes = candidates.filter((lien) => !estExterne(lien))
    .sort(classer);
  const quotaParGroupe = new Map();
  const internesVisibles = [];
  for (const lien of internes) {
    const groupe = index.get(lien.source).groupe;
    if ((quotaParGroupe.get(groupe) || 0) >= 7) continue;
    internesVisibles.push(lien);
    quotaParGroupe.set(groupe, (quotaParGroupe.get(groupe) || 0) + 1);
    if (internesVisibles.length >= 42) break;
  }
  const aretesVisibles = [...internesVisibles, ...externes];
  const maxPoids = Math.max(1, ...aretesVisibles.map((lien) => lien.poids));

  // Positions reproductibles des îlots, indépendantes de la densité des liens.
  // Les contours des communautés restent regroupés même avec des liens externes.
  const nombreGroupes = groupes.length;
  const rayonCentres = nombreGroupes <= 2 ? 300 : 350 + 35 * nombreGroupes;
  const centres = new Map(groupes.map((groupe, numero) => {
    const angle = 2 * Math.PI * numero / Math.max(1, nombreGroupes);
    return [groupe, nombreGroupes === 1
      ? { x: 0, y: 0 }
      : { x: rayonCentres * Math.cos(angle), y: rayonCentres * Math.sin(angle) }];
  }));
  const positions = new Map();
  for (const groupe of groupes) {
    const membres = motsVisibles.filter((mot) => mot.groupe === groupe)
      .sort((a, b) => Number(b.pont || b.liaison) - Number(a.pont || a.liaison) ||
        importance(b) - importance(a));
    const centre = centres.get(groupe);
    for (let indice = 0; indice < membres.length; indice++) {
      const moitie = Math.ceil(membres.length / 2);
      const premierAnneau = indice < moitie;
      const place = premierAnneau ? indice : indice - moitie;
      const total = premierAnneau ? moitie : Math.max(1, membres.length - moitie);
      const angle = (2 * Math.PI * place / Math.max(1, total)) -
        Math.PI / 2 + (premierAnneau ? 0 : 0.35);
      const rayon = membres.length === 1 ? 0 : premierAnneau ? 112 : 53;
      positions.set(membres[indice].mot, {
        x: centre.x + rayon * Math.cos(angle),
        y: centre.y + rayon * Math.sin(angle)
      });
    }
  }

  const elements = [
    ...groupes.map((groupe) => ({
      data: {
        id: "burt-groupe-" + groupe,
        type: "groupe",
        label: "Communauté " + groupe,
        couleur: palette.get(groupe)
      }
    })),
    ...motsVisibles.map((mot) => ({
      data: {
        id: mot.mot,
        type: "mot",
        parent: "burt-groupe-" + mot.groupe,
        label: mot.mot,
        couleur: palette.get(mot.groupe),
        groupe: mot.groupe,
        pont: mot.pont ? 1 : 0,
        articulation: mot.articulation ? 1 : 0,
        liaison: mot.liaison ? 1 : 0,
        taille: mot.pont ? 38 : mot.liaison ? 32 : 22,
        contrainte: mot.contrainte,
        groupesVoisins: mot.groupesVoisins,
        intermediarite: mot.intermediarite,
        liensExternes: mot.liensExternes
      },
      position: positions.get(mot.mot)
    })),
    ...aretesVisibles.map((lien, indice) => ({
      data: {
        id: "burt-lien-" + indice,
        source: lien.source,
        target: lien.target,
        poids: lien.poids,
        externe: estExterne(lien) ? 1 : 0,
        largeur: estExterne(lien)
          ? 1.8 + 1.9 * Math.sqrt(lien.poids / maxPoids)
          : 0.65 + 0.85 * Math.sqrt(lien.poids / maxPoids)
      }
    }))
  ];
  return {
    elements,
    nombreMots: tousLesMots.length,
    nombreLiens: toutesAretes.length,
    affichesMots: motsVisibles.length,
    affichesLiens: aretesVisibles.length,
    pontsAffiches: motsVisibles.filter((mot) => mot.pont).length,
    liaisonsAffichees: motsVisibles.filter((mot) => mot.liaison).length,
    pontsTotal: ponts.length,
    legende: groupes.map((groupe) => ({
      nom: "Communauté " + groupe,
      couleur: palette.get(groupe)
    }))
  };
}

async function rendreReseauBurtInteractif() {
  const panneau = document.querySelector('[data-simi-subpanel="burt"]');
  const cadre = document.getElementById("simiBurtNetwork");
  const statut = document.getElementById("simiBurtNetworkStatus");
  const panelPrincipal = document.querySelector('[data-panel="similitudes"]');
  if (!cadre || !statut || panneau?.hidden || panelPrincipal?.hidden ||
      !donneesBurtReseau) return;
  if (instanceBurtCytoscape || cadre.dataset.enChargement === "true") return;
  const version = versionBurtReseau;
  cadre.dataset.enChargement = "true";
  statut.textContent = "Chargement de la vue réseau des communautés lexicales…";

  try {
    const donnees = preparerElementsReseauBurt(
      donneesBurtReseau.statistiques, donneesBurtReseau.liens
    );
    if (!donnees.affichesMots) {
      statut.textContent = "Aucun mot à projeter dans le réseau.";
      return;
    }
    const { cytoscape } = await loadSimiCytoscapeRuntime();
    if (version !== versionBurtReseau || panneau.hidden ||
        panelPrincipal?.hidden) return;
    const legende = document.getElementById("simiBurtNetworkLegend");
    if (legende) {
      legende.replaceChildren();
      for (const communaute of donnees.legende) {
        const entree = document.createElement("span");
        entree.className = "simi-burt-legend-item";
        const couleur = document.createElement("span");
        couleur.className = "simi-burt-legend-color";
        couleur.style.backgroundColor = communaute.couleur;
        couleur.setAttribute("aria-hidden", "true");
        const nom = document.createElement("span");
        nom.textContent = communaute.nom;
        entree.append(couleur, nom);
        legende.appendChild(entree);
      }
    }
    cadre.replaceChildren();
    const cy = cytoscape({
      container: cadre,
      elements: donnees.elements,
      wheelSensitivity: 0.16,
      minZoom: 0.08,
      maxZoom: 6,
      style: [
        {
          selector: 'node[type = "mot"]',
          style: {
            "background-color": "data(couleur)",
            "border-color": "#536070",
            "border-width": 1.2,
            "height": "data(taille)", "width": "data(taille)",
            "label": "data(label)",
            "color": "#17212f",
            "font-size": 13,
            "font-weight": 600,
            "text-background-color": "#ffffff",
            "text-background-opacity": 0.82,
            "text-background-padding": 2
          }
        },
        {
          selector: 'node[type = "mot"][pont = 1]',
          style: {
            "border-color": "#B42318",
            "border-width": 5,
            "font-weight": 700,
            "font-size": 16,
            "z-index": 20
          }
        },
        {
          selector: 'node[type = "mot"][liaison = 1]',
          style: {
            "border-color": "#C77620",
            "border-width": 4,
            "font-weight": 700,
            "font-size": 14
          }
        },
        {
          selector: 'node[type = "mot"].simi-burt-pulsation[pont = 1]',
          style: {
            "border-color": "#D72B22",
            "border-width": 11,
            "shadow-color": "#D72B22",
            "shadow-blur": 25,
            "shadow-opacity": 0.65,
            "shadow-offset-x": 0,
            "shadow-offset-y": 0,
            "z-index": 35
          }
        },
        {
          selector: 'node[type = "mot"].simi-burt-pulsation[liaison = 1]',
          style: {
            "border-color": "#ED952C",
            "border-width": 10,
            "shadow-color": "#ED952C",
            "shadow-blur": 24,
            "shadow-opacity": 0.55,
            "shadow-offset-x": 0,
            "shadow-offset-y": 0,
            "z-index": 30
          }
        },
        {
          selector: 'node[type = "groupe"]',
          style: {
            "shape": "round-rectangle",
            "background-color": "data(couleur)",
            "background-opacity": 0.075,
            "border-color": "data(couleur)",
            "border-opacity": 0.55,
            "border-width": 2,
            "padding": "52px",
            "label": "data(label)",
            "text-valign": "top",
            "text-halign": "center",
            "font-size": 22,
            "font-weight": 700,
            "color": "data(couleur)",
            "text-margin-y": -16
          }
        },
        {
          selector: "edge",
          style: {
            "width": "data(largeur)",
            "line-color": "#ADB6C0",
            "opacity": 0.25,
            "curve-style": "straight"
          }
        },
        {
          selector: "edge[externe = 1]",
          style: {
            "line-color": "#BB7637",
            "opacity": 0.78,
            "z-index": 5
          }
        },
        {
          selector: "node:selected",
          style: {
            "overlay-color": "#17212f",
            "overlay-opacity": 0.12,
            "overlay-padding": 6
          }
        }
      ],
      layout: { name: "preset", fit: true, padding: 75 }
    });
    instanceBurtCytoscape = cy;
    const message = donnees.affichesMots + " mots et " +
      donnees.affichesLiens + " liens affichés, sur " +
      donnees.nombreMots + " mots et " + donnees.nombreLiens +
      " liens analysés. " + donnees.pontsTotal +
      " mots-ponts intercommunautaires identifiés sur le réseau complet (" +
      donnees.pontsAffiches + " visibles), " +
      donnees.liaisonsAffichees + " mots de liaison visibles. " +
      (donnees.pontsTotal === 0
        ? "Aucun point d'articulation intercommunautaire : les liens orange ne sont pas des passages obligatoires. "
        : "") +
      "Cliquer sur un mot pour ses mesures.";
    statut.textContent = message;
    cy.on("tap", 'node[type = "mot"]', (evenement) => {
      const m = evenement.target.data();
      const f = (v) => Number.isFinite(v) ? v.toFixed(3) : "non défini";
      statut.textContent = m.label + " (C" + m.groupe + ") : " +
        (m.pont ? "point d'articulation intercommunautaire ; " :
          m.liaison ? "mot de liaison sans articulation ; " :
          m.articulation ? "point d'articulation local ; " :
          "ni point d'articulation ni liaison prioritaire ; ") +
        "communautés voisines " + (m.groupesVoisins || "aucune") +
        " ; contrainte " + f(m.contrainte) +
        " ; intermédiarité " + f(m.intermediarite) +
        " ; liens externes " + m.liensExternes + ".";
    });
    // Les positions prédéfinies conservent les îlots Louvain séparés.
    // Une simulation de forces globale les fusionnerait visuellement.
    cy.resize();
    cy.fit(undefined, 75);
    const boutonAnimation = document.getElementById("simiBurtBlinkToggle");
    if (boutonAnimation) {
      boutonAnimation.onclick = () => {
        animationMotsPontsBurtActive = !animationMotsPontsBurtActive;
        synchroniserAnimationMotsPontsBurt();
      };
    }
    synchroniserAnimationMotsPontsBurt();
  } catch (erreur) {
    statut.textContent = "Vue interactive indisponible : " +
      (erreur?.message || String(erreur)) +
      ". Le réseau PNG reste consultable.";
    log("[error] Réseau Burt interactif : " + (erreur?.message || String(erreur)));
  } finally {
    cadre.dataset.enChargement = "false";
  }
}

// Expliquer les principaux mots-ponts avant de montrer leur réseau.
 // Le CSV provient du même graphe complet que l'analyse de similitudes.
function afficherTableauPrincipalMotsPontsBurt(statistiques) {
  const conteneur = document.getElementById("simiBurtPrioritaires");
  const statut = document.getElementById("simiBurtPrioritairesStatut");
  if (!conteneur || !statut) return;
  conteneur.replaceChildren();
  statut.textContent = "";

  const colonnes = {
    mot: headerIndex(statistiques.headers, ["mot"]),
    groupe: headerIndex(statistiques.headers, ["communaute"]),
    pont: headerIndex(statistiques.headers, ["mot_pont"]),
    liaison: headerIndex(statistiques.headers, ["liaison_prioritaire"]),
    autresGroupes: headerIndex(statistiques.headers, ["communautes_voisines"]),
    liensExternes: headerIndex(statistiques.headers, ["liens_intercommunautaires"]),
    intermediarite: headerIndex(statistiques.headers, ["intermediarite"]),
    contrainte: headerIndex(statistiques.headers, ["contrainte_burt"])
  };
  if (Object.values(colonnes).some((indice) => indice < 0)) {
    setContainerEmptyState(
      conteneur,
      "Cette analyse ne possède pas encore toutes les mesures des mots-ponts. " +
      "Relancez les similitudes pour obtenir ce tableau."
    );
    return;
  }

  const estVrai = (valeur) => /^true$/i.test(String(valeur ?? "").trim());
  const points = statistiques.rows.filter((ligne) => estVrai(ligne[colonnes.pont]));
  const liaisons = statistiques.rows.filter((ligne) =>
    !estVrai(ligne[colonnes.pont]) && estVrai(ligne[colonnes.liaison])
  );

  // Le classement du CSV est déjà établi en R sur le graphe complet :
  // articulations d'abord, puis liaisons par intermédiarité décroissante.
  const selection = [
    ...points.slice(0, 12).map((ligne) => ({ ligne, type: "Mot-pont strict" })),
    ...liaisons.slice(0, 6).map((ligne) => ({ ligne, type: "Mot de liaison" }))
  ];

  const formatScore = (valeur) => {
    const n = parseTableNumber(valeur);
    if (!Number.isFinite(n)) return "Non défini";
    return n.toLocaleString("fr-FR", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 6
    });
  };
  const formatNombre = (valeur) => {
    const n = parseTableNumber(valeur);
    return Number.isFinite(n) ? String(Math.round(n)) : "Non défini";
  };
  const groupesExternes = (ligne) => {
    const propreGroupe = "C" + formatNombre(ligne[colonnes.groupe]);
    const groupes = String(ligne[colonnes.autresGroupes] ?? "")
      .match(/C\d+/g) || [];
    const groupesDistincts = [...new Set(groupes)]
      .filter((groupe) => groupe !== propreGroupe);
    return groupesDistincts.length ? groupesDistincts.join(", ") : "Aucune";
  };

  if (!points.length) {
    statut.textContent =
      "Aucun mot-pont strict n'a été détecté dans le réseau complet : " +
      "aucun mot ne sépare, à lui seul, deux ensembles de plusieurs mots " +
      "relevant de communautés différentes. " +
      (liaisons.length
        ? liaisons.length + " mot(s) de liaison restent identifiés par leur intermédiarité."
        : "Aucun mot de liaison prioritaire n'a été retenu non plus.");
  } else {
    statut.textContent = points.length + " mot(s)-pont(s) strict(s) identifié(s) (" +
      Math.min(12, points.length) + " présentés) ; " +
      liaisons.length + " mot(s) de liaison prioritaire(s) (" +
      Math.min(6, liaisons.length) + " présentés).";
  }
  if (!selection.length) {
    setContainerEmptyState(
      conteneur,
      "Aucun mot ne satisfait les critères de mot-pont strict ou de liaison prioritaire. " +
      "Consultez le tableau complet des indicateurs situé après le graphique."
    );
    return;
  }
  const tableau = {
    headers: [
      "mot", "statut", "communaute", "communautes_externes",
      "liens_externes", "intermediarite", "contrainte_burt"
    ],
    rows: selection.map(({ ligne, type }) => [
      String(ligne[colonnes.mot] ?? ""),
      type,
      "C" + formatNombre(ligne[colonnes.groupe]),
      groupesExternes(ligne),
      formatNombre(ligne[colonnes.liensExternes]),
      formatScore(ligne[colonnes.intermediarite]),
      formatScore(ligne[colonnes.contrainte])
    ])
  };
  renderTable(conteneur, tableau, {
    title: "Mots retenus dans les similitudes",
    maxRows: 18,
    headerLabels: [
      "Mot", "Rôle calculé", "Communauté du mot",
      "Autres communautés voisines", "Liens externes",
      "Intermédiarité normalisée", "Contrainte de Burt"
    ],
    rowClassName: ({ row }) => row[1] === "Mot-pont strict"
      ? "simi-burt-priority-strict" : "simi-burt-priority-liaison"
  });
}

// Rendre le sous-onglet expérimental de Burt, sans recalcul côté navigateur.
// Le CSV et le graphique ont été produits par le même réseau R avant l'arbre.
async function rendreExportsIndicateursBurt(index) {
  detruireReseauBurtInteractif();
  const fichierIndicateurs = findFile(index, [
    (chemin) => chemin.endsWith("burt_indicateurs.csv")
  ]);
  const fichierLiens = findFile(index, [
    (chemin) => chemin.endsWith("burt_liens.csv")
  ]);
  const fichierGraphique = findFile(index, [
    (chemin) => chemin.endsWith("burt_contraintes.png")
  ]);
  const fichierReseau = findFile(index, [
    (chemin) => chemin.endsWith("burt_reseau.png")
  ]);
  const resume = document.getElementById("simiBurtSummary");
  const exports = document.getElementById("simiBurtExports");
  const tableauPrioritaire = document.getElementById("simiBurtPrioritaires");
  const statutPrioritaire = document.getElementById("simiBurtPrioritairesStatut");
  if (tableauPrioritaire) tableauPrioritaire.replaceChildren();
  if (statutPrioritaire) statutPrioritaire.textContent = "";
  if (resume) resume.replaceChildren();
  if (exports) exports.replaceChildren();

  if (!fichierIndicateurs) {
    setContainerEmptyState(
      resultContainers.simiBurtTable,
      "Aucun résultat expérimental de Burt dans cette analyse. " +
      "Relancez une analyse de similitudes avec la version actuelle."
    );
    setContainerEmptyState(
      resultContainers.simiBurtPlot,
      "Le graphique de contrainte de Burt n'est pas encore disponible."
    );
    setContainerEmptyState(
      resultContainers.simiBurtNetworkPlot,
      "Le réseau des mots-ponts sera disponible après une nouvelle analyse."
    );
    return;
  }

  const statistiques = parseCsv(await fichierIndicateurs.text());
  afficherTableauPrincipalMotsPontsBurt(statistiques);
  renderTable(resultContainers.simiBurtTable, statistiques, {
    title: "burt_indicateurs.csv",
    maxRows: 1000,
    emptyMessage: "Aucun mot à analyser sur le réseau de similitudes.",
    headerLabels: statistiques.headers.map((nom) => ({
      mot: "mot",
      frequence: "fréquence",
      degre: "degré",
      force: "force pondérée",
      contrainte_burt: "contrainte de Burt",
      taille_effective: "taille effective",
      efficacite: "efficacité",
      communaute: "communauté",
      communautes_voisines: "communautés voisines",
      nombre_communautes_voisines: "nombre de communautés voisines",
      liens_intercommunautaires: "liens intercommunautaires",
      force_intercommunautaire: "force intercommunautaire",
      intermediarite: "intermédiarité",
      point_articulation: "point d'articulation",
      mot_pont: "pont intercommunautaire",
      liaison_prioritaire: "liaison prioritaire",
      interpretation: "interprétation"
    }[nom] || nom))
  });

  if (resume) {
    const indiceDegre = headerIndex(statistiques.headers, ["degre"]);
    const indicePont = headerIndex(statistiques.headers, ["mot_pont"]);
    const indiceLiaison = headerIndex(statistiques.headers, ["liaison_prioritaire"]);
    const indiceCommunaute = headerIndex(statistiques.headers, ["communaute"]);
    const admissibles = indiceDegre < 0
      ? 0
      : statistiques.rows.filter((ligne) =>
          parseTableNumber(ligne[indiceDegre]) >= 2).length;
    const ponts = indicePont < 0 ? 0
      : statistiques.rows.filter((ligne) =>
          /^true$/i.test(String(ligne[indicePont] || "").trim())).length;
    const liaisons = indiceLiaison < 0 ? 0
      : statistiques.rows.filter((ligne) =>
          /^true$/i.test(String(ligne[indiceLiaison] || "").trim())).length;
    const communautes = indiceCommunaute < 0 ? 0
      : new Set(statistiques.rows.map((ligne) =>
          String(ligne[indiceCommunaute] || "").trim()).filter(Boolean)).size;
    resume.textContent =
      statistiques.rows.length + " mots analysés, " + admissibles +
      " avec au moins deux voisins, " + communautes +
      " communautés de Louvain, " + ponts +
      " points d'articulation intercommunautaires et " + liaisons +
      " mots de liaison prioritaires. " +
      "La contrainte de Burt conserve une signification distincte.";
  }

  if (fichierReseau) {
    renderImage(
      resultContainers.simiBurtNetworkPlot, fichierReseau,
      "Réseau des mots-ponts entre communautés lexicales"
    );
    makeResultImagePreviewable(
      resultContainers.simiBurtNetworkPlot,
      "Mots-ponts entre communautés lexicales",
      "Vue statique du réseau complet filtré pour la lisibilité"
    );
  } else {
    setContainerEmptyState(
      resultContainers.simiBurtNetworkPlot,
      "Aucun réseau de mots-ponts exporté. Relancez une analyse de similitudes."
    );
  }

  if (fichierLiens) {
    try {
      donneesBurtReseau = {
        statistiques,
        liens: parseCsv(await fichierLiens.text())
      };
      const statutReseau = document.getElementById("simiBurtNetworkStatus");
      if (statutReseau) statutReseau.textContent =
        "Vue interactive : ouvrez l'onglet Burt pour afficher les communautés.";
      activerReseauBurtSiVisible();
    } catch (erreur) {
      log("[error] Lecture des liens Burt impossible : " +
        (erreur?.message || String(erreur)));
    }
  }

  if (fichierGraphique) {
    renderImage(
      resultContainers.simiBurtPlot, fichierGraphique,
      "Contrainte de Burt : mots de plus faible contrainte"
    );
    makeResultImagePreviewable(
      resultContainers.simiBurtPlot,
      "Mots de plus faible contrainte de Burt",
      "Analyse structurale expérimentale des similitudes"
    );
  } else {
    setContainerEmptyState(
      resultContainers.simiBurtPlot, "Graphique de Burt non exporté."
    );
  }

  if (exports) {
    for (const [fichier, nom, etiquette] of [
      [fichierIndicateurs, "burt_indicateurs.csv", "Télécharger les indicateurs CSV"],
      [fichierLiens, "burt_liens.csv", "Télécharger les liens CSV"],
      [fichierReseau, "burt_reseau.png", "Télécharger le réseau PNG"],
      [fichierGraphique, "burt_contraintes.png", "Télécharger les contraintes PNG"]
    ]) {
      if (!fichier) continue;
      const lien = document.createElement("a");
      lien.className = "secondary-button";
      lien.href = createObjectUrl(fichier);
      lien.download = nom;
      lien.textContent = etiquette;
      lien.style.cssText =
        "display:inline-flex;align-items:center;justify-content:center;" +
        "padding:0.65rem 1rem;text-decoration:none;";
      exports.appendChild(lien);
    }
  }
}

async function renderDistanceLabbeExports(index) {
  const summaryFile = findFile(index, [(path) => path.endsWith("resume_distance_labbe.json")]);
  const pairsFile = findFile(index, [(path) => path.endsWith("distance_labbe_paires.csv")]);
  const matrixFile = findFile(index, [(path) => path.endsWith("distance_labbe_matrice.csv")]);
  const dendrogramFile = findFile(index, [(path) => path.endsWith("distance_labbe_dendrogramme.png")]);
  const heatmapFile = findFile(index, [(path) => path.endsWith("distance_labbe_carte.png")]);
  const warningsContainer = document.getElementById("labbeWarnings");

  if (!summaryFile && !pairsFile && !dendrogramFile) {
    setContainerEmptyState(resultContainers.labbeSummary, "Importez un corpus, puis cliquez sur Nouveau calcul.");
    setContainerEmptyState(resultContainers.labbeDendrogram, "Aucun arbre des distances chargé.");
    setContainerEmptyState(resultContainers.labbeHeatmap, "Aucune carte des distances chargée.");
    setContainerEmptyState(resultContainers.labbePairsTable, "Aucune comparaison chargée.");
    setContainerEmptyState(resultContainers.labbeMatrixTable, "Aucune matrice chargée.");
    if (warningsContainer) warningsContainer.hidden = true;
    return false;
  }

  let summary = null;
  if (summaryFile) summary = JSON.parse(await summaryFile.text());
  if (summary) {
    clearContainer(resultContainers.labbeSummary);
    const formatDistance = (value) => Number.isFinite(Number(value))
      ? Number(value).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 4 })
      : "—";
    const metrics = [
      ["Textes comparés", summary.n_textes],
      ["Variable", summary.variable_label],
      ["Dictionnaire", summary.dictionnaire],
      ["Lemmatisation", summary.lemmatisation ? "Oui" : "Non"],
      ["Formes retenues", summary.n_formes],
      ["Distance minimale", formatDistance(summary.distance_min)],
      ["Distance maximale", formatDistance(summary.distance_max)],
      ["Paire la plus proche", summary.paire_plus_proche],
      ["Paire la plus éloignée", summary.paire_plus_eloignee]
    ];
    const grid = document.createElement("div");
    grid.className = "summary-grid";
    metrics.forEach(([label, value]) => {
      const card = document.createElement("article");
      card.className = "summary-card";
      const title = document.createElement("p");
      title.className = "summary-label";
      title.textContent = label;
      const body = document.createElement("strong");
      body.className = "summary-value";
      body.textContent = formatSummaryValue(value);
      card.append(title, body);
      grid.appendChild(card);
    });
    resultContainers.labbeSummary.appendChild(grid);

    const warnings = Array.isArray(summary.warnings)
      ? summary.warnings.filter(Boolean)
      : (summary.warnings ? [summary.warnings] : []);
    if (warningsContainer) {
      warningsContainer.innerHTML = "";
      warnings.forEach((warning) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = warning;
        warningsContainer.appendChild(paragraph);
      });
      warningsContainer.hidden = warnings.length === 0;
    }
  }

  renderImage(resultContainers.labbeDendrogram, dendrogramFile, "Arbre de regroupement des profils lexicaux");
  renderImage(resultContainers.labbeHeatmap, heatmapFile, "Carte des distances intertextuelles");
  makeResultImagePreviewable(resultContainers.labbeDendrogram, "Arbre de regroupement des profils lexicaux", "Distance intertextuelle");
  makeResultImagePreviewable(resultContainers.labbeHeatmap, "Carte des distances", "Distance intertextuelle");
  const maxPair = await renderLabbePairsTable(resultContainers.labbePairsTable, pairsFile);
  await renderLabbeMatrixTable(resultContainers.labbeMatrixTable, matrixFile, maxPair);
  return true;
}

async function renderExports(entries, index) {
  clearObjectUrls();
  appState.chdSegmentsByClass = new Map();
  appState.discriminationSimpleSummaryPayload = null;
  clearContainer(afcAxisMarkers);
  if (afcAxisMarkersCard instanceof HTMLElement) {
    afcAxisMarkersCard.hidden = true;
  }
  resetSimiTermsState();
  let preferredChdSubTab = "dendrogramme";

  appState.chdDendrogramFiles = new Map([
    ["iramuteq", findFile(index, [(path) => path.endsWith("dendrogramme_chd.png")])],
    ["profils_png", findFile(index, [(path) => path.endsWith("dendrogramme_chd_profils.png")])]
  ]);
  try {
    renderSelectableChdDendrogram();
  } catch (error) {
    log(`[error] Rendu du dendrogramme impossible : ${error?.message || String(error)}`);
    setContainerEmptyState(
      resultContainers.chdDendrogramme,
      "Le dendrogramme principal n'a pas pu etre affiche, mais les autres exports restent disponibles."
    );
  }

  try {
    afficherDendrogrammeProfilsIramuteq();
  } catch (error) {
    log("[error] Rendu du dendrogramme lexical IRaMuTeQ impossible : " + (error?.message || String(error)));
    setContainerEmptyState(
      resultContainers.chdProfilsIramuteq,
      "Le dendrogramme lexical n'a pas pu être affiché. Les autres résultats restent disponibles."
    );
  }

  await safeRenderExportSection("CHD", async () => {
    const discriminationSimpleState = await renderDiscriminationSimpleExports(index);
    if (discriminationSimpleState?.active) {
      preferredChdSubTab = "discrimination_simple";
    }

    const chdSegmentsFile = findFile(index, [(path) => path.endsWith("segments_par_classe.txt")]);
    if (chdSegmentsFile) {
      try {
        appState.chdSegmentsByClass = parseSegmentsByClassText(await chdSegmentsFile.text());
      } catch (error) {
        appState.chdSegmentsByClass = new Map();
        log(`[error] Lecture TXT impossible (${chdSegmentsFile.name}): ${error.message}`);
      }
    }

    const chdStatsFile = findFile(index, [(path) => path.endsWith("stats_par_classe.csv")]);
    if (!chdStatsFile) {
      clearContainer(resultContainers.chdStatsTable);
      resultContainers.chdStatsTable.appendChild(
        createEmptyState("Le fichier stats_par_classe.csv est absent du dossier d'exports.")
      );
    } else {
      try {
        const parsedChdStats = parseCsv(await chdStatsFile.text());
        syncSimiTermsChoicesFromChdStats(parsedChdStats);
        renderChdStatsByClass(resultContainers.chdStatsTable, parsedChdStats, {
          title: "stats_par_classe.csv",
          emptyMessage: "Le fichier stats_par_classe.csv est vide."
        });
        renderSimiTermsPickers(document, { resetSelection: true });
      } catch (error) {
        clearContainer(resultContainers.chdStatsTable);
        resultContainers.chdStatsTable.appendChild(createEmptyState("Impossible de lire les statistiques CHD."));
        log(`[error] Lecture CSV impossible (${chdStatsFile.name}): ${error.message}`);
      }
    }

    const concordancierFile = findFile(index, [
      (path) => path.endsWith("segments_par_classe.html"),
      (path) => path.endsWith("concordancier.html"),
      (path) => path.endsWith("concordancier_afc.html")
    ]);

    if (concordancierFile) {
      try {
        renderHtmlFrame(
          resultContainers.chdConcordancier,
          await concordancierFile.text(),
          "Aucun concordancier HTML disponible."
        );
      } catch (error) {
        renderHtmlFrame(resultContainers.chdConcordancier, "", "Impossible de lire le concordancier HTML.");
        log(`[error] Lecture HTML impossible (${concordancierFile.name}): ${error.message}`);
      }
    } else {
      renderHtmlFrame(resultContainers.chdConcordancier, "", "Aucun concordancier HTML disponible.");
    }

    const wordcloudFiles = findFiles(
      index,
      (path) => path.endsWith(".png") && path.startsWith("wordclouds/")
    )
      .sort((left, right) => left.path.localeCompare(right.path, undefined, { numeric: true }))
      .map(({ path, file }) => ({
        file,
        title: path
          .replace(/^.*wordclouds\//, "")
          .replace("_wordcloud.png", "")
          .replace("cluster_", "Classe ")
      }));

    renderImageGallery(
      resultContainers.chdWordclouds,
      wordcloudFiles,
      "Aucun nuage de mots exporté dans wordclouds/.",
      { previewKicker: "CHD" }
    );
  });

  await safeRenderExportSection("AFC", async () => {
    appState.afcInteractiveDataFile = findFile(index, [(path) => path.endsWith("afc/graph_interactif.json")]);
    appState.afcLeafletHtmlFile = findFile(index, [(path) => path.endsWith("afc/graph_interactif_leaflet.html")]);
    if (afcInteractiveOpenBtn) {
      afcInteractiveOpenBtn.disabled = !appState.afcInteractiveDataFile;
    }
    if (afcLeafletOpenBtn) {
      afcLeafletOpenBtn.disabled = !appState.afcLeafletHtmlFile;
    }

    renderImage(
      resultContainers.afcClassesPlot,
      findFile(index, [(path) => path.endsWith("afc/afc_classes.png")]),
      "AFC des classes"
    );

    renderImage(
      resultContainers.afcTermsPlot,
      findFile(index, [(path) => path.endsWith("afc/afc_termes.png")]),
      "AFC des termes"
    );

    renderImage(
      resultContainers.afcSupplementaryPlot,
      findFile(index, [(path) => path.endsWith("afc/afc_formes_supplementaires.png")]),
      "AFC des formes supplémentaires"
    );

    renderImage(
      resultContainers.afcIllustrativePlot,
      findFile(index, [(path) => path.endsWith("afc/afc_variables_illustratives.png")]),
      "AFC des variables illustratives"
    );

    renderImage(
      resultContainers.afcExtremesPlot,
      findFile(index, [(path) => path.endsWith("afc/afc_termes_extremes.png")]),
      "AFC des termes significatifs les plus extrêmes"
    );

    const axisMarkersRendered = renderDiscriminationSimpleAxisMarkers(
      afcAxisMarkers,
      appState.discriminationSimpleSummaryPayload
    );
    if (afcAxisMarkersCard instanceof HTMLElement) {
      afcAxisMarkersCard.hidden = !axisMarkersRendered;
    }

    await renderAfcTermsByClass(
      resultContainers.afcTermsTable,
      findFile(index, [(path) => path.endsWith("afc/stats_termes.csv")]),
      {
        title: "stats_termes.csv",
        emptyMessage: "Le fichier afc/stats_termes.csv est absent."
      }
    );

    // Présenter les libellés français, y compris pour les anciennes analyses.
    // Les résidus affichés sont ceux de Pearson, non des chi2 par classe.
    const fichierModalitesAfc = findFile(index, [
      (path) => path.endsWith("afc/stats_modalites.csv")
    ]);
    if (!fichierModalitesAfc) {
      setContainerEmptyState(
        resultContainers.afcVarsTable,
        "Le fichier afc/stats_modalites.csv est absent."
      );
    } else {
      try {
        const modalitesAfc = parseCsv(await fichierModalitesAfc.text());
        const indiceFrequence = headerIndex(
          modalitesAfc.headers, ["frequency", "frequence"]
        );
        const indiceClasse = headerIndex(
          modalitesAfc.headers, ["classe_max", "classe"]
        );
        const entetesLisibles = modalitesAfc.headers.map((entete, indice) => {
          if (indice === indiceFrequence) return "frequence";
          if (indice === indiceClasse) return "Classe";
          return entete;
        });
        renderTable(resultContainers.afcVarsTable, modalitesAfc, {
          title: "stats_modalites.csv",
          maxRows: modalitesAfc.rows.length,
          emptyMessage: "Le fichier afc/stats_modalites.csv est vide.",
          headerLabels: entetesLisibles,
          cellRenderer: ({ cell, columnIndex }) => {
            if (columnIndex !== indiceFrequence) return null;
            const valeur = parseTableNumber(cell);
            return Number.isFinite(valeur)
              ? { text: String(Math.round(valeur)) }
              : null;
          }
        });
        // Ajouter une aide contextuelle au titre de la colonne resid_max.
        // Le bouton reste accessible au clavier et affiche l'explication au clic.
        const indiceResiduMax = headerIndex(modalitesAfc.headers, ["resid_max"]);
        const enteteResiduMax = resultContainers.afcVarsTable
          .querySelector(".result-table thead tr")
          ?.children[indiceResiduMax];
        if (indiceResiduMax !== -1 && enteteResiduMax) {
          const texteExplicationResidu =
            "Un résidu max important et positif signifie que la modalité est " +
            "nettement plus présente dans la classe indiquée que ce qui serait " +
            "attendu si la modalité et la classe étaient indépendantes. " +
            "Plus le résidu est élevé, plus la surreprésentation est marquée. " +
            "Ce résidu ne doit pas être confondu avec le χ² global.";

          const explicationResidu = document.createElement("p");
          explicationResidu.id = "afc-explication-residu-max";
          explicationResidu.className = "field-help";
          explicationResidu.textContent = texteExplicationResidu;
          explicationResidu.hidden = true;

          const boutonAideResidu = document.createElement("button");
          boutonAideResidu.type = "button";
          boutonAideResidu.textContent = "?";
          boutonAideResidu.title = texteExplicationResidu;
          boutonAideResidu.setAttribute("aria-label", "Explication de resid_max");
          boutonAideResidu.setAttribute("aria-controls", explicationResidu.id);
          boutonAideResidu.setAttribute("aria-expanded", "false");
          boutonAideResidu.style.cssText =
            "display:inline-flex;align-items:center;justify-content:center;" +
            "width:1.15rem;height:1.15rem;margin-left:.4rem;padding:0;" +
            "border:1px solid currentColor;border-radius:50%;" +
            "background:transparent;color:inherit;font-size:.75rem;" +
            "font-weight:700;cursor:pointer;vertical-align:middle;";
          boutonAideResidu.addEventListener("click", () => {
            explicationResidu.hidden = !explicationResidu.hidden;
            boutonAideResidu.setAttribute(
              "aria-expanded", String(!explicationResidu.hidden)
            );
          });

          enteteResiduMax.appendChild(boutonAideResidu);
          resultContainers.afcVarsTable.appendChild(explicationResidu);
        }

        const noteResidus = document.createElement("p");
        noteResidus.className = "field-help";
        noteResidus.textContent =
          "Classe : classe du résidu positif le plus élevé. " +
          "Le χ² et sa p-value mesurent l'association globale de la modalité " +
          "avec l'ensemble des classes.";
        resultContainers.afcVarsTable.appendChild(noteResidus);
      } catch (error) {
        setContainerEmptyState(
          resultContainers.afcVarsTable,
          "Impossible de lire les statistiques des modalités AFC."
        );
        log(`[error] Lecture AFC modalités impossible (${fichierModalitesAfc.name}) : ${error.message}`);
      }
    }

    await renderCombinedTables(
      resultContainers.afcEigTable,
      [
        {
          title: "valeurs_propres.csv",
          file: findFile(index, [(path) => path.endsWith("afc/valeurs_propres.csv")]),
          headerLabels: [
            "dimension",
            "valeur propre",
            "pourcentage de variance",
            "pourcentage cumulé de variance"
          ],
          cellRenderer: formatAfcEigenvalueCell
        },
        {
          title: "valeurs_propres_vars.csv",
          file: findFile(index, [(path) => path.endsWith("afc/valeurs_propres_vars.csv")]),
          headerLabels: [
            "dimension",
            "valeur propre",
            "pourcentage de variance",
            "pourcentage cumulé de variance"
          ],
          cellRenderer: formatAfcEigenvalueCell
        }
      ],
      "Aucune table de valeurs propres disponible."
    );
  });

  await safeRenderExportSection("Trajectoire lexicale", async () => {
    await renderLongitudinalExports(index);
  });

  await safeRenderExportSection("Similitudes", async () => {
    const similitudePngFile = findFile(index, [
      // Ne pas confondre le graphe historique avec le nouveau réseau de Burt.
      (path) => path.endsWith("/simi_graph.png") || path === "simi_graph.png",
      (path) => path.endsWith(".png") && path.includes("simi") &&
        !path.includes("burt_"),
      (path) => path.endsWith(".png") && path.includes("simil") &&
        !path.includes("burt_")
    ]);
    const similitudeHtmlFile = findFile(index, [
      (path) => path.endsWith(".html") && path.includes("simi"),
      (path) => path.endsWith(".html") && path.includes("simil")
    ]);
    const similitudeJsonFile = findFile(index, [
      (path) => path.endsWith(".json") && path.includes("simi"),
      (path) => path.endsWith(".json") && path.includes("simil")
    ]);

    await renderSimilitudeGraphs(resultContainers.simiGraph, similitudePngFile, similitudeJsonFile, similitudeHtmlFile);
    await rendreExportsIndicateursBurt(index);
  });

  await safeRenderExportSection("Calcul de spécificités", async () => {
    await renderSpecificitiesExports(index);
  });

  await safeRenderExportSection("Analyse chronologique croisée", async () => {
    await renderChronologyExports(index);
  });

  await safeRenderExportSection("Distance intertextuelle", async () => {
    await renderDistanceLabbeExports(index);
  });

  try {
    appState.exportEntries = entries;
    renderResults(entries.map((entry) => entry.relativePath));
  } catch (error) {
    log(`[error] Finalisation du rendu des exports impossible : ${error?.message || String(error)}`);
  }

  return { preferredChdSubTab };
}

async function handleExportsFolderSelection(fileList, navigationTarget = "resultats_chd") {
  const files = Array.from(fileList || []);

  if (!files.length) {
    return { rendered: false, entries: [] };
  }

  const firstPath = files[0].virtualRelativePath || files[0].webkitRelativePath || "";
  const folderName = firstPath.split("/")[0] || "exports";
  const { entries, index } = buildExportsIndex(files);
  // Source structurale autonome : aucune modification des panneaux de similitudes.
  const sourceStats = findFile(index, [(chemin) => chemin.endsWith("burt_indicateurs.csv")]);
  const sourceLiens = findFile(index, [(chemin) => chemin.endsWith("burt_liens.csv")]);
  if (sourceStats && sourceLiens) {
    try {
      const [texteStats, texteLiens] = await Promise.all([
        sourceStats.text(), sourceLiens.text()
      ]);
      void chargerIntermediariteStructurale(
        parseCsv(texteStats), parseCsv(texteLiens),
        folderName
      );
    } catch (erreur) {
      viderIntermediariteStructurale();
      texteDiagnosticStructurale("Impossible de lire le réseau structural : " +
        (erreur?.message || String(erreur)));
    }
  } else {
    viderIntermediariteStructurale();
  }

  if (navigationTarget !== "intermediarite_structurale") {
    appState.exportsFolderName = folderName;
  }
  setSidebarRuntimeStatus("Exports charges dans l'application", "success");

  let rendered = true;
  let preferredChdSubTab = "dendrogramme";
  if (navigationTarget !== "intermediarite_structurale") {
    // Ne jamais réécrire les vues CHD, AFC ou Similitudes lorsque le nouveau
    // module structural charge ses propres résultats indépendants.
    try {
      const renderInfo = await renderExports(entries, index);
      preferredChdSubTab = String(renderInfo?.preferredChdSubTab || "dendrogramme");
    } catch (error) {
      rendered = false;
      log(`[error] Rendu global des exports interrompu : ${error?.message || String(error)}`);
      renderAnalysisDiagnostic(
        [
          "Une erreur est survenue pendant l'affichage des exports.",
          `Dossier charge : ${folderName}`,
          `Details : ${error?.message || String(error)}`
        ].join("\n"),
        navigationTarget
      );
    }
  }
  activateTopTab(navigationTarget);
  if (navigationTarget === "resultats_chd") {
    activateChdSubTab(preferredChdSubTab);
  } else if (navigationTarget === "suivi_longitudinal") {
    activateSuiviSubTab("suivi_indicateurs");
  }
  log(`[info] Dossier d'exports chargé : ${folderName} (${entries.length} fichiers).`);
  return { rendered, entries };
}

function resetResultPanes() {
  detruireReseauBurtInteractif();
  viderIntermediariteStructurale();
  appState.outputDir = null;
  appState.exportsFolderName = null;
  appState.exportEntries = [];
  appState.activeAnalysisHistoryId = null;
  appState.afcInteractiveDataFile = null;
  appState.afcLeafletHtmlFile = null;
  if (afcInteractiveOpenBtn) afcInteractiveOpenBtn.disabled = true;
  if (afcLeafletOpenBtn) afcLeafletOpenBtn.disabled = true;
  appState.chdSegmentsByClass = new Map();
  appState.discriminationSimpleSummaryPayload = null;
  appState.jsdConcordancierRows = [];
  appState.suiviPresentation = {
    layer: "lexicale_brute",
    emotionLexicon: "",
    hasEmotionProfiles: false,
    hasValenceProfiles: false
  };
  appState.afcTermsZoom = 1;
  appState.simiZoom = 1;
  resetSimiTermsState();
  if (afcInteractiveOpenBtn) afcInteractiveOpenBtn.disabled = true;
  clearContainer(afcAxisMarkers);
  if (afcAxisMarkersCard instanceof HTMLElement) {
    afcAxisMarkersCard.hidden = true;
  }
  updateDownloadResultsState();
  renderAnalysisHistory();
  applySuiviPresentation();
  const messages = {
    chdDendrogramme: "Chargez un dossier d'exports pour afficher les dendrogrammes CHD.",
    discriminationSimpleSummary: "Chargez un dossier d'exports pour afficher le meilleur compromis en mode CHD distance optimisée.",
    discriminationSimpleTable: "Chargez un dossier d'exports pour afficher les scores du mode CHD distance optimisée.",
    chdStatsTable: "Chargez un dossier d'exports pour afficher les statistiques CHD.",
    chdConcordancier: "Chargez un dossier d'exports pour afficher le concordancier HTML.",
    chdWordclouds: "Chargez un dossier d'exports pour afficher les nuages de mots.",
    afcClassesPlot: "Chargez un dossier d'exports pour afficher l'AFC des classes.",
    afcTermsPlot: "Chargez un dossier d'exports pour afficher l'AFC des termes.",
    afcSupplementaryPlot: "Chargez un dossier d'exports pour afficher les formes supplémentaires.",
    afcIllustrativePlot: "Chargez un dossier d'exports pour afficher les modalités illustratives sur les axes lexicaux.",
    afcTermsTable: "Chargez un dossier d'exports pour afficher la table AFC des termes.",
    afcVarsPlot: "Chargez un dossier d'exports pour afficher les variables etoilees.",
    afcVarsTable: "Chargez un dossier d'exports pour afficher les modalites projetees.",
    afcEigTable: "Chargez un dossier d'exports pour afficher les valeurs propres.",
    specificitiesSummary: "Ouvrez une analyse de spécificités depuis l'arborescence.",
    specificitiesTermTable: "Aucun tableau de spécificités chargé.",
    specificitiesPlot: "Aucun graphique de spécificités chargé.",
    chronologySummary: "Ouvrez une analyse chronologique depuis l'arborescence.",
    chronologyEvolutionPlot: "Aucun graphique d'évolution chronologique chargé.",
    chronologyResidualsPlot: "Aucune carte des écarts chronologiques chargée.",
    chronologyPercentagesTable: "Aucun tableau chronologique chargé.",
    chronologySegmentsTable: "Aucun segment chronologique chargé.",
    chronologyChi2Table: "Aucun test χ² chronologique chargé.",
    chronologyResidualsTable: "Aucun tableau des écarts chronologiques chargé.",
    labbeSummary: "Importez un corpus, puis cliquez sur Nouveau calcul.",
    labbeDendrogram: "Aucun arbre des distances chargé.",
    labbeHeatmap: "Aucune carte des distances chargée.",
    labbePairsTable: "Aucune comparaison par paire chargée.",
    labbeMatrixTable: "Aucune matrice de distances chargée.",
    suiviMeta: "Chargez un dossier d'exports pour afficher le cadre de la trajectoire lexicale.",
    suiviIndicatorsTable: "Chargez un dossier d'exports pour afficher les indicateurs par entretien.",
    suiviEntropyPlot: "Chargez un dossier d'exports pour afficher la courbe de l'entropie lexicale.",
    suiviRedundancyPlot: "Chargez un dossier d'exports pour afficher la courbe de la redondance relative.",
    suiviEmotionProfilesPlot: "Chargez un dossier d'exports pour afficher les profils émotionnels de la trajectoire.",
    suiviEmotionProfilesTable: "Chargez un dossier d'exports pour afficher la table des profils émotionnels.",
    suiviValenceProfilesPlot: "Chargez un dossier d'exports pour afficher le résumé de valence positive / négative.",
    suiviValenceProfilesTable: "Chargez un dossier d'exports pour afficher la table de valence positive / négative.",
    suiviJsdSuccessivePlot: "Chargez un dossier d'exports pour afficher la divergence de Jensen-Shannon entre séances successives.",
    suiviJsdSuccessiveTable: "Chargez un dossier d'exports pour afficher le tableau des divergences entre séances successives.",
    suiviJsdReferencePlot: "Chargez un dossier d'exports pour afficher la divergence de Jensen-Shannon par rapport à la première séance.",
    suiviJsdReferenceTable: "Chargez un dossier d'exports pour afficher le tableau des divergences par rapport à la première séance.",
    suiviRupturesPlot: "Chargez un dossier d'exports pour afficher la détection explicite des ruptures discursives.",
    suiviRupturesTable: "Chargez un dossier d'exports pour afficher le tableau de détection des ruptures discursives.",
    suiviTermsTable: "Chargez un dossier d'exports pour afficher les termes qui évoluent entre les séances.",
    suiviContributionsTable: "Chargez un dossier d'exports pour afficher les contributions des termes à la divergence de Jensen-Shannon.",
    suiviFrisesEmergences: "Chargez un dossier d'exports pour afficher la frise des émergences de la trajectoire lexicale.",
    suiviDivergentBars: "Chargez un dossier d'exports pour afficher les barres divergentes de la trajectoire lexicale.",
    suiviWaterfalls: "Chargez un dossier d'exports pour afficher les waterfalls de contribution de la trajectoire lexicale.",
    suiviMatrixPlot: "Chargez un dossier d'exports pour afficher la matrice de divergence de Jensen-Shannon.",
    suiviMatrixTable: "Chargez un dossier d'exports pour afficher le tableau de la matrice de divergence de Jensen-Shannon.",
    suiviWordclouds: "Chargez un dossier d'exports pour afficher les nuages de mots de la trajectoire lexicale.",
    simiGraph: "Vous devez réaliser une CHD avant l'analyse de similitudes.",
    simiBurtPlot: "Les indicateurs de Burt sont disponibles après une nouvelle analyse de similitudes.",
    simiBurtNetworkPlot: "Le réseau des mots-ponts sera disponible après une analyse de similitudes.",
    simiBurtTable: "Aucun indicateur de Burt disponible pour cette analyse."
  };

  Object.entries(resultContainers).forEach(([key, container]) => {
    if (!clearContainer(container)) {
      return;
    }
    container.appendChild(createEmptyState(messages[key]));
  });

  renderAnalysisSummary(null);
  renderZipfChart(null);
  const resumeBurt = document.getElementById("simiBurtSummary");
  const liensBurt = document.getElementById("simiBurtExports");
  const tableauBurt = document.getElementById("simiBurtPrioritaires");
  const statutBurt = document.getElementById("simiBurtPrioritairesStatut");
  if (tableauBurt) tableauBurt.replaceChildren();
  if (statutBurt) statutBurt.textContent = "";
  if (resumeBurt) resumeBurt.replaceChildren();
  if (liensBurt) liensBurt.replaceChildren();
  activateSimiSubTab("graphe");
  applySimiZoom();
}

async function runMultimodalComparisonCase(side, progressController, progressPlan) {
  const source = getMultimodalComparisonSource(side);
  if (!source?.value) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Source ${side === "b" ? "B" : "A"} manquante.`,
      { isError: true }
    );
    return null;
  }

  const label = getMultimodalComparisonLabel(side);
  const sourceLabel = side === "b" ? "B" : "A";

  const extractionRequest = buildMultimodalComparisonExtractionRequest(side);
  if (!extractionRequest) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Impossible de préparer l'extraction pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }
  const extractionResponse = await runMultimodalScript(extractionRequest, {
    title: `Comparaison ${sourceLabel}`,
    message: `Extraction des fichiers pour ${label}...`,
    statusElement: multimodalCompareAbRunStatus,
    actionButton: runMultimodalCompareAbBtn,
    progressController,
    openProgress: false,
    closeProgressOnSuccess: false,
    closeProgressOnError: true,
    progressRange: progressPlan.extraction,
    hydrateAssets: false,
    recordHistory: false,
    plannedStages: [
      `Préparation de la source ${sourceLabel}...`,
      `Téléchargement ou copie locale ${sourceLabel}...`,
      `Extraction MP3 et images ${sourceLabel}...`,
    ],
  });
  if (!extractionResponse) return null;
  const extraction = getMultimodalComparisonExtractionArtifacts(extractionResponse);
  setMultimodalComparisonLatestExtraction(side, extraction);
  if (!String(extraction.framesDirPath || "").trim()) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Aucune séquence d'images extraite pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }

  const audioRequest = buildMultimodalComparisonAudioRequest(side, extraction);
  if (!audioRequest) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Impossible de préparer l'analyse audio pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }
  const audioResponse = await runMultimodalScript(audioRequest, {
    title: `Comparaison ${sourceLabel}`,
    message: `Analyse audio pour ${label}...`,
    statusElement: multimodalCompareAbRunStatus,
    actionButton: runMultimodalCompareAbBtn,
    progressController,
    openProgress: false,
    closeProgressOnSuccess: false,
    closeProgressOnError: true,
    progressRange: progressPlan.audio,
    hydrateAssets: false,
    recordHistory: false,
    plannedStages: [
      `Préparation audio ${sourceLabel}...`,
      `Transcription Whisper ${sourceLabel}...`,
      `Calcul des indicateurs audio ${sourceLabel}...`,
    ],
  });
  if (!audioResponse) return null;
  const audio = getMultimodalComparisonAudioArtifacts(audioResponse);
  if (!String(audio.segmentsGlobalCsvPath || "").trim()) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Aucun fichier segments_texte_global_complet.csv produit pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }

  if (multimodalMotionAnatomyMode?.value !== "corps_entier" && multimodalMotionFaceAnalysisMode?.value === "manuel") {
    progressController?.close();
    const selectionReady = await ensureMultimodalComparisonFaceSelection(side, extraction, label);
    if (!selectionReady) {
      setReadonlyStatus(
        multimodalCompareAbRunStatus,
        `Analyse interrompue pour ${label} : aucune sélection de visage n'a été validée.`,
        { isError: true }
      );
      return null;
    }
    progressController?.open("Comparaison A/B", `Reprise de l'analyse mouvements pour ${label}...`);
    progressController?.set(progressPlan.motion[0], `Reprise de l'analyse mouvements pour ${label}...`);
  }

  const motionRequest = buildMultimodalComparisonMotionRequest(side, extraction);
  if (!motionRequest) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Impossible de lancer l'analyse mouvements pour la série ${sourceLabel} : dossier d'images introuvable.`,
      { isError: true }
    );
    return null;
  }
  const motionResponse = await runMultimodalScript(motionRequest, {
    title: `Comparaison ${sourceLabel}`,
    message: `Analyse des mouvements pour ${label}...`,
    statusElement: multimodalCompareAbRunStatus,
    actionButton: runMultimodalCompareAbBtn,
    progressController,
    openProgress: false,
    closeProgressOnSuccess: false,
    closeProgressOnError: true,
    progressRange: progressPlan.motion,
    hydrateAssets: false,
    recordHistory: false,
    plannedStages: [
      `Préparation des images ${sourceLabel}...`,
      `Optical flow ${sourceLabel}...`,
      `Agrégation mouvements ${sourceLabel}...`,
    ],
  });
  if (!motionResponse) return null;
  const motion = getMultimodalComparisonMotionArtifacts(motionResponse);
  if (!String(motion.framesCsvPath || "").trim()) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Aucun CSV mouvements_frames_complet.csv produit pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }

  const alignRequest = buildMultimodalComparisonAlignRequest(side, extraction, audio, motion);
  if (!alignRequest) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Impossible de lancer l'alignement pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }
  const alignResponse = await runMultimodalScript(alignRequest, {
    title: `Comparaison ${sourceLabel}`,
    message: `Alignement multimodal pour ${label}...`,
    statusElement: multimodalCompareAbRunStatus,
    actionButton: runMultimodalCompareAbBtn,
    progressController,
    openProgress: false,
    closeProgressOnSuccess: false,
    closeProgressOnError: true,
    progressRange: progressPlan.align,
    hydrateAssets: false,
    recordHistory: false,
    plannedStages: [
      `Projection des segments ${sourceLabel}...`,
      `Projection des mouvements ${sourceLabel}...`,
      `CSV synchronisé ${sourceLabel}...`,
    ],
  });
  if (!alignResponse) return null;
  const align = getMultimodalComparisonAlignmentArtifacts(alignResponse);
  if (!String(align.alignedSegmentsCsvPath || "").trim()) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Aucun fichier segments_texte_sync_complet.csv produit pour la série ${sourceLabel}.`,
      { isError: true }
    );
    return null;
  }

  return {
    side,
    label,
    source,
    extraction,
    audio,
    motion,
    align,
  };
}

async function runMultimodalComparisonAbPipeline() {
  const sourceA = getMultimodalComparisonSource("a");
  const sourceB = getMultimodalComparisonSource("b");
  if (!sourceA?.value || !sourceB?.value) {
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      "Renseigne d'abord une source A et une source B.",
      { isError: true }
    );
    return;
  }

  setMultimodalComparisonAbRunning(true);
  if (appState.multimodalComparisonAB) {
    appState.multimodalComparisonAB.result = null;
  }
  renderMultimodalWorkspace();
  activateMultimodalSubTab("multimodale_comparaison_ab");

  multimodalProgression.open("Comparaison A/B", "Préparation des deux séries...");
  multimodalProgression.set(1, "Préparation de la comparaison A/B...");
  await waitForNextPaintFrame();

  try {
    const caseA = await runMultimodalComparisonCase("a", multimodalProgression, {
      extraction: [2, 14],
      audio: [14, 24],
      motion: [24, 38],
      align: [38, 48],
    });
    if (!caseA) {
      multimodalProgression.close();
      return;
    }

    const caseB = await runMultimodalComparisonCase("b", multimodalProgression, {
      extraction: [48, 60],
      audio: [60, 70],
      motion: [70, 84],
      align: [84, 94],
    });
    if (!caseB) {
      multimodalProgression.close();
      return;
    }

    const comparisonRequest = buildMultimodalComparisonAbRequest(caseA, caseB);
    if (!comparisonRequest) {
      setReadonlyStatus(
        multimodalCompareAbRunStatus,
        "Impossible de construire la comparaison A/B : CSV synchronisés manquants.",
        { isError: true }
      );
      multimodalProgression.close();
      return;
    }

    const comparisonResponse = await runMultimodalScript(comparisonRequest, {
      title: "Comparaison A/B",
      message: "Construction de la comparaison finale...",
      statusElement: multimodalCompareAbRunStatus,
      actionButton: runMultimodalCompareAbBtn,
      progressController: multimodalProgression,
      openProgress: false,
      closeProgressOnSuccess: false,
      closeProgressOnError: true,
      progressRange: [94, 100],
      hydrateAssets: false,
      recordHistory: false,
      plannedStages: [
        "Normalisation temporelle A/B...",
        "Calcul des écarts d'indicateurs...",
        "Écriture des exports de comparaison...",
      ],
    });
    if (!comparisonResponse) {
      multimodalProgression.close();
      return;
    }

    hydrateMultimodalComparisonAbAssets(comparisonResponse, { caseA, caseB });
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      `Terminé. Exports écrits dans : ${comparisonResponse.outputDir}`
    );
    multimodalProgression.set(100, "Comparaison A/B terminée.");
    setTimeout(() => multimodalProgression.close(), 700);
    renderMultimodalWorkspace();
  } catch (error) {
    log(`[error] ${error?.message || String(error)}`);
    setReadonlyStatus(
      multimodalCompareAbRunStatus,
      error?.message || String(error),
      { isError: true }
    );
    multimodalProgression.set(100, "Comparaison A/B interrompue.");
    multimodalProgression.close();
  } finally {
    setMultimodalComparisonAbRunning(false);
    renderMultimodalWorkspace();
  }
}

topNavLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateTopTab(link.dataset.tabTarget);
  });
});

function determinerModeInitialChd(button) {
  return button.closest('[data-subpanel="discrimination_simple"]')
    ? "discrimination_simple"
    : "manuel";
}

document.querySelectorAll("[data-open-chd-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    openChdConfigDialog(determinerModeInitialChd(button));
  });
});

document.querySelectorAll("[data-open-simi-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    void openSimiConfigDialog();
  });
});

document.querySelectorAll("[data-open-suivi-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    openSuiviConfigDialog();
  });
});

closeChdDialogBtn.addEventListener("click", () => {
  closeChdConfigDialog();
});

launchChdDialogBtn.addEventListener("click", () => {
  applyDialogValuesToSource();
  closeChdConfigDialog();
  activateTopTab("analyse");
  log("[info] Lancement de l'analyse CHD depuis la boite de dialogue.");
  void startAnalysis();
});

closeSimiDialogBtn.addEventListener("click", () => {
  closeSimiConfigDialog();
});

// Module indépendant : son bouton ne modifie aucun contrôle des similitudes.
initialiserIntermediariteStructurale(() => {
  void startAnalysis("structural");
});

launchSimiDialogBtn.addEventListener("click", () => {
  applyDialogValues(simiConfigDialogContent);
  renderSimiTermsPickers(document);
  closeSimiConfigDialog();
  activateTopTab("analyse");
  log("[info] Lancement de l'analyse de similitudes depuis la boite de dialogue.");
  void startAnalysis("simi");
});

closeSuiviDialogBtn?.addEventListener("click", () => {
  closeSuiviConfigDialog();
});

closeMultimodalCompareAbDialogBtn?.addEventListener("click", () => {
  closeMultimodalCompareAbConfigDialog();
});

applyMultimodalCompareAbDialogBtn?.addEventListener("click", () => {
  applyDialogValues(multimodalCompareAbConfigDialogContent);
  closeMultimodalCompareAbConfigDialog();
  renderMultimodalWorkspace();
});

closeImagePreviewBtn?.addEventListener("click", () => {
  closeImagePreview();
});

imagePreviewPrevBtn?.addEventListener("click", () => {
  navigateImagePreview(-1);
});

imagePreviewNextBtn?.addEventListener("click", () => {
  navigateImagePreview(1);
});

imagePreviewDialog?.addEventListener("keydown", (event) => {
  if (!imagePreviewDialog.open) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    navigateImagePreview(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    navigateImagePreview(1);
  }
});

closeMultimodalFaceSelectionBtn?.addEventListener("click", () => {
  closeMultimodalFaceSelectionDialog();
});

multimodalFaceSelectionDialog?.addEventListener("close", () => {
  const session = multimodalFaceSelectionSession;
  if (multimodalFaceSelectionStage) {
    multimodalFaceSelectionStage.innerHTML = "";
  }
  multimodalFaceSelectionSession = null;
  if (session && !session.handled && typeof session.onClose === "function") {
    session.onClose();
  }
});

resetMultimodalFaceSelectionBtn?.addEventListener("click", () => {
  multimodalFaceSelectionDraft = null;
  const sourceItems = getActiveMultimodalFaceSelectionSessionSources();
  const activeSelection = getActiveMultimodalFaceSelectionSessionSelection();
  const sourceIndex = Number(multimodalFaceSelectionSource?.value || Number(activeSelection?.sourceIndex) || 0);
  const safeIndex = Math.max(0, Math.min(sourceItems.length - 1, sourceIndex));
  const sourceItem = sourceItems[safeIndex] || null;
  if (sourceItem) {
    renderMultimodalFaceSelectionSurface(sourceItem);
  } else if (multimodalFaceSelectionCoords) {
    multimodalFaceSelectionCoords.textContent = "Aucune zone dessinée.";
  }
});

multimodalFaceSelectionSource?.addEventListener("change", () => {
  const sourceItems = getActiveMultimodalFaceSelectionSessionSources();
  const sourceIndex = Number(multimodalFaceSelectionSource.value || 0);
  const safeIndex = Math.max(0, Math.min(sourceItems.length - 1, sourceIndex));
  const sourceItem = sourceItems[safeIndex] || null;
  multimodalFaceSelectionDraft = null;
  if (sourceItem) {
    renderMultimodalFaceSelectionSurface(sourceItem);
  } else if (multimodalFaceSelectionCoords) {
    multimodalFaceSelectionCoords.textContent = "Aucune zone dessinée.";
  }
});

saveMultimodalFaceSelectionBtn?.addEventListener("click", () => {
  const session = multimodalFaceSelectionSession;
  const sourceItems = getActiveMultimodalFaceSelectionSessionSources();
  const sourceIndex = Number(multimodalFaceSelectionSource?.value || 0);
  const safeIndex = Math.max(0, Math.min(sourceItems.length - 1, sourceIndex));
  const sourceItem = sourceItems[safeIndex] || null;
  if (!sourceItem || !Array.isArray(multimodalFaceSelectionDraft) || multimodalFaceSelectionDraft.length !== 4) {
    if (multimodalFaceSelectionCoords) {
      multimodalFaceSelectionCoords.textContent = "Dessine d'abord un rectangle sur le visage.";
    }
    return;
  }
  const selection = {
    sourceName: sourceItem.sourceName || sourceItem.name || "image",
    sourceIndex: safeIndex,
    box: [...multimodalFaceSelectionDraft],
  };
  if (session) {
    session.selection = selection;
    session.handled = true;
    if (typeof session.onSave === "function") {
      session.onSave(selection);
    }
  } else {
    appState.multimodalSelectedFaceSelection = selection;
  }
  closeMultimodalFaceSelectionDialog();
  renderMultimodalWorkspace();
});

multimodalSelectFaceBtn?.addEventListener("click", () => {
  openMultimodalFaceSelectionDialog();
});

multimodalClearFaceSelectionBtn?.addEventListener("click", () => {
  clearMultimodalFaceSelection();
});

closeTermSegmentsBtn?.addEventListener("click", () => {
  closeTermSegmentsDialog();
});

closeSpecificitiesBtn?.addEventListener("click", () => {
  closeSpecificitiesDialog();
});

runSpecificitiesBtn?.addEventListener("click", (evenement) => {
  // Ne jamais déclencher une navigation via le clic du calcul lexical.
  evenement.preventDefault();
  evenement.stopPropagation();
  void runSpecificitiesFromDialog();
});

// Un changement de modalités ou d'indice invalide le résultat du mot précédent.
specificitiesVariable?.addEventListener("change", () => {
  viderResultatsMotDialogue();
});
specificitiesIndex?.addEventListener("change", () => {
  viderResultatsMotDialogue();
});

openChronologyDialogBtn?.addEventListener("click", () => {
  void openChronologyDialog();
});

closeChronologyBtn?.addEventListener("click", () => {
  closeChronologyDialog();
});

chronologyTimeVariable?.addEventListener("change", () => {
  refreshChronologyComparisonOptions();
});

chronologyMode?.addEventListener("change", () => {
  refreshChronologyComparisonOptions();
});

runChronologyBtn?.addEventListener("click", () => {
  void runChronologyFromDialog();
});

openDistanceLabbeResultsDialogBtn?.addEventListener("click", () => {
  void openDistanceLabbeDialog();
});

closeDistanceLabbeBtn?.addEventListener("click", () => {
  closeDistanceLabbeDialog();
});

runDistanceLabbeBtn?.addEventListener("click", () => {
  void runDistanceLabbeFromDialog();
});

termSegmentsDialog?.addEventListener("close", () => {
  ++identifiantRequeteActionChd;
  masquerAttenteActionChd();
  setTermSegmentsExportState();
  setTermChartExportState();
});

buildSubcorpusBtn?.addEventListener("click", () => {
  void saveCurrentSubcorpus();
});

saveChi2PngBtn?.addEventListener("click", () => {
  void saveCurrentChi2Chart();
});

chdTermContextMenu?.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const actionButton = target.closest("[data-chd-term-action]");
  if (!actionButton) return;
  event.preventDefault();
  void invokeChdAction(actionButton.getAttribute("data-chd-term-action") || "");
});

simiZoomInBtn?.addEventListener("click", () => {
  setSimiZoom(appState.simiZoom + 0.2);
});

simiZoomOutBtn?.addEventListener("click", () => {
  setSimiZoom(appState.simiZoom - 0.2);
});

simiZoomResetBtn?.addEventListener("click", () => {
  setSimiZoom(1);
});

afcTermsZoomInBtn?.addEventListener("click", () => {
  if (appState.afcInteractiveDataFile) {
    void openAfcInteractiveExplorer(Math.min(5, afcInteractiveState.scale * 1.2));
  } else {
    setAfcTermsZoom(appState.afcTermsZoom + 0.2);
  }
});

afcTermsZoomOutBtn?.addEventListener("click", () => {
  if (appState.afcInteractiveDataFile) {
    void openAfcInteractiveExplorer(Math.max(0.55, afcInteractiveState.scale * 0.83));
  } else {
    setAfcTermsZoom(appState.afcTermsZoom - 0.2);
  }
});

afcTermsZoomResetBtn?.addEventListener("click", () => {
  if (appState.afcInteractiveDataFile) {
    void openAfcInteractiveExplorer(1);
  } else {
    setAfcTermsZoom(1);
  }
});

afcInteractiveOpenBtn?.addEventListener("click", () => {
  void openAfcInteractiveExplorer();
});

afcLeafletOpenBtn?.addEventListener("click", () => {
  void openAfcLeafletExplorer();
});

afcLeafletCloseBtn?.addEventListener("click", () => {
  if (afcLeafletFrame instanceof HTMLIFrameElement) afcLeafletFrame.srcdoc = "";
  if (typeof afcLeafletDialog?.close === "function") afcLeafletDialog.close();
  else if (afcLeafletDialog) afcLeafletDialog.hidden = true;
});

afcInteractiveCloseBtn?.addEventListener("click", () => {
  closeAfcInteractiveTooltip();
  if (typeof afcInteractiveDialog?.close === "function") afcInteractiveDialog.close();
  else if (afcInteractiveDialog) afcInteractiveDialog.hidden = true;
});

afcInteractiveSearch?.addEventListener("input", updateAfcInteractiveTermVisibility);
afcInteractiveShowClasses?.addEventListener("change", () => {
  const classesGroup = afcInteractiveState.plotGroup?.querySelector(".afc-interactive-classes");
  if (classesGroup instanceof SVGElement) {
    classesGroup.style.display = afcInteractiveShowClasses.checked ? "" : "none";
  }
});
afcInteractiveZoomInBtn?.addEventListener("click", () => {
  setAfcInteractiveZoom(afcInteractiveState.scale * 1.2);
});
afcInteractiveZoomOutBtn?.addEventListener("click", () => {
  setAfcInteractiveZoom(afcInteractiveState.scale * 0.83);
});
afcInteractiveResetBtn?.addEventListener("click", resetAfcInteractiveView);

launchSuiviDialogBtn?.addEventListener("click", () => {
  applyDialogValues(suiviConfigDialogContent);
  renderMorphoPickers(document);
  renderSuiviControls(document, { resetSelection: false });
  closeSuiviConfigDialog();
  activateTopTab("analyse");
  log("[info] Lancement de la trajectoire lexicale depuis la boite de dialogue.");
  void startAnalysis("suivi");
});

suiviVariable?.addEventListener("change", () => {
  renderSuiviControls(document, { resetSelection: true });
});

document.getElementById("suiviAnalysisLayer")?.addEventListener("change", () => {
  renderSuiviControls(document, { resetSelection: false });
});

function updateSpacyOptionsVisibility(scope = document) {
  const root = scope?.querySelector ? scope : document;
  const findField = (id) => root.querySelector(`#${id}, [data-source-id="${id}"]`);
  const dictionarySelection = resolveDictionarySelection(root);
  const source = dictionarySelection.selectedSource;
  const spacyOptions = findField("spacyOptions");
  const spacyModel = findField("spacyModel");
  const useExpressions = findField("useExpressions");
  const useAnnotationExpressions = findField("useAnnotationExpressions");
  const expressionMethod = findField("expressionMethod");
  const isSpacy = dictionarySelection.isSpacy;
  const hasBaseExpressions = source === "lexique_fr" || source === "lexique_en";

  if (spacyOptions instanceof HTMLElement) {
    spacyOptions.hidden = !isSpacy;
  }
  if (isSpacy && spacyModel instanceof HTMLInputElement) {
    if (dictionarySelection.presetModel) {
      spacyModel.value = dictionarySelection.presetModel;
      spacyModel.readOnly = true;
    } else {
      spacyModel.readOnly = false;
      if (!spacyModel.value.trim()) spacyModel.value = "en_core_web_md";
    }
  }
  if (useExpressions instanceof HTMLInputElement) {
    useExpressions.disabled = !hasBaseExpressions;
    if (!hasBaseExpressions) useExpressions.checked = false;
  }
  if (useAnnotationExpressions instanceof HTMLInputElement) {
    useAnnotationExpressions.disabled = source !== "lexique_fr";
    if (source !== "lexique_fr") useAnnotationExpressions.checked = false;
  }
  if (expressionMethod instanceof HTMLSelectElement) {
    expressionMethod.disabled = !hasBaseExpressions || !(useExpressions instanceof HTMLInputElement && useExpressions.checked);
  }
}

document.getElementById("suiviEmotionLexicon")?.addEventListener("change", () => {
  renderSuiviControls(document, { resetSelection: false });
});

suiviFilterVariable?.addEventListener("change", () => {
  renderSuiviControls(document, { resetSelection: true });
});

suiviFilterModalite?.addEventListener("change", () => {
  renderSuiviControls(document, { resetSelection: true });
});

document.getElementById("suiviChronologyOrder")?.addEventListener("change", () => {
  renderSuiviControls(document, { resetSelection: false });
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const sourceId = target.dataset.sourceId || target.id;
  if (sourceId !== "dictionarySource" && sourceId !== "useExpressions") return;
  const scope = target.closest("#chdConfigDialogContent") || document;
  updateSpacyOptionsVisibility(scope);
  if (sourceId === "dictionarySource") renderMorphoPickers(scope);
});

[
  "dictionarySource",
  "useLemmas",
  "morphoFilter",
  "posKeep",
  "posKeepSpacy",
  "posKeepSupplementaires",
  "excludeEtre",
  "excludeAvoir",
  "forceVerSup",
  "keepUnknownForms"
].forEach((id) => {
  document.getElementById(id)?.addEventListener("change", () => {
    renderSuiviControls(document, { resetSelection: false });
  });
});

suiviSelectAllBtn?.addEventListener("click", () => {
  if (!(suiviInterviewsSelect instanceof HTMLSelectElement)) return;
  Array.from(suiviInterviewsSelect.options).forEach((option) => {
    option.selected = true;
  });
  updateSuiviSummary(document);
});

suiviClearAllBtn?.addEventListener("click", () => {
  if (!(suiviInterviewsSelect instanceof HTMLSelectElement)) return;
  Array.from(suiviInterviewsSelect.options).forEach((option) => {
    option.selected = false;
  });
  updateSuiviSummary(document);
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const sourceId = target.dataset.sourceId || target.id;
  if (!["suiviVariable", "suiviFilterVariable", "suiviFilterModalite", "suiviChronologyOrder", "suiviAnalysisLayer", "suiviEmotionLexicon"].includes(sourceId)) {
    return;
  }

  const dialogScope = target.closest(".dialog-body");
  if (!dialogScope || !dialogScope.querySelector("[data-source-id='suiviVariable']")) {
    return;
  }

  renderSuiviControls(dialogScope, {
    resetSelection: !["suiviChronologyOrder", "suiviAnalysisLayer", "suiviEmotionLexicon"].includes(sourceId)
  });
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.matches("[data-simi-top-terms-input]")) return;

  const card = target.closest("[data-simi-config-card]");
  if (card) {
    renderSimiTermsPicker(card, { resetSelection: true });
  }
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const suiviActionButton = target.closest("button");
  const suiviSourceId = suiviActionButton?.dataset.sourceId || suiviActionButton?.id || "";
  if (suiviSourceId === "suiviSelectAllBtn" || suiviSourceId === "suiviClearAllBtn") {
    const dialogScope = suiviActionButton?.closest(".dialog-body");
    if (dialogScope && dialogScope.querySelector("[data-source-id='suiviInterviewsSelect']")) {
      const interviewsSelect = getScopedSourceElement(dialogScope, "suiviInterviewsSelect");
      if (interviewsSelect instanceof HTMLSelectElement) {
        Array.from(interviewsSelect.options).forEach((option) => {
          option.selected = suiviSourceId === "suiviSelectAllBtn";
        });
      }
    }
    return;
  }

  const addButton = target.closest("[data-morpho-add-btn]");
  if (!addButton) return;

  const card = addButton.closest("[data-chd-morpho-card]");
  if (!card) return;

  const { hiddenInput, isSupplementary, isSpacy, scope } = getMorphoPickerSettings(card);
  const select = card.querySelector("[data-morpho-available-select]");
  if (!hiddenInput || !select || !select.value) return;

  const categorie = select.value.toUpperCase();
  const selected = splitCsvValues(hiddenInput.value).map((value) => value.toUpperCase());
  if (!selected.includes(categorie)) {
    hiddenInput.value = [...selected, categorie].join(", ");
  }

  // Déplacer une catégorie de l'un à l'autre évite de la compter
  // simultanément comme active et supplémentaire.
  if (!isSpacy) {
    const autreEntree = scope.querySelector(isSupplementary
      ? '[data-morpho-selected-input="iramuteq"]'
      : '[data-morpho-selected-input="supplementaire"]');
    if (autreEntree) {
      autreEntree.value = splitCsvValues(autreEntree.value)
        .filter((valeur) => valeur.toUpperCase() !== categorie)
        .join(", ");
    }
  }
  renderMorphoPickers(scope);
  hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const addButton = target.closest("[data-afc-starred-add-btn]");
  if (!addButton) return;

  const card = addButton.closest("[data-afc-starred-variables-card]");
  if (!card) return;

  const hiddenInput = card.querySelector("[data-afc-starred-selected-input]");
  const select = card.querySelector("[data-afc-starred-available-select]");
  if (!hiddenInput || !select || !select.value) return;

  const selected = splitCsvValues(hiddenInput.value).map((value) => normalizeStarredVariableName(value));
  const nextValue = normalizeStarredVariableName(select.value);
  if (!selected.some((value) => value.toLowerCase() === nextValue.toLowerCase())) {
    hiddenInput.value = [...selected, nextValue].join(", ");
  }
  renderAfcStarredVariablesPicker(card);
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.matches("[data-classes-mode-select]")) {
    const card = target.closest("[data-classes-mode-card]");
    if (card) {
      renderClassesModeCard(card);
    }
    return;
  }
  if (target.matches("[data-classes-bound-input], [data-auto-discriminant-toggle], [data-auto-discriminant-range-input], [data-auto-discriminant-score-mode]")) {
    const card = target.closest("[data-classes-mode-card]");
    if (card) {
      renderClassesModeCard(card);
    }
    return;
  }
  if (!target.matches("[data-classification-radio]")) return;
  if (target instanceof HTMLInputElement && !target.checked) return;

  const card = target.closest("[data-classification-mode-card]");
  if (!card) return;

  const hiddenInput = card.querySelector("#classificationMode, [data-source-id='classificationMode']");
  if (!hiddenInput) return;

  hiddenInput.value = target.value === "double" ? "double" : "simple";
  renderClassificationModeCard(card);
  hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.matches("[data-classes-bound-input], [data-auto-discriminant-range-input]")) return;
  const card = target.closest("[data-classes-mode-card]");
  if (card) {
    renderClassesModeCard(card);
  }
});

chdSubNavLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateChdSubTab(link.dataset.subtabTarget);
  });
});

simiSubNavLinks.forEach((lien) => {
  lien.addEventListener("click", () => {
    activateSimiSubTab(lien.dataset.simiSubtabTarget);
  });
});

suiviSubNavLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateSuiviSubTab(link.dataset.suiviSubtabTarget);
  });
});

multimodalSubNavLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateMultimodalSubTab(link.dataset.multimodalSubtabTarget);
  });
});

motionResultTabLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateMotionResultTab(link.dataset.motionResultTarget);
  });
});

helpSubNavLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateHelpSubTab(link.dataset.helpSubtabTarget);
  });
});

enforceExclusiveCheckboxPair(multimodalFrameRate1, multimodalFrameRate25);
enforceExclusiveCheckboxPair(multimodalFrameQualityLow, multimodalFrameQualityHigh);

window.addEventListener("resize", () => {
  syncDendrogramSizing();
  applyAfcTermsZoom();
});

function ouvrirImportationCorpus() {
  activateTopTab("corpus");
  corpusFileInput.value = "";
  corpusFileInput.click();
}

importCorpusTabBtn?.addEventListener("click", ouvrirImportationCorpus);

annotationImportBtn?.addEventListener("click", () => {
  annotationImportCsv?.click();
});

multimodalPickCookiesBtn?.addEventListener("click", () => {
  if (!multimodalCookiesFile) return;
  multimodalCookiesFile.value = "";
  multimodalCookiesFile.click();
});

multimodalPickAudioBtn?.addEventListener("click", () => {
  if (!multimodalAudioFile) return;
  multimodalAudioFile.value = "";
  multimodalAudioFile.click();
});

multimodalPickVideoBtn?.addEventListener("click", () => {
  if (!multimodalVideoFile) return;
  multimodalVideoFile.value = "";
  multimodalVideoFile.click();
});

multimodalComparePickVideoABtn?.addEventListener("click", () => {
  if (!multimodalCompareVideoFileA) return;
  multimodalCompareVideoFileA.value = "";
  multimodalCompareVideoFileA.click();
});

multimodalComparePickVideoBBtn?.addEventListener("click", () => {
  if (!multimodalCompareVideoFileB) return;
  multimodalCompareVideoFileB.value = "";
  multimodalCompareVideoFileB.click();
});

multimodalCompareSelectFaceABtn?.addEventListener("click", async () => {
  await openMultimodalComparisonFaceSelectionDialog("a");
});

multimodalCompareSelectFaceBBtn?.addEventListener("click", async () => {
  await openMultimodalComparisonFaceSelectionDialog("b");
});

multimodalCompareClearFaceABtn?.addEventListener("click", () => {
  clearMultimodalComparisonFaceSelection("a");
});

multimodalCompareClearFaceBBtn?.addEventListener("click", () => {
  clearMultimodalComparisonFaceSelection("b");
});

multimodalComparePickOutputDirBtn?.addEventListener("click", async () => {
  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    setReadonlyStatus(multimodalCompareOutputDirStatus, "Le choix du dossier A/B n'est disponible que dans l'application Tauri.", { isError: true });
    return;
  }
  try {
    const selectedPath = await tauriInvoke("pick_output_directory");
    if (appState.multimodalComparisonAB && selectedPath) {
      appState.multimodalComparisonAB.outputDir = String(selectedPath).trim();
    }
    renderMultimodalWorkspace();
  } catch (error) {
    setReadonlyStatus(multimodalCompareOutputDirStatus, error?.message || String(error), { isError: true });
  }
});

multimodalCompareAbToggleSettingsBtn?.addEventListener("click", () => {
  openMultimodalCompareAbConfigDialog();
});

multimodalPickOutputDirBtn?.addEventListener("click", async () => {
  const tauriInvoke = getTauriInvoke();
  if (!tauriInvoke) {
    setReadonlyStatus(multimodalOutputDirStatus, "Le choix de dossier n'est disponible que dans l'application Tauri.", { isError: true });
    return;
  }
  try {
    const selectedPath = await tauriInvoke("pick_output_directory");
    if (selectedPath) {
      appState.multimodalOutputDir = String(selectedPath).trim();
    }
    renderMultimodalWorkspace();
  } catch (error) {
    setReadonlyStatus(multimodalOutputDirStatus, error?.message || String(error), { isError: true });
  }
});

multimodalAudioImportShortcutBtn?.addEventListener("click", () => {
  if (!multimodalAudioFile) return;
  multimodalAudioFile.value = "";
  multimodalAudioFile.click();
});

multimodalImagesImportShortcutBtn?.addEventListener("click", () => {
  if (!multimodalImagesFiles) return;
  multimodalImagesFiles.value = "";
  multimodalImagesFiles.click();
});

multimodalAlignAudioShortcutBtn?.addEventListener("click", () => {
  activateMultimodalSubTab("multimodale_audio");
  revealMultimodalElement(multimodalAudioPausesPlot || runMultimodalAudioBtn);
});

multimodalAlignImageShortcutBtn?.addEventListener("click", () => {
  activateMultimodalSubTab("multimodale_mouvements");
  revealMultimodalElement(runMultimodalMotionBtn);
});

multimodalPickSegmentsBtn?.addEventListener("click", () => {
  if (!multimodalSegmentsFile) return;
  multimodalSegmentsFile.value = "";
  multimodalSegmentsFile.click();
});

multimodalYoutubeUrl?.addEventListener("input", () => {
  renderMultimodalWorkspace();
});

multimodalCompareYoutubeUrlA?.addEventListener("input", () => {
  resetMultimodalComparisonSourceRuntime("a", { rerender: false });
  renderMultimodalWorkspace();
});

multimodalCompareYoutubeUrlB?.addEventListener("input", () => {
  resetMultimodalComparisonSourceRuntime("b", { rerender: false });
  renderMultimodalWorkspace();
});

multimodalCompareFrameRate?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

[
  multimodalCompareStartHoursA,
  multimodalCompareStartMinutesA,
  multimodalCompareStartSecondsA,
  multimodalCompareEndHoursA,
  multimodalCompareEndMinutesA,
  multimodalCompareEndSecondsA,
  multimodalCompareStartHoursB,
  multimodalCompareStartMinutesB,
  multimodalCompareStartSecondsB,
  multimodalCompareEndHoursB,
  multimodalCompareEndMinutesB,
  multimodalCompareEndSecondsB,
].forEach((input) => {
  input?.addEventListener("input", () => {
    const side = [
      multimodalCompareStartHoursB,
      multimodalCompareStartMinutesB,
      multimodalCompareStartSecondsB,
      multimodalCompareEndHoursB,
      multimodalCompareEndMinutesB,
      multimodalCompareEndSecondsB,
    ].includes(input)
      ? "b"
      : "a";
    resetMultimodalComparisonSourceRuntime(side, { rerender: false });
    renderMultimodalWorkspace();
  });
});

multimodalCookiesFile?.addEventListener("change", async () => {
  await persistSelectedMultimodalFile("cookies", multimodalCookiesFile, multimodalCookiesStatus);
});

multimodalAudioFile?.addEventListener("change", async () => {
  await persistSelectedMultimodalFile("audio", multimodalAudioFile, multimodalAudioStatus);
});

multimodalVideoFile?.addEventListener("change", async () => {
  if (getSelectedFile(multimodalVideoFile)) {
    appState.multimodalSelectedImageFiles = [];
    appState.multimodalLocalPaths.imagesDir = "";
    appState.multimodalImagePaths = [];
  }
  await persistSelectedMultimodalFile("video", multimodalVideoFile, multimodalVideoStatus);
});

multimodalCompareVideoFileA?.addEventListener("change", async () => {
  await persistSelectedMultimodalComparisonVideo("a");
});

multimodalCompareVideoFileB?.addEventListener("change", async () => {
  await persistSelectedMultimodalComparisonVideo("b");
});

multimodalSegmentsFile?.addEventListener("change", async () => {
  const selectedFile = getSelectedMultimodalSegmentsFile();
  let segmentsCsvIsValid = false;
  if (selectedFile) {
    try {
      appState.multimodalSegmentsPreviewParsed = parseCsv(await selectedFile.text());
      segmentsCsvIsValid = isValidAlignmentSegmentsSelection(selectedFile, appState.multimodalSegmentsPreviewParsed);
    } catch (_error) {
      appState.multimodalSegmentsPreviewParsed = null;
    }
  } else {
    appState.multimodalSegmentsPreviewParsed = null;
  }
  await persistSelectedMultimodalFile("segments", multimodalSegmentsFile, multimodalSegmentsStatus);
  if (selectedFile && !segmentsCsvIsValid) {
    setMultimodalInputError(
      "segments",
      isAnomalyOnlySegmentsFile(selectedFile)
        ? "Le CSV choisi est segments_texte_anomalies_complet.csv. Pour Alignement, charge segments_texte_global_complet.csv."
        : "Le CSV choisi n'est pas un fichier de segments texte valide. Charge segments_texte_global_complet.csv avec les colonnes start_sec, end_sec et text."
    );
  } else {
    setMultimodalInputError("segments", "");
  }
  renderMultimodalWorkspace();
  renderMultimodalAlignmentResults();
});

multimodalImagesFiles?.addEventListener("change", async () => {
  appState.multimodalSelectedImageFiles = Array.from(multimodalImagesFiles.files || []).sort((left, right) =>
    naturalCompareValues(left?.name || "", right?.name || "")
  );
  clearMultimodalFaceSelection({ rerender: false });
  await persistSelectedMultimodalImages();
});

multimodalExtractMp4?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalExtractMp3?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalExtractWav?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalExtractSegments?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalExtractImages?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalAlignOverlayImages?.addEventListener("change", () => {
  renderMultimodalWorkspace();
  renderMultimodalAlignmentResults();
});

multimodalAlignOverlaySegments?.addEventListener("change", () => {
  renderMultimodalWorkspace();
  renderMultimodalAlignmentResults();
});

multimodalAlignOverlayAudio?.addEventListener("change", () => {
  renderMultimodalWorkspace();
  renderMultimodalAlignmentResults();
});

multimodalAlignImageView?.addEventListener("change", () => {
  renderMultimodalAlignmentResults();
});

multimodalAlignTimelineScale?.addEventListener("change", () => {
  renderMultimodalAlignmentResults();
});

multimodalAlignCurveMode?.addEventListener("change", () => {
  renderMultimodalAlignmentResults();
});

multimodalMotionAnatomyMode?.addEventListener("change", () => {
  if (multimodalMotionFaceAnalysisMode) {
    multimodalMotionFaceAnalysisMode.disabled = multimodalMotionAnatomyMode?.value === "corps_entier";
    if (multimodalMotionFaceAnalysisMode.disabled) {
      multimodalMotionFaceAnalysisMode.value = "principal";
    }
  }
  renderMultimodalWorkspace();
});

multimodalMotionAnatomyBackend?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalMotionFaceAnalysisMode?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

multimodalIntervalMode?.addEventListener("change", () => {
  renderMultimodalWorkspace();
});

[
  multimodalExtractStartHours,
  multimodalExtractStartMinutes,
  multimodalExtractStartSeconds,
  multimodalExtractEndHours,
  multimodalExtractEndMinutes,
  multimodalExtractEndSeconds,
].forEach((input) => {
  input?.addEventListener("input", () => {
    renderMultimodalWorkspace();
  });
});

runMultimodalYtdlpBtn?.addEventListener("click", async () => {
  multimodalProgression.open("Export multimodal", "Initialisation de l'export des fichiers...");
  multimodalProgression.set(1, "Préparation de la demande d'export...");

  const extractionRequest = buildMultimodalYtdlpArgs();
  const wantsSegments = shouldPrepareMultimodalTimestampedSegments();
  const initialAudioRequest = wantsSegments ? buildMultimodalAudioArgs() : null;

  if (!extractionRequest && !initialAudioRequest) {
    log("[error] Sélectionnez une source multimodale puis cochez au moins une sortie à préparer.");
    setReadonlyStatus(multimodalYtdlpRunStatus, "Sélectionnez une source multimodale puis cochez au moins une sortie à préparer.", { isError: true });
    multimodalProgression.close();
    return;
  }

  let extractionResponse = null;
  const extractionRange = wantsSegments ? [4, 72] : [4, 96];
  const segmentsRange = extractionRequest ? [72, 96] : [4, 96];
  if (extractionRequest) {
    extractionResponse = await runMultimodalScript(extractionRequest, {
      title: "Préparation multimodale",
      message: "Préparation des fichiers cochés en cours...",
      statusElement: multimodalYtdlpRunStatus,
      actionButton: runMultimodalYtdlpBtn,
      progressController: multimodalProgression,
      openProgress: false,
      closeProgressOnSuccess: false,
      closeProgressOnError: true,
      progressRange: extractionRange,
      plannedStages: [
        "Préparation de la source vidéo et des cookies...",
        "Téléchargement ou découpage de l'intervalle demandé...",
        "Normalisation et conversions demandées...",
        "Extraction des pistes audio demandées...",
        "Extraction des images si cochée..."
      ],
    });
    if (!extractionResponse) {
      return;
    }
  }

  if (wantsSegments) {
    const audioRequest = buildMultimodalAudioArgs();
    if (!audioRequest) {
      setReadonlyStatus(
        multimodalYtdlpRunStatus,
        "Impossible de préparer les segments horodatés : aucune source audio exploitable n'est disponible.",
        { isError: true }
      );
      multimodalProgression.close();
      return;
    }

    multimodalProgression.set(segmentsRange[0], "Préparation de l'export des segments horodatés...");
    const audioResponse = await runMultimodalScript(audioRequest, {
      title: "Préparation des segments horodatés",
      message: "Transcription et export des segments avec timestamp en cours...",
      statusElement: multimodalYtdlpRunStatus,
      actionButton: runMultimodalYtdlpBtn,
      progressController: multimodalProgression,
      openProgress: false,
      closeProgressOnSuccess: false,
      closeProgressOnError: true,
      progressRange: segmentsRange,
      plannedStages: [
        "Préparation de la source audio...",
        "Découpage sur l'intervalle demandé...",
        "Extraction WAV standardisée...",
        "Transcription Whisper...",
        "Export des segments horodatés..."
      ],
    });
    if (!audioResponse) {
      return;
    }
  }

  const baseOutputDir = getMultimodalBaseOutputDir() || "multimodale/exports";
  setReadonlyStatus(multimodalYtdlpRunStatus, `Terminé. Exports écrits dans : ${baseOutputDir}`);
  multimodalProgression.set(100, "Export multimodal terminé.");
  setTimeout(() => multimodalProgression.close(), 700);
});

runMultimodalAudioBtn?.addEventListener("click", async () => {
  const request = buildMultimodalAudioArgs();
  if (!request) {
    log("[error] Sélectionnez une source audio, une vidéo ou une URL YouTube.");
    setReadonlyStatus(multimodalAudioRunStatus, "Sélectionnez une source audio, une vidéo ou une URL YouTube.", { isError: true });
    return;
  }
  await runMultimodalScript(request, {
    title: "Analyse audio",
    message: "Transcription et indicateurs audio en cours...",
    statusElement: multimodalAudioRunStatus,
    actionButton: runMultimodalAudioBtn,
    plannedStages: [
      "Préparation de la source audio...",
      "Découpage sur l'intervalle demandé...",
      "Extraction WAV standardisée...",
      "Transcription Whisper...",
      "Calcul des pauses et indicateurs audio...",
      "Export des tableaux et du graphe Altair..."
    ],
  });
});

runMultimodalMotionBtn?.addEventListener("click", async () => {
  if (multimodalMotionFaceAnalysisMode?.value === "manuel" && !getMultimodalSelectedFaceBoxArg()) {
    const message = "Dessine d'abord un rectangle sur le visage à suivre avec « Sélectionner le visage à la souris ».";
    log(`[error] ${message}`);
    setReadonlyStatus(multimodalMotionRunStatus, message, { isError: true });
    return;
  }
  const request = buildMultimodalMotionArgs();
  if (!request) {
    log("[error] Sélectionnez ou préparez d'abord une séquence d'images pour l'analyse des mouvements.");
    setReadonlyStatus(multimodalMotionRunStatus, "Sélectionnez ou préparez d'abord une séquence d'images pour l'analyse des mouvements.", { isError: true });
    return;
  }
  multimodalProgression.open("Analyse mouvements", "Préparation de la séquence d'images...");
  multimodalProgression.set(1, "Préparation de la séquence d'images...");
  await waitForNextPaintFrame();
  const response = await runMultimodalScript(request, {
    title: "Analyse mouvements",
    message: "Optical flow et indicateurs vidéo en cours...",
    statusElement: multimodalMotionRunStatus,
    actionButton: runMultimodalMotionBtn,
    openProgress: false,
    plannedStages: [
      "Préparation de la séquence d'images...",
      "Calcul de l'optical flow...",
      "Détection de la zone anatomique choisie...",
      "Calcul des indicateurs ROI et sous-zones...",
      "Agrégation des fenêtres temporelles...",
      "Génération des vues magnitude, HSV, vecteurs, superposition et annotée..."
    ],
  });
  if (response) {
    updateMotionRunStatusFromSummary();
  }
});

runMultimodalAlignBtn?.addEventListener("click", async () => {
  const request = buildMultimodalAlignArgs();
  if (!request) {
    log("[error] Sélectionnez des images ou une vidéo, puis un CSV de segments.");
    setReadonlyStatus(multimodalAlignRunStatus, "Sélectionnez des images ou une vidéo, puis un CSV de segments.", { isError: true });
    return;
  }
  await runMultimodalScript(request, {
    title: "Alignement multimodal",
    message: "Alignement des images et des segments en cours...",
    statusElement: multimodalAlignRunStatus,
    actionButton: runMultimodalAlignBtn,
    plannedStages: [
      "Préparation de la source visuelle...",
      "Chargement ou extraction des images...",
      "Chargement du CSV de segments...",
      "Alignement segment ↔ images...",
      "Export du tableau et du graphe Altair..."
    ],
  });
});

runMultimodalNodesBtn?.addEventListener("click", async () => {
  const request = buildMultimodalNodesArgs();
  if (!request) {
    log("[error] Lance d'abord l'alignement et garde les mouvements disponibles pour construire les nœuds.");
    setReadonlyStatus(multimodalNodesRunStatus, "Lance d'abord l'alignement et garde les mouvements disponibles pour construire les nœuds.", { isError: true });
    return;
  }
  await runMultimodalScript(request, {
    title: "Carte réseau",
    message: "Construction des noeuds multimodaux en cours...",
    statusElement: multimodalNodesRunStatus,
    actionButton: runMultimodalNodesBtn,
    plannedStages: [
      "Chargement de l'alignement...",
      "Repérage des pics d'entropie...",
      "Regroupement en événements visuels...",
      "Association aux segments de texte...",
      "Calcul des liens temporels, visuels et lexicaux...",
      "Export du graphe et des tableaux..."
    ],
  });
});

multimodalNodesEventMode?.addEventListener("change", () => {
  syncMultimodalNodesControls();
});

runMultimodalCompareAbBtn?.addEventListener("click", async () => {
  await runMultimodalComparisonAbPipeline();
});

annotationCorpusText?.addEventListener("input", () => {
  renderAnnotationPreview();
});

annotationCorpusText?.addEventListener("mouseup", () => {
  updateAnnotationSelectionFields(getAnnotationSelectionFromTextarea());
});

annotationCorpusText?.addEventListener("keyup", () => {
  updateAnnotationSelectionFields(getAnnotationSelectionFromTextarea());
});

annotationSelection?.addEventListener("input", () => {
  if (annotationNorm) {
    annotationNorm.value = buildAnnotationNormValue(annotationSelection.value);
  }
});

annotationAddEntryBtn?.addEventListener("click", () => {
  try {
    const selectionValue =
      annotationSelection?.value || getAnnotationSelectionFromTextarea() || "";
    const dicMot = normalizeAnnotationSelectionValue(selectionValue);
    const dicNorm =
      normalizeAnnotationSelectionValue(annotationNorm?.value) || buildAnnotationNormValue(selectionValue);
    const dicMorpho = normalizeAnnotationMorphoValue(annotationMorpho?.value);

    if (!dicMot || !dicNorm) {
      log("[error] dic_mot et dic_norm sont obligatoires.");
      return;
    }

    const entries = [...appState.expressionAnnotations];
    const existingIndex = entries.findIndex((entry) => entry.dic_mot === dicMot);
    const entry = { dic_mot: dicMot, dic_norm: dicNorm, dic_morpho: dicMorpho };
    if (existingIndex >= 0) {
      entries[existingIndex] = entry;
    } else {
      entries.push(entry);
    }

    setAnnotationEntries(entries);
    fillAnnotationEditor(entry);
    log(
      existingIndex >= 0
        ? `[info] Entrée dictionnaire mise à jour : ${dicMot}.`
        : `[info] Entrée dictionnaire ajoutée : ${dicMot}.`
    );
  } catch (error) {
    log(`[error] Ajout / modification impossible : ${error?.message || String(error)}`);
  }
});

annotationRemoveEntryBtn?.addEventListener("click", () => {
  const key = normalizeAnnotationSelectionValue(annotationRemoveKey?.value);
  if (!key) return;
  setAnnotationEntries(appState.expressionAnnotations.filter((entry) => entry.dic_mot !== key));
  log("[info] Entrée supprimée (si existante).");
});

annotationImportCsv?.addEventListener("change", async () => {
  const file = annotationImportCsv.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const entries = parseAnnotationCsv(text);
    if (!entries.length) {
      log("[error] CSV annotation invalide ou vide : colonnes attendues dic_mot et dic_norm.");
      return;
    }
    setAnnotationEntries(entries, { imported: true });
  } catch (error) {
    log(`[error] Erreur pendant l'import du dictionnaire : ${error?.message || String(error)}`);
  } finally {
    annotationImportCsv.value = "";
  }
});

annotationDownloadCsvBtn?.addEventListener("click", async () => {
  const content = buildAnnotationCsvContent();
  const tauriInvoke = getTauriInvoke();

  if (!tauriInvoke) {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "add_expression_fr.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    log("[info] Export add_expression_fr.csv préparé.");
    setAnnotationSaveStatus("Le navigateur a préparé le téléchargement de add_expression_fr.csv.");
    return;
  }

  try {
    annotationDownloadCsvBtn.disabled = true;
    annotationDownloadCsvBtn.textContent = "Préparation...";
    setAnnotationSaveStatus("Création de l'export add_expression_fr.csv en cours...");
    const payload = await tauriInvoke("save_annotation_dictionary_export", {
      content,
      filename: "add_expression_fr.csv"
    });
    log(`[info] add_expression_fr.csv enregistré : ${payload.savedPath || payload.filename}`);
    setAnnotationSaveStatus(`Fichier enregistré : ${payload.savedPath || payload.filename}`);
    await revealInFileManager(payload.savedPath || payload.filename);
    log("[info] Emplacement de add_expression_fr.csv ouvert dans le gestionnaire de fichiers.");
  } catch (nativeError) {
    try {
      const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "add_expression_fr.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      log("[info] Export add_expression_fr.csv préparé.");
      log(`[info] Cause du fallback : ${nativeError?.message || String(nativeError)}`);
      setAnnotationSaveStatus(
        "Le navigateur a préparé le téléchargement de add_expression_fr.csv. Vérifie ton dossier Téléchargements."
      );
    } catch (fallbackError) {
      log(`[error] Téléchargement de add_expression_fr.csv impossible : ${fallbackError?.message || String(fallbackError)}`);
      setAnnotationSaveStatus(
        `Enregistrement impossible : ${fallbackError?.message || String(fallbackError)}`,
        { isError: true }
      );
    }
  } finally {
    annotationDownloadCsvBtn.disabled = false;
    annotationDownloadCsvBtn.textContent = "Enregistrer add_expression_fr.csv";
  }
});

// Réactualiser seulement si une option agit sur le prétraitement, pas sur k ou mincl.
importCorpusProgressClose?.addEventListener("click", () => {
  afficherDialogueTraitementImport("masque", "");
});
validerImportCorpusBtn?.addEventListener("click", () => programmerPreparationCorpus(0));
document.addEventListener("change", (event) => {
  const cible = event.target;
  const nom = cible?.dataset?.sourceId || cible?.id || "";
  if (!appState.corpusText || !CHAMPS_PREPARATION_CORPUS.has(nom)) return;
  if (cible?.closest?.("#chdConfigDialogContent")) {
    const note = chdConfigDialogContent?.querySelector("[data-preparation-corpus-dialog-summary]");
    if (note) note.textContent = "Paramètres de préparation modifiés : les effectifs seront recalculés lors de la prochaine CHD.";
    return;
  }
  // Certains composants émettent change sans modifier la configuration ;
  // cela ne doit pas rendre obligatoire une nouvelle importation.
  if (etatPreparationCorpus.statut === "pret" && etatPreparationCorpus.synthese) {
    try {
      const signatureCourante = signaturePreparationLocale(buildJobConfig("chd"));
      if (signatureCourante === etatPreparationCorpus.signaturePrete) return;
    } catch (error) {
      // Une configuration temporairement incomplète doit être réévaluée.
    }
  }
  invaliderImportationCorpus();
});
document.getElementById("iramuteqMaxFormes")?.addEventListener("input", afficherSynthesePreparationCorpus);

corpusFileInput.addEventListener("change", async () => {
  const selectedFile = corpusFileInput.files?.[0];
  const loadToken = appState.corpusLoadToken + 1;
  appState.corpusLoadToken = loadToken;
  // Une nouvelle importation explicite ne doit jamais réutiliser la CHD
  // historique comme source implicite pour les similitudes.
  appState.historySimiSource = null;
  const informationHistorique = document.getElementById("simiHistoriqueSourceInfo");
  if (informationHistorique) {
    informationHistorique.textContent =
      "Les similitudes utilisent les termes de la CHD active et le corpus chargé.";
  }

  if (!selectedFile) {
    reinitialiserPreparationCorpus();
    appState.corpusLoading = false;
    appState.corpusFileName = null;
    appState.corpusText = "";
    appState.afcStarredVariablesChoices = [];
    appState.corpusStarredDocs = [];
    appState.corpusStarredModalitiesByVariable = {};
    resetSimiTermsState();
    fileInfo.textContent = "Aucun fichier sélectionné.";
      setSidebarRuntimeStatus("");
    corpusPreview.textContent = "Importez un fichier texte pour afficher un extrait ici.";
    if (annotationCorpusText) annotationCorpusText.value = "";
    renderAnnotationPreview();
    renderAfcStarredVariablesPickers(document, { resetSelection: true });
    renderSuiviControls(document, { resetSelection: true });
    renderSimiTermsPickers(document);
    updateDownloadResultsState();
    return;
  }

  resetResultPanes();
  reinitialiserPreparationCorpus();
  appState.corpusLoading = true;
  appState.corpusFileName = selectedFile.name;
  afficherDialogueTraitementImport("lecture", `Lecture du fichier ${selectedFile.name}…`);
  appState.corpusText = "";
  appState.afcStarredVariablesChoices = [];
  appState.corpusStarredDocs = [];
  appState.corpusStarredModalitiesByVariable = {};
  corpusPreview.textContent = "Lecture du nouveau corpus...";
  fileInfo.textContent = `Lecture du fichier : ${selectedFile.name} (${getFileSizeLabel(selectedFile)})`;
  setSidebarRuntimeStatus("");
  if (annotationCorpusText) annotationCorpusText.value = "";
  const loaded = await loadCorpusPreview(selectedFile, loadToken);
  if (loadToken !== appState.corpusLoadToken) return;
  appState.corpusLoading = false;
  if (!loaded) {
    fileInfo.textContent = `Fichier illisible : ${selectedFile.name}`;
      afficherDialogueTraitementImport("erreur", `Lecture impossible : ${selectedFile.name}.`);
    return;
  }
  fileInfo.textContent = `Fichier: ${selectedFile.name} (${getFileSizeLabel(selectedFile)})`;
  afficherDialogueTraitementImport("termine",
    "Lecture du fichier terminée. Validez les paramètres pour lancer les statistiques.", 100);
  if (annotationCorpusText) {
    annotationCorpusText.value = appState.corpusText;
  }
  renderAnnotationPreview();
  resetSimiTermsState();
  renderSimiTermsPickers(document);
  invaliderImportationCorpus();
  log(`[info] Corpus sélectionné : ${selectedFile.name}. Paramètres d'importation à valider.`);
});

document.addEventListener("click", (event) => {
  if (chdTermContextMenu && !chdTermContextMenu.hidden) {
    const target = event.target;
    if (!(target instanceof Node) || !chdTermContextMenu.contains(target)) {
      closeChdTermContextMenu();
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (isMultimodalComparisonAbFullscreen()) {
      setMultimodalComparisonAbFullscreen(false);
      renderMultimodalComparisonAbResults();
    }
    closeChdTermContextMenu();
  }
});

document.addEventListener("scroll", () => {
  closeChdTermContextMenu();
}, true);

document.addEventListener("click", (event) => {
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!anchor) return;

  const href = anchor.getAttribute("href");
  if (!href || !/^https?:\/\//i.test(href)) return;

  event.preventDefault();
  void openExternalUrl(href);
});

async function startAnalysis(analysisKind = "chd") {
  const waitForNextPaint = () =>
    new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  const wait = (ms) =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    });

  closeParameterDialogs([chdConfigDialog, simiConfigDialog, suiviConfigDialog, multimodalCompareAbConfigDialog]);

  if (!["chd", "simi", "suivi", "structural"].includes(analysisKind)) {
    activateTopTab("analyse");
    log("[error] Ce module a été retiré de cette version d'IRaMuTeQ-lab.");
    return;
  }

  const selectedFile = corpusFileInput.files?.[0] || null;
  const corpusName = String(appState.corpusFileName || selectedFile?.name || "").trim();
  if (appState.corpusLoading) {
    activateTopTab("corpus");
    log("[info] Lecture du nouveau corpus en cours. Attendez la fin de l'import avant de lancer l'analyse.");
    return;
  }
  const corpusText = String(appState.corpusText || "");

  if (!corpusName || !corpusText.trim()) {
    activateTopTab("corpus");
    log("[error] Veuillez importer un corpus avant de lancer l'analyse.");
    return;
  }

  if (analysisKind === "chd") {
    let actuelle;
    try {
      actuelle = signaturePreparationLocale(buildJobConfig("chd"));
    } catch (erreur) {
      activateTopTab("corpus");
      log(`[error] Vérifiez les paramètres d'importation : ${erreur.message}`);
      return;
    }
    if (!etatPreparationCorpus.corpusDejaImporte) {
      activateTopTab("corpus");
      afficherSynthesePreparationCorpus();
      log("[error] Validez une première fois l'importation du corpus avant la CHD.");
      return;
    }
    if (etatPreparationCorpus.statut === "calcul") {
      activateTopTab("corpus");
      log("[info] Une préparation du corpus est déjà en cours. Elle doit se terminer avant la CHD.");
      return;
    }
    if (etatPreparationCorpus.signaturePrete !== actuelle) {
      // Ne pas transmettre d'ancien cache : le backend sait reconstruire
      // automatiquement la matrice avec les paramètres courants.
      log("[info] Nouvelle CHD sur le corpus conservé : matrice lexicale recalculée automatiquement.");
    }
  }

  const analysis = document.getElementById("analysisType").value;
  const minFreq = Number(document.getElementById("minFreq").value);
  const classesModeConfig = resolveClassesModeConfig();
  const classesMode = classesModeConfig.classesMode;
  const kIramuteq = classesModeConfig.effectiveK;
  const tauriInvoke = getTauriInvoke();
  const isSimiMode = analysisKind === "simi";
  const isStructuralMode = analysisKind === "structural";
  const isSuiviMode = analysisKind === "suivi";

  if (isSuiviMode) {
    log("[error] Le module de trajectoire longitudinale a été retiré de cette version d'IRaMuTeQ-lab.");
    return;
  }

  const navigationTarget = getNavigationTargetForAnalysisKind({ isSimiMode, isSuiviMode, isStructuralMode });
  const suiviSelectedUnits = isSuiviMode ? getSelectedMultiSelectValues(suiviInterviewsSelect) : [];
  const suiviAvailableUnits = isSuiviMode ? getSuiviAvailableUnits(document) : [];
  const suiviVariableName = isSuiviMode ? resolveSuiviVariableName(document) : "";
  const suiviFilterVariableName = isSuiviMode
    ? normalizeStarredVariableName(suiviFilterVariable?.value || "")
    : "";
  const suiviFilterModality = isSuiviMode
    ? String(suiviFilterModalite?.value || "").trim()
    : "";
  const suiviAnalysisLayer = isSuiviMode
    ? String(document.getElementById("suiviAnalysisLayer")?.value || "lexicale_brute").trim() || "lexicale_brute"
    : "lexicale_brute";
  const suiviEmotionLexicon = isSuiviMode
    ? String(document.getElementById("suiviEmotionLexicon")?.value || "feel").trim() || "feel"
    : "feel";
  const suiviLexicalUnit = isSuiviMode
    ? String(document.getElementById("suiviLexicalUnit")?.value || "unigramme").trim() || "unigramme"
    : "unigramme";
  const suiviLexicalUnitLabel = suiviLexicalUnit === "bigramme" ? "bigrammes" : "grammes / unigrammes";
  const suiviPreprocessingLabel = document.getElementById("useLemmas").checked ? "lemmes" : "formes";

  if (isSimiMode && !appState.simiTermsChoices.length) {
    activateTopTab("similitudes");
    log("[error] L'analyse de similitudes nécessite d'abord une CHD pour récupérer les termes les plus fréquents.");
    return;
  }

  if (isSuiviMode && suiviAvailableUnits.length < 2) {
    activateTopTab("suivi_longitudinal");
    log("[error] La trajectoire lexicale nécessite au moins deux entretiens ordonnables dans la variable sélectionnée.");
    return;
  }

  if (isSuiviMode && suiviSelectedUnits.length < 2) {
    activateTopTab("suivi_longitudinal");
    log("[error] Sélectionnez au moins deux entretiens pour calculer la trajectoire lexicale.");
    return;
  }

  const progressTitle = isStructuralMode
    ? "Intermédiarité et trous structuraux"
    : isSimiMode
      ? "Analyse de similitudes"
    : isSuiviMode
      ? "Trajectoire lexicale"
      : "Analyse CHD";
  const progressStartMessage = isStructuralMode
    ? "Préparation du réseau lexical structural..."
    : isSimiMode
      ? "Préparation du graphe de similitudes..."
    : isSuiviMode
      ? "Préparation de la trajectoire lexicale..."
      : "Préparation de la CHD...";

  setSidebarRuntimeStatus("Vérification de l'accès serveur...");
  activateTopTab("analyse");
  progression.open(progressTitle, progressStartMessage);
  await waitForNextPaint();
  if (isStructuralMode) {
    log("[info] Module indépendant : intermédiarité intercommunautaire et trous structuraux, sans nouvelle CHD.");
  } else if (isSimiMode) {
    log(`[info] Démarrage analyse de similitudes : méthode=${document.getElementById("simiMethod").value}`);
  } else if (isSuiviMode) {
    const coucheLabel = suiviAnalysisLayer === "emotionnelle"
      ? `couche=émotionnelle (${suiviEmotionLexicon.toUpperCase()})`
      : "couche=lexicale brute";
    log(
      `[info] Démarrage trajectoire lexicale : variable=${suiviVariableName || "auto"}, entretiens=${suiviSelectedUnits.length}, ${coucheLabel}, unité=${suiviLexicalUnitLabel}, prétraitement=${suiviPreprocessingLabel}${suiviFilterVariableName && suiviFilterModality ? `, filtre=${suiviFilterVariableName}=${suiviFilterModality}` : ""}`
    );
  } else {
    const { autoKMin, autoDiscriminant, autoDiscriminantScoreMode } = classesModeConfig;
    const autoScoreDetails = getAutoDiscriminantScoreModeDetails(autoDiscriminantScoreMode);
    const classesCountLabel = classesMode === "discrimination_simple"
      ? "intervalleClasses"
      : "classes";
    const classesModeLabel = getClassesModeLabel(classesMode);
    const autoParameters = classesMode === "discrimination_simple"
      ? [
        describeAutoDiscriminantParameter(autoDiscriminant.mincl, { manual: true }),
        describeAutoDiscriminantParameter(autoDiscriminant.minDocfreq),
        describeAutoDiscriminantParameter(autoDiscriminant.kMax),
        `critère = ${autoScoreDetails.label}`
      ].join(", ")
      : "";
    const autoCount = classesMode === "discrimination_simple"
      ? countAutoDiscriminantConfigurations(autoDiscriminant)
      : 0;
    log(
      `[info] Démarrage analyse : moteur=${analysis}, modeClasses=${classesModeLabel}, ${classesMode === "discrimination_simple" ? `${classesCountLabel}=P${autoKMin}...P${kIramuteq}, grille=${autoCount} CHD (${autoParameters})` : `${classesCountLabel}=${kIramuteq}`}, minFreq=${minFreq}`
    );
  }
  progression.set(4, progressStartMessage);

  if (!tauriInvoke) {
    const checkpoints = (isSimiMode || isStructuralMode)
      ? [
          [18, "Préparation du corpus"],
          [46, "Construction de la matrice de similitudes"],
          [82, "Génération du graphe"],
          [100, "Exports similitudes prêts à afficher"]
        ]
      : isSuiviMode
        ? [
            [18, "Préparation des entretiens"],
            [44, "Construction du vocabulaire commun"],
            [72, "Calcul des distributions lexicales"],
            [100, "Exports du suivi prêts à afficher"]
          ]
      : [
          [18, "Préparation du corpus"],
          [36, "Nettoyage et dictionnaire"],
          [61, "Classification CHD"],
          [82, "Exports + tableaux"],
          [100, "Analyse prête à afficher"]
        ];

    for (const [value, message] of checkpoints) {
      await new Promise((resolve) => setTimeout(resolve, 280));
      progression.set(value, message);
      log(`[info] ${message}`);
    }

    renderAnalysisSummary(null);
    renderZipfChart(null);
    await refreshTicketSidebarStatus();
    log("[info] Le pipeline R n'est pas disponible hors environnement Tauri.");
    progression.close();
    return;
  }

  let analysisTicket = null;
  let resultsRendered = false;
  try {
    bootstrapProgression.close();
    const bootstrap = await ensureDependenciesReady({
      progressionController: progression,
      closeProgressionOnComplete: false
    });
    if (!bootstrap?.success) {
      setSidebarRuntimeStatus("Packages incomplets", "error");
      progression.set(0);
      log("[error] L'analyse est bloquée tant que les packages requis ne sont pas installés.");
      progression.close();
      return;
    }
    progression.open(progressTitle, progressStartMessage);
    progression.set(10, "Dépendances prêtes. Réservation de l'accès serveur...");

    const config = buildJobConfig(analysisKind);
    if (isStructuralMode) {
      // Paramètres exclusifs du nouveau module ; aucune valeur n'est
      // écrite dans les contrôles historiques de l'analyse de similitudes.
      const taille = Number(document.getElementById("structuralTopTerms")?.value);
      const seuil = Number(document.getElementById("structuralThreshold")?.value);
      config.simi_method = document.getElementById("structuralMethod")?.value || "cooc";
      config.simi_top_terms = Number.isFinite(taille) ? Math.min(400, Math.max(5, Math.floor(taille))) : 100;
      config.simi_seuil = Number.isFinite(seuil) && seuil > 0 ? seuil : null;
      config.simi_terms_selected = appState.simiTermsOrdered.slice(0, config.simi_top_terms);
      config.simi_max_tree = false;
      config.simi_communities = true;
      config.simi_community_method = "multilevel";
      config.simi_halo = false;
      config.simi_edge_labels = false;
      log("[info] Réseau structural indépendant : " + config.simi_top_terms +
        " mots maximum, méthode=" + config.simi_method +
        ", seuil=" + (config.simi_seuil ?? "automatique") + ".");
    }
    const sourceHistorique = appState.historySimiSource;
    if ((analysisKind === "simi" || isStructuralMode) && sourceHistorique &&
        sourceHistorique.corpusText === corpusText &&
        sourceHistorique.corpusName === corpusName) {
      // La CHD déjà calculée définit le corpus et les paramètres lexicaux.
      // Les réglages propres aux similitudes, dont les mots choisis, le seuil,
      // la méthode, les communautés et le dessin, restent ceux de l'utilisateur.
      for (const nom of CLES_PREPARATION_CORPUS) {
        if (Object.prototype.hasOwnProperty.call(
          sourceHistorique.preparationConfig || {}, nom
        )) {
          config[nom] = sourceHistorique.preparationConfig[nom];
        }
      }
      log(isStructuralMode
        ? "[info] Module structural depuis la CHD historique : corpus et préparation d'origine restaurés ; pas de CHD."
        : "[info] Similitudes depuis l'historique CHD : utilisation du corpus " +
          "restauré et de ses paramètres lexicaux d'origine ; aucune CHD relancée.");
    }
    if ((analysisKind === "chd" || analysisKind === "simi" || isStructuralMode) &&
        config.iramuteq_classif_mode === "simple" &&
        etatPreparationCorpus.statut === "pret" && etatPreparationCorpus.cacheId &&
        etatPreparationCorpus.signaturePrete === signaturePreparationLocale(config)) {
      // Le cache lexical est commun à la CHD et aux similitudes.
      // Le backend vérifie aussi le contenu du corpus, les options et le propriétaire.
      // Aucune classe CHD n'est recalculée pour les seules similitudes.
      config.preparation_cache_id = etatPreparationCorpus.cacheId;
      log(isStructuralMode
        ? "[info] Module structural : cache de préparation lexicale demandé."
        : analysisKind === "simi"
          ? "[info] Similitudes : réutilisation demandée du prétraitement existant (contrôle serveur)."
          : "[info] Prétraitement déjà calculé : cache réutilisable pour la CHD.");
    } else if (analysisKind === "simi" || isStructuralMode) {
      log(isStructuralMode
        ? "[info] Module structural : aucun cache compatible ; préparation lexicale nécessaire, sans CHD."
        : "[info] Similitudes : aucun cache lexical compatible détecté ; préparation lexicale nécessaire, sans CHD.");
    }
    let streamedLogCount = 0;
    let lastTicketHeartbeatAt = 0;
    let ticketHeartbeatWarningLogged = false;
    analysisStopRequested = false;
    updateStopAnalysisButton();

    analysisTicket = await waitForAnalysisTicket(progression, log);
    lastTicketHeartbeatAt = Date.now();
    analysisExecutionInProgress = true;
    updateReleaseAccessButton();
    updateStopAnalysisButton();
    setSidebarRuntimeStatus("Analyse en cours. L'acces reste reserve pour cette session.");

    progression.set(12, "Envoi du corpus au backend...");
    log("[info] Envoi du corpus à Python pour orchestration du job R.");

    let session = null;
    try {
      session = await tauriInvoke("start_python_analysis", {
        corpusName,
        corpusText,
        config,
        history: {
          analysisKind,
          navigationTarget
        }
      });
      activeAnalysisJobId = String(session?.jobId || "").trim();
      log(`[info] Job lancé : ${session.jobId}`);
    } catch (startError) {
      const resumedJobId = extractRunningAnalysisJobId(startError);
      const resumableAnalysis = getResumableRunningAnalysis(resumedJobId, corpusName);
      if (!resumableAnalysis) {
        throw startError;
      }

      session = { jobId: resumedJobId, analysisId: resumableAnalysis.analysisId || "", resumed: true };
      activeAnalysisJobId = String(resumedJobId || "").trim();
      progression.set(14, "Analyse deja en cours : reprise du suivi...");
      setSidebarRuntimeStatus("Analyse deja en cours sur le serveur. Reprise du suivi du job.", "warning");
      log(`[info] Analyse deja en cours sur le serveur. Reprise du suivi du job ${resumedJobId}.`);
    }

    persistRunningAnalysis({
      jobId: session.jobId,
      corpusName,
      analysisKind,
      analysisId: session.analysisId || "",
      ticketId: String(analysisTicket?.ticket_id || latestTicketSnapshot?.ticket_id || "").trim(),
      createdAt: new Date().toISOString()
    });
    if (session.analysisId) {
      rememberAnalysisHistoryEntry({
        id: session.analysisId,
        analysisId: session.analysisId,
        persisted: true,
        jobId: session.jobId,
        analysisKind,
        createdAt: new Date().toISOString(),
        corpusName,
        navigationTarget,
        status: "running",
        completed: false,
        success: null,
        artifacts: []
      });
    }

    let payload = null;
    let statusReadFailures = 0;
    while (!payload) {
      let snapshot;
      try {
        snapshot = await tauriInvoke("read_python_analysis_status", {
          jobId: session.jobId
        });
        statusReadFailures = 0;
      } catch (statusError) {
        statusReadFailures += 1;
        const retryDelay = Math.min(5000, 500 * statusReadFailures);
        if (statusReadFailures === 1 || statusReadFailures % 5 === 0) {
          log(
            `[info] Suivi temporairement indisponible (${statusError?.message || String(statusError)}). Nouvelle tentative ${statusReadFailures}/30.`
          );
        }
        setSidebarRuntimeStatus("Connexion au suivi temporairement indisponible : nouvelle tentative automatique.", "warning");
        if (statusReadFailures >= 30) {
          throw statusError;
        }
        await wait(retryDelay);
        continue;
      }

      const progressValue = Math.max(4, Math.min(99, Number(snapshot.progress) || 0));
      progression.set(
        snapshot.completed && snapshot.success ? 99 : progressValue,
        snapshot.message || "Traitement du job..."
      );

      const statusLogs = Array.isArray(snapshot.logs) ? snapshot.logs : [];
      if (statusLogs.length > streamedLogCount) {
        statusLogs.slice(streamedLogCount).forEach((line) => log(line));
        streamedLogCount = statusLogs.length;
      }

      if (snapshot.completed) {
        clearPersistedRunningAnalysis(session.jobId);
        activeAnalysisJobId = "";
        if (session?.analysisId) {
          rememberAnalysisHistoryEntry({
            id: session.analysisId,
            analysisId: session.analysisId,
            persisted: true,
            jobId: session.jobId,
            analysisKind,
            createdAt: new Date().toISOString(),
            corpusName,
            navigationTarget,
            status: snapshot.state || "completed",
            completed: true,
            success: Boolean(snapshot.success),
            message: snapshot.message || "",
            summary: snapshot.summary || null,
            logs: Array.isArray(snapshot.logs) ? snapshot.logs : [],
            artifactCount: Number(snapshot.artifactCount) || 0,
            artifacts: []
          });
        }
        if (isAnalysisCancelledSnapshot(snapshot)) {
          setSidebarRuntimeStatus("Analyse stoppee a votre demande.", "warning");
          progression.set(Math.max(0, Number(snapshot.progress) || 0), snapshot.message || "Analyse annulee.");
          progression.close();
          return;
        }
        if (!snapshot.success) {
          const failureLines = statusLogs.length ? statusLogs : [snapshot.message || "Le job Python a échoué."];
          throw new Error(failureLines.join("\n"));
        }
        payload = snapshot;
        break;
      }

      if (!analysisStopRequested && analysisTicket?.enabled) {
        const now = Date.now();
        if (!lastTicketHeartbeatAt || now - lastTicketHeartbeatAt >= resolveTicketHeartbeatMs(analysisTicket)) {
          lastTicketHeartbeatAt = now;
          try {
            analysisTicket = await heartbeatAnalysisTicket();
            if (analysisTicket?.enabled && analysisTicket.statut !== "actif") {
              const ticketMessage = analysisTicket.message || "Le ticket actif n'est plus confirme pendant l'analyse.";
              if (!ticketHeartbeatWarningLogged) {
                log(`[info] Ticket non confirmé pendant l'analyse : ${ticketMessage} Le job continue et les exports seront récupérés.`);
                ticketHeartbeatWarningLogged = true;
              }
              setSidebarTicketStatus("Analyse en cours : resynchronisation du ticket", "active");
            }
          } catch (heartbeatError) {
            if (!ticketHeartbeatWarningLogged) {
              log(`[info] Heartbeat ticket indisponible pendant l'analyse : ${heartbeatError?.message || String(heartbeatError)}. Le job continue et les exports seront récupérés.`);
              ticketHeartbeatWarningLogged = true;
            }
          }
        }
      }

      await wait(350);
    }

    if (!isStructuralMode) appState.outputDir = payload.outputDir || null;
    if (analysisKind === "chd") {
      // La nouvelle CHD devient la référence : ne plus réutiliser les anciens
      // paramètres provenant d'une autre CHD historique du même corpus.
      appState.historySimiSource = null;
      const information = document.getElementById("simiHistoriqueSourceInfo");
      if (information) {
        information.textContent = "CHD nouvellement calculée : les similitudes " +
          "utiliseront ses termes et le corpus actuellement chargé.";
      }
    }

    progression.set(96, "Traitement des exports...");

    if (!isStructuralMode) {
      renderAnalysisSummary(payload.summary || null);
      renderZipfChart(payload.summary || null);
    }

    let artifactFiles = [];
    if (payload.outputDir) {
      try {
        const refreshedArtifacts = await tauriInvoke("collect_output_artifacts", {
          outputDir: payload.outputDir
        });
        artifactFiles = Array.isArray(refreshedArtifacts.files) ? refreshedArtifacts.files : [];
      } catch (refreshError) {
        log(
          `[error] Relecture directe des exports impossible : ${refreshError?.message || String(refreshError)}`
        );
      }
    }
    if (!artifactFiles.length && Array.isArray(payload.files)) {
      artifactFiles = payload.files;
    }

    log(`[info] Exports récupérés par l'UI : ${artifactFiles.length} fichier(s).`);

    const virtualFiles = artifactFiles.map((artifact) =>
      createVirtualFileFromArtifact(artifact, payload.jobId || "exports")
    );

    if (virtualFiles.length) {
      const previewPaths = virtualFiles
        .slice(0, 8)
        .map((file) => getRelativePath(file))
        .filter(Boolean);
      if (previewPaths.length) {
        log(`[info] Aperçu des exports : ${previewPaths.join(", ")}`);
      }

      const renderState = await handleExportsFolderSelection(virtualFiles, navigationTarget);
      resultsRendered = Boolean(renderState?.rendered);

      try {
        rememberAnalysisHistoryEntry({
          id: session?.analysisId || payload.jobId || `${analysisKind}-${Date.now()}`,
          analysisId: session?.analysisId || "",
          persisted: Boolean(session?.analysisId),
          jobId: payload.jobId || null,
          analysisKind,
          createdAt: new Date().toISOString(),
          corpusName,
          folderName: payload.jobId || "exports",
          outputDir: payload.outputDir || null,
          navigationTarget,
          summary: payload.summary || null,
          logs: Array.isArray(payload.logs) ? payload.logs : [],
          artifacts: artifactFiles
        });
      } catch (historyError) {
        log(`[error] Historique d'analyse impossible a memoriser : ${historyError?.message || String(historyError)}`);
      }
    } else {
      log("[error] Aucun export exploitable n'a été récupéré après l'analyse.");
      renderAnalysisDiagnostic(
        [
          "Aucun export exploitable n'a ete recupere apres l'analyse.",
          payload.outputDir ? `Dossier d'exports : ${payload.outputDir}` : "",
          payload.stdoutLog ? `Stdout : ${payload.stdoutLog}` : "",
          payload.stderrLog ? `Stderr : ${payload.stderrLog}` : ""
        ].filter(Boolean).join("\n"),
        navigationTarget
      );
      activateTopTab(navigationTarget);
    }

    progression.set(100, "Analyse terminée.");
    setSidebarTicketStatus("Application active sur cette session", "active");
    setSidebarRuntimeStatus("Analyse terminée. Vous pouvez libérer l'accès ou lancer une nouvelle analyse.", "success");
    const summary = payload.summary || {};
    // Si la CHD simple a reconstruit sa matrice, actualiser la synthèse
    // du corpus pour éviter de redemander une préparation déjà réalisée.
    // Ne pas utiliser les effectifs RST ni les grilles d'optimisation,
    // qui ne représentent pas nécessairement les statistiques importées.
    if (analysisKind === "chd" && config.iramuteq_classif_mode === "simple" &&
        config.iramuteq_classes_mode === "manuel" &&
        appState.corpusText === corpusText &&
        summary && typeof summary === "object" &&
        Number.isFinite(Number(summary.n_segments)) &&
        Number.isFinite(Number(summary.n_formes_actives))) {
      const signatureActuelle = signaturePreparationLocale(config);
      if (signatureActuelle === signaturePreparationLocale(buildJobConfig("chd"))) {
        const cacheToujoursValide = etatPreparationCorpus.signaturePrete === signatureActuelle;
        etatPreparationCorpus.signature = signatureActuelle;
        etatPreparationCorpus.signaturePrete = signatureActuelle;
        etatPreparationCorpus.synthese = summary;
        etatPreparationCorpus.configurationValidee = normaliserConfigurationImportCorpus(config);
        etatPreparationCorpus.configurationEnCours = null;
        etatPreparationCorpus.statut = "pret";
        etatPreparationCorpus.corpusDejaImporte = true;
        if (!cacheToujoursValide) etatPreparationCorpus.cacheId = "";
        afficherSynthesePreparationCorpus();
      }
    }
    log(
      isStructuralMode
        ? `[info] Intermédiarité et trous structuraux : fichiers=${virtualFiles.length}.`
        : isSimiMode
          ? `[info] Analyse de similitudes terminée : fichiers=${virtualFiles.length}.`
        : isSuiviMode
          ? `[info] Trajectoire lexicale terminée : entretiens=${suiviSelectedUnits.length}, fichiers=${virtualFiles.length}.`
          : `[info] Analyse terminée : segments=${summary.n_segments ?? "?"}, classes=${summary.n_classes ?? "?"}, fichiers=${virtualFiles.length}.`
    );
    log(`[info] Exports backend: ${payload.outputDir}`);
    progression.close();
  } catch (error) {
    setSidebarRuntimeStatus(
      resultsRendered ? "Analyse terminee avec avertissements" : "Echec de l'analyse",
      resultsRendered ? "warning" : "error"
    );
    progression.set(resultsRendered ? 100 : 0, resultsRendered ? "Analyse terminée avec avertissements." : "Échec de l'analyse.");
    const message = error?.message || String(error);
    const lines = String(message)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) {
      log("[error] Échec d'analyse sans message détaillé.");
    } else {
      lines.forEach((line, index) => {
        log(index === 0 ? `[error] ${line}` : line);
      });
    }
    if (resultsRendered) {
      log("[error] Une erreur est survenue apres le rendu des exports. Les resultats deja affiches sont conserves.");
    } else {
      renderAnalysisDiagnostic(lines.join("\n"), navigationTarget);
    }
    progression.close();
  } finally {
    analysisExecutionInProgress = false;
    activeAnalysisJobId = "";
    analysisStopRequested = false;
    updateReleaseAccessButton();
    updateStopAnalysisButton();
    scheduleIdleTicketRelease();
    await refreshTicketSidebarStatus();
  }
}

initializeEnglishTranslation();
activateTopTab("analyse");
updateSpacyOptionsVisibility();
activateChdSubTab("dendrogramme");
activateHelpSubTab("help_general");
resetResultPanes();
renderResults([]);
syncDendrogramSizing();
renderMorphoPickers(document);
renderAfcStarredVariablesPickers(document, { resetSelection: true });
renderClassesModeCards(document);
renderClassificationModeCards(document);
renderSimiTermsPickers(document);
populateAnnotationMorphoOptions();
renderAnnotationDictionaryTable();
renderAnnotationPreview();
void resetAnnotationEntriesOnStartup();
restorePersistedTicketReference();
void loadPersistentAnalysisHistory();
void loadHelpMarkdown(helpMarkdownContent, "help.md");
void loadHelpMarkdown(helpDiscriminationSimpleMarkdownContent, "discriminationsimple.md");
void loadHelpMarkdown(helpMorphoMarkdownContent, "pos_lexique.md");
void loadHelpMarkdown(helpChronologyMarkdownContent, "aide-chrono.md");
void loadHelpMarkdown(helpDistanceLabbeMarkdownContent, "aide-distance-labbe.md");
void initialiseTicketSidebarOnOpen().then(() => {
  window.setTimeout(() => {
    void refreshTicketSidebarStatus();
  }, 800);
});
window.setInterval(() => {
  void refreshTicketSidebarStatus();
}, 15000);
if (purgeAnalysisHistoryBtn) {
  purgeAnalysisHistoryBtn.addEventListener("click", () => {
    void purgePersistentAnalysisHistory().catch((error) => {
      setSidebarRuntimeStatus("Purge de l'historique impossible.", "error");
      log(`[error] Purge de l'historique impossible : ${error?.message || String(error)}`);
    });
  });
}
if (releaseAccessBtn) {
  releaseAccessBtn.addEventListener("click", async () => {
    releaseAccessBtn.disabled = true;
    const stoppingRecoverableAnalysis = hasRecoverableAnalysis();
    try {
      if (stoppingRecoverableAnalysis) {
        const jobId = String(activeAnalysisJobId || readPersistedRunningAnalysis()?.jobId || "").trim();
        if (!jobId) {
          setSidebarRuntimeStatus("Initialisation de l'analyse : l'arrêt sera disponible dans quelques secondes.", "warning");
          return;
        }

        analysisStopRequested = true;
        updateReleaseAccessButton();
        updateStopAnalysisButton();
        setSidebarRuntimeStatus("Interruption de l'analyse et libération de l'accès...", "warning");
        progression.set(Math.max(4, Number(runProgressBar?.value) || 4), "Interruption du calcul en cours...");
        const result = await abandonActiveAnalysis({
          reason: "Analyse annulée et accès libéré depuis la barre latérale."
        });
        const message = String(result?.message || "Analyse annulée et accès libéré.").trim();
        log(`[info] ${message}`);
        setSidebarRuntimeStatus("Analyse arrêtée et accès libéré.", "success");
        if (!analysisExecutionInProgress) {
          analysisStopRequested = false;
          updateReleaseAccessButton();
          updateStopAnalysisButton();
        }
        return;
      }

      const snapshot = await releaseAnalysisTicket();
      if (snapshot?.released === false) {
        setSidebarRuntimeStatus("Aucun accès réservé n'était associé à cette session.", "warning");
      } else if (snapshot) {
        setSidebarRuntimeStatus("Accès libéré pour cette session.", "success");
      } else {
        setSidebarRuntimeStatus("Liberation a reessayer : le statut va etre reverifie.", "error");
      }
    } catch (error) {
      if (stoppingRecoverableAnalysis) {
        analysisStopRequested = false;
        updateStopAnalysisButton();
        setSidebarRuntimeStatus("Interruption impossible pour le moment.", "error");
        log(`[error] Arrêt et libération impossibles : ${error?.message || String(error)}`);
      } else {
        setSidebarRuntimeStatus("Libération à réessayer : le statut va être revérifié.", "error");
      }
    } finally {
      await refreshTicketSidebarStatus();
      updateReleaseAccessButton();
    }
  });
}
if (stopAnalysisBtn) {
  stopAnalysisBtn.addEventListener("click", async () => {
    if (!analysisExecutionInProgress || analysisStopRequested) {
      return;
    }
    analysisStopRequested = true;
    updateStopAnalysisButton();
    setSidebarRuntimeStatus("Interruption de l'analyse en cours...", "warning");
    progression.set(Math.max(4, Number(runProgressBar?.value) || 4), "Interruption du calcul en cours...");
    try {
      const result = await abandonActiveAnalysis({
        reason: "Analyse annulee par l'utilisateur depuis le bouton Stop."
      });
      const message = String(result?.message || "Analyse annulee par l'utilisateur.").trim();
      log(`[info] ${message}`);
      progression.set(Math.max(4, Number(runProgressBar?.value) || 4), message);
    } catch (error) {
      analysisStopRequested = false;
      updateStopAnalysisButton();
      setSidebarRuntimeStatus("Interruption impossible pour le moment.", "error");
      log(`[error] Arret de l'analyse impossible : ${error?.message || String(error)}`);
    }
  });
}
if (runProgressDialog) {
  runProgressDialog.addEventListener("cancel", (event) => {
    if (analysisExecutionInProgress) {
      event.preventDefault();
    }
  });
}
window.addEventListener("pointerdown", rememberUserInteraction, { passive: true });
window.addEventListener("keydown", rememberUserInteraction);
window.addEventListener("scroll", rememberUserInteraction, { passive: true });
window.addEventListener("pagehide", releaseTicketOnPageHide);
window.addEventListener("beforeunload", releaseTicketOnPageHide);
