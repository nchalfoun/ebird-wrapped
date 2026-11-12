import { toShareSafeMetrics } from '../08-metrics-engine/metricsEngine';
import {
  formatFullGeographicContext,
  formatIsoRegionDisplay,
  getCountryFlagEmoji
} from '../10-story-player/worldMapSvg';
import { resolveBirdSticker } from '../12-sticker-resolver/stickerResolver';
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

function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

function formatKmOneDecimal(km: number): string {
  return `${km.toFixed(1)} km`;
}

function getFullMonthName(month: number | null): string {
  if (month === null || month < 1 || month > 12) {
    return 'Unknown Month';
  }
  return MONTH_FULL_NAMES[month - 1] ?? 'Unknown Month';
}

function formatTemporalContextBadge(
  context: YearTemporalContext,
  targetYear: number
): string {
  if (context === 'current_calendar_year_in_progress') {
    return `${targetYear} Wrapped · Year in Progress`;
  }
  return `${targetYear} eBird Wrapped`;
}

export function formatMonthRange(
  startMonth: number | null,
  endMonth: number | null
): string {
  if (startMonth === null || endMonth === null) {
    return 'Throughout the year';
  }
  const s = getFullMonthName(startMonth);
  const e = getFullMonthName(endMonth);
  return startMonth === endMonth ? s : `${s} to ${e}`;
}

export function formatMonthDay(
  month: number | null,
  dayOfMonth: number | null
): string {
  if (month === null || month < 1 || month > 12) {
    return 'During the year';
  }
  const monthLabel = getFullMonthName(month);
  if (dayOfMonth === null || dayOfMonth < 1 || dayOfMonth > 31) {
    return monthLabel;
  }
  return `${monthLabel} ${dayOfMonth}`;
}

export function formatDateRangeWithDays(
  startMonth: number | null,
  startDay: number | null,
  endMonth: number | null,
  endDay: number | null
): string {
  if (startMonth === null || endMonth === null) {
    return 'Throughout the year';
  }
  const startStr = formatMonthDay(startMonth, startDay);
  const endStr = formatMonthDay(endMonth, endDay);
  if (startStr === endStr) {
    return startStr;
  }
  return `${startStr} – ${endStr}`;
}

export function formatMonthsList(months: readonly number[]): string {
  if (months.length === 0) return 'None';
  const labels = months.map((m) => getFullMonthName(m));
  if (labels.length === 1) return labels[0]!;
  if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;
  return `${labels.slice(0, -1).join(', ')} & ${labels[labels.length - 1]}`;
}

