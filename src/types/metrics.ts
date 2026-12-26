import type {
  CanonicalProtocolType,
  TaxonCategory,
  TaxonomyMetadata,
  TaxonResolutionConfidence,
  TaxonResolutionStatus
} from './data-spec';
import type { SupportedLocale } from '../i18n';
import type { SpeciesNamePreference } from '../preferences';
import type {
  ISpeciesNameResolver,
  IFamilyNameResolver
} from '../modules/07-taxonomy-resolver';

export type MetricTier =
  | 'tier_1_universal'
  | 'tier_2_conditional'
  | 'tier_3_effort'
  | 'experimental';

export type MetricStatus =
  | 'calculable'
  | 'calculable_with_caveats'
  | 'insufficient_data'
  | 'unsupported_in_export';

export type YearTemporalContext =
  | 'current_calendar_year_in_progress'
  | 'historical_first_recorded_year'
  | 'historical_year_observed_span';

/**
 * Distinguishes how a checklist's country was resolved:
 * - 'explicit_country_column': Resolved from an explicit Country column in the CSV.
 * - 'country_prefix_from_state_province': 2-letter ISO 3166-1 alpha-2 country prefix
 *   recognized from a hyphenated State/Province code (where the subdivision suffix
 *   after the hyphen is checked for structural format only, not against a full
 *   ISO 3166-2 subdivision registry).
 * - 'unresolved': Could not be deterministically resolved.
 */
export type CountryResolutionSource =
  | 'explicit_country_column'
  | 'country_prefix_from_state_province'
  | 'unresolved';

export interface MetricCoverage {
  numeratorUnits: number;
  denominatorUnits: number;
  unit: 'Checklist' | 'Observation' | 'Species';
  coveragePct: number;
}

export interface MetricResult<T> {
  metricId: string;
  tier: MetricTier;
  isExperimental: boolean;
  status: MetricStatus;
  coverage: MetricCoverage;
  value: T | null;
  caveatNote: string | null;
  formulaSummary: string;
}

export interface ProtocolCountItem {
  protocol: CanonicalProtocolType;
  checklistsCount: number;
  percentageOfChecklists: number;
}

export interface TotalChecklistsValue {
  totalChecklists: number;
  completeChecklistsCount: number;
  incompleteChecklistsCount: number;
  unspecifiedCompleteCount: number;
  checklistsWithMediaCount: number;
  protocolBreakdown: ProtocolCountItem[];
  totalQuantifiedIndividuals: number;
}

export interface ActiveDaysAndStreakValue {
  activeDaysCount: number;
  totalDaysInYear: number;
  activeDaysPct: number;
  observedMonthsCount: number;
  longestStreakDays: number;
  longestStreakStartMonth: number | null;
  longestStreakStartDayOfMonth: number | null;
  longestStreakEndMonth: number | null;
  longestStreakEndDayOfMonth: number | null;
}

export interface FamilyDiversityItem {
  family: string;
  speciesCount: number;
  highConfidenceSpeciesCount: number;
  mediumConfidenceSpeciesCount: number;
  checklistsCount: number;
}

export interface NonSpeciesTaxaBreakdown {
  spuh: number;
  slash: number;
  hybrid: number;
  domestic: number;
  higher_taxon: number;
  unverified: number;
  totalExcludedNonSpeciesTaxa: number;
}

export interface YearObservationPoint {
  readonly month: number | null;
  readonly dayOfMonth: number | null;
  readonly speciesBinomial: string;
  readonly commonName: string;
  readonly family: string | null;
  readonly countKind?: 'numeric' | 'presence_x' | 'missing';
  readonly countNumeric?: number | null;
  readonly locationName?: string | null;
  readonly county?: string | null;
  readonly stateProvince?: string | null;
  readonly countryCode?: string | null;
  readonly countryName?: string | null;
}

