import {
  sortByEditorialOrder,
  type WrappedStoryCardId
} from '../../config/editorialOrder';
import {
  resolveCardVisualSlot,
  type WrappedVisualSlot
} from '../../config/wrappedVisuals';
import {
  formatCountryName,
  formatDateRange,
  formatMonthName,
  formatNumber,
  formatTemplate,
  getMessages,
  type SupportedLocale
} from '../../i18n';
import type { SpeciesNamePreference } from '../../preferences';
import type {
  AnnualWrappedMetrics,
  EcologicalSpeciesItem,
  EffortExtremeRecord,
  ExtremeChecklistRecordItem,
  MetricStatus,
  PersonalDiscoveryItem,
  ShareSafeAnnualWrappedMetrics,
  ShareSafeMetricsOptions,
  YearObservationPoint,
  YearTemporalContext
} from '../../types/metrics';
import type {
  BirdingPersonalityId,
  MonthlyBarItem,
  StickerResolution
} from '../../types/story';
import {
  getTaxonomyResolversSync,
  type IFamilyNameResolver
} from '../07-taxonomy-resolver';
import { toShareSafeMetrics } from '../08-metrics-engine/metricsEngine';
import {
  formatIsoRegionDisplay,
  getCountryFlagEmoji
} from '../10-story-player/worldMapSvg';
import { resolveBirdSticker } from '../12-sticker-resolver/stickerResolver';

/**
 * Wrapped-inspired Story Deck Selector (v2 — parallel to legacy `storySelector.ts`).
 *
 * - Source of truth: `ShareSafeAnnualWrappedMetrics` via `toShareSafeMetrics()`.
 * - Ordering: `WRAPPED_EDITORIAL_ORDER` (`src/config/editorialOrder.ts`).
 * - Visual assignment: `resolveCardVisualSlot()` (`src/config/wrappedVisuals.ts`),
 *   strictly determined by fixed editorial position (0..29), independent of visibility.
 * - `stepNumber` and `totalSteps` are computed dynamically over the complete set of
 *   visible cards after semantic visibility rules are applied.
 * - `intro` is shown whenever at least one eligible data card exists in the deck.
 */

export interface WrappedCardBase {
  readonly cardId: WrappedStoryCardId;
  readonly targetYear: number;
  readonly locale: SupportedLocale;
  readonly stepNumber: number;
  readonly totalSteps: number;
  readonly visualSlot: WrappedVisualSlot;
}

export interface WrappedIntroCard extends WrappedCardBase {
  readonly archetype: 'intro';
  readonly cardId: 'intro';
  readonly headline: string;
  readonly subtitle: string;
}

export interface WrappedBigStatContext {
  readonly hotspot: string | null;
  readonly region: string | null;
  readonly dateLabel: string | null;
}

export interface WrappedBigStatSecondaryEmphasis {
  readonly template: string;
  readonly emphasizedValue: string;
}

export interface WrappedBigStatCard extends WrappedCardBase {
  readonly archetype: 'big_stat';
  readonly eyebrow: string;
  readonly heroValue: string;
  readonly heroScale: 'default' | 'xxl';
  readonly label: string;
  readonly secondaryEmphasis?: WrappedBigStatSecondaryEmphasis;
  readonly context?: WrappedBigStatContext;
  readonly footnote?: string | null;
}

export interface WrappedFractionHeroCard extends WrappedCardBase {
  readonly archetype: 'fraction_hero';
  readonly cardId: 'time_well_spent';
  readonly spanLabel: string | null;
  readonly numerator: string;
  readonly denominator: string;
  readonly unitLabel: string;
  readonly pctConclusion: {
    readonly template: string;
    readonly emphasizedPct: string;
  };
}

export interface WrappedMonthlyChartCard extends WrappedCardBase {
  readonly archetype: 'monthly_chart';
  readonly cardId: 'most_active_month' | 'peak_discovery_month';
  readonly eyebrow: string;
  readonly title: string;
  readonly peakLabel: string;
  readonly isTiedLeader: boolean;
  readonly unitLabel: string;
  readonly supportingLine: string;
  readonly chartHeading: string;
  readonly chartTitle: string;
  readonly bars: readonly MonthlyBarItem[];
}

export interface WrappedDiurnalSpeciesSpotlight {
  readonly badgeLabel: string;
  readonly commonNamesLine: string;
  readonly scientificNamesLine: string;
  readonly countValue: string;
  readonly countLabel: string;
  readonly sticker?: StickerResolution;
}

export interface WrappedDiurnalExtremeCard extends WrappedCardBase {
  readonly archetype: 'diurnal_extreme';
  readonly cardId: 'early_birder' | 'night_owl';
  readonly diurnalTheme: 'dawn' | 'night';
  readonly eyebrow: string | null;
  readonly title: string;
  readonly timeHeading: string;
  readonly clockLabel: string;
  readonly dateLabel: string;
  readonly summaryLine: string;
  readonly spotlight?: WrappedDiurnalSpeciesSpotlight;
  readonly location: {
    readonly badgeLabel: string;
    readonly hotspotName: string;
    readonly regionLine: string | null;
    readonly flagEmoji: string;
  };
}

export interface WrappedSpeciesSpotlightCard extends WrappedCardBase {
  readonly archetype: 'species_spotlight';
  readonly cardId:
    | 'tiny_wonder'
    | 'the_giant'
    | 'every_bird_counted'
    | 'first_lifer'
    | 'last_lifer'
    | 'biggest_flock'
    | 'first_bird_of_year'
    | 'last_bird_of_year';
  readonly eyebrow: string | null;
  readonly title: string;
  readonly heroValue: string;
  readonly heroUnit: string;
  readonly heroStyle?: 'numeric' | 'date';
  readonly speciesCommonName: string;
  readonly speciesScientificName: string;
  readonly isTiedLeader: boolean;
  readonly metaLine: string | null;
  readonly sticker?: StickerResolution;
}

export interface WrappedRankedListItem {
  readonly rank: number;
  readonly isTiedWithPrevious: boolean;
  readonly primaryLabel: string;
  readonly secondaryLabel: string;
  readonly metricBadge: string;
  readonly subMetricBadge: string | null;
  readonly sticker?: StickerResolution;
}

export interface WrappedRankedListCard extends WrappedCardBase {
  readonly archetype: 'ranked_list';
  readonly cardId: 'family_diversity' | 'top_three_frequent';
  readonly eyebrow: string;
  readonly title: string;
  readonly heroValue: string | null;
  readonly heroUnitLabel: string | null;
  readonly isTiedLeader: boolean;
  readonly listAriaLabel: string;
  readonly items: readonly WrappedRankedListItem[];
}

export interface WrappedCountryRankItem {
  readonly rank: number;
  readonly isTiedWithPrevious: boolean;
  readonly countryCode: string;
  readonly flagEmoji: string;
  readonly countryName: string;
  readonly checklistsBadge: string;
  readonly speciesBadge: string;
  readonly lifersBadge: string;
}

export interface WrappedWorldMapFootprintCard extends WrappedCardBase {
  readonly archetype: 'world_map_footprint';
  readonly cardId: 'where_you_looked_up';
  readonly eyebrow: string;
  readonly title: string;
  readonly heroValue: string;
  readonly unitLabel: string;
  readonly mapAriaLabel: string;
  readonly listAriaLabel: string;
  readonly visitedCountryCodes: readonly string[];
  readonly topCountryCodes: readonly string[];
  readonly countries: readonly WrappedCountryRankItem[];
}

export interface WrappedLocationSpotlightCard extends WrappedCardBase {
  readonly archetype: 'location_spotlight';
  readonly cardId: 'favorite_patch';
  readonly eyebrow: string;
  readonly title: string;
  readonly isTiedLeader: boolean;
  readonly location: {
    readonly hotspotName: string;
    readonly regionLine: string | null;
    readonly flagEmoji: string;
  };
  readonly visitRangeLabel: string | null;
  readonly primaryStat: {
    readonly value: string;
    readonly label: string;
  };
  readonly secondaryStat: {
    readonly value: string;
    readonly label: string;
  };
  readonly topSpecies?: {
    readonly badge: string;
    readonly commonName: string;
    readonly scientificName: string;
    readonly sticker?: StickerResolution;
  };
}

export interface WrappedHotspotSpeciesItem {
  readonly rank: number;
  readonly commonName: string;
  readonly scientificName: string;
  readonly sticker?: StickerResolution;
}

export interface WrappedHotspotSpotlightCard extends WrappedCardBase {
  readonly archetype: 'hotspot_spotlight';
  readonly cardId: 'richest_hotspot';
  readonly eyebrow: string;
  readonly title: string;
  readonly isTiedLeader: boolean;
  readonly speciesCountValue: string;
  readonly speciesCountLabel: string;
  readonly location: {
    readonly hotspotName: string;
    readonly regionLine: string | null;
    readonly flagEmoji: string;
  };
  readonly visitRangeLabel: string | null;
  readonly topSpecies: readonly WrappedHotspotSpeciesItem[];
}

export interface WrappedDailyRecordStatPill {
  readonly value: string;
  readonly label: string;
}

export interface WrappedDailyRecordCard extends WrappedCardBase {
  readonly archetype: 'daily_record';
  readonly cardId: 'most_productive_day' | 'peak_species_day';
  readonly eyebrow: string | null;
  readonly title: string;
  readonly isTiedLeader: boolean;
  readonly heroValue: string;
  readonly dateLabel: string;
  readonly baselineNote?: string | null;
  readonly metaLine?: string | null;
  readonly stats: readonly WrappedDailyRecordStatPill[];
  readonly topSpecies?: {
    readonly badge: string;
    readonly commonNamesLine: string;
    readonly scientificNamesLine: string;
    readonly metricValue: string;
    readonly metricLabel: string;
    readonly sticker?: StickerResolution;
  };
  readonly location?: {
    readonly hotspotName: string;
    readonly regionLine: string | null;
    readonly flagEmoji: string;
  };
}

export interface WrappedPersonaCard extends WrappedCardBase {
  readonly archetype: 'persona_badge';
  readonly cardId: 'birding_personality';
  readonly personalityId: BirdingPersonalityId;
  readonly eyebrow: string;
  readonly personaTitle: string;
  readonly archetypeSubtitle: string;
  readonly tagline: string;
  readonly narrative: string;
}

