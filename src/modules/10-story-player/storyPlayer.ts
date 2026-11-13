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
import { loadHuashuTraitsCatalog } from '../07-taxonomy-resolver/huashuTraits';
import { evaluateWrappedMetrics } from '../08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../09-story-selector/storySelector';
import {
  prewarmStoryCardAssets,
  shareOrDownloadStoryCard,
  type ExportCardResult
} from '../11-story-exporter/storyExporter';
import { hydrateCanonicalDieCutStickers } from '../12-sticker-resolver/dieCutSticker';
import { analytics } from '../13-privacy-analytics/privacyAnalytics';
import { processCsvDataset, type ProcessedDataset } from '../pipeline';
import {
  computeCanonicalCardScale,
  renderCanonicalTopThreeCard
} from './canonicalTopThreePrototype';
import {
  renderCanonicalStoryCard,
  type RenderStoryCardOptions
} from './canonicalDeckCards';
import { mountConsentUi, type ConsentUiController } from './consentUi';
import { renderInfoPage, renderNestHomeIcon } from './infoPages';
import { renderLandingPage } from './landingPage';
import { renderPersonalityGalleryHtml } from './personalityPreview';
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

export type AppView =
  | 'landing'
  | 'story'
  | 'preview-personalities'
  | InfoPageId;

function isInfoPageId(view: AppView): view is InfoPageId {
  return view === 'about' || view === 'how-it-works' || view === 'terms';
}

export function resolveViewFromHash(
  hash: string
): AppView | null {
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
  if (
    normalized === '#/preview-personalities' ||
    normalized === '#/dev/personalities'
  ) {
    return 'preview-personalities';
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
    case 'family_diversity':
    case 'first_and_final_lifer':
    case 'richest_hotspot':
    case 'early_birder':
      return CARD_THEMES.cream;
    case 'unbroken_momentum':
    case 'most_active_month':
      return CARD_THEMES.canopy;
    case 'hours_and_trails':
    case 'peak_discovery_month':
    case 'favorite_patch':
    case 'peak_species_day':
      return CARD_THEMES.golden;
    case 'every_bird_counted':
    case 'ecological_insights':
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

export type StoryTapZone = 'prev' | 'none' | 'next';

export interface StoryZoneRect {
  readonly left: number;
  readonly width: number;
}

export type StoryGestureAction =
  | 'swipe_next'
  | 'swipe_prev'
  | 'scroll_or_drag'
  | 'tap';

const HORIZONTAL_SWIPE_MIN_PX = 48;
const GESTURE_MOVE_TAP_CANCEL_PX = 16;

export function resolveStoryTapZone(
  clientX: number,
  storyRect: StoryZoneRect
): StoryTapZone {
  if (
    !Number.isFinite(clientX) ||
    !storyRect ||
    !Number.isFinite(storyRect.left) ||
    !Number.isFinite(storyRect.width) ||
    storyRect.width <= 0
  ) {
    return 'none';
  }
  const relX = clientX - storyRect.left;
  if (relX < storyRect.width * 0.35) {
    return 'prev';
  }
  if (relX > storyRect.width * 0.65) {
    return 'next';
  }
  return 'none';
}

export function classifyStoryGesture(
  dx: number,
  dy: number,
  maxMove = Math.hypot(dx, dy)
): StoryGestureAction {
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  if (absDx >= HORIZONTAL_SWIPE_MIN_PX && absDx > absDy * 1.5) {
    return dx < 0 ? 'swipe_next' : 'swipe_prev';
  }
  if (
    maxMove >= GESTURE_MOVE_TAP_CANCEL_PX ||
    Math.hypot(dx, dy) >= GESTURE_MOVE_TAP_CANCEL_PX
  ) {
    return 'scroll_or_drag';
  }
  return 'tap';
}

export function isInteractiveStoryTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }
  const candidate = target as { closest?: (selector: string) => unknown };
  if (typeof candidate.closest !== 'function') {
    return false;
  }
  return Boolean(
    candidate.closest(
      'button, a, input, select, textarea, dialog, #story-top-nav, [role="button"], [data-no-story-tap="true"]'
    )
  );
}