export interface TaxonomicDiversityValue {
  totalCountableSpecies: number;
  speciesPerActiveDayAvg: number;
  highConfidenceSpeciesCount: number;
  mediumConfidenceSpeciesCount: number;
  uniqueTotalTaxaCount: number;
  consolidatedSubspeciesCount: number;
  excludedNonSpeciesBreakdown: NonSpeciesTaxaBreakdown;
  uniqueFamiliesCount: number;
  unassignedFamilySpeciesCount: number;
  topFamilies: FamilyDiversityItem[];
  tiedTopFamilies: FamilyDiversityItem[];
  firstObservation?: YearObservationPoint | null;
  lastObservation?: YearObservationPoint | null;
  hasDistinctFirstAndLastObservation?: boolean;
}

export interface RankedSpeciesItem {
  rank: number;
  speciesBinomial: string;
  commonName: string;
  commonNameRaw: string;
  scientificNameRaw: string;
  family: string | null;
  taxonomicOrder: number | null;
  resolutionStatus: TaxonResolutionStatus;
  resolutionConfidence: TaxonResolutionConfidence;
  supportingEvidence: string[];
  checklistsCount: number;
  checklistFrequencyPct: number;
  activeDaysCount: number;
  quantifiedIndividualsSum: number;
  quantifiedObservationsCount: number;
  xCountObservationsCount: number;
  missingCountObservationsCount: number;
  consolidatedSubspeciesRowsCount: number;
}

export interface TopBirdsByChecklistsValue {
  metricScope: 'deduplicated_checklist_presence';
  birdOfTheYear: RankedSpeciesItem | null;
  tiedBirdsOfTheYear: RankedSpeciesItem[];
  rankings: RankedSpeciesItem[];
}

export interface TopBirdsByIndividualsValue {
  metricScope: 'quantified_individuals_lower_bound';
  totalQuantifiedIndividualsInYear: number;
  totalXCountObservationsInYear: number;
  totalMissingCountObservationsInYear: number;
  mostSeenBird: RankedSpeciesItem | null;
  tiedMostSeenBirds: RankedSpeciesItem[];
  rankings: RankedSpeciesItem[];
}

export interface SingleFlockRecordItem {
  rank: number;
  speciesBinomial: string;
  commonName: string;
  commonNameRaw: string;
  scientificNameRaw: string;
  family: string | null;
  resolutionStatus: TaxonResolutionStatus;
  resolutionConfidence: TaxonResolutionConfidence;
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
}

export interface TopSingleFlockRecordsValue {
  metricScope: 'single_observation_max_count';
  records: SingleFlockRecordItem[];
  tiedBiggestFlocks: SingleFlockRecordItem[];
}

export interface PersonalDiscoveryItem {
  chronologicalIndex: number;
  speciesBinomial: string;
  commonName: string;
  commonNameRaw: string;
  scientificNameRaw: string;
  family: string | null;
  taxonomicOrder: number | null;
  resolutionStatus: TaxonResolutionStatus;
  resolutionConfidence: TaxonResolutionConfidence;
  supportingEvidence: string[];
  firstObservedMonth: number | null;
  firstObservedDayOfMonth: number | null;
  locationName: string | null;
  county: string | null;
  stateProvince: string | null;
  countryCode: string | null;
  countryName: string | null;
}

export interface MonthlyLiferActivityItem {
  month: number; // 1..12
  lifersCount: number;
  cumulativeLifersCount: number;
}

export interface PreviousYearLifersComparison {
  readonly previousYear: number;
  readonly previousYearLifersCount: number;
  readonly targetYearLifersCount: number;
  /** Integer percentage variation: Math.round(((target - prev) / prev) * 100). */
  readonly deltaPct: number;
}

export interface PersonalDiscoveriesValue {
  metricScope: 'first_recorded_in_export_history';
  isBaselineFirstYearInExport: boolean;
  newSpeciesCount: number;
  highConfidenceNewSpeciesCount: number;
  mediumConfidenceNewSpeciesCount: number;
  firstLifer: PersonalDiscoveryItem | null;
  firstLifers: PersonalDiscoveryItem[];
  lastLifer: PersonalDiscoveryItem | null;
  lastLifers: PersonalDiscoveryItem[];
  monthlyLiferBreakdown: MonthlyLiferActivityItem[];
  peakLiferCount: number;
  peakLiferMonths: number[];
  discoveries: PersonalDiscoveryItem[];
  /** Dynamic YoY lifer comparison vs targetYear - 1 when both years exist in CSV and previousYearLifersCount > 0. */
  previousYearLifersComparison?: PreviousYearLifersComparison | null;
}

