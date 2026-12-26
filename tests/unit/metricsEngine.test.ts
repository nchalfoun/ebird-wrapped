import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  classifyYearTemporalContext,
  computeLongestStreak,
  COUNTRY_NAMES_EN,
  evaluateWrappedMetrics,
  resolveChecklistCountryStrict,
  toShareSafeMetrics
} from '../../src/modules/08-metrics-engine/metricsEngine';
import { processCsvDataset } from '../../src/modules/pipeline';
import type { Checklist } from '../../src/types/data-spec';

const enFixturePath = resolve(__dirname, '../fixtures/synthetic-export-en.csv');
const esFixturePath = resolve(__dirname, '../fixtures/synthetic-export-es.csv');
const syntheticEnCsvText = readFileSync(enFixturePath, 'utf-8');
const syntheticEsCsvText = readFileSync(esFixturePath, 'utf-8');

const makeMockChecklist = (
  stateProvince: string | null,
  countryCode: string | null = null,
  countryName: string | null = null
): Checklist => ({
  submissionId: 'S1',
  date: '2024-05-10',
  year: 2024,
  month: 5,
  timeRaw: '07:00 AM',
  startTimeMinutes: 420,
  protocolRaw: 'Traveling',
  protocol: 'Traveling',
  durationMinutes: 60,
  distanceKm: 2,
  areaHa: null,
  allObsReported: true,
  observersCount: 1,
  locationId: 'L1',
  locationName: 'Test Patch',
  stateProvince,
  countryCode,
  countryName,
  county: null,
  observationRowIds: [1],
  uniqueNormalizedTaxa: new Set(['Furnarius rufus']),
  uniqueSpeciesBinomials: new Set(['Furnarius rufus']),
  hasMedia: false,
  hasMetadataConflict: false,
  conflictingFields: {}
});