export type WrappedDeckCardV2 =
  | WrappedIntroCard
  | WrappedBigStatCard
  | WrappedFractionHeroCard
  | WrappedMonthlyChartCard
  | WrappedDiurnalExtremeCard
  | WrappedSpeciesSpotlightCard
  | WrappedRankedListCard
  | WrappedWorldMapFootprintCard
  | WrappedLocationSpotlightCard
  | WrappedHotspotSpotlightCard
  | WrappedDailyRecordCard
  | WrappedPersonaCard;

export type WrappedDeckCardDraft =
  | Omit<WrappedIntroCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedBigStatCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedFractionHeroCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedMonthlyChartCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedDiurnalExtremeCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedSpeciesSpotlightCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedRankedListCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedWorldMapFootprintCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedLocationSpotlightCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedHotspotSpotlightCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedDailyRecordCard, 'stepNumber' | 'totalSteps'>
  | Omit<WrappedPersonaCard, 'stepNumber' | 'totalSteps'>;

export interface WrappedCardBuilderContext {
  readonly familyNameResolver?: IFamilyNameResolver;
  readonly speciesNamePreference: SpeciesNamePreference;
}

export type WrappedCardBuilder = (
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale,
  context?: WrappedCardBuilderContext
) => WrappedDeckCardDraft | null;

export interface BuildWrappedStoryDeckV2Options extends ShareSafeMetricsOptions {
  /**
   * Optional extra data-card builders (or pre-built drafts in tests) evaluated
   * alongside the registered groups so `intro` visibility and `stepNumber`/`totalSteps`
   * always reflect the full eligible deck across all groups.
   */
  readonly extraDataCardBuilders?: readonly WrappedCardBuilder[];
}

export interface WrappedStoryDeckV2 {
  readonly targetYear: number;
  readonly availableYearsDesc: readonly number[];
  readonly temporalContext: YearTemporalContext;
  readonly includeLocationNames: boolean;
  readonly locale: SupportedLocale;
  readonly speciesNamePreference: SpeciesNamePreference;
  readonly cards: readonly WrappedDeckCardV2[];
  readonly shareSafeMetrics: ShareSafeAnnualWrappedMetrics;
}

function isCalculableStatus(status: MetricStatus): boolean {
  return status === 'calculable' || status === 'calculable_with_caveats';
}

function formatMonthDayLabel(
  month: number | null,
  dayOfMonth: number | null,
  locale: SupportedLocale
): string | null {
  if (month === null || month < 1 || month > 12) {
    return null;
  }
  const monthName = formatMonthName(month, locale, 'long');
  if (!monthName) {
    return null;
  }
  if (dayOfMonth === null || dayOfMonth < 1 || dayOfMonth > 31) {
    return monthName;
  }
  return locale === 'es-419'
    ? `${dayOfMonth} de ${monthName.toLowerCase()}`
    : `${monthName} ${dayOfMonth}`;
}

function buildEffortRecordContext(
  record: EffortExtremeRecord | null,
  locale: SupportedLocale
): WrappedBigStatContext | undefined {
  if (!record) return undefined;

  const hotspot = record.locationName?.trim() || null;
  const regionParts: string[] = [];
  if (record.county) {
    regionParts.push(record.county);
  }
  if (record.stateProvinceCode) {
    const regionLabel = formatIsoRegionDisplay(record.stateProvinceCode);
    if (regionLabel) {
      regionParts.push(regionLabel);
    }
  }
  const localizedCountry = formatCountryName(
    record.countryCode,
    record.countryName,
    locale
  );
  if (localizedCountry) {
    const flag = record.countryCode ? getCountryFlagEmoji(record.countryCode) : '';
    regionParts.push(flag ? `${flag} ${localizedCountry}` : localizedCountry);
  }
  const region = regionParts.length > 0 ? regionParts.join(' · ') : null;
  const dateLabel = formatMonthDayLabel(record.month, record.dayOfMonth, locale);

  if (!hotspot && !region && !dateLabel) {
    return undefined;
  }
  return { hotspot, region, dateLabel };
}

// ---------------------------------------------------------------------------
// Group 1 — Data Card Builders
// ---------------------------------------------------------------------------

function buildTotalLifersCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.personalDiscoveries;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const count = metric.value.newSpeciesCount;
  if (!Number.isFinite(count) || count <= 0) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.total_lifers;
  let footnote: string | null = null;
  if (metric.value.isBaselineFirstYearInExport) {
    footnote = msg.baselineNote;
  } else if (metric.value.previousYearLifersComparison) {
    const cmp = metric.value.previousYearLifersComparison;
    const absPct = formatNumber(Math.abs(cmp.deltaPct), locale, {
      maximumFractionDigits: 0
    });
    if (cmp.deltaPct > 0) {
      footnote = formatTemplate(msg.yoyMoreTemplate, {
        pct: absPct,
        year: String(cmp.previousYear)
      });
    } else if (cmp.deltaPct < 0) {
      footnote = formatTemplate(msg.yoyFewerTemplate, {
        pct: absPct,
        year: String(cmp.previousYear)
      });
    } else {
      footnote = formatTemplate(msg.yoySameTemplate, {
        year: String(cmp.previousYear)
      });
    }
  }

  return {
    archetype: 'big_stat',
    cardId: 'total_lifers',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('total_lifers'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(count, locale, { maximumFractionDigits: 0 }),
    heroScale: 'default',
    label: msg.label,
    footnote
  };
}

function buildTotalSpeciesCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const divMetric = safe.taxonomicDiversity;
  if (!isCalculableStatus(divMetric.status) || !divMetric.value) {
    return null;
  }
  const speciesCount = divMetric.value.totalCountableSpecies;
  if (!Number.isFinite(speciesCount) || speciesCount <= 0) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.total_species;
  const activeDays = safe.activeDaysAndStreak.value?.activeDaysCount ?? 0;
  const avgRaw = divMetric.value.speciesPerActiveDayAvg;
  const hasValidAvg =
    activeDays > 0 &&
    typeof avgRaw === 'number' &&
    Number.isFinite(avgRaw) &&
    avgRaw > 0;

  return {
    archetype: 'big_stat',
    cardId: 'total_species',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('total_species'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(speciesCount, locale, { maximumFractionDigits: 0 }),
    heroScale: 'default',
    label: msg.label,
    secondaryEmphasis: hasValidAvg
      ? {
          template: msg.avgConclusionTemplate,
          emphasizedValue: formatNumber(avgRaw, locale, {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
          })
        }
      : undefined
  };
}

function buildTotalBirdingTimeCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.effortSummary.duration;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const hours = metric.value.totalDurationHours;
  if (!Number.isFinite(hours) || hours <= 0) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.total_birding_time;
  return {
    archetype: 'big_stat',
    cardId: 'total_birding_time',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('total_birding_time'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(hours, locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    }),
    heroScale: 'default',
    label: msg.label
  };
}

function buildTotalDistanceTraveledCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.effortSummary.distance;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const distanceKm = metric.value.totalDistanceKm;
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.total_distance_traveled;
  return {
    archetype: 'big_stat',
    cardId: 'total_distance_traveled',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('total_distance_traveled'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(distanceKm, locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    }),
    heroScale: 'default',
    label: msg.label
  };
}

function buildLongestSessionCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.effortSummary.duration;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const minutes = metric.value.longestChecklistMinutes;
  const record = metric.value.longestDurationRecord;
  if (!Number.isFinite(minutes) || minutes <= 0 || !record) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.longest_session;
  return {
    archetype: 'big_stat',
    cardId: 'longest_session',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('longest_session'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(minutes, locale, { maximumFractionDigits: 0 }),
    heroScale: 'default',
    label: msg.label,
    context: buildEffortRecordContext(record, locale)
  };
}

function buildSingleOutingCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.effortSummary.distance;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const km = metric.value.farthestChecklistKm;
  const record = metric.value.farthestDistanceRecord;
  if (!Number.isFinite(km) || km <= 0 || !record) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.single_outing;
  return {
    archetype: 'big_stat',
    cardId: 'single_outing',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('single_outing'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(km, locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1
    }),
    heroScale: 'xxl',
    label: msg.label,
    context: buildEffortRecordContext(record, locale)
  };
}

function buildChecklistsSubmittedCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.totalChecklists;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const count = metric.value.totalChecklists;
  if (!Number.isFinite(count) || count <= 0) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.checklists_submitted;
  const totalIndividuals = metric.value.totalQuantifiedIndividuals;
  let footnote: string | null = null;
  if (Number.isFinite(totalIndividuals) && totalIndividuals > 0) {
    footnote =
      totalIndividuals === 1
        ? msg.individualsRecordedSingular
        : formatTemplate(msg.individualsRecordedPluralTemplate, {
            count: formatNumber(totalIndividuals, locale, {
              maximumFractionDigits: 0
            })
          });
  }

  return {
    archetype: 'big_stat',
    cardId: 'checklists_submitted',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('checklists_submitted'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(count, locale, { maximumFractionDigits: 0 }),
    heroScale: 'default',
    label: msg.label,
    footnote
  };
}

function buildIntroCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  if (!Number.isFinite(safe.targetYear) || safe.targetYear <= 0) {
    return null;
  }
  const msg = getMessages(locale).wrappedCards.intro;
  return {
    archetype: 'intro',
    cardId: 'intro',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('intro'),
    headline: formatTemplate(msg.headlineTemplate, { year: safe.targetYear }),
    subtitle: msg.subtitle
  };
}

// ---------------------------------------------------------------------------
// Group 2 — Temporal Rhythm, Streaks & Diurnal Builders
// ---------------------------------------------------------------------------