function formatMinutesAsClock(minutesSinceMidnight: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutesSinceMidnight)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function parseFamilyDisplay(rawFamily: string): {
  shortName: string;
  groupDescription: string;
} {
  const match = rawFamily.match(/^([^(]+)\(([^)]+)\)/);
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
  }[]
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
  return {
    commonNamesLine: `${firstTwo.map((s) => s.commonName).join(' · ')} (+${extraCount} tied)`,
    scientificNamesLine: `${firstTwo.map((s) => s.speciesBinomial).join(' · ')} (+${extraCount} more)`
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
  safe: ShareSafeAnnualWrappedMetrics
): BirdingPersonaResolution {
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
        personaTitle: 'The Horizon Seeker',
        archetypeSubtitle: 'Wide-Ranging Field Explorer',
        tagline: `${formatNumber(uniqueLocations)} birding locations across ${uniqueRegions} ${uniqueRegions === 1 ? 'region' : 'regions'} and ${uniqueCountries} ${uniqueCountries === 1 ? 'country' : 'countries'}`,
        narrative: `Your binoculars never stayed in one place for long. Across ${safe.targetYear}, curiosity carried you from one habitat to the next, turning unfamiliar horizons into a living field guide.`,
        motifId: 'topographic_lines'
      }
    },
    {
      score: pioneerScore,
      resolution: {
        personalityId: 'life_list_pioneer',
        personaTitle: 'The Life-List Pioneer',
        archetypeSubtitle: 'Collector of First Encounters',
        tagline: `${formatNumber(newLifers)} brand-new lifers (${Math.round(liferSharePct)}% of your ${safe.targetYear} species)`,
        narrative: `Discovery defined your ${safe.targetYear} season. Nearly every trail, wetland, and forest edge held the quiet thrill of meeting a species for the very first time.`,
        motifId: 'footprints_sprouts'
      }
    },
    {
      score: guardianScore,
      resolution: {
        personalityId: 'local_guardian',
        personaTitle: 'The Local Guardian',
        archetypeSubtitle: 'Keeper of the Home Patch',
        tagline: `${Math.round(topPatchSharePct)}% of your checklists logged at ${mostVisitedLoc?.locationName ?? 'your favorite patch'}`,
        narrative: `You know the subtle seasonal shifts of home ground better than anyone. Returning again and again in ${safe.targetYear} revealed how deeply one place can come alive across the year.`,
        motifId: 'leaves_branch'
      }
    },
    {
      score: streakerScore,
      resolution: {
        personalityId: 'relentless_streaker',
        personaTitle: 'The Relentless Streaker',
        archetypeSubtitle: 'Unbroken Daily Momentum',
        tagline: `${longestStreak}-day consecutive streak across ${formatNumber(activeDays)} active days`,
        narrative: `Rain or shine, stepping out to listen became part of your daily rhythm in ${safe.targetYear}. One morning led naturally into the next, weaving ordinary days into a continuous thread of observation.`,
        motifId: 'celestial_cycles'
      }
    },
    {
      score: sentinelScore,
      resolution: {
        personalityId: 'dawn_dusk_sentinel',
        personaTitle: 'The Dawn & Dusk Sentinel',
        archetypeSubtitle: 'Chaser of Twilight Choruses',
        tagline: `Out in the field from ${formatMinutesAsClock(diurn?.earliestChecklistStartMinutes ?? 360)} to ${formatMinutesAsClock(diurn?.latestChecklistStartMinutes ?? 1200)}`,
        narrative: `While the rest of the world was still asleep or winding down, you were listening to the edges of the day — capturing both the first dawn chorus and the quiet activity after dusk in ${safe.targetYear}.`,
        motifId: 'celestial_cycles'
      }
    },
    {
      score: mindfulScore,
      resolution: {
        personalityId: 'mindful_naturalist',
        personaTitle: 'The Mindful Naturalist',
        archetypeSubtitle: 'Attentive Seasonal Observer',
        tagline: `${formatNumber(totalSpecies)} species observed across ${formatNumber(activeDays)} active days`,
        narrative: `Every walk added a quiet, meaningful page to your ${safe.targetYear} field notes — savoring familiar birds and fleeting seasonal visitors alike with steady attention.`,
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
  const safe = toShareSafeMetrics(metrics, { includeLocationNames });

  const targetYearSummary =
    safe.yearOverYear.value?.historicalYearsSummary.find(
      (item) => item.year === safe.targetYear
    ) ?? null;

  const temporalContextBadge = formatTemporalContextBadge(
    safe.temporalContext,
    safe.targetYear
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
      targetYearSummary?.lastObservedMonth ?? null
    );
    const totalSpeciesCount = div?.totalCountableSpecies ?? 0;
    const totalQuantifiedInd = topInd?.totalQuantifiedIndividualsInYear ?? 0;
    const xRecordsCount = topInd?.totalXCountObservationsInYear ?? 0;

    rawCards.push({
      cardId: 'time_well_spent',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'hero_stat',
      eyebrow: 'DAYS IN THE FIELD',
      title: 'Time Well Spent Outside',
      narrative: `You stepped out to look and listen on ${formatNumber(act.activeDaysCount)} of ${act.totalDaysInYear} calendar days (${act.activeDaysPct.toFixed(1)}% of ${safe.targetYear}), active from ${spanLabel}.`,
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.activeDaysAndStreak.status,
      isTiedLeader: false,
      heroStat: {
        value: `${formatNumber(act.activeDaysCount)} / ${act.totalDaysInYear}`,
        unitLabel: `Active Birding Days (${act.activeDaysPct.toFixed(1)}% of Year)`,
        supportingLine: ''
      },
      supportingPills: [
        {
          label: 'Checklists Submitted',
          value: formatNumber(chk.totalChecklists)
        },
        {
          label: 'Distinct Species',
          value: formatNumber(totalSpeciesCount)
        },
        {
          label: 'Individuals Counted',
          value: formatNumber(totalQuantifiedInd)
        }
      ],
      contextNote:
        xRecordsCount > 0
          ? `Individuals Counted excludes ${formatNumber(xRecordsCount)} presence-only ('X') records.`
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
      act.longestStreakEndDayOfMonth
    );
    rawCards.push({
      cardId: 'unbroken_momentum',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'hero_stat',
      eyebrow: 'DEDICATION STREAK',
      title: 'Unbroken Momentum',
      narrative: `Your longest continuous run of daily birding reached ${formatNumber(act.longestStreakDays)} consecutive calendar days (${streakDatesLabel}).`,
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: safe.activeDaysAndStreak.status,
      isTiedLeader: false,
      heroStat: {
        value: `${formatNumber(act.longestStreakDays)} days`,
        unitLabel: 'Longest Consecutive Birding Streak',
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
        ? formatMonthDay(rec.month, rec.dayOfMonth)
        : 'During the year';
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
        'Recorded Birding Location';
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
          'MOST TIME IN ONE OUTING',
          `${formatNumber(longestMin)} min`,
          'longest session',
          longestRec
        )
      );
    }
    if (hasKm && farthestKm > 0) {
      effortSpotlights.push(
        buildEffortExtremeNode(
          'FARTHEST DISTANCE IN ONE OUTING',
          formatKmOneDecimal(farthestKm),
          'single outing',
          farthestRec
        )
      );
    }

    rawCards.push({
      cardId: 'hours_and_trails',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'timeline_pair',
      eyebrow: 'FIELD EFFORT',
      title: 'Hours & Trails',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: hasHours ? dur.status : dist.status,
      isTiedLeader: false,
      heroStat: {
        value: hasHours
          ? `${formatNumber(hoursVal)} hrs`
          : formatKmOneDecimal(kmVal),
        unitLabel: hasHours
          ? 'Total Birding Time'
          : 'Total Distance Traveled',
        supportingLine: ''
      },
      secondaryHeroStat:
        hasHours && hasKm
          ? {
              value: formatKmOneDecimal(kmVal),
              unitLabel: 'Total Distance Traveled'
            }
          : undefined,
      supportingPills: [],
      spotlightPair: effortSpotlights.length > 0 ? effortSpotlights : undefined,
      contextNote:
        dur.coverage.coveragePct < 100 || dist.coverage.coveragePct < 100
          ? `Reflects checklists with recorded duration (${dur.coverage.coveragePct}%) and distance (${dist.coverage.coveragePct}%).`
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
      eyebrow: 'SPECIES COLLECTOR',
      title: 'Your Year in Feathers',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: safe.taxonomicDiversity.status,
      isTiedLeader: false,
      heroStat: {
        value: formatNumber(div.totalCountableSpecies),
        unitLabel: 'Distinct Species',
        supportingLine: ''
      },
      supportingPills: [
        {
          label: 'Active Days',
          value: formatNumber(act?.activeDaysCount ?? 0)
        },
        {
          label: 'Species / Active Day',
          value: div.speciesPerActiveDayAvg.toFixed(2)
        },
        {
          label: 'Lifers',
          value: formatNumber(disc?.newSpeciesCount ?? 0)
        }
      ],
      spotlightPair: [
        {
          badge: 'The Beginning',
          title: firstObs?.commonName ?? 'First Species',
          subtitle: firstObs?.speciesBinomial,
          metricValue: firstObs
            ? formatMonthDay(firstObs.month, firstObs.dayOfMonth)
            : 'During the year',
          metricLabel: 'First Observation',
          sticker: firstSticker
        },
        {
          badge: 'Most Seen',
          title: mostSeen?.commonName ?? 'Most Seen Species',
          subtitle: mostSeen?.speciesBinomial,
          metricValue: formatNumber(totalIndividuals),
          metricLabel: 'Individuals Recorded',
          sticker: centerSticker
        },
        {
          badge: 'The Final Chapter',
          title: lastObs?.commonName ?? 'Last Species',
          subtitle: lastObs?.speciesBinomial,
          metricValue: lastObs
            ? formatMonthDay(lastObs.month, lastObs.dayOfMonth)
            : 'During the year',
          metricLabel: 'Final Observation',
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
    const tiedDisplay = formatTiedSpeciesNames(tiedList);

    rawCards.push({
      cardId: 'every_bird_counted',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'illustrated_spotlight',
      eyebrow: 'THE BIG COUNT & MOST SEEN SPECIES',
      title: 'Every Bird Counted',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.topBirdsByIndividuals.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatNumber(topInd.totalQuantifiedIndividualsInYear),
        unitLabel: 'Individuals Counted',
        supportingLine: ''
      },
      supportingPills: [],
      spotlightPair: [
        {
          badge: isTied
            ? `MOST SEEN SPECIES (${tiedList.length} TIED)`
            : 'MOST SEEN SPECIES BY INDIVIDUAL COUNT',
          title: tiedDisplay.commonNamesLine,
          subtitle: tiedDisplay.scientificNamesLine,
          metricValue: formatNumber(mostSeen.quantifiedIndividualsSum),
          metricLabel: `individuals · ${mostSeen.activeDaysCount} ${mostSeen.activeDaysCount === 1 ? 'day' : 'days'}`,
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
      return {
        rank: currentRank,
        isTiedWithPrevious,
        primaryLabel: item.commonName,
        secondaryLabel: item.speciesBinomial,
        metricBadge: `${formatNumber(item.checklistsCount)} ${item.checklistsCount === 1 ? 'checklist' : 'checklists'}`,
        subMetricBadge: `${item.checklistFrequencyPct.toFixed(1)}% of lists`,
        sticker: itemSticker,
        confidence: item.resolutionConfidence
      };
    });

    const leadItem = topThree[0]!;
    const allThreeSameCount =
      topThree.length === 3 &&
      topThree.every((item) => item.checklistsCount === leadItem.checklistsCount);

    rawCards.push({
      cardId: 'top_three_frequent',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'top_three_species_ranking',
      eyebrow: 'MOST FREQUENT COMPANIONS',
      title: 'Top 3 Most Frequently Encountered',
      narrative: allThreeSameCount
        ? `${topThree.map((b) => b.commonName).join(', ')} shared the top spot — each appearing on ${formatNumber(leadItem.checklistsCount)} checklists (${leadItem.checklistFrequencyPct.toFixed(1)}% of your ${safe.targetYear} lists).`
        : `The species that greeted you most reliably across your ${safe.targetYear} checklists.`,
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.topBirdsByChecklists.status,
      isTiedLeader: isTied,
      heroStat: {
        value: `${formatNumber(leadItem.checklistsCount)} checklists`,
        unitLabel: `${leadItem.checklistFrequencyPct.toFixed(1)}% Checklist Frequency`,
        supportingLine: isTied
          ? `Shared across ${topChk.tiedBirdsOfTheYear.length} tied leading species`
          : `Led by ${leadItem.commonName} (${leadItem.speciesBinomial})`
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
    const dateLabel = formatMonthDay(flock.month, flock.dayOfMonth);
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
      eyebrow: 'SINGLE-CHECKLIST RECORD',
      title: 'Biggest Flock',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.topSingleFlockRecords.status,
      isTiedLeader: isTied,
      heroStat: {
        value: formatNumber(flock.maxIndividualCountInSingleObservation),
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
  // 9. Family Diversity (family_diversity) — NO generic family silhouette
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
        const parsed = parseFamilyDisplay(f.family);
        return {
          rank: currentRank,
          isTiedWithPrevious,
          primaryLabel: parsed.shortName,
          secondaryLabel: parsed.groupDescription,
          metricBadge: `${f.speciesCount} ${f.speciesCount === 1 ? 'species' : 'species'}`,
          subMetricBadge: `${formatNumber(f.checklistsCount)} ${f.checklistsCount === 1 ? 'checklist' : 'checklists'}`
        };
      });

    rawCards.push({
      cardId: 'family_diversity',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'hero_stat',
      eyebrow: 'AVIAN LINEAGES',
      title: 'Family Diversity',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: safe.taxonomicDiversity.status,
      isTiedLeader: isTied,
      heroStat: {
        value: `${formatNumber(div.uniqueFamiliesCount)} ${div.uniqueFamiliesCount === 1 ? 'family' : 'families'}`,
        unitLabel: 'Bird Families Recorded',
        supportingLine: ''
      },
      supportingPills: [],
      rankedList: famPodium,
      contextNote: null
    });
  }

  // ===========================================================================
  // 9b. The Standouts (ecological_insights) — Specimen & Sticker Showcase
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

    if (eco.tinyWonder) {
      ecologicalStandouts.push({
        categoryId: 'tiny_wonder',
        categoryLabel: 'Tiny Wonder',
        attributeLabel: formatMassGramsAttr(eco.tinyWonder.massG),
        isTied: eco.tinyWonder.species.length > 1,
        hasInferredData: eco.tinyWonder.hasInferredData,
        species: eco.tinyWonder.species.map(toStandoutSpecies)
      });
    }

    if (eco.giant) {
      ecologicalStandouts.push({
        categoryId: 'giant',
        categoryLabel: 'Giant',
        attributeLabel: formatMassKgAttr(eco.giant.massG),
        isTied: eco.giant.species.length > 1,
        hasInferredData: eco.giant.hasInferredData,
        species: eco.giant.species.map(toStandoutSpecies)
      });
    }

    if (eco.traveler) {
      ecologicalStandouts.push({
        categoryId: 'traveler',
        categoryLabel: 'Traveler',
        attributeLabel:
          eco.traveler.featuredSpecies.migrationStatus === 'migratory'
            ? 'Migratory'
            : 'Partially Migratory',
        isTied: false,
        hasInferredData: eco.traveler.hasInferredFeatured,
        species: [toStandoutSpecies(eco.traveler.featuredSpecies)]
      });
    }

    if (eco.conservationWatch) {
      ecologicalStandouts.push({
        categoryId: 'conservation_watch',
        categoryLabel: 'Conservation Watch',
        attributeLabel: eco.conservationWatch.statusLabel,
        isTied: false,
        hasInferredData: false,
        species: [toStandoutSpecies(eco.conservationWatch.featuredSpecies)]
      });
    }

    const contextNote = eco.hasAnyInferredHighlight
      ? '*Inferred trait (Huashu).'
      : null;

    rawCards.push({
      cardId: 'ecological_insights',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'ecological_insights',
      eyebrow: 'ECOLOGICAL HIGHLIGHTS',
      title: 'The Standouts',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'feather_wing',
      motifSvgMarkup: getNaturalMotifSvg('feather_wing'),
      status: safe.ecologicalInsights.status,
      isTiedLeader: ecologicalStandouts.some((item) => item.isTied),
      heroStat: {
        value: `${ecologicalStandouts.length}`,
        unitLabel:
          ecologicalStandouts.length === 1
            ? 'Standout Species'
            : 'Standout Categories',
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
      first.firstObservedDayOfMonth
    );
    const lastDateLabel = formatMonthDay(
      last.firstObservedMonth,
      last.firstObservedDayOfMonth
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
      eyebrow: 'LIFER JOURNEY',
      title: 'LIFERS',
      narrative: isBaseline
        ? `Earliest and latest species recorded in your inaugural exported year (${safe.targetYear}).`
        : '',
      backgroundHex: '#174B3A',
      motifId: 'footprints_sprouts',
      motifSvgMarkup: getNaturalMotifSvg('footprints_sprouts'),
      status: safe.personalDiscoveries.status,
      isTiedLeader: disc.firstLifers.length > 1 || disc.lastLifers.length > 1,
      heroStat: {
        value: formatNumber(disc.newSpeciesCount),
        unitLabel: 'New Species Recorded',
        supportingLine: ''
      },
      supportingPills: [],
      spotlightPair: [
        {
          badge: 'FIRST LIFER OF THE YEAR',
          title: first.commonName,
          subtitle: first.speciesBinomial,
          locationLine: firstLocationLine,
          metricValue: firstDateLabel,
          metricLabel: '',
          sticker: firstSticker
        },
        {
          badge: 'LAST LIFER OF THE YEAR',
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
    const peakMonthsLabel = formatMonthsList(disc.peakLiferMonths);
    const isTied = disc.peakLiferMonths.length > 1;
    const maxLiferMonthCount = Math.max(1, disc.peakLiferCount);

    const liferBars: MonthlyBarItem[] = disc.monthlyLiferBreakdown.map((m) => {
      const monthFullName = getFullMonthName(m.month);
      return {
        month: m.month,
        monthFullName,
        primaryValue: m.lifersCount,
        secondaryValue: m.cumulativeLifersCount,
        tooltipText: `${monthFullName}: +${m.lifersCount} lifers (${m.cumulativeLifersCount} cumulative)`,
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

    rawCards.push({
      cardId: 'peak_discovery_month',
      targetYear: safe.targetYear,
      group: 'achievement',
      layoutArchetype: 'bar_chart',
      eyebrow: 'LIFER PROGRESSION',
      title: 'Peak Discovery Month',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'footprints_sprouts',
      motifSvgMarkup: getNaturalMotifSvg('footprints_sprouts'),
      status: safe.personalDiscoveries.status,
      isTiedLeader: isTied,
      heroStat: {
        value: peakMonthsLabel,
        unitLabel: `${formatNumber(disc.peakLiferCount)} ${disc.peakLiferCount === 1 ? 'Lifer' : 'Lifers'} Added`,
        supportingLine: `${formatNumber(disc.newSpeciesCount)} total ${disc.newSpeciesCount === 1 ? 'lifer' : 'lifers'} recorded`
      },
      supportingPills: [],
      monthlyChart: {
        chartTitle: 'Monthly Lifers Added (January–December)',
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
        return {
          rank: currentRank,
          isTiedWithPrevious,
          flagEmoji: getCountryFlagEmoji(c.countryCode),
          primaryLabel: c.countryName,
          secondaryLabel: `${formatNumber(c.checklistsCount)} ${c.checklistsCount === 1 ? 'checklist' : 'checklists'}`,
          metricBadge: `${formatNumber(c.uniqueSpeciesCount)} species`,
          subMetricBadge: `${formatNumber(c.lifersCount)} ${c.lifersCount === 1 ? 'lifer' : 'lifers'}`
        };
      }
    );

    rawCards.push({
      cardId: 'where_you_looked_up',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'world_map_footprint',
      eyebrow: 'BIRDING FOOTPRINT',
      title: 'Where You Looked Up',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: safe.geographicSummary.locations.status,
      isTiedLeader: false,
      heroStat: {
        value: `${formatNumber(locVal.uniqueLocationsCount)} ${locVal.uniqueLocationsCount === 1 ? 'location' : 'locations'}.`,
        unitLabel:
          countriesCount > 0
            ? `${formatNumber(regionsCount)} ${regionsCount === 1 ? 'region' : 'regions'}. ${formatNumber(countriesCount)} ${countriesCount === 1 ? 'country' : 'countries'}.`
            : `Recorded in ${safe.targetYear}.`,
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
      'Favorite Birding Patch';
    const visitRangeLabel = formatDateRangeWithDays(
      patch.firstVisitMonth,
      patch.firstVisitDayOfMonth,
      patch.lastVisitMonth,
      patch.lastVisitDayOfMonth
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

    rawCards.push({
      cardId: 'favorite_patch',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'location_protagonist',
      eyebrow: 'MOST VISITED LOCATION',
      title: 'Favorite Patch',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: safe.geographicSummary.locations.status,
      isTiedLeader: isTied,
      heroStat: {
        value: patchName,
        unitLabel: `${formatNumber(visitCount)} ${visitCount === 1 ? 'Visit' : 'Visits'} in ${safe.targetYear}`,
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
        dateRangeOrDateLabel: `Visited ${visitRangeLabel}`,
        primaryBadgeLabel: 'Total Visits',
        primaryBadgeValue: `${formatNumber(visitCount)} ${visitCount === 1 ? 'visit' : 'visits'}`,
        secondaryBadgeLabel: 'Checklists',
        secondaryBadgeValue: `${formatNumber(checklistsCount)} ${checklistsCount === 1 ? 'checklist' : 'checklists'}`
      },
      spotlightPair: topSp
        ? [
            {
              badge: 'MOST OBSERVED SPECIES',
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
      'Richest Birding Hotspot';
    const visitRangeLabel = formatDateRangeWithDays(
      hotspot.firstVisitMonth,
      hotspot.firstVisitDayOfMonth,
      hotspot.lastVisitMonth,
      hotspot.lastVisitDayOfMonth
    );

    const topSpeciesNodes: StorySpotlightNode[] = hotspot.topThreeSpecies
      .slice(0, 3)
      .map((sp, idx) => ({
        badge: `TOP SPECIES #${idx + 1}`,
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
      eyebrow: 'BIODIVERSITY HOTSPOT',
      title: 'Richest Birding Hotspot',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: safe.geographicSummary.locations.status,
      isTiedLeader: isTied,
      heroStat: {
        value: hotspotName,
        unitLabel: `${formatNumber(hotspot.uniqueSpeciesCount)} Distinct Species Recorded`,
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
        dateRangeOrDateLabel: `Visited ${visitRangeLabel}`,
        primaryBadgeLabel: 'Distinct Species Recorded',
        primaryBadgeValue: `${formatNumber(hotspot.uniqueSpeciesCount)} species`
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
    const peakMonthsLabel = formatMonthsList(temp.tiedPeakChecklistsMonths);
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
      const monthFullName = getFullMonthName(m.month);
      return {
        month: m.month,
        monthFullName,
        primaryValue: m.checklistsCount,
        secondaryValue: m.uniqueSpeciesCount,
        tooltipText: `${monthFullName}: ${m.checklistsCount} checklists, ${m.uniqueSpeciesCount} species`,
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
      eyebrow: 'SEASONAL RHYTHM',
      title: 'Most Active Month',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.temporalRhythm.status,
      isTiedLeader: isTied,
      heroStat: {
        value: peakMonthsLabel,
        unitLabel: `${formatNumber(peakEntry?.checklistsCount ?? 0)} Checklists Submitted`,
        supportingLine: `${formatNumber(peakEntry?.uniqueSpeciesCount ?? 0)} distinct species recorded`
      },
      supportingPills: [],
      monthlyChart: {
        chartTitle: 'Monthly Checklists (January–December)',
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
    const dateLabel = formatMonthDay(bigDay.month, bigDay.dayOfMonth);
    const tiedDatesLabel = isTied
      ? tiedDays
          .slice(0, 3)
          .map((d) => formatMonthDay(d.month, d.dayOfMonth))
          .join(', ')
      : dateLabel;

    const topSp = bigDay.topSpeciesByIndividualsOnDay;
    const tiedSpOnDay = bigDay.tiedTopSpeciesByIndividualsOnDay;
    const tiedSpDisplay = formatTiedSpeciesNames(tiedSpOnDay);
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

    rawCards.push({
      cardId: 'peak_species_day',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'illustrated_spotlight',
      eyebrow: 'THE BIG DAY',
      title: 'Peak Species Day',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: safe.dailyRecords.status,
      isTiedLeader: isTied,
      heroStat: {
        value: `${formatNumber(bigDay.uniqueSpeciesCount)} species`,
        unitLabel: `Recorded on ${tiedDatesLabel}`,
        supportingLine: topSp
          ? ''
          : `Across ${formatNumber(bigDay.checklistsCount)} ${bigDay.checklistsCount === 1 ? 'checklist' : 'checklists'} · ${formatNumber(bigDay.lifersCountOnDay)} ${bigDay.lifersCountOnDay === 1 ? 'lifer' : 'lifers'} recorded`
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
                ? `${bigDay.locationNames.length} hotspots · ${dateLabel}`
                : dateLabel,
            primaryBadgeLabel: 'Peak Species',
            primaryBadgeValue: `${formatNumber(bigDay.uniqueSpeciesCount)} species`
          }
        : undefined,
      spotlightPair: topSp
        ? [
            {
              badge:
                tiedSpOnDay.length > 1
                  ? `MOST ABUNDANT THAT DAY (${tiedSpOnDay.length} TIED)`
                  : 'MOST ABUNDANT SPECIES THAT DAY',
              title: tiedSpDisplay.commonNamesLine,
              subtitle: tiedSpDisplay.scientificNamesLine,
              metricValue:
                topSp.quantifiedIndividualsSum > 0
                  ? formatNumber(topSp.quantifiedIndividualsSum)
                  : `${topSp.checklistsCountOnDay} lists`,
              metricLabel:
                topSp.quantifiedIndividualsSum > 0
                  ? 'individuals'
                  : 'presence records',
              sticker
            },
            {
              badge: 'LIFERS ON PEAK DAY',
              title: `${formatNumber(bigDay.lifersCountOnDay)} ${bigDay.lifersCountOnDay === 1 ? 'New Lifer' : 'New Lifers'}`,
              subtitle: 'First-ever life-list observations',
              metricValue: formatNumber(bigDay.checklistsCount),
              metricLabel:
                bigDay.checklistsCount === 1 ? 'checklist' : 'checklists'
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
    const dateLabel = formatMonthDay(prodDay.month, prodDay.dayOfMonth);
    const regionDisplay = formatIsoRegionDisplay(prodDay.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(prodDay.countryCode);
    const hotspotName =
      prodDay.primaryLocationName ??
      regionDisplay ??
      prodDay.countryName ??
      'Recorded Birding Location';

    rawCards.push({
      cardId: 'most_productive_day',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'location_protagonist',
      eyebrow: 'HIGH-COUNT DAY',
      title: 'Most Productive Day',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: safe.dailyRecords.status,
      isTiedLeader: isTied,
      heroStat: {
        value: `${formatNumber(prodDay.quantifiedIndividualsSum)} birds`,
        unitLabel: `Tallied on ${dateLabel}`,
        supportingLine: `${formatNumber(prodDay.uniqueSpeciesCount)} species across ${formatNumber(prodDay.checklistsCount)} ${prodDay.checklistsCount === 1 ? 'checklist' : 'checklists'}`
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
        primaryBadgeLabel: 'Daily Total',
        primaryBadgeValue: `${formatNumber(prodDay.quantifiedIndividualsSum)} birds`,
        secondaryBadgeLabel: 'Diversity That Day',
        secondaryBadgeValue: `${formatNumber(prodDay.uniqueSpeciesCount)} species · ${formatNumber(prodDay.checklistsCount)} ${prodDay.checklistsCount === 1 ? 'checklist' : 'checklists'}`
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
    const dateLabel = formatMonthDay(earlyChk.month, earlyChk.dayOfMonth);
    const regionDisplay = formatIsoRegionDisplay(earlyChk.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(earlyChk.countryCode);
    const hotspotName =
      earlyChk.locationName ??
      regionDisplay ??
      earlyChk.countryName ??
      'Morning Birding Site';

    const topSp = earlyChk.topSpeciesByIndividuals;
    const tiedSp = earlyChk.tiedTopSpeciesByIndividuals;
    const tiedSpDisplay = formatTiedSpeciesNames(tiedSp);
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
        ? `${formatNumber(earlyQuantifiedSum)} individuals`
        : earlyChk.xCountSpeciesCount > 0
          ? "Presence-only ('X') checklist"
          : '0 individuals';

    const topSpCount = topSp?.quantifiedIndividualsCount ?? 0;

    rawCards.push({
      cardId: 'early_birder',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'diurnal_extreme',
      diurnalTheme: 'dawn',
      eyebrow: 'FIRST LIGHT IN THE FIELD',
      title: 'Early Birder',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.diurnalRhythm.status,
      isTiedLeader: isTied,
      heroStat: {
        value: clockStr,
        unitLabel: `Earliest Checklist Start · ${dateLabel}`,
        supportingLine: `${formatNumber(earlyChk.uniqueSpeciesCount)} species · ${individualsLabel}`
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName,
        countyName: earlyChk.county,
        regionDisplay,
        countryCode: earlyChk.countryCode,
        countryName: earlyChk.countryName,
        flagEmoji,
        dateRangeOrDateLabel: `${dateLabel} at ${clockStr}`,
        primaryBadgeLabel: 'Checklist Diversity',
        primaryBadgeValue: `${formatNumber(earlyChk.uniqueSpeciesCount)} species`,
        secondaryBadgeLabel: 'Checklist Abundance',
        secondaryBadgeValue: individualsLabel
      },
      spotlightPair: topSp
        ? [
            {
              badge:
                tiedSp.length > 1
                  ? `TOP SPECIES ON THIS CHECKLIST (${tiedSp.length} TIED)`
                  : 'MOST ABUNDANT SPECIES ON THIS CHECKLIST',
              title: tiedSpDisplay.commonNamesLine,
              subtitle: tiedSpDisplay.scientificNamesLine,
              metricValue:
                topSpCount > 0 ? formatNumber(topSpCount) : 'Present (X)',
              metricLabel: topSpCount > 0 ? 'individuals' : 'presence record',
              sticker
            },
            {
              badge: 'DAWN CHECKLIST LOCATION',
              title: hotspotName,
              subtitle: [earlyChk.county, regionDisplay, earlyChk.countryName]
                .filter(Boolean)
                .join(' · '),
              metricValue: flagEmoji || (earlyChk.countryCode ?? ''),
              metricLabel: earlyChk.countryName ?? 'Country'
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
    const dateLabel = formatMonthDay(lateChk.month, lateChk.dayOfMonth);
    const regionDisplay = formatIsoRegionDisplay(lateChk.stateProvinceCode);
    const flagEmoji = getCountryFlagEmoji(lateChk.countryCode);
    const hotspotName =
      lateChk.locationName ??
      regionDisplay ??
      lateChk.countryName ??
      'Nocturnal Birding Site';

    const topSp = lateChk.topSpeciesByIndividuals;
    const tiedSp = lateChk.tiedTopSpeciesByIndividuals;
    const tiedSpDisplay = formatTiedSpeciesNames(tiedSp);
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
        ? `${formatNumber(lateQuantifiedSum)} individuals`
        : lateChk.xCountSpeciesCount > 0
          ? "Presence-only ('X') checklist"
          : '0 individuals';

    const topSpCount = topSp?.quantifiedIndividualsCount ?? 0;

    rawCards.push({
      cardId: 'night_owl',
      targetYear: safe.targetYear,
      group: 'bonus',
      layoutArchetype: 'diurnal_extreme',
      diurnalTheme: 'night',
      eyebrow: 'AFTER DARK IN THE FIELD',
      title: 'Night Owl',
      narrative: '',
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: safe.diurnalRhythm.status,
      isTiedLeader: isTied,
      heroStat: {
        value: clockStr,
        unitLabel: `Latest Checklist Start · ${dateLabel}`,
        supportingLine: `${formatNumber(lateChk.uniqueSpeciesCount)} species · ${individualsLabel}`
      },
      supportingPills: [],
      locationShowcase: {
        hotspotName,
        countyName: lateChk.county,
        regionDisplay,
        countryCode: lateChk.countryCode,
        countryName: lateChk.countryName,
        flagEmoji,
        dateRangeOrDateLabel: `${dateLabel} at ${clockStr}`,
        primaryBadgeLabel: 'Checklist Diversity',
        primaryBadgeValue: `${formatNumber(lateChk.uniqueSpeciesCount)} species`,
        secondaryBadgeLabel: 'Checklist Abundance',
        secondaryBadgeValue: individualsLabel
      },
      spotlightPair: topSp
        ? [
            {
              badge:
                tiedSp.length > 1
                  ? `TOP SPECIES ON THIS CHECKLIST (${tiedSp.length} TIED)`
                  : 'MOST ABUNDANT SPECIES ON THIS CHECKLIST',
              title: tiedSpDisplay.commonNamesLine,
              subtitle: tiedSpDisplay.scientificNamesLine,
              metricValue:
                topSpCount > 0 ? formatNumber(topSpCount) : 'Present (X)',
              metricLabel: topSpCount > 0 ? 'individuals' : 'presence record',
              sticker
            },
            {
              badge: 'NOCTURNAL CHECKLIST LOCATION',
              title: hotspotName,
              subtitle: [lateChk.county, regionDisplay, lateChk.countryName]
                .filter(Boolean)
                .join(' · '),
              metricValue: flagEmoji || (lateChk.countryCode ?? ''),
              metricLabel: lateChk.countryName ?? 'Country'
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
    const persona = resolveBirdingPersona(safe);
    rawCards.push({
      cardId: 'birding_personality',
      targetYear: safe.targetYear,
      group: 'core',
      layoutArchetype: 'badge_persona',
      personalityId: persona.personalityId,
      eyebrow: 'YOUR BIRDING SIGNATURE',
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
    stepNumber: idx + 1,
    totalSteps
  }));

  return {
    targetYear: safe.targetYear,
    availableYearsDesc: safe.availableYearsDesc,
    temporalContext: safe.temporalContext,
    temporalContextBadge,
    includeLocationNames,
    cards,
    shareSafeMetrics: safe
  };
}
