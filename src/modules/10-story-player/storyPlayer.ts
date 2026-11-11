import { APP_CONFIG } from '../../config/constants';
import { getMessages } from '../../i18n';
import {
  detectFileFormat,
  FileImportError,
  validateImportFile
} from '../01-file-importer/fileImporter';
import {
  extractCsvTextFromZipBuffer,
  ZipCsvParseError
} from '../02-zip-csv-parser/zipCsvParser';
import { DataValidationError } from '../03-data-validator/dataValidator';
import { evaluateWrappedMetrics } from '../08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../09-story-selector/storySelector';
import {
  prewarmStoryCardAssets,
  shareOrDownloadStoryCard
} from '../11-story-exporter/storyExporter';
import { hydrateCanonicalDieCutStickers } from '../12-sticker-resolver/dieCutSticker';
import { analytics } from '../13-privacy-analytics/privacyAnalytics';
import { processCsvDataset, type ProcessedDataset } from '../pipeline';
import {
  computeCanonicalCardScale,
  renderCanonicalTopThreeCard
} from './canonicalTopThreePrototype';
import { renderCanonicalStoryCard } from './canonicalDeckCards';
import { mountConsentUi, type ConsentUiController } from './consentUi';
import { renderInfoPage, renderNestHomeIcon } from './infoPages';
import { renderLandingPage } from './landingPage';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from './siteFooter';
import type {
  AnalyticsEventMap,
  IAnalyticsService,
  StoryCardType,
  UploadErrorCategory
} from '../../types/analytics';
import type {
  StoryCardId,
  WrappedStoryCard,
  WrappedStoryDeck
} from '../../types/story';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type AppView = 'landing' | 'story' | InfoPageId;

function isInfoPageId(view: AppView): view is InfoPageId {
  return view === 'about' || view === 'how-it-works' || view === 'terms';
}

export function resolveViewFromHash(
  hash: string
): InfoPageId | 'landing' | null {
  const normalized = hash.trim().replace(/\/+$/, '');
  if (normalized === '#/about') {
    return 'about';
  }
  if (normalized === '#/how-it-works') {
    return 'how-it-works';
  }
  if (normalized === '#/terms') {
    return 'terms';
  }
  if (normalized === '' || normalized === '#') {
    return 'landing';
  }
  return null;
}

export interface StoryPlayerState {
  dataset: ProcessedDataset | null;
  selectedYear: number | null;
  currentCardIndex: number;
  deck: WrappedStoryDeck | null;
  activeView: AppView;
  isLoading: boolean;
  isExporting: boolean;
  shareStatusMessage: string | null;
  errorMessage: string | null;
}

type CardSurfaceTone =
  | 'forest'
  | 'cream'
  | 'canopy'
  | 'golden'
  | 'ochre'
  | 'twilight';

interface CardThemeTokens {
  readonly tone: CardSurfaceTone;
  readonly isLight: boolean;
  readonly cardBgClass: string;
  readonly cardBorderClass: string;
  readonly inkPrimary: string;
  readonly inkSecondary: string;
  readonly inkMuted: string;
  readonly heroInk: string;
  readonly accentInk: string;
  readonly badgeClass: string;
  readonly yearPillClass: string;
  readonly surfaceTileClass: string;
  readonly metricChipClass: string;
  readonly pillChipClass: string;
  readonly dividerClass: string;
  readonly graphicPrimaryHex: string;
  readonly graphicSecondaryHex: string;
  readonly orbBgClass: string;
  readonly dotColorClass: string;
  readonly useStripes?: boolean;
}

