import type {
  Checklist,
  NormalizedObservation,
  ResolvedTaxon,
  TaxonCategory,
  YearCoverageStatus
} from '../../types/data-spec';

export interface TaxonObservationSummary {
  scientificNameRaw: string;        // Preserved original scientific name from export
  commonNameRaw: string;            // Preserved original common name from export
  normalizedScientificName: string; // Canonical taxonomic key
  speciesBinomial: string | null;
  commonName: string;
  category: TaxonCategory;
  isCountableSpecies: boolean;
  family: string | null;
  taxonomicOrder: number | null;
  firstSeenDate: string;
  firstSeenSubmissionId: string;
  firstSeenYear: number | null;
  checklistsCount: number;
  quantifiedIndividualsSum: number;
  quantifiedObservationsCount: number;
  xCountObservationsCount: number;
  missingCountObservationsCount: number;
  uniqueLocationIds: Set<string>;
}

export interface YearDatasetSlice {
  targetYear: number;
  yearCoverageStatus: YearCoverageStatus;
  isPartialYear: boolean;
  isPartialCurrentYear: boolean;
  isEligibleForYoYComparison: boolean;
  earliestObservationDateInYear: string;
  latestObservationDateInYear: string;
  monthsCoveredCount: number;
  observations: NormalizedObservation[];
  checklistsMap: Map<string, Checklist>;
  activeDatesSorted: string[];
  taxaSummariesMap: Map<string, TaxonObservationSummary>;
  speciesSummariesMap: Map<string, TaxonObservationSummary>;
}

/**
 * Module 06: Observation Engine
 * Aggregates taxon observations, links them to checklists, tracks first-seen records,
 * and slices the dataset by target year (defaulting to the most recent active year).
 * Explicitly identifies partial years and blocks misleading YoY comparisons against complete years.
 */
export function summarizeTaxaObservations(
  observations: NormalizedObservation[],
  taxonCatalog: Map<string, ResolvedTaxon>,
  level: 'taxon' | 'species' = 'taxon'
): Map<string, TaxonObservationSummary> {
  const summaries = new Map<string, TaxonObservationSummary>();
  const seenChecklistsPerKey = new Map<string, Set<string>>();
  const firstSeenTimeByKey = new Map<string, number | null>();

  for (const obs of observations) {
    if (!obs.normalizedScientificName) continue;
    const resolved = taxonCatalog.get(obs.normalizedScientificName);
    if (!resolved) continue;

    if (level === 'species' && (!resolved.isCountableSpecies || !resolved.speciesBinomial)) {
      continue;
    }

    const key = level === 'species' ? resolved.speciesBinomial! : obs.normalizedScientificName;

    let entry = summaries.get(key);
    if (!entry) {
      entry = {
        scientificNameRaw: obs.scientificNameRaw,
        commonNameRaw: obs.commonNameRaw,
        normalizedScientificName: key,
        speciesBinomial: resolved.speciesBinomial,
        commonName: obs.commonName,
        category: level === 'species' ? 'species' : resolved.category,
        isCountableSpecies: resolved.isCountableSpecies,
        family: resolved.family,
        taxonomicOrder: resolved.taxonomicOrder,
        firstSeenDate: obs.date,
        firstSeenSubmissionId: obs.submissionId,
        firstSeenYear: obs.year,
        checklistsCount: 0,
        quantifiedIndividualsSum: 0,
        quantifiedObservationsCount: 0,
        xCountObservationsCount: 0,
        missingCountObservationsCount: 0,
        uniqueLocationIds: new Set<string>()
      };
      summaries.set(key, entry);
      seenChecklistsPerKey.set(key, new Set<string>());
      firstSeenTimeByKey.set(key, obs.startTimeMinutes);
    } else if (
      resolved.category === 'species' &&
      obs.normalizedScientificName === resolved.speciesBinomial &&
      entry.commonName.includes('(')
    ) {
      // Prefer clean parent species common name over a subspecies parenthetical name
      entry.commonName = obs.commonName;
      entry.commonNameRaw = obs.commonNameRaw;
      entry.scientificNameRaw = obs.scientificNameRaw;
    }

    // Track earliest personal observation date (breaking same-day ties with checklist startTimeMinutes when available)
    const prevFirstTime = firstSeenTimeByKey.get(key) ?? null;
    const isEarlierDate =
      Boolean(obs.date) &&
      (!entry.firstSeenDate || obs.date < entry.firstSeenDate);
    const isEarlierSameDayTime =
      Boolean(obs.date) &&
      obs.date === entry.firstSeenDate &&
      obs.startTimeMinutes !== null &&
      (prevFirstTime === null || obs.startTimeMinutes < prevFirstTime);
    if (isEarlierDate || isEarlierSameDayTime) {
      entry.firstSeenDate = obs.date;
      entry.firstSeenSubmissionId = obs.submissionId;
      entry.firstSeenYear = obs.year;
      firstSeenTimeByKey.set(key, obs.startTimeMinutes);
    }

    // Distinct checklists count
    const chkSet = seenChecklistsPerKey.get(key)!;
    if (!chkSet.has(obs.submissionId)) {
      chkSet.add(obs.submissionId);
      entry.checklistsCount = chkSet.size;
    }

    if (obs.locationId && obs.locationId !== 'CONFLICT') {
      entry.uniqueLocationIds.add(obs.locationId);
    }

    // Strict Data Spec v1.0 Count handling:
    // Numeric counts are summed; 'X' and missing are tracked separately and never summed as 0 or 1.
    if (obs.count.kind === 'numeric') {
      entry.quantifiedIndividualsSum += obs.count.value;
      entry.quantifiedObservationsCount += 1;
    } else if (obs.count.kind === 'presence_x') {
      entry.xCountObservationsCount += 1;
    } else {
      entry.missingCountObservationsCount += 1;
    }
  }

  return summaries;
}