export function computeNextStoryIndex(
  currentIndex: number,
  totalCards: number,
  direction: 'prev' | 'next'
): number {
  if (totalCards <= 0) {
    return 0;
  }
  const clampedCurrent = Math.max(0, Math.min(totalCards - 1, currentIndex));
  if (direction === 'prev') {
    return clampedCurrent > 0 ? clampedCurrent - 1 : 0;
  }
  return clampedCurrent < totalCards - 1 ? clampedCurrent + 1 : clampedCurrent;
}

export function formatStoryPositionCounter(
  currentIndex: number,
  totalCards: number
): string {
  if (totalCards <= 0) {
    return '0 / 0';
  }
  const safeIndex = Math.max(0, Math.min(totalCards - 1, currentIndex));
  return `${safeIndex + 1} / ${totalCards}`;
}

export function renderStoryCardBody(
  card: WrappedStoryCard,
  options?: RenderStoryCardOptions
): string {
  const theme = getCardTheme(card);
  if (card.cardId === 'top_three_frequent') {
    return renderCanonicalTopThreeCard(card, theme);
  }
  return renderCanonicalStoryCard(card, theme, options);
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
    case 'ecological_insights':
    case 'first_and_final_lifer':
    case 'peak_discovery_month':
      return 'discoveries';
  }
}

/**
 * Returns the transient status pill message shown after a share/export completes,
 * or null when the action needs no floating confirmation pill.
 */
