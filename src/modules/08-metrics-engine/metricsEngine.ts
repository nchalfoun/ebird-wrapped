import { getDatasetYearSlice, type ProcessedDataset } from '../pipeline';
import {
  getCachedHuashuTraitsCatalog,
  type HuashuTraitsCatalog
} from '../07-taxonomy-resolver/huashuTraits';
import { getTaxonomyResolversSync } from '../07-taxonomy-resolver/taxonomyCatalogLoader';
import { evaluateEcologicalInsights } from './ecologicalInsights';
import type {
  CanonicalProtocolType,
  Checklist,
  NormalizedObservation,
  ResolvedTaxon
} from '../../types/data-spec';
import type {
  ActiveDaysAndStreakValue,
  AnnualWrappedMetrics,
  CountryResolutionSource,
  CountrySummaryItem,
  CountySummaryItem,
  DailyIndividualsRecordItem,
  DailyRecordsValue,
  DailySpeciesRecordItem,
  DayOfWeekActivityItem,
  DayTopSpeciesByIndividualsItem,
  DistanceEffortValue,
  DiurnalBlockSummary,
  DiurnalRhythmValue,
  DurationEffortValue,
  EffortExtremeRecord,
  EffortSummaryGroup,
  ExperimentalGoldenWindowValue,
  ExtremeChecklistRecordItem,
  ExtremeChecklistSpeciesItem,
  FamilyDiversityItem,
  GeographicSummaryGroup,
  GoldenWindowHourBin,
  HistoricalYearSummaryItem,
  HourlyChecklistStartItem,
  InternalMetricsDiagnostics,
  LocationRankingItem,
  LocationTopSpeciesItem,
  MetricCoverage,
  MetricResult,
  MonthlyActivityItem,
  MonthlyLiferActivityItem,
  NonSpeciesTaxaBreakdown,
  PersonalDiscoveriesValue,
  PersonalDiscoveryItem,
  ProtocolCountItem,
  RankedSpeciesItem,
  ShareSafeAnnualWrappedMetrics,
  ShareSafeMetricsOptions,
  SingleFlockRecordItem,
  StateProvinceSummaryItem,
  TaxonomicDiversityValue,
  TemporalRhythmValue,
  TopBirdsByChecklistsValue,
  TopBirdsByIndividualsValue,
  TopSingleFlockRecordsValue,
  TotalChecklistsValue,
  YearObservationPoint,
  YearOverYearComparisonDetail,
  YearOverYearValue,
  YearTemporalContext
} from '../../types/metrics';

/**
 * Complete ISO 3166-1 alpha-2 country and territory catalog (249 codes).
 */
export const COUNTRY_NAMES_EN: Record<string, string> = {
  AD: 'Andorra',
  AE: 'United Arab Emirates',
  AF: 'Afghanistan',
  AG: 'Antigua and Barbuda',
  AI: 'Anguilla',
  AL: 'Albania',
  AM: 'Armenia',
  AO: 'Angola',
  AQ: 'Antarctica',
  AR: 'Argentina',
  AS: 'American Samoa',
  AT: 'Austria',
  AU: 'Australia',
  AW: 'Aruba',
  AX: 'Åland Islands',
  AZ: 'Azerbaijan',
  BA: 'Bosnia and Herzegovina',
  BB: 'Barbados',
  BD: 'Bangladesh',
  BE: 'Belgium',
  BF: 'Burkina Faso',
  BG: 'Bulgaria',
  BH: 'Bahrain',
  BI: 'Burundi',
  BJ: 'Benin',
  BL: 'Saint Barthélemy',
  BM: 'Bermuda',
  BN: 'Brunei',
  BO: 'Bolivia',
  BQ: 'Caribbean Netherlands',
  BR: 'Brazil',
  BS: 'Bahamas',
  BT: 'Bhutan',
  BV: 'Bouvet Island',
  BW: 'Botswana',
  BY: 'Belarus',
  BZ: 'Belize',
  CA: 'Canada',
  CC: 'Cocos (Keeling) Islands',
  CD: 'Democratic Republic of the Congo',
  CF: 'Central African Republic',
  CG: 'Republic of the Congo',
  CH: 'Switzerland',
  CI: "Côte d'Ivoire",
  CK: 'Cook Islands',
  CL: 'Chile',
  CM: 'Cameroon',
  CN: 'China',
  CO: 'Colombia',
  CR: 'Costa Rica',
  CU: 'Cuba',
  CV: 'Cabo Verde',
  CW: 'Curaçao',
  CX: 'Christmas Island',
  CY: 'Cyprus',
  CZ: 'Czechia',
  DE: 'Germany',
  DJ: 'Djibouti',
  DK: 'Denmark',
  DM: 'Dominica',
  DO: 'Dominican Republic',
  DZ: 'Algeria',
  EC: 'Ecuador',
  EE: 'Estonia',
  EG: 'Egypt',
  EH: 'Western Sahara',
  ER: 'Eritrea',
  ES: 'Spain',
  ET: 'Ethiopia',
  FI: 'Finland',
  FJ: 'Fiji',
  FK: 'Falkland Islands',
  FM: 'Micronesia',
  FO: 'Faroe Islands',
  FR: 'France',
  GA: 'Gabon',
  GB: 'United Kingdom',
  GD: 'Grenada',
  GE: 'Georgia',
  GF: 'French Guiana',
  GG: 'Guernsey',
  GH: 'Ghana',
  GI: 'Gibraltar',
  GL: 'Greenland',
  GM: 'Gambia',
  GN: 'Guinea',
  GP: 'Guadeloupe',
  GQ: 'Equatorial Guinea',
  GR: 'Greece',
  GS: 'South Georgia and the South Sandwich Islands',
  GT: 'Guatemala',
  GU: 'Guam',
  GW: 'Guinea-Bissau',
  GY: 'Guyana',
  HK: 'Hong Kong',
  HM: 'Heard Island and McDonald Islands',
  HN: 'Honduras',
  HR: 'Croatia',
  HT: 'Haiti',
  HU: 'Hungary',
  ID: 'Indonesia',
  IE: 'Ireland',
  IL: 'Israel',
  IM: 'Isle of Man',
  IN: 'India',
  IO: 'British Indian Ocean Territory',
  IQ: 'Iraq',
  IR: 'Iran',
  IS: 'Iceland',
  IT: 'Italy',
  JE: 'Jersey',
  JM: 'Jamaica',
  JO: 'Jordan',
  JP: 'Japan',
  KE: 'Kenya',
  KG: 'Kyrgyzstan',
  KH: 'Cambodia',
  KI: 'Kiribati',
  KM: 'Comoros',
  KN: 'Saint Kitts and Nevis',
  KP: 'North Korea',
  KR: 'South Korea',
  KW: 'Kuwait',
  KY: 'Cayman Islands',
  KZ: 'Kazakhstan',
  LA: 'Laos',
  LB: 'Lebanon',
  LC: 'Saint Lucia',
  LI: 'Liechtenstein',
  LK: 'Sri Lanka',
  LR: 'Liberia',
  LS: 'Lesotho',
  LT: 'Lithuania',
  LU: 'Luxembourg',
  LV: 'Latvia',
  LY: 'Libya',
  MA: 'Morocco',
  MC: 'Monaco',
  MD: 'Moldova',
  ME: 'Montenegro',
  MF: 'Saint Martin',
  MG: 'Madagascar',
  MH: 'Marshall Islands',
  MK: 'North Macedonia',
  ML: 'Mali',
  MM: 'Myanmar',
  MN: 'Mongolia',
  MO: 'Macao',
  MP: 'Northern Mariana Islands',
  MQ: 'Martinique',
  MR: 'Mauritania',
  MS: 'Montserrat',
  MT: 'Malta',
  MU: 'Mauritius',
  MV: 'Maldives',
  MW: 'Malawi',
  MX: 'Mexico',
  MY: 'Malaysia',
  MZ: 'Mozambique',
  NA: 'Namibia',
  NC: 'New Caledonia',
  NE: 'Niger',
  NF: 'Norfolk Island',
  NG: 'Nigeria',
  NI: 'Nicaragua',
  NL: 'Netherlands',
  NO: 'Norway',
  NP: 'Nepal',
  NR: 'Nauru',
  NU: 'Niue',
  NZ: 'New Zealand',
  OM: 'Oman',
  PA: 'Panama',
  PE: 'Peru',
  PF: 'French Polynesia',
  PG: 'Papua New Guinea',
  PH: 'Philippines',
  PK: 'Pakistan',
  PL: 'Poland',
  PM: 'Saint Pierre and Miquelon',
  PN: 'Pitcairn',
  PR: 'Puerto Rico',
  PS: 'Palestine',
  PT: 'Portugal',
  PW: 'Palau',
  PY: 'Paraguay',
  QA: 'Qatar',
  RE: 'Réunion',
  RO: 'Romania',
  RS: 'Serbia',
  RU: 'Russia',
  RW: 'Rwanda',
  SA: 'Saudi Arabia',
  SB: 'Solomon Islands',
  SC: 'Seychelles',
  SD: 'Sudan',
  SE: 'Sweden',
  SG: 'Singapore',
  SH: 'Saint Helena, Ascension and Tristan da Cunha',
  SI: 'Slovenia',
  SJ: 'Svalbard and Jan Mayen',
  SK: 'Slovakia',
  SL: 'Sierra Leone',
  SM: 'San Marino',
  SN: 'Senegal',
  SO: 'Somalia',
  SR: 'Suriname',
  SS: 'South Sudan',
  ST: 'São Tomé and Príncipe',
  SV: 'El Salvador',
  SX: 'Sint Maarten',
  SY: 'Syria',
  SZ: 'Eswatini',
  TC: 'Turks and Caicos Islands',
  TD: 'Chad',
  TF: 'French Southern Territories',
  TG: 'Togo',
  TH: 'Thailand',
  TJ: 'Tajikistan',
  TK: 'Tokelau',
  TL: 'Timor-Leste',
  TM: 'Turkmenistan',
  TN: 'Tunisia',
  TO: 'Tonga',
  TR: 'Türkiye',
  TT: 'Trinidad and Tobago',
  TV: 'Tuvalu',
  TW: 'Taiwan',
  TZ: 'Tanzania',
  UA: 'Ukraine',
  UG: 'Uganda',
  UM: 'United States Minor Outlying Islands',
  US: 'United States',
  UY: 'Uruguay',
  UZ: 'Uzbekistan',
  VA: 'Vatican City',
  VC: 'Saint Vincent and the Grenadines',
  VE: 'Venezuela',
  VG: 'British Virgin Islands',
  VI: 'U.S. Virgin Islands',
  VN: 'Vietnam',
  VU: 'Vanuatu',
  WF: 'Wallis and Futuna',
  WS: 'Samoa',
  YE: 'Yemen',
  YT: 'Mayotte',
  ZA: 'South Africa',
  ZM: 'Zambia',
  ZW: 'Zimbabwe'
};

const COUNTRY_CODES_BY_NAME_LOWER: Record<string, string> = Object.fromEntries(
  Object.entries(COUNTRY_NAMES_EN).map(([code, name]) => [
    name.trim().toLowerCase(),
    code
  ])
);

const DAY_NAMES_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
] as const;

const GOLDEN_WINDOW_MAX_DURATION_MIN = 480;
const GOLDEN_WINDOW_MIN_ELIGIBLE_CHECKLISTS = 15;
const GOLDEN_WINDOW_MIN_QUALIFYING_BINS = 3;
const GOLDEN_WINDOW_MIN_CHECKLISTS_PER_BIN = 5;
const EFFORT_AVERAGE_MIN_COVERAGE_PCT = 80;
const EFFORT_AVERAGE_MIN_CHECKLISTS = 10;

export const BEST_START_HOUR_METHODOLOGICAL_LIMITATIONS: readonly string[] = [
  'Groups complete checklists (<= 480 min) by their discrete starting hour (0..23) rather than computing a continuous multi-hour window.',
  'Measures empirical species-per-hour outcomes in the user’s logged checklists by start hour, not an objectively optimal biological birding window.',
  'Multi-hour checklists attribute their entire duration and deduplicated species total to the hour in which the checklist started.',
  'Checklists are treated as independent field samples without adjusting for potentially overlapping time intervals on the same day.',
  'Pools eligible checklists across all visited locations, habitats, and seasons within the target year.'
];

function makeCoverage(
  numeratorUnits: number,
  denominatorUnits: number,
  unit: 'Checklist' | 'Observation' | 'Species'
): MetricCoverage {
  const safeDenom = Math.max(0, denominatorUnits);
  const safeNum = Math.max(0, Math.min(numeratorUnits, safeDenom));
  const coveragePct =
    safeDenom > 0 ? Number(((safeNum / safeDenom) * 100).toFixed(1)) : 0;

  return {
    numeratorUnits: safeNum,
    denominatorUnits: safeDenom,
    unit,
    coveragePct
  };
}

/**
 * Classifies the temporal context of a target year without ever claiming
 * unverifiable historical completeness.
 */
export function classifyYearTemporalContext(
  targetYear: number,
  availableYearsDesc: number[],
  activeDatesInTargetYear: string[],
  referenceYear = new Date().getFullYear()
): YearTemporalContext {
  if (availableYearsDesc.length === 0) {
    return 'current_calendar_year_in_progress';
  }

  const mostRecentYear = availableYearsDesc[0]!;
  const earliestYear = availableYearsDesc[availableYearsDesc.length - 1]!;
  const latestDate =
    activeDatesInTargetYear[activeDatesInTargetYear.length - 1] ?? '';

  if (targetYear === referenceYear && latestDate < `${targetYear}-12-25`) {
    return 'current_calendar_year_in_progress';
  }

  if (targetYear === mostRecentYear && targetYear >= referenceYear) {
    return 'current_calendar_year_in_progress';
  }

  if (
    targetYear === earliestYear &&
    availableYearsDesc.length > 1 &&
    targetYear < referenceYear
  ) {
    return 'historical_first_recorded_year';
  }

  return 'historical_year_observed_span';
}

/**
 * Strictly resolves a checklist's country without ambiguous inference.
 *
 * Rules:
 * 1. Explicit Country column precedence: When `hasExplicitCountryColumn` is true and
 *    `checklist.countryCode` or `checklist.countryName` is populated, resolves from the
 *    explicit Country column (`resolutionSource: 'explicit_country_column'`), taking
 *    precedence over `stateProvince`.
 * 2. Country prefix from State/Province: Trims and uppercases `stateProvince`. Only derives
 *    a country if `stateProvince` matches `^([A-Z]{2})-[A-Z0-9]{1,3}$` AND the 2-letter
 *    prefix is a valid ISO 3166-1 alpha-2 code in the 249-country `COUNTRY_NAMES_EN` catalog
 *    (`resolutionSource: 'country_prefix_from_state_province'`). Note that the suffix after
 *    the hyphen is checked for structural format only, not against a full ISO 3166-2
 *    subdivision registry.
 * 3. Free-text state/province names or malformed subdivision codes return `'unresolved'`.
 */
export function resolveChecklistCountryStrict(
  checklist: Checklist,
  hasExplicitCountryColumn: boolean
): {
  countryCode: string | null;
  countryName: string | null;
  resolutionSource: CountryResolutionSource;
} {
  const normalizedState = (checklist.stateProvince ?? '').trim().toUpperCase();
  const statePrefixMatch = normalizedState.match(/^([A-Z]{2})-[A-Z0-9]{1,3}$/);

  if (hasExplicitCountryColumn && (checklist.countryCode || checklist.countryName)) {
    const rawCode = (checklist.countryCode ?? '').trim().toUpperCase();
    const rawName = (checklist.countryName ?? '').trim();

    if (rawCode && COUNTRY_NAMES_EN[rawCode]) {
      return {
        countryCode: rawCode,
        countryName: COUNTRY_NAMES_EN[rawCode]!.trim(),
        resolutionSource: 'explicit_country_column'
      };
    }

    if (rawName) {
      const codeFromName = COUNTRY_CODES_BY_NAME_LOWER[rawName.toLowerCase()];
      if (codeFromName && COUNTRY_NAMES_EN[codeFromName]) {
        return {
          countryCode: codeFromName,
          countryName: COUNTRY_NAMES_EN[codeFromName]!.trim(),
          resolutionSource: 'explicit_country_column'
        };
      }
      // Preserve explicit non-empty country name when provided in a dedicated Country column
      if (!rawCode) {
        return {
          countryCode: rawName,
          countryName: rawName,
          resolutionSource: 'explicit_country_column'
        };
      }
    }
  }

  if (statePrefixMatch && statePrefixMatch[1]) {
    const prefix = statePrefixMatch[1];
    const knownCountryName = COUNTRY_NAMES_EN[prefix];
    if (knownCountryName) {
      return {
        countryCode: prefix,
        countryName: knownCountryName.trim(),
        resolutionSource: 'country_prefix_from_state_province'
      };
    }
  }

  return {
    countryCode: null,
    countryName: null,
    resolutionSource: 'unresolved'
  };
}

/**
 * Computes longest consecutive calendar-day streak in UTC from ISO YYYY-MM-DD dates.
 * Defensively deduplicates and sorts input dates ascending before evaluating streaks.
 * Uses pure date-only strings (`T00:00:00Z`) and never shifts dates based on checklist start times.
 */
