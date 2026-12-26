import { APP_CONFIG } from '../../config/constants';
import type { WrappedStoryCardId } from '../../config/editorialOrder';
import { formatTemplate, getMessages, type SupportedLocale } from '../../i18n';
import {
  getUserPreferences,
  subscribeUserPreferences,
  type SpeciesNamePreference
} from '../../preferences';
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
import {
  prefetchTaxonomyCatalogs,
  waitForTaxonomyCatalogs,
  getTaxonomyResolversSync,
  loadTaxonomyCatalogs,
  loadRegionalSpeciesNames,
  requiresRegionalDelta,
  waitForSpeciesNamePreferenceCatalog
} from '../07-taxonomy-resolver';
import { evaluateWrappedMetrics } from '../08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeckV2,
  type WrappedDeckCardV2,
  type WrappedStoryDeckV2
} from '../09-story-selector/wrappedStorySelector';
import {
  getExportCardShareTitle,
  prewarmStoryCardAssets,
  shareOrDownloadStoryCard,
  type ExportCardResult
} from '../11-story-exporter/storyExporter';
import { hydrateCanonicalDieCutStickers } from '../12-sticker-resolver/dieCutSticker';
import {
  loadStickerManifest,
  loadStickerResolverCatalogs
} from '../12-sticker-resolver/stickerResolver';
import { analytics } from '../13-privacy-analytics/privacyAnalytics';
import {
  processCsvDatasetAsync,
  rehydrateDatasetTaxonomy,
  type ProcessedDataset
} from '../pipeline';
import type { CanonicalFieldKey } from '../../types/data-spec';
import {
  computeCanonicalCardScale,
  renderCanonicalTopThreeCard
} from './canonicalTopThreePrototype';
import {
  renderCanonicalStoryCard,
  type RenderStoryCardOptions
} from './canonicalDeckCards';
import { renderWrappedStoryCard } from './wrappedDeckCards';
import { mountConsentUi, type ConsentUiController } from './consentUi';
import {
  renderInfoPage,
  renderNestHomeIcon,
  type RegionalCatalogLoadState
} from './infoPages';
import { renderLandingPage } from './landingPage';
import { renderNotFoundPage } from './notFoundPage';
import { resolveAssetUrl } from '../../themes';
import { renderDevLocalizationBar } from './devLocalizationBar';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from './siteFooter';
import type {
  AnalyticsEventMap,
  IAnalyticsService,
  ShareCardAspectRatio,
  StoryCardType,
  UploadErrorCategory
} from '../../types/analytics';
import type { AnnualWrappedMetrics } from '../../types/metrics';
import type {
  StoryCardId,
  WrappedStoryCard
} from '../../types/story';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function syncDocumentMetaDescription(description: string): void {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') {
    return;
  }
  const meta = document.querySelector('meta[name="description"]');
  if (meta) {
    meta.setAttribute('content', description);
  } else if (document.head && typeof document.createElement === 'function') {
    const newMeta = document.createElement('meta');
    newMeta.name = 'description';
    newMeta.content = description;
    document.head.appendChild(newMeta);
  }
}

export function syncDocumentMetaRobots(robots: string | null): void {
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function') {
    return;
  }
  const existing = document.querySelector('meta[name="robots"]');
  if (robots) {
    if (existing) {
      existing.setAttribute('content', robots);
    } else if (document.head && typeof document.createElement === 'function') {
      const meta = document.createElement('meta');
      meta.name = 'robots';
      meta.content = robots;
      document.head.appendChild(meta);
    }
  } else if (existing) {
    existing.remove();
  }
}

export type AppView =
  | 'landing'
  | 'story'
  | 'not-found'
  | InfoPageId;

function isInfoPageId(view: AppView): view is InfoPageId {
  return view === 'about' || view === 'how-it-works' || view === 'terms';
}

/**
 * Determines whether a requested pathname matches a valid eBird Wrapped root URL:
 * - /ebirdwrapped/
 * - /ebirdwrapped/index.html
 * - /ebirdwrapped (without trailing slash)
 * - / or /index.html (for local development or testing environments)
 */
export function isAppRootPath(pathname?: string | null): boolean {
  if (pathname === undefined || pathname === null || pathname === '') {
    return true;
  }
  if (typeof pathname !== 'string') {
    return false;
  }
  const trimmed = pathname.trim();
  const normalized = trimmed.replace(/\/+$/, '') || '/';
  return (
    normalized === '/ebirdwrapped' ||
    normalized === '/ebirdwrapped/index.html' ||
    normalized === '/' ||
    normalized === '/index.html'
  );
}

export function resolveViewFromHash(
  hash: string
): AppView {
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
  if (normalized === '' || normalized === '#' || normalized === '#/') {
    return 'landing';
  }
  return 'not-found';
}

/**
 * Resolves the active AppView based on both the pathname and hash.
 * If the pathname is within or outside /ebirdwrapped/ but does not match
 * an approved app root, it returns 'not-found'. Otherwise, it delegates
 * to resolveViewFromHash.
 */
export function resolveAppView(pathname: string, hash: string): AppView {
  if (!isAppRootPath(pathname)) {
    return 'not-found';
  }
  return resolveViewFromHash(hash);
}

export interface StoryPlayerState {
  dataset: ProcessedDataset | null;
  selectedYear: number | null;
  metrics: AnnualWrappedMetrics | null;
  currentCardIndex: number;
  deck: WrappedStoryDeckV2 | null;
  activeView: AppView;
  isLoading: boolean;
  isExporting: boolean;
  shareStatusMessage: string | null;
  errorMessage: string | null;
  selectedExportFormat?: ShareCardAspectRatio;
  isDemo?: boolean;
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
      'button, a, input, select, textarea, dialog, #story-top-nav, #demo-mode-banner, [role="button"], [data-no-story-tap="true"]'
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
  card: WrappedDeckCardV2 | WrappedStoryCard,
  options?: RenderStoryCardOptions
): string {
  if ('archetype' in card && 'visualSlot' in card) {
    return renderWrappedStoryCard(card, { format: options?.format });
  }
  const theme = getCardTheme(card);
  if (card.cardId === 'top_three_frequent') {
    return renderCanonicalTopThreeCard(card, theme, options);
  }
  return renderCanonicalStoryCard(card, theme, options);
}