export interface DayTopSpeciesByIndividualsItem {
  speciesBinomial: string;
  commonName: string;
  family: string | null;
  quantifiedIndividualsSum: number;
  checklistsCountOnDay: number;
  resolutionConfidence: TaxonResolutionConfidence;
}

export interface DailySpeciesRecordItem {
  month: number;
  dayOfMonth: number;
  uniqueSpeciesCount: number;
  lifersCountOnDay: number;
  highConfidenceSpeciesCount: number;
  mediumConfidenceSpeciesCount: number;
  checklistsCount: number;
  quantifiedIndividualsSum: number;
  stateProvinceCodes: string[];
  primaryLocationName: string | null;
  locationNames: string[];
  county: string | null;
  stateProvinceCode: string | null;
  countryCode: string | null;
  countryName: string | null;
  topSpeciesByIndividualsOnDay: DayTopSpeciesByIndividualsItem | null;
  tiedTopSpeciesByIndividualsOnDay: DayTopSpeciesByIndividualsItem[];
}

export interface DailyIndividualsRecordItem {
  month: number;
  dayOfMonth: number;
  quantifiedIndividualsSum: number;
  xCountObservationsCount: number;
  uniqueSpeciesCount: number;
  checklistsCount: number;
  stateProvinceCodes: string[];
  primaryLocationName: string | null;
  locationNames: string[];
  county: string | null;
  stateProvinceCode: string | null;
  countryCode: string | null;
  countryName: string | null;
}

export interface DailyRecordsValue {
  bigDayBySpecies: DailySpeciesRecordItem | null;
  tiedBigDaysBySpecies: DailySpeciesRecordItem[];
  mostProductiveDayByIndividuals: DailyIndividualsRecordItem | null;
  tiedMostProductiveDaysByIndividuals: DailyIndividualsRecordItem[];
}

export interface CountrySummaryItem {
  countryCode: string;
  countryName: string;
  resolutionSource: Exclude<CountryResolutionSource, 'unresolved'>;
  checklistsCount: number;
  uniqueSpeciesCount: number;
  lifersCount: number;
}

export interface GeographicCountriesValue {
  uniqueCountriesCount: number;
  resolvedChecklistsCount: number;
  unresolvedCountryChecklistsCount: number;
  countries: CountrySummaryItem[];
}

export interface StateProvinceSummaryItem {
  stateProvinceCode: string;
  countryCode: string | null;
  checklistsCount: number;
  uniqueSpeciesCount: number;
}

export interface GeographicStatesProvincesValue {
  uniqueStatesProvincesCount: number;
  statesProvinces: StateProvinceSummaryItem[];
}

export interface CountySummaryItem {
  countyName: string;
  stateProvinceCode: string | null;
  checklistsCount: number;
  uniqueSpeciesCount: number;
}

export interface GeographicCountiesValue {
  uniqueCountiesCount: number;
  counties: CountySummaryItem[];
}

export interface LocationTopSpeciesItem {
  speciesBinomial: string;
  commonName: string;
  family: string | null;
  checklistsCountAtLocation: number;
  quantifiedIndividualsSumAtLocation: number;
  resolutionConfidence: TaxonResolutionConfidence;
}

export interface LocationRankingItem {
  locationId: string;
  locationName: string | null;
  county: string | null;
  stateProvinceCode: string | null;
  countryCode: string | null;
  countryName: string | null;
  checklistsCount: number;
  visitDaysCount: number;
  uniqueSpeciesCount: number;
  highConfidenceSpeciesCount: number;
  mediumConfidenceSpeciesCount: number;
  firstVisitMonth: number | null;
  firstVisitDayOfMonth: number | null;
  lastVisitMonth: number | null;
  lastVisitDayOfMonth: number | null;
  topSpecies: LocationTopSpeciesItem | null;
  tiedTopSpecies: LocationTopSpeciesItem[];
  topThreeSpecies: LocationTopSpeciesItem[];
  requiresUserOptInForShare: true;
}

