import {
  formatDateRange,
  formatMonthName,
  formatMonthRange as formatMonthRangeI18n,
  formatNumber as formatNumberI18n,
  formatTemplate,
  getMessages,
  type SupportedLocale
} from '../../i18n';
import { toShareSafeMetrics } from '../08-metrics-engine/metricsEngine';
import {
  formatFullGeographicContext,
  formatIsoRegionDisplay,
  getCountryFlagEmoji
} from '../10-story-player/worldMapSvg';
import { resolveBirdSticker } from '../12-sticker-resolver/stickerResolver';
import {
  type IFamilyNameResolver,
  getTaxonomyResolversSync
} from '../07-taxonomy-resolver';
import type { SpeciesNamePreference } from '../../preferences';
import type {
  AnnualWrappedMetrics,
  MetricStatus,
  ShareSafeAnnualWrappedMetrics,
  ShareSafeMetricsOptions,
  YearTemporalContext
} from '../../types/metrics';
import type {
  BirdingPersonalityId,
  EcologicalStandoutItem,
  EcologicalStandoutSpecies,
  MonthlyBarItem,
  NaturalMotifId,
  StickerResolution,
  StoryCardId,
  StoryListEntry,
  StorySpotlightNode,
  WrappedStoryCard,
  WrappedStoryDeck
} from '../../types/story';
import { getNaturalMotifSvg } from './naturalMotifs';

/**
 * Rule 1.2: Always display full English month names across all charts, axes, dates, ranges, and narratives.
 * Never use abbreviations such as Jan, Feb, Oct, etc.
 */
export const MONTH_FULL_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

function isCalculableStatus(status: MetricStatus): boolean {
  return status === 'calculable' || status === 'calculable_with_caveats';
}

function formatNumber(n: number, locale: SupportedLocale = 'en'): string {
  return formatNumberI18n(n, locale);
}

function formatKmOneDecimal(km: number): string {
  return `${km.toFixed(1)} km`;
}

function getFullMonthName(
  month: number | null,
  locale: SupportedLocale = 'en'
): string {
  if (month === null || month < 1 || month > 12) {
    return 'Unknown Month';
  }
  return formatMonthName(month, locale) || 'Unknown Month';
}

function formatTemporalContextBadge(
  context: YearTemporalContext,
  targetYear: number,
  locale: SupportedLocale = 'en'
): string {
  const temp = getMessages(locale).temporal;
  if (context === 'current_calendar_year_in_progress') {
    return formatTemplate(temp.inProgressYearBadgeTemplate, { year: targetYear });
  }
  return formatTemplate(temp.completedYearBadgeTemplate, { year: targetYear });
}

export function formatMonthRange(
  startMonth: number | null,
  endMonth: number | null,
  locale: SupportedLocale = 'en'
): string {
  return formatMonthRangeI18n(startMonth, endMonth, locale);
}

export function formatMonthDay(
  month: number | null,
  dayOfMonth: number | null,
  locale: SupportedLocale = 'en'
): string {
  return formatDateRange(month, dayOfMonth, month, dayOfMonth, locale);
}

export function formatDateRangeWithDays(
  startMonth: number | null,
  startDay: number | null,
  endMonth: number | null,
  endDay: number | null,
  locale: SupportedLocale = 'en'
): string {
  return formatDateRange(startMonth, startDay, endMonth, endDay, locale);
}

export function formatMonthsList(
  months: readonly number[],
  locale: SupportedLocale = 'en'
): string {
  if (months.length === 0) return 'None';
  const labels = months.map((m) => getFullMonthName(m, locale));
  const connector = locale === 'es-419' ? ' y ' : ' & ';
  if (labels.length === 1) return labels[0]!;
  if (labels.length === 2) return `${labels[0]}${connector}${labels[1]}`;
  return `${labels.slice(0, -1).join(', ')}${connector}${labels[labels.length - 1]}`;
}

function formatMinutesAsClock(minutesSinceMidnight: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutesSinceMidnight)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function parseFamilyDisplay(
  rawFamily: string,
  familyResolver?: IFamilyNameResolver,
  preference: SpeciesNamePreference = 'en',
  locale: SupportedLocale = 'en'
): {
  shortName: string;
  groupDescription: string;
} {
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

    const famLocale = preference === 'en' ? 'en' : preference;
    const resolved = familyResolver.resolveFamilyName(sciCandidate, famLocale);

    if (resolved && resolved.toLowerCase() !== sciCandidate.toLowerCase()) {
      return {
        shortName: resolved,
        groupDescription: sciCandidate
      };
    }

    return {
      shortName: sciCandidate,
      groupDescription:
        rawEnglishGroup ||
        (famLocale.startsWith('es') ? 'Familia taxonómica' : 'Taxonomic Family')
    };
  }

  if (match && match[1] && match[2]) {
    return {
      shortName: match[1].trim(),
      groupDescription: match[2].trim()
    };
  }
  return {
    shortName: rawFamily.trim(),
    groupDescription: 'Avian Family'
  };
}

function formatTiedSpeciesNames(
  tiedSpecies: readonly {
    readonly commonName: string;
    readonly speciesBinomial: string;
  }[],
  locale: SupportedLocale = 'en'
): {
  readonly commonNamesLine: string;
  readonly scientificNamesLine: string;
} {
  if (tiedSpecies.length === 0) {
    return { commonNamesLine: '', scientificNamesLine: '' };
  }
  if (tiedSpecies.length === 1) {
    return {
      commonNamesLine: tiedSpecies[0]!.commonName,
      scientificNamesLine: tiedSpecies[0]!.speciesBinomial
    };
  }
  if (tiedSpecies.length <= 3) {
    return {
      commonNamesLine: tiedSpecies.map((s) => s.commonName).join(' · '),
      scientificNamesLine: tiedSpecies
        .map((s) => s.speciesBinomial)
        .join(' · ')
    };
  }
  const firstTwo = tiedSpecies.slice(0, 2);
  const extraCount = tiedSpecies.length - 2;
  const tiedSuffix =
    locale === 'es-419' ? `(+${extraCount} empatadas)` : `(+${extraCount} tied)`;
  const moreSuffix =
    locale === 'es-419' ? `(+${extraCount} más)` : `(+${extraCount} more)`;
  return {
    commonNamesLine: `${firstTwo.map((s) => s.commonName).join(' · ')} ${tiedSuffix}`,
    scientificNamesLine: `${firstTwo.map((s) => s.speciesBinomial).join(' · ')} ${moreSuffix}`
  };
}

interface BirdingPersonaResolution {
  readonly personalityId: BirdingPersonalityId;
  readonly personaTitle: string;
  readonly archetypeSubtitle: string;
  readonly tagline: string;
  readonly narrative: string;
  readonly motifId: NaturalMotifId;
}

/**
 * Card 20 — 6-Personality Normalized Affinity Scoring System
 *
 * Evaluates all 6 birding personalities simultaneously on a normalized 0–100 scale
 * and selects the personality that best reflects the birder's year:
 * 1. The Horizon Seeker (geographic breadth across countries, regions & locations)
 * 2. The Life-List Pioneer (high lifer discovery volume & share of annual species)
 * 3. The Local Guardian (deep fidelity and repeated visits to a favorite patch)
 * 4. The Relentless Streaker (multi-day consecutive streaks and high active-day consistency)
 * 5. The Dawn & Dusk Sentinel (strong early-morning or nocturnal birding rhythm)
 * 6. The Mindful Naturalist (steady, attentive observation across the seasons)
 */