export function computeLongestStreak(activeDatesInput: string[]): {
  longestStreakDays: number;
  startDateIso: string | null;
  endDateIso: string | null;
  startMonth: number | null;
  endMonth: number | null;
} {
  const cleanSortedUniqueDates = Array.from(
    new Set(
      activeDatesInput
        .map((d) => (typeof d === 'string' ? d.trim() : ''))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ).sort();

  if (cleanSortedUniqueDates.length === 0) {
    return {
      longestStreakDays: 0,
      startDateIso: null,
      endDateIso: null,
      startMonth: null,
      endMonth: null
    };
  }

  let bestDays = 1;
  let bestStart = cleanSortedUniqueDates[0]!;
  let bestEnd = cleanSortedUniqueDates[0]!;

  let currentDays = 1;
  let currentStart = cleanSortedUniqueDates[0]!;

  for (let i = 1; i < cleanSortedUniqueDates.length; i++) {
    const prevStr = cleanSortedUniqueDates[i - 1]!;
    const currStr = cleanSortedUniqueDates[i]!;

    const prevUtc = Date.parse(`${prevStr}T00:00:00Z`);
    const currUtc = Date.parse(`${currStr}T00:00:00Z`);
    const diffDays = Math.round((currUtc - prevUtc) / 86_400_000);

    if (diffDays === 1) {
      currentDays += 1;
      if (currentDays > bestDays) {
        bestDays = currentDays;
        bestStart = currentStart;
        bestEnd = currStr;
      }
    } else {
      currentDays = 1;
      currentStart = currStr;
    }
  }

  const parseMonth = (iso: string | null): number | null => {
    if (!iso) return null;
    const part = iso.split('-')[1];
    return part ? Number.parseInt(part, 10) : null;
  };

  return {
    longestStreakDays: bestDays,
    startDateIso: bestStart,
    endDateIso: bestEnd,
    startMonth: parseMonth(bestStart),
    endMonth: parseMonth(bestEnd)
  };
}

function parseIsoDayOfMonth(iso: string | null | undefined): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return null;
  }
  const dayPart = iso.split('-')[2];
  return dayPart ? Number.parseInt(dayPart, 10) : null;
}

interface InternalSpeciesAggregator {
  speciesBinomial: string;
  commonName: string;
  commonNameRaw: string;
  scientificNameRaw: string;
  family: string | null;
  taxonomicOrder: number | null;
  resolutionStatus: ResolvedTaxon['resolutionStatus'];
  resolutionConfidence: ResolvedTaxon['resolutionConfidence'];
  supportingEvidence: string[];
  checklistIds: Set<string>;
  activeDates: Set<string>;
  quantifiedIndividualsSum: number;
  quantifiedObservationsCount: number;
  xCountObservationsCount: number;
  missingCountObservationsCount: number;
  consolidatedSubspeciesRowsCount: number;
}

function buildRankedSpeciesItemsForYear(
  observationsInYear: NormalizedObservation[],
  taxonCatalog: Map<string, ResolvedTaxon>,
  totalChecklistsInYear: number
): RankedSpeciesItem[] {
  const map = new Map<string, InternalSpeciesAggregator>();

  for (const obs of observationsInYear) {
    if (!obs.normalizedScientificName) continue;
    const resolved = taxonCatalog.get(obs.normalizedScientificName);
    if (!resolved || !resolved.isCountableSpecies || !resolved.speciesBinomial) {
      continue;
    }

    const binomial = resolved.speciesBinomial;
    let agg = map.get(binomial);
    if (!agg) {
      agg = {
        speciesBinomial: binomial,
        commonName: obs.commonName,
        commonNameRaw: obs.commonNameRaw,
        scientificNameRaw: obs.scientificNameRaw,
        family: resolved.family,
        taxonomicOrder: resolved.taxonomicOrder,
        resolutionStatus: resolved.resolutionStatus,
        resolutionConfidence: resolved.resolutionConfidence,
        supportingEvidence: [...resolved.supportingEvidence],
        checklistIds: new Set<string>(),
        activeDates: new Set<string>(),
        quantifiedIndividualsSum: 0,
        quantifiedObservationsCount: 0,
        xCountObservationsCount: 0,
        missingCountObservationsCount: 0,
        consolidatedSubspeciesRowsCount: 0
      };
      map.set(binomial, agg);
    } else {
      if (!agg.family && resolved.family) {
        agg.family = resolved.family;
      }
      if (
        resolved.category === 'species' &&
        obs.normalizedScientificName === binomial &&
        agg.commonName.includes('(')
      ) {
        agg.commonName = obs.commonName;
        agg.commonNameRaw = obs.commonNameRaw;
        agg.scientificNameRaw = obs.scientificNameRaw;
      }
    }

    // Strict per-checklist deduplication: Set<string> guarantees each species is counted at most once per Submission ID
    agg.checklistIds.add(obs.submissionId);

    // Distinct observation days in the selected year (includes both numeric and X presence-only records)
    if (obs.date && /^\d{4}-\d{2}-\d{2}$/.test(obs.date)) {
      agg.activeDates.add(obs.date);
    }

    if (resolved.category === 'subspecies') {
      agg.consolidatedSubspeciesRowsCount += 1;
    }

    if (obs.count.kind === 'numeric') {
      agg.quantifiedIndividualsSum += obs.count.value;
      agg.quantifiedObservationsCount += 1;
    } else if (obs.count.kind === 'presence_x') {
      agg.xCountObservationsCount += 1;
    } else {
      agg.missingCountObservationsCount += 1;
    }
  }

  return Array.from(map.values()).map((agg) => ({
    rank: 0,
    speciesBinomial: agg.speciesBinomial,
    commonName: agg.commonName,
    commonNameRaw: agg.commonNameRaw,
    scientificNameRaw: agg.scientificNameRaw,
    family: agg.family,
    taxonomicOrder: agg.taxonomicOrder,
    resolutionStatus: agg.resolutionStatus,
    resolutionConfidence: agg.resolutionConfidence,
    supportingEvidence: agg.supportingEvidence,
    checklistsCount: agg.checklistIds.size,
    checklistFrequencyPct:
      totalChecklistsInYear > 0
        ? Number(((agg.checklistIds.size / totalChecklistsInYear) * 100).toFixed(1))
        : 0,
    activeDaysCount: agg.activeDates.size,
    quantifiedIndividualsSum: agg.quantifiedIndividualsSum,
    quantifiedObservationsCount: agg.quantifiedObservationsCount,
    xCountObservationsCount: agg.xCountObservationsCount,
    missingCountObservationsCount: agg.missingCountObservationsCount,
    consolidatedSubspeciesRowsCount: agg.consolidatedSubspeciesRowsCount
  }));
}

/**
 * Produces an immutable, deep-cloned Share-Safe DTO from `AnnualWrappedMetrics`:
 * - Strips `_internalDiagnostics` so Submission IDs and exact ISO dates never leak.
 * - Preserves real hotspot/locality names by default (`includeLocationNames: true`),
 *   only redacting if `options?.includeLocationNames === false` is explicitly passed.
 * - Returns a deep clone so mutating the returned DTO never mutates internal metrics.
 */
export function toShareSafeMetrics(
  metrics: AnnualWrappedMetrics,
  options?: ShareSafeMetricsOptions
): ShareSafeAnnualWrappedMetrics {
  const { _internalDiagnostics: _omitted, ...rest } = metrics;
  const cloned = structuredClone(rest) as ShareSafeAnnualWrappedMetrics;
  const includeLocationNames = options?.includeLocationNames ?? true;

  if (!includeLocationNames) {
    if (cloned.geographicSummary.locations.value) {
      const locValue = cloned.geographicSummary.locations.value;
      if (locValue.mostVisitedLocation) {
        locValue.mostVisitedLocation = {
          ...locValue.mostVisitedLocation,
          locationName: null
        };
      }
      locValue.tiedMostVisitedLocations = locValue.tiedMostVisitedLocations.map(
        (item) => ({
          ...item,
          locationName: null
        })
      );
      if (locValue.mostDiverseLocation) {
        locValue.mostDiverseLocation = {
          ...locValue.mostDiverseLocation,
          locationName: null
        };
      }
      locValue.tiedMostDiverseLocations = locValue.tiedMostDiverseLocations.map(
        (item) => ({
          ...item,
          locationName: null
        })
      );
      locValue.topLocationsByVisits = locValue.topLocationsByVisits.map((item) => ({
        ...item,
        locationName: null
      }));
      locValue.topLocationsBySpecies = locValue.topLocationsBySpecies.map((item) => ({
        ...item,
        locationName: null
      }));
    }

    if (cloned.topSingleFlockRecords.value) {
      for (const rec of cloned.topSingleFlockRecords.value.records) {
        rec.locationName = null;
      }
      for (const rec of cloned.topSingleFlockRecords.value.tiedBiggestFlocks) {
        rec.locationName = null;
      }
    }

    if (cloned.personalDiscoveries.value) {
      if (cloned.personalDiscoveries.value.firstLifer) {
        cloned.personalDiscoveries.value.firstLifer.locationName = null;
      }
      for (const item of cloned.personalDiscoveries.value.firstLifers) {
        item.locationName = null;
      }
      if (cloned.personalDiscoveries.value.lastLifer) {
        cloned.personalDiscoveries.value.lastLifer.locationName = null;
      }
      for (const item of cloned.personalDiscoveries.value.lastLifers) {
        item.locationName = null;
      }
      for (const item of cloned.personalDiscoveries.value.discoveries) {
        item.locationName = null;
      }
    }

    if (cloned.dailyRecords.value) {
      if (cloned.dailyRecords.value.bigDayBySpecies) {
        cloned.dailyRecords.value.bigDayBySpecies.primaryLocationName = null;
        cloned.dailyRecords.value.bigDayBySpecies.locationNames = [];
      }
      for (const item of cloned.dailyRecords.value.tiedBigDaysBySpecies) {
        item.primaryLocationName = null;
        item.locationNames = [];
      }
      if (cloned.dailyRecords.value.mostProductiveDayByIndividuals) {
        cloned.dailyRecords.value.mostProductiveDayByIndividuals.primaryLocationName = null;
        cloned.dailyRecords.value.mostProductiveDayByIndividuals.locationNames = [];
      }
      for (const item of cloned.dailyRecords.value.tiedMostProductiveDaysByIndividuals) {
        item.primaryLocationName = null;
        item.locationNames = [];
      }
    }

    if (cloned.diurnalRhythm.value) {
      for (const chk of cloned.diurnalRhythm.value.earliestChecklists) {
        chk.locationName = null;
      }
      for (const chk of cloned.diurnalRhythm.value.latestChecklists) {
        chk.locationName = null;
      }
    }

    if (cloned.effortSummary.duration.value?.longestDurationRecord) {
      cloned.effortSummary.duration.value.longestDurationRecord.locationName =
        null;
    }

    if (cloned.effortSummary.distance.value?.farthestDistanceRecord) {
      cloned.effortSummary.distance.value.farthestDistanceRecord.locationName =
        null;
    }

    if (cloned.taxonomicDiversity.value) {
      if (cloned.taxonomicDiversity.value.firstObservation) {
        cloned.taxonomicDiversity.value.firstObservation = {
          ...cloned.taxonomicDiversity.value.firstObservation,
          locationName: null
        };
      }
      if (cloned.taxonomicDiversity.value.lastObservation) {
        cloned.taxonomicDiversity.value.lastObservation = {
          ...cloned.taxonomicDiversity.value.lastObservation,
          locationName: null
        };
      }
    }

    if (cloned.ecologicalInsights.value) {
      const eco = cloned.ecologicalInsights.value;
      if (eco.tinyWonder?.species) {
        for (const item of eco.tinyWonder.species) {
          item.locationName = null;
        }
      }
      if (eco.giant?.species) {
        for (const item of eco.giant.species) {
          item.locationName = null;
        }
      }
      if (eco.traveler?.featuredSpecies) {
        eco.traveler.featuredSpecies.locationName = null;
      }
      if (eco.predator?.featuredSpecies) {
        eco.predator.featuredSpecies.locationName = null;
      }
      if (eco.conservationWatch?.featuredSpecies) {
        eco.conservationWatch.featuredSpecies.locationName = null;
      }
    }
  }

  // Presentation-layer taxonomic species name resolution (Etapa 2)
  const resolver =
    options?.speciesNameResolver ?? getTaxonomyResolversSync().speciesResolver;
  const preference = options?.speciesNamePreference ?? 'en';

  const localizeSpecies = (
    item:
      | {
          speciesBinomial?: string | null;
          commonName: string;
          commonNameRaw?: string;
          scientificNameRaw?: string;
          resolvedScientificName?: string;
          ebirdCode?: string | null;
        }
      | null
      | undefined
  ): void => {
    if (!item) return;
    const res = resolver.resolveSpeciesName(
      {
        speciesBinomial: item.speciesBinomial ?? null,
        normalizedScientificName:
          item.resolvedScientificName ??
          item.scientificNameRaw ??
          item.speciesBinomial ??
          '',
        commonNameRaw: item.commonNameRaw ?? item.commonName ?? '',
        ebirdCode:
          (item as unknown as { ebirdCode?: string | null }).ebirdCode ?? null
      },
      preference
    );
    item.commonName = res.displayName;
  };

  if (cloned.taxonomicDiversity.value) {
    localizeSpecies(cloned.taxonomicDiversity.value.firstObservation);
    localizeSpecies(cloned.taxonomicDiversity.value.lastObservation);
  }

  if (cloned.topBirdsByChecklists.value) {
    localizeSpecies(cloned.topBirdsByChecklists.value.birdOfTheYear);
    cloned.topBirdsByChecklists.value.tiedBirdsOfTheYear.forEach(localizeSpecies);
    cloned.topBirdsByChecklists.value.rankings.forEach(localizeSpecies);
  }

  if (cloned.topBirdsByIndividuals.value) {
    localizeSpecies(cloned.topBirdsByIndividuals.value.mostSeenBird);
    cloned.topBirdsByIndividuals.value.tiedMostSeenBirds.forEach(localizeSpecies);
    cloned.topBirdsByIndividuals.value.rankings.forEach(localizeSpecies);
  }

  if (cloned.topSingleFlockRecords.value) {
    cloned.topSingleFlockRecords.value.records.forEach(localizeSpecies);
    cloned.topSingleFlockRecords.value.tiedBiggestFlocks.forEach(localizeSpecies);
  }

  if (cloned.personalDiscoveries.value) {
    localizeSpecies(cloned.personalDiscoveries.value.firstLifer);
    cloned.personalDiscoveries.value.firstLifers.forEach(localizeSpecies);
    localizeSpecies(cloned.personalDiscoveries.value.lastLifer);
    cloned.personalDiscoveries.value.lastLifers.forEach(localizeSpecies);
    cloned.personalDiscoveries.value.discoveries.forEach(localizeSpecies);
  }

  if (cloned.dailyRecords.value) {
    if (cloned.dailyRecords.value.bigDayBySpecies) {
      localizeSpecies(
        cloned.dailyRecords.value.bigDayBySpecies.topSpeciesByIndividualsOnDay
      );
      cloned.dailyRecords.value.bigDayBySpecies.tiedTopSpeciesByIndividualsOnDay.forEach(
        localizeSpecies
      );
    }
    for (const b of cloned.dailyRecords.value.tiedBigDaysBySpecies) {
      localizeSpecies(b.topSpeciesByIndividualsOnDay);
      b.tiedTopSpeciesByIndividualsOnDay.forEach(localizeSpecies);
    }
  }

  if (cloned.diurnalRhythm.value) {
    for (const c of cloned.diurnalRhythm.value.earliestChecklists) {
      localizeSpecies(c.topSpeciesByIndividuals);
      c.tiedTopSpeciesByIndividuals.forEach(localizeSpecies);
    }
    for (const c of cloned.diurnalRhythm.value.latestChecklists) {
      localizeSpecies(c.topSpeciesByIndividuals);
      c.tiedTopSpeciesByIndividuals.forEach(localizeSpecies);
    }
  }

  if (cloned.geographicSummary.locations.value) {
    const loc = cloned.geographicSummary.locations.value;
    if (loc.mostVisitedLocation) {
      localizeSpecies(loc.mostVisitedLocation.topSpecies);
    }
    for (const item of loc.tiedMostVisitedLocations) {
      localizeSpecies(item.topSpecies);
    }
    if (loc.mostDiverseLocation) {
      loc.mostDiverseLocation.topThreeSpecies.forEach(localizeSpecies);
    }
    for (const item of loc.tiedMostDiverseLocations) {
      item.topThreeSpecies.forEach(localizeSpecies);
    }
    for (const item of loc.topLocationsByVisits) {
      localizeSpecies(item.topSpecies);
    }
    for (const item of loc.topLocationsBySpecies) {
      item.topThreeSpecies.forEach(localizeSpecies);
    }
  }

  if (cloned.ecologicalInsights.value) {
    const eco = cloned.ecologicalInsights.value;
    eco.tinyWonder?.species?.forEach(localizeSpecies);
    eco.giant?.species?.forEach(localizeSpecies);
    if (eco.traveler?.featuredSpecies) {
      localizeSpecies(eco.traveler.featuredSpecies);
    }
    if (eco.predator?.featuredSpecies) {
      localizeSpecies(eco.predator.featuredSpecies);
    }
    if (eco.conservationWatch?.featuredSpecies) {
      localizeSpecies(eco.conservationWatch.featuredSpecies);
    }
  }

  return cloned;
}

interface YearlyHistoricalSummaryStats {
  readonly checklistsCount: number;
  readonly activeDatesSorted: string[];
  readonly observedMonthsCount: number;
  readonly firstObservedMonth: number | null;
  readonly lastObservedMonth: number | null;
  readonly uniqueCountableSpeciesCount: number;
  readonly highConfidenceSpeciesCount: number;
  readonly mediumConfidenceSpeciesCount: number;
}

function parseIsoMonthString(iso: string): number | null {
  if (!iso) return null;
  const m = iso.split('-')[1];
  return m ? Number.parseInt(m, 10) : null;
}

/**
 * Pre-aggregates historical scalar metrics (checklists, active dates, months, countable species)
 * across all available years in a single linear pass over checklists and observations, eliminating
 * the redundant O(Years * N) reconstruction of full YearDatasetSlices for prior years.
 */