export interface GeographicLocationsValue {
  uniqueLocationsCount: number;
  mostVisitedLocation: LocationRankingItem | null;
  tiedMostVisitedLocations: LocationRankingItem[];
  mostDiverseLocation: LocationRankingItem | null;
  tiedMostDiverseLocations: LocationRankingItem[];
  topLocationsByVisits: LocationRankingItem[];
  topLocationsBySpecies: LocationRankingItem[];
}

export interface GeographicSummaryGroup {
  countries: MetricResult<GeographicCountriesValue>;
  statesProvinces: MetricResult<GeographicStatesProvincesValue>;
  counties: MetricResult<GeographicCountiesValue>;
  locations: MetricResult<GeographicLocationsValue>;
}

export interface MonthlyActivityItem {
  month: number; // 1..12
  checklistsCount: number;
  activeDaysCount: number;
  uniqueSpeciesCount: number;
  newYearSpeciesAddedCount: number;
}

export interface DayOfWeekActivityItem {
  dayOfWeekUtc: number; // 0 (Sunday) .. 6 (Saturday)
  dayNameEn: string;
  checklistsCount: number;
  activeDaysCount: number;
}

export interface TemporalRhythmValue {
  monthlyBreakdown: MonthlyActivityItem[];
  peakChecklistsMonth: number | null;
  tiedPeakChecklistsMonths: number[];
  peakSpeciesMonth: number | null;
  tiedPeakSpeciesMonths: number[];
  dayOfWeekBreakdown: DayOfWeekActivityItem[];
  weekendChecklistsCount: number;
  weekdayChecklistsCount: number;
  weekendChecklistsPct: number;
}

export interface HourlyChecklistStartItem {
  hour: number; // 0..23
  checklistsCount: number;
  percentageOfTimedChecklists: number;
}

export interface DiurnalBlockSummary {
  blockId: 'early_morning' | 'late_morning_midday' | 'afternoon_evening' | 'night';
  labelEn: string;
  hoursRange: string;
  checklistsCount: number;
  percentageOfTimedChecklists: number;
}

export interface ExtremeChecklistSpeciesItem {
  speciesBinomial: string;
  commonName: string;
  family: string | null;
  quantifiedIndividualsCount: number | null;
  isPresenceOnlyX: boolean;
  resolutionConfidence: TaxonResolutionConfidence;
}

export interface ExtremeChecklistRecordItem {
  startTimeMinutes: number;
  month: number | null;
  dayOfMonth: number | null;
  locationName: string | null;
  county: string | null;
  stateProvinceCode: string | null;
  countryCode: string | null;
  countryName: string | null;
  uniqueSpeciesCount: number;
  quantifiedIndividualsSum: number | null;
  xCountSpeciesCount: number;
  topSpeciesByIndividuals: ExtremeChecklistSpeciesItem | null;
  tiedTopSpeciesByIndividuals: ExtremeChecklistSpeciesItem[];
}

export interface DiurnalRhythmValue {
  metricScope: 'checklist_start_times';
  timedChecklistsCount: number;
  untimedChecklistsCount: number;
  earliestChecklistStartMinutes: number;
  latestChecklistStartMinutes: number;
  medianChecklistStartMinutes: number;
  peakStartHour: number;
  dominantPeriod: DiurnalBlockSummary['blockId'] | null;
  tiedDominantPeriods: DiurnalBlockSummary['blockId'][];
  hourlyBreakdown: HourlyChecklistStartItem[];
  dayBlocks: DiurnalBlockSummary[];
  earliestChecklists: ExtremeChecklistRecordItem[];
  latestChecklists: ExtremeChecklistRecordItem[];
}

export interface EffortExtremeRecord {
  month: number | null;
  dayOfMonth: number | null;
  locationName: string | null;
  county: string | null;
  stateProvinceCode: string | null;
  countryCode: string | null;
  countryName: string | null;
}

export interface DurationEffortValue {
  checklistsWithDurationCount: number;
  checklistsWithoutDurationCount: number;
  totalDurationMinutes: number;
  totalDurationHours: number;
  longestChecklistMinutes: number;
  longestDurationRecord: EffortExtremeRecord | null;
  averageDurationMinutes: number | null; // Only populated if coveragePct >= 80% and numerator >= 10
}