describe('Milestone 2 — Metrics Engine & Methodological Safeguards (Module 08)', () => {
  describe('1. Geographic Country Resolution Without Ambiguity', () => {
    it('includes the complete 249-code ISO 3166-1 alpha-2 country catalog and resolves countries outside the initial 33-country subset', () => {
      expect(Object.keys(COUNTRY_NAMES_EN)).toHaveLength(249);

      // Valid ISO 3166-1 prefix with subdivision suffix (AR-B) without explicit Country column
      expect(
        resolveChecklistCountryStrict(
          makeMockChecklist('AR-B', 'AR', 'Argentina'),
          false
        )
      ).toEqual({
        countryCode: 'AR',
        countryName: 'Argentina',
        resolutionSource: 'country_prefix_from_state_province'
      });

      // Countries outside the initial 33-country subset
      expect(
        resolveChecklistCountryStrict(makeMockChecklist('SE-AB'), false)
      ).toEqual({
        countryCode: 'SE',
        countryName: 'Sweden',
        resolutionSource: 'country_prefix_from_state_province'
      });

      expect(
        resolveChecklistCountryStrict(makeMockChecklist('NO-03'), false)
      ).toEqual({
        countryCode: 'NO',
        countryName: 'Norway',
        resolutionSource: 'country_prefix_from_state_province'
      });

      expect(
        resolveChecklistCountryStrict(makeMockChecklist('TH-10'), false)
      ).toEqual({
        countryCode: 'TH',
        countryName: 'Thailand',
        resolutionSource: 'country_prefix_from_state_province'
      });

      expect(
        resolveChecklistCountryStrict(makeMockChecklist('EG-C'), false)
      ).toEqual({
        countryCode: 'EG',
        countryName: 'Egypt',
        resolutionSource: 'country_prefix_from_state_province'
      });
    });

    it('normalizes lowercase and whitespace-padded stateProvince input before matching', () => {
      expect(
        resolveChecklistCountryStrict(makeMockChecklist(' ar-b '), false)
      ).toEqual({
        countryCode: 'AR',
        countryName: 'Argentina',
        resolutionSource: 'country_prefix_from_state_province'
      });

      expect(
        resolveChecklistCountryStrict(makeMockChecklist('  se-ab\t'), false)
      ).toEqual({
        countryCode: 'SE',
        countryName: 'Sweden',
        resolutionSource: 'country_prefix_from_state_province'
      });
    });

    it('rejects malformed subdivision codes, unknown country prefixes, and free-text state names as unresolved', () => {
      const malformedInputs = [
        'AR-',
        'AR-B-1',
        'AR-ABCD',
        'AR_B',
        'A-B',
        'ARG-B',
        'ZZ-99',
        'Buenos Aires',
        'California',
        ''
      ];

      for (const input of malformedInputs) {
        expect(
          resolveChecklistCountryStrict(makeMockChecklist(input), false)
        ).toEqual({
          countryCode: null,
          countryName: null,
          resolutionSource: 'unresolved'
        });
      }
    });

    it('preserves explicit Country-column precedence even when State/Province conflicts or carries a different country prefix', () => {
      // Explicit Country column says Chile (CL), while State/Province says AR-B -> explicit Country column wins
      expect(
        resolveChecklistCountryStrict(
          makeMockChecklist('AR-B', 'CL', 'Chile'),
          true
        )
      ).toEqual({
        countryCode: 'CL',
        countryName: 'Chile',
        resolutionSource: 'explicit_country_column'
      });

      // Explicit Country column by English name ("Sweden") when countryCode was not set
      expect(
        resolveChecklistCountryStrict(
          makeMockChecklist('NO-03', null, 'Sweden'),
          true
        )
      ).toEqual({
        countryCode: 'SE',
        countryName: 'Sweden',
        resolutionSource: 'explicit_country_column'
      });
    });
  });

  describe('2. Strict Per-Checklist Species Deduplication & Taxonomic Confidence Breakdown', () => {
    it('counts each parent species at most once per checklist even when nominate + subspecies appear together, and separates high vs medium confidence', () => {
      // S1001 in 2024 has both "Zonotrichia capensis" (count 8) and "Zonotrichia capensis australis" (count 2)
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );
      const metrics2024 = evaluateWrappedMetrics(dataset, 2024, 2026);

      // In 2024 (checklist S1001, 2024-10-12):
      // Row 1: Furnarius rufus (species, lookup -> high)
      // Row 2: Zonotrichia capensis (species, lookup -> high)
      // Row 3: Zonotrichia capensis australis (subspecies of Z. capensis, lookup -> high)
      // Row 4: Larus sp. (spuh -> excluded)
      const diversity = metrics2024.taxonomicDiversity.value!;
      expect(diversity.totalCountableSpecies).toBe(2); // Furnarius rufus + Zonotrichia capensis
      expect(diversity.highConfidenceSpeciesCount).toBe(2);
      expect(diversity.mediumConfidenceSpeciesCount).toBe(0);
      expect(diversity.uniqueTotalTaxaCount).toBe(4);
      expect(diversity.consolidatedSubspeciesCount).toBe(1);
      expect(diversity.excludedNonSpeciesBreakdown).toEqual({
        spuh: 1,
        slash: 0,
        hybrid: 0,
        domestic: 0,
        higher_taxon: 0,
        unverified: 0,
        totalExcludedNonSpeciesTaxa: 1
      });
      // Status has caveats because 1 non-species taxon (Larus sp.) was excluded
      expect(metrics2024.taxonomicDiversity.status).toBe(
        'calculable_with_caveats'
      );

      // Verify per-checklist deduplication in topBirdsByChecklists:
      // Zonotrichia capensis appeared on 2 rows of S1001, but checklistsCount MUST be 1 (100% of 1 checklist), NOT 2!
      const chingoloRank =
        metrics2024.topBirdsByChecklists.value!.rankings.find(
          (r) => r.speciesBinomial === 'Zonotrichia capensis'
        );
      expect(chingoloRank).toBeDefined();
      expect(chingoloRank!.checklistsCount).toBe(1);
      expect(chingoloRank!.checklistFrequencyPct).toBe(100);
      expect(chingoloRank!.quantifiedIndividualsSum).toBe(10); // 8 + 2
      expect(chingoloRank!.consolidatedSubspeciesRowsCount).toBe(1);

      // Verify geographic & temporal richness also deduplicate Zonotrichia capensis to 2 unique species on S1001
      const topLoc =
        metrics2024.geographicSummary.locations.value!.mostVisitedLocation!;
      expect(topLoc.checklistsCount).toBe(1);
      expect(topLoc.uniqueSpeciesCount).toBe(2);

      const octMonth =
        metrics2024.temporalRhythm.value!.monthlyBreakdown.find(
          (m) => m.month === 10
        )!;
      expect(octMonth.checklistsCount).toBe(1);
      expect(octMonth.uniqueSpeciesCount).toBe(2);
    });

    it('preserves medium taxonomic confidence when species are resolved via rule + taxonomicOrder and never artificially promotes them to high', () => {
      // "Saltator aurantiirostris" is in GENUS_FAMILY_MAP_EN (Saltator), whereas "Phytotoma rutila" is not in GENUS_FAMILY_MAP_EN or lookup,
      // so with taxonomicOrder > 0 "Phytotoma rutila" resolves with medium confidence.
      const csvWithMediumSpecies = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol,Duration (Min),All Obs Reported',
        'S500,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Costanera,L1,2024-06-10,08:00 AM,Traveling,60,1',
        'S500,White-tipped Plantcutter,Phytotoma rutila,14200,1,AR-B,Costanera,L1,2024-06-10,08:00 AM,Traveling,60,1',
        'S500,Mystery Unverified,Unknownus fictitius,,1,AR-B,Costanera,L1,2024-06-10,08:00 AM,Traveling,60,1'
      ].join('\n');

      const ds = processCsvDataset(csvWithMediumSpecies, 'medium-test.csv');
      const m = evaluateWrappedMetrics(ds, 2024, 2026);

      expect(m.taxonomicDiversity.status).toBe('calculable_with_caveats');
      expect(m.taxonomicDiversity.value!.totalCountableSpecies).toBe(2);
      expect(m.taxonomicDiversity.value!.highConfidenceSpeciesCount).toBe(1);
      expect(m.taxonomicDiversity.value!.mediumConfidenceSpeciesCount).toBe(1);
      expect(
        m.taxonomicDiversity.value!.excludedNonSpeciesBreakdown.unverified
      ).toBe(1);

      const plantcutter = m.topBirdsByChecklists.value!.rankings.find(
        (r) => r.speciesBinomial === 'Phytotoma rutila'
      );
      expect(plantcutter?.resolutionStatus).toBe('resolved_rule');
      expect(plantcutter?.resolutionConfidence).toBe('medium');
      expect(plantcutter?.supportingEvidence).toEqual([
        'positive_taxonomic_order'
      ]);
    });
  });

  describe('3. Independent Top Bird Rankings & Count = X Handling', () => {
    it('includes Count = X in checklist presence ranking but excludes it from numeric individual sums with calculable_with_caveats', () => {
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );
      const metrics2025 = evaluateWrappedMetrics(dataset, 2025, 2025);

      // In 2025 (checklists S1002, S1003, S1004):
      // S1002: Pitangus sulphuratus (count X) -> 1 checklist, quantified sum = 0, xCount = 1
      // S1003: Furnarius rufus (count 3) -> 1 checklist, quantified sum = 3, xCount = 0
      // S1004: Cyanocorax chrysops (count 5) -> 1 checklist, quantified sum = 5, xCount = 0
      const byChecklists = metrics2025.topBirdsByChecklists.value!;
      expect(byChecklists.birdOfTheYear?.speciesBinomial).toBe(
        'Cyanocorax chrysops'
      ); // All 3 tied at 1 checklist, Cyanocorax wins tie-breaker on quantifiedIndividualsSum (5 vs 3 vs 0)

      const kiskadeeByChk = byChecklists.rankings.find(
        (r) => r.speciesBinomial === 'Pitangus sulphuratus'
      )!;
      expect(kiskadeeByChk.checklistsCount).toBe(1);
      expect(kiskadeeByChk.quantifiedIndividualsSum).toBe(0);
      expect(kiskadeeByChk.xCountObservationsCount).toBe(1);

      // topBirdsByIndividuals must be calculable_with_caveats because of the 'X' observation
      expect(metrics2025.topBirdsByIndividuals.status).toBe(
        'calculable_with_caveats'
      );
      expect(
        metrics2025.topBirdsByIndividuals.value!.totalQuantifiedIndividualsInYear
      ).toBe(8); // 5 + 3 (Columba livia domestic 15, slash 1, hybrid 1 are excluded)
      expect(
        metrics2025.topBirdsByIndividuals.value!.totalXCountObservationsInYear
      ).toBe(1);

      // topSingleFlockRecords distinguishes single-observation max count from species abundance
      expect(metrics2025.topSingleFlockRecords.status).toBe(
        'calculable_with_caveats'
      );
      expect(metrics2025.topSingleFlockRecords.value!.metricScope).toBe(
        'single_observation_max_count'
      );
      expect(
        metrics2025.topSingleFlockRecords.value!.records[0]
          ?.maxIndividualCountInSingleObservation
      ).toBe(5); // Cyanocorax chrysops on S1004 (domestic Columba livia 15 is excluded)
    });
  });

  describe('4. Personal Discoveries & Baseline First-Year Guardrail', () => {
    it('flags isBaselineFirstYearInExport = true for the earliest year in the export and identifies only newly recorded species in subsequent years', () => {
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );

      // 2024 is the earliest year in the export -> baseline year
      const metrics2024 = evaluateWrappedMetrics(dataset, 2024, 2025);
      expect(
        metrics2024.personalDiscoveries.value!.isBaselineFirstYearInExport
      ).toBe(true);
      expect(metrics2024.personalDiscoveries.status).toBe(
        'calculable_with_caveats'
      );
      expect(metrics2024.personalDiscoveries.value!.newSpeciesCount).toBe(2);

      // In 2025, Furnarius rufus was already seen in 2024, so only Pitangus sulphuratus and Cyanocorax chrysops are new in 2025
      const metrics2025 = evaluateWrappedMetrics(dataset, 2025, 2025);
      expect(
        metrics2025.personalDiscoveries.value!.isBaselineFirstYearInExport
      ).toBe(false);
      expect(metrics2025.personalDiscoveries.value!.newSpeciesCount).toBe(2);
      expect(
        metrics2025.personalDiscoveries.value!.discoveries.map(
          (d) => d.speciesBinomial
        )
      ).toEqual(['Pitangus sulphuratus', 'Cyanocorax chrysops']);
    });
  });

  describe('5. Diurnal Rhythm, Independent Effort Coverages & Experimental Best Birding Start Hour', () => {
    it('treats Diurnal Rhythm strictly as checklist start times and keeps Duration and Distance effort coverages independent', () => {
      const dataset = processCsvDataset(
        syntheticEsCsvText,
        'synthetic-export-es.csv'
      );
      const metricsEs = evaluateWrappedMetrics(dataset, 2025, 2026);

      // In synthetic-export-es.csv (3 checklists: S9001, S9002, S9003):
      // S9001: time 06:30 AM, duration 180, distance 4.2
      // S9002: time 07:15 AM, duration 60, distance null
      // S9003: time null, duration null, distance null
      expect(metricsEs.diurnalRhythm.value!.metricScope).toBe(
        'checklist_start_times'
      );
      expect(metricsEs.diurnalRhythm.status).toBe('calculable_with_caveats');
      expect(metricsEs.diurnalRhythm.coverage).toEqual({
        numeratorUnits: 2,
        denominatorUnits: 3,
        unit: 'Checklist',
        coveragePct: 66.7
      });

      // Duration has 2/3 checklists (66.7%), Distance has 1/3 checklists (33.3%) -> independent coverages!
      expect(metricsEs.effortSummary.duration.coverage).toEqual({
        numeratorUnits: 2,
        denominatorUnits: 3,
        unit: 'Checklist',
        coveragePct: 66.7
      });
      expect(metricsEs.effortSummary.duration.value!.totalDurationMinutes).toBe(
        240
      );
      // Average duration must be null because coverage (66.7%) < 80% and numerator (2) < 10
      expect(
        metricsEs.effortSummary.duration.value!.averageDurationMinutes
      ).toBeNull();

      expect(metricsEs.effortSummary.distance.coverage).toEqual({
        numeratorUnits: 1,
        denominatorUnits: 3,
        unit: 'Checklist',
        coveragePct: 33.3
      });
      expect(metricsEs.effortSummary.distance.value!.totalDistanceKm).toBe(4.2);
      expect(
        metricsEs.effortSummary.distance.value!.averageDistanceKm
      ).toBeNull();

      // Best Birding Start Hour requires >= 15 eligible checklists and >= 3 hour bins with >= 5 checklists/bin
      expect(metricsEs.experimentalGoldenWindow.metricId).toBe(
        'experimental_best_birding_start_hour'
      );
      expect(metricsEs.experimentalGoldenWindow.isExperimental).toBe(true);
      expect(metricsEs.experimentalGoldenWindow.tier).toBe('experimental');
      expect(metricsEs.experimentalGoldenWindow.status).toBe(
        'insufficient_data'
      );
      expect(metricsEs.experimentalGoldenWindow.value).toBeNull();
    });

    it('calculates Experimental Best Birding Start Hour only when >= 15 eligible complete checklists (<= 480 min) span >= 3 qualifying hour bins (>= 5 checklists/bin) and documents its discrete start-hour limitations', () => {
      const rows: string[] = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol,Duration (Min),All Obs Reported'
      ];
      // Generate 5 complete checklists at 06:00 (3 species each in 60 min -> 3.0 sp/hr),
      // 5 complete checklists at 07:00 (4 species each in 60 min -> 4.0 sp/hr),
      // 5 complete checklists at 08:00 (2 species each in 60 min -> 2.0 sp/hr),
      // plus 1 checklist with duration 500 min (> 480 min threshold, must be excluded)
      const speciesPool = [
        ['Rufous Hornero', 'Furnarius rufus', '12050'],
        ['Great Kiskadee', 'Pitangus sulphuratus', '15600'],
        ['Rufous-collared Sparrow', 'Zonotrichia capensis', '29810'],
        ['Plush-crested Jay', 'Cyanocorax chrysops', '20100']
      ];

      let chkCounter = 1;
      const addChecklistsForHour = (
        hourStr: string,
        speciesCount: number,
        durationMin: number
      ) => {
        for (let i = 0; i < 5; i++) {
          const subId = `SGW${chkCounter++}`;
          const day = String((chkCounter % 28) + 1).padStart(2, '0');
          for (let s = 0; s < speciesCount; s++) {
            const sp = speciesPool[s]!;
            rows.push(
              `${subId},${sp[0]},${sp[1]},${sp[2]},2,AR-B,Reserva,L1,2024-03-${day},${hourStr},Traveling,${durationMin},1`
            );
          }
        }
      };

      addChecklistsForHour('06:15 AM', 3, 60);
      addChecklistsForHour('07:10 AM', 4, 60);
      addChecklistsForHour('08:05 AM', 2, 60);
      // Add 1 marathon checklist > 480 min at 09:00 AM that must be excluded
      rows.push(
        'SGW999,Rufous Hornero,Furnarius rufus,12050,10,AR-B,Reserva,L1,2024-03-28,09:00 AM,Traveling,540,1'
      );

      const ds = processCsvDataset(rows.join('\n'), 'golden.csv');
      const m = evaluateWrappedMetrics(ds, 2024, 2026);

      expect(m.experimentalGoldenWindow.metricId).toBe(
        'experimental_best_birding_start_hour'
      );
      expect(m.experimentalGoldenWindow.status).toBe('calculable_with_caveats');
      const gw = m.experimentalGoldenWindow.value!;
      expect(gw.displayLabelEn).toBe('Best Birding Start Hour');
      expect(gw.metricScope).toBe('experimental_best_birding_start_hour');
      expect(gw.eligibleChecklistsCount).toBe(15); // SGW999 (540 min) excluded
      expect(gw.optimalStartHour).toBe(7); // 4.0 species/hour
      expect(gw.optimalWeightedSpeciesPerHour).toBe(4);
      expect(gw.qualifyingHourBins).toHaveLength(3);
      expect(gw.methodologicalLimitations.length).toBeGreaterThanOrEqual(4);
      expect(gw.methodologicalLimitations.join(' ')).toContain(
        'discrete starting hour (0..23) rather than computing a continuous multi-hour window'
      );
      expect(gw.methodologicalLimitations.join(' ')).toContain(
        'Multi-hour checklists attribute their entire duration and deduplicated species total to the hour in which the checklist started'
      );
      expect(m.experimentalGoldenWindow.caveatNote).toContain(
        'Best Birding Start Hour'
      );
    });
  });

  describe('6. Historical Integrity, Consecutive-Day Streaks & Year-over-Year Safeguards', () => {
    it('never declares historical years complete, blocks YoY for in-progress years, and suppresses percentage deltas when observedMonthsCount < 6', () => {
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );

      // When referenceYear is 2025, 2025 is current_calendar_year_in_progress -> comparisonVsPreviousYear must be null
      const metricsInProgress = evaluateWrappedMetrics(dataset, 2025, 2025);
      expect(metricsInProgress.temporalContext).toBe(
        'current_calendar_year_in_progress'
      );
      expect(metricsInProgress.historicalCompletenessVerifiable).toBe(false);
      expect(
        metricsInProgress.yearOverYear.value!.comparisonVsPreviousYear
      ).toBeNull();

      // When referenceYear is 2026, 2025 is historical_year_observed_span, but both 2025 (2 months) and 2024 (1 month) have < 6 observed months,
      // so percentage deltas (checklistsDeltaPct, etc.) MUST be suppressed (null)
      const metricsHistoricalSparse = evaluateWrappedMetrics(
        dataset,
        2025,
        2026
      );
      expect(metricsHistoricalSparse.temporalContext).toBe(
        'historical_year_observed_span'
      );
      const comp =
        metricsHistoricalSparse.yearOverYear.value!.comparisonVsPreviousYear!;
      expect(comp.bothYearsHaveAtLeastSixObservedMonths).toBe(false);
      expect(comp.checklistsDiff).toBe(2); // 3 checklists in 2025 vs 1 in 2024
      expect(comp.checklistsDeltaPct).toBeNull();
      expect(comp.speciesDeltaPct).toBeNull();

      expect(
        classifyYearTemporalContext(
          2025,
          [2025, 2024],
          ['2025-01-10', '2025-04-20'],
          2025
        )
      ).toBe('current_calendar_year_in_progress');
    });

    it('defensively deduplicates and sorts input dates inside computeLongestStreak and handles leap years, non-leap years, and year boundaries', () => {
      // Unsorted input with duplicate dates
      expect(
        computeLongestStreak([
          '2024-05-03',
          '2024-05-01',
          '2024-05-02',
          '2024-05-01',
          '2024-05-03'
        ])
      ).toEqual({
        longestStreakDays: 3,
        startDateIso: '2024-05-01',
        endDateIso: '2024-05-03',
        startMonth: 5,
        endMonth: 5
      });

      // Leap year (2024): Feb 28 -> Feb 29 -> Mar 1 is a 3-day consecutive streak
      expect(
        computeLongestStreak(['2024-02-28', '2024-02-29', '2024-03-01'])
      ).toEqual({
        longestStreakDays: 3,
        startDateIso: '2024-02-28',
        endDateIso: '2024-03-01',
        startMonth: 2,
        endMonth: 3
      });

      // Leap year (2024) skipping Feb 29: Feb 28 and Mar 1 are 2 days apart -> streak is 1
      expect(computeLongestStreak(['2024-02-28', '2024-03-01'])).toEqual({
        longestStreakDays: 1,
        startDateIso: '2024-02-28',
        endDateIso: '2024-02-28',
        startMonth: 2,
        endMonth: 2
      });

      // Non-leap year (2025): Feb 28 -> Mar 1 is a 2-day consecutive streak
      expect(computeLongestStreak(['2025-02-28', '2025-03-01'])).toEqual({
        longestStreakDays: 2,
        startDateIso: '2025-02-28',
        endDateIso: '2025-03-01',
        startMonth: 2,
        endMonth: 3
      });

      // Direct cross-year boundary passed to computeLongestStreak
      expect(
        computeLongestStreak([
          '2024-12-30',
          '2024-12-31',
          '2025-01-01',
          '2025-01-02'
        ])
      ).toEqual({
        longestStreakDays: 4,
        startDateIso: '2024-12-30',
        endDateIso: '2025-01-02',
        startMonth: 12,
        endMonth: 1
      });
    });

    it('keeps annual streaks strictly scoped to the selected calendar year and preserves calendar dates for checklists near midnight (11:59 PM and 12:01 AM)', () => {
      const midnightAndYearBoundaryCsv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol,Duration (Min),All Obs Reported',
        // Near-midnight pair in June 2024: 11:59 PM on June 1 and 12:01 AM on June 2 (must never shift calendar days via timezone offsets)
        'SM1,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2024-06-01,11:59 PM,Stationary,10,1',
        'SM2,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2024-06-02,12:01 AM,Stationary,10,1',
        // Cross-year boundary: Dec 29, 30, 31 in 2024 (3 days in 2024) + Jan 1, 2 in 2025 (2 days in 2025)
        'SY1,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2024-12-29,11:59 PM,Stationary,10,1',
        'SY2,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2024-12-30,08:00 AM,Stationary,10,1',
        'SY3,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2024-12-31,11:59 PM,Stationary,10,1',
        'SY4,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2025-01-01,12:01 AM,Stationary,10,1',
        'SY5,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Patch,L1,2025-01-02,07:30 AM,Stationary,10,1'
      ].join('\n');

      const ds = processCsvDataset(
        midnightAndYearBoundaryCsv,
        'midnight-year-boundary.csv'
      );

      // In 2024: June 1-2 is a 2-day streak; Dec 29-31 is a 3-day streak scoped to 2024 (5 active days total in 2024, leap year = 366 days)
      const m2024 = evaluateWrappedMetrics(ds, 2024, 2026);
      expect(m2024.activeDaysAndStreak.value).toEqual({
        activeDaysCount: 5,
        totalDaysInYear: 366,
        activeDaysPct: 1.4,
        longestStreakDays: 3,
        longestStreakStartMonth: 12,
        longestStreakStartDayOfMonth: 29,
        longestStreakEndMonth: 12,
        longestStreakEndDayOfMonth: 31,
        observedMonthsCount: 2
      });
      expect(m2024.activeDaysAndStreak.coverage).toEqual({
        numeratorUnits: 5,
        denominatorUnits: 5,
        unit: 'Checklist',
        coveragePct: 100
      });
      expect(
        m2024._internalDiagnostics?.longestStreakStartDateIso
      ).toBe('2024-12-29');
      expect(m2024._internalDiagnostics?.longestStreakEndDateIso).toBe(
        '2024-12-31'
      );

      // In 2025: Jan 1-2 is a 2-day streak scoped to 2025 (non-leap year = 365 days)
      const m2025 = evaluateWrappedMetrics(ds, 2025, 2026);
      expect(m2025.activeDaysAndStreak.value).toEqual({
        activeDaysCount: 2,
        totalDaysInYear: 365,
        activeDaysPct: 0.5,
        longestStreakDays: 2,
        longestStreakStartMonth: 1,
        longestStreakStartDayOfMonth: 1,
        longestStreakEndMonth: 1,
        longestStreakEndDayOfMonth: 2,
        observedMonthsCount: 1
      });
      expect(m2025.activeDaysAndStreak.coverage).toEqual({
        numeratorUnits: 2,
        denominatorUnits: 2,
        unit: 'Checklist',
        coveragePct: 100
      });
    });
  });

  describe('7. Output Privacy (ShareSafeDTO), Default Locality Preservation & Deep-Clone Isolation', () => {
    it('preserves locality names by default (Rule 1.3), supports explicit opt-out redaction (includeLocationNames: false), strips _internalDiagnostics, and deep-clones output', () => {
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );
      const fullMetrics = evaluateWrappedMetrics(dataset, 2025, 2025);
      expect(fullMetrics._internalDiagnostics).toBeDefined();
      expect(fullMetrics.taxonomicDiversity.value?.firstObservation).toMatchObject({
        month: 3,
        dayOfMonth: 15,
        speciesBinomial: 'Pitangus sulphuratus',
        commonName: 'Great Kiskadee',
        family: 'Tyrannidae (Tyrant Flycatchers)'
      });
      expect(fullMetrics.taxonomicDiversity.value?.lastObservation).toMatchObject({
        month: 4,
        dayOfMonth: 21,
        speciesBinomial: 'Cyanocorax chrysops',
        commonName: 'Plush-crested Jay',
        family: 'Corvidae (Crows, Jays, and Magpies)'
      });

      // Default share-safe conversion (Rule 1.3: includeLocationNames defaults to true)
      const shareSafeDefault = toShareSafeMetrics(fullMetrics);
      expect(
        (shareSafeDefault as Record<string, unknown>)._internalDiagnostics
      ).toBeUndefined();

      const locSummaryDefault =
        shareSafeDefault.geographicSummary.locations.value!;
      expect(locSummaryDefault.mostVisitedLocation?.locationName).toBe(
        'Bosques de Palermo'
      );
      expect(locSummaryDefault.mostDiverseLocation?.locationName).toBe(
        'Bosques de Palermo'
      );

      const serializedDefault = JSON.stringify(shareSafeDefault);
      // Verify no Submission IDs and no raw YYYY-MM-DD dates appear in the share-safe JSON
      expect(serializedDefault).not.toMatch(/\bS100[1-4]\b/);
      expect(serializedDefault).not.toMatch(/\b202[45]-\d{2}-\d{2}\b/);
      expect(serializedDefault).toContain('Bosques de Palermo');

      // Explicit opt-out redaction (includeLocationNames: false)
      const shareSafeRedacted = toShareSafeMetrics(fullMetrics, {
        includeLocationNames: false
      });
      const locSummaryRedacted =
        shareSafeRedacted.geographicSummary.locations.value!;
      expect(locSummaryRedacted.mostVisitedLocation?.locationName).toBeNull();
      expect(locSummaryRedacted.mostDiverseLocation?.locationName).toBeNull();
      expect(
        locSummaryRedacted.topLocationsByVisits.every(
          (l) => l.locationName === null
        )
      ).toBe(true);
      expect(
        locSummaryRedacted.topLocationsBySpecies.every(
          (l) => l.locationName === null
        )
      ).toBe(true);

      const serializedRedacted = JSON.stringify(shareSafeRedacted);
      expect(serializedRedacted).not.toContain('Bosques de Palermo');
      expect(serializedRedacted).not.toContain('Delta del Paraná');
      expect(serializedRedacted).not.toContain('Parque Nacional Iguazú');
      expect(serializedRedacted).not.toContain(
        'Reserva Ecológica Costanera Sur'
      );

      // Verify fullMetrics was NOT mutated by redaction
      expect(
        fullMetrics.geographicSummary.locations.value!.mostVisitedLocation
          ?.locationName
      ).toBe('Bosques de Palermo');

      // Verify mutating the returned ShareSafeAnnualWrappedMetrics DTO does not mutate fullMetrics
      shareSafeDefault.geographicSummary.locations.value!.topLocationsByVisits[0]!.checklistsCount = 9999;
      expect(
        fullMetrics.geographicSummary.locations.value!.topLocationsByVisits[0]!
          .checklistsCount
      ).toBe(1);
    });
  });

  describe('8. Step 1 Enrichments — Distinct Observation Days, Most Seen vs. Most Frequent Bird, Lifer Journey & Daily Records', () => {
    it('keeps Checklist Frequency, Quantified Individuals, and Distinct Observation Days strictly separate and distinguishes Most Seen Bird from Most Frequently Encountered Bird', () => {
      const csv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol,Duration (Min),All Obs Reported',
        // Day 1 (2025-03-01): 2 checklists on the SAME day -> Rufous Hornero appears on BOTH checklists (1 numeric + 1 X), plus nominate + subspecies of Sparrow
        'SD1,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Costanera,L1,2025-03-01,07:00 AM,Traveling,60,1',
        'SD1,Rufous-collared Sparrow,Zonotrichia capensis,29810,30,AR-B,Costanera,L1,2025-03-01,07:00 AM,Traveling,60,1',
        'SD1,Rufous-collared Sparrow (australis),Zonotrichia capensis australis,29812,15,AR-B,Costanera,L1,2025-03-01,07:00 AM,Traveling,60,1',
        'SD2,Rufous Hornero,Furnarius rufus,12050,X,AR-B,Costanera,L1,2025-03-01,05:30 PM,Stationary,30,1',
        // Day 2 (2025-03-05): 1 checklist -> Rufous Hornero (count 1)
        'SD3,Rufous Hornero,Furnarius rufus,12050,1,AR-B,Palermo,L2,2025-03-05,08:15 AM,Traveling,45,1',
        // Day 3 (2025-03-10): 1 checklist -> Rufous Hornero (count X) + Great Kiskadee (count 10)
        'SD4,Rufous Hornero,Furnarius rufus,12050,X,AR-B,Palermo,L2,2025-03-10,09:00 PM,Stationary,20,1',
        'SD4,Great Kiskadee,Pitangus sulphuratus,15600,10,AR-B,Palermo,L2,2025-03-10,09:00 PM,Stationary,20,1'
      ].join('\n');

      const ds = processCsvDataset(csv, 'species-separation.csv');
      const m = evaluateWrappedMetrics(ds, 2025, 2026);

      // Year-level Active Days (3 distinct calendar dates: Mar 1, Mar 5, Mar 10) vs Longest Streak (1 day)
      expect(m.activeDaysAndStreak.value!.activeDaysCount).toBe(3);
      expect(m.activeDaysAndStreak.value!.longestStreakDays).toBe(1);

      // Most Frequently Encountered Bird (by checklists): Furnarius rufus
      // Appears on 4 checklists across 3 distinct dates (2 numeric counts = 3 ind, 2 'X' counts = 0 added to sum)
      const birdOfYear = m.topBirdsByChecklists.value!.birdOfTheYear!;
      expect(birdOfYear.speciesBinomial).toBe('Furnarius rufus');
      expect(birdOfYear.checklistsCount).toBe(4);
      expect(birdOfYear.checklistFrequencyPct).toBe(100);
      expect(birdOfYear.activeDaysCount).toBe(3); // SD1 and SD2 are both on 2025-03-01 -> deduplicated to 1 day!
      expect(birdOfYear.quantifiedIndividualsSum).toBe(3);
      expect(birdOfYear.xCountObservationsCount).toBe(2);

      // Most Seen Bird (by quantified individuals): Zonotrichia capensis
      // Appears on 1 checklist (2 rows: nominate 30 + subspecies 15 = 45 individuals) on 1 distinct calendar day (2025-03-01)
      const mostSeen = m.topBirdsByIndividuals.value!.mostSeenBird!;
      expect(mostSeen.speciesBinomial).toBe('Zonotrichia capensis');
      expect(mostSeen.quantifiedIndividualsSum).toBe(45);
      expect(mostSeen.checklistsCount).toBe(1);
      expect(mostSeen.activeDaysCount).toBe(1);
      expect(mostSeen.consolidatedSubspeciesRowsCount).toBe(1);

      // Diurnal extremes: earliest start 07:00 AM (420 min), latest start 09:00 PM (1260 min)
      expect(m.diurnalRhythm.value!.earliestChecklistStartMinutes).toBe(420);
      expect(m.diurnalRhythm.value!.latestChecklistStartMinutes).toBe(1260);
      expect(m.diurnalRhythm.value!.dominantPeriod).toBe('early_morning');

      // Daily Records:
      // Big Day by Species: 2025-03-01 (2 species: Furnarius rufus + Zonotrichia capensis across 2 checklists)
      // tied with 2025-03-10 (2 species: Furnarius rufus + Pitangus sulphuratus across 1 checklist),
      // where 2025-03-01 wins primary bigDayBySpecies tie-breaker via checklistsCount (2 vs 1), while both appear in tiedBigDaysBySpecies!
      const daily = m.dailyRecords.value!;
      expect(daily.bigDayBySpecies?.month).toBe(3);
      expect(daily.bigDayBySpecies?.dayOfMonth).toBe(1);
      expect(daily.bigDayBySpecies?.uniqueSpeciesCount).toBe(2);
      expect(daily.tiedBigDaysBySpecies).toHaveLength(2);

      // Most Productive Day by Individuals: 2025-03-01 (47 quantified individuals: 2 + 30 + 15; 'X' on SD2 excluded)
      expect(daily.mostProductiveDayByIndividuals?.month).toBe(3);
      expect(daily.mostProductiveDayByIndividuals?.dayOfMonth).toBe(1);
      expect(
        daily.mostProductiveDayByIndividuals?.quantifiedIndividualsSum
      ).toBe(47);
      expect(
        daily.mostProductiveDayByIndividuals?.xCountObservationsCount
      ).toBe(1);
    });

    it('computes Lifer Journey bookends (firstLifer, lastLifer, same-day ties) and monthlyLiferBreakdown using full export history while exposing only the selected year', () => {
      const liferCsv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol,Duration (Min),All Obs Reported',
        // Historical 2024 baseline: Furnarius rufus
        'SL1,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Costanera,L1,2024-05-10,08:00 AM,Traveling,60,1',
        // 2025 observations:
        // Feb 14: Furnarius rufus (already seen in 2024 -> NOT a 2025 lifer) + Zonotrichia capensis (First 2025 lifer!)
        'SL2,Rufous Hornero,Furnarius rufus,12050,4,AR-B,Costanera,L1,2025-02-14,07:30 AM,Traveling,60,1',
        'SL2,Rufous-collared Sparrow,Zonotrichia capensis,29810,3,AR-B,Costanera,L1,2025-02-14,07:30 AM,Traveling,60,1',
        // Oct 20: Two lifers on the same day (Pitangus sulphuratus + Cyanocorax chrysops) -> Last lifers of 2025 with same-day tie, and Oct is peak lifer month (2 lifers)
        'SL3,Great Kiskadee,Pitangus sulphuratus,15600,1,AR-B,Delta,L2,2025-10-20,06:45 AM,Traveling,90,1',
        'SL3,Plush-crested Jay,Cyanocorax chrysops,20100,2,AR-B,Delta,L2,2025-10-20,06:45 AM,Traveling,90,1'
      ].join('\n');

      const ds = processCsvDataset(liferCsv, 'lifer-journey.csv');
      const m2025 = evaluateWrappedMetrics(ds, 2025, 2026);
      const disc = m2025.personalDiscoveries.value!;

      expect(disc.isBaselineFirstYearInExport).toBe(false);
      expect(disc.newSpeciesCount).toBe(3);

      // First lifer of 2025: Zonotrichia capensis on Feb 14
      expect(disc.firstLifer?.speciesBinomial).toBe('Zonotrichia capensis');
      expect(disc.firstLifer?.firstObservedMonth).toBe(2);
      expect(disc.firstLifer?.firstObservedDayOfMonth).toBe(14);
      expect(disc.firstLifers).toHaveLength(1);

      // Last lifers of 2025: Pitangus sulphuratus and Cyanocorax chrysops tied on Oct 20
      expect(disc.lastLifers.map((d) => d.speciesBinomial)).toEqual([
        'Pitangus sulphuratus',
        'Cyanocorax chrysops'
      ]);
      expect(disc.lastLifer?.firstObservedMonth).toBe(10);
      expect(disc.lastLifer?.firstObservedDayOfMonth).toBe(20);

      // Monthly lifer breakdown & progression
      expect(disc.peakLiferCount).toBe(2);
      expect(disc.peakLiferMonths).toEqual([10]);
      const febEntry = disc.monthlyLiferBreakdown.find((m) => m.month === 2)!;
      const sepEntry = disc.monthlyLiferBreakdown.find((m) => m.month === 9)!;
      const octEntry = disc.monthlyLiferBreakdown.find((m) => m.month === 10)!;
      const decEntry = disc.monthlyLiferBreakdown.find((m) => m.month === 12)!;
      expect(febEntry).toEqual({
        month: 2,
        lifersCount: 1,
        cumulativeLifersCount: 1
      });
      expect(sepEntry).toEqual({
        month: 9,
        lifersCount: 0,
        cumulativeLifersCount: 1
      });
      expect(octEntry).toEqual({
        month: 10,
        lifersCount: 2,
        cumulativeLifersCount: 3
      });
      expect(decEntry).toEqual({
        month: 12,
        lifersCount: 0,
        cumulativeLifersCount: 3
      });

      // Ensure ShareSafeDTO preserves dayOfMonth/month without leaking raw YYYY-MM-DD dates or Submission IDs
      const shareSafe = toShareSafeMetrics(m2025);
      const serialized = JSON.stringify(shareSafe);
      expect(serialized).not.toMatch(/\bSL[1-3]\b/);
      expect(serialized).not.toMatch(/\b202[45]-\d{2}-\d{2}\b/);
    });
  });

  describe('8. Enriched Observation Endpoints (first/last observation count, geography, D4 & share-safe redaction)', () => {
    it('populates numeric, presence_x, and missing count semantics plus geography on firstObservation and lastObservation without fabricating counts', () => {
      // Case A: numeric first + presence_x last (2 distinct observations -> hasDistinctFirstAndLastObservation = true)
      const csvNumericAndX = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol',
        'S10001,Rufous Hornero,Furnarius rufus,12050,7,AR-B,La Plata,Parque Pereyra,L100,2025-01-12,07:15 AM,Traveling',
        'S10002,Great Kiskadee,Pitangus sulphuratus,15600,X,AR-C,Comuna 1,Reserva Ecológica Costanera Sur,L101,2025-11-28,06:10 PM,Stationary'
      ].join('\n');

      const dsA = processCsvDataset(csvNumericAndX, 'counts-a.csv');
      const mA = evaluateWrappedMetrics(dsA, 2025, 2026);
      const divA = mA.taxonomicDiversity.value!;

      expect(divA.hasDistinctFirstAndLastObservation).toBe(true);
      expect(divA.firstObservation).toMatchObject({
        month: 1,
        dayOfMonth: 12,
        speciesBinomial: 'Furnarius rufus',
        countKind: 'numeric',
        countNumeric: 7,
        locationName: 'Parque Pereyra',
        county: 'La Plata',
        stateProvince: 'AR-B',
        countryCode: 'AR',
        countryName: 'Argentina'
      });
      expect(divA.lastObservation).toMatchObject({
        month: 11,
        dayOfMonth: 28,
        speciesBinomial: 'Pitangus sulphuratus',
        countKind: 'presence_x',
        countNumeric: null,
        locationName: 'Reserva Ecológica Costanera Sur',
        county: 'Comuna 1',
        stateProvince: 'AR-C',
        countryCode: 'AR',
        countryName: 'Argentina'
      });

      // Case B: missing count + single countable observation in the year (D4 -> hasDistinctFirstAndLastObservation = false)
      const csvSingleMissing = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol',
        'S20001,Rufous-collared Sparrow,Zonotrichia capensis,29810,,US-NY,Tompkins,Sapsucker Woods,L200,2025-05-03,08:00 AM,Stationary'
      ].join('\n');

      const dsB = processCsvDataset(csvSingleMissing, 'single-missing.csv');
      const mB = evaluateWrappedMetrics(dsB, 2025, 2026);
      const divB = mB.taxonomicDiversity.value!;

      expect(divB.hasDistinctFirstAndLastObservation).toBe(false);
      expect(divB.firstObservation).toMatchObject({
        month: 5,
        dayOfMonth: 3,
        speciesBinomial: 'Zonotrichia capensis',
        countKind: 'missing',
        countNumeric: null,
        locationName: 'Sapsucker Woods',
        county: 'Tompkins',
        stateProvince: 'US-NY',
        countryCode: 'US',
        countryName: 'United States'
      });
      expect(divB.lastObservation).toEqual(divB.firstObservation);

      // Share-safe redaction and zero-PII guardrails (no ISO dates, no Submission IDs, no rowId)
      const shareSafeRedacted = toShareSafeMetrics(mA, {
        includeLocationNames: false
      });
      expect(
        shareSafeRedacted.taxonomicDiversity.value?.firstObservation?.locationName
      ).toBeNull();
      expect(
        shareSafeRedacted.taxonomicDiversity.value?.lastObservation?.locationName
      ).toBeNull();
      expect(
        shareSafeRedacted.taxonomicDiversity.value?.firstObservation?.stateProvince
      ).toBe('AR-B');
      expect(
        shareSafeRedacted.taxonomicDiversity.value?.firstObservation?.countryCode
      ).toBe('AR');

      const serialized = JSON.stringify(shareSafeRedacted);
      expect(serialized).not.toMatch(/\bS1000[12]\b/);
      expect(serialized).not.toMatch(/\b2025-\d{2}-\d{2}\b/);
      expect(serialized).not.toContain('rowId');
    });
  });
});