function formatMinutesAsClock(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatMonthsList(
  months: readonly number[],
  locale: SupportedLocale
): string {
  const names = months
    .map((m) => formatMonthName(m, locale, 'long'))
    .filter(Boolean);
  if (names.length === 0) return '';
  if (names.length === 1) return names[0]!;
  const conj = locale === 'es-419' ? ' y ' : ' & ';
  if (names.length === 2) {
    return `${names[0]}${conj}${names[1]}`;
  }
  return `${names.slice(0, -1).join(', ')}${conj}${names[names.length - 1]}`;
}

function formatProseMonthName(month: number, locale: SupportedLocale): string {
  const name = formatMonthName(month, locale, 'long');
  return locale === 'es-419' ? name.toLowerCase() : name;
}

function buildUnbrokenMomentumCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.activeDaysAndStreak;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const streakDays = metric.value.longestStreakDays;
  if (!Number.isFinite(streakDays) || streakDays < 2) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.unbroken_momentum;
  const hasRangeDates =
    metric.value.longestStreakStartMonth !== null &&
    metric.value.longestStreakEndMonth !== null;
  const dateRangeLabel = hasRangeDates
    ? formatDateRange(
        metric.value.longestStreakStartMonth,
        metric.value.longestStreakStartDayOfMonth,
        metric.value.longestStreakEndMonth,
        metric.value.longestStreakEndDayOfMonth,
        locale
      )
    : null;

  return {
    archetype: 'big_stat',
    cardId: 'unbroken_momentum',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('unbroken_momentum'),
    eyebrow: msg.eyebrow,
    heroValue: formatNumber(streakDays, locale, { maximumFractionDigits: 0 }),
    heroScale: streakDays >= 100 ? 'default' : 'xxl',
    label: msg.label,
    context: dateRangeLabel
      ? { hotspot: null, region: null, dateLabel: dateRangeLabel }
      : undefined
  };
}

function buildTimeWellSpentCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const actMetric = safe.activeDaysAndStreak;
  if (!isCalculableStatus(actMetric.status) || !actMetric.value) {
    return null;
  }
  const act = actMetric.value;
  if (!Number.isFinite(act.activeDaysCount) || act.activeDaysCount <= 0) {
    return null;
  }

  const msg = getMessages(locale).wrappedCards.time_well_spent;
  const targetYearSummary =
    safe.yearOverYear.value?.historicalYearsSummary.find(
      (item) => item.year === safe.targetYear
    ) ?? null;

  const firstMonth = targetYearSummary?.firstObservedMonth ?? null;
  const lastMonth = targetYearSummary?.lastObservedMonth ?? null;
  let spanLabel: string | null = null;
  if (firstMonth !== null && lastMonth !== null) {
    if (firstMonth === lastMonth) {
      spanLabel = formatTemplate(msg.singleMonthSpanTemplate, {
        month: formatProseMonthName(firstMonth, locale)
      });
    } else {
      spanLabel = formatTemplate(msg.multiMonthSpanTemplate, {
        startMonth: formatProseMonthName(firstMonth, locale),
        endMonth: formatProseMonthName(lastMonth, locale)
      });
    }
  }

  const rawPct = act.activeDaysPct.toFixed(1);
  const emphasizedPct =
    locale === 'es-419' ? `${rawPct.replace('.', ',')}%` : `${rawPct}%`;

  return {
    archetype: 'fraction_hero',
    cardId: 'time_well_spent',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('time_well_spent'),
    spanLabel,
    numerator: formatNumber(act.activeDaysCount, locale, {
      maximumFractionDigits: 0
    }),
    denominator: String(act.totalDaysInYear),
    unitLabel: msg.unitLabel,
    pctConclusion: {
      template: msg.pctConclusionTemplate,
      emphasizedPct
    }
  };
}

function buildMostActiveMonthCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.temporalRhythm;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const temp = metric.value;
  if (temp.peakChecklistsMonth === null) {
    return null;
  }
  const peakEntry =
    temp.monthlyBreakdown.find((m) => m.month === temp.peakChecklistsMonth) ??
    null;
  if (!peakEntry || peakEntry.checklistsCount <= 0) {
    return null;
  }

  const msg = getMessages(locale).storyCards.most_active_month;
  const peakMonths =
    temp.tiedPeakChecklistsMonths.length > 0
      ? temp.tiedPeakChecklistsMonths
      : [temp.peakChecklistsMonth];
  const peakLabel = formatMonthsList(peakMonths, locale);
  const maxMonthChecklists = Math.max(
    1,
    ...temp.monthlyBreakdown.map((m) => m.checklistsCount)
  );

  const bars: MonthlyBarItem[] = temp.monthlyBreakdown.map((m) => {
    const monthFullName = formatMonthName(m.month, locale, 'long');
    return {
      month: m.month,
      monthFullName,
      primaryValue: m.checklistsCount,
      secondaryValue: m.uniqueSpeciesCount,
      tooltipText: formatTemplate(msg.tooltipTemplate, {
        month: monthFullName,
        checklists: m.checklistsCount,
        species: m.uniqueSpeciesCount
      }),
      heightPct:
        m.checklistsCount === 0
          ? 6
          : Math.max(
              14,
              Math.round((m.checklistsCount / maxMonthChecklists) * 100)
            ),
      isPeak: peakMonths.includes(m.month) && m.checklistsCount > 0
    };
  });

  return {
    archetype: 'monthly_chart',
    cardId: 'most_active_month',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('most_active_month'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    peakLabel,
    isTiedLeader: peakMonths.length > 1,
    unitLabel: formatTemplate(msg.unitLabelTemplate, {
      count: formatNumber(peakEntry.checklistsCount, locale)
    }),
    supportingLine: formatTemplate(msg.supportingTemplate, {
      count: formatNumber(peakEntry.uniqueSpeciesCount, locale)
    }),
    chartHeading: msg.chartHeading,
    chartTitle: msg.chartTitle,
    bars
  };
}

function buildPeakDiscoveryMonthCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.personalDiscoveries;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const disc = metric.value;
  if (
    disc.newSpeciesCount < 1 ||
    disc.peakLiferCount <= 0 ||
    disc.peakLiferMonths.length === 0
  ) {
    return null;
  }

  const msg = getMessages(locale).storyCards.peak_discovery_month;
  const peakLabel = formatMonthsList(disc.peakLiferMonths, locale);
  const maxLiferMonthCount = Math.max(1, disc.peakLiferCount);

  const bars: MonthlyBarItem[] = disc.monthlyLiferBreakdown.map((m) => {
    const monthFullName = formatMonthName(m.month, locale, 'long');
    return {
      month: m.month,
      monthFullName,
      primaryValue: m.lifersCount,
      secondaryValue: m.cumulativeLifersCount,
      tooltipText: formatTemplate(msg.tooltipTemplate, {
        month: monthFullName,
        count: m.lifersCount,
        cumulative: m.cumulativeLifersCount
      }),
      heightPct:
        m.lifersCount === 0
          ? 6
          : Math.max(
              16,
              Math.round((m.lifersCount / maxLiferMonthCount) * 100)
            ),
      isPeak: disc.peakLiferMonths.includes(m.month) && m.lifersCount > 0
    };
  });

  const liferWord =
    disc.peakLiferCount === 1 ? msg.liferSingular : msg.liferPlural;
  const totalLiferWord =
    disc.newSpeciesCount === 1
      ? msg.liferSingular.toLowerCase()
      : msg.liferPlural.toLowerCase();

  return {
    archetype: 'monthly_chart',
    cardId: 'peak_discovery_month',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('peak_discovery_month'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    peakLabel,
    isTiedLeader: disc.peakLiferMonths.length > 1,
    unitLabel: formatTemplate(msg.unitLabelTemplate, {
      count: formatNumber(disc.peakLiferCount, locale),
      liferLabel: liferWord,
      lifersLabel: liferWord
    }),
    supportingLine: formatTemplate(msg.supportingTemplate, {
      count: formatNumber(disc.newSpeciesCount, locale),
      total: formatNumber(disc.newSpeciesCount, locale),
      liferLabel: totalLiferWord,
      lifersLabel: totalLiferWord
    }),
    chartHeading: msg.chartHeading,
    chartTitle: msg.chartTitle,
    bars
  };
}

function buildDiurnalExtremeCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale,
  cardId: 'early_birder' | 'night_owl'
): WrappedDeckCardDraft | null {
  const metric = safe.diurnalRhythm;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const diurn = metric.value;
  const isEarly = cardId === 'early_birder';
  const list: readonly ExtremeChecklistRecordItem[] = isEarly
    ? diurn.earliestChecklists
    : diurn.latestChecklists;
  const record = list[0];
  if (!record) {
    return null;
  }

  // Decision D5 (including degenerate tie where earliest === latest):
  // < 720 min (before 12:00) -> early_birder only; >= 720 min -> night_owl only.
  if (diurn.earliestChecklistStartMinutes === diurn.latestChecklistStartMinutes) {
    const isBeforeNoon = record.startTimeMinutes < 720;
    if (isEarly && !isBeforeNoon) return null;
    if (!isEarly && isBeforeNoon) return null;
  }

  const messages = getMessages(locale);
  const cardMsg = isEarly
    ? messages.storyCards.early_birder
    : messages.storyCards.night_owl;
  const diurnalMsg = messages.wrappedCards.diurnal;

  const clockLabel = formatMinutesAsClock(record.startTimeMinutes);
  const dateLabel =
    formatMonthDayLabel(record.month, record.dayOfMonth, locale) ?? '';
  const locationBlock = resolveNonDuplicatingLocationBlock(
    {
      locationName: record.locationName,
      county: record.county,
      stateProvinceCode: record.stateProvinceCode,
      countryCode: record.countryCode,
      countryName: record.countryName
    },
    cardMsg.fallbackLocationName,
    locale
  )!;
  const { flagEmoji, hotspotName, regionLine } = locationBlock;

  const speciesDisplay =
    record.uniqueSpeciesCount === 1
      ? diurnalMsg.speciesSingular
      : formatTemplate(diurnalMsg.speciesPlural, {
          count: formatNumber(record.uniqueSpeciesCount, locale)
        });

  const quantifiedSum = record.quantifiedIndividualsSum ?? 0;
  const individualsLabel =
    quantifiedSum > 0
      ? quantifiedSum === 1
        ? diurnalMsg.individualsSingular
        : formatTemplate(diurnalMsg.individualsPlural, {
            count: formatNumber(quantifiedSum, locale)
          })
      : record.xCountSpeciesCount > 0
        ? diurnalMsg.presenceOnlyLabel
        : formatTemplate(diurnalMsg.individualsPlural, {
            count: formatNumber(0, locale)
          });

  const summaryLine = formatTemplate(cardMsg.supportingTemplate, {
    species: speciesDisplay,
    individualsLabel
  });

  const topSp = record.topSpeciesByIndividuals;
  const tiedSp =
    record.tiedTopSpeciesByIndividuals.length > 0
      ? record.tiedTopSpeciesByIndividuals
      : topSp
        ? [topSp]
        : [];
  const sticker = topSp
    ? resolveBirdSticker(
        topSp.speciesBinomial,
        topSp.commonName,
        topSp.family
      )
    : undefined;

  let spotlight: WrappedDiurnalSpeciesSpotlight | undefined;
  if (topSp) {
    const commonNamesLine = tiedSp.map((s) => s.commonName).join(' · ');
    const scientificNamesLine = tiedSp.map((s) => s.speciesBinomial).join(' · ');
    const topCount = topSp.quantifiedIndividualsCount ?? 0;
    const countValue =
      topCount > 0 ? formatNumber(topCount, locale) : 'X';
    const countLabel =
      topCount > 0
        ? topCount === 1
          ? diurnalMsg.individualsSingular.replace(/^1\s+/, '')
          : diurnalMsg.individualsPlural.replace(/^\{count\}\s+/, '')
        : diurnalMsg.presenceRecordLabel;
    const badgeLabel =
      tiedSp.length > 1
        ? formatTemplate(cardMsg.topSpeciesTiedBadgeTemplate, {
            count: tiedSp.length
          })
        : cardMsg.topSpeciesBadge;

    spotlight = {
      badgeLabel,
      commonNamesLine,
      scientificNamesLine,
      countValue,
      countLabel,
      sticker
    };
  }

  const timeHeading = dateLabel
    ? formatTemplate(cardMsg.unitLabelTemplate, { date: dateLabel })
    : cardMsg.unitLabelTemplate.replace(/\s*·\s*\{date\}\s*$/, '');
  const locationBadgeLabel = isEarly
    ? messages.storyCards.early_birder.dawnLocationBadge
    : messages.storyCards.night_owl.nocturnalLocationBadge;

  return {
    archetype: 'diurnal_extreme',
    cardId,
    diurnalTheme: isEarly ? 'dawn' : 'night',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot(cardId),
    eyebrow: null,
    title: cardMsg.title,
    timeHeading,
    clockLabel,
    dateLabel,
    summaryLine,
    spotlight,
    location: {
      badgeLabel: locationBadgeLabel,
      hotspotName,
      regionLine,
      flagEmoji
    }
  };
}

function buildEarlyBirderCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildDiurnalExtremeCard(safe, locale, 'early_birder');
}

function buildNightOwlCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildDiurnalExtremeCard(safe, locale, 'night_owl');
}

// ---------------------------------------------------------------------------
// Group 3 — Ecological Extremes, Rankings & Geographic Footprint Builders
// ---------------------------------------------------------------------------

function resolveStrictSpeciesSticker(species: {
  speciesBinomial: string;
  resolvedScientificName: string;
  ebirdId: string;
  commonName: string;
}): StickerResolution | undefined {
  const byResolved = resolveBirdSticker(
    species.resolvedScientificName,
    '',
    null,
    species.ebirdId
  );
  if (byResolved.matchLevel === 'species') {
    return { ...byResolved, commonName: species.commonName };
  }
  const byOriginal = resolveBirdSticker(
    species.speciesBinomial,
    '',
    null,
    species.ebirdId
  );
  return byOriginal.matchLevel === 'species'
    ? { ...byOriginal, commonName: species.commonName }
    : undefined;
}

function buildEcologicalSpeciesMetaLine(
  species: EcologicalSpeciesItem,
  locale: SupportedLocale
): string | null {
  const dateLabel = formatMonthDayLabel(
    species.firstObservedMonth ?? null,
    species.firstObservedDayOfMonth ?? null,
    locale
  );
  const geoLine = buildPrivacySafeGeoLine(
    {
      locationName: species.locationName,
      county: species.county,
      stateProvince: species.stateProvince,
      countryCode: species.countryCode,
      countryName: species.countryName
    },
    locale
  );
  const combined = [dateLabel, geoLine].filter(Boolean).join(' · ');
  return combined || null;
}

function buildMassExtremeCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale,
  cardId: 'tiny_wonder' | 'the_giant'
): WrappedDeckCardDraft | null {
  const metric = safe.ecologicalInsights;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const extreme =
    cardId === 'tiny_wonder' ? metric.value.tinyWonder : metric.value.giant;
  if (!extreme || !Number.isFinite(extreme.massG) || extreme.massG <= 0) {
    return null;
  }
  const winner = extreme.species[0];
  if (!winner) {
    return null;
  }

  const messages = getMessages(locale).wrappedCards;
  const isTiny = cardId === 'tiny_wonder';
  const rawNumeric = isTiny
    ? Number(extreme.massG.toFixed(1))
    : Number((extreme.massG / 1000).toFixed(1));
  const heroValue = formatNumber(rawNumeric, locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1
  });
  const heroUnit = isTiny
    ? messages.tiny_wonder.unitGrams
    : messages.the_giant.unitKilograms;
  const title = isTiny ? messages.tiny_wonder.title : messages.the_giant.title;

  return {
    archetype: 'species_spotlight',
    cardId,
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot(cardId),
    eyebrow: null,
    title,
    heroValue,
    heroUnit,
    speciesCommonName: winner.commonName,
    speciesScientificName: winner.resolvedScientificName || winner.speciesBinomial,
    isTiedLeader: false,
    metaLine: buildEcologicalSpeciesMetaLine(winner, locale),
    sticker: resolveStrictSpeciesSticker(winner)
  };
}

function buildTinyWonderCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildMassExtremeCard(safe, locale, 'tiny_wonder');
}

function buildTheGiantCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildMassExtremeCard(safe, locale, 'the_giant');
}

function buildEveryBirdCountedCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.topBirdsByIndividuals;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const mostSeen = metric.value.mostSeenBird;
  if (
    !mostSeen ||
    !Number.isFinite(mostSeen.quantifiedIndividualsSum) ||
    mostSeen.quantifiedIndividualsSum <= 0
  ) {
    return null;
  }

  const tiedList =
    metric.value.tiedMostSeenBirds.length > 0
      ? metric.value.tiedMostSeenBirds
      : [mostSeen];
  const isTied = tiedList.length > 1;
  const messages = getMessages(locale);
  const wrappedMsg = messages.wrappedCards.every_bird_counted;

  return {
    archetype: 'species_spotlight',
    cardId: 'every_bird_counted',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('every_bird_counted'),
    eyebrow: null,
    title: wrappedMsg.title,
    heroValue: formatNumber(mostSeen.quantifiedIndividualsSum, locale, {
      maximumFractionDigits: 0
    }),
    heroUnit: wrappedMsg.unitLabel,
    speciesCommonName: tiedList.map((s) => s.commonName).join(' · '),
    speciesScientificName: tiedList.map((s) => s.speciesBinomial).join(' · '),
    isTiedLeader: isTied,
    metaLine: null,
    sticker: resolveBirdSticker(
      mostSeen.speciesBinomial,
      mostSeen.commonName,
      mostSeen.family
    )
  };
}

function parseWrappedFamilyDisplay(
  rawFamily: string,
  familyResolver: IFamilyNameResolver | undefined,
  preference: SpeciesNamePreference,
  locale: SupportedLocale,
  fallbackGroupLabel: string
): { shortName: string; groupDescription: string } {
  const match = rawFamily.match(/^([^(]+)(?:\(([^)]+)\))?/);
  const sciCandidate = match && match[1] ? match[1].trim() : rawFamily.trim();
  const rawEnglishGroup = match && match[2] ? match[2].trim() : '';

  if (familyResolver) {
    if (preference === 'scientific') {
      return {
        shortName: sciCandidate,
        groupDescription:
          locale === 'es-419' ? 'Familia taxonómica' : 'Taxonomic Family'
      };
    }

    const resolved = familyResolver.resolveFamilyName(sciCandidate, preference);
    if (resolved && resolved.toLowerCase() !== sciCandidate.toLowerCase()) {
      return {
        shortName: resolved,
        groupDescription: sciCandidate
      };
    }
    return {
      shortName: sciCandidate,
      groupDescription: rawEnglishGroup || fallbackGroupLabel
    };
  }

  return {
    shortName: rawEnglishGroup || sciCandidate,
    groupDescription: rawEnglishGroup ? sciCandidate : fallbackGroupLabel
  };
}

function buildFamilyDiversityCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale,
  context?: WrappedCardBuilderContext
): WrappedDeckCardDraft | null {
  const metric = safe.taxonomicDiversity;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const div = metric.value;
  if (
    !Number.isFinite(div.uniqueFamiliesCount) ||
    div.uniqueFamiliesCount <= 0 ||
    div.topFamilies.length === 0
  ) {
    return null;
  }

  const msg = getMessages(locale).storyCards.family_diversity;
  const familyResolver =
    context?.familyNameResolver ?? getTaxonomyResolversSync().familyResolver;
  const preference = context?.speciesNamePreference ?? 'en';

  let currentRank = 1;
  const items: WrappedRankedListItem[] = div.topFamilies
    .slice(0, 3)
    .map((f, idx, arr) => {
      const prev = idx > 0 ? (arr[idx - 1] ?? null) : null;
      const isTiedWithPrevious =
        prev !== null && prev.speciesCount === f.speciesCount;
      if (idx > 0 && !isTiedWithPrevious) {
        currentRank = idx + 1;
      }
      const parsed = parseWrappedFamilyDisplay(
        f.family,
        familyResolver,
        preference,
        locale,
        msg.fallbackFamilyGroup
      );
      const spWord =
        f.speciesCount === 1 ? msg.speciesSingular : msg.speciesPlural;
      const chkWord =
        f.checklistsCount === 1 ? msg.checklistSingular : msg.checklistPlural;

      return {
        rank: currentRank,
        isTiedWithPrevious,
        primaryLabel: parsed.shortName,
        secondaryLabel: parsed.groupDescription,
        metricBadge: formatTemplate(msg.speciesBadgeTemplate, {
          count: formatNumber(f.speciesCount, locale),
          speciesLabel: spWord
        }),
        subMetricBadge: formatTemplate(msg.checklistsBadgeTemplate, {
          count: formatNumber(f.checklistsCount, locale),
          checklistsLabel: chkWord
        })
      };
    });

  const heroValue = formatNumber(div.uniqueFamiliesCount, locale);

  return {
    archetype: 'ranked_list',
    cardId: 'family_diversity',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('family_diversity'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    heroValue,
    heroUnitLabel: msg.unitLabel,
    isTiedLeader: div.tiedTopFamilies.length > 1,
    listAriaLabel: msg.listAriaLabel,
    items
  };
}

function buildTopThreeFrequentCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.topBirdsByChecklists;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const topChk = metric.value;
  if (
    topChk.rankings.length === 0 ||
    !topChk.rankings[0] ||
    topChk.rankings[0].checklistsCount <= 0
  ) {
    return null;
  }

  const messages = getMessages(locale);
  const legacyMsg = messages.storyCards.top_three_frequent;
  const wrappedMsg = messages.wrappedCards.top_three_frequent;
  const topSpecies = topChk.rankings.slice(0, 3);

  let currentRank = 1;
  const items: WrappedRankedListItem[] = topSpecies.map((item, idx) => {
    const prev = idx > 0 ? (topSpecies[idx - 1] ?? null) : null;
    const isTiedWithPrevious =
      prev !== null && prev.checklistsCount === item.checklistsCount;
    if (idx > 0 && !isTiedWithPrevious) {
      currentRank = idx + 1;
    }
    const chkWord =
      item.checklistsCount === 1
        ? legacyMsg.checklistSingular
        : legacyMsg.checklistPlural;

    return {
      rank: currentRank,
      isTiedWithPrevious,
      primaryLabel: item.commonName,
      secondaryLabel: item.speciesBinomial,
      metricBadge: formatTemplate(legacyMsg.checklistsBadgeTemplate, {
        count: formatNumber(item.checklistsCount, locale),
        checklistsLabel: chkWord
      }),
      subMetricBadge: formatTemplate(legacyMsg.percentOfListsTemplate, {
        pct: item.checklistFrequencyPct.toFixed(1)
      }),
      sticker: resolveBirdSticker(
        item.speciesBinomial,
        item.commonName,
        item.family
      )
    };
  });

  return {
    archetype: 'ranked_list',
    cardId: 'top_three_frequent',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('top_three_frequent'),
    eyebrow: legacyMsg.eyebrow,
    title: wrappedMsg.title,
    heroValue: null,
    heroUnitLabel: null,
    isTiedLeader: topChk.tiedBirdsOfTheYear.length > 1,
    listAriaLabel: legacyMsg.listAriaLabel,
    items
  };
}

function buildWhereYouLookedUpCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const locMetric = safe.geographicSummary.locations;
  if (!isCalculableStatus(locMetric.status) || !locMetric.value) {
    return null;
  }
  const locVal = locMetric.value;
  if (!Number.isFinite(locVal.uniqueLocationsCount) || locVal.uniqueLocationsCount <= 0) {
    return null;
  }

  const stVal = safe.geographicSummary.statesProvinces.value;
  const countryVal = safe.geographicSummary.countries.value;
  const regionsCount = stVal?.uniqueStatesProvincesCount ?? 0;
  const countriesCount = countryVal?.uniqueCountriesCount ?? 0;
  const countriesList = countryVal?.countries ?? [];

  const countriesBySpecies = [...countriesList].sort((a, b) => {
    if (b.uniqueSpeciesCount !== a.uniqueSpeciesCount) {
      return b.uniqueSpeciesCount - a.uniqueSpeciesCount;
    }
    if (b.checklistsCount !== a.checklistsCount) {
      return b.checklistsCount - a.checklistsCount;
    }
    if (b.lifersCount !== a.lifersCount) {
      return b.lifersCount - a.lifersCount;
    }
    return a.countryCode.localeCompare(b.countryCode);
  });

  const visitedCountryCodes = countriesBySpecies.map((c) => c.countryCode);
  const topThreeCountries = countriesBySpecies.slice(0, 3);
  const topCountryCodes = topThreeCountries.map((c) => c.countryCode);

  const msg = getMessages(locale).storyCards.where_you_looked_up;
  let currentRank = 1;
  const countries: WrappedCountryRankItem[] = topThreeCountries.map(
    (c, idx, arr) => {
      const prev = idx > 0 ? (arr[idx - 1] ?? null) : null;
      const isTiedWithPrevious =
        prev !== null && prev.uniqueSpeciesCount === c.uniqueSpeciesCount;
      if (idx > 0 && !isTiedWithPrevious) {
        currentRank = idx + 1;
      }
      const chkWord =
        c.checklistsCount === 1 ? msg.checklistSingular : msg.checklistPlural;
      const liferWord =
        c.lifersCount === 1 ? msg.liferSingular : msg.liferPlural;

      return {
        rank: currentRank,
        isTiedWithPrevious,
        countryCode: c.countryCode,
        flagEmoji: getCountryFlagEmoji(c.countryCode),
        countryName:
          formatCountryName(c.countryCode, c.countryName, locale) ??
          c.countryName,
        checklistsBadge: formatTemplate(msg.checklistsBadgeTemplate, {
          count: formatNumber(c.checklistsCount, locale),
          checklistsLabel: chkWord
        }),
        speciesBadge: formatTemplate(msg.speciesBadgeTemplate, {
          count: formatNumber(c.uniqueSpeciesCount, locale)
        }),
        lifersBadge: formatTemplate(msg.lifersBadgeTemplate, {
          count: formatNumber(c.lifersCount, locale),
          lifersLabel: liferWord
        })
      };
    }
  );

  const locWord =
    locVal.uniqueLocationsCount === 1
      ? msg.locationSingular
      : msg.locationPlural;
  const regWord =
    regionsCount === 1 ? msg.regionSingular : msg.regionPlural;
  const countryWord =
    countriesCount === 1 ? msg.countrySingular : msg.countryPlural;

  const unitLabel =
    countriesCount > 0
      ? formatTemplate(msg.unitLabelFullTemplate, {
          regionsCount: formatNumber(regionsCount, locale),
          regionsLabel: regWord,
          countriesCount: formatNumber(countriesCount, locale),
          countriesLabel: countryWord
        })
      : formatTemplate(msg.unitLabelFallbackTemplate, {
          year: safe.targetYear
        });

  return {
    archetype: 'world_map_footprint',
    cardId: 'where_you_looked_up',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('where_you_looked_up'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    heroValue: `${formatNumber(locVal.uniqueLocationsCount, locale)} ${locWord}`,
    unitLabel,
    mapAriaLabel: msg.mapAriaLabel,
    listAriaLabel: msg.listAriaLabel,
    visitedCountryCodes,
    topCountryCodes,
    countries
  };
}

function buildFavoritePatchCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const locMetric = safe.geographicSummary.locations;
  if (!isCalculableStatus(locMetric.status) || !locMetric.value) {
    return null;
  }
  const patch = locMetric.value.mostVisitedLocation;
  if (!patch || !Number.isFinite(patch.checklistsCount) || patch.checklistsCount <= 0) {
    return null;
  }

  const msg = getMessages(locale).storyCards.favorite_patch;
  const locationBlock = resolveNonDuplicatingLocationBlock(
    {
      locationName: patch.locationName,
      county: patch.county,
      stateProvinceCode: patch.stateProvinceCode,
      countryCode: patch.countryCode,
      countryName: patch.countryName
    },
    msg.fallbackPatchName,
    locale
  )!;
  const { flagEmoji, hotspotName, regionLine } = locationBlock;

  const hasVisitDates =
    patch.firstVisitMonth !== null && patch.lastVisitMonth !== null;
  const visitRangeLabel = hasVisitDates
    ? formatDateRange(
        patch.firstVisitMonth,
        patch.firstVisitDayOfMonth,
        patch.lastVisitMonth,
        patch.lastVisitDayOfMonth,
        locale
      )
    : null;

  const visitCount =
    patch.visitDaysCount > 0 ? patch.visitDaysCount : patch.checklistsCount;
  const primaryLabel =
    visitCount === 1
      ? locale === 'es-419'
        ? 'Visita Total'
        : 'Total Visit'
      : msg.primaryBadgeLabel;
  const secondaryLabel =
    patch.checklistsCount === 1
      ? locale === 'es-419'
        ? 'Lista'
        : 'Checklist'
      : msg.secondaryBadgeLabel;

  const topSp = patch.topSpecies;
  const topSpecies = topSp
    ? {
        badge: msg.mostFrequentSpeciesBadge,
        commonName: topSp.commonName,
        scientificName: topSp.speciesBinomial,
        sticker: resolveBirdSticker(
          topSp.speciesBinomial,
          topSp.commonName,
          topSp.family
        )
      }
    : undefined;

  return {
    archetype: 'location_spotlight',
    cardId: 'favorite_patch',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('favorite_patch'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    isTiedLeader: locMetric.value.tiedMostVisitedLocations.length > 1,
    location: {
      hotspotName,
      regionLine,
      flagEmoji
    },
    visitRangeLabel,
    primaryStat: {
      value: formatNumber(visitCount, locale),
      label: primaryLabel
    },
    secondaryStat: {
      value: formatNumber(patch.checklistsCount, locale),
      label: secondaryLabel
    },
    topSpecies
  };
}

// ---------------------------------------------------------------------------
// Groups 4 & 5 — Lifers, Flock, Bookends, Hotspot, Daily Records & Persona
// ---------------------------------------------------------------------------