export interface DistanceEffortValue {
  checklistsWithDistanceCount: number;
  checklistsWithoutDistanceCount: number;
  totalDistanceKm: number;
  farthestChecklistKm: number;
  farthestDistanceRecord: EffortExtremeRecord | null;
  averageDistanceKm: number | null; // Only populated if coveragePct >= 80% and numerator >= 10
}

export interface EffortSummaryGroup {
  duration: MetricResult<DurationEffortValue>;
  distance: MetricResult<DistanceEffortValue>;
}

export interface GoldenWindowHourBin {
  hour: number; // 0..23
  eligibleChecklistsCount: number;
  totalEffortHours: number;
  weightedSpeciesPerHour: number;
  averageDeduplicatedSpeciesPerChecklist: number;
}

export interface ExperimentalGoldenWindowValue {
  displayLabelEn: 'Best Birding Start Hour';
  metricScope: 'experimental_best_birding_start_hour';
  maxDurationThresholdMinutes: 480;
  minEligibleChecklistsRequired: 15;
  minEligibleBinsRequired: 3;
  minChecklistsPerBinRequired: 5;
  eligibleChecklistsCount: number;
  optimalStartHour: number;
  optimalWeightedSpeciesPerHour: number;
  highConfidenceSpeciesInEligibleChecklists: number;
  mediumConfidenceSpeciesInEligibleChecklists: number;
  methodologicalLimitations: readonly string[];
  qualifyingHourBins: GoldenWindowHourBin[];
}

export interface HistoricalYearSummaryItem {
  year: number;
  temporalContext: YearTemporalContext;
  historicalCompletenessVerifiable: false;
  observedMonthsCount: number;
  firstObservedMonth: number | null;
  lastObservedMonth: number | null;
  checklistsCount: number;
  activeDaysCount: number;
  uniqueCountableSpeciesCount: number;
  highConfidenceSpeciesCount: number;
  mediumConfidenceSpeciesCount: number;
}

export interface YearOverYearComparisonDetail {
  previousYear: number;
  previousYearTemporalContext: YearTemporalContext;
  targetYearObservedMonthsCount: number;
  previousYearObservedMonthsCount: number;
  bothYearsHaveAtLeastSixObservedMonths: boolean;
  checklistsDiff: number;
  checklistsDeltaPct: number | null; // null if either year has < 6 observed months
  activeDaysDiff: number;
  activeDaysDeltaPct: number | null;
  speciesDiff: number;
  speciesDeltaPct: number | null;
  methodologyNote: string;
}

export interface YearOverYearValue {
  targetYear: number;
  targetYearTemporalContext: YearTemporalContext;
  historicalCompletenessVerifiable: false;
  historicalYearsSummary: HistoricalYearSummaryItem[];
  comparisonVsPreviousYear: YearOverYearComparisonDetail | null;
  inProgressOrLimitationNotice: string;
}

/**
 * Internal diagnostic references used strictly for in-memory regression testing
 * and pipeline traceability. Stripped automatically by `toShareSafeMetrics()`
 * so Submission IDs and exact dates never enter Share Card DTOs or UI props.
 */
export interface InternalMetricsDiagnostics {
  longestStreakStartDateIso: string | null;
  longestStreakEndDateIso: string | null;
  firstObservedDateInYearIso: string;
  lastObservedDateInYearIso: string;
  firstSeenSubmissionIdBySpecies: Record<string, string>;
  firstSeenDateIsoBySpecies: Record<string, string>;
  singleFlockSubmissionIdsByRank: Record<number, string>;
  singleFlockDatesIsoByRank: Record<number, string>;
  richestChecklistSubmissionId: string | null;
  richestChecklistSpeciesCount: number;
  bigDayBySpeciesDatesIso: string[];
  mostProductiveDayByIndividualsDatesIso: string[];
}

export type IucnThreatenedOrNtCategory = 'CR' | 'EN' | 'VU' | 'NT';

export type ConservationFullLabel =
  | 'Critically Endangered'
  | 'Endangered'
  | 'Vulnerable'
  | 'Near Threatened';