function computeYearlyHistoricalStats(
  dataset: ProcessedDataset
): Map<number, YearlyHistoricalSummaryStats> {
  const years = dataset.availableYearsDesc;
  if (!years || years.length <= 1) {
    return new Map();
  }

  // 1. Single pass over checklistsMap: accumulate checklist count, dates, and months by year
  const checklistAccByYear = new Map<
    number,
    {
      count: number;
      activeDatesSet: Set<string>;
      monthsSet: Set<number>;
    }
  >();

  for (const yr of years) {
    checklistAccByYear.set(yr, {
      count: 0,
      activeDatesSet: new Set<string>(),
      monthsSet: new Set<number>()
    });
  }

  for (const chk of dataset.checklistsMap.values()) {
    if (chk.year === null) continue;
    const bucket = checklistAccByYear.get(chk.year);
    if (!bucket) continue;
    bucket.count += 1;
    if (chk.date) {
      bucket.activeDatesSet.add(chk.date);
    }
    if (chk.month !== null) {
      bucket.monthsSet.add(chk.month);
    }
  }

  // 2. Single pass over observations: accumulate distinct countable species binomials by year
  const speciesSetByYear = new Map<number, Set<string>>();
  for (const yr of years) {
    speciesSetByYear.set(yr, new Set<string>());
  }

  for (const obs of dataset.observations) {
    if (obs.year === null || !obs.normalizedScientificName) continue;
    const spSet = speciesSetByYear.get(obs.year);
    if (!spSet) continue;

    const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
    if (resolved?.isCountableSpecies && resolved.speciesBinomial) {
      spSet.add(resolved.speciesBinomial);
    }
  }

  // 3. Assemble YearlyHistoricalSummaryStats per year
  const result = new Map<number, YearlyHistoricalSummaryStats>();
  for (const yr of years) {
    const chkData = checklistAccByYear.get(yr)!;
    const activeDatesSorted = Array.from(chkData.activeDatesSet).sort();
    const firstDate = activeDatesSorted[0] ?? '';
    const lastDate = activeDatesSorted[activeDatesSorted.length - 1] ?? '';

    const spSet = speciesSetByYear.get(yr)!;
    let high = 0;
    let medium = 0;
    for (const spKey of spSet) {
      const taxon = dataset.taxonCatalog.get(spKey);
      if (taxon?.resolutionConfidence === 'high') high += 1;
      else medium += 1;
    }

    result.set(yr, {
      checklistsCount: chkData.count,
      activeDatesSorted,
      observedMonthsCount: chkData.monthsSet.size,
      firstObservedMonth: parseIsoMonthString(firstDate),
      lastObservedMonth: parseIsoMonthString(lastDate),
      uniqueCountableSpeciesCount: spSet.size,
      highConfidenceSpeciesCount: high,
      mediumConfidenceSpeciesCount: medium
    });
  }

  return result;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Module 08: Metrics Engine
 * Evaluates all annual eBird Wrapped metrics with strict per-checklist species deduplication,
 * taxonomic confidence tracking, explicit coverage envelopes, and zero fabricated values.
 */
export function evaluateWrappedMetrics(
  dataset: ProcessedDataset,
  requestedYear?: number,
  referenceYear = new Date().getFullYear(),
  options?: { huashuCatalog?: HuashuTraitsCatalog | null }
): AnnualWrappedMetrics {
  const yearSlice = getDatasetYearSlice(dataset, requestedYear, referenceYear);
  const targetYear = yearSlice.targetYear;
  const checklistsInYear = Array.from(yearSlice.checklistsMap.values());
  const observationsInYear = yearSlice.observations;
  const totalChecklistsInYear = checklistsInYear.length;
  const totalObservationsInYear = observationsInYear.length;
  const hasExplicitCountryColumn =
    dataset.validationReport.headerMap.country !== undefined;

  const temporalContext = classifyYearTemporalContext(
    targetYear,
    dataset.availableYearsDesc,
    yearSlice.activeDatesSorted,
    referenceYear
  );

  const hasDateConflictsOrAmbiguities =
    dataset.validationReport.dateIssues.length > 0 ||
    dataset.validationReport.inconsistencies.some((inc) => inc.field === 'date');

  // ---------------------------------------------------------------------------
  // 1. Total Checklists (tier_1_universal)
  // ---------------------------------------------------------------------------
  let completeChecklistsCount = 0;
  let incompleteChecklistsCount = 0;
  let unspecifiedCompleteCount = 0;
  let checklistsWithMediaCount = 0;
  const protocolCounts = new Map<CanonicalProtocolType, number>();

  for (const chk of checklistsInYear) {
    if (chk.allObsReported === true) completeChecklistsCount += 1;
    else if (chk.allObsReported === false) incompleteChecklistsCount += 1;
    else unspecifiedCompleteCount += 1;

    if (chk.hasMedia) checklistsWithMediaCount += 1;

    const proto: CanonicalProtocolType = chk.protocol ?? 'Other';
    protocolCounts.set(proto, (protocolCounts.get(proto) ?? 0) + 1);
  }

  const protocolBreakdown: ProtocolCountItem[] = Array.from(
    protocolCounts.entries()
  )
    .map(([protocol, checklistsCount]) => ({
      protocol,
      checklistsCount,
      percentageOfChecklists:
        totalChecklistsInYear > 0
          ? Number(((checklistsCount / totalChecklistsInYear) * 100).toFixed(1))
          : 0
    }))
    .sort((a, b) => b.checklistsCount - a.checklistsCount);

  // Sum quantified individuals across all unique observations belonging to
  // the checklists included in targetYear (never estimating Count = 'X' or
  // missing counts, and deduplicating by observation rowId).
  let totalQuantifiedIndividuals = 0;
  const seenChecklistObsRowIds = new Set<number>();
  for (const obs of dataset.observations) {
    if (!yearSlice.checklistsMap.has(obs.submissionId)) {
      continue;
    }
    if (seenChecklistObsRowIds.has(obs.rowId)) {
      continue;
    }
    seenChecklistObsRowIds.add(obs.rowId);
    if (
      obs.count.kind === 'numeric' &&
      Number.isFinite(obs.count.value) &&
      obs.count.value > 0
    ) {
      totalQuantifiedIndividuals += obs.count.value;
    }
  }

  const totalChecklistsMetric: MetricResult<TotalChecklistsValue> = {
    metricId: 'total_checklists',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      totalChecklistsInYear === 0
        ? 'insufficient_data'
        : hasDateConflictsOrAmbiguities
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      totalChecklistsInYear,
      dataset.checklistsMap.size,
      'Checklist'
    ),
    value:
      totalChecklistsInYear > 0
        ? {
            totalChecklists: totalChecklistsInYear,
            completeChecklistsCount,
            incompleteChecklistsCount,
            unspecifiedCompleteCount,
            checklistsWithMediaCount,
            protocolBreakdown,
            totalQuantifiedIndividuals
          }
        : null,
    caveatNote: hasDateConflictsOrAmbiguities
      ? 'Some checklists in the export had date conflicts or ambiguous date formats and could not be assigned to a target year.'
      : null,
    formulaSummary: 'Distinct Submission IDs with valid observation date in targetYear.'
  };

  // ---------------------------------------------------------------------------
  // 2. Active Days & Longest Streak (tier_1_universal)
  // ---------------------------------------------------------------------------
  const streakResult = computeLongestStreak(yearSlice.activeDatesSorted);
  const totalDaysInYear = isLeapYear(targetYear) ? 366 : 365;
  const activeDaysCount = yearSlice.activeDatesSorted.length;
  const activeDaysPct = Number(
    ((activeDaysCount / totalDaysInYear) * 100).toFixed(1)
  );
  const activeDaysMetric: MetricResult<ActiveDaysAndStreakValue> = {
    metricId: 'active_days_and_streak',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      totalChecklistsInYear === 0
        ? 'insufficient_data'
        : hasDateConflictsOrAmbiguities ||
            temporalContext === 'current_calendar_year_in_progress'
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      totalChecklistsInYear,
      totalChecklistsInYear,
      'Checklist'
    ),
    value:
      totalChecklistsInYear > 0
        ? {
            activeDaysCount,
            totalDaysInYear,
            activeDaysPct,
            observedMonthsCount: yearSlice.monthsCoveredCount,
            longestStreakDays: streakResult.longestStreakDays,
            longestStreakStartMonth: streakResult.startMonth,
            longestStreakStartDayOfMonth: parseIsoDayOfMonth(
              streakResult.startDateIso
            ),
            longestStreakEndMonth: streakResult.endMonth,
            longestStreakEndDayOfMonth: parseIsoDayOfMonth(
              streakResult.endDateIso
            )
          }
        : null,
    caveatNote:
      temporalContext === 'current_calendar_year_in_progress'
        ? `Reflects eBird activity logged so far in ${targetYear} (${yearSlice.monthsCoveredCount} observed months).`
        : null,
    formulaSummary:
      'Distinct ISO YYYY-MM-DD dates in targetYear and maximum consecutive UTC day run scoped to targetYear.'
  };

  // ---------------------------------------------------------------------------
  // 3. Taxonomic Diversity & Confidence Breakdown (tier_1_universal)
  // ---------------------------------------------------------------------------
  const allSpeciesItemsInYear = buildRankedSpeciesItemsForYear(
    observationsInYear,
    dataset.taxonCatalog,
    totalChecklistsInYear
  );

  let highConfidenceSpeciesCount = 0;
  let mediumConfidenceSpeciesCount = 0;
  let unassignedFamilySpeciesCount = 0;
  const familyMap = new Map<
    string,
    {
      speciesSet: Set<string>;
      highSet: Set<string>;
      mediumSet: Set<string>;
      checklistIds: Set<string>;
    }
  >();

  for (const sp of allSpeciesItemsInYear) {
    if (sp.resolutionConfidence === 'high') {
      highConfidenceSpeciesCount += 1;
    } else if (sp.resolutionConfidence === 'medium') {
      mediumConfidenceSpeciesCount += 1;
    }

    if (!sp.family) {
      unassignedFamilySpeciesCount += 1;
    } else {
      let famEntry = familyMap.get(sp.family);
      if (!famEntry) {
        famEntry = {
          speciesSet: new Set<string>(),
          highSet: new Set<string>(),
          mediumSet: new Set<string>(),
          checklistIds: new Set<string>()
        };
        familyMap.set(sp.family, famEntry);
      }
      famEntry.speciesSet.add(sp.speciesBinomial);
      if (sp.resolutionConfidence === 'high') {
        famEntry.highSet.add(sp.speciesBinomial);
      } else {
        famEntry.mediumSet.add(sp.speciesBinomial);
      }
    }
  }

  for (const obs of observationsInYear) {
    const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
    if (resolved?.isCountableSpecies && resolved.family) {
      familyMap.get(resolved.family)?.checklistIds.add(obs.submissionId);
    }
  }

  const topFamilies: FamilyDiversityItem[] = Array.from(familyMap.entries())
    .map(([family, data]) => ({
      family,
      speciesCount: data.speciesSet.size,
      highConfidenceSpeciesCount: data.highSet.size,
      mediumConfidenceSpeciesCount: data.mediumSet.size,
      checklistsCount: data.checklistIds.size
    }))
    .sort((a, b) => {
      if (b.speciesCount !== a.speciesCount) return b.speciesCount - a.speciesCount;
      if (b.checklistsCount !== a.checklistsCount) {
        return b.checklistsCount - a.checklistsCount;
      }
      return a.family.localeCompare(b.family);
    });

  const uniqueTaxaInYearSet = new Set<string>();
  const excludedNonSpeciesBreakdown: NonSpeciesTaxaBreakdown = {
    spuh: 0,
    slash: 0,
    hybrid: 0,
    domestic: 0,
    higher_taxon: 0,
    unverified: 0,
    totalExcludedNonSpeciesTaxa: 0
  };
  let consolidatedSubspeciesCount = 0;
  let countableSpeciesObservationRowsCount = 0;
  const speciesInfoByBinomial = new Map(
    allSpeciesItemsInYear.map((sp) => [sp.speciesBinomial, sp])
  );
  let firstObsCandidate: {
    obs: NormalizedObservation;
    resolved: ResolvedTaxon;
    binomial: string;
    startTimeMinutes: number | null;
  } | null = null;
  let lastObsCandidate: {
    obs: NormalizedObservation;
    resolved: ResolvedTaxon;
    binomial: string;
    startTimeMinutes: number | null;
  } | null = null;

  const compareCountableObsChronology = (
    a: {
      obs: NormalizedObservation;
      resolved: ResolvedTaxon;
      binomial: string;
      startTimeMinutes: number | null;
    },
    b: {
      obs: NormalizedObservation;
      resolved: ResolvedTaxon;
      binomial: string;
      startTimeMinutes: number | null;
    }
  ): number => {
    if (a.obs.date !== b.obs.date) {
      return a.obs.date.localeCompare(b.obs.date);
    }
    if (
      a.startTimeMinutes !== null &&
      b.startTimeMinutes !== null &&
      a.startTimeMinutes !== b.startTimeMinutes
    ) {
      return a.startTimeMinutes - b.startTimeMinutes;
    }
    const orderA = a.obs.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.obs.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.binomial.localeCompare(b.binomial);
  };

  for (const obs of observationsInYear) {
    if (!obs.normalizedScientificName) continue;
    const isFirstSightOfTaxonInYear = !uniqueTaxaInYearSet.has(
      obs.normalizedScientificName
    );
    uniqueTaxaInYearSet.add(obs.normalizedScientificName);

    const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
    if (!resolved) continue;

    if (resolved.isCountableSpecies) {
      countableSpeciesObservationRowsCount += 1;
      const chk = yearSlice.checklistsMap.get(obs.submissionId);
      const binomial = resolved.speciesBinomial ?? obs.normalizedScientificName;
      const candidate = {
        obs,
        resolved,
        binomial,
        startTimeMinutes: chk?.startTimeMinutes ?? obs.startTimeMinutes ?? null
      };
      if (
        !firstObsCandidate ||
        compareCountableObsChronology(candidate, firstObsCandidate) < 0
      ) {
        firstObsCandidate = candidate;
      }
      if (
        !lastObsCandidate ||
        compareCountableObsChronology(candidate, lastObsCandidate) > 0
      ) {
        lastObsCandidate = candidate;
      }
      if (isFirstSightOfTaxonInYear && resolved.category === 'subspecies') {
        consolidatedSubspeciesCount += 1;
      }
    } else if (isFirstSightOfTaxonInYear) {
      if (resolved.category === 'spuh') excludedNonSpeciesBreakdown.spuh += 1;
      else if (resolved.category === 'slash') excludedNonSpeciesBreakdown.slash += 1;
      else if (resolved.category === 'hybrid') excludedNonSpeciesBreakdown.hybrid += 1;
      else if (resolved.category === 'domestic') {
        excludedNonSpeciesBreakdown.domestic += 1;
      } else if (resolved.category === 'higher_taxon') {
        excludedNonSpeciesBreakdown.higher_taxon += 1;
      } else {
        excludedNonSpeciesBreakdown.unverified += 1;
      }
      excludedNonSpeciesBreakdown.totalExcludedNonSpeciesTaxa += 1;
    }
  }

  const toYearObservationPoint = (
    candidate: {
      obs: NormalizedObservation;
      resolved: ResolvedTaxon;
      binomial: string;
    } | null
  ): YearObservationPoint | null => {
    if (!candidate) return null;
    const speciesInfo = speciesInfoByBinomial.get(candidate.binomial);
    const chk = yearSlice.checklistsMap.get(candidate.obs.submissionId);
    const countryRes = chk
      ? resolveChecklistCountryStrict(chk, hasExplicitCountryColumn)
      : {
          countryCode: null,
          countryName: null,
          resolutionSource: 'unresolved' as const
        };
    const resolvedLocationName =
      chk?.locationName && chk.locationName !== 'Unspecified Location'
        ? chk.locationName
        : candidate.obs.locationName &&
            candidate.obs.locationName !== 'Unspecified Location'
          ? candidate.obs.locationName
          : null;

    return {
      month: candidate.obs.month ?? null,
      dayOfMonth: parseIsoDayOfMonth(candidate.obs.date),
      speciesBinomial: candidate.binomial,
      commonName:
        speciesInfo?.commonName ??
        candidate.resolved.commonName ??
        candidate.obs.commonName,
      family: speciesInfo?.family ?? candidate.resolved.family ?? null,
      countKind: candidate.obs.count.kind,
      countNumeric:
        candidate.obs.count.kind === 'numeric'
          ? candidate.obs.count.value
          : null,
      locationName: resolvedLocationName,
      county: chk?.county ?? candidate.obs.county ?? null,
      stateProvince: chk?.stateProvince ?? candidate.obs.stateProvince ?? null,
      countryCode: countryRes.countryCode,
      countryName: countryRes.countryName
    };
  };

  const firstObservation = toYearObservationPoint(firstObsCandidate);
  const lastObservation = toYearObservationPoint(lastObsCandidate);
  const hasDistinctFirstAndLastObservation = Boolean(
    firstObsCandidate &&
      lastObsCandidate &&
      firstObsCandidate.obs.rowId !== lastObsCandidate.obs.rowId
  );

  const totalCountableSpecies = allSpeciesItemsInYear.length;
  const hasMediumOrExcluded =
    mediumConfidenceSpeciesCount > 0 ||
    excludedNonSpeciesBreakdown.totalExcludedNonSpeciesTaxa > 0;

  const maxFamilySpeciesCount = topFamilies[0]?.speciesCount ?? 0;
  const tiedTopFamilies =
    maxFamilySpeciesCount > 0
      ? topFamilies.filter((f) => f.speciesCount === maxFamilySpeciesCount)
      : [];

  const taxonomicDiversityMetric: MetricResult<TaxonomicDiversityValue> = {
    metricId: 'taxonomic_diversity',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      totalObservationsInYear === 0
        ? 'insufficient_data'
        : hasMediumOrExcluded
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      countableSpeciesObservationRowsCount,
      totalObservationsInYear,
      'Observation'
    ),
    value:
      totalObservationsInYear > 0
        ? {
            totalCountableSpecies,
            speciesPerActiveDayAvg:
              activeDaysCount > 0
                ? totalCountableSpecies / activeDaysCount
                : 0,
            highConfidenceSpeciesCount,
            mediumConfidenceSpeciesCount,
            uniqueTotalTaxaCount: uniqueTaxaInYearSet.size,
            consolidatedSubspeciesCount,
            excludedNonSpeciesBreakdown,
            uniqueFamiliesCount: familyMap.size,
            unassignedFamilySpeciesCount,
            topFamilies,
            tiedTopFamilies,
            firstObservation,
            lastObservation,
            hasDistinctFirstAndLastObservation
          }
        : null,
    caveatNote: hasMediumOrExcluded
      ? `${highConfidenceSpeciesCount} species verified with high confidence and ${mediumConfidenceSpeciesCount} with medium confidence (via eBird taxonomicOrder); ${excludedNonSpeciesBreakdown.totalExcludedNonSpeciesTaxa} non-species taxa excluded.`
      : null,
    formulaSummary:
      'Distinct parent speciesBinomials (deduplicating subspecies and excluding spuh, slash, hybrid, domestic, and unverified entries).'
  };

  // ---------------------------------------------------------------------------
  // 4. Top Birds by Checklists — Deduplicated Presence Ranking (tier_1_universal)
  // ---------------------------------------------------------------------------
  const sortedByChecklists = [...allSpeciesItemsInYear]
    .sort((a, b) => {
      if (b.checklistsCount !== a.checklistsCount) {
        return b.checklistsCount - a.checklistsCount;
      }
      if (b.quantifiedIndividualsSum !== a.quantifiedIndividualsSum) {
        return b.quantifiedIndividualsSum - a.quantifiedIndividualsSum;
      }
      const orderA = a.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.speciesBinomial.localeCompare(b.speciesBinomial);
    })
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const maxChecklistsForSpecies = sortedByChecklists[0]?.checklistsCount ?? 0;
  const tiedBirdsOfTheYear =
    maxChecklistsForSpecies > 0
      ? sortedByChecklists.filter(
          (item) => item.checklistsCount === maxChecklistsForSpecies
        )
      : [];

  const checklistsWithAnyCountableSpecies = checklistsInYear.filter(
    (c) => c.uniqueSpeciesBinomials.size > 0
  ).length;

  const topChecklistsHasMediumConfidence = sortedByChecklists
    .slice(0, 10)
    .some((item) => item.resolutionConfidence === 'medium');

  const topBirdsByChecklistsMetric: MetricResult<TopBirdsByChecklistsValue> = {
    metricId: 'top_birds_by_checklists',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      sortedByChecklists.length === 0
        ? 'insufficient_data'
        : topChecklistsHasMediumConfidence
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      checklistsWithAnyCountableSpecies,
      totalChecklistsInYear,
      'Checklist'
    ),
    value:
      sortedByChecklists.length > 0
        ? {
            metricScope: 'deduplicated_checklist_presence',
            birdOfTheYear: sortedByChecklists[0] ?? null,
            tiedBirdsOfTheYear,
            rankings: sortedByChecklists.slice(0, 15)
          }
        : null,
    caveatNote: topChecklistsHasMediumConfidence
      ? 'Each species is counted at most once per checklist (Submission ID), including Count = X records. Includes species resolved with medium confidence via eBird taxonomicOrder.'
      : null,
    formulaSummary:
      'Ranked by distinct checklists (Submission IDs) containing the speciesBinomial.'
  };

  // ---------------------------------------------------------------------------
  // 5. Top Birds by Quantified Individuals (tier_2_conditional)
  // ---------------------------------------------------------------------------
  let quantifiedSpeciesObsCount = 0;
  let totalQuantifiedIndividualsInYear = 0;
  let totalXCountObservationsInYear = 0;
  let totalMissingCountObservationsInYear = 0;

  for (const sp of allSpeciesItemsInYear) {
    quantifiedSpeciesObsCount += sp.quantifiedObservationsCount;
    totalQuantifiedIndividualsInYear += sp.quantifiedIndividualsSum;
    totalXCountObservationsInYear += sp.xCountObservationsCount;
    totalMissingCountObservationsInYear += sp.missingCountObservationsCount;
  }

  const sortedByIndividuals = [...allSpeciesItemsInYear]
    .filter((item) => item.quantifiedIndividualsSum > 0)
    .sort((a, b) => {
      if (b.quantifiedIndividualsSum !== a.quantifiedIndividualsSum) {
        return b.quantifiedIndividualsSum - a.quantifiedIndividualsSum;
      }
      if (b.checklistsCount !== a.checklistsCount) {
        return b.checklistsCount - a.checklistsCount;
      }
      const orderA = a.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.speciesBinomial.localeCompare(b.speciesBinomial);
    })
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const mostSeenBird = sortedByIndividuals[0] ?? null;
  const maxIndividualsForSpecies = mostSeenBird?.quantifiedIndividualsSum ?? 0;
  const tiedMostSeenBirds =
    maxIndividualsForSpecies > 0
      ? sortedByIndividuals.filter(
          (item) => item.quantifiedIndividualsSum === maxIndividualsForSpecies
        )
      : [];

  const hasUnquantifiedSpeciesObs =
    totalXCountObservationsInYear > 0 || totalMissingCountObservationsInYear > 0;

  const topBirdsByIndividualsMetric: MetricResult<TopBirdsByIndividualsValue> = {
    metricId: 'top_birds_by_individuals',
    tier: 'tier_2_conditional',
    isExperimental: false,
    status:
      quantifiedSpeciesObsCount === 0
        ? 'insufficient_data'
        : hasUnquantifiedSpeciesObs || mediumConfidenceSpeciesCount > 0
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      quantifiedSpeciesObsCount,
      countableSpeciesObservationRowsCount,
      'Observation'
    ),
    value:
      quantifiedSpeciesObsCount > 0
        ? {
            metricScope: 'quantified_individuals_lower_bound',
            totalQuantifiedIndividualsInYear,
            totalXCountObservationsInYear,
            totalMissingCountObservationsInYear,
            mostSeenBird,
            tiedMostSeenBirds,
            rankings: sortedByIndividuals.slice(0, 15)
          }
        : null,
    caveatNote: hasUnquantifiedSpeciesObs
      ? `Lower-bound sum of numeric counts across ${quantifiedSpeciesObsCount} of ${countableSpeciesObservationRowsCount} species observations (${totalXCountObservationsInYear} 'X' presence-only records and ${totalMissingCountObservationsInYear} blank counts excluded, never treated as 0 or 1).`
      : 'Sum of explicit numeric counts across all observations in the year.',
    formulaSummary:
      'Sum of numeric Count values per speciesBinomial (Count = X and missing counts excluded from numeric sum).'
  };

  // ---------------------------------------------------------------------------
  // 6. Top Single-Observation Flock Records (tier_2_conditional)
  // ---------------------------------------------------------------------------
  interface RawFlockCandidate {
    speciesBinomial: string;
    commonName: string;
    commonNameRaw: string;
    scientificNameRaw: string;
    family: string | null;
    resolutionStatus: ResolvedTaxon['resolutionStatus'];
    resolutionConfidence: ResolvedTaxon['resolutionConfidence'];
    supportingEvidence: string[];
    maxIndividualCountInSingleObservation: number;
    month: number | null;
    dayOfMonth: number | null;
    locationId: string | null;
    locationName: string | null;
    county: string | null;
    stateProvince: string | null;
    countryCode: string | null;
    countryName: string | null;
    submissionId: string;
    dateIso: string;
    taxonomicOrder: number | null;
  }

  const flockCandidates: RawFlockCandidate[] = [];
  for (const obs of observationsInYear) {
    if (obs.count.kind !== 'numeric' || obs.count.value <= 0) continue;
    const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
    if (!resolved || !resolved.isCountableSpecies || !resolved.speciesBinomial) {
      continue;
    }
    const chk = yearSlice.checklistsMap.get(obs.submissionId);
    const countryRes = chk
      ? resolveChecklistCountryStrict(chk, hasExplicitCountryColumn)
      : {
          countryCode: null,
          countryName: null,
          resolutionSource: 'unresolved' as const
        };
    flockCandidates.push({
      speciesBinomial: resolved.speciesBinomial,
      commonName: obs.commonName,
      commonNameRaw: obs.commonNameRaw,
      scientificNameRaw: obs.scientificNameRaw,
      family: resolved.family,
      resolutionStatus: resolved.resolutionStatus,
      resolutionConfidence: resolved.resolutionConfidence,
      supportingEvidence: [...resolved.supportingEvidence],
      maxIndividualCountInSingleObservation: obs.count.value,
      month: obs.month,
      dayOfMonth: parseIsoDayOfMonth(obs.date),
      locationId:
        chk?.locationId && chk.locationId !== 'CONFLICT'
          ? chk.locationId
          : obs.locationId || null,
      locationName:
        chk?.locationName && chk.locationName !== 'Unspecified Location'
          ? chk.locationName
          : obs.locationName || null,
      county: chk?.county ?? obs.county ?? null,
      stateProvince: obs.stateProvince,
      countryCode: countryRes.countryCode,
      countryName: countryRes.countryName,
      submissionId: obs.submissionId,
      dateIso: obs.date,
      taxonomicOrder: resolved.taxonomicOrder
    });
  }

  flockCandidates.sort((a, b) => {
    if (
      b.maxIndividualCountInSingleObservation !==
      a.maxIndividualCountInSingleObservation
    ) {
      return (
        b.maxIndividualCountInSingleObservation -
        a.maxIndividualCountInSingleObservation
      );
    }
    const orderA = a.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.speciesBinomial.localeCompare(b.speciesBinomial);
  });

  const singleFlockSubmissionIdsByRank: Record<number, string> = {};
  const singleFlockDatesIsoByRank: Record<number, string> = {};
  const topFlockRecords: SingleFlockRecordItem[] = flockCandidates
    .slice(0, 10)
    .map((cand, index) => {
      const rank = index + 1;
      singleFlockSubmissionIdsByRank[rank] = cand.submissionId;
      singleFlockDatesIsoByRank[rank] = cand.dateIso;
      return {
        rank,
        speciesBinomial: cand.speciesBinomial,
        commonName: cand.commonName,
        commonNameRaw: cand.commonNameRaw,
        scientificNameRaw: cand.scientificNameRaw,
        family: cand.family,
        resolutionStatus: cand.resolutionStatus,
        resolutionConfidence: cand.resolutionConfidence,
        supportingEvidence: cand.supportingEvidence,
        maxIndividualCountInSingleObservation:
          cand.maxIndividualCountInSingleObservation,
        month: cand.month,
        dayOfMonth: cand.dayOfMonth,
        locationId: cand.locationId,
        locationName: cand.locationName,
        county: cand.county,
        stateProvince: cand.stateProvince,
        countryCode: cand.countryCode,
        countryName: cand.countryName
      };
    });

  const maxSingleFlockCount =
    topFlockRecords[0]?.maxIndividualCountInSingleObservation ?? 0;
  const tiedBiggestFlocks =
    maxSingleFlockCount > 0
      ? topFlockRecords.filter(
          (r) =>
            r.maxIndividualCountInSingleObservation === maxSingleFlockCount
        )
      : [];

  const topSingleFlockRecordsMetric: MetricResult<TopSingleFlockRecordsValue> = {
    metricId: 'top_single_flock_records',
    tier: 'tier_2_conditional',
    isExperimental: false,
    status:
      topFlockRecords.length === 0
        ? 'insufficient_data'
        : 'calculable_with_caveats',
    coverage: makeCoverage(
      quantifiedSpeciesObsCount,
      countableSpeciesObservationRowsCount,
      'Observation'
    ),
    value:
      topFlockRecords.length > 0
        ? {
            metricScope: 'single_observation_max_count',
            records: topFlockRecords,
            tiedBiggestFlocks
          }
        : null,
    caveatNote:
      'Represents highest numeric count logged in a single checklist observation; does not represent annual population abundance.',
    formulaSummary:
      'Maximum single-row numeric Count value for a countable species in targetYear.'
  };

  // ---------------------------------------------------------------------------
  // 7. Personal Discoveries — First-Recorded Species in Export (tier_1_universal)
  // ---------------------------------------------------------------------------
  const earliestYearInExport =
    dataset.availableYearsDesc[dataset.availableYearsDesc.length - 1] ?? targetYear;
  const isBaselineFirstYearInExport = targetYear === earliestYearInExport;

  const firstSeenSubmissionIdBySpecies: Record<string, string> = {};
  const firstSeenDateIsoBySpecies: Record<string, string> = {};

  interface RawDiscoveryCandidate {
    speciesBinomial: string;
    commonName: string;
    commonNameRaw: string;
    scientificNameRaw: string;
    family: string | null;
    taxonomicOrder: number | null;
    resolutionStatus: ResolvedTaxon['resolutionStatus'];
    resolutionConfidence: ResolvedTaxon['resolutionConfidence'];
    supportingEvidence: string[];
    firstSeenDateIso: string;
    firstStartTimeMinutes: number | null;
    firstObservedMonth: number | null;
    firstObservedDayOfMonth: number | null;
    locationName: string | null;
    county: string | null;
    stateProvince: string | null;
    countryCode: string | null;
    countryName: string | null;
    submissionId: string;
  }

  const rawDiscoveries: RawDiscoveryCandidate[] = [];
  const lifersByCountryCode = new Map<string, Set<string>>();

  for (const [binomial, allTimeSummary] of dataset.allTimeSpeciesSummariesMap.entries()) {
    if (allTimeSummary.firstSeenYear !== targetYear) continue;

    const firstObsRow = observationsInYear.find((o) => {
      const r = dataset.taxonCatalog.get(o.normalizedScientificName);
      return (
        r?.speciesBinomial === binomial &&
        o.submissionId === allTimeSummary.firstSeenSubmissionId
      );
    });
    const firstChk = yearSlice.checklistsMap.get(
      allTimeSummary.firstSeenSubmissionId
    );
    const countryRes = firstChk
      ? resolveChecklistCountryStrict(firstChk, hasExplicitCountryColumn)
      : {
          countryCode: null,
          countryName: null,
          resolutionSource: 'unresolved' as const
        };

    if (countryRes.countryCode) {
      let setForCountry = lifersByCountryCode.get(countryRes.countryCode);
      if (!setForCountry) {
        setForCountry = new Set<string>();
        lifersByCountryCode.set(countryRes.countryCode, setForCountry);
      }
      setForCountry.add(binomial);
    }

    const resolvedTaxon =
      dataset.taxonCatalog.get(binomial) ??
      (firstObsRow
        ? dataset.taxonCatalog.get(firstObsRow.normalizedScientificName)
        : undefined);

    const resolutionStatus = resolvedTaxon?.resolutionStatus ?? 'resolved_rule';
    const resolutionConfidence = resolvedTaxon?.resolutionConfidence ?? 'medium';
    const supportingEvidence = resolvedTaxon?.supportingEvidence ?? [];

    firstSeenSubmissionIdBySpecies[binomial] =
      allTimeSummary.firstSeenSubmissionId;
    firstSeenDateIsoBySpecies[binomial] = allTimeSummary.firstSeenDate;

    rawDiscoveries.push({
      speciesBinomial: binomial,
      commonName: allTimeSummary.commonName,
      commonNameRaw: allTimeSummary.commonNameRaw,
      scientificNameRaw: allTimeSummary.scientificNameRaw,
      family: allTimeSummary.family,
      taxonomicOrder: allTimeSummary.taxonomicOrder,
      resolutionStatus,
      resolutionConfidence,
      supportingEvidence,
      firstSeenDateIso: allTimeSummary.firstSeenDate,
      firstStartTimeMinutes:
        firstChk?.startTimeMinutes ?? firstObsRow?.startTimeMinutes ?? null,
      firstObservedMonth: firstObsRow?.month ?? null,
      firstObservedDayOfMonth: parseIsoDayOfMonth(allTimeSummary.firstSeenDate),
      locationName:
        firstChk?.locationName &&
        firstChk.locationName !== 'Unspecified Location'
          ? firstChk.locationName
          : firstObsRow?.locationName || null,
      county: firstChk?.county ?? firstObsRow?.county ?? null,
      stateProvince: firstObsRow?.stateProvince ?? null,
      countryCode: countryRes.countryCode,
      countryName: countryRes.countryName,
      submissionId: allTimeSummary.firstSeenSubmissionId
    });
  }

  rawDiscoveries.sort((a, b) => {
    if (a.firstSeenDateIso !== b.firstSeenDateIso) {
      return a.firstSeenDateIso.localeCompare(b.firstSeenDateIso);
    }
    if (
      a.firstStartTimeMinutes !== null &&
      b.firstStartTimeMinutes !== null &&
      a.firstStartTimeMinutes !== b.firstStartTimeMinutes
    ) {
      return a.firstStartTimeMinutes - b.firstStartTimeMinutes;
    }
    const orderA = a.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.speciesBinomial.localeCompare(b.speciesBinomial);
  });

  let highConfidenceNewSpeciesCount = 0;
  let mediumConfidenceNewSpeciesCount = 0;

  const discoveries: PersonalDiscoveryItem[] = rawDiscoveries.map((d, idx) => {
    if (d.resolutionConfidence === 'high') highConfidenceNewSpeciesCount += 1;
    else if (d.resolutionConfidence === 'medium') {
      mediumConfidenceNewSpeciesCount += 1;
    }
    return {
      chronologicalIndex: idx + 1,
      speciesBinomial: d.speciesBinomial,
      commonName: d.commonName,
      commonNameRaw: d.commonNameRaw,
      scientificNameRaw: d.scientificNameRaw,
      family: d.family,
      taxonomicOrder: d.taxonomicOrder,
      resolutionStatus: d.resolutionStatus,
      resolutionConfidence: d.resolutionConfidence,
      supportingEvidence: d.supportingEvidence,
      firstObservedMonth: d.firstObservedMonth,
      firstObservedDayOfMonth: d.firstObservedDayOfMonth,
      locationName: d.locationName,
      county: d.county,
      stateProvince: d.stateProvince,
      countryCode: d.countryCode,
      countryName: d.countryName
    };
  });

  const earliestLiferDateIso = rawDiscoveries[0]?.firstSeenDateIso ?? null;
  const latestLiferDateIso =
    rawDiscoveries[rawDiscoveries.length - 1]?.firstSeenDateIso ?? null;

  const firstLifer: PersonalDiscoveryItem | null = discoveries[0] ?? null;
  const firstLifers: PersonalDiscoveryItem[] = earliestLiferDateIso
    ? discoveries.filter(
        (_, idx) => rawDiscoveries[idx]?.firstSeenDateIso === earliestLiferDateIso
      )
    : [];

  const lastLifer: PersonalDiscoveryItem | null =
    discoveries[discoveries.length - 1] ?? null;
  const lastLifers: PersonalDiscoveryItem[] = latestLiferDateIso
    ? discoveries.filter(
        (_, idx) => rawDiscoveries[idx]?.firstSeenDateIso === latestLiferDateIso
      )
    : [];

  const liferCountsByMonth = new Array<number>(12).fill(0);
  for (const d of discoveries) {
    if (
      d.firstObservedMonth !== null &&
      d.firstObservedMonth >= 1 &&
      d.firstObservedMonth <= 12
    ) {
      liferCountsByMonth[d.firstObservedMonth - 1] =
        (liferCountsByMonth[d.firstObservedMonth - 1] ?? 0) + 1;
    }
  }

  let runningLiferCumulative = 0;
  let peakLiferCount = 0;
  const monthlyLiferBreakdown: MonthlyLiferActivityItem[] =
    liferCountsByMonth.map((lifersCount, idx) => {
      runningLiferCumulative += lifersCount;
      if (lifersCount > peakLiferCount) {
        peakLiferCount = lifersCount;
      }
      return {
        month: idx + 1,
        lifersCount,
        cumulativeLifersCount: runningLiferCumulative
      };
    });

  const peakLiferMonths: number[] =
    peakLiferCount > 0
      ? monthlyLiferBreakdown
          .filter((m) => m.lifersCount === peakLiferCount)
          .map((m) => m.month)
      : [];

  const previousYearForLifers = targetYear - 1;
  const hasTargetYearLogsForLifers =
    dataset.availableYearsDesc.includes(targetYear) &&
    observationsInYear.length > 0;
  const hasPreviousYearLogsForLifers =
    dataset.availableYearsDesc.includes(previousYearForLifers);
  let previousYearLifersCount = 0;
  if (hasTargetYearLogsForLifers && hasPreviousYearLogsForLifers) {
    for (const allTimeSummary of dataset.allTimeSpeciesSummariesMap.values()) {
      if (allTimeSummary.firstSeenYear === previousYearForLifers) {
        previousYearLifersCount += 1;
      }
    }
  }
  const previousYearLifersComparison =
    hasTargetYearLogsForLifers &&
    hasPreviousYearLogsForLifers &&
    previousYearLifersCount > 0
      ? {
          previousYear: previousYearForLifers,
          previousYearLifersCount,
          targetYearLifersCount: discoveries.length,
          deltaPct: Math.round(
            ((discoveries.length - previousYearLifersCount) /
              previousYearLifersCount) *
              100
          )
        }
      : null;

  const personalDiscoveriesMetric: MetricResult<PersonalDiscoveriesValue> = {
    metricId: 'personal_discoveries',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      totalCountableSpecies === 0
        ? 'insufficient_data'
        : isBaselineFirstYearInExport ||
            mediumConfidenceNewSpeciesCount > 0 ||
            hasDateConflictsOrAmbiguities
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      discoveries.length,
      totalCountableSpecies,
      'Species'
    ),
    value:
      totalCountableSpecies > 0
        ? {
            metricScope: 'first_recorded_in_export_history',
            isBaselineFirstYearInExport,
            newSpeciesCount: discoveries.length,
            highConfidenceNewSpeciesCount,
            mediumConfidenceNewSpeciesCount,
            firstLifer,
            firstLifers,
            lastLifer,
            lastLifers,
            monthlyLiferBreakdown,
            peakLiferCount,
            peakLiferMonths,
            discoveries,
            previousYearLifersComparison
          }
        : null,
    caveatNote: isBaselineFirstYearInExport
      ? `${targetYear} is the earliest year in this eBird export; all ${discoveries.length} species in ${targetYear} represent initial baseline records in the file rather than additions over prior exported years.`
      : `Identifies species whose earliest observation in this eBird export occurred in ${targetYear}.`,
    formulaSummary:
      'Countable species where min(observation.year across entire export) === targetYear.'
  };

  // ---------------------------------------------------------------------------
  // 7b. Daily Records — The Big Day (by Species) & Most Productive Day (by Individuals)
  // ---------------------------------------------------------------------------
  interface InternalDayBucket {
    dateIso: string;
    month: number;
    dayOfMonth: number;
    checklistIds: Set<string>;
    speciesSet: Set<string>;
    quantifiedIndividualsSum: number;
    xCountObservationsCount: number;
    stateProvinceSet: Set<string>;
  }

  const dayBucketsMap = new Map<string, InternalDayBucket>();

  for (const chk of checklistsInYear) {
    if (!chk.date || chk.month === null) continue;
    const dayOfMonth = parseIsoDayOfMonth(chk.date);
    if (dayOfMonth === null) continue;

    let bucket = dayBucketsMap.get(chk.date);
    if (!bucket) {
      bucket = {
        dateIso: chk.date,
        month: chk.month,
        dayOfMonth,
        checklistIds: new Set<string>(),
        speciesSet: new Set<string>(),
        quantifiedIndividualsSum: 0,
        xCountObservationsCount: 0,
        stateProvinceSet: new Set<string>()
      };
      dayBucketsMap.set(chk.date, bucket);
    }

    bucket.checklistIds.add(chk.submissionId);
    for (const sp of chk.uniqueSpeciesBinomials) {
      bucket.speciesSet.add(sp);
    }
    if (chk.stateProvince) {
      bucket.stateProvinceSet.add(chk.stateProvince.trim().toUpperCase());
    }
  }

  for (const obs of observationsInYear) {
    if (!obs.date || !obs.normalizedScientificName) continue;
    const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
    if (!resolved || !resolved.isCountableSpecies || !resolved.speciesBinomial) {
      continue;
    }
    const bucket = dayBucketsMap.get(obs.date);
    if (!bucket) continue;

    if (obs.count.kind === 'numeric') {
      bucket.quantifiedIndividualsSum += obs.count.value;
    } else if (obs.count.kind === 'presence_x') {
      bucket.xCountObservationsCount += 1;
    }
  }

  const allDayBuckets = Array.from(dayBucketsMap.values());

  const daysSortedBySpecies = [...allDayBuckets]
    .filter((b) => b.speciesSet.size > 0)
    .sort((a, b) => {
      if (b.speciesSet.size !== a.speciesSet.size) {
        return b.speciesSet.size - a.speciesSet.size;
      }
      if (b.checklistIds.size !== a.checklistIds.size) {
        return b.checklistIds.size - a.checklistIds.size;
      }
      if (b.quantifiedIndividualsSum !== a.quantifiedIndividualsSum) {
        return b.quantifiedIndividualsSum - a.quantifiedIndividualsSum;
      }
      return a.dateIso.localeCompare(b.dateIso);
    });

  const maxDaySpeciesCount = daysSortedBySpecies[0]?.speciesSet.size ?? 0;
  const tiedBigDayBuckets =
    maxDaySpeciesCount > 0
      ? daysSortedBySpecies.filter((b) => b.speciesSet.size === maxDaySpeciesCount)
      : [];

  const toDailySpeciesRecordItem = (
    b: InternalDayBucket
  ): DailySpeciesRecordItem => {
    let highCount = 0;
    let mediumCount = 0;
    let lifersCountOnDay = 0;
    for (const sp of b.speciesSet) {
      const taxon = dataset.taxonCatalog.get(sp);
      if (taxon?.resolutionConfidence === 'high') highCount += 1;
      else mediumCount += 1;
      const allTimeSummary = dataset.allTimeSpeciesSummariesMap.get(sp);
      if (allTimeSummary?.firstSeenDate === b.dateIso) {
        lifersCountOnDay += 1;
      }
    }

    // Top species by quantified individuals on this date across all checklists of that day
    const daySpeciesAgg = new Map<
      string,
      {
        speciesBinomial: string;
        commonName: string;
        family: string | null;
        taxonomicOrder: number | null;
        resolutionConfidence: ResolvedTaxon['resolutionConfidence'];
        quantifiedIndividualsSum: number;
        checklistIds: Set<string>;
      }
    >();

    for (const obs of observationsInYear) {
      if (obs.date !== b.dateIso || !obs.normalizedScientificName) continue;
      if (obs.count.kind !== 'numeric' || obs.count.value <= 0) continue;
      const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
      if (
        !resolved ||
        !resolved.isCountableSpecies ||
        !resolved.speciesBinomial
      ) {
        continue;
      }
      const bin = resolved.speciesBinomial;
      let entry = daySpeciesAgg.get(bin);
      if (!entry) {
        entry = {
          speciesBinomial: bin,
          commonName: obs.commonName,
          family: resolved.family,
          taxonomicOrder: resolved.taxonomicOrder,
          resolutionConfidence: resolved.resolutionConfidence,
          quantifiedIndividualsSum: 0,
          checklistIds: new Set<string>()
        };
        daySpeciesAgg.set(bin, entry);
      } else if (
        resolved.category === 'species' &&
        obs.normalizedScientificName === bin &&
        entry.commonName.includes('(')
      ) {
        entry.commonName = obs.commonName;
      }
      entry.quantifiedIndividualsSum += obs.count.value;
      entry.checklistIds.add(obs.submissionId);
    }

    const sortedDaySpecies: DayTopSpeciesByIndividualsItem[] = Array.from(
      daySpeciesAgg.values()
    )
      .sort((x, y) => {
        if (y.quantifiedIndividualsSum !== x.quantifiedIndividualsSum) {
          return y.quantifiedIndividualsSum - x.quantifiedIndividualsSum;
        }
        if (y.checklistIds.size !== x.checklistIds.size) {
          return y.checklistIds.size - x.checklistIds.size;
        }
        const ox = x.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
        const oy = y.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
        if (ox !== oy) return ox - oy;
        return x.speciesBinomial.localeCompare(y.speciesBinomial);
      })
      .map((item) => ({
        speciesBinomial: item.speciesBinomial,
        commonName: item.commonName,
        family: item.family,
        quantifiedIndividualsSum: item.quantifiedIndividualsSum,
        checklistsCountOnDay: item.checklistIds.size,
        resolutionConfidence: item.resolutionConfidence
      }));

    const maxDaySpInd = sortedDaySpecies[0]?.quantifiedIndividualsSum ?? 0;
    const tiedTopSpeciesByIndividualsOnDay =
      maxDaySpInd > 0
        ? sortedDaySpecies.filter(
            (s) => s.quantifiedIndividualsSum === maxDaySpInd
          )
        : [];

    const dayChecklists = checklistsInYear.filter((c) => c.date === b.dateIso);
    const dayLocMap = new Map<
      string,
      {
        locationName: string;
        speciesSet: Set<string>;
        checklistsCount: number;
        representativeChk: Checklist;
      }
    >();
    for (const chk of dayChecklists) {
      if (!chk.locationName || chk.locationName === 'Unspecified Location') {
        continue;
      }
      let locAgg = dayLocMap.get(chk.locationName);
      if (!locAgg) {
        locAgg = {
          locationName: chk.locationName,
          speciesSet: new Set<string>(),
          checklistsCount: 0,
          representativeChk: chk
        };
        dayLocMap.set(chk.locationName, locAgg);
      }
      locAgg.checklistsCount += 1;
      for (const sp of chk.uniqueSpeciesBinomials) {
        locAgg.speciesSet.add(sp);
      }
    }
    const rankedDayLocations = Array.from(dayLocMap.values()).sort((x, y) => {
      if (y.speciesSet.size !== x.speciesSet.size) {
        return y.speciesSet.size - x.speciesSet.size;
      }
      if (y.checklistsCount !== x.checklistsCount) {
        return y.checklistsCount - x.checklistsCount;
      }
      return x.locationName.localeCompare(y.locationName);
    });
    const winningDayLoc = rankedDayLocations[0] ?? null;
    const locationNames = rankedDayLocations.map((l) => l.locationName);
    const primaryChk = winningDayLoc?.representativeChk ?? dayChecklists[0];
    const countryRes = primaryChk
      ? resolveChecklistCountryStrict(primaryChk, hasExplicitCountryColumn)
      : {
          countryCode: null,
          countryName: null,
          resolutionSource: 'unresolved' as const
        };
    const stateProvinceCodes = Array.from(b.stateProvinceSet).sort();

    return {
      month: b.month,
      dayOfMonth: b.dayOfMonth,
      uniqueSpeciesCount: b.speciesSet.size,
      lifersCountOnDay,
      highConfidenceSpeciesCount: highCount,
      mediumConfidenceSpeciesCount: mediumCount,
      checklistsCount: b.checklistIds.size,
      quantifiedIndividualsSum: b.quantifiedIndividualsSum,
      stateProvinceCodes,
      primaryLocationName: winningDayLoc?.locationName ?? locationNames[0] ?? null,
      locationNames,
      county: primaryChk?.county ?? null,
      stateProvinceCode:
        primaryChk?.stateProvince?.trim().toUpperCase() ??
        stateProvinceCodes[0] ??
        null,
      countryCode: countryRes.countryCode,
      countryName: countryRes.countryName,
      topSpeciesByIndividualsOnDay: sortedDaySpecies[0] ?? null,
      tiedTopSpeciesByIndividualsOnDay
    };
  };

  const tiedBigDaysBySpecies = tiedBigDayBuckets.map(toDailySpeciesRecordItem);
  const bigDayBySpecies = tiedBigDaysBySpecies[0] ?? null;
  const bigDayBySpeciesDatesIso = tiedBigDayBuckets.map((b) => b.dateIso);

  const daysSortedByIndividuals = [...allDayBuckets]
    .filter((b) => b.quantifiedIndividualsSum > 0)
    .sort((a, b) => {
      if (b.quantifiedIndividualsSum !== a.quantifiedIndividualsSum) {
        return b.quantifiedIndividualsSum - a.quantifiedIndividualsSum;
      }
      if (b.speciesSet.size !== a.speciesSet.size) {
        return b.speciesSet.size - a.speciesSet.size;
      }
      if (b.checklistIds.size !== a.checklistIds.size) {
        return b.checklistIds.size - a.checklistIds.size;
      }
      return a.dateIso.localeCompare(b.dateIso);
    });

  const maxDayIndividualsCount =
    daysSortedByIndividuals[0]?.quantifiedIndividualsSum ?? 0;
  const tiedMostProductiveDayBuckets =
    maxDayIndividualsCount > 0
      ? daysSortedByIndividuals.filter(
          (b) => b.quantifiedIndividualsSum === maxDayIndividualsCount
        )
      : [];

  const toDailyIndividualsRecordItem = (
    b: InternalDayBucket
  ): DailyIndividualsRecordItem => {
    const dayChecklists = checklistsInYear.filter((c) => c.date === b.dateIso);
    const locationNames = Array.from(
      new Set(
        dayChecklists
          .map((c) => c.locationName)
          .filter(
            (name): name is string =>
              Boolean(name) && name !== 'Unspecified Location'
          )
      )
    );
    const primaryChk = dayChecklists[0];
    const countryRes = primaryChk
      ? resolveChecklistCountryStrict(primaryChk, hasExplicitCountryColumn)
      : {
          countryCode: null,
          countryName: null,
          resolutionSource: 'unresolved' as const
        };
    const stateProvinceCodes = Array.from(b.stateProvinceSet).sort();

    return {
      month: b.month,
      dayOfMonth: b.dayOfMonth,
      quantifiedIndividualsSum: b.quantifiedIndividualsSum,
      xCountObservationsCount: b.xCountObservationsCount,
      uniqueSpeciesCount: b.speciesSet.size,
      checklistsCount: b.checklistIds.size,
      stateProvinceCodes,
      primaryLocationName: locationNames[0] ?? null,
      locationNames,
      county: primaryChk?.county ?? null,
      stateProvinceCode:
        primaryChk?.stateProvince?.trim().toUpperCase() ??
        stateProvinceCodes[0] ??
        null,
      countryCode: countryRes.countryCode,
      countryName: countryRes.countryName
    };
  };

  const tiedMostProductiveDaysByIndividuals =
    tiedMostProductiveDayBuckets.map(toDailyIndividualsRecordItem);
  const mostProductiveDayByIndividuals =
    tiedMostProductiveDaysByIndividuals[0] ?? null;
  const mostProductiveDayByIndividualsDatesIso =
    tiedMostProductiveDayBuckets.map((b) => b.dateIso);

  const dailyRecordsMetric: MetricResult<DailyRecordsValue> = {
    metricId: 'daily_records',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      allDayBuckets.length === 0 || !bigDayBySpecies
        ? 'insufficient_data'
        : hasUnquantifiedSpeciesObs || hasMediumOrExcluded
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      totalChecklistsInYear,
      totalChecklistsInYear,
      'Checklist'
    ),
    value:
      allDayBuckets.length > 0 && bigDayBySpecies
        ? {
            bigDayBySpecies,
            tiedBigDaysBySpecies,
            mostProductiveDayByIndividuals,
            tiedMostProductiveDaysByIndividuals
          }
        : null,
    caveatNote: hasUnquantifiedSpeciesObs
      ? 'Big Day species counts deduplicate parent species across all checklists on that calendar date; Most Productive Day individual totals sum explicit numeric counts only (excluding Count = X records).'
      : null,
    formulaSummary:
      'Calendar date(s) in targetYear with maximum deduplicated countable species richness and maximum quantified individuals sum.'
  };

  // ---------------------------------------------------------------------------
  // 8. Geographic Summary (Countries, States/Provinces, Counties, Locations)
  //    Strict ISO 3166-1 prefix recognition & per-checklist species deduplication
  // ---------------------------------------------------------------------------
  let resolvedCountryChecklistsCount = 0;
  let unresolvedCountryChecklistsCount = 0;
  const countriesAgg = new Map<
    string,
    {
      countryName: string;
      resolutionSource: Exclude<CountryResolutionSource, 'unresolved'>;
      checklistIds: Set<string>;
      speciesSet: Set<string>;
    }
  >();

  let checklistsWithStateCount = 0;
  const statesAgg = new Map<
    string,
    {
      countryCode: string | null;
      checklistIds: Set<string>;
      speciesSet: Set<string>;
    }
  >();

  let checklistsWithCountyCount = 0;
  const countiesAgg = new Map<
    string,
    {
      countyName: string;
      stateProvinceCode: string | null;
      checklistIds: Set<string>;
      speciesSet: Set<string>;
    }
  >();

  let checklistsWithLocationCount = 0;
  const locationsAgg = new Map<
    string,
    {
      locationId: string;
      locationName: string;
      county: string | null;
      stateProvinceCode: string | null;
      countryCode: string | null;
      countryName: string | null;
      checklistIds: Set<string>;
      speciesSet: Set<string>;
      visitDatesIso: Set<string>;
      speciesStatsMap: Map<
        string,
        {
          speciesBinomial: string;
          commonName: string;
          family: string | null;
          taxonomicOrder: number | null;
          resolutionConfidence: ResolvedTaxon['resolutionConfidence'];
          checklistIds: Set<string>;
          quantifiedIndividualsSum: number;
        }
      >;
    }
  >();

  for (const chk of checklistsInYear) {
    // 8a. Country resolution (explicit column or ISO 3166-1 prefix from State/Province)
    const countryRes = resolveChecklistCountryStrict(
      chk,
      hasExplicitCountryColumn
    );
    if (
      countryRes.resolutionSource !== 'unresolved' &&
      countryRes.countryCode &&
      countryRes.countryName
    ) {
      resolvedCountryChecklistsCount += 1;
      let cEntry = countriesAgg.get(countryRes.countryCode);
      if (!cEntry) {
        cEntry = {
          countryName: countryRes.countryName,
          resolutionSource: countryRes.resolutionSource,
          checklistIds: new Set<string>(),
          speciesSet: new Set<string>()
        };
        countriesAgg.set(countryRes.countryCode, cEntry);
      }
      cEntry.checklistIds.add(chk.submissionId);
      for (const sp of chk.uniqueSpeciesBinomials) {
        cEntry.speciesSet.add(sp);
      }
    } else {
      unresolvedCountryChecklistsCount += 1;
    }

    // 8b. State/Province (normalized trim/uppercase for grouping consistency)
    if (chk.stateProvince) {
      const cleanState = chk.stateProvince.trim().toUpperCase();
      checklistsWithStateCount += 1;
      let sEntry = statesAgg.get(cleanState);
      if (!sEntry) {
        sEntry = {
          countryCode: countryRes.countryCode,
          checklistIds: new Set<string>(),
          speciesSet: new Set<string>()
        };
        statesAgg.set(cleanState, sEntry);
      }
      sEntry.checklistIds.add(chk.submissionId);
      for (const sp of chk.uniqueSpeciesBinomials) {
        sEntry.speciesSet.add(sp);
      }
    }

    // 8c. County
    if (chk.county) {
      checklistsWithCountyCount += 1;
      const countyKey = `${chk.stateProvince ?? ''}::${chk.county}`;
      let coEntry = countiesAgg.get(countyKey);
      if (!coEntry) {
        coEntry = {
          countyName: chk.county,
          stateProvinceCode: chk.stateProvince,
          checklistIds: new Set<string>(),
          speciesSet: new Set<string>()
        };
        countiesAgg.set(countyKey, coEntry);
      }
      coEntry.checklistIds.add(chk.submissionId);
      for (const sp of chk.uniqueSpeciesBinomials) {
        coEntry.speciesSet.add(sp);
      }
    }

    // 8d. Location (excluding CONFLICT and Unspecified Location)
    if (
      chk.locationId &&
      chk.locationId !== 'CONFLICT' &&
      chk.locationName !== 'Unspecified Location'
    ) {
      checklistsWithLocationCount += 1;
      let locEntry = locationsAgg.get(chk.locationId);
      if (!locEntry) {
        locEntry = {
          locationId: chk.locationId,
          locationName: chk.locationName,
          county: chk.county ?? null,
          stateProvinceCode: chk.stateProvince,
          countryCode: countryRes.countryCode,
          countryName: countryRes.countryName,
          checklistIds: new Set<string>(),
          speciesSet: new Set<string>(),
          visitDatesIso: new Set<string>(),
          speciesStatsMap: new Map()
        };
        locationsAgg.set(chk.locationId, locEntry);
      } else {
        if (!locEntry.county && chk.county) {
          locEntry.county = chk.county;
        }
        if (!locEntry.countryCode && countryRes.countryCode) {
          locEntry.countryCode = countryRes.countryCode;
          locEntry.countryName = countryRes.countryName;
        }
      }
      locEntry.checklistIds.add(chk.submissionId);
      if (chk.date && /^\d{4}-\d{2}-\d{2}$/.test(chk.date)) {
        locEntry.visitDatesIso.add(chk.date);
      }
      for (const sp of chk.uniqueSpeciesBinomials) {
        locEntry.speciesSet.add(sp);
      }
    }
  }

  for (const obs of observationsInYear) {
    if (!obs.locationId || !obs.normalizedScientificName) continue;
    const locEntry = locationsAgg.get(obs.locationId);
    if (!locEntry) continue;
    const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
    if (!resolved || !resolved.isCountableSpecies || !resolved.speciesBinomial) {
      continue;
    }
    const bin = resolved.speciesBinomial;
    let spStat = locEntry.speciesStatsMap.get(bin);
    if (!spStat) {
      spStat = {
        speciesBinomial: bin,
        commonName: obs.commonName,
        family: resolved.family,
        taxonomicOrder: resolved.taxonomicOrder,
        resolutionConfidence: resolved.resolutionConfidence,
        checklistIds: new Set<string>(),
        quantifiedIndividualsSum: 0
      };
      locEntry.speciesStatsMap.set(bin, spStat);
    } else if (
      resolved.category === 'species' &&
      obs.normalizedScientificName === bin &&
      spStat.commonName.includes('(')
    ) {
      spStat.commonName = obs.commonName;
    }
    spStat.checklistIds.add(obs.submissionId);
    if (obs.count.kind === 'numeric') {
      spStat.quantifiedIndividualsSum += obs.count.value;
    }
  }

  const countriesList: CountrySummaryItem[] = Array.from(countriesAgg.entries())
    .map(([countryCode, data]) => ({
      countryCode,
      countryName: data.countryName,
      resolutionSource: data.resolutionSource,
      checklistsCount: data.checklistIds.size,
      uniqueSpeciesCount: data.speciesSet.size,
      lifersCount: lifersByCountryCode.get(countryCode)?.size ?? 0
    }))
    .sort((a, b) => {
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

  const statesList: StateProvinceSummaryItem[] = Array.from(statesAgg.entries())
    .map(([stateProvinceCode, data]) => ({
      stateProvinceCode,
      countryCode: data.countryCode,
      checklistsCount: data.checklistIds.size,
      uniqueSpeciesCount: data.speciesSet.size
    }))
    .sort((a, b) => b.checklistsCount - a.checklistsCount);

  const countiesList: CountySummaryItem[] = Array.from(countiesAgg.values())
    .map((data) => ({
      countyName: data.countyName,
      stateProvinceCode: data.stateProvinceCode,
      checklistsCount: data.checklistIds.size,
      uniqueSpeciesCount: data.speciesSet.size
    }))
    .sort((a, b) => b.checklistsCount - a.checklistsCount);

  const parseIsoMonthInt = (iso: string | null | undefined): number | null => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const m = iso.split('-')[1];
    return m ? Number.parseInt(m, 10) : null;
  };

  const locationItems: LocationRankingItem[] = Array.from(locationsAgg.values()).map(
    (data) => {
      let highCount = 0;
      let mediumCount = 0;
      for (const sp of data.speciesSet) {
        const taxon = dataset.taxonCatalog.get(sp);
        if (taxon?.resolutionConfidence === 'high') highCount += 1;
        else mediumCount += 1;
      }

      const sortedDates = Array.from(data.visitDatesIso).sort();
      const firstDateIso = sortedDates[0] ?? null;
      const lastDateIso = sortedDates[sortedDates.length - 1] ?? null;

      const sortedLocSpecies: LocationTopSpeciesItem[] = Array.from(
        data.speciesStatsMap.values()
      )
        .sort((a, b) => {
          if (b.checklistIds.size !== a.checklistIds.size) {
            return b.checklistIds.size - a.checklistIds.size;
          }
          if (b.quantifiedIndividualsSum !== a.quantifiedIndividualsSum) {
            return b.quantifiedIndividualsSum - a.quantifiedIndividualsSum;
          }
          const oa = a.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
          const ob = b.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
          if (oa !== ob) return oa - ob;
          return a.speciesBinomial.localeCompare(b.speciesBinomial);
        })
        .map((s) => ({
          speciesBinomial: s.speciesBinomial,
          commonName: s.commonName,
          family: s.family,
          checklistsCountAtLocation: s.checklistIds.size,
          quantifiedIndividualsSumAtLocation: s.quantifiedIndividualsSum,
          resolutionConfidence: s.resolutionConfidence
        }));

      const maxLocSpChk = sortedLocSpecies[0]?.checklistsCountAtLocation ?? 0;
      const tiedTopSpecies =
        maxLocSpChk > 0
          ? sortedLocSpecies.filter(
              (s) => s.checklistsCountAtLocation === maxLocSpChk
            )
          : [];

      return {
        locationId: data.locationId,
        locationName: data.locationName,
        county: data.county,
        stateProvinceCode: data.stateProvinceCode,
        countryCode: data.countryCode,
        countryName: data.countryName,
        checklistsCount: data.checklistIds.size,
        visitDaysCount: data.visitDatesIso.size,
        uniqueSpeciesCount: data.speciesSet.size,
        highConfidenceSpeciesCount: highCount,
        mediumConfidenceSpeciesCount: mediumCount,
        firstVisitMonth: parseIsoMonthInt(firstDateIso),
        firstVisitDayOfMonth: parseIsoDayOfMonth(firstDateIso),
        lastVisitMonth: parseIsoMonthInt(lastDateIso),
        lastVisitDayOfMonth: parseIsoDayOfMonth(lastDateIso),
        topSpecies: sortedLocSpecies[0] ?? null,
        tiedTopSpecies,
        topThreeSpecies: sortedLocSpecies.slice(0, 3),
        requiresUserOptInForShare: true
      };
    }
  );

  const topLocationsByVisits = [...locationItems].sort((a, b) => {
    if (b.checklistsCount !== a.checklistsCount) {
      return b.checklistsCount - a.checklistsCount;
    }
    if (b.uniqueSpeciesCount !== a.uniqueSpeciesCount) {
      return b.uniqueSpeciesCount - a.uniqueSpeciesCount;
    }
    return (a.locationName ?? '').localeCompare(b.locationName ?? '');
  });

  const topLocationsBySpecies = [...locationItems].sort((a, b) => {
    if (b.uniqueSpeciesCount !== a.uniqueSpeciesCount) {
      return b.uniqueSpeciesCount - a.uniqueSpeciesCount;
    }
    if (b.checklistsCount !== a.checklistsCount) {
      return b.checklistsCount - a.checklistsCount;
    }
    return (a.locationName ?? '').localeCompare(b.locationName ?? '');
  });

  const maxLocationVisits = topLocationsByVisits[0]?.checklistsCount ?? 0;
  const tiedMostVisitedLocations =
    maxLocationVisits > 0
      ? topLocationsByVisits.filter(
          (loc) => loc.checklistsCount === maxLocationVisits
        )
      : [];

  const maxLocationSpecies = topLocationsBySpecies[0]?.uniqueSpeciesCount ?? 0;
  const tiedMostDiverseLocations =
    maxLocationSpecies > 0
      ? topLocationsBySpecies.filter(
          (loc) => loc.uniqueSpeciesCount === maxLocationSpecies
        )
      : [];

  const geographicSummary: GeographicSummaryGroup = {
    countries: {
      metricId: 'geographic_countries',
      tier: 'tier_2_conditional',
      isExperimental: false,
      status:
        totalChecklistsInYear === 0
          ? 'insufficient_data'
          : resolvedCountryChecklistsCount === 0
            ? 'unsupported_in_export'
            : unresolvedCountryChecklistsCount > 0 || !hasExplicitCountryColumn
              ? 'calculable_with_caveats'
              : 'calculable',
      coverage: makeCoverage(
        resolvedCountryChecklistsCount,
        totalChecklistsInYear,
        'Checklist'
      ),
      value:
        resolvedCountryChecklistsCount > 0
          ? {
              uniqueCountriesCount: countriesList.length,
              resolvedChecklistsCount: resolvedCountryChecklistsCount,
              unresolvedCountryChecklistsCount,
              countries: countriesList
            }
          : null,
      caveatNote: !hasExplicitCountryColumn
        ? `Export does not contain an explicit Country column; countries were derived by matching the 2-letter prefix of hyphenated State/Province codes against the ISO 3166-1 alpha-2 country catalog (${resolvedCountryChecklistsCount} of ${totalChecklistsInYear} checklists resolved, ${unresolvedCountryChecklistsCount} unresolved; subdivision suffix checked for format only).`
        : unresolvedCountryChecklistsCount > 0
          ? `${unresolvedCountryChecklistsCount} checklists lacked a resolvable country.`
          : null,
      formulaSummary:
        'Countries resolved from explicit Country column (when present) or from a valid ISO 3166-1 alpha-2 prefix in hyphenated State/Province codes (XX-YYY format).'
    },
    statesProvinces: {
      metricId: 'geographic_states_provinces',
      tier: 'tier_1_universal',
      isExperimental: false,
      status:
        checklistsWithStateCount === 0
          ? 'insufficient_data'
          : checklistsWithStateCount < totalChecklistsInYear
            ? 'calculable_with_caveats'
            : 'calculable',
      coverage: makeCoverage(
        checklistsWithStateCount,
        totalChecklistsInYear,
        'Checklist'
      ),
      value:
        checklistsWithStateCount > 0
          ? {
              uniqueStatesProvincesCount: statesList.length,
              statesProvinces: statesList
            }
          : null,
      caveatNote:
        checklistsWithStateCount < totalChecklistsInYear
          ? `State/Province present on ${checklistsWithStateCount} of ${totalChecklistsInYear} checklists.`
          : null,
      formulaSummary:
        'Distinct normalized State/Province codes across checklists in targetYear, with deduplicated species richness.'
    },
    counties: {
      metricId: 'geographic_counties',
      tier: 'tier_2_conditional',
      isExperimental: false,
      status:
        checklistsWithCountyCount === 0
          ? 'insufficient_data'
          : checklistsWithCountyCount < totalChecklistsInYear
            ? 'calculable_with_caveats'
            : 'calculable',
      coverage: makeCoverage(
        checklistsWithCountyCount,
        totalChecklistsInYear,
        'Checklist'
      ),
      value:
        checklistsWithCountyCount > 0
          ? {
              uniqueCountiesCount: countiesList.length,
              counties: countiesList
            }
          : null,
      caveatNote:
        checklistsWithCountyCount < totalChecklistsInYear
          ? `County field populated on ${checklistsWithCountyCount} of ${totalChecklistsInYear} checklists (${makeCoverage(checklistsWithCountyCount, totalChecklistsInYear, 'Checklist').coveragePct}%).`
          : null,
      formulaSummary:
        'Distinct County values across checklists in targetYear, with deduplicated species richness.'
    },
    locations: {
      metricId: 'geographic_locations',
      tier: 'tier_1_universal',
      isExperimental: false,
      status:
        checklistsWithLocationCount === 0
          ? 'insufficient_data'
          : checklistsWithLocationCount < totalChecklistsInYear
            ? 'calculable_with_caveats'
            : 'calculable',
      coverage: makeCoverage(
        checklistsWithLocationCount,
        totalChecklistsInYear,
        'Checklist'
      ),
      value:
        checklistsWithLocationCount > 0
          ? {
              uniqueLocationsCount: locationItems.length,
              mostVisitedLocation: topLocationsByVisits[0] ?? null,
              tiedMostVisitedLocations,
              mostDiverseLocation: topLocationsBySpecies[0] ?? null,
              tiedMostDiverseLocations,
              topLocationsByVisits: topLocationsByVisits.slice(0, 10),
              topLocationsBySpecies: topLocationsBySpecies.slice(0, 10)
            }
          : null,
      caveatNote:
        'Locality names are redacted by default in share-safe output and require explicit user opt-in (includeLocationNames: true) before rendering on share cards.',
      formulaSummary:
        'Distinct Location IDs ranked by deduplicated checklist count and deduplicated parent species richness.'
    }
  };

  // ---------------------------------------------------------------------------
  // 9. Temporal Rhythm — Monthly (1..12) & Day-of-Week (0..6) (tier_1_universal)
  // ---------------------------------------------------------------------------
  const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    checklistIds: new Set<string>(),
    activeDates: new Set<string>(),
    speciesSet: new Set<string>()
  }));

  const dowBuckets = Array.from({ length: 7 }, (_, idx) => ({
    dayOfWeekUtc: idx,
    dayNameEn: DAY_NAMES_EN[idx]!,
    checklistIds: new Set<string>(),
    activeDates: new Set<string>()
  }));

  const checklistsChronological = [...checklistsInYear].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const seenSpeciesInYearSoFar = new Set<string>();
  const newSpeciesAddedByMonth = new Map<number, number>();

  for (const chk of checklistsChronological) {
    if (chk.month !== null && chk.month >= 1 && chk.month <= 12) {
      const mBucket = monthBuckets[chk.month - 1]!;
      mBucket.checklistIds.add(chk.submissionId);
      if (chk.date) mBucket.activeDates.add(chk.date);
      for (const sp of chk.uniqueSpeciesBinomials) {
        mBucket.speciesSet.add(sp);
        if (!seenSpeciesInYearSoFar.has(sp)) {
          seenSpeciesInYearSoFar.add(sp);
          newSpeciesAddedByMonth.set(
            chk.month,
            (newSpeciesAddedByMonth.get(chk.month) ?? 0) + 1
          );
        }
      }
    }

    if (chk.date) {
      const utcMs = Date.parse(`${chk.date}T00:00:00Z`);
      if (!Number.isNaN(utcMs)) {
        const dow = new Date(utcMs).getUTCDay();
        const dBucket = dowBuckets[dow];
        if (dBucket) {
          dBucket.checklistIds.add(chk.submissionId);
          dBucket.activeDates.add(chk.date);
        }
      }
    }
  }

  const monthlyBreakdown: MonthlyActivityItem[] = monthBuckets.map((b) => ({
    month: b.month,
    checklistsCount: b.checklistIds.size,
    activeDaysCount: b.activeDates.size,
    uniqueSpeciesCount: b.speciesSet.size,
    newYearSpeciesAddedCount: newSpeciesAddedByMonth.get(b.month) ?? 0
  }));

  let peakChecklistsMonth: number | null = null;
  let maxMonthChecklists = 0;
  let peakSpeciesMonth: number | null = null;
  let maxMonthSpecies = 0;

  for (const m of monthlyBreakdown) {
    if (m.checklistsCount > maxMonthChecklists) {
      maxMonthChecklists = m.checklistsCount;
      peakChecklistsMonth = m.month;
    }
    if (m.uniqueSpeciesCount > maxMonthSpecies) {
      maxMonthSpecies = m.uniqueSpeciesCount;
      peakSpeciesMonth = m.month;
    }
  }

  const tiedPeakChecklistsMonths =
    maxMonthChecklists > 0
      ? monthlyBreakdown
          .filter((m) => m.checklistsCount === maxMonthChecklists)
          .map((m) => m.month)
      : [];

  const tiedPeakSpeciesMonths =
    maxMonthSpecies > 0
      ? monthlyBreakdown
          .filter((m) => m.uniqueSpeciesCount === maxMonthSpecies)
          .map((m) => m.month)
      : [];

  const dayOfWeekBreakdown: DayOfWeekActivityItem[] = dowBuckets.map((d) => ({
    dayOfWeekUtc: d.dayOfWeekUtc,
    dayNameEn: d.dayNameEn,
    checklistsCount: d.checklistIds.size,
    activeDaysCount: d.activeDates.size
  }));

  const weekendChecklistsCount =
    (dayOfWeekBreakdown[0]?.checklistsCount ?? 0) +
    (dayOfWeekBreakdown[6]?.checklistsCount ?? 0);
  const weekdayChecklistsCount =
    totalChecklistsInYear - weekendChecklistsCount;
  const weekendChecklistsPct =
    totalChecklistsInYear > 0
      ? Number(((weekendChecklistsCount / totalChecklistsInYear) * 100).toFixed(1))
      : 0;

  const temporalRhythmMetric: MetricResult<TemporalRhythmValue> = {
    metricId: 'temporal_rhythm',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      totalChecklistsInYear === 0
        ? 'insufficient_data'
        : yearSlice.monthsCoveredCount < 12 ||
            temporalContext === 'current_calendar_year_in_progress'
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: makeCoverage(
      totalChecklistsInYear,
      totalChecklistsInYear,
      'Checklist'
    ),
    value:
      totalChecklistsInYear > 0
        ? {
            monthlyBreakdown,
            peakChecklistsMonth,
            tiedPeakChecklistsMonths,
            peakSpeciesMonth,
            tiedPeakSpeciesMonths,
            dayOfWeekBreakdown,
            weekendChecklistsCount,
            weekdayChecklistsCount,
            weekendChecklistsPct
          }
        : null,
    caveatNote:
      yearSlice.monthsCoveredCount < 12
        ? `Activity logged across ${yearSlice.monthsCoveredCount} of 12 calendar months in ${targetYear}.`
        : null,
    formulaSummary:
      'Monthly (1..12) and UTC day-of-week (0..6) distribution of distinct checklists and deduplicated species.'
  };

  // ---------------------------------------------------------------------------
  // 10. Diurnal Rhythm — Checklist Start Times (tier_2_conditional)
  //     Strictly represents observer checklist start times, never bird activity.
  // ---------------------------------------------------------------------------
  const timedChecklists = checklistsInYear.filter(
    (c) => c.startTimeMinutes !== null
  );
  const timedChecklistsCount = timedChecklists.length;
  const untimedChecklistsCount = totalChecklistsInYear - timedChecklistsCount;

  let diurnalValue: DiurnalRhythmValue | null = null;
  if (timedChecklistsCount > 0) {
    const hourCounts = new Array<number>(24).fill(0);
    const startMinutesSorted = timedChecklists
      .map((c) => c.startTimeMinutes!)
      .sort((a, b) => a - b);

    for (const mins of startMinutesSorted) {
      const hour = Math.min(23, Math.max(0, Math.floor(mins / 60)));
      hourCounts[hour] = (hourCounts[hour] ?? 0) + 1;
    }

    const earliestChecklistStartMinutes = startMinutesSorted[0]!;
    const latestChecklistStartMinutes =
      startMinutesSorted[startMinutesSorted.length - 1]!;
    const midIdx = Math.floor(startMinutesSorted.length / 2);
    const medianChecklistStartMinutes =
      startMinutesSorted.length % 2 === 1
        ? startMinutesSorted[midIdx]!
        : Math.round(
            (startMinutesSorted[midIdx - 1]! + startMinutesSorted[midIdx]!) / 2
          );

    let peakStartHour = 0;
    let maxHourCount = -1;
    const hourlyBreakdown: HourlyChecklistStartItem[] = hourCounts.map(
      (count, hour) => {
        if (count > maxHourCount) {
          maxHourCount = count;
          peakStartHour = hour;
        }
        return {
          hour,
          checklistsCount: count,
          percentageOfTimedChecklists: Number(
            ((count / timedChecklistsCount) * 100).toFixed(1)
          )
        };
      }
    );

    const sumHours = (hours: number[]): number =>
      hours.reduce((acc, h) => acc + (hourCounts[h] ?? 0), 0);

    const earlyMorningCount = sumHours([4, 5, 6, 7, 8]);
    const lateMorningCount = sumHours([9, 10, 11, 12, 13]);
    const afternoonCount = sumHours([14, 15, 16, 17, 18, 19]);
    const nightCount = sumHours([20, 21, 22, 23, 0, 1, 2, 3]);

    const dayBlocks: DiurnalBlockSummary[] = [
      {
        blockId: 'early_morning',
        labelEn: 'Early Morning',
        hoursRange: '04:00–08:59',
        checklistsCount: earlyMorningCount,
        percentageOfTimedChecklists: Number(
          ((earlyMorningCount / timedChecklistsCount) * 100).toFixed(1)
        )
      },
      {
        blockId: 'late_morning_midday',
        labelEn: 'Late Morning & Midday',
        hoursRange: '09:00–13:59',
        checklistsCount: lateMorningCount,
        percentageOfTimedChecklists: Number(
          ((lateMorningCount / timedChecklistsCount) * 100).toFixed(1)
        )
      },
      {
        blockId: 'afternoon_evening',
        labelEn: 'Afternoon & Evening',
        hoursRange: '14:00–19:59',
        checklistsCount: afternoonCount,
        percentageOfTimedChecklists: Number(
          ((afternoonCount / timedChecklistsCount) * 100).toFixed(1)
        )
      },
      {
        blockId: 'night',
        labelEn: 'Night & Pre-Dawn',
        hoursRange: '20:00–03:59',
        checklistsCount: nightCount,
        percentageOfTimedChecklists: Number(
          ((nightCount / timedChecklistsCount) * 100).toFixed(1)
        )
      }
    ];

    const maxBlockChecklists = Math.max(
      0,
      ...dayBlocks.map((b) => b.checklistsCount)
    );
    const tiedDominantPeriods =
      maxBlockChecklists > 0
        ? dayBlocks
            .filter((b) => b.checklistsCount === maxBlockChecklists)
            .map((b) => b.blockId)
        : [];
    const dominantPeriod = tiedDominantPeriods[0] ?? null;

    const buildExtremeChecklistRecordItem = (
      chk: Checklist
    ): ExtremeChecklistRecordItem => {
      const countryRes = resolveChecklistCountryStrict(
        chk,
        hasExplicitCountryColumn
      );
      let numericSum = 0;
      let hasNumericObs = false;
      const xSpeciesSet = new Set<string>();
      const spAgg = new Map<
        string,
        {
          speciesBinomial: string;
          commonName: string;
          family: string | null;
          taxonomicOrder: number | null;
          resolutionConfidence: ResolvedTaxon['resolutionConfidence'];
          quantifiedSum: number;
          hasNumeric: boolean;
          hasX: boolean;
        }
      >();

      for (const obs of observationsInYear) {
        if (obs.submissionId !== chk.submissionId || !obs.normalizedScientificName) {
          continue;
        }
        const resolved = dataset.taxonCatalog.get(obs.normalizedScientificName);
        if (
          !resolved ||
          !resolved.isCountableSpecies ||
          !resolved.speciesBinomial
        ) {
          continue;
        }
        const bin = resolved.speciesBinomial;
        let entry = spAgg.get(bin);
        if (!entry) {
          entry = {
            speciesBinomial: bin,
            commonName: obs.commonName,
            family: resolved.family,
            taxonomicOrder: resolved.taxonomicOrder,
            resolutionConfidence: resolved.resolutionConfidence,
            quantifiedSum: 0,
            hasNumeric: false,
            hasX: false
          };
          spAgg.set(bin, entry);
        } else if (
          resolved.category === 'species' &&
          obs.normalizedScientificName === bin &&
          entry.commonName.includes('(')
        ) {
          entry.commonName = obs.commonName;
        }

        if (obs.count.kind === 'numeric') {
          entry.quantifiedSum += obs.count.value;
          entry.hasNumeric = true;
          numericSum += obs.count.value;
          hasNumericObs = true;
        } else if (obs.count.kind === 'presence_x') {
          entry.hasX = true;
          xSpeciesSet.add(bin);
        }
      }

      const sortedSpecies: ExtremeChecklistSpeciesItem[] = Array.from(
        spAgg.values()
      )
        .sort((a, b) => {
          if (a.hasNumeric !== b.hasNumeric) {
            return a.hasNumeric ? -1 : 1;
          }
          if (b.quantifiedSum !== a.quantifiedSum) {
            return b.quantifiedSum - a.quantifiedSum;
          }
          const oa = a.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
          const ob = b.taxonomicOrder ?? Number.MAX_SAFE_INTEGER;
          if (oa !== ob) return oa - ob;
          return a.speciesBinomial.localeCompare(b.speciesBinomial);
        })
        .map((s) => ({
          speciesBinomial: s.speciesBinomial,
          commonName: s.commonName,
          family: s.family,
          quantifiedIndividualsCount: s.hasNumeric ? s.quantifiedSum : null,
          isPresenceOnlyX: !s.hasNumeric && s.hasX,
          resolutionConfidence: s.resolutionConfidence
        }));

      const topSp = sortedSpecies[0] ?? null;
      const tiedTopSpeciesByIndividuals = topSp
        ? topSp.quantifiedIndividualsCount !== null
          ? sortedSpecies.filter(
              (s) =>
                s.quantifiedIndividualsCount ===
                topSp.quantifiedIndividualsCount
            )
          : sortedSpecies
        : [];

      return {
        startTimeMinutes: chk.startTimeMinutes!,
        month: chk.month,
        dayOfMonth: parseIsoDayOfMonth(chk.date),
        locationName:
          chk.locationName && chk.locationName !== 'Unspecified Location'
            ? chk.locationName
            : null,
        county: chk.county ?? null,
        stateProvinceCode: chk.stateProvince,
        countryCode: countryRes.countryCode,
        countryName: countryRes.countryName,
        uniqueSpeciesCount: chk.uniqueSpeciesBinomials.size,
        quantifiedIndividualsSum: hasNumericObs ? numericSum : null,
        xCountSpeciesCount: xSpeciesSet.size,
        topSpeciesByIndividuals: topSp,
        tiedTopSpeciesByIndividuals
      };
    };

    const earliestChecklists = timedChecklists
      .filter((c) => c.startTimeMinutes === earliestChecklistStartMinutes)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(buildExtremeChecklistRecordItem);

    const latestChecklists = timedChecklists
      .filter((c) => c.startTimeMinutes === latestChecklistStartMinutes)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(buildExtremeChecklistRecordItem);

    diurnalValue = {
      metricScope: 'checklist_start_times',
      timedChecklistsCount,
      untimedChecklistsCount,
      earliestChecklistStartMinutes,
      latestChecklistStartMinutes,
      medianChecklistStartMinutes,
      peakStartHour,
      dominantPeriod,
      tiedDominantPeriods,
      hourlyBreakdown,
      dayBlocks,
      earliestChecklists,
      latestChecklists
    };
  }

  const diurnalCoverage = makeCoverage(
    timedChecklistsCount,
    totalChecklistsInYear,
    'Checklist'
  );

  const diurnalRhythmMetric: MetricResult<DiurnalRhythmValue> = {
    metricId: 'diurnal_rhythm',
    tier: 'tier_2_conditional',
    isExperimental: false,
    status:
      timedChecklistsCount === 0
        ? 'insufficient_data'
        : untimedChecklistsCount > 0
          ? 'calculable_with_caveats'
          : 'calculable',
    coverage: diurnalCoverage,
    value: diurnalValue,
    caveatNote:
      timedChecklistsCount === 0
        ? 'No checklists in this year include a start time.'
        : untimedChecklistsCount > 0
          ? `Represents observer checklist start times across ${timedChecklistsCount} of ${totalChecklistsInYear} checklists (${diurnalCoverage.coveragePct}%; ${untimedChecklistsCount} checklists without start time excluded). Does not measure biological bird activity.`
          : 'Represents observer checklist start times (100% of checklists include start time). Does not measure biological bird activity.',
    formulaSummary:
      'Distribution of checklist start times (hour 0..23) across checklists with non-null Time.'
  };

  // ---------------------------------------------------------------------------
  // 11. Effort Summary — Independent Duration & Distance Envelopes (tier_3_effort)
  // ---------------------------------------------------------------------------
  const checklistsWithDuration = checklistsInYear.filter(
    (c) => c.durationMinutes !== null && c.durationMinutes > 0
  );
  const durationCount = checklistsWithDuration.length;
  const durationCoverage = makeCoverage(
    durationCount,
    totalChecklistsInYear,
    'Checklist'
  );

  const toEffortExtremeRecord = (chk: Checklist): EffortExtremeRecord => {
    const countryRes = resolveChecklistCountryStrict(
      chk,
      hasExplicitCountryColumn
    );
    return {
      month: chk.month,
      dayOfMonth: parseIsoDayOfMonth(chk.date),
      locationName:
        chk.locationName && chk.locationName !== 'Unspecified Location'
          ? chk.locationName
          : null,
      county: chk.county ?? null,
      stateProvinceCode: chk.stateProvince,
      countryCode: countryRes.countryCode,
      countryName: countryRes.countryName
    };
  };

  let durationValue: DurationEffortValue | null = null;
  if (durationCount > 0) {
    let totalDurationMinutes = 0;
    let longestChecklistMinutes = 0;
    let longestChecklist: Checklist | null = null;
    for (const c of checklistsWithDuration) {
      const d = c.durationMinutes!;
      totalDurationMinutes += d;
      if (
        d > longestChecklistMinutes ||
        (d === longestChecklistMinutes &&
          longestChecklist !== null &&
          c.date < longestChecklist.date)
      ) {
        longestChecklistMinutes = d;
        longestChecklist = c;
      }
    }
    const canComputeAverage =
      durationCoverage.coveragePct >= EFFORT_AVERAGE_MIN_COVERAGE_PCT &&
      durationCount >= EFFORT_AVERAGE_MIN_CHECKLISTS;

    durationValue = {
      checklistsWithDurationCount: durationCount,
      checklistsWithoutDurationCount: totalChecklistsInYear - durationCount,
      totalDurationMinutes: Number(totalDurationMinutes.toFixed(1)),
      totalDurationHours: Number((totalDurationMinutes / 60).toFixed(1)),
      longestChecklistMinutes: Number(longestChecklistMinutes.toFixed(1)),
      longestDurationRecord: longestChecklist
        ? toEffortExtremeRecord(longestChecklist)
        : null,
      averageDurationMinutes: canComputeAverage
        ? Number((totalDurationMinutes / durationCount).toFixed(1))
        : null
    };
  }

  const checklistsWithDistance = checklistsInYear.filter(
    (c) => c.distanceKm !== null && c.distanceKm > 0
  );
  const distanceCount = checklistsWithDistance.length;
  const distanceCoverage = makeCoverage(
    distanceCount,
    totalChecklistsInYear,
    'Checklist'
  );

  let distanceValue: DistanceEffortValue | null = null;
  if (distanceCount > 0) {
    let totalDistanceKm = 0;
    let farthestChecklistKm = 0;
    let farthestChecklist: Checklist | null = null;
    for (const c of checklistsWithDistance) {
      const dist = c.distanceKm!;
      totalDistanceKm += dist;
      if (
        dist > farthestChecklistKm ||
        (dist === farthestChecklistKm &&
          farthestChecklist !== null &&
          c.date < farthestChecklist.date)
      ) {
        farthestChecklistKm = dist;
        farthestChecklist = c;
      }
    }
    const canComputeAverage =
      distanceCoverage.coveragePct >= EFFORT_AVERAGE_MIN_COVERAGE_PCT &&
      distanceCount >= EFFORT_AVERAGE_MIN_CHECKLISTS;

    distanceValue = {
      checklistsWithDistanceCount: distanceCount,
      checklistsWithoutDistanceCount: totalChecklistsInYear - distanceCount,
      totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
      farthestChecklistKm: Number(farthestChecklistKm.toFixed(1)),
      farthestDistanceRecord: farthestChecklist
        ? toEffortExtremeRecord(farthestChecklist)
        : null,
      averageDistanceKm: canComputeAverage
        ? Number((totalDistanceKm / distanceCount).toFixed(1))
        : null
    };
  }

  const effortSummary: EffortSummaryGroup = {
    duration: {
      metricId: 'effort_duration',
      tier: 'tier_3_effort',
      isExperimental: false,
      status:
        durationCount === 0
          ? 'insufficient_data'
          : durationCount < totalChecklistsInYear
            ? 'calculable_with_caveats'
            : 'calculable',
      coverage: durationCoverage,
      value: durationValue,
      caveatNote:
        durationCount === 0
          ? 'No checklists in this year include duration.'
          : durationCount < totalChecklistsInYear
            ? `Verified cumulative duration from ${durationCount} of ${totalChecklistsInYear} checklists (${durationCoverage.coveragePct}%). Missing durations are never treated as 0.${durationValue?.averageDurationMinutes === null ? ' Average duration per checklist is omitted because coverage is below 80%.' : ''}`
            : null,
      formulaSummary:
        'Sum and maximum of Duration (Min) across checklists with non-null duration; mean requires >= 80% coverage and >= 10 checklists.'
    },
    distance: {
      metricId: 'effort_distance',
      tier: 'tier_3_effort',
      isExperimental: false,
      status:
        distanceCount === 0
          ? 'insufficient_data'
          : distanceCount < totalChecklistsInYear
            ? 'calculable_with_caveats'
            : 'calculable',
      coverage: distanceCoverage,
      value: distanceValue,
      caveatNote:
        distanceCount === 0
          ? 'No checklists in this year include distance traveled.'
          : distanceCount < totalChecklistsInYear
            ? `Verified cumulative distance from ${distanceCount} of ${totalChecklistsInYear} checklists (${distanceCoverage.coveragePct}%). Missing distances are never treated as 0.${distanceValue?.averageDistanceKm === null ? ' Average distance per checklist is omitted because coverage is below 80%.' : ''}`
            : null,
      formulaSummary:
        'Sum and maximum of Distance Traveled (km) across checklists with non-null distance; mean requires >= 80% coverage and >= 10 checklists.'
    }
  };

  // ---------------------------------------------------------------------------
  // 12. Experimental Best Birding Start Hour (formerly Golden Window)
  //     (tier: 'experimental', isExperimental: true)
  //     Groups complete checklists (0 < durationMinutes <= 480) by discrete
  //     starting hour (0..23) and selects the start-hour bin with the highest
  //     effort-weighted species-per-hour rate. Requires >= 15 eligible checklists
  //     and >= 3 start-hour bins with >= 5 checklists/bin.
  // ---------------------------------------------------------------------------
  const eligibleGoldenChecklists = checklistsInYear.filter(
    (c) =>
      c.startTimeMinutes !== null &&
      c.durationMinutes !== null &&
      c.durationMinutes > 0 &&
      c.durationMinutes <= GOLDEN_WINDOW_MAX_DURATION_MIN &&
      c.allObsReported === true &&
      c.uniqueSpeciesBinomials.size > 0
  );

  const goldenCoverage = makeCoverage(
    eligibleGoldenChecklists.length,
    totalChecklistsInYear,
    'Checklist'
  );

  const goldenHourBuckets = new Map<
    number,
    { checklistsCount: number; sumSpecies: number; sumDurationMinutes: number }
  >();
  const speciesInEligibleGoldenSet = new Set<string>();

  for (const chk of eligibleGoldenChecklists) {
    const hour = Math.min(23, Math.max(0, Math.floor(chk.startTimeMinutes! / 60)));
    const bucket = goldenHourBuckets.get(hour) ?? {
      checklistsCount: 0,
      sumSpecies: 0,
      sumDurationMinutes: 0
    };
    bucket.checklistsCount += 1;
    bucket.sumSpecies += chk.uniqueSpeciesBinomials.size;
    bucket.sumDurationMinutes += chk.durationMinutes!;
    goldenHourBuckets.set(hour, bucket);

    for (const sp of chk.uniqueSpeciesBinomials) {
      speciesInEligibleGoldenSet.add(sp);
    }
  }

  const qualifyingHourBins: GoldenWindowHourBin[] = Array.from(
    goldenHourBuckets.entries()
  )
    .filter(
      ([, data]) => data.checklistsCount >= GOLDEN_WINDOW_MIN_CHECKLISTS_PER_BIN
    )
    .map(([hour, data]) => {
      const totalEffortHours = data.sumDurationMinutes / 60;
      return {
        hour,
        eligibleChecklistsCount: data.checklistsCount,
        totalEffortHours: Number(totalEffortHours.toFixed(2)),
        weightedSpeciesPerHour: Number(
          (data.sumSpecies / totalEffortHours).toFixed(2)
        ),
        averageDeduplicatedSpeciesPerChecklist: Number(
          (data.sumSpecies / data.checklistsCount).toFixed(2)
        )
      };
    })
    .sort((a, b) => {
      if (b.weightedSpeciesPerHour !== a.weightedSpeciesPerHour) {
        return b.weightedSpeciesPerHour - a.weightedSpeciesPerHour;
      }
      if (b.eligibleChecklistsCount !== a.eligibleChecklistsCount) {
        return b.eligibleChecklistsCount - a.eligibleChecklistsCount;
      }
      return a.hour - b.hour;
    });

  const meetsGoldenWindowThresholds =
    eligibleGoldenChecklists.length >= GOLDEN_WINDOW_MIN_ELIGIBLE_CHECKLISTS &&
    qualifyingHourBins.length >= GOLDEN_WINDOW_MIN_QUALIFYING_BINS;

  let goldenHighConfCount = 0;
  let goldenMediumConfCount = 0;
  for (const sp of speciesInEligibleGoldenSet) {
    const taxon = dataset.taxonCatalog.get(sp);
    if (taxon?.resolutionConfidence === 'high') goldenHighConfCount += 1;
    else goldenMediumConfCount += 1;
  }

  const experimentalGoldenWindowMetric: MetricResult<ExperimentalGoldenWindowValue> =
    {
      metricId: 'experimental_best_birding_start_hour',
      tier: 'experimental',
      isExperimental: true,
      status: meetsGoldenWindowThresholds
        ? 'calculable_with_caveats'
        : 'insufficient_data',
      coverage: goldenCoverage,
      value: meetsGoldenWindowThresholds
        ? {
            displayLabelEn: 'Best Birding Start Hour',
            metricScope: 'experimental_best_birding_start_hour',
            maxDurationThresholdMinutes: GOLDEN_WINDOW_MAX_DURATION_MIN,
            minEligibleChecklistsRequired: GOLDEN_WINDOW_MIN_ELIGIBLE_CHECKLISTS,
            minEligibleBinsRequired: GOLDEN_WINDOW_MIN_QUALIFYING_BINS,
            minChecklistsPerBinRequired: GOLDEN_WINDOW_MIN_CHECKLISTS_PER_BIN,
            eligibleChecklistsCount: eligibleGoldenChecklists.length,
            optimalStartHour: qualifyingHourBins[0]!.hour,
            optimalWeightedSpeciesPerHour:
              qualifyingHourBins[0]!.weightedSpeciesPerHour,
            highConfidenceSpeciesInEligibleChecklists: goldenHighConfCount,
            mediumConfidenceSpeciesInEligibleChecklists: goldenMediumConfCount,
            methodologicalLimitations: BEST_START_HOUR_METHODOLOGICAL_LIMITATIONS,
            qualifyingHourBins
          }
        : null,
      caveatNote: meetsGoldenWindowThresholds
        ? `Experimental "Best Birding Start Hour" based on ${eligibleGoldenChecklists.length} complete checklists (<= 480 min) with start time and duration (${goldenCoverage.coveragePct}% of annual checklists; ${goldenHighConfCount} high-confidence and ${goldenMediumConfCount} medium-confidence species). Measures observed checklist outcomes grouped by discrete start hour (not a continuous multi-hour window or objective biological activity) and pools checklists across locations, habitats, and potentially overlapping intervals.`
        : `Insufficient eligible checklists for "Best Birding Start Hour" (${eligibleGoldenChecklists.length} of ${GOLDEN_WINDOW_MIN_ELIGIBLE_CHECKLISTS} required, and ${qualifyingHourBins.length} of ${GOLDEN_WINDOW_MIN_QUALIFYING_BINS} start-hour bins with >= ${GOLDEN_WINDOW_MIN_CHECKLISTS_PER_BIN} complete timed checklists <= 480 min).`,
      formulaSummary:
        'Experimental effort-weighted deduplicated species-per-hour rate grouped by discrete checklist start hour (0..23) across complete checklists with 0 < durationMinutes <= 480.'
    };

  // ---------------------------------------------------------------------------
  // 13. Year-over-Year Context & Historical Integrity Safeguards
  // ---------------------------------------------------------------------------
  const yearlyHistoricalStats = computeYearlyHistoricalStats(dataset);

  const historicalYearsSummary: HistoricalYearSummaryItem[] =
    dataset.availableYearsDesc.map((yr) => {
      if (yr === targetYear) {
        const yrContext = classifyYearTemporalContext(
          yr,
          dataset.availableYearsDesc,
          yearSlice.activeDatesSorted,
          referenceYear
        );

        let yrHigh = 0;
        let yrMedium = 0;
        for (const spKey of yearSlice.speciesSummariesMap.keys()) {
          const taxon = dataset.taxonCatalog.get(spKey);
          if (taxon?.resolutionConfidence === 'high') yrHigh += 1;
          else yrMedium += 1;
        }

        const firstDate = yearSlice.earliestObservationDateInYear;
        const lastDate = yearSlice.latestObservationDateInYear;

        return {
          year: yr,
          temporalContext: yrContext,
          historicalCompletenessVerifiable: false,
          observedMonthsCount: yearSlice.monthsCoveredCount,
          firstObservedMonth: parseIsoMonthString(firstDate),
          lastObservedMonth: parseIsoMonthString(lastDate),
          checklistsCount: yearSlice.checklistsMap.size,
          activeDaysCount: yearSlice.activeDatesSorted.length,
          uniqueCountableSpeciesCount: yearSlice.speciesSummariesMap.size,
          highConfidenceSpeciesCount: yrHigh,
          mediumConfidenceSpeciesCount: yrMedium
        };
      }

      const stats = yearlyHistoricalStats.get(yr) ?? {
        checklistsCount: 0,
        activeDatesSorted: [],
        observedMonthsCount: 0,
        firstObservedMonth: null,
        lastObservedMonth: null,
        uniqueCountableSpeciesCount: 0,
        highConfidenceSpeciesCount: 0,
        mediumConfidenceSpeciesCount: 0
      };

      const yrContext = classifyYearTemporalContext(
        yr,
        dataset.availableYearsDesc,
        stats.activeDatesSorted,
        referenceYear
      );

      return {
        year: yr,
        temporalContext: yrContext,
        historicalCompletenessVerifiable: false,
        observedMonthsCount: stats.observedMonthsCount,
        firstObservedMonth: stats.firstObservedMonth,
        lastObservedMonth: stats.lastObservedMonth,
        checklistsCount: stats.checklistsCount,
        activeDaysCount: stats.activeDatesSorted.length,
        uniqueCountableSpeciesCount: stats.uniqueCountableSpeciesCount,
        highConfidenceSpeciesCount: stats.highConfidenceSpeciesCount,
        mediumConfidenceSpeciesCount: stats.mediumConfidenceSpeciesCount
      };
    });

  const targetYearSummaryItem = historicalYearsSummary.find(
    (h) => h.year === targetYear
  );
  const previousYearSummaryItem =
    historicalYearsSummary.find((h) => h.year === targetYear - 1) ?? null;

  let comparisonVsPreviousYear: YearOverYearComparisonDetail | null = null;
  let inProgressOrLimitationNotice: string;

  if (temporalContext === 'current_calendar_year_in_progress') {
    comparisonVsPreviousYear = null;
    inProgressOrLimitationNotice = `${targetYear} is an in-progress calendar year (${yearSlice.monthsCoveredCount} observed months so far). Year-over-year volume comparisons against prior years are disabled to prevent misleading partial-year comparisons.`;
  } else if (!previousYearSummaryItem || !targetYearSummaryItem) {
    comparisonVsPreviousYear = null;
    inProgressOrLimitationNotice = `No logged eBird activity in ${targetYear - 1} is present in this export for direct prior-year comparison. Historical summaries reflect eBird-logged activity only; annual completeness cannot be verified from an export file.`;
  } else {
    const bothHaveAtLeastSixMonths =
      targetYearSummaryItem.observedMonthsCount >= 6 &&
      previousYearSummaryItem.observedMonthsCount >= 6;

    const checklistsDiff =
      targetYearSummaryItem.checklistsCount -
      previousYearSummaryItem.checklistsCount;
    const activeDaysDiff =
      targetYearSummaryItem.activeDaysCount -
      previousYearSummaryItem.activeDaysCount;
    const speciesDiff =
      targetYearSummaryItem.uniqueCountableSpeciesCount -
      previousYearSummaryItem.uniqueCountableSpeciesCount;

    const calcDeltaPct = (curr: number, prev: number): number | null => {
      if (!bothHaveAtLeastSixMonths || prev <= 0) return null;
      return Number((((curr - prev) / prev) * 100).toFixed(1));
    };

    comparisonVsPreviousYear = {
      previousYear: previousYearSummaryItem.year,
      previousYearTemporalContext: previousYearSummaryItem.temporalContext,
      targetYearObservedMonthsCount: targetYearSummaryItem.observedMonthsCount,
      previousYearObservedMonthsCount:
        previousYearSummaryItem.observedMonthsCount,
      bothYearsHaveAtLeastSixObservedMonths: bothHaveAtLeastSixMonths,
      checklistsDiff,
      checklistsDeltaPct: calcDeltaPct(
        targetYearSummaryItem.checklistsCount,
        previousYearSummaryItem.checklistsCount
      ),
      activeDaysDiff,
      activeDaysDeltaPct: calcDeltaPct(
        targetYearSummaryItem.activeDaysCount,
        previousYearSummaryItem.activeDaysCount
      ),
      speciesDiff,
      speciesDeltaPct: calcDeltaPct(
        targetYearSummaryItem.uniqueCountableSpeciesCount,
        previousYearSummaryItem.uniqueCountableSpeciesCount
      ),
      methodologyNote: bothHaveAtLeastSixMonths
        ? `Compares eBird-logged activity between ${targetYear} (${targetYearSummaryItem.observedMonthsCount}/12 observed months) and ${previousYearSummaryItem.year} (${previousYearSummaryItem.observedMonthsCount}/12 observed months). Differences may reflect changes in eBird logging frequency rather than total field activity.`
        : `Percentage deltas are suppressed because at least one compared year has fewer than 6 months with logged checklists (${targetYear}: ${targetYearSummaryItem.observedMonthsCount}/12 months; ${previousYearSummaryItem.year}: ${previousYearSummaryItem.observedMonthsCount}/12 months).`
    };

    inProgressOrLimitationNotice = comparisonVsPreviousYear.methodologyNote;
  }

  const yearOverYearMetric: MetricResult<YearOverYearValue> = {
    metricId: 'year_over_year',
    tier: 'tier_1_universal',
    isExperimental: false,
    status:
      totalChecklistsInYear === 0
        ? 'insufficient_data'
        : 'calculable_with_caveats',
    coverage: makeCoverage(
      totalChecklistsInYear,
      dataset.checklistsMap.size,
      'Checklist'
    ),
    value:
      totalChecklistsInYear > 0
        ? {
            targetYear,
            targetYearTemporalContext: temporalContext,
            historicalCompletenessVerifiable: false,
            historicalYearsSummary,
            comparisonVsPreviousYear,
            inProgressOrLimitationNotice
          }
        : null,
    caveatNote: inProgressOrLimitationNotice,
    formulaSummary:
      'Compares observed eBird activity across calendar years while enforcing historicalCompletenessVerifiable = false and blocking in-progress year comparisons.'
  };

  // Internal diagnostic metadata (stripped by toShareSafeMetrics)
  let richestChecklistSubmissionId: string | null = null;
  let richestChecklistSpeciesCount = 0;
  for (const chk of checklistsInYear) {
    if (chk.uniqueSpeciesBinomials.size > richestChecklistSpeciesCount) {
      richestChecklistSpeciesCount = chk.uniqueSpeciesBinomials.size;
      richestChecklistSubmissionId = chk.submissionId;
    }
  }

  const _internalDiagnostics: InternalMetricsDiagnostics = {
    longestStreakStartDateIso: streakResult.startDateIso,
    longestStreakEndDateIso: streakResult.endDateIso,
    firstObservedDateInYearIso: yearSlice.earliestObservationDateInYear,
    lastObservedDateInYearIso: yearSlice.latestObservationDateInYear,
    firstSeenSubmissionIdBySpecies,
    firstSeenDateIsoBySpecies,
    singleFlockSubmissionIdsByRank,
    singleFlockDatesIsoByRank,
    richestChecklistSubmissionId,
    richestChecklistSpeciesCount,
    bigDayBySpeciesDatesIso,
    mostProductiveDayByIndividualsDatesIso
  };

  const huashuCatalog =
    options && 'huashuCatalog' in options
      ? options.huashuCatalog ?? null
      : getCachedHuashuTraitsCatalog();

  const ecologicalInsightsMetric = evaluateEcologicalInsights(
    yearSlice.speciesSummariesMap,
    huashuCatalog,
    yearSlice.checklistsMap
  );

  return {
    targetYear,
    availableYearsDesc: dataset.availableYearsDesc,
    temporalContext,
    historicalCompletenessVerifiable: false,
    taxonomyMetadata: dataset.taxonomyMetadata,
    totalChecklists: totalChecklistsMetric,
    activeDaysAndStreak: activeDaysMetric,
    taxonomicDiversity: taxonomicDiversityMetric,
    topBirdsByChecklists: topBirdsByChecklistsMetric,
    topBirdsByIndividuals: topBirdsByIndividualsMetric,
    topSingleFlockRecords: topSingleFlockRecordsMetric,
    personalDiscoveries: personalDiscoveriesMetric,
    dailyRecords: dailyRecordsMetric,
    geographicSummary,
    temporalRhythm: temporalRhythmMetric,
    diurnalRhythm: diurnalRhythmMetric,
    effortSummary,
    experimentalGoldenWindow: experimentalGoldenWindowMetric,
    yearOverYear: yearOverYearMetric,
    ecologicalInsights: ecologicalInsightsMetric,
    _internalDiagnostics
  };
}