function buildPrivacySafeGeoLine(
  geo: {
    locationName?: string | null;
    county?: string | null;
    stateProvince?: string | null;
    countryCode?: string | null;
    countryName?: string | null;
  },
  locale: SupportedLocale
): string | null {
  const explicitLocation = geo.locationName?.trim() || null;
  const regionDisplay = geo.stateProvince
    ? formatIsoRegionDisplay(geo.stateProvince)
    : null;
  const flag = getCountryFlagEmoji(geo.countryCode ?? null);
  const localizedCountry = formatCountryName(
    geo.countryCode,
    geo.countryName,
    locale
  );
  const countryLabel = localizedCountry
    ? `${flag ? `${flag} ` : ''}${localizedCountry}`.trim()
    : null;

  const parts: string[] = [];
  if (explicitLocation) parts.push(explicitLocation);
  if (geo.county && !parts.includes(geo.county)) {
    parts.push(geo.county);
  }
  if (regionDisplay && !parts.includes(regionDisplay)) {
    parts.push(regionDisplay);
  }
  if (countryLabel && !parts.includes(countryLabel)) {
    parts.push(countryLabel);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

function resolveNonDuplicatingLocationBlock(
  geo: {
    locationName?: string | null;
    county?: string | null;
    stateProvinceCode?: string | null;
    countryCode?: string | null;
    countryName?: string | null;
  },
  fallbackName: string | null,
  locale: SupportedLocale
): {
  readonly hotspotName: string;
  readonly regionLine: string | null;
  readonly flagEmoji: string;
} | null {
  const regionDisplay = geo.stateProvinceCode
    ? formatIsoRegionDisplay(geo.stateProvinceCode)
    : null;
  const flagEmoji = getCountryFlagEmoji(geo.countryCode ?? null);
  const explicitLocation = geo.locationName?.trim() || null;
  const localizedCountry = formatCountryName(
    geo.countryCode,
    geo.countryName,
    locale
  );
  const hotspotName =
    explicitLocation || regionDisplay || localizedCountry || fallbackName;
  if (!hotspotName) {
    return null;
  }

  const hasExplicitLocation = Boolean(explicitLocation);
  const regionParts = [
    geo.county,
    hasExplicitLocation || hotspotName !== regionDisplay ? regionDisplay : null,
    hasExplicitLocation || hotspotName !== localizedCountry
      ? localizedCountry
      : null
  ].filter(Boolean) as string[];
  const regionLine = regionParts.length > 0 ? regionParts.join(' · ') : null;

  return {
    hotspotName,
    regionLine,
    flagEmoji
  };
}

function buildLiferMilestoneCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale,
  cardId: 'first_lifer' | 'last_lifer'
): WrappedDeckCardDraft | null {
  const metric = safe.personalDiscoveries;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const disc = metric.value;
  if (disc.newSpeciesCount < 1) {
    return null;
  }
  // Decision D3: if only 1 lifer exists, show first_lifer and hide last_lifer.
  if (cardId === 'last_lifer' && disc.newSpeciesCount < 2) {
    return null;
  }

  const item: PersonalDiscoveryItem | null =
    cardId === 'first_lifer' ? disc.firstLifer : disc.lastLifer;
  if (!item) {
    return null;
  }

  const wrappedMsg = getMessages(locale).wrappedCards;
  const dateLabel =
    formatMonthDayLabel(
      item.firstObservedMonth,
      item.firstObservedDayOfMonth,
      locale
    ) ?? '';
  const geoLine = buildPrivacySafeGeoLine(
    {
      locationName: item.locationName,
      county: item.county,
      stateProvince: item.stateProvince,
      countryCode: item.countryCode,
      countryName: item.countryName
    },
    locale
  );

  const isTied =
    cardId === 'first_lifer'
      ? disc.firstLifers.length > 1
      : disc.lastLifers.length > 1;

  return {
    archetype: 'species_spotlight',
    cardId,
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot(cardId),
    eyebrow: null,
    title:
      cardId === 'first_lifer'
        ? wrappedMsg.first_lifer.title
        : wrappedMsg.last_lifer.title,
    heroValue: dateLabel,
    heroUnit: '',
    heroStyle: 'date',
    speciesCommonName: item.commonName,
    speciesScientificName: item.speciesBinomial,
    isTiedLeader: isTied,
    metaLine: geoLine,
    sticker: resolveBirdSticker(
      item.speciesBinomial,
      item.commonName,
      item.family
    )
  };
}

function buildFirstLiferCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildLiferMilestoneCard(safe, locale, 'first_lifer');
}

function buildLastLiferCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildLiferMilestoneCard(safe, locale, 'last_lifer');
}

function buildBiggestFlockCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.topSingleFlockRecords;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const flock = metric.value.records[0];
  // Decision D6: maintain >= 2 threshold for biggest_flock.
  if (
    !flock ||
    !Number.isFinite(flock.maxIndividualCountInSingleObservation) ||
    flock.maxIndividualCountInSingleObservation < 2
  ) {
    return null;
  }

  const tiedFlocks =
    metric.value.tiedBiggestFlocks.length > 0
      ? metric.value.tiedBiggestFlocks
      : [flock];
  const isTied = tiedFlocks.length > 1;
  const msg = getMessages(locale).storyCards.biggest_flock;

  const dateLabel = formatMonthDayLabel(flock.month, flock.dayOfMonth, locale);
  const geoLine = buildPrivacySafeGeoLine(
    {
      locationName: flock.locationName,
      county: flock.county,
      stateProvince: flock.stateProvince,
      countryCode: flock.countryCode,
      countryName: flock.countryName
    },
    locale
  );
  const metaLine = [dateLabel, geoLine].filter(Boolean).join(' · ') || null;

  return {
    archetype: 'species_spotlight',
    cardId: 'biggest_flock',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('biggest_flock'),
    eyebrow: null,
    title: msg.title,
    heroValue: formatNumber(
      flock.maxIndividualCountInSingleObservation,
      locale,
      { maximumFractionDigits: 0 }
    ),
    heroUnit: msg.unitLabelIndividuals,
    speciesCommonName: tiedFlocks.map((f) => f.commonName).join(' · '),
    speciesScientificName: tiedFlocks.map((f) => f.speciesBinomial).join(' · '),
    isTiedLeader: isTied,
    metaLine,
    sticker: resolveBirdSticker(
      flock.speciesBinomial,
      flock.commonName,
      flock.family
    )
  };
}

function buildYearBookendBirdCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale,
  cardId: 'first_bird_of_year' | 'last_bird_of_year'
): WrappedDeckCardDraft | null {
  const metric = safe.taxonomicDiversity;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const div = metric.value;
  // Decision D4: if there is only 1 countable observation in the year, show first_bird_of_year and hide last_bird_of_year.
  if (
    cardId === 'last_bird_of_year' &&
    div.hasDistinctFirstAndLastObservation !== true
  ) {
    return null;
  }

  const obs: YearObservationPoint | null =
    (cardId === 'first_bird_of_year'
      ? div.firstObservation
      : div.lastObservation) ?? null;
  if (!obs) {
    return null;
  }

  const wrappedMsg = getMessages(locale).wrappedCards;
  const bookendMsg = wrappedMsg.first_bird_of_year;

  let heroValue = '';
  let heroUnit = '';
  if (
    obs.countKind === 'numeric' &&
    obs.countNumeric !== null &&
    obs.countNumeric !== undefined &&
    Number.isFinite(obs.countNumeric) &&
    obs.countNumeric > 0
  ) {
    heroValue = formatNumber(obs.countNumeric, locale, {
      maximumFractionDigits: 0
    });
    heroUnit =
      obs.countNumeric === 1
        ? bookendMsg.individualSingular
        : bookendMsg.individualPlural;
  } else if (obs.countKind === 'presence_x') {
    heroValue = 'X';
    heroUnit = bookendMsg.presenceRecordLabel;
  }

  const dateLabel = formatMonthDayLabel(obs.month, obs.dayOfMonth, locale);
  const geoLine = buildPrivacySafeGeoLine(
    {
      locationName: obs.locationName,
      county: obs.county,
      stateProvince: obs.stateProvince,
      countryCode: obs.countryCode,
      countryName: obs.countryName
    },
    locale
  );
  const metaLine = [dateLabel, geoLine].filter(Boolean).join(' · ') || null;

  return {
    archetype: 'species_spotlight',
    cardId,
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot(cardId),
    eyebrow: null,
    title:
      cardId === 'first_bird_of_year'
        ? bookendMsg.title
        : wrappedMsg.last_bird_of_year.title,
    heroValue,
    heroUnit,
    speciesCommonName: obs.commonName,
    speciesScientificName: obs.speciesBinomial,
    isTiedLeader: false,
    metaLine,
    sticker: resolveBirdSticker(obs.speciesBinomial, obs.commonName, obs.family)
  };
}

function buildFirstBirdOfYearCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildYearBookendBirdCard(safe, locale, 'first_bird_of_year');
}

function buildLastBirdOfYearCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  return buildYearBookendBirdCard(safe, locale, 'last_bird_of_year');
}

function buildRichestHotspotCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const locMetric = safe.geographicSummary.locations;
  if (!isCalculableStatus(locMetric.status) || !locMetric.value) {
    return null;
  }
  const hotspot = locMetric.value.mostDiverseLocation;
  if (
    !hotspot ||
    !Number.isFinite(hotspot.uniqueSpeciesCount) ||
    hotspot.uniqueSpeciesCount <= 0
  ) {
    return null;
  }

  const msg = getMessages(locale).storyCards.richest_hotspot;
  const location = resolveNonDuplicatingLocationBlock(
    {
      locationName: hotspot.locationName,
      county: hotspot.county,
      stateProvinceCode: hotspot.stateProvinceCode,
      countryCode: hotspot.countryCode,
      countryName: hotspot.countryName
    },
    msg.fallbackHotspotName,
    locale
  )!;

  const hasVisitDates =
    hotspot.firstVisitMonth !== null && hotspot.lastVisitMonth !== null;
  const visitRangeLabel = hasVisitDates
    ? formatDateRange(
        hotspot.firstVisitMonth,
        hotspot.firstVisitDayOfMonth,
        hotspot.lastVisitMonth,
        hotspot.lastVisitDayOfMonth,
        locale
      )
    : null;

  const topSpecies: WrappedHotspotSpeciesItem[] = hotspot.topThreeSpecies
    .slice(0, 3)
    .map((sp, idx) => ({
      rank: idx + 1,
      commonName: sp.commonName,
      scientificName: sp.speciesBinomial,
      sticker: resolveBirdSticker(sp.speciesBinomial, sp.commonName, sp.family)
    }));

  return {
    archetype: 'hotspot_spotlight',
    cardId: 'richest_hotspot',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('richest_hotspot'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    isTiedLeader: locMetric.value.tiedMostDiverseLocations.length > 1,
    speciesCountValue: formatNumber(hotspot.uniqueSpeciesCount, locale, {
      maximumFractionDigits: 0
    }),
    speciesCountLabel: msg.primaryBadgeLabel,
    location,
    visitRangeLabel,
    topSpecies
  };
}

function buildMostProductiveDayCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.dailyRecords;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const prodDay = metric.value.mostProductiveDayByIndividuals;
  // Decision D6: maintain >= 2 threshold for most_productive_day.
  if (
    !prodDay ||
    !Number.isFinite(prodDay.quantifiedIndividualsSum) ||
    prodDay.quantifiedIndividualsSum < 2
  ) {
    return null;
  }

  const messages = getMessages(locale);
  const legacyMsg = messages.storyCards.most_productive_day;
  const bookendMsg = messages.wrappedCards.first_bird_of_year;
  const tiedDays = metric.value.tiedMostProductiveDaysByIndividuals;
  const isTied = tiedDays.length > 1;

  const dateStr = formatMonthDayLabel(prodDay.month, prodDay.dayOfMonth, locale) ?? '';
  const individualsCountStr = formatNumber(prodDay.quantifiedIndividualsSum, locale, {
    maximumFractionDigits: 0
  });
  const individualsUnitLabel =
    prodDay.quantifiedIndividualsSum === 1
      ? bookendMsg.individualSingular
      : bookendMsg.individualPlural;
  const chkWord =
    prodDay.checklistsCount === 1
      ? legacyMsg.checklistSingular
      : legacyMsg.checklistPlural;
  const speciesWord =
    prodDay.uniqueSpeciesCount === 1
      ? messages.storyCards.family_diversity.speciesSingular
      : messages.storyCards.family_diversity.speciesPlural;
  const speciesCountStr = formatNumber(prodDay.uniqueSpeciesCount, locale, {
    maximumFractionDigits: 0
  });
  const checklistsCountStr = formatNumber(prodDay.checklistsCount, locale, {
    maximumFractionDigits: 0
  });
  const baselineNote =
    locale === 'es-419'
      ? `${speciesCountStr} ${speciesWord} en ${checklistsCountStr} ${chkWord}`
      : `${speciesCountStr} ${speciesWord} across ${checklistsCountStr} ${chkWord}`;

  const geoLine = buildPrivacySafeGeoLine(
    {
      locationName: prodDay.primaryLocationName,
      county: prodDay.county,
      stateProvince:
        prodDay.stateProvinceCode ?? prodDay.stateProvinceCodes[0] ?? null,
      countryCode: prodDay.countryCode,
      countryName: prodDay.countryName
    },
    locale
  );
  const metaLine = [dateStr, geoLine].filter(Boolean).join(' · ') || null;

  const location =
    resolveNonDuplicatingLocationBlock(
      {
        locationName: prodDay.primaryLocationName,
        county: prodDay.county,
        stateProvinceCode:
          prodDay.stateProvinceCode ?? prodDay.stateProvinceCodes[0] ?? null,
        countryCode: prodDay.countryCode,
        countryName: prodDay.countryName
      },
      legacyMsg.fallbackLocationName,
      locale
    ) ?? undefined;

  return {
    archetype: 'daily_record',
    cardId: 'most_productive_day',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('most_productive_day'),
    eyebrow: legacyMsg.eyebrow,
    title: '',
    isTiedLeader: isTied,
    heroValue: individualsCountStr,
    dateLabel: individualsUnitLabel,
    baselineNote,
    metaLine,
    stats: [],
    location
  };
}

function buildPeakSpeciesDayCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.dailyRecords;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  const bigDay = metric.value.bigDayBySpecies;
  // Decision D6: maintain >= 2 threshold for peak_species_day.
  if (
    !bigDay ||
    !Number.isFinite(bigDay.uniqueSpeciesCount) ||
    bigDay.uniqueSpeciesCount < 2
  ) {
    return null;
  }

  const msg = getMessages(locale).storyCards.peak_species_day;
  const tiedDays = metric.value.tiedBigDaysBySpecies;
  const isTied = tiedDays.length > 1;

  const dateLabelRaw = isTied
    ? tiedDays
        .slice(0, 3)
        .map((d) => formatMonthDayLabel(d.month, d.dayOfMonth, locale))
        .filter(Boolean)
        .join(', ')
    : (formatMonthDayLabel(bigDay.month, bigDay.dayOfMonth, locale) ?? '');
  const dateLabel = dateLabelRaw
    ? formatTemplate(msg.unitLabelTemplate, { date: dateLabelRaw })
    : '';

  const topSp = bigDay.topSpeciesByIndividualsOnDay;
  const tiedSpOnDay =
    bigDay.tiedTopSpeciesByIndividualsOnDay.length > 0
      ? bigDay.tiedTopSpeciesByIndividualsOnDay
      : topSp
        ? [topSp]
        : [];
  const topSpecies = topSp
    ? {
        badge:
          tiedSpOnDay.length > 1
            ? formatTemplate(msg.mostAbundantDayTiedBadgeTemplate, {
                count: tiedSpOnDay.length
              })
            : msg.mostAbundantDayBadge,
        commonNamesLine: tiedSpOnDay.map((s) => s.commonName).join(' · '),
        scientificNamesLine: tiedSpOnDay
          .map((s) => s.speciesBinomial)
          .join(' · '),
        metricValue:
          topSp.quantifiedIndividualsSum > 0
            ? formatNumber(topSp.quantifiedIndividualsSum, locale)
            : formatTemplate(msg.presenceListsTemplate, {
                count: topSp.checklistsCountOnDay
              }),
        metricLabel:
          topSp.quantifiedIndividualsSum > 0
            ? msg.individualsMetricLabel
            : msg.presenceRecordsMetricLabel,
        sticker: resolveBirdSticker(
          topSp.speciesBinomial,
          topSp.commonName,
          topSp.family
        )
      }
    : undefined;

  const location =
    resolveNonDuplicatingLocationBlock(
      {
        locationName: bigDay.primaryLocationName,
        county: bigDay.county,
        stateProvinceCode:
          bigDay.stateProvinceCode ?? bigDay.stateProvinceCodes[0] ?? null,
        countryCode: bigDay.countryCode,
        countryName: bigDay.countryName
      },
      null,
      locale
    ) ?? undefined;

  return {
    archetype: 'daily_record',
    cardId: 'peak_species_day',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('peak_species_day'),
    eyebrow: msg.eyebrow,
    title: msg.title,
    isTiedLeader: isTied,
    heroValue: formatTemplate(msg.heroValueTemplate, {
      count: formatNumber(bigDay.uniqueSpeciesCount, locale, {
        maximumFractionDigits: 0
      })
    }),
    dateLabel,
    stats: [],
    topSpecies,
    location
  };
}