export interface EcologicalSpeciesItem {
  speciesBinomial: string;
  resolvedScientificName: string;
  ebirdId: string;
  commonName: string;
  checklistsCount: number;
  quantifiedIndividualsSum: number;
  isInferred: boolean;
  firstObservedMonth?: number | null;
  firstObservedDayOfMonth?: number | null;
  locationName?: string | null;
  county?: string | null;
  stateProvince?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
}

export interface EcologicalMassExtremeValue {
  massG: number;
  species: EcologicalSpeciesItem[];
  hasInferredData: boolean;
}

export interface EcologicalTravelerValue {
  featuredSpecies: EcologicalSpeciesItem & {
    migrationStatus: 'migratory' | 'partially migratory';
  };
  hasInferredFeatured: boolean;
}

export interface EcologicalPredatorValue {
  featuredSpecies: EcologicalSpeciesItem;
  hasInferredFeatured: boolean;
}

export interface EcologicalConservationSpeciesItem extends EcologicalSpeciesItem {
  normalizedCategory: IucnThreatenedOrNtCategory;
  rawIucnCategory: string;
  statusLabel: ConservationFullLabel;
}

export interface EcologicalConservationWatchValue {
  featuredSpecies: EcologicalConservationSpeciesItem;
  statusLabel: ConservationFullLabel;
}

export interface EcologicalInsightsCoverage {
  totalObservedSpecies: number;
  resolvedSpeciesCount: number;
  unresolvedSpeciesCount: number;
  withValidMassCount: number;
  withValidMigrationCount: number;
  withValidTrophicCount: number;
  withAnyTraitCount: number;
  withValidIucnCount: number;
  inferredSpeciesCount: number;
  lcCount: number;
  ddCount: number;
}

export interface EcologicalInsightsValue {
  sourceName: string;
  sourceVersion: string;
  taxonomy: string;
  coverage: EcologicalInsightsCoverage;
  tinyWonder: EcologicalMassExtremeValue | null;
  giant: EcologicalMassExtremeValue | null;
  traveler: EcologicalTravelerValue | null;
  predator: EcologicalPredatorValue | null;
  conservationWatch: EcologicalConservationWatchValue | null;
  activeCategoriesCount: number;
  hasAnyInferredHighlight: boolean;
}

export interface AnnualWrappedMetrics {
  targetYear: number;
  availableYearsDesc: number[];
  temporalContext: YearTemporalContext;
  historicalCompletenessVerifiable: false;
  taxonomyMetadata: TaxonomyMetadata;
  totalChecklists: MetricResult<TotalChecklistsValue>;
  activeDaysAndStreak: MetricResult<ActiveDaysAndStreakValue>;
  taxonomicDiversity: MetricResult<TaxonomicDiversityValue>;
  topBirdsByChecklists: MetricResult<TopBirdsByChecklistsValue>;
  topBirdsByIndividuals: MetricResult<TopBirdsByIndividualsValue>;
  topSingleFlockRecords: MetricResult<TopSingleFlockRecordsValue>;
  personalDiscoveries: MetricResult<PersonalDiscoveriesValue>;
  dailyRecords: MetricResult<DailyRecordsValue>;
  geographicSummary: GeographicSummaryGroup;
  temporalRhythm: MetricResult<TemporalRhythmValue>;
  diurnalRhythm: MetricResult<DiurnalRhythmValue>;
  effortSummary: EffortSummaryGroup;
  experimentalGoldenWindow: MetricResult<ExperimentalGoldenWindowValue>;
  yearOverYear: MetricResult<YearOverYearValue>;
  ecologicalInsights: MetricResult<EcologicalInsightsValue>;
  _internalDiagnostics?: InternalMetricsDiagnostics;
}

export interface ShareSafeMetricsOptions {
  includeLocationNames?: boolean;
  locale?: SupportedLocale;
  speciesNamePreference?: SpeciesNamePreference;
  speciesNameResolver?: ISpeciesNameResolver;
  familyNameResolver?: IFamilyNameResolver;
}

export type ShareSafeAnnualWrappedMetrics = Omit<
  AnnualWrappedMetrics,
  '_internalDiagnostics'
>;

export type MetricCategoryAuditItem = {
  category: TaxonCategory;
  uniqueTaxaCount: number;
};