export function getShareCompletionStatusMessage(
  method: ExportCardResult['method']
): string | null {
  return method === 'download_fallback' ? 'Story card saved as PNG' : null;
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
      case 'preview-personalities':
        return {
          page_path: '/ebirdwrapped',
          page_title: `Card 20 Personality Badges Preview — ${APP_CONFIG.appName}`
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

    const availW = Math.max(120, stage.clientWidth - padX - 8);
    const availH = Math.max(160, stage.clientHeight - padY - 8);
    const scale = computeCanonicalCardScale(availW, availH);
    box.style.setProperty('--canonical-card-scale', String(scale));
    const cardStage = box.closest<HTMLElement>('.story-player-card-stage');
    if (cardStage) {
      cardStage.style.setProperty('--canonical-card-scale', String(scale));
    }
  }

  function setTransientShareStatus(message: string | null): void {
    state.shareStatusMessage = message;
    if (shareStatusTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(shareStatusTimer);
      shareStatusTimer = null;
    }
    render();
    if (message !== null && typeof window !== 'undefined') {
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
      const huashuLoadPromise = loadHuashuTraitsCatalog();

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

      await huashuLoadPromise;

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

    if (state.activeView === 'preview-personalities') {
      if (typeof document !== 'undefined') {
        document.title = 'Card 20 Personality Badges Preview — eBird Wrapped';
      }
      document.body.classList.remove('story-mode', 'landing-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
      document.body.classList.add('preview-mode');
      root.innerHTML = renderPersonalityGalleryHtml();
      root.querySelector('#preview-back-home-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        navigateToView('landing');
      });
      return;
    }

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
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.removeAttribute('data-theme');
      document.body.removeAttribute('data-theme');
    }

    const deck = state.deck;
    const activeCard = deck.cards[state.currentCardIndex] ?? deck.cards[0]!;
    const activeTheme = getCardTheme(activeCard);
    const totalCards = deck.cards.length;
    const isLastCard = state.currentCardIndex >= totalCards - 1;

    const activeEl =
      typeof document !== 'undefined'
        ? (document.activeElement as HTMLElement | null)
        : null;
    const focusedProgressIdx = activeEl?.dataset?.cardIndex;
    const focusedId = activeEl?.id ?? null;

    const progressSegmentsHtml = deck.cards
      .map((c, idx) => {
        const segmentState =
          idx === state.currentCardIndex
            ? 'active'
            : idx < state.currentCardIndex
              ? 'completed'
              : 'pending';
        const stateClass =
          segmentState === 'active'
            ? 'is-active'
            : segmentState === 'completed'
              ? 'is-completed'
              : 'is-pending';
        return `
        <button
          type="button"
          data-card-index="${idx}"
          data-progress-state="${segmentState}"
          aria-label="Go to story ${idx + 1} of ${totalCards}: ${escapeHtml(c.title)}"
          aria-current="${idx === state.currentCardIndex ? 'step' : 'false'}"
          class="flex-1 min-h-6 py-2 flex items-center cursor-pointer"
        >
          <span class="story-progress-segment block w-full rounded-full transition-all ${stateClass}"></span>
        </button>
      `;
      })
      .join('');

    root.innerHTML = `
      <main
        class="story-player-viewport relative flex flex-col bg-[#F3F2E9] text-[#202B27] select-none"
        data-story-theme="${escapeHtml(activeTheme.tone)}"
        data-story-light="${activeTheme.isLight ? 'true' : 'false'}"
        aria-label="eBird Wrapped Story Player"
      >
        <p id="story-position-status" class="sr-only" aria-live="polite">
          Story ${state.currentCardIndex + 1} of ${totalCards}: ${escapeHtml(activeCard.title)}
        </p>

        <!-- Top global navigation: Segmented 19-story progress bar + Return to Home -->
        <div
          id="story-top-nav"
          class="relative z-20 w-full shrink-0 px-3 sm:px-5 lg:px-6 pt-1.5 sm:pt-2.5 pb-1 space-y-0.5"
        >
          <nav aria-label="Story progress" class="flex items-center gap-[3px] sm:gap-1">
            ${progressSegmentsHtml}
          </nav>

          <p
            id="story-position-counter"
            aria-hidden="true"
            class="story-position-counter pointer-events-none select-none pb-1 text-right text-[11px] font-semibold leading-none tracking-[0.02em] tabular-nums"
          >${formatStoryPositionCounter(state.currentCardIndex, totalCards)}</p>

          <div class="flex items-center justify-between">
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
        </div>

        <!-- Story card stage: Instagram-style tap/swipe interaction surface + Card with floating Share control -->
        <div
          id="story-layer-content"
          tabindex="-1"
          aria-label="Story navigation area. Tap left side for previous story, right side for next story, or use Left and Right arrow keys."
          class="story-interactive-stage relative z-10 flex-1 min-h-0 w-full flex items-center justify-center px-3 sm:px-5 md:px-6 pt-1 pb-2"
        >
          <div class="story-stage-row flex items-center justify-center max-w-full">
            <div class="story-player-card-stage relative shrink-0">
              <section
                aria-live="polite"
                aria-label="Current story card"
                class="canonical-card-viewport-box"
              >
                ${renderStoryCardBody(activeCard, {
                  showAboutCreditsTrigger: isLastCard,
                  aboutCreditsLabel: uiMessages.aboutDialog.triggerLabel
                })}
              </section>

              <button
                type="button"
                id="share-story-btn"
                data-no-story-tap="true"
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
          class="m-auto w-[min(92vw,26rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl bg-[#FDF5E8] text-[#202B27] border border-[#174B3A]/20 p-5 shadow-2xl"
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

    const navigateToStoryIndex = (
      nextIndex: number,
      focusHint?: 'progress' | 'stage'
    ): void => {
      if (!state.deck) {
        return;
      }
      const bounded = Math.max(0, Math.min(state.deck.cards.length - 1, nextIndex));
      if (bounded === state.currentCardIndex) {
        return;
      }
      state.currentCardIndex = bounded;
      render();
      if (focusHint === 'progress') {
        root
          .querySelector<HTMLButtonElement>(
            `button[data-card-index="${state.currentCardIndex}"]`
          )
          ?.focus({ preventScroll: true });
      } else if (focusHint === 'stage') {
        root
          .querySelector<HTMLElement>('#story-layer-content')
          ?.focus({ preventScroll: true });
      }
      trackCurrentStoryIfNeeded();
    };

    const navigateStoryByDirection = (
      direction: 'prev' | 'next',
      focusHint?: 'progress' | 'stage'
    ): void => {
      if (!state.deck) {
        return;
      }
      const nextIndex = computeNextStoryIndex(
        state.currentCardIndex,
        state.deck.cards.length,
        direction
      );
      navigateToStoryIndex(nextIndex, focusHint);
    };

    if (focusedProgressIdx !== undefined) {
      root
        .querySelector<HTMLButtonElement>(
          `button[data-card-index="${state.currentCardIndex}"]`
        )
        ?.focus({ preventScroll: true });
    } else if (focusedId === 'share-story-btn') {
      root
        .querySelector<HTMLButtonElement>('#share-story-btn')
        ?.focus({ preventScroll: true });
    } else if (focusedId === 'home-btn') {
      root
        .querySelector<HTMLButtonElement>('#home-btn')
        ?.focus({ preventScroll: true });
    }

    root
      .querySelectorAll<HTMLButtonElement>('button[data-card-index]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.cardIndex);
          if (Number.isFinite(idx) && idx !== state.currentCardIndex) {
            navigateToStoryIndex(idx, 'progress');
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
            setTransientShareStatus(getShareCompletionStatusMessage(res.method));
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
      .querySelector<HTMLButtonElement>('#story-about-credits-btn')
      ?.addEventListener('click', (ev) => {
        ev.stopPropagation();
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

    // Instagram Stories interaction model: unified touch swipe, pointer drag guard, and 35%/30%/35% tap zones
    const storyLayer = root.querySelector<HTMLElement>('#story-layer-content');
    if (storyLayer) {
      let touchStart: { x: number; y: number; maxMove: number } | null = null;
      let pointerStart: {
        id: number;
        type: string;
        x: number;
        y: number;
        maxMove: number;
      } | null = null;
      let lastSwipeNavAt = 0;
      let suppressClickUntil = 0;

      const handleSwipeAction = (action: 'swipe_next' | 'swipe_prev'): void => {
        const now = Date.now();
        suppressClickUntil = now + 500;
        if (now - lastSwipeNavAt < 80) {
          return;
        }
        lastSwipeNavAt = now;
        navigateStoryByDirection(action === 'swipe_next' ? 'next' : 'prev');
      };

      storyLayer.addEventListener(
        'touchstart',
        (ev) => {
          if (ev.touches.length !== 1) {
            touchStart = null;
            return;
          }
          const touch = ev.touches[0];
          if (touch) {
            touchStart = { x: touch.clientX, y: touch.clientY, maxMove: 0 };
          }
        },
        { passive: true }
      );

      storyLayer.addEventListener(
        'touchmove',
        (ev) => {
          const touch = ev.touches[0];
          if (!touchStart || !touch) {
            return;
          }
          const dist = Math.hypot(
            touch.clientX - touchStart.x,
            touch.clientY - touchStart.y
          );
          if (dist > touchStart.maxMove) {
            touchStart.maxMove = dist;
          }
        },
        { passive: true }
      );

      storyLayer.addEventListener(
        'touchend',
        (ev) => {
          const touch = ev.changedTouches[0];
          if (!touchStart || !touch) {
            touchStart = null;
            return;
          }
          const dx = touch.clientX - touchStart.x;
          const dy = touch.clientY - touchStart.y;
          const maxMove = touchStart.maxMove;
          touchStart = null;

          const gesture = classifyStoryGesture(dx, dy, maxMove);
          if (gesture === 'swipe_next' || gesture === 'swipe_prev') {
            handleSwipeAction(gesture);
          } else if (gesture === 'scroll_or_drag') {
            suppressClickUntil = Date.now() + 500;
          }
        },
        { passive: true }
      );

      storyLayer.addEventListener('touchcancel', () => {
        touchStart = null;
      });

      storyLayer.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType === 'mouse' && ev.button !== 0) {
          return;
        }
        pointerStart = {
          id: ev.pointerId,
          type: ev.pointerType,
          x: ev.clientX,
          y: ev.clientY,
          maxMove: 0
        };
      });

      storyLayer.addEventListener('pointermove', (ev) => {
        if (!pointerStart || ev.pointerId !== pointerStart.id) {
          return;
        }
        const dist = Math.hypot(
          ev.clientX - pointerStart.x,
          ev.clientY - pointerStart.y
        );
        if (dist > pointerStart.maxMove) {
          pointerStart.maxMove = dist;
        }
      });

      storyLayer.addEventListener('pointercancel', () => {
        pointerStart = null;
      });

      storyLayer.addEventListener('pointerup', (ev) => {
        if (!pointerStart || ev.pointerId !== pointerStart.id) {
          return;
        }
        const dx = ev.clientX - pointerStart.x;
        const dy = ev.clientY - pointerStart.y;
        const maxMove = pointerStart.maxMove;
        const pointerType = pointerStart.type;
        pointerStart = null;

        const gesture = classifyStoryGesture(dx, dy, maxMove);
        if (gesture === 'scroll_or_drag') {
          suppressClickUntil = Date.now() + 500;
          return;
        }
        if (gesture === 'swipe_next' || gesture === 'swipe_prev') {
          if (pointerType === 'touch' || pointerType === 'pen') {
            handleSwipeAction(gesture);
          } else {
            suppressClickUntil = Date.now() + 500;
          }
        }
      });

      storyLayer.addEventListener('click', (ev) => {
        if (Date.now() < suppressClickUntil) {
          return;
        }
        if (aboutDialog?.open || isInteractiveStoryTarget(ev.target)) {
          return;
        }
        const cardStage = storyLayer.querySelector<HTMLElement>(
          '.story-player-card-stage'
        );
        const cardRect = cardStage?.getBoundingClientRect();
        const stageRect = storyLayer.getBoundingClientRect();
        const zoneRect: StoryZoneRect =
          cardRect && cardRect.width > 0 ? cardRect : stageRect;
        const zone = resolveStoryTapZone(ev.clientX, zoneRect);
        if (zone === 'prev' || zone === 'next') {
          navigateStoryByDirection(zone);
        }
      });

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
    const anyOpenDialog =
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('dialog[open]'));
    if (
      state.activeView !== 'story' ||
      !state.deck ||
      aboutDialog?.open ||
      anyOpenDialog
    ) {
      return;
    }
    const targetTag = (ev.target as HTMLElement | null)?.tagName;
    if (
      targetTag === 'INPUT' ||
      targetTag === 'TEXTAREA' ||
      targetTag === 'SELECT'
    ) {
      return;
    }

    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') {
      return;
    }
    ev.preventDefault();
    const direction = ev.key === 'ArrowRight' ? 'next' : 'prev';
    const nextIndex = computeNextStoryIndex(
      state.currentCardIndex,
      state.deck.cards.length,
      direction
    );
    if (nextIndex === state.currentCardIndex) {
      return;
    }
    const wasOnProgress = Boolean(
      (typeof document !== 'undefined'
        ? (document.activeElement as HTMLElement | null)
        : null)?.dataset?.cardIndex !== undefined
    );
    state.currentCardIndex = nextIndex;
    render();
    if (!wasOnProgress) {
      root
        .querySelector<HTMLElement>('#story-layer-content')
        ?.focus({ preventScroll: true });
    }
    trackCurrentStoryIfNeeded();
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