const CARD_THEMES: Readonly<Record<CardSurfaceTone, CardThemeTokens>> = {
  forest: {
    tone: 'forest',
    isLight: false,
    cardBgClass: 'bg-gradient-to-br from-[#174B3A] via-[#154535] to-[#0F3528]',
    cardBorderClass: 'border-[#A9C86A]/35',
    inkPrimary: 'text-[#FDF5E8]',
    inkSecondary: 'text-[#F3F2E9]/85',
    inkMuted: 'text-[#F3F2E9]/70',
    heroInk: 'text-[#F5B718]',
    accentInk: 'text-[#A9C86A]',
    badgeClass: 'bg-[#F5B718]/18 text-[#F5B718] border border-[#F5B718]/40',
    yearPillClass: 'bg-[#F5B718] text-[#202B27]',
    surfaceTileClass: 'bg-[#102E24]/78 border border-[#A9C86A]/28',
    metricChipClass: 'bg-[#397B58]/60 border border-[#E8B85B]/45 text-[#F5B718]',
    pillChipClass: 'bg-[#102E24]/85 border border-[#A9C86A]/35 text-[#FDF5E8]',
    dividerClass: 'border-[#A9C86A]/22',
    graphicPrimaryHex: '#A9C86A',
    graphicSecondaryHex: '#F5B718',
    orbBgClass: 'bg-[#397B58]/38',
    dotColorClass: 'text-[#A9C86A]/18'
  },
  cream: {
    tone: 'cream',
    isLight: true,
    cardBgClass: 'bg-[#FDF5E8]',
    cardBorderClass: 'border-[#174B3A]/15',
    inkPrimary: 'text-[#174B3A]',
    inkSecondary: 'text-[#202B27]/85',
    inkMuted: 'text-[#32453F]/75',
    heroInk: 'text-[#174B3A]',
    accentInk: 'text-[#438222]',
    badgeClass: 'bg-[#174B3A] text-[#FDF5E8]',
    yearPillClass: 'bg-[#174B3A] text-[#FDF5E8]',
    surfaceTileClass: 'bg-[#174B3A]/[0.065] border border-[#174B3A]/15',
    metricChipClass: 'bg-[#174B3A] text-[#F5B718]',
    pillChipClass: 'bg-[#174B3A] text-[#FDF5E8]',
    dividerClass: 'border-[#174B3A]/14',
    graphicPrimaryHex: '#438222',
    graphicSecondaryHex: '#E8B85B',
    orbBgClass: 'bg-[#E8B85B]/32',
    dotColorClass: 'text-[#438222]/16'
  },
  canopy: {
    tone: 'canopy',
    isLight: false,
    cardBgClass: 'bg-gradient-to-br from-[#2B6E47] via-[#1F593B] to-[#16452E]',
    cardBorderClass: 'border-[#FDF5E8]/22',
    inkPrimary: 'text-[#FDF5E8]',
    inkSecondary: 'text-[#FDF5E8]/88',
    inkMuted: 'text-[#FDF5E8]/75',
    heroInk: 'text-[#F5B718]',
    accentInk: 'text-[#FDF5E8]/90',
    badgeClass: 'bg-[#174B3A]/85 text-[#F5B718] border border-[#FDF5E8]/25',
    yearPillClass: 'bg-[#FDF5E8] text-[#174B3A]',
    surfaceTileClass: 'bg-[#103526]/68 border border-[#FDF5E8]/22',
    metricChipClass: 'bg-[#F5B718] text-[#202B27]',
    pillChipClass: 'bg-[#103526]/80 border border-[#FDF5E8]/25 text-[#FDF5E8]',
    dividerClass: 'border-[#FDF5E8]/18',
    graphicPrimaryHex: '#FDF5E8',
    graphicSecondaryHex: '#F5B718',
    orbBgClass: 'bg-[#A9C86A]/22',
    dotColorClass: 'text-[#FDF5E8]/16',
    useStripes: true
  },
  golden: {
    tone: 'golden',
    isLight: true,
    cardBgClass: 'bg-gradient-to-br from-[#F3C55E] via-[#E8B85B] to-[#DEA141]',
    cardBorderClass: 'border-[#174B3A]/20',
    inkPrimary: 'text-[#174B3A]',
    inkSecondary: 'text-[#202B27]/90',
    inkMuted: 'text-[#202B27]/75',
    heroInk: 'text-[#174B3A]',
    accentInk: 'text-[#154D38]',
    badgeClass: 'bg-[#174B3A] text-[#FDF5E8]',
    yearPillClass: 'bg-[#174B3A] text-[#F5B718]',
    surfaceTileClass: 'bg-[#FDF5E8]/88 border border-[#174B3A]/15',
    metricChipClass: 'bg-[#E85A2A] text-[#FDF5E8]',
    pillChipClass: 'bg-[#174B3A] text-[#FDF5E8]',
    dividerClass: 'border-[#174B3A]/18',
    graphicPrimaryHex: '#174B3A',
    graphicSecondaryHex: '#FDF5E8',
    orbBgClass: 'bg-[#FDF5E8]/42',
    dotColorClass: 'text-[#174B3A]/14',
    useStripes: true
  },
  ochre: {
    tone: 'ochre',
    isLight: false,
    cardBgClass: 'bg-gradient-to-br from-[#D97426] via-[#C55B1E] to-[#9E4214]',
    cardBorderClass: 'border-[#FDF5E8]/25',
    inkPrimary: 'text-[#FDF5E8]',
    inkSecondary: 'text-[#FDF5E8]/92',
    inkMuted: 'text-[#FDF5E8]/80',
    heroInk: 'text-[#FDF5E8]',
    accentInk: 'text-[#F5B718]',
    badgeClass: 'bg-[#174B3A] text-[#FDF5E8]',
    yearPillClass: 'bg-[#FDF5E8] text-[#9E4214]',
    surfaceTileClass: 'bg-[#174B3A]/90 border border-[#FDF5E8]/20',
    metricChipClass: 'bg-[#F5B718] text-[#202B27]',
    pillChipClass: 'bg-[#174B3A] text-[#FDF5E8]',
    dividerClass: 'border-[#FDF5E8]/22',
    graphicPrimaryHex: '#FDF5E8',
    graphicSecondaryHex: '#F5B718',
    orbBgClass: 'bg-[#F5B718]/28',
    dotColorClass: 'text-[#FDF5E8]/18'
  },
  twilight: {
    tone: 'twilight',
    isLight: false,
    cardBgClass: 'bg-gradient-to-br from-[#172823] via-[#13221D] to-[#0D1714]',
    cardBorderClass: 'border-[#E8B85B]/30',
    inkPrimary: 'text-[#FDF5E8]',
    inkSecondary: 'text-[#F3F2E9]/85',
    inkMuted: 'text-[#F3F2E9]/70',
    heroInk: 'text-[#F5B718]',
    accentInk: 'text-[#A9C86A]',
    badgeClass: 'bg-[#E85A2A]/25 text-[#F5B718] border border-[#E8B85B]/45',
    yearPillClass: 'bg-[#E8B85B] text-[#172823]',
    surfaceTileClass: 'bg-[#1E352D]/78 border border-[#E8B85B]/25',
    metricChipClass: 'bg-[#E8B85B] text-[#172823]',
    pillChipClass: 'bg-[#1E352D] border border-[#A9C86A]/35 text-[#FDF5E8]',
    dividerClass: 'border-[#E8B85B]/20',
    graphicPrimaryHex: '#E8B85B',
    graphicSecondaryHex: '#A9C86A',
    orbBgClass: 'bg-[#E85A2A]/18',
    dotColorClass: 'text-[#E8B85B]/16'
  }
};

