import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCsvTextFromZipBuffer } from '../../src/modules/02-zip-csv-parser/zipCsvParser';
import {
  classifyYearTemporalContext,
  evaluateWrappedMetrics
} from '../../src/modules/08-metrics-engine/metricsEngine';
import type { YearDatasetSlice } from '../../src/modules/06-observation-engine/observationEngine';
import {
  getDatasetYearSlice,
  processCsvDataset,
  type ProcessedDataset
} from '../../src/modules/pipeline';
import type {
  HistoricalYearSummaryItem,
  YearOverYearComparisonDetail,
  YearTemporalContext
} from '../../src/types/metrics';

/**
 * Pure Reference / Oracle Implementation of Historical Years Summary.
 * Reproduces the previous, unoptimized baseline behavior: it calls `getDatasetYearSlice`
 * for every historical year, aggregating slice-based structures without using the new
 * linear pre-accumulation logic.
 */
function computeBaselineHistoricalYearsSummary(
  dataset: ProcessedDataset,
  targetYear: number,
  referenceYear: number,
  yearSlice: YearDatasetSlice
): HistoricalYearSummaryItem[] {
  return dataset.availableYearsDesc.map((yr) => {
    const slice =
      yr === targetYear
        ? yearSlice
        : getDatasetYearSlice(dataset, yr, referenceYear);
    const yrContext = classifyYearTemporalContext(
      yr,
      dataset.availableYearsDesc,
      slice.activeDatesSorted,
      referenceYear
    );

    let yrHigh = 0;
    let yrMedium = 0;
    for (const spKey of slice.speciesSummariesMap.keys()) {
      const taxon = dataset.taxonCatalog.get(spKey);
      if (taxon?.resolutionConfidence === 'high') yrHigh += 1;
      else yrMedium += 1;
    }

    const firstDate = slice.earliestObservationDateInYear;
    const lastDate = slice.latestObservationDateInYear;
    const parseIsoMonth = (iso: string): number | null => {
      if (!iso) return null;
      const m = iso.split('-')[1];
      return m ? Number.parseInt(m, 10) : null;
    };

    return {
      year: yr,
      temporalContext: yrContext,
      historicalCompletenessVerifiable: false,
      observedMonthsCount: slice.monthsCoveredCount,
      firstObservedMonth: parseIsoMonth(firstDate),
      lastObservedMonth: parseIsoMonth(lastDate),
      checklistsCount: slice.checklistsMap.size,
      activeDaysCount: slice.activeDatesSorted.length,
      uniqueCountableSpeciesCount: slice.speciesSummariesMap.size,
      highConfidenceSpeciesCount: yrHigh,
      mediumConfidenceSpeciesCount: yrMedium
    };
  });
}