export function getStoryCardAnalyticsType(
  cardId: WrappedStoryCardId | StoryCardId
): StoryCardType {
  switch (cardId) {
    case 'intro':
    case 'time_well_spent':
      return 'cover';
    case 'total_lifers':
    case 'total_species':
    case 'total_birding_time':
    case 'total_distance_traveled':
    case 'longest_session':
    case 'single_outing':
    case 'unbroken_momentum':
    case 'checklists_submitted':
    case 'hours_and_trails':
    case 'your_year_in_feathers':
    case 'every_bird_counted':
      return 'numbers';
    case 'top_three_frequent':
    case 'biggest_flock':
    case 'tiny_wonder':
    case 'the_giant':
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
    case 'first_bird_of_year':
    case 'last_bird_of_year':
      return 'rhythm';
    case 'family_diversity':
    case 'first_lifer':
    case 'last_lifer':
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
  method: ExportCardResult['method'],
  locale?: SupportedLocale
): string | null {
  if (method !== 'download_fallback') {
    return null;
  }
  const messages = getMessages(locale);
  return messages.player.shareSuccessToast;
}

/**
 * Formats canonical required CSV column names into human-readable, localized labels.
 */
export function formatRequiredFieldName(
  field: CanonicalFieldKey,
  locale?: SupportedLocale
): string {
  if (locale === 'es-419') {
    switch (field) {
      case 'submissionId':
        return 'ID de envío';
      case 'scientificName':
        return 'Nombre científico';
      case 'date':
        return 'Fecha';
      case 'commonName':
        return 'Nombre común';
      case 'count':
        return 'Cantidad';
      case 'location':
        return 'Ubicación';
      case 'locationId':
        return 'ID de ubicación';
      case 'latitude':
        return 'Latitud';
      case 'longitude':
        return 'Longitud';
      default:
        return field;
    }
  }
  switch (field) {
    case 'submissionId':
      return 'Submission ID';
    case 'scientificName':
      return 'Scientific Name';
    case 'date':
      return 'Date';
    case 'commonName':
      return 'Common Name';
    case 'count':
      return 'Count';
    case 'location':
      return 'Location';
    case 'locationId':
      return 'Location ID';
    case 'latitude':
      return 'Latitude';
    case 'longitude':
      return 'Longitude';
    default:
      return field;
  }
}

/**
 * Returns a comma-separated list of localized required column names.
 */
export function formatRequiredFieldList(
  fields: readonly CanonicalFieldKey[],
  locale?: SupportedLocale
): string {
  return fields.map((f) => formatRequiredFieldName(f, locale)).join(', ');
}

export interface RecomputeStoryPlayerDeckOptions {
  readonly resetCardIndex?: boolean;
  readonly preferences?: ReturnType<typeof getUserPreferences>;
}

/**
 * Recomputes the presentation deck for the player state.
 * Reuses cached annual metrics when only presentation preferences (interface language
 * or species name preference) change. Only evaluates metrics when missing or when
 * the target birding year changes.
 */
export function recomputeStoryPlayerDeck(
  state: StoryPlayerState,
  options: RecomputeStoryPlayerDeckOptions = {}
): void {
  if (
    !state.dataset ||
    state.selectedYear === null ||
    !state.dataset.availableYearsDesc ||
    state.dataset.availableYearsDesc.length === 0
  ) {
    state.deck = null;
    state.metrics = null;
    state.currentCardIndex = 0;
    return;
  }
  if (!state.metrics || state.metrics.targetYear !== state.selectedYear) {
    state.metrics = evaluateWrappedMetrics(state.dataset, state.selectedYear);
  }
  const prefs = options.preferences ?? getUserPreferences();
  const resolvers = getTaxonomyResolversSync();
  state.deck = buildWrappedStoryDeckV2(state.metrics, {
    includeLocationNames: true,
    locale: prefs.interfaceLocale,
    speciesNamePreference: prefs.speciesNamePreference,
    speciesNameResolver: resolvers.speciesResolver,
    familyNameResolver: resolvers.familyResolver
  });
  if (
    options.resetCardIndex ||
    state.currentCardIndex >= state.deck.cards.length
  ) {
    state.currentCardIndex = 0;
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
): () => void {
  const analyticsService = options.analyticsService ?? analytics;
  const initialPrefs = getUserPreferences();
  let regionalCatalogLoadState: RegionalCatalogLoadState = 'idle';

  function isRegionalCatalogReady(pref: SpeciesNamePreference): boolean {
    if (!requiresRegionalDelta(pref)) {
      return true;
    }
    const resolver = getTaxonomyResolversSync().speciesResolver as {
      hasRegionalCatalog?: (p: SpeciesNamePreference) => boolean;
    };
    return typeof resolver.hasRegionalCatalog === 'function'
      ? resolver.hasRegionalCatalog(pref)
      : false;
  }

  function ensureRegionalCatalogLoaded(
    pref: SpeciesNamePreference,
    notifyWhileLoading = false
  ): void {
    if (!requiresRegionalDelta(pref) || isRegionalCatalogReady(pref)) {
      if (regionalCatalogLoadState !== 'idle') {
        regionalCatalogLoadState = 'idle';
        if (notifyWhileLoading && state.activeView === 'how-it-works') {
          render();
        }
      }
      return;
    }
    regionalCatalogLoadState = 'loading';
    if (notifyWhileLoading && state.activeView === 'how-it-works') {
      render();
    }
    void loadRegionalSpeciesNames(pref).then((ok) => {
      if (getUserPreferences().speciesNamePreference !== pref) {
        return;
      }
      regionalCatalogLoadState = ok ? 'idle' : 'error';
      if (ok && state.dataset && state.selectedYear !== null) {
        recomputeDeck(false);
      }
      if (ok || state.activeView === 'how-it-works') {
        render();
      }
    });
  }

  function rehydrateStateAfterLateTaxonomyLoad(): void {
    if (!state.dataset) return;
    const needsTaxonomyRehydrate = state.dataset.taxonomyMetadata.version !== 'v2026';
    if (needsTaxonomyRehydrate) {
      state.dataset = rehydrateDatasetTaxonomy(state.dataset);
      state.metrics = null;
    }
    if (state.deck && state.selectedYear !== null) {
      recomputeDeck(false);
      render();
    }
  }

  let hasInitiatedTaxonomyWarmup = false;
  function triggerTaxonomyWarmup(): void {
    if (hasInitiatedTaxonomyWarmup) {
      return;
    }
    hasInitiatedTaxonomyWarmup = true;
    prefetchTaxonomyCatalogs();
    void loadTaxonomyCatalogs().then((loaded) => {
      if (loaded.isLoaded && (state.dataset || (state.deck && state.metrics))) {
        rehydrateStateAfterLateTaxonomyLoad();
      }
    });
    const currentPref = getUserPreferences().speciesNamePreference;
    if (requiresRegionalDelta(currentPref)) {
      void loadRegionalSpeciesNames(currentPref).then((ok) => {
        if (getUserPreferences().speciesNamePreference !== currentPref) {
          return;
        }
        regionalCatalogLoadState = ok ? 'idle' : 'error';
        if (ok && state.dataset && state.selectedYear !== null) {
          recomputeDeck(false);
        }
        if (ok || state.activeView === 'how-it-works') {
          render();
        }
      });
    }
  }
  const initialMessages = getMessages(initialPrefs.interfaceLocale);
  if (typeof document !== 'undefined') {
    document.title = initialMessages.document.title;
    if (document.documentElement) {
      document.documentElement.lang = initialPrefs.interfaceLocale;
    }
    syncDocumentMetaDescription(initialMessages.document.description);
  }

  const initialPathname =
    typeof window !== 'undefined' && window.location && typeof window.location.pathname === 'string'
      ? window.location.pathname
      : '/';
  const initialHash =
    typeof window !== 'undefined' && window.location && typeof window.location.hash === 'string'
      ? window.location.hash
      : '';
  const initialView: AppView = resolveAppView(initialPathname, initialHash);

  const state: StoryPlayerState = {
    dataset: null,
    selectedYear: null,
    metrics: null,
    currentCardIndex: 0,
    deck: null,
    activeView: initialView,
    isLoading: false,
    isExporting: false,
    shareStatusMessage: null,
    errorMessage: null,
    selectedExportFormat: '9:16',
    isDemo: false
  };

  let shareStatusTimer: number | null = null;
  let stageResizeObserver: ResizeObserver | null = null;
  let deckGenerationId = 0;
  let lastTrackedPageKey: string | null = null;
  const viewedStoryKeys = new Set<string>();
  const completedDeckIds = new Set<number>();
  let consentUi: ConsentUiController | null = null;

  function getPageViewParams(view: AppView): AnalyticsEventMap['page_view'] {
    const activeMessages = getMessages(getUserPreferences().interfaceLocale);
    switch (view) {
      case 'story':
        return {
          page_path: '/ebirdwrapped/stories',
          page_title: `Stories · ${APP_CONFIG.appName}`
        };
      case 'about':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${activeMessages.infoPages.about.title} · ${APP_CONFIG.appName}`
        };
      case 'how-it-works':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${activeMessages.infoPages.howItWorks.title} · ${APP_CONFIG.appName}`
        };
      case 'terms':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${activeMessages.infoPages.terms.title} · ${APP_CONFIG.appName}`
        };
      case 'not-found':
        return {
          page_path: '/ebirdwrapped',
          page_title: `${activeMessages.notFound.documentTitle} · ${APP_CONFIG.appName}`
        };
      case 'landing':
      default:
        return {
          page_path: '/ebirdwrapped',
          page_title: activeMessages.document.title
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
      state.deck.cards.length === 0 ||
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
    const demoBanner = root.querySelector<HTMLElement>('#demo-mode-banner');
    const viewportEl = root.querySelector<HTMLElement>('.story-player-viewport');
    if (topNav && viewportEl && typeof topNav.getBoundingClientRect === 'function') {
      const topNavHeight = Math.ceil(topNav.getBoundingClientRect().height);
      const demoBannerHeight =
        demoBanner && typeof demoBanner.getBoundingClientRect === 'function'
          ? Math.ceil(demoBanner.getBoundingClientRect().height)
          : 0;

      if (demoBannerHeight > 0) {
        viewportEl.style.setProperty(
          '--demo-banner-height',
          `${demoBannerHeight}px`
        );
      }
      const totalHeaderHeight = topNavHeight + demoBannerHeight;
      if (totalHeaderHeight > 0) {
        viewportEl.style.setProperty(
          '--mobile-story-header-height',
          `${totalHeaderHeight}px`
        );
      }
    }

    const availW = Math.max(120, stage.clientWidth - padX - 8);
    const availH = Math.max(160, stage.clientHeight - padY - 8);
    const scale = computeCanonicalCardScale(availW, availH);
    const cardStage =
      (typeof box.closest === 'function'
        ? box.closest<HTMLElement>('.story-player-card-stage')
        : null) ?? root.querySelector<HTMLElement>('.story-player-card-stage');
    const exportBar = root.querySelector<HTMLElement>('#story-export-controls');

    box.style.setProperty('--canonical-card-scale', String(scale));
    if (cardStage) {
      cardStage.style.setProperty('--canonical-card-scale', String(scale));
    }

    if (exportBar && cardStage) {
      const naturalBarWidth = exportBar.offsetWidth;
      const maxCardBarWidth = 360 - 24; // >= 12px safe margin on each side in 360px card space
      const desktopFitFactor =
        naturalBarWidth > maxCardBarWidth ? maxCardBarWidth / naturalBarWidth : 1;
      cardStage.style.setProperty(
        '--canonical-export-bar-scale',
        String(scale * desktopFitFactor)
      );

      const viewportW = Math.max(240, window.innerWidth || stage.clientWidth || 360);
      const maxMobileBarWidth = viewportW - 24;
      const mobileFitFactor =
        naturalBarWidth > maxMobileBarWidth ? maxMobileBarWidth / naturalBarWidth : 1;
      cardStage.style.setProperty(
        '--mobile-export-bar-scale',
        String(mobileFitFactor)
      );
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

  function clearDemoSession(): void {
    if (!state.isDemo) return;
    state.isDemo = false;
    state.dataset = null;
    state.selectedYear = null;
    state.metrics = null;
    state.deck = null;
    state.currentCardIndex = 0;
    state.shareStatusMessage = null;
  }

  function navigateToView(view: AppView): void {
    if (view === 'landing' && state.isDemo && !state.isLoading) {
      clearDemoSession();
    }
    const didChangeView = state.activeView !== view;
    state.activeView = view;
    if (view === 'how-it-works') {
      triggerTaxonomyWarmup();
      ensureRegionalCatalogLoaded(getUserPreferences().speciesNamePreference, false);
    }
    if (typeof window !== 'undefined' && typeof window.history !== 'undefined') {
      const currentPath = window.location.pathname || '';
      const isPathValid = isAppRootPath(currentPath);
      const canonicalRoot = currentPath.startsWith('/ebirdwrapped')
        ? '/ebirdwrapped/'
        : (currentPath === '' || currentPath === '/' || currentPath.endsWith('/index.html') ? '/' : '/ebirdwrapped/');

      const targetPath = (view === 'landing' || !isPathValid)
        ? canonicalRoot
        : currentPath;

      const targetHash = isInfoPageId(view)
        ? `#/${view}`
        : view === 'not-found'
          ? (window.location.hash || '#/404')
          : '';

      const cleanUrl = `${targetPath}${targetHash ? window.location.search : ''}${targetHash}`;
      const currentFullUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (window.location.hash !== targetHash || currentFullUrl !== cleanUrl) {
        window.history.replaceState(null, '', cleanUrl);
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
    recomputeStoryPlayerDeck(state, { resetCardIndex });
  }

  async function handleFileSelection(
    file: File,
    options?: { isDemo?: boolean }
  ): Promise<void> {
    const isDemo = options?.isDemo ?? false;
    state.isDemo = isDemo;
    triggerTaxonomyWarmup();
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
      const stickerManifestPromise = loadStickerManifest();
      const stickerCatalogsPromise = loadStickerResolverCatalogs(undefined, 3000);
      const taxonomyBasePromise = waitForTaxonomyCatalogs(3000);
      const regionalPrefPromise = waitForSpeciesNamePreferenceCatalog(
        getUserPreferences().speciesNamePreference,
        3000
      );

      let csvFileName = imported.fileName;
      let csvText: string;
      if (imported.format === 'zip') {
        const buffer = await file.arrayBuffer();
        const extracted = await extractCsvTextFromZipBuffer(new Uint8Array(buffer));
        csvFileName = extracted.csvFileName;
        csvText = extracted.csvText;
      } else {
        csvText = await file.text();
      }

      const [taxonomyBundle] = await Promise.all([
        taxonomyBasePromise,
        huashuLoadPromise,
        stickerManifestPromise,
        stickerCatalogsPromise,
        regionalPrefPromise
      ]);

      const dataset: ProcessedDataset = await processCsvDatasetAsync(
        csvText,
        imported.fileName,
        csvFileName
      );

      if (!taxonomyBundle.isLoaded) {
        void loadTaxonomyCatalogs().then((loaded) => {
          if (loaded.isLoaded) {
            rehydrateStateAfterLateTaxonomyLoad();
          }
        });
      }

      analyticsService.trackEvent('upload_completed', {
        file_format: imported.format
      });

      // 1. Validate that the dataset has at least one available year with valid activity
      if (!dataset.availableYearsDesc || dataset.availableYearsDesc.length === 0) {
        const activeMessages = getMessages(getUserPreferences().interfaceLocale);
        throw new DataValidationError(
          'NO_VALID_YEARS',
          'parse_error',
          activeMessages.errors.noValidDates
        );
      }

      // Selecting a new file replaces any existing session cleanly.
      state.isDemo = isDemo;
      state.dataset = dataset;
      state.selectedYear = dataset.defaultTargetYear;
      state.metrics = evaluateWrappedMetrics(state.dataset, state.selectedYear);
      state.currentCardIndex = 0;
      deckGenerationId += 1;
      viewedStoryKeys.clear();
      recomputeDeck(true);

      // 2. Validate that the generated deck has at least one story card
      if (!state.deck || state.deck.cards.length === 0) {
        state.deck = null;
        state.metrics = null;
        const activeMessages = getMessages(getUserPreferences().interfaceLocale);
        throw new DataValidationError(
          'EMPTY_DECK',
          'parse_error',
          activeMessages.errors.insufficientDataForStories
        );
      }

      state.activeView = 'story';
      didTransitionToStory = true;

      analyticsService.trackEvent('wrapped_generated', {
        is_partial_year:
          state.deck?.temporalContext === 'current_calendar_year_in_progress',
        is_demo: isDemo
      });
    } catch (err) {
      state.isDemo = false;
      state.dataset = null;
      state.selectedYear = null;
      state.metrics = null;
      state.deck = null;
      state.currentCardIndex = 0;
      state.shareStatusMessage = null;
      state.activeView = 'landing';

      const errorCategory: UploadErrorCategory =
        err instanceof FileImportError ||
        err instanceof ZipCsvParseError ||
        err instanceof DataValidationError
          ? err.errorCategory
          : 'parse_error';
      analyticsService.trackEvent('upload_failed', {
        error_category: errorCategory
      });
      const activeLocale = getUserPreferences().interfaceLocale;
      const activeMessages = getMessages(activeLocale);
      if (err instanceof FileImportError) {
        if (err.errorCategory === 'empty_file') {
          state.errorMessage = formatTemplate(activeMessages.errors.fileEmptyTemplate, {
            fileName: file.name
          });
        } else if (err.errorCategory === 'file_too_large') {
          const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
          state.errorMessage = formatTemplate(activeMessages.errors.fileTooLargeTemplate, {
            fileName: file.name,
            sizeMb
          });
        } else if (err.errorCategory === 'unsupported_format') {
          state.errorMessage = file?.name
            ? formatTemplate(activeMessages.errors.unsupportedFormatTemplate, {
                fileName: file.name
              })
            : activeMessages.errors.pleaseSelectValidFile;
        } else {
          state.errorMessage = activeMessages.landing.uploadFallbackError;
        }
      } else if (err instanceof ZipCsvParseError) {
        if (err.errorCategory === 'invalid_zip') {
          if (err.message.includes('not contain a valid eBird .csv file')) {
            state.errorMessage = activeMessages.errors.zipNoCsv;
          } else {
            state.errorMessage = activeMessages.errors.zipCorrupted;
          }
        } else if (err.errorCategory === 'file_too_large') {
          const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
          state.errorMessage = formatTemplate(activeMessages.errors.fileTooLargeTemplate, {
            fileName: file.name,
            sizeMb
          });
        } else if (err.errorCategory === 'parse_error') {
          if (
            err.message.includes('empty and contains no observation records') ||
            err.message.includes('is empty')
          ) {
            state.errorMessage = activeMessages.errors.csvEmpty;
          } else {
            state.errorMessage = activeMessages.errors.csvNoRows;
          }
        } else {
          state.errorMessage = activeMessages.landing.uploadFallbackError;
        }
      } else if (err instanceof DataValidationError) {
        if (err.code === 'NO_VALID_YEARS') {
          state.errorMessage = activeMessages.errors.noValidDates;
        } else if (err.code === 'EMPTY_DECK') {
          state.errorMessage = activeMessages.errors.insufficientDataForStories;
        } else if (
          err.code === 'MISSING_REQUIRED_COLUMNS' ||
          err.errorCategory === 'missing_columns'
        ) {
          const cols = formatRequiredFieldList(
            err.missingRequiredFields,
            activeLocale
          );
          state.errorMessage = formatTemplate(
            activeMessages.errors.missingRequiredColumnsTemplate,
            { cols: cols || err.missingRequiredFields.join(', ') }
          );
        } else {
          state.errorMessage = activeMessages.landing.uploadFallbackError;
        }
      } else {
        state.errorMessage = activeMessages.landing.uploadFallbackError;
      }
    } finally {
      state.isLoading = false;
      render();
      if (didTransitionToStory) {
        trackCurrentPageView();
        trackCurrentStoryIfNeeded();
      }
    }
  }

  async function handleExploreDemo(): Promise<void> {
    triggerTaxonomyWarmup();
    state.isLoading = true;
    state.errorMessage = null;
    render();

    try {
      const demoUrl = resolveAssetUrl('demo_ebird_data.csv');
      const response = await fetch(demoUrl);
      if (!response.ok) {
        throw new Error(`Failed to load demo data: ${response.statusText}`);
      }
      const csvText = await response.text();
      const demoFile = new File([csvText], 'demo_ebird_data.csv', { type: 'text/csv' });
      await handleFileSelection(demoFile, { isDemo: true });
    } catch (err) {
      state.isLoading = false;
      state.isDemo = false;
      const activeLocale = getUserPreferences().interfaceLocale;
      const activeMessages = getMessages(activeLocale);
      state.errorMessage = activeMessages.landing.uploadFallbackError;
      render();
    }
  }

  function updateDevToolbar(): void {
    if (import.meta.env.DEV) {
      renderDevLocalizationBar({
        activeView: state.activeView,
        hasActiveDeck: Boolean(state.deck && !state.isDemo),
        onNavigateView: (view) => navigateToView(view),
        onLoadDemoFile: (demoFile) => {
          void handleFileSelection(demoFile, { isDemo: true });
        }
      });
    }
  }

  function render(): void {
    stageResizeObserver?.disconnect();
    stageResizeObserver = null;

    const currentPrefs = getUserPreferences();
    const currentLocale = currentPrefs.interfaceLocale;
    const uiMessages = getMessages(currentLocale);

    if (typeof document !== 'undefined') {
      if (document.documentElement) {
        document.documentElement.lang = currentLocale;
      }
      syncDocumentMetaDescription(uiMessages.document.description);
      if (state.activeView === 'not-found') {
        syncDocumentMetaRobots('noindex, nofollow');
      } else {
        syncDocumentMetaRobots(null);
      }
    }

    if (state.activeView === 'not-found') {
      if (typeof document !== 'undefined') {
        document.title = `${uiMessages.notFound.documentTitle} · ${APP_CONFIG.appName}`;
        if (document.body) {
          document.body.classList.remove('story-mode', 'preview-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
          document.body.classList.add('landing-mode');
        }
      }
      renderNotFoundPage(root, {
        locale: currentLocale,
        onGoHome: () => {
          clearDemoSession();
          navigateToView('landing');
        },
        onNavigatePage: handleNavigateInfoPage,
        onOpenAnalyticsPreferences: () => consentUi?.openPreferences()
      });
      updateDevToolbar();
      return;
    }

    if (isInfoPageId(state.activeView)) {
      const priorFocusedId =
        typeof document !== 'undefined'
          ? ((document.activeElement as HTMLElement | null)?.id ?? null)
          : null;

      if (typeof document !== 'undefined') {
        const pageTitleMap: Record<InfoPageId, string> = {
          about: uiMessages.infoPages.about.title,
          'how-it-works': uiMessages.infoPages.howItWorks.title,
          terms: uiMessages.infoPages.terms.title
        };
        document.title = `${pageTitleMap[state.activeView]} · ${APP_CONFIG.appName}`;
        if (document.body) {
          document.body.classList.remove('story-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
          document.body.classList.add('landing-mode');
        }
      }
      renderInfoPage(root, {
        page: state.activeView,
        hasActiveSession: Boolean(state.deck && !state.isDemo),
        sessionYear: state.isDemo ? null : state.selectedYear,
        analyticsConsentState: analyticsService.getConsentState(),
        locale: currentLocale,
        speciesNamePreference: currentPrefs.speciesNamePreference,
        regionalCatalogLoadState,
        onGoHome: () => {
          clearDemoSession();
          navigateToView('landing');
        },
        onResumeSession: () => {
          if (state.deck && !state.isDemo) {
            navigateToView('story');
          } else {
            navigateToView('landing');
          }
        },
        onNavigatePage: handleNavigateInfoPage,
        onRetryRegionalCatalog: () => {
          ensureRegionalCatalogLoaded(
            getUserPreferences().speciesNamePreference,
            true
          );
        },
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
      if (
        priorFocusedId === 'interface-language-select' ||
        priorFocusedId === 'common-name-language-select'
      ) {
        root
          .querySelector<HTMLElement>(`#${priorFocusedId}`)
          ?.focus?.({ preventScroll: true });
      }
      updateDevToolbar();
      return;
    }

    if (typeof document !== 'undefined') {
      document.title = uiMessages.document.title;
    }

    if (
      state.activeView !== 'story' ||
      !state.deck ||
      state.deck.cards.length === 0 ||
      !state.dataset ||
      state.selectedYear === null
    ) {
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('story-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
        document.body.classList.add('landing-mode');
      }
      if (state.activeView === 'story') {
        state.activeView = 'landing';
        if (!state.errorMessage) {
          state.errorMessage = uiMessages.errors.insufficientDataForStories;
        }
      }
      renderLandingPage(root, {
        isLoading: state.isLoading,
        errorMessage: state.errorMessage,
        hasActiveSession: Boolean(state.deck && state.deck.cards.length > 0 && !state.isDemo),
        activeSessionYear: state.isDemo ? null : state.selectedYear,
        locale: currentLocale,
        onFileSelected: (file) => {
          void handleFileSelection(file, { isDemo: false });
        },
        onExploreDemo: () => {
          void handleExploreDemo();
        },
        onResumeSession: () => {
          if (state.deck && state.deck.cards.length > 0 && !state.isDemo) {
            navigateToView('story');
          }
        },
        onNavigateInfoPage: handleNavigateInfoPage,
        onOpenAnalyticsPreferences: () => consentUi?.openPreferences(),
        onPrepareCatalogs: triggerTaxonomyWarmup
      });
      updateDevToolbar();
      return;
    }

    if (typeof document !== 'undefined') {
      if (document.body) {
        document.body.classList.remove('landing-mode', 'bg-[#174B3A]', 'text-[#F3F2E9]');
        document.body.classList.add('story-mode');
        document.body.removeAttribute('data-theme');
      }
      if (document.documentElement) {
        document.documentElement.removeAttribute('data-theme');
      }
    }

    const deck = state.deck;
    if (!deck || deck.cards.length === 0) {
      state.activeView = 'landing';
      if (!state.errorMessage) {
        state.errorMessage = uiMessages.errors.insufficientDataForStories;
      }
      render();
      return;
    }

    const activeCard = deck.cards[state.currentCardIndex] ?? deck.cards[0];
    if (!activeCard) {
      state.activeView = 'landing';
      if (!state.errorMessage) {
        state.errorMessage = uiMessages.errors.insufficientDataForStories;
      }
      render();
      return;
    }

    const totalCards = deck.cards.length;
    const isLastCard = state.currentCardIndex >= totalCards - 1;
    const nextCard = deck.cards[state.currentCardIndex + 1];
    const activeCardAccessibleTitle = getExportCardShareTitle(activeCard);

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
          aria-label="${escapeHtml(formatTemplate(uiMessages.player.progressSegmentAriaTemplate, { idx: idx + 1, total: totalCards, title: getExportCardShareTitle(c) }))}"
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
        class="story-player-viewport relative flex flex-col bg-[#F3F2E9] text-[#202B27] select-none ${state.isDemo ? 'has-demo-banner' : ''}"
        data-story-theme="wrapped"
        data-story-light="false"
        data-story-demo="${state.isDemo ? 'true' : 'false'}"
        aria-label="${escapeHtml(uiMessages.player.viewportAriaLabel)}"
      >
        <p id="story-position-status" class="sr-only" aria-live="polite">
          ${escapeHtml(formatTemplate(uiMessages.player.livePositionTemplate, { current: state.currentCardIndex + 1, total: totalCards, title: activeCardAccessibleTitle }))}
        </p>

        ${
          state.isDemo
            ? `
        <!-- Demo Mode Indicator Banner -->
        <aside
          id="demo-mode-banner"
          role="status"
          aria-label="${escapeHtml(uiMessages.demoBanner.ariaLabel)}"
          class="relative z-40 w-full bg-[#154D38] text-[#FDF5E8] px-3 sm:px-5 lg:px-6 py-2 text-xs font-medium flex items-center justify-between gap-2 shadow-md border-b border-[#A9C86A]/25 select-none"
        >
          <div class="flex items-center gap-2 min-w-0">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#E8B85B] text-[#174B3A] shrink-0">
              ${escapeHtml(uiMessages.demoBanner.badge)}
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="demo-upload-own-btn"
              data-no-story-tap="true"
              aria-label="${escapeHtml(uiMessages.demoBanner.uploadOwnAriaLabel)}"
              class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF5E8] text-[#174B3A] hover:bg-white active:scale-95 text-[11px] sm:text-xs font-bold transition-all shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E8B85B]"
            >
              <svg class="w-3.5 h-3.5 shrink-0 stroke-[2.5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke-linecap="round" stroke-linejoin="round"></path>
                <polyline points="17 8 12 3 7 8" stroke-linecap="round" stroke-linejoin="round"></polyline>
                <line x1="12" y1="3" x2="12" y2="15" stroke-linecap="round" stroke-linejoin="round"></line>
              </svg>
              <span>${escapeHtml(uiMessages.demoBanner.uploadOwnCta)}</span>
            </button>
            <input
              id="demo-file-input"
              type="file"
              accept=".zip,.csv,application/zip,text/csv"
              class="sr-only"
              tabindex="-1"
              aria-hidden="true"
            />
          </div>
        </aside>
        `
            : ''
        }

        <!-- Top global navigation: Segmented 19-story progress bar + Return to Home -->
        <div
          id="story-top-nav"
          class="relative z-20 w-full shrink-0 px-3 sm:px-5 lg:px-6 pt-1.5 sm:pt-2.5 pb-1 space-y-0.5"
        >
          <nav aria-label="${escapeHtml(uiMessages.player.progressNavAriaLabel)}" class="flex items-center gap-[3px] sm:gap-1">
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
              aria-label="${escapeHtml(uiMessages.player.homeAriaLabel)}"
              title="${escapeHtml(uiMessages.player.homeTitle)}"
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
          aria-label="${escapeHtml(uiMessages.player.stageAriaLabel)}"
          class="story-interactive-stage relative z-10 flex-1 min-h-0 w-full flex items-center justify-center px-3 sm:px-5 md:px-6 pt-1 pb-2"
        >
          <div class="story-stage-row flex items-center justify-center max-w-full">
            <div class="story-player-card-stage relative shrink-0">
              <section
                aria-live="polite"
                aria-label="${escapeHtml(uiMessages.player.cardAriaLabel)}"
                class="canonical-card-viewport-box"
              >
                ${renderStoryCardBody(activeCard, {
                  showAboutCreditsTrigger: isLastCard,
                  aboutCreditsLabel: uiMessages.aboutDialog.triggerLabel
                })}
              </section>

              <div
                id="story-export-controls"
                data-no-story-tap="true"
                class="canonical-export-bar z-20 inline-flex flex-nowrap items-center justify-center gap-2 select-none pointer-events-auto"
              >
                <div
                  role="radiogroup"
                  aria-label="${escapeHtml(uiMessages.player.formatSelectorAriaLabel ?? 'Card export format')}"
                  class="h-11 inline-flex items-center p-1 rounded-full bg-[#154D38] shadow-xl ring-2 ring-[#FDF5E8]/90 text-xs font-bold text-[#F3F2E9] box-border shrink-0"
                >
                  <button
                    type="button"
                    id="format-btn-9-16"
                    role="radio"
                    aria-checked="${(state.selectedExportFormat ?? '9:16') === '9:16' ? 'true' : 'false'}"
                    data-export-format="9:16"
                    data-no-story-tap="true"
                    class="h-full inline-flex items-center justify-center px-3 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      (state.selectedExportFormat ?? '9:16') === '9:16'
                        ? 'bg-[#FDF5E8] text-[#154D38] shadow-xs font-extrabold'
                        : 'text-[#F3F2E9]/85 hover:text-[#F3F2E9] hover:bg-[#1D6147]'
                    }"
                  >
                    ${escapeHtml(uiMessages.player.formatStoryLabel ?? 'Story (9:16)')}
                  </button>
                  <button
                    type="button"
                    id="format-btn-4-5"
                    role="radio"
                    aria-checked="${(state.selectedExportFormat ?? '9:16') === '4:5' ? 'true' : 'false'}"
                    data-export-format="4:5"
                    data-no-story-tap="true"
                    class="h-full inline-flex items-center justify-center px-3 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      (state.selectedExportFormat ?? '9:16') === '4:5'
                        ? 'bg-[#FDF5E8] text-[#154D38] shadow-xs font-extrabold'
                        : 'text-[#F3F2E9]/85 hover:text-[#F3F2E9] hover:bg-[#1D6147]'
                    }"
                  >
                    ${escapeHtml(uiMessages.player.formatPostLabel ?? 'Post (4:5)')}
                  </button>
                </div>

                <button
                  type="button"
                  id="share-story-btn"
                  data-no-story-tap="true"
                  ${state.isExporting ? 'disabled aria-busy="true"' : ''}
                  aria-label="${escapeHtml(uiMessages.player.shareAriaLabel)}"
                  class="h-11 inline-flex items-center justify-center gap-1.5 px-4 font-extrabold shadow-xl ring-2 ring-[#FDF5E8]/90 rounded-full bg-[#154D38] hover:bg-[#1D6147] active:scale-95 text-[#F3F2E9] text-xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait disabled:active:scale-100 whitespace-nowrap box-border shrink-0"
                >
                  <svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                    <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" stroke-linecap="round" stroke-linejoin="round" />
                    <polyline points="16 6 12 2 8 6" stroke-linecap="round" stroke-linejoin="round" />
                    <line x1="12" y1="2" x2="12" y2="15" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  <span>${state.isExporting ? escapeHtml(uiMessages.player.shareSavingLabel) : escapeHtml(uiMessages.player.shareLabel)}</span>
                </button>
              </div>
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
            ${renderGlobalFooter({ tone: 'dialog', locale: currentLocale })}
          </div>
        </dialog>
      </main>
    `;

    root
      .querySelector<HTMLButtonElement>('#home-btn')
      ?.addEventListener('click', () => {
        // Return to Landing Page. User uploads preserve session; demo sessions do not persist in memory.
        if (state.isDemo) {
          clearDemoSession();
        }
        navigateToView('landing');
      });

    const demoUploadOwnBtn = root.querySelector<HTMLButtonElement>('#demo-upload-own-btn');
    const demoFileInput = root.querySelector<HTMLInputElement>('#demo-file-input');
    if (demoUploadOwnBtn && demoFileInput) {
      demoUploadOwnBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        demoFileInput.click();
      });
      demoFileInput.addEventListener('change', () => {
        const selected = demoFileInput.files?.[0];
        if (selected) {
          void handleFileSelection(selected, { isDemo: false });
        }
      });
    }

    const navigateToStoryIndex = (
      nextIndex: number,
      focusHint?: 'progress' | 'stage'
    ): void => {
      if (!state.deck || state.deck.cards.length === 0) {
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
      if (!state.deck || state.deck.cards.length === 0) {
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
    } else if (focusedId === 'format-btn-9-16') {
      root
        .querySelector<HTMLButtonElement>('#format-btn-9-16')
        ?.focus({ preventScroll: true });
    } else if (focusedId === 'format-btn-4-5') {
      root
        .querySelector<HTMLButtonElement>('#format-btn-4-5')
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
      .querySelectorAll<HTMLButtonElement>('button[data-export-format]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const format = btn.dataset.exportFormat as ShareCardAspectRatio | undefined;
          if (
            format &&
            (format === '9:16' || format === '4:5') &&
            state.selectedExportFormat !== format
          ) {
            state.selectedExportFormat = format;
            render();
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
        const exportFormat = state.selectedExportFormat ?? '9:16';
        void shareOrDownloadStoryCard(activeCard, renderStoryCardBody, exportFormat)
          .then((res) => {
            state.isExporting = false;
            const storyType = getStoryCardAnalyticsType(activeCard.cardId);
            analyticsService.trackEvent('share_clicked', {
              story_type: storyType,
              card_format: exportFormat,
              share_method: res.method
            });
            if (res.method === 'download_fallback') {
              analyticsService.trackEvent('card_downloaded', {
                story_type: storyType,
                card_format: exportFormat
              });
            }
            setTransientShareStatus(getShareCompletionStatusMessage(res.method, currentLocale));
          })
          .catch((err) => {
            state.isExporting = false;
            if (err instanceof Error && err.name === 'AbortError') {
              render();
              return;
            }
            console.error('[eBird Wrapped Share Export]', err);
            setTransientShareStatus(uiMessages.player.shareErrorToast);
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
      void prewarmStoryCardAssets(activeCard, {
        format: state.selectedExportFormat ?? '9:16',
        visualSlot: activeCard.visualSlot,
        nextVisualSlot: nextCard?.visualSlot
      });
      if (typeof ResizeObserver !== 'undefined') {
        stageResizeObserver = new ResizeObserver(() => {
          updateCanonicalCardScale();
        });
        stageResizeObserver.observe(storyLayer);
      }
      updateDevToolbar();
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
      state.deck.cards.length === 0 ||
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

  const handleRouteSync = () => {
    const currentPath =
      typeof window !== 'undefined' && window.location ? window.location.pathname : '';
    const currentHash =
      typeof window !== 'undefined' && window.location ? window.location.hash : '';
    const nextView = resolveAppView(currentPath, currentHash);
    if (nextView === 'landing' && state.isDemo) {
      clearDemoSession();
    }
    const didChange = state.activeView !== nextView;
    state.activeView = nextView;
    render();
    if (didChange) {
      trackCurrentPageView();
      trackCurrentStoryIfNeeded();
    }
  };

  window.addEventListener('hashchange', handleRouteSync);
  window.addEventListener('popstate', handleRouteSync);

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

  const unsubscribePrefs = subscribeUserPreferences((prefs) => {
    if (typeof document !== 'undefined') {
      if (document.documentElement) {
        document.documentElement.lang = prefs.interfaceLocale;
      }
      const msgs = getMessages(prefs.interfaceLocale);
      syncDocumentMetaDescription(msgs.document.description);
    }
    consentUi?.sync();
    if (state.dataset && state.selectedYear !== null) {
      recomputeDeck(false);
    }
    if (
      !requiresRegionalDelta(prefs.speciesNamePreference) ||
      isRegionalCatalogReady(prefs.speciesNamePreference)
    ) {
      regionalCatalogLoadState = 'idle';
      render();
    } else {
      regionalCatalogLoadState = 'loading';
      render();
      ensureRegionalCatalogLoaded(prefs.speciesNamePreference, false);
    }
  });

  if (initialView === 'how-it-works') {
    triggerTaxonomyWarmup();
    if (requiresRegionalDelta(initialPrefs.speciesNamePreference)) {
      ensureRegionalCatalogLoaded(initialPrefs.speciesNamePreference, false);
    }
  }
  render();
  trackCurrentPageView();
  trackCurrentStoryIfNeeded();

  return () => {
    unsubscribePrefs();
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('hashchange', handleRouteSync);
      window.removeEventListener('popstate', handleRouteSync);
    }
    if (import.meta.env.DEV && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const devBar = document.getElementById('ebird-dev-qa-bar');
      devBar?.remove();
    }
  };
}