function getCardTheme(card: WrappedStoryCard): CardThemeTokens {
  switch (card.cardId) {
    case 'your_year_in_feathers':
    case 'top_three_frequent':
    case 'first_and_final_lifer':
    case 'richest_hotspot':
    case 'early_birder':
      return CARD_THEMES.cream;
    case 'unbroken_momentum':
    case 'family_diversity':
    case 'favorite_patch':
    case 'most_active_month':
      return CARD_THEMES.canopy;
    case 'hours_and_trails':
    case 'peak_discovery_month':
    case 'peak_species_day':
      return CARD_THEMES.golden;
    case 'every_bird_counted':
      return CARD_THEMES.ochre;
    case 'night_owl':
      return CARD_THEMES.twilight;
    case 'time_well_spent':
    case 'biggest_flock':
    case 'where_you_looked_up':
    case 'most_productive_day':
    case 'birding_personality':
    default:
      return CARD_THEMES.forest;
  }
}

export function renderStoryCardBody(card: WrappedStoryCard): string {
  const theme = getCardTheme(card);
  if (card.cardId === 'top_three_frequent') {
    return renderCanonicalTopThreeCard(card, theme);
  }
  return renderCanonicalStoryCard(card, theme);
}

export function getStoryCardAnalyticsType(cardId: StoryCardId): StoryCardType {
  switch (cardId) {
    case 'time_well_spent':
      return 'cover';
    case 'unbroken_momentum':
    case 'hours_and_trails':
    case 'your_year_in_feathers':
    case 'every_bird_counted':
      return 'numbers';
    case 'top_three_frequent':
    case 'biggest_flock':
    case 'birding_personality':
      return 'top_bird';
    case 'where_you_looked_up':
    case 'favorite_patch':
    case 'richest_hotspot':
      return 'world';
    case 'most_active_month':
    case 'peak_species_day':
    case 'most_productive_day':
    case 'early_birder':
    case 'night_owl':
      return 'rhythm';
    case 'family_diversity':
    case 'first_and_final_lifer':
    case 'peak_discovery_month':
      return 'discoveries';
  }
}

export interface MountWrappedAppOptions {
  readonly analyticsService?: IAnalyticsService;
}

/**
 * Module 10 — Spotify Wrapped-Style Story Player & Local File Upload
 *
 * Mounts the mobile-first eBird Wrapped interface into the root element, wiring
 * local .zip/.csv ingestion directly to the 19-card Story Selection Engine and
 * multi-archetype Story Player.
 */