function computeBaselineComparisonVsPreviousYear(
  historicalYearsSummary: HistoricalYearSummaryItem[],
  targetYear: number,
  temporalContext: YearTemporalContext,
  targetYearMonthsCoveredCount: number
): {
  comparisonVsPreviousYear: YearOverYearComparisonDetail | null;
  inProgressOrLimitationNotice: string;
} {
  const targetYearSummaryItem = historicalYearsSummary.find(
    (h) => h.year === targetYear
  );
  const previousYearSummaryItem =
    historicalYearsSummary.find((h) => h.year === targetYear - 1) ?? null;

  if (temporalContext === 'current_calendar_year_in_progress') {
    return {
      comparisonVsPreviousYear: null,
      inProgressOrLimitationNotice: `${targetYear} is an in-progress calendar year (${targetYearMonthsCoveredCount} observed months so far). Year-over-year volume comparisons against prior years are disabled to prevent misleading partial-year comparisons.`
    };
  }

  if (!previousYearSummaryItem || !targetYearSummaryItem) {
    return {
      comparisonVsPreviousYear: null,
      inProgressOrLimitationNotice: `No logged eBird activity in ${targetYear - 1} is present in this export for direct prior-year comparison. Historical summaries reflect eBird-logged activity only; annual completeness cannot be verified from an export file.`
    };
  }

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

  const comparisonVsPreviousYear: YearOverYearComparisonDetail = {
    previousYear: previousYearSummaryItem.year,
    previousYearTemporalContext: previousYearSummaryItem.temporalContext,
    targetYearObservedMonthsCount: targetYearSummaryItem.observedMonthsCount,
    previousYearObservedMonthsCount: previousYearSummaryItem.observedMonthsCount,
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

  return {
    comparisonVsPreviousYear,
    inProgressOrLimitationNotice: comparisonVsPreviousYear.methodologyNote
  };
}

const CSV_HEADER =
  'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers';

describe('Hallazgo 1: Year-over-Year Historical Metrics Equivalence Suite', () => {
  it('Scenario 1: Single-year dataset matches reference algorithm with exact strict equality', () => {
    const csvLines = [
      CSV_HEADER,
      'S101,Rufous Hornero,Furnarius rufus,14210,2,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-03-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S102,Great Kiskadee,Pitangus sulphuratus,16400,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-07-15,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,'
    ];
    const dataset = processCsvDataset(csvLines.join('\n'));
    expect(dataset.availableYearsDesc).toEqual([2024]);

    const targetYear = 2024;
    const refYear = 2026;
    const metrics = evaluateWrappedMetrics(dataset, targetYear, refYear);
    const slice = getDatasetYearSlice(dataset, targetYear, refYear);

    const baselineSummary = computeBaselineHistoricalYearsSummary(
      dataset,
      targetYear,
      refYear,
      slice
    );
    const baselineComp = computeBaselineComparisonVsPreviousYear(
      baselineSummary,
      targetYear,
      metrics.temporalContext,
      slice.monthsCoveredCount
    );

    expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
      baselineSummary
    );
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear).toStrictEqual(
      baselineComp.comparisonVsPreviousYear
    );
    expect(metrics.yearOverYear.value!.inProgressOrLimitationNotice).toBe(
      baselineComp.inProgressOrLimitationNotice
    );
  });

  it('Scenario 2: Multi-year dataset (3 years) matches reference across all historical summary fields', () => {
    const csvLines = [
      CSV_HEADER,
      // 2023
      'S231,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-01-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S232,Great Kiskadee,Pitangus sulphuratus,16400,2,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-05-15,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S233,Chalk-browed Mockingbird,Mimus saturninus,27100,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-09-20,10:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // 2024
      'S241,Rufous Hornero,Furnarius rufus,14210,3,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-02-14,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S242,Rufous-collared Sparrow,Zonotrichia capensis,31200,5,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-06-18,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // 2025
      'S251,Rufous Hornero,Furnarius rufus,14210,2,AR-B,Tigre,L1,Delta,-34.4,-58.5,2025-04-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S252,Plush-crested Jay,Cyanocorax chrysops,20500,4,AR-B,Tigre,L1,Delta,-34.4,-58.5,2025-10-22,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,'
    ];
    const dataset = processCsvDataset(csvLines.join('\n'));
    expect(dataset.availableYearsDesc).toEqual([2025, 2024, 2023]);

    for (const targetYear of dataset.availableYearsDesc) {
      const refYear = 2026;
      const metrics = evaluateWrappedMetrics(dataset, targetYear, refYear);
      const slice = getDatasetYearSlice(dataset, targetYear, refYear);

      const baselineSummary = computeBaselineHistoricalYearsSummary(
        dataset,
        targetYear,
        refYear,
        slice
      );
      const baselineComp = computeBaselineComparisonVsPreviousYear(
        baselineSummary,
        targetYear,
        metrics.temporalContext,
        slice.monthsCoveredCount
      );

      expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
        baselineSummary
      );
      expect(metrics.yearOverYear.value!.comparisonVsPreviousYear).toStrictEqual(
        baselineComp.comparisonVsPreviousYear
      );
      expect(metrics.yearOverYear.value!.inProgressOrLimitationNotice).toBe(
        baselineComp.inProgressOrLimitationNotice
      );
    }
  });

  it('Scenario 3: Synthetic 6-year extensive history preserves exact equivalence for all target years', () => {
    const csvRows: string[] = [CSV_HEADER];
    const testYears = [2019, 2020, 2021, 2022, 2023, 2024];

    testYears.forEach((year, yIdx) => {
      // 3 checklists per year in different months
      const m1 = String((yIdx % 4) + 1).padStart(2, '0');
      const m2 = String((yIdx % 4) + 5).padStart(2, '0');
      const m3 = String((yIdx % 4) + 9).padStart(2, '0');

      csvRows.push(
        `S${year}_1,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,${year}-${m1}-05,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,`,
        `S${year}_2,Great Kiskadee,Pitangus sulphuratus,16400,2,AR-B,Tigre,L1,Delta,-34.4,-58.5,${year}-${m2}-12,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,`,
        `S${year}_3,Chalk-browed Mockingbird,Mimus saturninus,27100,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,${year}-${m3}-25,10:00 AM,eBird - Stationary Count,30,1,,,1,,,,`
      );
    });

    const dataset = processCsvDataset(csvRows.join('\n'));
    expect(dataset.availableYearsDesc.length).toBe(6);

    for (const yr of dataset.availableYearsDesc) {
      const refYear = 2026;
      const metrics = evaluateWrappedMetrics(dataset, yr, refYear);
      const slice = getDatasetYearSlice(dataset, yr, refYear);

      const baselineSummary = computeBaselineHistoricalYearsSummary(
        dataset,
        yr,
        refYear,
        slice
      );
      const baselineComp = computeBaselineComparisonVsPreviousYear(
        baselineSummary,
        yr,
        metrics.temporalContext,
        slice.monthsCoveredCount
      );

      expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
        baselineSummary
      );
      expect(metrics.yearOverYear.value!.comparisonVsPreviousYear).toStrictEqual(
        baselineComp.comparisonVsPreviousYear
      );
    }
  });

  it('Scenario 4: Taxa hierarchy — Species, Subspecies, Higher Taxa, Hybrids, and Domestic forms deduplicate identically', () => {
    const csvLines = [
      CSV_HEADER,
      // 2023:
      // Species 1: Zonotrichia capensis (nominate)
      'S401,Rufous-collared Sparrow,Zonotrichia capensis,31200,4,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-04-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Subspecies of Zonotrichia capensis: must collapse to the SAME species
      'S401,Rufous-collared Sparrow (australis),Zonotrichia capensis australis,31201,2,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-04-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Higher taxon (spuh): must NOT count as species
      'S401,gull sp.,Larus sp.,8500,X,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-04-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Hybrid: must NOT count as species
      'S402,Mallard x American Black Duck (hybrid),Anas platyrhynchos x rubripes,420,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-05-12,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Domestic: must NOT count as species
      'S402,Rock Pigeon (Feral Pigeon),Columba livia (Domestic type),2100,10,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-05-12,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Slash: must NOT count as species
      'S402,Alder/Willow Flycatcher,Empidonax alnorum/traillii,16100,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-05-12,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Species 2: Pitangus sulphuratus
      'S402,Great Kiskadee,Pitangus sulphuratus,16400,2,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-05-12,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',

      // 2024:
      // Species 1: Furnarius rufus
      'S403,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-03-01,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Subspecies of Colaptes campestris
      'S403,Campo Flicker (campestroides),Colaptes campestris campestroides,12501,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-03-01,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Another subspecies of the same species: must collapse into Colaptes campestris
      'S404,Campo Flicker (campestris),Colaptes campestris campestris,12502,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-07-20,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Higher taxon (family): must NOT count
      'S404,duck sp.,Anatidae sp.,100,5,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-07-20,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,'
    ];

    const dataset = processCsvDataset(csvLines.join('\n'));
    const metrics = evaluateWrappedMetrics(dataset, 2024, 2026);
    const slice = getDatasetYearSlice(dataset, 2024, 2026);

    const baselineSummary = computeBaselineHistoricalYearsSummary(
      dataset,
      2024,
      2026,
      slice
    );

    expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
      baselineSummary
    );

    // Verify biological expectation:
    // 2023 has only 2 countable species (Zonotrichia capensis and Pitangus sulphuratus)
    const y2023 = metrics.yearOverYear.value!.historicalYearsSummary.find(
      (h) => h.year === 2023
    )!;
    expect(y2023.uniqueCountableSpeciesCount).toBe(2);

    // 2024 has only 2 countable species (Furnarius rufus and Colaptes campestris)
    const y2024 = metrics.yearOverYear.value!.historicalYearsSummary.find(
      (h) => h.year === 2024
    )!;
    expect(y2024.uniqueCountableSpeciesCount).toBe(2);
  });

  it('Scenario 5: Incomplete years (< 6 months) suppress percentage deltas to null identically', () => {
    const csvLines = [
      CSV_HEADER,
      // 2023: checklists in 2 months (Jan and Feb) -> < 6 months
      'S501,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-01-15,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S502,Great Kiskadee,Pitangus sulphuratus,16400,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-02-20,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // 2024: checklists in 7 distinct months (Jan through Jul) -> >= 6 months
      'S503,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-01-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S504,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-02-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S505,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-03-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S506,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-04-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S507,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-05-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S508,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-06-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      'S509,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-07-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,'
    ];

    const dataset = processCsvDataset(csvLines.join('\n'));
    const metrics = evaluateWrappedMetrics(dataset, 2024, 2026);
    const slice = getDatasetYearSlice(dataset, 2024, 2026);

    const baselineSummary = computeBaselineHistoricalYearsSummary(
      dataset,
      2024,
      2026,
      slice
    );
    const baselineComp = computeBaselineComparisonVsPreviousYear(
      baselineSummary,
      2024,
      metrics.temporalContext,
      slice.monthsCoveredCount
    );

    expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
      baselineSummary
    );
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear).toStrictEqual(
      baselineComp.comparisonVsPreviousYear
    );
    // Because 2023 has only 2 months, percentage deltas must be suppressed to null
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear!.bothYearsHaveAtLeastSixObservedMonths).toBe(false);
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear!.checklistsDeltaPct).toBeNull();
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear!.speciesDeltaPct).toBeNull();
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear!.activeDaysDeltaPct).toBeNull();
  });

  it('Scenario 6: Gap year (no activity in targetYear - 1) emits null comparison and identical limitation notice', () => {
    const csvLines = [
      CSV_HEADER,
      // Activity in 2022
      'S601,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2022-05-10,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Gap: 2023 has ZERO checklists
      // Activity resumes in 2024
      'S602,Great Kiskadee,Pitangus sulphuratus,16400,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-08-15,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,'
    ];

    const dataset = processCsvDataset(csvLines.join('\n'));
    expect(dataset.availableYearsDesc).toEqual([2024, 2022]);

    const metrics = evaluateWrappedMetrics(dataset, 2024, 2026);
    const slice = getDatasetYearSlice(dataset, 2024, 2026);

    const baselineSummary = computeBaselineHistoricalYearsSummary(
      dataset,
      2024,
      2026,
      slice
    );
    const baselineComp = computeBaselineComparisonVsPreviousYear(
      baselineSummary,
      2024,
      metrics.temporalContext,
      slice.monthsCoveredCount
    );

    expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
      baselineSummary
    );
    expect(metrics.yearOverYear.value!.comparisonVsPreviousYear).toBeNull();
    expect(metrics.yearOverYear.value!.inProgressOrLimitationNotice).toBe(
      baselineComp.inProgressOrLimitationNotice
    );
  });

  it('Scenario 7: Extreme dates and missing/inconsistent checklist dates match baseline behavior', () => {
    const csvLines = [
      CSV_HEADER,
      // Valid checklist in 2023 with date
      'S701,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2023-03-20,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Checklist with invalid date (cannot parse year -> excluded from availableYearsDesc)
      'S702,Rufous Hornero,Furnarius rufus,14210,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,invalid-date,08:00 AM,eBird - Stationary Count,30,1,,,1,,,,',
      // Valid checklist in 2024
      'S703,Great Kiskadee,Pitangus sulphuratus,16400,1,AR-B,Tigre,L1,Delta,-34.4,-58.5,2024-11-05,09:00 AM,eBird - Stationary Count,30,1,,,1,,,,'
    ];

    const dataset = processCsvDataset(csvLines.join('\n'));
    const metrics = evaluateWrappedMetrics(dataset, 2024, 2026);
    const slice = getDatasetYearSlice(dataset, 2024, 2026);

    const baselineSummary = computeBaselineHistoricalYearsSummary(
      dataset,
      2024,
      2026,
      slice
    );

    expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
      baselineSummary
    );
  });

  const REPO_ROOT = resolve(__dirname, '../..');
  const PRIVATE_FIXTURE_REL_PATH =
    'tests/fixtures/.PrivateFixtures/personal-ebird-export.zip';
  const PRIVATE_FIXTURE_ABS_PATH = resolve(REPO_ROOT, PRIVATE_FIXTURE_REL_PATH);
  const hasPersonalFixture = existsSync(PRIVATE_FIXTURE_ABS_PATH);

  describe.skipIf(!hasPersonalFixture)(
    'Scenario 8: Real Personal eBird Export (8 years, 2019–2026)',
    () => {
      it('guarantees 100% strict equivalence between baseline and optimized YoY across all 8 recorded years', async () => {
        const zipBuffer = readFileSync(PRIVATE_FIXTURE_ABS_PATH);
        const { csvText } = await extractCsvTextFromZipBuffer(zipBuffer);
        const dataset = processCsvDataset(csvText);

        expect(dataset.availableYearsDesc.length).toBeGreaterThanOrEqual(8);

        for (const yr of dataset.availableYearsDesc) {
          const refYear = 2026;
          const metrics = evaluateWrappedMetrics(dataset, yr, refYear);
          const slice = getDatasetYearSlice(dataset, yr, refYear);

          const baselineSummary = computeBaselineHistoricalYearsSummary(
            dataset,
            yr,
            refYear,
            slice
          );
          const baselineComp = computeBaselineComparisonVsPreviousYear(
            baselineSummary,
            yr,
            metrics.temporalContext,
            slice.monthsCoveredCount
          );

          expect(metrics.yearOverYear.value!.historicalYearsSummary).toStrictEqual(
            baselineSummary
          );
          expect(metrics.yearOverYear.value!.comparisonVsPreviousYear).toStrictEqual(
            baselineComp.comparisonVsPreviousYear
          );
          expect(metrics.yearOverYear.value!.inProgressOrLimitationNotice).toBe(
            baselineComp.inProgressOrLimitationNotice
          );
        }
      });
    }
  );
});