function resolveBirdingPersona(
  safe: ShareSafeAnnualWrappedMetrics,
  locale?: SupportedLocale
): BirdingPersonaResolution {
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
    readonly resolution: BirdingPersonaResolution;
  }[] = [
    {
      score: horizonScore,
      resolution: {
        personalityId: 'horizon_seeker',
        personaTitle: p.horizon_seeker.title,
        archetypeSubtitle: p.horizon_seeker.subtitle,
        tagline: formatTemplate(p.horizon_seeker.taglineTemplate, {
          locations: formatNumber(uniqueLocations),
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
        }),
        motifId: 'topographic_lines'
      }
    },
    {
      score: pioneerScore,
      resolution: {
        personalityId: 'life_list_pioneer',
        personaTitle: p.life_list_pioneer.title,
        archetypeSubtitle: p.life_list_pioneer.subtitle,
        tagline: formatTemplate(p.life_list_pioneer.taglineTemplate, {
          newLifers: formatNumber(newLifers),
          liferSharePct: Math.round(liferSharePct),
          year: safe.targetYear
        }),
        narrative: formatTemplate(p.life_list_pioneer.descriptionTemplate, {
          year: safe.targetYear
        }),
        motifId: 'footprints_sprouts'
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
        }),
        motifId: 'leaves_branch'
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
          activeDays: formatNumber(activeDays)
        }),
        narrative: formatTemplate(p.relentless_streaker.descriptionTemplate, {
          year: safe.targetYear
        }),
        motifId: 'celestial_cycles'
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
        }),
        motifId: 'celestial_cycles'
      }
    },
    {
      score: mindfulScore,
      resolution: {
        personalityId: 'mindful_naturalist',
        personaTitle: p.mindful_naturalist.title,
        archetypeSubtitle: p.mindful_naturalist.subtitle,
        tagline: formatTemplate(p.mindful_naturalist.taglineTemplate, {
          totalSpecies: formatNumber(totalSpecies),
          activeDays: formatNumber(activeDays)
        }),
        narrative: formatTemplate(p.mindful_naturalist.descriptionTemplate, {
          year: safe.targetYear
        }),
        motifId: 'botanical_seeds'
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

export const CANONICAL_STORY_ORDER: readonly StoryCardId[] = [
  'your_year_in_feathers',
  'time_well_spent',
  'every_bird_counted',
  'unbroken_momentum',
  'top_three_frequent',
  'hours_and_trails',
  'biggest_flock',
  'family_diversity',
  'ecological_insights',
  'peak_discovery_month',
  'first_and_final_lifer',
  'where_you_looked_up',
  'favorite_patch',
  'most_active_month',
  'richest_hotspot',
  'most_productive_day',
  'peak_species_day',
  'early_birder',
  'night_owl',
  'birding_personality'
];

const CANONICAL_STORY_ORDER_INDEX = new Map<StoryCardId, number>(
  CANONICAL_STORY_ORDER.map((id, index) => [id, index])
);

/**
 * Module 09 — Story Selection Engine (20-Card Consolidated Edition)
 *
 * Implements the consolidated 20-card story deck in exact canonical order,
 * adhering to all general design & content rules:
 * - Prominent `targetYear` on every card (Rule 1.1)
 * - Full English month names everywhere (Rule 1.2)
 * - Real hotspot and locality names preserved by default (Rule 1.3)
 * - Zero duplicate indicators or redundant narrative lines (Rule 1.4)
 * - Authentic Huashu Bird Sticker (.webp) species illustrations resolved taxonomically (Section 5)
 */
export function buildWrappedStoryDeck(
  metrics: AnnualWrappedMetrics,
  options?: ShareSafeMetricsOptions
): WrappedStoryDeck {
  // Rule 1.3: Preserve real hotspot and locality names by default
  const includeLocationNames = options?.includeLocationNames ?? true;
  const locale = options?.locale ?? 'en';
  const speciesNamePreference = options?.speciesNamePreference ?? 'en';
  const familyResolver =
    options?.familyNameResolver ?? getTaxonomyResolversSync().familyResolver;
  const safe = toShareSafeMetrics(metrics, {
    includeLocationNames,
    locale,
    speciesNamePreference,
    speciesNameResolver: options?.speciesNameResolver,
    familyNameResolver: options?.familyNameResolver
  });

  const messages = getMessages(locale);
  const cardsMsg = messages.storyCards;
  const tempMsg = messages.temporal;

  const targetYearSummary =
    safe.yearOverYear.value?.historicalYearsSummary.find(
      (item) => item.year === safe.targetYear
    ) ?? null;

  const temporalContextBadge = formatTemporalContextBadge(
    safe.temporalContext,
    safe.targetYear,
    locale
  );

  const rawCards: Array<Omit<WrappedStoryCard, 'stepNumber' | 'totalSteps'>> =
    [];

  const chk = safe.totalChecklists.value;
  const act = safe.activeDaysAndStreak.value;
  const div = safe.taxonomicDiversity.value;
  const topChk = safe.topBirdsByChecklists.value;
  const topInd = safe.topBirdsByIndividuals.value;
  const flockVal = safe.topSingleFlockRecords.value;
  const disc = safe.personalDiscoveries.value;
  const dailyVal = safe.dailyRecords.value;
  const locVal = safe.geographicSummary.locations.value;
  const stVal = safe.geographicSummary.statesProvinces.value;
  const countryVal = safe.geographicSummary.countries.value;
  const temp = safe.temporalRhythm.value;
  const diurn = safe.diurnalRhythm.value;
  const dur = safe.effortSummary.duration;
  const dist = safe.effortSummary.distance;

  // ===========================================================================
  // 1. Time Well Spent Outside (time_well_spent)
  // ===========================================================================
  if (
    isCalculableStatus(safe.activeDaysAndStreak.status) &&
    act &&
    act.activeDaysCount > 0 &&
    chk
  ) {
    const spanLabel = formatMonthRange(
      targetYearSummary?.firstObservedMonth ?? null,
      targetYearSummary?.lastObservedMonth ?? null,
      locale
    );
    const totalSpeciesCount = div?.totalCountableSpecies ?? 0;
    const totalQuantifiedInd = topInd?.totalQuantifiedIndividualsInYear ?? 0;
    const xRecordsCount = topInd?.totalXCountObservationsInYear ?? 0;

    rawCards.push({
      cardId: 'time_well_spent',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'hero_stat',
      eyebrow: cardsMsg.time_well_spent.eyebrow,
      title: cardsMsg.time_well_spent.title,
      narrative: formatTemplate(cardsMsg.time_well_spent.narrativeTemplate, {
        activeDays: formatNumber(act.activeDaysCount, locale),
        totalDays: act.totalDaysInYear,
        pct: act.activeDaysPct.toFixed(1),
        year: safe.targetYear,
        spanLabel
      }),
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.activeDaysAndStreak.status,
      isTiedLeader: false,
      heroStat: {
        value: `${formatNumber(act.activeDaysCount, locale)} / ${act.totalDaysInYear}`,
        unitLabel: formatTemplate(cardsMsg.time_well_spent.unitLabelTemplate, {
          pct: act.activeDaysPct.toFixed(1)
        }),
        supportingLine: ''
      },
      supportingPills: [
        {
          label: cardsMsg.time_well_spent.checklistsPillLabel,
          value: formatNumber(chk.totalChecklists, locale)
        },
        {
          label: cardsMsg.time_well_spent.distinctSpeciesPillLabel,
          value: formatNumber(totalSpeciesCount, locale)
        },
        {
          label: cardsMsg.time_well_spent.individualsCountedPillLabel,
          value: formatNumber(totalQuantifiedInd, locale)
        }
      ],
      contextNote:
        xRecordsCount > 0
          ? formatTemplate(cardsMsg.time_well_spent.presenceExclusionNoteTemplate, {
              count: formatNumber(xRecordsCount, locale)
            })
          : null
    });
  }

  // ===========================================================================
  // 2. Unbroken Momentum (unbroken_momentum)
  // ===========================================================================
  if (
    isCalculableStatus(safe.activeDaysAndStreak.status) &&
    act &&
    act.longestStreakDays >= 2
  ) {
    const streakDatesLabel = formatDateRangeWithDays(
      act.longestStreakStartMonth,
      act.longestStreakStartDayOfMonth,
      act.longestStreakEndMonth,
      act.longestStreakEndDayOfMonth,
      locale
    );
    rawCards.push({
      cardId: 'unbroken_momentum',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'hero_stat',
      eyebrow: cardsMsg.unbroken_momentum.eyebrow,
      title: cardsMsg.unbroken_momentum.title,
      narrative: formatTemplate(cardsMsg.unbroken_momentum.narrativeTemplate, {
        days: formatNumber(act.longestStreakDays, locale),
        streakDays: formatNumber(act.longestStreakDays, locale),
        dateRange: streakDatesLabel,
        streakDatesLabel
      }),
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: safe.activeDaysAndStreak.status,
      isTiedLeader: false,
      heroStat: {
        value: formatTemplate(cardsMsg.unbroken_momentum.heroValueTemplate, {
          count: formatNumber(act.longestStreakDays, locale),
          days: formatNumber(act.longestStreakDays, locale)
        }),
        unitLabel: cardsMsg.unbroken_momentum.unitLabel,
        supportingLine: streakDatesLabel
      },
      supportingPills: [],
      contextNote: null
    });
  }

  // ===========================================================================
  // 3. Hours & Trails (hours_and_trails)
  // ===========================================================================
  const hasHours = Boolean(dur.value && dur.value.totalDurationHours > 0);
  const hasKm = Boolean(dist.value && dist.value.totalDistanceKm > 0);
  if (hasHours || hasKm) {
    const hoursVal = dur.value?.totalDurationHours ?? 0;
    const kmVal = dist.value?.totalDistanceKm ?? 0;
    const longestMin = dur.value?.longestChecklistMinutes ?? 0;
    const farthestKm = dist.value?.farthestChecklistKm ?? 0;
    const longestRec = dur.value?.longestDurationRecord ?? null;
    const farthestRec = dist.value?.farthestDistanceRecord ?? null;

    const buildEffortExtremeNode = (
      badge: string,
      metricValue: string,
      metricLabel: string,
      rec: {
        month: number | null;
        dayOfMonth: number | null;
        locationName: string | null;
        county: string | null;
        stateProvinceCode: string | null;
        countryCode: string | null;
        countryName: string | null;
      } | null
    ): StorySpotlightNode => {
      const dateLabel = rec
        ? formatMonthDay(rec.month, rec.dayOfMonth, locale)
        : tempMsg.duringTheYear;
      const regionDisplay = formatIsoRegionDisplay(rec?.stateProvinceCode);
      const flag = getCountryFlagEmoji(rec?.countryCode);
      const geoParts = [
        rec?.county,
        regionDisplay,
        rec?.countryName
          ? `${rec.countryCode ? `${flag} ` : ''}${rec.countryName}`.trim()
          : null
      ].filter(Boolean);
      const primaryPlace =
        rec?.locationName ??
        regionDisplay ??
        rec?.countryName ??
        cardsMsg.hours_and_trails.recordedLocationFallback;
      const secondaryPlace =
        rec?.locationName && geoParts.length > 0
          ? geoParts.join(' · ')
          : !rec?.locationName && rec?.countryName && regionDisplay
            ? `${rec.countryCode ? `${flag} ` : ''}${rec.countryName}`.trim()
            : undefined;

      return {
        badge,
        title: primaryPlace,
        subtitle: secondaryPlace,
        locationLine: dateLabel,
        metricValue,
        metricLabel
      };
    };

    const effortSpotlights: StorySpotlightNode[] = [];
    if (hasHours && longestMin > 0) {
      effortSpotlights.push(
        buildEffortExtremeNode(
          cardsMsg.hours_and_trails.longestSessionBadge,
          formatTemplate(cardsMsg.hours_and_trails.minutesTemplate, {
            count: formatNumber(longestMin, locale),
            minutes: formatNumber(longestMin, locale)
          }),
          cardsMsg.hours_and_trails.longestSessionMetricLabel,
          longestRec
        )
      );
    }
    if (hasKm && farthestKm > 0) {
      effortSpotlights.push(
        buildEffortExtremeNode(
          cardsMsg.hours_and_trails.farthestOutingBadge,
          formatKmOneDecimal(farthestKm),
          cardsMsg.hours_and_trails.singleOutingMetricLabel,
          farthestRec
        )
      );
    }

    rawCards.push({
      cardId: 'hours_and_trails',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'timeline_pair',
      eyebrow: cardsMsg.hours_and_trails.eyebrow,
      title: cardsMsg.hours_and_trails.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: hasHours ? dur.status : dist.status,
      isTiedLeader: false,
      heroStat: {
        value: hasHours
          ? formatTemplate(cardsMsg.hours_and_trails.hoursValueTemplate, {
              count: formatNumber(hoursVal, locale),
              hours: formatNumber(hoursVal, locale)
            })
          : formatKmOneDecimal(kmVal),
        unitLabel: hasHours
          ? cardsMsg.hours_and_trails.totalBirdingTimeUnit
          : cardsMsg.hours_and_trails.totalDistanceUnit,
        supportingLine: ''
      },
      secondaryHeroStat:
        hasHours && hasKm
          ? {
              value: formatKmOneDecimal(kmVal),
              unitLabel: cardsMsg.hours_and_trails.totalDistanceUnit
            }
          : undefined,
      supportingPills: [],
      spotlightPair: effortSpotlights.length > 0 ? effortSpotlights : undefined,
      contextNote:
        dur.coverage.coveragePct < 100 || dist.coverage.coveragePct < 100
          ? formatTemplate(cardsMsg.hours_and_trails.coverageNoteTemplate, {
              durationPct: dur.coverage.coveragePct,
              distancePct: dist.coverage.coveragePct
            })
          : null
    });
  }

  // ===========================================================================
  // 4. Your Year in Feathers (your_year_in_feathers)
  // ===========================================================================
  if (
    isCalculableStatus(safe.taxonomicDiversity.status) &&
    div &&
    div.totalCountableSpecies > 0 &&
    chk
  ) {
    const firstObs = div.firstObservation ?? null;
    const lastObs = div.lastObservation ?? null;
    const mostSeen = topInd?.mostSeenBird ?? null;
    const totalIndividuals = topInd?.totalQuantifiedIndividualsInYear ?? 0;

    const firstSticker = firstObs
      ? resolveBirdSticker(
          firstObs.speciesBinomial,
          firstObs.commonName,
          firstObs.family
        )
      : undefined;
    const centerSticker = mostSeen
      ? resolveBirdSticker(
          mostSeen.speciesBinomial,
          mostSeen.commonName,
          mostSeen.family
        )
      : undefined;
    const lastSticker = lastObs
      ? resolveBirdSticker(
          lastObs.speciesBinomial,
          lastObs.commonName,
          lastObs.family
        )
      : undefined;

    rawCards.push({
      cardId: 'your_year_in_feathers',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'hero_stat',
      eyebrow: cardsMsg.your_year_in_feathers.eyebrow,
      title: cardsMsg.your_year_in_feathers.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: safe.taxonomicDiversity.status,
      isTiedLeader: false,
      heroStat: {
        value: formatNumber(div.totalCountableSpecies, locale),
        unitLabel: cardsMsg.your_year_in_feathers.unitLabel,
        supportingLine: ''
      },
      supportingPills: [
        {
          label: cardsMsg.your_year_in_feathers.activeDaysPillLabel,
          value: formatNumber(act?.activeDaysCount ?? 0, locale)
        },
        {
          label: cardsMsg.your_year_in_feathers.speciesPerActiveDayPillLabel,
          value: div.speciesPerActiveDayAvg.toFixed(2)
        },
        {
          label: cardsMsg.your_year_in_feathers.lifersPillLabel,
          value: formatNumber(disc?.newSpeciesCount ?? 0, locale)
        }
      ],
      spotlightPair: [
        {
          badge: cardsMsg.your_year_in_feathers.theBeginningBadge,
          title: firstObs?.commonName ?? cardsMsg.your_year_in_feathers.firstSpeciesFallback,
          subtitle: firstObs?.speciesBinomial,
          metricValue: firstObs
            ? formatMonthDay(firstObs.month, firstObs.dayOfMonth, locale)
            : tempMsg.duringTheYear,
          metricLabel: cardsMsg.your_year_in_feathers.firstObservationMetricLabel,
          sticker: firstSticker
        },
        {
          badge: cardsMsg.your_year_in_feathers.mostSeenBadge,
          title: mostSeen?.commonName ?? cardsMsg.your_year_in_feathers.mostSeenSpeciesFallback,
          subtitle: mostSeen?.speciesBinomial,
          metricValue: formatNumber(totalIndividuals, locale),
          metricLabel: cardsMsg.your_year_in_feathers.mostSeenIndividualsMetricLabel,
          sticker: centerSticker
        },
        {
          badge: cardsMsg.your_year_in_feathers.theFinalChapterBadge,
          title: lastObs?.commonName ?? cardsMsg.your_year_in_feathers.lastSpeciesFallback,
          subtitle: lastObs?.speciesBinomial,
          metricValue: lastObs
            ? formatMonthDay(lastObs.month, lastObs.dayOfMonth, locale)
            : tempMsg.duringTheYear,
          metricLabel: cardsMsg.your_year_in_feathers.finalObservationMetricLabel,
          sticker: lastSticker
        }
      ],
      contextNote: null
    });
  }

  // ===========================================================================
  // 5. Every Bird Counted (every_bird_counted) — includes Most Seen Bird + Sticker
  // ===========================================================================
  if (
    isCalculableStatus(safe.topBirdsByIndividuals.status) &&
    topInd &&
    topInd.totalQuantifiedIndividualsInYear > 0 &&
    topInd.mostSeenBird
  ) {
    const mostSeen = topInd.mostSeenBird;
    const tiedList = topInd.tiedMostSeenBirds;
    const isTied = tiedList.length > 1;
    const sticker = resolveBirdSticker(
      mostSeen.speciesBinomial,
      mostSeen.commonName,
      mostSeen.family
    );
    const tiedDisplay = formatTiedSpeciesNames(tiedList, locale);
    const daysWord =
      mostSeen.activeDaysCount === 1
        ? cardsMsg.every_bird_counted.daySingular
        : cardsMsg.every_bird_counted.dayPlural;
    const daysLabel = formatTemplate(cardsMsg.every_bird_counted.activeDaysTemplate, {
      count: formatNumber(mostSeen.activeDaysCount, locale),
      daysLabel: daysWord
    });
    const spotlightMetricLabel = `${cardsMsg.every_bird_counted.individualsRecordedLabel} · ${daysLabel}`;

    rawCards.push({
      cardId: 'every_bird_counted',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'illustrated_spotlight',
      eyebrow: cardsMsg.every_bird_counted.eyebrow,
      title: cardsMsg.every_bird_counted.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.topBirdsByIndividuals.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatNumber(topInd.totalQuantifiedIndividualsInYear, locale),
        unitLabel: cardsMsg.every_bird_counted.unitLabel,
        supportingLine: ''
      },
      supportingPills: [],
      spotlightPair: [
        {
          badge: '',
          title: tiedDisplay.commonNamesLine,
          subtitle: tiedDisplay.scientificNamesLine,
          metricValue: formatNumber(mostSeen.quantifiedIndividualsSum, locale),
          metricLabel: spotlightMetricLabel,
          sticker
        }
      ],
      sticker,
      contextNote: sticker.attributionText
    });
  }

  // ===========================================================================
  // 6. Top 3 Most Frequently Encountered (top_three_frequent)
  // ===========================================================================
  if (
    isCalculableStatus(safe.topBirdsByChecklists.status) &&
    topChk &&
    topChk.rankings.length > 0
  ) {
    const topThree = topChk.rankings.slice(0, 3);
    const isTied = topChk.tiedBirdsOfTheYear.length > 1;

    let currentRank = 1;
    const rankedList: StoryListEntry[] = topThree.map((item, idx) => {
      const prev = idx > 0 ? (topThree[idx - 1] ?? null) : null;
      const isTiedWithPrevious =
        prev !== null && prev.checklistsCount === item.checklistsCount;
      if (idx > 0 && !isTiedWithPrevious) {
        currentRank = idx + 1;
      }
      const itemSticker = resolveBirdSticker(
        item.speciesBinomial,
        item.commonName,
        item.family
      );
      const chkWord =
        item.checklistsCount === 1
          ? cardsMsg.top_three_frequent.checklistSingular
          : cardsMsg.top_three_frequent.checklistPlural;
      return {
        rank: currentRank,
        isTiedWithPrevious,
        primaryLabel: item.commonName,
        secondaryLabel: item.speciesBinomial,
        metricBadge: formatTemplate(cardsMsg.top_three_frequent.checklistsBadgeTemplate, {
          count: formatNumber(item.checklistsCount, locale),
          checklistsLabel: chkWord
        }),
        subMetricBadge: formatTemplate(cardsMsg.top_three_frequent.percentOfListsTemplate, {
          pct: item.checklistFrequencyPct.toFixed(1)
        }),
        sticker: itemSticker,
        confidence: item.resolutionConfidence
      };
    });

    const leadItem = topThree[0]!;
    const allThreeSameCount =
      topThree.length === 3 &&
      topThree.every((item) => item.checklistsCount === leadItem.checklistsCount);
    const leadChkWord =
      leadItem.checklistsCount === 1
        ? cardsMsg.top_three_frequent.checklistSingular
        : cardsMsg.top_three_frequent.checklistPlural;

    rawCards.push({
      cardId: 'top_three_frequent',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'top_three_species_ranking',
      eyebrow: cardsMsg.top_three_frequent.eyebrow,
      title: cardsMsg.top_three_frequent.title,
      narrative: allThreeSameCount
        ? formatTemplate(cardsMsg.top_three_frequent.narrativeAllThreeSameTemplate, {
            speciesList: topThree.map((b) => b.commonName).join(', '),
            count: formatNumber(leadItem.checklistsCount, locale),
            pct: leadItem.checklistFrequencyPct.toFixed(1),
            year: safe.targetYear
          })
        : formatTemplate(cardsMsg.top_three_frequent.narrativeSingleLeaderTemplate, {
            year: safe.targetYear
          }),
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.topBirdsByChecklists.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatTemplate(cardsMsg.top_three_frequent.heroValueTemplate, {
          count: formatNumber(leadItem.checklistsCount, locale),
          checklistsLabel: leadChkWord
        }),
        unitLabel: formatTemplate(cardsMsg.top_three_frequent.unitLabelTemplate, {
          pct: leadItem.checklistFrequencyPct.toFixed(1)
        }),
        supportingLine: isTied
          ? formatTemplate(cardsMsg.top_three_frequent.supportingTiedTemplate, {
              count: topChk.tiedBirdsOfTheYear.length
            })
          : formatTemplate(cardsMsg.top_three_frequent.supportingSingleLeaderTemplate, {
              commonName: leadItem.commonName,
              speciesBinomial: leadItem.speciesBinomial
            })
      },
      supportingPills: [],
      rankedList,
      sticker: rankedList[0]?.sticker,
      contextNote:
        rankedList[0]?.sticker?.attributionText ??
        'Bird stickers: huashu-bird-sticker by Huashu, CC BY 4.0'
    });
  }

  // ===========================================================================
  // 7. Biggest Flock (biggest_flock) — Single-checklist max + species sticker
  // ===========================================================================
  if (
    isCalculableStatus(safe.topSingleFlockRecords.status) &&
    flockVal &&
    flockVal.records.length > 0 &&
    flockVal.records[0]!.maxIndividualCountInSingleObservation >= 2
  ) {
    const flock = flockVal.records[0]!;
    const tiedFlocks = flockVal.tiedBiggestFlocks;
    const isTied = tiedFlocks.length > 1;
    const sticker = resolveBirdSticker(
      flock.speciesBinomial,
      flock.commonName,
      flock.family
    );
    const dateLabel = formatMonthDay(flock.month, flock.dayOfMonth, locale);
    const geoBrief = formatFullGeographicContext({
      locationName: flock.locationName,
      county: flock.county,
      stateProvince: flock.stateProvince,
      countryCode: flock.countryCode,
      countryName: flock.countryName
    });

    rawCards.push({
      cardId: 'biggest_flock',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'illustrated_spotlight',
      eyebrow: cardsMsg.biggest_flock.eyebrow,
      title: cardsMsg.biggest_flock.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.topSingleFlockRecords.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatNumber(flock.maxIndividualCountInSingleObservation, locale),
        unitLabel: isTied
          ? tiedFlocks
              .map((f) => `${f.commonName} (${f.speciesBinomial})`)
              .join(' · ')
          : `${flock.commonName} (${flock.speciesBinomial})`,
        supportingLine: `${dateLabel} · ${geoBrief}`
      },
      supportingPills: [],
      sticker,
      contextNote: sticker.attributionText
    });
  }

  // ===========================================================================
  // 8. Family Diversity (family_diversity) — NO generic family silhouette
  // ===========================================================================
  if (
    isCalculableStatus(safe.taxonomicDiversity.status) &&
    div &&
    div.topFamilies.length > 0
  ) {
    const tiedFams = div.tiedTopFamilies;
    const isTied = tiedFams.length > 1;

    let currentRank = 1;
    const famPodium: StoryListEntry[] = div.topFamilies
      .slice(0, 3)
      .map((f, idx, arr) => {
        const prev = idx > 0 ? (arr[idx - 1] ?? null) : null;
        const isTiedWithPrevious =
          prev !== null && prev.speciesCount === f.speciesCount;
        if (idx > 0 && !isTiedWithPrevious) {
          currentRank = idx + 1;
        }
        const parsed = parseFamilyDisplay(
          f.family,
          familyResolver,
          speciesNamePreference,
          locale
        );
        const spWord =
          f.speciesCount === 1
            ? cardsMsg.family_diversity.speciesSingular
            : cardsMsg.family_diversity.speciesPlural;
        const chkWord =
          f.checklistsCount === 1
            ? cardsMsg.family_diversity.checklistSingular
            : cardsMsg.family_diversity.checklistPlural;
        return {
          rank: currentRank,
          isTiedWithPrevious,
          primaryLabel: parsed.shortName,
          secondaryLabel:
            parsed.groupDescription === 'Avian Family'
              ? cardsMsg.family_diversity.fallbackFamilyGroup
              : parsed.groupDescription,
          metricBadge: formatTemplate(cardsMsg.family_diversity.speciesBadgeTemplate, {
            count: formatNumber(f.speciesCount, locale),
            speciesLabel: spWord
          }),
          subMetricBadge: formatTemplate(cardsMsg.family_diversity.checklistsBadgeTemplate, {
            count: formatNumber(f.checklistsCount, locale),
            checklistsLabel: chkWord
          })
        };
      });

    rawCards.push({
      cardId: 'family_diversity',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'hero_stat',
      eyebrow: cardsMsg.family_diversity.eyebrow,
      title: cardsMsg.family_diversity.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: safe.taxonomicDiversity.status,
      isTiedLeader: isTied,
      heroStat: {
        value:
          locale === 'es-419'
            ? formatNumber(div.uniqueFamiliesCount, locale)
            : `${formatNumber(div.uniqueFamiliesCount, locale)} ${div.uniqueFamiliesCount === 1 ? 'family' : 'families'}`,
        unitLabel: cardsMsg.family_diversity.unitLabel,
        supportingLine: ''
      },
      supportingPills: [],
      rankedList: famPodium,
      contextNote: null
    });
  }

  // ===========================================================================
  // 9. The Standouts (ecological_insights) — Specimen & Sticker Showcase
  // ===========================================================================
  const eco = safe.ecologicalInsights.value;
  if (
    isCalculableStatus(safe.ecologicalInsights.status) &&
    eco &&
    eco.activeCategoriesCount > 0
  ) {
    const resolveStandoutStickerStrict = (species: {
      speciesBinomial: string;
      resolvedScientificName: string;
      ebirdId: string;
      commonName: string;
    }): StickerResolution | undefined => {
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
    };

    const toStandoutSpecies = (species: {
      speciesBinomial: string;
      resolvedScientificName: string;
      ebirdId: string;
      commonName: string;
      isInferred: boolean;
    }): EcologicalStandoutSpecies => ({
      commonName: species.commonName,
      resolvedScientificName: species.resolvedScientificName,
      isInferred: species.isInferred,
      sticker: resolveStandoutStickerStrict(species)
    });

    const formatMassGramsAttr = (massG: number): string =>
      `${Number(massG.toFixed(1))} g`;
    const formatMassKgAttr = (massG: number): string =>
      `${Number((massG / 1000).toFixed(1))} kg`;

    const ecologicalStandouts: EcologicalStandoutItem[] = [];
    const ecoMsg = cardsMsg.ecological_insights;

    if (eco.tinyWonder) {
      ecologicalStandouts.push({
        categoryId: 'tiny_wonder',
        categoryLabel: ecoMsg.tinyWonderCategory,
        attributeLabel: formatMassGramsAttr(eco.tinyWonder.massG),
        isTied: false,
        hasInferredData: eco.tinyWonder.hasInferredData,
        species: eco.tinyWonder.species.map(toStandoutSpecies)
      });
    }

    if (eco.giant) {
      ecologicalStandouts.push({
        categoryId: 'giant',
        categoryLabel: ecoMsg.giantCategory,
        attributeLabel: formatMassKgAttr(eco.giant.massG),
        isTied: false,
        hasInferredData: eco.giant.hasInferredData,
        species: eco.giant.species.map(toStandoutSpecies)
      });
    }

    if (eco.traveler) {
      ecologicalStandouts.push({
        categoryId: 'traveler',
        categoryLabel: ecoMsg.travelerCategory,
        attributeLabel:
          eco.traveler.featuredSpecies.migrationStatus === 'migratory'
            ? ecoMsg.migratoryAttribute
            : ecoMsg.partiallyMigratoryAttribute,
        isTied: false,
        hasInferredData: eco.traveler.hasInferredFeatured,
        species: [toStandoutSpecies(eco.traveler.featuredSpecies)]
      });
    }

    if (eco.conservationWatch) {
      const statusCode = eco.conservationWatch.featuredSpecies
        .normalizedCategory as keyof typeof ecoMsg.conservationLabels;
      const statusLabel =
        statusCode && ecoMsg.conservationLabels[statusCode]
          ? ecoMsg.conservationLabels[statusCode]
          : eco.conservationWatch.statusLabel;

      ecologicalStandouts.push({
        categoryId: 'conservation_watch',
        categoryLabel: ecoMsg.conservationWatchCategory,
        attributeLabel: statusLabel,
        isTied: false,
        hasInferredData: false,
        species: [toStandoutSpecies(eco.conservationWatch.featuredSpecies)]
      });
    }

    const contextNote = eco.hasAnyInferredHighlight
      ? ecoMsg.inferredFootnote
      : null;

    rawCards.push({
      cardId: 'ecological_insights',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'ecological_insights',
      eyebrow: ecoMsg.eyebrow,
      title: ecoMsg.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.ecologicalInsights.status,
      isTiedLeader: ecologicalStandouts.some((item) => item.isTied),
      heroStat: {
        value: `${formatNumber(ecologicalStandouts.length, locale)}`,
        unitLabel:
          ecologicalStandouts.length === 1
            ? ecoMsg.standoutCategoriesUnitSingular
            : ecoMsg.standoutCategoriesUnitPlural,
        supportingLine: ''
      },
      supportingPills: [],
      ecologicalInsights: eco,
      ecologicalStandouts,
      contextNote
    });
  }

  // ===========================================================================
  // 10. First & Final Lifer (first_and_final_lifer) — Merged Lifer Card
  // ===========================================================================
  if (
    isCalculableStatus(safe.personalDiscoveries.status) &&
    disc &&
    disc.newSpeciesCount > 0 &&
    disc.firstLifer &&
    disc.lastLifer
  ) {
    const first = disc.firstLifer;
    const last = disc.lastLifer;
    const isBaseline = disc.isBaselineFirstYearInExport;

    const firstDateLabel = formatMonthDay(
      first.firstObservedMonth,
      first.firstObservedDayOfMonth,
      locale
    );
    const lastDateLabel = formatMonthDay(
      last.firstObservedMonth,
      last.firstObservedDayOfMonth,
      locale
    );

    const firstSticker = resolveBirdSticker(
      first.speciesBinomial,
      first.commonName,
      first.family
    );
    const lastSticker = resolveBirdSticker(
      last.speciesBinomial,
      last.commonName,
      last.family
    );

    const firstLocationLine = formatFullGeographicContext({
      locationName: first.locationName,
      county: first.county,
      stateProvince: first.stateProvince,
      countryCode: first.countryCode,
      countryName: first.countryName
    });
    const lastLocationLine = formatFullGeographicContext({
      locationName: last.locationName,
      county: last.county,
      stateProvince: last.stateProvince,
      countryCode: last.countryCode,
      countryName: last.countryName
    });

    rawCards.push({
      cardId: 'first_and_final_lifer',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'lifer_bookends',
      eyebrow: cardsMsg.first_and_final_lifer.eyebrow,
      title: cardsMsg.first_and_final_lifer.title,
      narrative: isBaseline
        ? formatTemplate(cardsMsg.first_and_final_lifer.inauguralYearBaselineTemplate, {
            year: safe.targetYear
          })
        : '',
      backgroundHex: '#174B3A',
      motifId: 'footprints_sprouts',
      motifSvgMarkup: getNaturalMotifSvg('footprints_sprouts'),
      status: safe.personalDiscoveries.status,
      isTiedLeader: disc.firstLifers.length > 1 || disc.lastLifers.length > 1,
      heroStat: {
        value: formatNumber(disc.newSpeciesCount, locale),
        unitLabel: cardsMsg.first_and_final_lifer.unitLabel,
        supportingLine: ''
      },
      supportingPills: [],
      spotlightPair: [
        {
          badge: cardsMsg.first_and_final_lifer.firstLiferBadge,
          title: first.commonName,
          subtitle: first.speciesBinomial,
          locationLine: firstLocationLine,
          metricValue: firstDateLabel,
          metricLabel: '',
          sticker: firstSticker
        },
        {
          badge: cardsMsg.first_and_final_lifer.finalLiferBadge,
          title: last.commonName,
          subtitle: last.speciesBinomial,
          locationLine: lastLocationLine,
          metricValue: lastDateLabel,
          metricLabel: '',
          sticker: lastSticker
        }
      ],
      sticker: firstSticker,
      contextNote: firstSticker.attributionText
    });
  }

  // ===========================================================================
  // 11. Peak Discovery Month (peak_discovery_month)
  // ===========================================================================
  if (
    isCalculableStatus(safe.personalDiscoveries.status) &&
    disc &&
    disc.newSpeciesCount >= 1 &&
    disc.peakLiferCount > 0
  ) {
    const peakMonthsLabel = formatMonthsList(disc.peakLiferMonths, locale);
    const isTied = disc.peakLiferMonths.length > 1;
    const maxLiferMonthCount = Math.max(1, disc.peakLiferCount);

    const liferBars: MonthlyBarItem[] = disc.monthlyLiferBreakdown.map((m) => {
      const monthFullName = getFullMonthName(m.month, locale);
      return {
        month: m.month,
        monthFullName,
        primaryValue: m.lifersCount,
        secondaryValue: m.cumulativeLifersCount,
        tooltipText: formatTemplate(cardsMsg.peak_discovery_month.tooltipTemplate, {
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
        isPeak:
          disc.peakLiferMonths.includes(m.month) && m.lifersCount > 0
      };
    });

    const liferWord =
      disc.peakLiferCount === 1
        ? cardsMsg.peak_discovery_month.liferSingular
        : cardsMsg.peak_discovery_month.liferPlural;
    const totalLiferWord =
      disc.newSpeciesCount === 1
        ? cardsMsg.peak_discovery_month.liferSingular.toLowerCase()
        : cardsMsg.peak_discovery_month.liferPlural.toLowerCase();

    rawCards.push({
      cardId: 'peak_discovery_month',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'bar_chart',
      eyebrow: cardsMsg.peak_discovery_month.eyebrow,
      title: cardsMsg.peak_discovery_month.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'footprints_sprouts',
      motifSvgMarkup: getNaturalMotifSvg('footprints_sprouts'),
      status: safe.personalDiscoveries.status,
      isTiedLeader: isTied,
      heroStat: {
        value: peakMonthsLabel,
        unitLabel: formatTemplate(cardsMsg.peak_discovery_month.unitLabelTemplate, {
          count: formatNumber(disc.peakLiferCount, locale),
          liferLabel: liferWord,
          lifersLabel: liferWord
        }),
        supportingLine: formatTemplate(cardsMsg.peak_discovery_month.supportingTemplate, {
          count: formatNumber(disc.newSpeciesCount, locale),
          total: formatNumber(disc.newSpeciesCount, locale),
          liferLabel: totalLiferWord,
          lifersLabel: totalLiferWord
        })
      },
      supportingPills: [],
      monthlyChart: {
        chartHeading: cardsMsg.peak_discovery_month.chartHeading,
        chartTitle: cardsMsg.peak_discovery_month.chartTitle,
        bars: liferBars
      },
      contextNote: null
    });
  }

  // ===========================================================================
  // 12. Where You Looked Up (where_you_looked_up) — World Map + Top 3 Countries
  // ===========================================================================
  if (
    isCalculableStatus(safe.geographicSummary.locations.status) &&
    locVal &&
    locVal.uniqueLocationsCount > 0
  ) {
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

    let currentRank = 1;
    const topCountriesRanking: StoryListEntry[] = topThreeCountries.map(
      (c, idx, arr) => {
        const prev = idx > 0 ? (arr[idx - 1] ?? null) : null;
        const isTiedWithPrevious =
          prev !== null && prev.uniqueSpeciesCount === c.uniqueSpeciesCount;
        if (idx > 0 && !isTiedWithPrevious) {
          currentRank = idx + 1;
        }
        const chkWord =
          c.checklistsCount === 1
            ? cardsMsg.where_you_looked_up.checklistSingular
            : cardsMsg.where_you_looked_up.checklistPlural;
        const liferWord =
          c.lifersCount === 1
            ? cardsMsg.where_you_looked_up.liferSingular
            : cardsMsg.where_you_looked_up.liferPlural;
        return {
          rank: currentRank,
          isTiedWithPrevious,
          flagEmoji: getCountryFlagEmoji(c.countryCode),
          primaryLabel: c.countryName,
          secondaryLabel: formatTemplate(cardsMsg.where_you_looked_up.checklistsBadgeTemplate, {
            count: formatNumber(c.checklistsCount, locale),
            checklistsLabel: chkWord
          }),
          metricBadge: formatTemplate(cardsMsg.where_you_looked_up.speciesBadgeTemplate, {
            count: formatNumber(c.uniqueSpeciesCount, locale)
          }),
          subMetricBadge: formatTemplate(cardsMsg.where_you_looked_up.lifersBadgeTemplate, {
            count: formatNumber(c.lifersCount, locale),
            lifersLabel: liferWord
          })
        };
      }
    );

    const locWord =
      locVal.uniqueLocationsCount === 1
        ? cardsMsg.where_you_looked_up.locationSingular
        : cardsMsg.where_you_looked_up.locationPlural;
    const regWord =
      regionsCount === 1
        ? cardsMsg.where_you_looked_up.regionSingular
        : cardsMsg.where_you_looked_up.regionPlural;
    const countryWord =
      countriesCount === 1
        ? cardsMsg.where_you_looked_up.countrySingular
        : cardsMsg.where_you_looked_up.countryPlural;

    const unitLabel =
      countriesCount > 0
        ? formatTemplate(cardsMsg.where_you_looked_up.unitLabelFullTemplate, {
            regionsCount: formatNumber(regionsCount, locale),
            regionsLabel: regWord,
            countriesCount: formatNumber(countriesCount, locale),
            countriesLabel: countryWord
          })
        : formatTemplate(cardsMsg.where_you_looked_up.unitLabelFallbackTemplate, {
            year: safe.targetYear
          });

    rawCards.push({
      cardId: 'where_you_looked_up',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'world_map_footprint',
      eyebrow: cardsMsg.where_you_looked_up.eyebrow,
      title: cardsMsg.where_you_looked_up.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: safe.geographicSummary.locations.status,
      isTiedLeader: false,
      heroStat: {
        value: `${formatNumber(locVal.uniqueLocationsCount, locale)} ${locWord}.`,
        unitLabel,
        supportingLine: ''
      },
      supportingPills: [],
      visitedCountryCodes,
      topCountryCodes,
      rankedList: topCountriesRanking,
      contextNote: null
    });
  }

  // ===========================================================================
  // 13. Favorite Patch (favorite_patch) — Separate from Richest Birding Hotspot
  // ===========================================================================
  if (
    isCalculableStatus(safe.geographicSummary.locations.status) &&
    locVal &&
    locVal.mostVisitedLocation
  ) {
    const patch = locVal.mostVisitedLocation;
    const isTied = locVal.tiedMostVisitedLocations.length > 1;
    const regionDisplay = formatIsoRegionDisplay(patch.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(patch.countryCode);
    const patchName =
      patch.locationName ??
      regionDisplay ??
      patch.countryName ??
      cardsMsg.favorite_patch.fallbackPatchName;
    const visitRangeLabel = formatDateRangeWithDays(
      patch.firstVisitMonth,
      patch.firstVisitDayOfMonth,
      patch.lastVisitMonth,
      patch.lastVisitDayOfMonth,
      locale
    );

    const topSp = patch.topSpecies;
    const sticker = topSp
      ? resolveBirdSticker(
          topSp.speciesBinomial,
          topSp.commonName,
          topSp.family
        )
      : undefined;

    const visitCount =
      patch.visitDaysCount > 0 ? patch.visitDaysCount : patch.checklistsCount;
    const checklistsCount = patch.checklistsCount;

    const visitWord =
      visitCount === 1
        ? cardsMsg.favorite_patch.visitSingular
        : cardsMsg.favorite_patch.visitPlural;
    const visitCountWord =
      visitCount === 1
        ? cardsMsg.favorite_patch.visitCountSingular
        : cardsMsg.favorite_patch.visitCountPlural;
    const chkWord =
      checklistsCount === 1
        ? cardsMsg.favorite_patch.checklistSingular
        : cardsMsg.favorite_patch.checklistPlural;

    rawCards.push({
      cardId: 'favorite_patch',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'location_protagonist',
      eyebrow: cardsMsg.favorite_patch.eyebrow,
      title: cardsMsg.favorite_patch.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: safe.geographicSummary.locations.status,
      isTiedLeader: isTied,
      heroStat: {
        value: patchName,
        unitLabel: formatTemplate(cardsMsg.favorite_patch.unitLabelTemplate, {
          count: formatNumber(visitCount, locale),
          visitLabel: visitWord,
          year: safe.targetYear
        }),
        supportingLine: visitRangeLabel
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName: patchName,
        countyName: patch.county,
        regionDisplay,
        countryCode: patch.countryCode,
        countryName: patch.countryName,
        flagEmoji,
        dateRangeOrDateLabel: formatTemplate(cardsMsg.favorite_patch.visitedDateRangeTemplate, {
          dateRange: visitRangeLabel,
          range: visitRangeLabel
        }),
        primaryBadgeLabel: cardsMsg.favorite_patch.primaryBadgeLabel,
        primaryBadgeValue: `${formatNumber(visitCount, locale)} ${visitCountWord}`,
        secondaryBadgeLabel: cardsMsg.favorite_patch.secondaryBadgeLabel,
        secondaryBadgeValue: `${formatNumber(checklistsCount, locale)} ${chkWord}`
      },
      spotlightPair: topSp
        ? [
            {
              badge: cardsMsg.favorite_patch.mostFrequentSpeciesBadge,
              title: topSp.commonName,
              subtitle: topSp.speciesBinomial,
              metricValue: '',
              metricLabel: '',
              sticker
            }
          ]
        : undefined,
      sticker,
      contextNote: sticker ? sticker.attributionText : null
    });
  }

  // ===========================================================================
  // 14. Richest Birding Hotspot (richest_hotspot) — Calculated independently
  // ===========================================================================
  if (
    isCalculableStatus(safe.geographicSummary.locations.status) &&
    locVal &&
    locVal.mostDiverseLocation
  ) {
    const hotspot = locVal.mostDiverseLocation;
    const isTied = locVal.tiedMostDiverseLocations.length > 1;
    const regionDisplay = formatIsoRegionDisplay(hotspot.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(hotspot.countryCode);
    const hotspotName =
      hotspot.locationName ??
      regionDisplay ??
      hotspot.countryName ??
      cardsMsg.richest_hotspot.fallbackHotspotName;
    const visitRangeLabel = formatDateRangeWithDays(
      hotspot.firstVisitMonth,
      hotspot.firstVisitDayOfMonth,
      hotspot.lastVisitMonth,
      hotspot.lastVisitDayOfMonth,
      locale
    );

    const topSpeciesNodes: StorySpotlightNode[] = hotspot.topThreeSpecies
      .slice(0, 3)
      .map((sp, idx) => ({
        badge: formatTemplate(cardsMsg.richest_hotspot.topSpeciesRankBadgeTemplate, {
          rank: idx + 1
        }),
        title: sp.commonName,
        subtitle: sp.speciesBinomial,
        metricValue: '',
        metricLabel: '',
        sticker: resolveBirdSticker(sp.speciesBinomial, sp.commonName, sp.family)
      }));
    const leadSticker = topSpeciesNodes[0]?.sticker;

    rawCards.push({
      cardId: 'richest_hotspot',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'location_protagonist',
      eyebrow: cardsMsg.richest_hotspot.eyebrow,
      title: cardsMsg.richest_hotspot.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: safe.geographicSummary.locations.status,
      isTiedLeader: isTied,
      heroStat: {
        value: hotspotName,
        unitLabel: formatTemplate(cardsMsg.richest_hotspot.unitLabelTemplate, {
          count: formatNumber(hotspot.uniqueSpeciesCount, locale)
        }),
        supportingLine: ''
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName,
        countyName: hotspot.county,
        regionDisplay,
        countryCode: hotspot.countryCode,
        countryName: hotspot.countryName,
        flagEmoji,
        dateRangeOrDateLabel: formatTemplate(cardsMsg.richest_hotspot.visitedDateRangeTemplate, {
          dateRange: visitRangeLabel,
          range: visitRangeLabel
        }),
        primaryBadgeLabel: cardsMsg.richest_hotspot.primaryBadgeLabel,
        primaryBadgeValue: formatTemplate(cardsMsg.richest_hotspot.speciesBadgeTemplate, {
          count: formatNumber(hotspot.uniqueSpeciesCount, locale)
        })
      },
      spotlightPair: topSpeciesNodes.length > 0 ? topSpeciesNodes : undefined,
      sticker: leadSticker,
      contextNote: leadSticker ? leadSticker.attributionText : null
    });
  }

  // ===========================================================================
  // 15. Most Active Month (most_active_month)
  // ===========================================================================
  if (
    isCalculableStatus(safe.temporalRhythm.status) &&
    temp &&
    temp.peakChecklistsMonth !== null
  ) {
    const peakMonthsLabel = formatMonthsList(temp.tiedPeakChecklistsMonths, locale);
    const isTied = temp.tiedPeakChecklistsMonths.length > 1;
    const peakEntry =
      temp.monthlyBreakdown.find(
        (m) => m.month === temp.peakChecklistsMonth
      ) ?? null;
    const maxMonthChecklists = Math.max(
      1,
      ...temp.monthlyBreakdown.map((m) => m.checklistsCount)
    );

    const bars: MonthlyBarItem[] = temp.monthlyBreakdown.map((m) => {
      const monthFullName = getFullMonthName(m.month, locale);
      return {
        month: m.month,
        monthFullName,
        primaryValue: m.checklistsCount,
        secondaryValue: m.uniqueSpeciesCount,
        tooltipText: formatTemplate(cardsMsg.most_active_month.tooltipTemplate, {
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
        isPeak:
          temp.tiedPeakChecklistsMonths.includes(m.month) &&
          m.checklistsCount > 0
      };
    });

    rawCards.push({
      cardId: 'most_active_month',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'bar_chart',
      eyebrow: cardsMsg.most_active_month.eyebrow,
      title: cardsMsg.most_active_month.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.temporalRhythm.status,
      isTiedLeader: isTied,
      heroStat: {
        value: peakMonthsLabel,
        unitLabel: formatTemplate(cardsMsg.most_active_month.unitLabelTemplate, {
          count: formatNumber(peakEntry?.checklistsCount ?? 0, locale)
        }),
        supportingLine: formatTemplate(cardsMsg.most_active_month.supportingTemplate, {
          count: formatNumber(peakEntry?.uniqueSpeciesCount ?? 0, locale)
        })
      },
      supportingPills: [],
      monthlyChart: {
        chartHeading: cardsMsg.most_active_month.chartHeading,
        chartTitle: cardsMsg.most_active_month.chartTitle,
        bars
      },
      contextNote: null
    });
  }

  // ===========================================================================
  // 16. Peak Species Day (peak_species_day) — Lifers that day + Top species sticker
  // ===========================================================================
  if (
    isCalculableStatus(safe.dailyRecords.status) &&
    dailyVal?.bigDayBySpecies &&
    dailyVal.bigDayBySpecies.uniqueSpeciesCount >= 2
  ) {
    const bigDay = dailyVal.bigDayBySpecies;
    const tiedDays = dailyVal.tiedBigDaysBySpecies;
    const isTied = tiedDays.length > 1;
    const dateLabel = formatMonthDay(bigDay.month, bigDay.dayOfMonth, locale);
    const tiedDatesLabel = isTied
      ? tiedDays
          .slice(0, 3)
          .map((d) => formatMonthDay(d.month, d.dayOfMonth, locale))
          .join(', ')
      : dateLabel;

    const topSp = bigDay.topSpeciesByIndividualsOnDay;
    const tiedSpOnDay = bigDay.tiedTopSpeciesByIndividualsOnDay;
    const tiedSpDisplay = formatTiedSpeciesNames(tiedSpOnDay, locale);
    const sticker = topSp
      ? resolveBirdSticker(
          topSp.speciesBinomial,
          topSp.commonName,
          topSp.family
        )
      : undefined;
    const bigDayRegionDisplay = formatIsoRegionDisplay(
      bigDay.stateProvinceCode ?? bigDay.stateProvinceCodes[0]
    );
    const bigDayFlagEmoji = getCountryFlagEmoji(bigDay.countryCode);
    const bigDayHotspotName =
      bigDay.primaryLocationName ??
      bigDayRegionDisplay ??
      bigDay.countryName ??
      null;

    const chkWord =
      bigDay.checklistsCount === 1
        ? cardsMsg.peak_species_day.checklistSingular
        : cardsMsg.peak_species_day.checklistPlural;
    const liferWord =
      bigDay.lifersCountOnDay === 1
        ? cardsMsg.peak_species_day.newLiferSingular
        : cardsMsg.peak_species_day.newLiferPlural;

    rawCards.push({
      cardId: 'peak_species_day',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'illustrated_spotlight',
      eyebrow: cardsMsg.peak_species_day.eyebrow,
      title: cardsMsg.peak_species_day.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: safe.dailyRecords.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatTemplate(cardsMsg.peak_species_day.heroValueTemplate, {
          count: formatNumber(bigDay.uniqueSpeciesCount, locale)
        }),
        unitLabel: formatTemplate(cardsMsg.peak_species_day.unitLabelTemplate, {
          date: tiedDatesLabel
        }),
        supportingLine: topSp
          ? ''
          : formatTemplate(cardsMsg.peak_species_day.supportingTemplate, {
              checklists: formatNumber(bigDay.checklistsCount, locale),
              checklistsLabel: chkWord,
              lifers: formatNumber(bigDay.lifersCountOnDay, locale),
              lifersLabel: liferWord
            })
      },
      supportingPills: [],
      locationShowcase: bigDayHotspotName
        ? {
            hotspotName: bigDayHotspotName,
            countyName: bigDay.county,
            regionDisplay: bigDayRegionDisplay,
            countryCode: bigDay.countryCode,
            countryName: bigDay.countryName,
            flagEmoji: bigDayFlagEmoji,
            dateRangeOrDateLabel:
              bigDay.locationNames.length > 1
                ? formatTemplate(cardsMsg.peak_species_day.multipleHotspotsTemplate, {
                    count: bigDay.locationNames.length,
                    date: dateLabel
                  })
                : dateLabel,
            primaryBadgeLabel: cardsMsg.peak_species_day.primaryBadgeLabel,
            primaryBadgeValue: formatTemplate(cardsMsg.peak_species_day.heroValueTemplate, {
              count: formatNumber(bigDay.uniqueSpeciesCount, locale)
            })
          }
        : undefined,
      spotlightPair: topSp
        ? [
            {
              badge:
                tiedSpOnDay.length > 1
                  ? formatTemplate(cardsMsg.peak_species_day.mostAbundantDayTiedBadgeTemplate, {
                      count: tiedSpOnDay.length
                    })
                  : cardsMsg.peak_species_day.mostAbundantDayBadge,
              title: tiedSpDisplay.commonNamesLine,
              subtitle: tiedSpDisplay.scientificNamesLine,
              metricValue:
                topSp.quantifiedIndividualsSum > 0
                  ? formatNumber(topSp.quantifiedIndividualsSum, locale)
                  : formatTemplate(cardsMsg.peak_species_day.presenceListsTemplate, {
                      count: topSp.checklistsCountOnDay
                    }),
              metricLabel:
                topSp.quantifiedIndividualsSum > 0
                  ? cardsMsg.peak_species_day.individualsMetricLabel
                  : cardsMsg.peak_species_day.presenceRecordsMetricLabel,
              sticker
            },
            {
              badge: cardsMsg.peak_species_day.lifersOnPeakDayBadge,
              title: `${formatNumber(bigDay.lifersCountOnDay, locale)} ${liferWord}`,
              subtitle: cardsMsg.peak_species_day.firstEverLifeObsSubtitle,
              metricValue: formatNumber(bigDay.checklistsCount, locale),
              metricLabel: chkWord
            }
          ]
        : undefined,
      sticker,
      contextNote: sticker ? sticker.attributionText : null
    });
  }

  // ===========================================================================
  // 17. Most Productive Day (most_productive_day) — 532 birds + Location details
  // ===========================================================================
  if (
    isCalculableStatus(safe.dailyRecords.status) &&
    dailyVal?.mostProductiveDayByIndividuals &&
    dailyVal.mostProductiveDayByIndividuals.quantifiedIndividualsSum >= 2
  ) {
    const prodDay = dailyVal.mostProductiveDayByIndividuals;
    const tiedDays = dailyVal.tiedMostProductiveDaysByIndividuals;
    const isTied = tiedDays.length > 1;
    const dateLabel = formatMonthDay(prodDay.month, prodDay.dayOfMonth, locale);
    const regionDisplay = formatIsoRegionDisplay(prodDay.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(prodDay.countryCode);
    const hotspotName =
      prodDay.primaryLocationName ??
      regionDisplay ??
      prodDay.countryName ??
      cardsMsg.most_productive_day.fallbackLocationName;

    const chkWord =
      prodDay.checklistsCount === 1
        ? cardsMsg.most_productive_day.checklistSingular
        : cardsMsg.most_productive_day.checklistPlural;

    rawCards.push({
      cardId: 'most_productive_day',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'location_protagonist',
      eyebrow: cardsMsg.most_productive_day.eyebrow,
      title: cardsMsg.most_productive_day.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: safe.dailyRecords.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatTemplate(cardsMsg.most_productive_day.heroValueTemplate, {
          count: formatNumber(prodDay.quantifiedIndividualsSum, locale)
        }),
        unitLabel: formatTemplate(cardsMsg.most_productive_day.unitLabelTemplate, {
          date: dateLabel
        }),
        supportingLine: formatTemplate(cardsMsg.most_productive_day.supportingTemplate, {
          species: formatNumber(prodDay.uniqueSpeciesCount, locale),
          checklists: formatNumber(prodDay.checklistsCount, locale),
          checklistsLabel: chkWord
        })
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName,
        countyName: prodDay.county,
        regionDisplay,
        countryCode: prodDay.countryCode,
        countryName: prodDay.countryName,
        flagEmoji,
        dateRangeOrDateLabel: dateLabel,
        primaryBadgeLabel: cardsMsg.most_productive_day.primaryBadgeLabel,
        primaryBadgeValue: formatTemplate(cardsMsg.most_productive_day.heroValueTemplate, {
          count: formatNumber(prodDay.quantifiedIndividualsSum, locale)
        }),
        secondaryBadgeLabel: cardsMsg.most_productive_day.secondaryBadgeLabel,
        secondaryBadgeValue: formatTemplate(cardsMsg.most_productive_day.secondaryBadgeValueTemplate, {
          species: formatNumber(prodDay.uniqueSpeciesCount, locale),
          checklists: formatNumber(prodDay.checklistsCount, locale),
          checklistsLabel: chkWord
        })
      },
      contextNote: null
    });
  }

  // ===========================================================================
  // 18. Early Birder (early_birder) — Specific earliest checklist & species sticker
  // ===========================================================================
  if (
    isCalculableStatus(safe.diurnalRhythm.status) &&
    diurn &&
    diurn.earliestChecklists.length > 0
  ) {
    const earlyChk = diurn.earliestChecklists[0]!;
    const isTied = diurn.earliestChecklists.length > 1;
    const clockStr = formatMinutesAsClock(earlyChk.startTimeMinutes);
    const dateLabel = formatMonthDay(earlyChk.month, earlyChk.dayOfMonth, locale);
    const regionDisplay = formatIsoRegionDisplay(earlyChk.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(earlyChk.countryCode);
    const hotspotName =
      earlyChk.locationName ??
      regionDisplay ??
      earlyChk.countryName ??
      cardsMsg.early_birder.fallbackLocationName;

    const topSp = earlyChk.topSpeciesByIndividuals;
    const tiedSp = earlyChk.tiedTopSpeciesByIndividuals;
    const tiedSpDisplay = formatTiedSpeciesNames(tiedSp, locale);
    const sticker = topSp
      ? resolveBirdSticker(
          topSp.speciesBinomial,
          topSp.commonName,
          topSp.family
        )
      : undefined;

    const earlyQuantifiedSum = earlyChk.quantifiedIndividualsSum ?? 0;
    const individualsLabel =
      earlyQuantifiedSum > 0
        ? locale === 'es-419'
          ? `${formatNumber(earlyQuantifiedSum, locale)} individuos`
          : `${formatNumber(earlyQuantifiedSum, locale)} individuals`
        : earlyChk.xCountSpeciesCount > 0
          ? locale === 'es-419'
            ? 'Lista con registros de presencia'
            : 'Checklist with presence-only records'
          : locale === 'es-419'
            ? '0 individuos'
            : '0 individuals';

    const earlySpeciesDisplay =
      earlyChk.uniqueSpeciesCount === 1
        ? locale === 'es-419'
          ? '1 especie'
          : '1 species'
        : locale === 'es-419'
          ? `${formatNumber(earlyChk.uniqueSpeciesCount, locale)} especies`
          : `${formatNumber(earlyChk.uniqueSpeciesCount, locale)} species`;

    const topSpCount = topSp?.quantifiedIndividualsCount ?? 0;

    rawCards.push({
      cardId: 'early_birder',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'diurnal_extreme',
      diurnalTheme: 'dawn',
      eyebrow: cardsMsg.early_birder.eyebrow,
      title: cardsMsg.early_birder.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.diurnalRhythm.status,
      isTiedLeader: isTied,
      heroStat: {
        value: clockStr,
        unitLabel: formatTemplate(cardsMsg.early_birder.unitLabelTemplate, {
          date: dateLabel
        }),
        supportingLine: formatTemplate(cardsMsg.early_birder.supportingTemplate, {
          species: earlySpeciesDisplay,
          individualsLabel
        })
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName,
        countyName: earlyChk.county,
        regionDisplay,
        countryCode: earlyChk.countryCode,
        countryName: earlyChk.countryName,
        flagEmoji,
        dateRangeOrDateLabel: formatTemplate(cardsMsg.early_birder.locationDateAtTimeTemplate, {
          date: dateLabel,
          time: clockStr
        }),
        primaryBadgeLabel: cardsMsg.early_birder.primaryBadgeLabel,
        primaryBadgeValue: earlySpeciesDisplay,
        secondaryBadgeLabel: cardsMsg.early_birder.secondaryBadgeLabel,
        secondaryBadgeValue: individualsLabel
      },
      spotlightPair: topSp
        ? [
            {
              badge:
                tiedSp.length > 1
                  ? formatTemplate(cardsMsg.early_birder.topSpeciesTiedBadgeTemplate, {
                      count: tiedSp.length
                    })
                  : cardsMsg.early_birder.topSpeciesBadge,
              title: tiedSpDisplay.commonNamesLine,
              subtitle: tiedSpDisplay.scientificNamesLine,
              metricValue:
                topSpCount > 0
                  ? formatNumber(topSpCount, locale)
                  : 'X',
              metricLabel:
                topSpCount > 0
                  ? locale === 'es-419'
                    ? 'individuos'
                    : 'individuals'
                  : locale === 'es-419'
                    ? 'registro de presencia'
                    : 'presence record',
              sticker
            },
            {
              badge: cardsMsg.early_birder.dawnLocationBadge,
              title: hotspotName,
              subtitle: [earlyChk.county, regionDisplay, earlyChk.countryName]
                .filter(Boolean)
                .join(' · '),
              metricValue: flagEmoji || (earlyChk.countryCode ?? ''),
              metricLabel: earlyChk.countryName ?? cardsMsg.early_birder.countryMetricLabel
            }
          ]
        : undefined,
      sticker,
      contextNote: sticker ? sticker.attributionText : null
    });
  }

  // ===========================================================================
  // 19. Night Owl (night_owl) — Specific latest checklist & species sticker
  // ===========================================================================
  if (
    isCalculableStatus(safe.diurnalRhythm.status) &&
    diurn &&
    diurn.latestChecklists.length > 0
  ) {
    const lateChk = diurn.latestChecklists[0]!;
    const isTied = diurn.latestChecklists.length > 1;
    const clockStr = formatMinutesAsClock(lateChk.startTimeMinutes);
    const dateLabel = formatMonthDay(lateChk.month, lateChk.dayOfMonth, locale);
    const regionDisplay = formatIsoRegionDisplay(lateChk.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(lateChk.countryCode);
    const hotspotName =
      lateChk.locationName ??
      regionDisplay ??
      lateChk.countryName ??
      cardsMsg.night_owl.fallbackLocationName;

    const topSp = lateChk.topSpeciesByIndividuals;
    const tiedSp = lateChk.tiedTopSpeciesByIndividuals;
    const tiedSpDisplay = formatTiedSpeciesNames(tiedSp, locale);
    const sticker = topSp
      ? resolveBirdSticker(
          topSp.speciesBinomial,
          topSp.commonName,
          topSp.family
        )
      : undefined;

    const lateQuantifiedSum = lateChk.quantifiedIndividualsSum ?? 0;
    const individualsLabel =
      lateQuantifiedSum > 0
        ? locale === 'es-419'
          ? `${formatNumber(lateQuantifiedSum, locale)} individuos`
          : `${formatNumber(lateQuantifiedSum, locale)} individuals`
        : lateChk.xCountSpeciesCount > 0
          ? locale === 'es-419'
            ? 'Lista con registros de presencia'
            : 'Checklist with presence-only records'
          : locale === 'es-419'
            ? '0 individuos'
            : '0 individuals';

    const lateSpeciesDisplay =
      lateChk.uniqueSpeciesCount === 1
        ? locale === 'es-419'
          ? '1 especie'
          : '1 species'
        : locale === 'es-419'
          ? `${formatNumber(lateChk.uniqueSpeciesCount, locale)} especies`
          : `${formatNumber(lateChk.uniqueSpeciesCount, locale)} species`;

    const topSpCount = topSp?.quantifiedIndividualsCount ?? 0;

    rawCards.push({
      cardId: 'night_owl',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'diurnal_extreme',
      diurnalTheme: 'night',
      eyebrow: cardsMsg.night_owl.eyebrow,
      title: cardsMsg.night_owl.title,
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.diurnalRhythm.status,
      isTiedLeader: isTied,
      heroStat: {
        value: clockStr,
        unitLabel: formatTemplate(cardsMsg.night_owl.unitLabelTemplate, {
          date: dateLabel
        }),
        supportingLine: formatTemplate(cardsMsg.night_owl.supportingTemplate, {
          species: lateSpeciesDisplay,
          individualsLabel
        })
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName,
        countyName: lateChk.county,
        regionDisplay,
        countryCode: lateChk.countryCode,
        countryName: lateChk.countryName,
        flagEmoji,
        dateRangeOrDateLabel: formatTemplate(cardsMsg.night_owl.locationDateAtTimeTemplate, {
          date: dateLabel,
          time: clockStr
        }),
        primaryBadgeLabel: cardsMsg.night_owl.primaryBadgeLabel,
        primaryBadgeValue: lateSpeciesDisplay,
        secondaryBadgeLabel: cardsMsg.night_owl.secondaryBadgeLabel,
        secondaryBadgeValue: individualsLabel
      },
      spotlightPair: topSp
        ? [
            {
              badge:
                tiedSp.length > 1
                  ? formatTemplate(cardsMsg.night_owl.topSpeciesTiedBadgeTemplate, {
                      count: tiedSp.length
                    })
                  : cardsMsg.night_owl.topSpeciesBadge,
              title: tiedSpDisplay.commonNamesLine,
              subtitle: tiedSpDisplay.scientificNamesLine,
              metricValue:
                topSpCount > 0
                  ? formatNumber(topSpCount, locale)
                  : 'X',
              metricLabel:
                topSpCount > 0
                  ? locale === 'es-419'
                    ? 'individuos'
                    : 'individuals'
                  : locale === 'es-419'
                    ? 'registro de presencia'
                    : 'presence record',
              sticker
            },
            {
              badge: cardsMsg.night_owl.nocturnalLocationBadge,
              title: hotspotName,
              subtitle: [lateChk.county, regionDisplay, lateChk.countryName]
                .filter(Boolean)
                .join(' · '),
              metricValue: flagEmoji || (lateChk.countryCode ?? ''),
              metricLabel: lateChk.countryName ?? cardsMsg.night_owl.countryMetricLabel
            }
          ]
        : undefined,
      sticker,
      contextNote: sticker ? sticker.attributionText : null
    });
  }

  // ===========================================================================
  // 20. Birding Personality (birding_personality)
  // ===========================================================================
  if (chk && chk.totalChecklists > 0) {
    const persona = resolveBirdingPersona(safe, locale);
    rawCards.push({
      cardId: 'birding_personality',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'badge_persona',
      personalityId: persona.personalityId,
      eyebrow: getMessages(locale).personalities.cardEyebrow,
      title: persona.personaTitle,
      narrative: persona.narrative,
      backgroundHex: '#174B3A',
      motifId: persona.motifId,
      motifSvgMarkup: getNaturalMotifSvg(persona.motifId),
      status: 'calculable',
      isTiedLeader: false,
      heroStat: {
        value: persona.personaTitle,
        unitLabel: persona.tagline,
        supportingLine: persona.archetypeSubtitle
      },
      supportingPills: [],
      contextNote: null
    });
  }

  rawCards.sort(
    (a, b) =>
      (CANONICAL_STORY_ORDER_INDEX.get(a.cardId) ?? Number.MAX_SAFE_INTEGER) -
      (CANONICAL_STORY_ORDER_INDEX.get(b.cardId) ?? Number.MAX_SAFE_INTEGER)
  );

  const totalSteps = rawCards.length;
  const cards: WrappedStoryCard[] = rawCards.map((c, idx) => ({
    ...c,
    locale: c.locale ?? locale,
    stepNumber: idx + 1,
    totalSteps
  }));

  return {
    targetYear: safe.targetYear,
    availableYearsDesc: safe.availableYearsDesc,
    temporalContext: safe.temporalContext,
    temporalContextBadge,
    includeLocationNames,
    locale,
    speciesNamePreference,
    cards,
    shareSafeMetrics: safe
  };
}