function resolveWrappedBirdingPersona(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): {
  readonly personalityId: BirdingPersonalityId;
  readonly personaTitle: string;
  readonly archetypeSubtitle: string;
  readonly tagline: string;
  readonly narrative: string;
} {
  const p = getMessages(locale).personalities.archetypes;
  const totalChecklists = safe.totalChecklists.value?.totalChecklists ?? 0;
  const totalSpecies =
    safe.taxonomicDiversity.value?.totalCountableSpecies ?? 0;
  const activeDays = safe.activeDaysAndStreak.value?.activeDaysCount ?? 0;
  const activeDaysPct = safe.activeDaysAndStreak.value?.activeDaysPct ?? 0;
  const longestStreak = safe.activeDaysAndStreak.value?.longestStreakDays ?? 0;
  const uniqueLocations =
    safe.geographicSummary.locations.value?.uniqueLocationsCount ?? 0;
  const uniqueRegions =
    safe.geographicSummary.statesProvinces.value?.uniqueStatesProvincesCount ??
    0;
  const uniqueCountries =
    safe.geographicSummary.countries.value?.uniqueCountriesCount ?? 0;
  const mostVisitedLoc =
    safe.geographicSummary.locations.value?.mostVisitedLocation ?? null;
  const mostVisitedCount = mostVisitedLoc?.checklistsCount ?? 0;
  const topPatchSharePct =
    totalChecklists > 0 ? (mostVisitedCount / totalChecklists) * 100 : 0;

  const liferVal = safe.personalDiscoveries.value;
  const isBaselineYear = liferVal?.isBaselineFirstYearInExport ?? true;
  const newLifers = !isBaselineYear && liferVal ? liferVal.newSpeciesCount : 0;
  const liferSharePct =
    totalSpecies > 0 ? (newLifers / totalSpecies) * 100 : 0;

  const diurn = safe.diurnalRhythm.value;
  const earlyBlockPct =
    diurn?.dayBlocks.find((b) => b.blockId === 'early_morning')
      ?.percentageOfTimedChecklists ?? 0;
  const nightBlockPct =
    diurn?.dayBlocks.find((b) => b.blockId === 'night')
      ?.percentageOfTimedChecklists ?? 0;
  const extremeWindowSharePct = earlyBlockPct + nightBlockPct;
  const hasExtremeClock =
    (diurn?.earliestChecklistStartMinutes ?? 720) <= 375 ||
    (diurn?.latestChecklistStartMinutes ?? 720) >= 1260;

  const clampScore = (val: number): number =>
    Math.min(100, Math.max(0, Math.round(val * 10) / 10));

  const horizonScore =
    uniqueCountries >= 2 || uniqueRegions >= 4 || uniqueLocations >= 20
      ? clampScore(
          Math.min(40, (uniqueCountries / 4) * 40) +
            Math.min(35, (uniqueRegions / 12) * 35) +
            Math.min(25, (uniqueLocations / 50) * 25)
        )
      : 0;

  const pioneerScore =
    !isBaselineYear && newLifers >= 10 && liferSharePct >= 20
      ? clampScore(
          Math.min(55, (newLifers / 120) * 55) +
            Math.min(45, (liferSharePct / 65) * 45)
        )
      : 0;

  const guardianScore =
    mostVisitedCount >= 5 && topPatchSharePct >= 30
      ? clampScore(
          Math.min(60, (topPatchSharePct / 60) * 60) +
            Math.min(40, (mostVisitedCount / 40) * 40)
        )
      : 0;

  const streakerScore =
    longestStreak >= 5 || activeDaysPct >= 25
      ? clampScore(
          Math.min(55, (longestStreak / 14) * 55) +
            Math.min(45, (activeDaysPct / 40) * 45)
        )
      : 0;

  const sentinelScore =
    (diurn?.timedChecklistsCount ?? 0) >= 5 &&
    (extremeWindowSharePct >= 35 || hasExtremeClock)
      ? clampScore(
          Math.min(65, (extremeWindowSharePct / 55) * 65) +
            (hasExtremeClock ? 35 : 0)
        )
      : 0;

  const mindfulScore = clampScore(
    45 +
      Math.min(25, (totalSpecies / 150) * 25) +
      Math.min(20, (totalChecklists / 80) * 20)
  );

  const candidates: readonly {
    readonly score: number;
    readonly resolution: {
      readonly personalityId: BirdingPersonalityId;
      readonly personaTitle: string;
      readonly archetypeSubtitle: string;
      readonly tagline: string;
      readonly narrative: string;
    };
  }[] = [
    {
      score: horizonScore,
      resolution: {
        personalityId: 'horizon_seeker',
        personaTitle: p.horizon_seeker.title,
        archetypeSubtitle: p.horizon_seeker.subtitle,
        tagline: formatTemplate(p.horizon_seeker.taglineTemplate, {
          locations: formatNumber(uniqueLocations, locale),
          regionsCount: uniqueRegions,
          regionsLabel:
            uniqueRegions === 1
              ? p.horizon_seeker.regionSingular
              : p.horizon_seeker.regionPlural,
          countriesCount: uniqueCountries,
          countriesLabel:
            uniqueCountries === 1
              ? p.horizon_seeker.countrySingular
              : p.horizon_seeker.countryPlural
        }),
        narrative: formatTemplate(p.horizon_seeker.descriptionTemplate, {
          year: safe.targetYear
        })
      }
    },
    {
      score: pioneerScore,
      resolution: {
        personalityId: 'life_list_pioneer',
        personaTitle: p.life_list_pioneer.title,
        archetypeSubtitle: p.life_list_pioneer.subtitle,
        tagline: formatTemplate(p.life_list_pioneer.taglineTemplate, {
          newLifers: formatNumber(newLifers, locale),
          liferSharePct: Math.round(liferSharePct),
          year: safe.targetYear
        }),
        narrative: formatTemplate(p.life_list_pioneer.descriptionTemplate, {
          year: safe.targetYear
        })
      }
    },
    {
      score: guardianScore,
      resolution: {
        personalityId: 'local_guardian',
        personaTitle: p.local_guardian.title,
        archetypeSubtitle: p.local_guardian.subtitle,
        tagline: formatTemplate(p.local_guardian.taglineTemplate, {
          topPatchSharePct: Math.round(topPatchSharePct),
          locationName:
            mostVisitedLoc?.locationName ??
            p.local_guardian.fallbackLocationName
        }),
        narrative: formatTemplate(p.local_guardian.descriptionTemplate, {
          year: safe.targetYear
        })
      }
    },
    {
      score: streakerScore,
      resolution: {
        personalityId: 'relentless_streaker',
        personaTitle: p.relentless_streaker.title,
        archetypeSubtitle: p.relentless_streaker.subtitle,
        tagline: formatTemplate(p.relentless_streaker.taglineTemplate, {
          longestStreak,
          activeDays: formatNumber(activeDays, locale)
        }),
        narrative: formatTemplate(p.relentless_streaker.descriptionTemplate, {
          year: safe.targetYear
        })
      }
    },
    {
      score: sentinelScore,
      resolution: {
        personalityId: 'dawn_dusk_sentinel',
        personaTitle: p.dawn_dusk_sentinel.title,
        archetypeSubtitle: p.dawn_dusk_sentinel.subtitle,
        tagline: formatTemplate(p.dawn_dusk_sentinel.taglineTemplate, {
          startTime: formatMinutesAsClock(
            diurn?.earliestChecklistStartMinutes ?? 360
          ),
          endTime: formatMinutesAsClock(
            diurn?.latestChecklistStartMinutes ?? 1200
          )
        }),
        narrative: formatTemplate(p.dawn_dusk_sentinel.descriptionTemplate, {
          year: safe.targetYear
        })
      }
    },
    {
      score: mindfulScore,
      resolution: {
        personalityId: 'mindful_naturalist',
        personaTitle: p.mindful_naturalist.title,
        archetypeSubtitle: p.mindful_naturalist.subtitle,
        tagline: formatTemplate(p.mindful_naturalist.taglineTemplate, {
          totalSpecies: formatNumber(totalSpecies, locale),
          activeDays: formatNumber(activeDays, locale)
        }),
        narrative: formatTemplate(p.mindful_naturalist.descriptionTemplate, {
          year: safe.targetYear
        })
      }
    }
  ];

  let best = candidates[candidates.length - 1]!;
  for (const candidate of candidates) {
    if (candidate.score > best.score) {
      best = candidate;
    }
  }
  return best.resolution;
}

function buildBirdingPersonalityCard(
  safe: ShareSafeAnnualWrappedMetrics,
  locale: SupportedLocale
): WrappedDeckCardDraft | null {
  const metric = safe.totalChecklists;
  if (!isCalculableStatus(metric.status) || !metric.value) {
    return null;
  }
  if (
    !Number.isFinite(metric.value.totalChecklists) ||
    metric.value.totalChecklists <= 0
  ) {
    return null;
  }

  const persona = resolveWrappedBirdingPersona(safe, locale);
  return {
    archetype: 'persona_badge',
    cardId: 'birding_personality',
    targetYear: safe.targetYear,
    locale,
    visualSlot: resolveCardVisualSlot('birding_personality'),
    personalityId: persona.personalityId,
    eyebrow: getMessages(locale).personalities.cardEyebrow,
    personaTitle: persona.personaTitle,
    archetypeSubtitle: persona.archetypeSubtitle,
    tagline: persona.tagline,
    narrative: persona.narrative
  };
}

/**
 * Registered data-card builders across all 5 migrated groups (29 data cards + `intro` = 30 cards).
 */
const REGISTERED_DATA_CARD_BUILDERS: readonly WrappedCardBuilder[] = [
  // Group 1
  buildTotalLifersCard,
  buildTotalSpeciesCard,
  buildTotalBirdingTimeCard,
  buildTotalDistanceTraveledCard,
  buildLongestSessionCard,
  buildSingleOutingCard,
  buildChecklistsSubmittedCard,
  // Group 2
  buildUnbrokenMomentumCard,
  buildTimeWellSpentCard,
  buildMostActiveMonthCard,
  buildPeakDiscoveryMonthCard,
  buildEarlyBirderCard,
  buildNightOwlCard,
  // Group 3
  buildTinyWonderCard,
  buildTheGiantCard,
  buildEveryBirdCountedCard,
  buildFamilyDiversityCard,
  buildTopThreeFrequentCard,
  buildWhereYouLookedUpCard,
  buildFavoritePatchCard,
  // Groups 4 & 5
  buildFirstLiferCard,
  buildLastLiferCard,
  buildBiggestFlockCard,
  buildRichestHotspotCard,
  buildFirstBirdOfYearCard,
  buildLastBirdOfYearCard,
  buildMostProductiveDayCard,
  buildPeakSpeciesDayCard,
  buildBirdingPersonalityCard
];

export function buildWrappedStoryDeckV2(
  metrics: AnnualWrappedMetrics,
  options?: BuildWrappedStoryDeckV2Options
): WrappedStoryDeckV2 {
  const includeLocationNames = options?.includeLocationNames ?? true;
  const locale: SupportedLocale = options?.locale ?? 'en';
  const speciesNamePreference: SpeciesNamePreference =
    options?.speciesNamePreference ?? 'en';

  const shareSafeMetrics = toShareSafeMetrics(metrics, {
    includeLocationNames,
    locale,
    speciesNamePreference,
    speciesNameResolver: options?.speciesNameResolver,
    familyNameResolver: options?.familyNameResolver
  });

  const builderContext: WrappedCardBuilderContext = {
    familyNameResolver: options?.familyNameResolver,
    speciesNamePreference
  };

  const builders: readonly WrappedCardBuilder[] = options?.extraDataCardBuilders
    ? [...REGISTERED_DATA_CARD_BUILDERS, ...options.extraDataCardBuilders]
    : REGISTERED_DATA_CARD_BUILDERS;

  const dataDrafts: WrappedDeckCardDraft[] = [];
  for (const build of builders) {
    const draft = build(shareSafeMetrics, locale, builderContext);
    if (draft) {
      dataDrafts.push(draft);
    }
  }

  const allDrafts: WrappedDeckCardDraft[] = [...dataDrafts];
  // `intro` is shown whenever at least one eligible data card exists in the deck.
  if (dataDrafts.length >= 1) {
    const introDraft = buildIntroCard(shareSafeMetrics, locale);
    if (introDraft) {
      allDrafts.push(introDraft);
    }
  }

  const orderedDrafts = sortByEditorialOrder(allDrafts);
  const totalSteps = orderedDrafts.length;
  const cards: WrappedDeckCardV2[] = orderedDrafts.map((draft, idx) => ({
    ...draft,
    stepNumber: idx + 1,
    totalSteps
  }));

  return {
    targetYear: shareSafeMetrics.targetYear,
    availableYearsDesc: shareSafeMetrics.availableYearsDesc,
    temporalContext: shareSafeMetrics.temporalContext,
    includeLocationNames,
    locale,
    speciesNamePreference,
    cards,
    shareSafeMetrics
  };
}