/**
 * Evaluates whether a target year is complete or partial, ensuring partial years
 * are explicitly flagged and excluded from misleading Year-over-Year volume comparisons.
 */
export function evaluateYearCoverageStatus(
  targetYear: number,
  mostRecentYearInExport: number,
  activeDatesInTargetYear: string[],
  referenceYear = new Date().getFullYear()
): {
  yearCoverageStatus: YearCoverageStatus;
  isPartialYear: boolean;
  isPartialCurrentYear: boolean;
  isEligibleForYoYComparison: boolean;
} {
  if (activeDatesInTargetYear.length === 0) {
    return {
      yearCoverageStatus: 'partial_historical_year',
      isPartialYear: true,
      isPartialCurrentYear: false,
      isEligibleForYoYComparison: false
    };
  }

  const latestDate = activeDatesInTargetYear[activeDatesInTargetYear.length - 1] ?? '';
  const monthPart = latestDate.split('-')[1];
  const latestMonth = monthPart ? Number.parseInt(monthPart, 10) : 12;

  if (targetYear === referenceYear && latestDate < `${targetYear}-12-25`) {
    return {
      yearCoverageStatus: 'partial_current_year',
      isPartialYear: true,
      isPartialCurrentYear: true,
      isEligibleForYoYComparison: false
    };
  }

  if (targetYear === mostRecentYearInExport && latestMonth < 12) {
    return {
      yearCoverageStatus: 'partial_current_year',
      isPartialYear: true,
      isPartialCurrentYear: true,
      isEligibleForYoYComparison: false
    };
  }

  return {
    yearCoverageStatus: 'complete',
    isPartialYear: false,
    isPartialCurrentYear: false,
    isEligibleForYoYComparison: true
  };
}

/**
 * Filters observations and checklists for a specific target year (defaulting to the most recent active year).
 */
export function sliceDatasetByYear(
  allObservations: NormalizedObservation[],
  allChecklistsMap: Map<string, Checklist>,
  taxonCatalog: Map<string, ResolvedTaxon>,
  availableYearsDesc: number[],
  requestedYear?: number,
  referenceYear = new Date().getFullYear()
): YearDatasetSlice {
  const defaultYear = availableYearsDesc[0] ?? referenceYear;
  const targetYear =
    requestedYear !== undefined && availableYearsDesc.includes(requestedYear)
      ? requestedYear
      : defaultYear;

  const observations = allObservations.filter((o) => o.year === targetYear);
  const checklistsMap = new Map<string, Checklist>();
  const activeDatesSet = new Set<string>();
  const monthsSet = new Set<number>();

  for (const [id, chk] of allChecklistsMap.entries()) {
    if (chk.year === targetYear) {
      checklistsMap.set(id, chk);
      if (chk.date) activeDatesSet.add(chk.date);
      if (chk.month !== null) monthsSet.add(chk.month);
    }
  }

  const activeDatesSorted = Array.from(activeDatesSet).sort();
  const earliestObservationDateInYear = activeDatesSorted[0] ?? '';
  const latestObservationDateInYear =
    activeDatesSorted[activeDatesSorted.length - 1] ?? '';

  const {
    yearCoverageStatus,
    isPartialYear,
    isPartialCurrentYear,
    isEligibleForYoYComparison
  } = evaluateYearCoverageStatus(
    targetYear,
    defaultYear,
    activeDatesSorted,
    referenceYear
  );

  const taxaSummariesMap = summarizeTaxaObservations(
    observations,
    taxonCatalog,
    'taxon'
  );
  const speciesSummariesMap = summarizeTaxaObservations(
    observations,
    taxonCatalog,
    'species'
  );

  return {
    targetYear,
    yearCoverageStatus,
    isPartialYear,
    isPartialCurrentYear,
    isEligibleForYoYComparison,
    earliestObservationDateInYear,
    latestObservationDateInYear,
    monthsCoveredCount: monthsSet.size,
    observations,
    checklistsMap,
    activeDatesSorted,
    taxaSummariesMap,
    speciesSummariesMap
  };
}