export function mountWrappedApp(
  root: HTMLElement,
  options: MountWrappedAppOptions = {}
): void {
  const analyticsService = options.analyticsService ?? analytics;
  const uiMessages = getMessages();
  if (typeof document !== 'undefined') {
    document.title = uiMessages.document.title;
  }

  const initialHash =
    typeof window !== 'undefined' ? window.location.hash : '';
  const initialView: AppView = resolveViewFromHash(initialHash) ?? 'landing';

  const state: StoryPlayerState = {
    dataset: null,
    selectedYear: null,
    currentCardIndex: 0,
    deck: null,
    activeView: initialView,
    isLoading: false,
    isExporting: false,
    shareStatusMessage: null,
    errorMessage: null
  };

  let shareStatusTimer: number | null = null;
  let stageResizeObserver: ResizeObserver | null = null;
  let deckGenerationId = 0;
  let lastTrackedPageKey: string | null = null;
  const viewedStoryKeys = new Set<string>();
  const completedDeckIds = new Set<number>();
  let consentUi: ConsentUiController | null = null;

  function getPageViewParams(view: AppView): AnalyticsEventMap['page_view'] {
    switch (view) {
      case 'story':
        return {
          page_path: '/ebirdwrapped/stories',
          page_title: `Stories — ${APP_CONFIG.appName}`
        };
      case 'about':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${uiMessages.infoPages.about.title} — ${APP_CONFIG.appName}`
        };
      case 'how-it-works':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${uiMessages.infoPages.howItWorks.title} — ${APP_CONFIG.appName}`
        };
      case 'terms':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${uiMessages.infoPages.terms.title} — ${APP_CONFIG.appName}`
        };
      case 'landing':
      default:
        return {
          page_path: '/ebirdwrapped',
          page_title: uiMessages.document.title
        };
    }
  }

  function trackCurrentPageView(): void {
    if (analyticsService.getConsentState() !== 'granted') {
      lastTrackedPageKey = null;
      return;
    }
    const params = getPageViewParams(state.activeView);
    const pageKey = `${state.activeView}:${params.page_path}:${params.page_title}`;
    if (pageKey === lastTrackedPageKey) {
      return;
    }
    lastTrackedPageKey = pageKey;
    analyticsService.trackEvent('page_view', params);
  }

  function trackCurrentStoryIfNeeded(): void {
    if (
      state.activeView !== 'story' ||
      !state.deck ||
      analyticsService.getConsentState() !== 'granted'
    ) {
      return;
    }
    const activeCard = state.deck.cards[state.currentCardIndex];
    if (!activeCard) {
      return;
    }

    const storyKey = `${deckGenerationId}:${state.selectedYear}:${state.currentCardIndex}`;
    if (!viewedStoryKeys.has(storyKey)) {
      viewedStoryKeys.add(storyKey);
      analyticsService.trackEvent('story_viewed', {
        story_type: getStoryCardAnalyticsType(activeCard.cardId),
        story_index: state.currentCardIndex
      });
    }

    if (
      state.currentCardIndex === state.deck.cards.length - 1 &&
      !completedDeckIds.has(deckGenerationId)
    ) {
      completedDeckIds.add(deckGenerationId);
      analyticsService.trackEvent('story_completed', {
        total_stories: state.deck.cards.length
      });
    }
  }

  function updateCanonicalCardScale(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const stage = root.querySelector<HTMLElement>('#story-layer-content');
    const box = root.querySelector<HTMLElement>('.canonical-card-viewport-box');
    if (!stage || !box) {
      return;
    }
    const stageStyle = window.getComputedStyle(stage);
    const padX =
      (parseFloat(stageStyle.paddingLeft) || 0) +
      (parseFloat(stageStyle.paddingRight) || 0);
    const padY =
      (parseFloat(stageStyle.paddingTop) || 0) +
      (parseFloat(stageStyle.paddingBottom) || 0);

    const prevBtn = root.querySelector<HTMLElement>('#prev-story-btn');
    const nextBtn = root.querySelector<HTMLElement>('#next-story-btn');
    const row = box.closest<HTMLElement>('.story-stage-row');
    const rowGap = row
      ? parseFloat(
          window.getComputedStyle(row).columnGap ||
            window.getComputedStyle(row).gap
        ) || 0
      : 0;

    let navReserveW = 0;
    if (prevBtn && window.getComputedStyle(prevBtn).display !== 'none') {
      navReserveW += prevBtn.getBoundingClientRect().width + rowGap;
    }
    if (nextBtn && window.getComputedStyle(nextBtn).display !== 'none') {
      navReserveW += nextBtn.getBoundingClientRect().width + rowGap;
    }

    const topNav = root.querySelector<HTMLElement>('#story-top-nav');
    const viewportEl = root.querySelector<HTMLElement>('.story-player-viewport');
    if (topNav && viewportEl) {
      const topNavHeight = Math.ceil(topNav.getBoundingClientRect().height);
      if (topNavHeight > 0) {
        viewportEl.style.setProperty(
          '--mobile-story-header-height',
          `${topNavHeight}px`
        );
      }
    }

    const availW = Math.max(120, stage.clientWidth - padX - navReserveW - 8);
    const availH = Math.max(160, stage.clientHeight - padY - 8);
    const scale = computeCanonicalCardScale(availW, availH);
    box.style.setProperty('--canonical-card-scale', String(scale));
    const cardStage = box.closest<HTMLElement>('.story-player-card-stage');
    if (cardStage) {
      cardStage.style.setProperty('--canonical-card-scale', String(scale));
    }
  }

  function setTransientShareStatus(message: string): void {
    state.shareStatusMessage = message;
    if (shareStatusTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(shareStatusTimer);
    }
    render();
    if (typeof window !== 'undefined') {
      shareStatusTimer = window.setTimeout(() => {
        state.shareStatusMessage = null;
        shareStatusTimer = null;
        if (state.activeView === 'story') {
          render();
        }
      }, 3200);
    }
  }

  function navigateToView(view: AppView): void {
    const didChangeView = state.activeView !== view;
    state.activeView = view;
    if (typeof window !== 'undefined' && typeof history !== 'undefined') {
      const targetHash = isInfoPageId(view) ? `#/${view}` : '';
      if (window.location.hash !== targetHash) {
        const cleanUrl = `${window.location.pathname}${window.location.search}${targetHash}`;
        history.replaceState(null, '', cleanUrl);
      }
      if (didChangeView && typeof window.scrollTo === 'function') {
        window.scrollTo(0, 0);
      }
    }
    render();
    if (didChangeView) {
      trackCurrentPageView();
      trackCurrentStoryIfNeeded();
    }
  }

  function handleNavigateInfoPage(page: InfoPageId): void {
    if (page === 'about') {
      analyticsService.trackEvent('portfolio_clicked', {
        destination: 'credits'
      });
    }
    navigateToView(page);
  }

  function recomputeDeck(resetCardIndex = false): void {
    if (!state.dataset || state.selectedYear === null) {
      state.deck = null;
      return;
    }
    const metrics = evaluateWrappedMetrics(state.dataset, state.selectedYear);
    state.deck = buildWrappedStoryDeck(metrics, {
      includeLocationNames: true
    });
    if (
      resetCardIndex ||
      state.currentCardIndex >= state.deck.cards.length
    ) {
      state.currentCardIndex = 0;
    }
  }

  async function handleFileSelection(file: File): Promise<void> {
    state.isLoading = true;
    state.errorMessage = null;
    render();

    const detectedFormat = detectFileFormat(file.name, file.type);
    if (detectedFormat === 'zip' || detectedFormat === 'csv') {
      analyticsService.trackEvent('upload_started', {
        file_format: detectedFormat
      });
    }

    let didTransitionToStory = false;

    try {
      const imported = validateImportFile(file);
      let dataset: ProcessedDataset;
      if (imported.format === 'zip') {
        const buffer = await file.arrayBuffer();
        const { csvFileName, csvText } = await extractCsvTextFromZipBuffer(
          new Uint8Array(buffer)
        );
        dataset = processCsvDataset(csvText, imported.fileName, csvFileName);
      } else {
        const csvText = await file.text();
        dataset = processCsvDataset(csvText, imported.fileName);
      }

      analyticsService.trackEvent('upload_completed', {
        file_format: imported.format
      });

      // Selecting a new file replaces any existing session cleanly.
      state.dataset = dataset;
      state.selectedYear = dataset.defaultTargetYear;
      state.currentCardIndex = 0;
      deckGenerationId += 1;
      viewedStoryKeys.clear();
      recomputeDeck(true);
      state.activeView = 'story';
      didTransitionToStory = true;

      analyticsService.trackEvent('wrapped_generated', {
        is_partial_year:
          state.deck?.temporalContext === 'current_calendar_year_in_progress',
        is_demo: false
      });
    } catch (err) {
      const errorCategory: UploadErrorCategory =
        err instanceof FileImportError ||
        err instanceof ZipCsvParseError ||
        err instanceof DataValidationError
          ? err.errorCategory
          : 'parse_error';
      analyticsService.trackEvent('upload_failed', {
        error_category: errorCategory
      });
      state.errorMessage =
        err instanceof Error
          ? err.message
          : uiMessages.landing.uploadFallbackError;
    } finally {
      state.isLoading = false;
      render();
      if (didTransitionToStory) {
        trackCurrentPageView();
        trackCurrentStoryIfNeeded();
      }
    }
  }

  function render(): void {
    stageResizeObserver?.disconnect();
    stageResizeObserver = null;

    if (isInfoPageId(state.activeView)) {
      if (typeof document !== 'undefined') {
        const pageTitleMap: Record<InfoPageId, string> = {
          about: uiMessages.infoPages.about.title,
          'how-it-works': uiMessages.infoPages.howItWorks.title,
          terms: uiMessages.infoPages.terms.title
        };
        document.title = `${pageTitleMap[state.activeView]} — ${APP_CONFIG.appName}`;
      }
      document.body.classList.remove('story-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
      document.body.classList.add('landing-mode');
      renderInfoPage(root, {
        page: state.activeView,
        hasActiveSession: Boolean(state.deck),
        sessionYear: state.selectedYear,
        analyticsConsentState: analyticsService.getConsentState(),
        onGoHome: () => navigateToView('landing'),
        onResumeSession: () => {
          if (state.deck) {
            navigateToView('story');
          } else {
            navigateToView('landing');
          }
        },
        onNavigatePage: handleNavigateInfoPage,
        onOpenAnalyticsPreferences: () => consentUi?.openPreferences(),
        onGrantAnalyticsConsent: () => {
          analyticsService.grantConsent();
          consentUi?.sync();
          render();
          trackCurrentPageView();
        },
        onDeclineAnalyticsConsent: () => {
          analyticsService.declineConsent();
          consentUi?.sync();
          lastTrackedPageKey = null;
          render();
        },
        onPortfolioLinkClick: () => {
          analyticsService.trackEvent('portfolio_clicked', {
            destination: 'author_site'
          });
        }
      });
      return;
    }

    if (typeof document !== 'undefined') {
      document.title = uiMessages.document.title;
    }

    if (
      state.activeView !== 'story' ||
      !state.deck ||
      !state.dataset ||
      state.selectedYear === null
    ) {
      document.body.classList.remove('story-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
      document.body.classList.add('landing-mode');
      renderLandingPage(root, {
        isLoading: state.isLoading,
        errorMessage: state.errorMessage,
        hasActiveSession: Boolean(state.deck),
        activeSessionYear: state.selectedYear,
        onFileSelected: (file) => {
          void handleFileSelection(file);
        },
        onResumeSession: () => {
          if (state.deck) {
            navigateToView('story');
          }
        },
        onNavigateInfoPage: handleNavigateInfoPage,
        onOpenAnalyticsPreferences: () => consentUi?.openPreferences()
      });
      return;
    }

    document.body.classList.remove('landing-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
    document.body.classList.add('story-mode');

    const deck = state.deck;
    const activeCard = deck.cards[state.currentCardIndex] ?? deck.cards[0]!;
    const activeTheme = getCardTheme(activeCard);
    const totalCards = deck.cards.length;
    const isFirstCard = state.currentCardIndex === 0;
    const isLastCard = state.currentCardIndex >= totalCards - 1;

    const progressSegmentsHtml = deck.cards
      .map(
        (c, idx) => `
        <button
          type="button"
          data-card-index="${idx}"
          aria-label="Go to story ${idx + 1} of ${totalCards}: ${escapeHtml(c.title)}"
          aria-current="${idx === state.currentCardIndex ? 'step' : 'false'}"
          class="flex-1 min-h-5 py-1.5 flex items-center cursor-pointer"
        >
          <span class="story-progress-segment block w-full h-1.5 rounded-full transition-colors ${
            idx === state.currentCardIndex
              ? 'is-active bg-[#154D38]'
              : idx < state.currentCardIndex
                ? 'is-completed bg-[#438222]'
                : 'is-pending bg-[#174B3A]/20 hover:bg-[#174B3A]/35'
          }"></span>
        </button>
      `
      )
      .join('');

    root.innerHTML = `
      <main
        class="story-player-viewport relative flex flex-col bg-[#F3F2E9] text-[#202B27] select-none"
        data-story-theme="${escapeHtml(activeTheme.tone)}"
        data-story-light="${activeTheme.isLight ? 'true' : 'false'}"
        aria-label="eBird Wrapped Story Player"
      >
        <!-- Top global navigation: Full-width progress bar + Home / Story controls / About & Credits -->
        <div
          id="story-top-nav"
          class="relative z-20 w-full shrink-0 px-3 sm:px-5 lg:px-6 pt-1.5 sm:pt-2.5 pb-1 space-y-1"
        >
          <nav aria-label="Story progress" class="flex items-center gap-1 sm:gap-1.5">
            ${progressSegmentsHtml}
          </nav>

          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
            <div class="justify-self-start">
              <button
                type="button"
                id="home-btn"
                aria-label="Return to Home"
                title="Return to Home"
                class="inline-flex items-center justify-center min-w-11 min-h-11 w-11 h-11 rounded-full bg-[#FDF5E8]/92 border border-[#174B3A]/20 text-[#174B3A] shadow-sm hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors cursor-pointer"
              >
                ${renderNestHomeIcon('w-6 h-6')}
              </button>
            </div>

            <div class="justify-self-center flex items-center gap-1.5">
              <button
                type="button"
                id="mobile-prev-story-btn"
                ${isFirstCard ? 'disabled' : ''}
                aria-label="Previous story"
                class="story-mobile-nav-btn relative sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FDF5E8]/92 border border-[#174B3A]/20 text-[#174B3A] shadow-sm active:scale-95 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default"
              >
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
                  <polyline points="15 18 9 12 15 6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>

              <p
                id="story-position-label"
                class="rounded-full bg-[#FDF5E8]/90 border border-[#174B3A]/15 px-3 py-1 text-xs font-bold tracking-tight text-[#174B3A] tabular-nums shadow-xs whitespace-nowrap"
              >
                ${state.currentCardIndex + 1}/${totalCards}
              </p>

              <button
                type="button"
                id="mobile-next-story-btn"
                ${isLastCard ? 'disabled' : ''}
                aria-label="Next story"
                class="story-mobile-nav-btn relative sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FDF5E8]/92 border border-[#174B3A]/20 text-[#174B3A] shadow-sm active:scale-95 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default"
              >
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
            </div>

            <div class="justify-self-end">
              <button
                type="button"
                id="about-credits-btn"
                class="inline-flex items-center justify-center min-h-11 rounded-full bg-[#FDF5E8]/85 border border-[#174B3A]/15 px-2.5 sm:px-3.5 py-1.5 text-[11px] font-semibold text-[#32453F] hover:text-[#174B3A] hover:border-[#174B3A]/35 transition-colors cursor-pointer whitespace-nowrap"
              >
                ${escapeHtml(uiMessages.aboutDialog.triggerLabel)}
              </button>
            </div>
          </div>
        </div>

        <!-- Story card stage: Lateral Previous / Next controls + Card with floating Share control -->
        <div
          id="story-layer-content"
          class="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center px-3 sm:px-5 md:px-6 pt-1 pb-2"
        >
          <div class="story-stage-row flex items-center justify-center gap-1 sm:gap-4 md:gap-6 lg:gap-8 max-w-full">
            <button
              type="button"
              id="prev-story-btn"
              ${isFirstCard ? 'disabled' : ''}
              aria-label="Previous story"
              class="shrink-0 hidden sm:inline-flex items-center justify-center min-w-11 min-h-11 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#FDF5E8]/92 border border-[#174B3A]/25 text-[#174B3A] shadow-sm hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default disabled:hover:bg-[#FDF5E8]/92 disabled:hover:text-[#174B3A]"
            >
              <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>

            <div class="story-player-card-stage relative shrink-0">
              <section
                aria-live="polite"
                aria-label="Current story card"
                class="canonical-card-viewport-box"
              >
                ${renderStoryCardBody(activeCard)}
              </section>

              <button
                type="button"
                id="share-story-btn"
                ${state.isExporting ? 'disabled aria-busy="true"' : ''}
                aria-label="Share current story card"
                class="absolute canonical-share-btn px-5 font-extrabold shadow-xl ring-2 ring-[#FDF5E8]/90 left-1/2 -translate-x-1/2 z-20 inline-flex items-center justify-center gap-1.5 min-w-11 min-h-11 rounded-full bg-[#154D38] hover:bg-[#1D6147] text-[#F3F2E9] text-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
              >
                <svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" stroke-linecap="round" stroke-linejoin="round" />
                  <polyline points="16 6 12 2 8 6" stroke-linecap="round" stroke-linejoin="round" />
                  <line x1="12" y1="2" x2="12" y2="15" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span>${state.isExporting ? 'Saving…' : 'Share'}</span>
              </button>
            </div>

            <button
              type="button"
              id="next-story-btn"
              ${isLastCard ? 'disabled' : ''}
              aria-label="Next story"
              class="shrink-0 hidden sm:inline-flex items-center justify-center min-w-11 min-h-11 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#FDF5E8]/92 border border-[#174B3A]/25 text-[#174B3A] shadow-sm hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default disabled:hover:bg-[#FDF5E8]/92 disabled:hover:text-[#174B3A]"
            >
              <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        ${
          state.shareStatusMessage
            ? `
          <div
            id="share-feedback-toast"
            role="status"
            aria-live="polite"
            class="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom,0px)+4.5rem)] sm:bottom-3 left-1/2 -translate-x-1/2 z-30 rounded-full bg-[#174B3A] text-[#FDF5E8] px-4 py-2 text-xs font-semibold shadow-lg whitespace-nowrap"
          >
            ${escapeHtml(state.shareStatusMessage)}
          </div>
        `
            : ''
        }

        <dialog
          id="about-credits-dialog"
          aria-labelledby="about-credits-title"
          closedby="any"
          class="m-auto w-[min(92vw,26rem)] rounded-3xl bg-[#FDF5E8] text-[#202B27] border border-[#174B3A]/20 p-5 shadow-2xl"
        >
          <div class="grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2 pb-3 border-b border-[#174B3A]/15">
            <span aria-hidden="true"></span>
            <h2 id="about-credits-title" class="text-center text-base font-extrabold text-[#174B3A]">
              ${escapeHtml(uiMessages.aboutDialog.title)}
            </h2>
            <button
              type="button"
              id="close-about-credits-btn"
              aria-label="${escapeHtml(uiMessages.aboutDialog.closeAriaLabel)}"
              class="justify-self-end inline-flex items-center justify-center min-w-11 min-h-11 rounded-full border border-[#174B3A]/20 text-[#174B3A] hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" stroke-linecap="round" />
                <line x1="6" y1="6" x2="18" y2="18" stroke-linecap="round" />
              </svg>
            </button>
          </div>
          <div class="pt-3">
            ${renderGlobalFooter({ tone: 'dialog' })}
          </div>
        </dialog>
      </main>
    `;

    root
      .querySelector<HTMLButtonElement>('#home-btn')
      ?.addEventListener('click', () => {
        // Return to Landing Page while preserving active dataset, deck, and story position.
        navigateToView('landing');
      });

    const goToPrevStory = (): void => {
      if (state.currentCardIndex > 0) {
        state.currentCardIndex -= 1;
        render();
        trackCurrentStoryIfNeeded();
      }
    };

    const goToNextStory = (): void => {
      if (state.deck && state.currentCardIndex < state.deck.cards.length - 1) {
        state.currentCardIndex += 1;
        render();
        trackCurrentStoryIfNeeded();
      }
    };

    root
      .querySelector<HTMLButtonElement>('#prev-story-btn')
      ?.addEventListener('click', goToPrevStory);

    root
      .querySelector<HTMLButtonElement>('#mobile-prev-story-btn')
      ?.addEventListener('click', goToPrevStory);

    root
      .querySelector<HTMLButtonElement>('#next-story-btn')
      ?.addEventListener('click', goToNextStory);

    root
      .querySelector<HTMLButtonElement>('#mobile-next-story-btn')
      ?.addEventListener('click', goToNextStory);

    root
      .querySelectorAll<HTMLButtonElement>('button[data-card-index]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.cardIndex);
          if (Number.isFinite(idx) && idx !== state.currentCardIndex) {
            state.currentCardIndex = idx;
            render();
            trackCurrentStoryIfNeeded();
          }
        });
      });

    root
      .querySelector<HTMLButtonElement>('#share-story-btn')
      ?.addEventListener('click', () => {
        if (state.isExporting) {
          return;
        }
        state.isExporting = true;
        render();
        void shareOrDownloadStoryCard(activeCard, renderStoryCardBody)
          .then((res) => {
            state.isExporting = false;
            const storyType = getStoryCardAnalyticsType(activeCard.cardId);
            analyticsService.trackEvent('share_clicked', {
              story_type: storyType,
              card_format: '9:16',
              share_method: res.method
            });
            if (res.method === 'download_fallback') {
              analyticsService.trackEvent('card_downloaded', {
                story_type: storyType,
                card_format: '9:16'
              });
            }
            setTransientShareStatus(
              res.method === 'web_share'
                ? 'Story card shared'
                : 'Story card saved as PNG'
            );
          })
          .catch((err) => {
            state.isExporting = false;
            if (err instanceof Error && err.name === 'AbortError') {
              render();
              return;
            }
            console.error('[eBird Wrapped Share Export]', err);
            setTransientShareStatus('Could not export story card image');
          });
      });

    const aboutDialog = root.querySelector<HTMLDialogElement>('#about-credits-dialog');
    root
      .querySelector<HTMLButtonElement>('#about-credits-btn')
      ?.addEventListener('click', () => {
        analyticsService.trackEvent('portfolio_clicked', {
          destination: 'credits'
        });
        aboutDialog?.showModal();
      });

    root
      .querySelector<HTMLButtonElement>('#close-about-credits-btn')
      ?.addEventListener('click', () => {
        aboutDialog?.close();
      });

    if (aboutDialog) {
      let pressedOutside = false;
      const isOutsideDialog = (ev: PointerEvent): boolean => {
        const rect = aboutDialog.getBoundingClientRect();
        return (
          ev.clientX < rect.left ||
          ev.clientX > rect.right ||
          ev.clientY < rect.top ||
          ev.clientY > rect.bottom
        );
      };
      aboutDialog.addEventListener('pointerdown', (ev) => {
        pressedOutside = isOutsideDialog(ev);
      });
      aboutDialog.addEventListener('pointerup', (ev) => {
        if (pressedOutside && isOutsideDialog(ev)) {
          aboutDialog.close();
        }
      });
      bindGlobalFooterLinks(
        aboutDialog,
        (page) => {
          aboutDialog.close();
          handleNavigateInfoPage(page);
        },
        () => {
          aboutDialog.close();
          consentUi?.openPreferences();
        }
      );
    }

    // Touch horizontal swipe navigation on Layer 1 without blocking taps/clicks
    const storyLayer = root.querySelector<HTMLElement>('#story-layer-content');
    if (storyLayer) {
      let startX: number | null = null;
      let startY: number | null = null;

      storyLayer.addEventListener(
        'touchstart',
        (ev) => {
          const touch = ev.touches[0];
          if (touch && ev.touches.length === 1) {
            startX = touch.clientX;
            startY = touch.clientY;
          }
        },
        { passive: true }
      );

      storyLayer.addEventListener(
        'touchend',
        (ev) => {
          const touch = ev.changedTouches[0];
          if (startX === null || startY === null || !touch) {
            startX = null;
            startY = null;
            return;
          }
          const dx = touch.clientX - startX;
          const dy = touch.clientY - startY;
          startX = null;
          startY = null;

          if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            if (dx < 0 && state.deck && state.currentCardIndex < state.deck.cards.length - 1) {
              state.currentCardIndex += 1;
              render();
              trackCurrentStoryIfNeeded();
            } else if (dx > 0 && state.currentCardIndex > 0) {
              state.currentCardIndex -= 1;
              render();
              trackCurrentStoryIfNeeded();
            }
          }
        },
        { passive: true }
      );

      updateCanonicalCardScale();
      void hydrateCanonicalDieCutStickers(root);
      void prewarmStoryCardAssets(activeCard);
      if (typeof ResizeObserver !== 'undefined') {
        stageResizeObserver = new ResizeObserver(() => {
          updateCanonicalCardScale();
        });
        stageResizeObserver.observe(storyLayer);
      }
    }
  }

  window.addEventListener('resize', () => {
    if (state.activeView === 'story') {
      updateCanonicalCardScale();
    }
  });

  window.addEventListener('orientationchange', () => {
    if (state.activeView === 'story') {
      window.setTimeout(updateCanonicalCardScale, 60);
    }
  });

  window.addEventListener('keydown', (ev) => {
    const aboutDialog = root.querySelector<HTMLDialogElement>('#about-credits-dialog');
    if (state.activeView !== 'story' || !state.deck || aboutDialog?.open) {
      return;
    }
    if (
      ev.key === 'ArrowRight' &&
      state.currentCardIndex < state.deck.cards.length - 1
    ) {
      state.currentCardIndex += 1;
      render();
      trackCurrentStoryIfNeeded();
    } else if (ev.key === 'ArrowLeft' && state.currentCardIndex > 0) {
      state.currentCardIndex -= 1;
      render();
      trackCurrentStoryIfNeeded();
    }
  });

  window.addEventListener('hashchange', () => {
    const nextView = resolveViewFromHash(window.location.hash);
    if (nextView) {
      const didChange = state.activeView !== nextView;
      state.activeView = nextView;
      render();
      if (didChange) {
        trackCurrentPageView();
        trackCurrentStoryIfNeeded();
      }
    }
  });

  const consentMountParent =
    root.parentElement ??
    (typeof document !== 'undefined' ? document.body : null);
  if (
    consentMountParent &&
    typeof consentMountParent.appendChild === 'function'
  ) {
    consentUi = mountConsentUi({
      mountParent: consentMountParent,
      analyticsService,
      onLearnMore: () => navigateToView('terms'),
      onConsentUpdated: () => {
        if (analyticsService.getConsentState() === 'granted') {
          trackCurrentPageView();
          trackCurrentStoryIfNeeded();
        } else {
          lastTrackedPageKey = null;
        }
        if (state.activeView === 'terms') {
          render();
        }
      }
    });
  }

  render();
  trackCurrentPageView();
  trackCurrentStoryIfNeeded();
}
