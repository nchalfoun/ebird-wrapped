import type { Checklist } from '../../types/data-spec';
import type { TaxonObservationSummary } from '../06-observation-engine/observationEngine';
import {
  resolveHuashuSpecies,
  type HuashuCompactSpeciesRecord,
  type HuashuTraitsCatalog
} from '../07-taxonomy-resolver/huashuTraits';
import type {
  ConservationFullLabel,
  EcologicalConservationSpeciesItem,
  EcologicalConservationWatchValue,
  EcologicalInsightsCoverage,
  EcologicalInsightsValue,
  EcologicalMassExtremeValue,
  EcologicalPredatorValue,
  EcologicalSpeciesItem,
  EcologicalTravelerValue,
  IucnThreatenedOrNtCategory,
  MetricCoverage,
  MetricResult,
  MetricStatus
} from '../../types/metrics';

interface ResolvedSpeciesContext {
  speciesBinomial: string;
  resolvedScientificName: string;
  ebirdId: string;
  commonName: string;
  checklistsCount: number;
  quantifiedIndividualsSum: number;
  isInferred: boolean;
  firstObservedMonth: number | null;
  firstObservedDayOfMonth: number | null;
  locationName: string | null;
  county: string | null;
  stateProvince: string | null;
  countryCode: string | null;
  countryName: string | null;
  record: HuashuCompactSpeciesRecord;
}

function parseIsoMonthAndDay(isoDate: string): {
  month: number | null;
  dayOfMonth: number | null;
} {
  if (!isoDate) return { month: null, dayOfMonth: null };
  const parts = isoDate.split('-');
  if (parts.length !== 3) return { month: null, dayOfMonth: null };
  const month = Number.parseInt(parts[1] ?? '', 10);
  const dayOfMonth = Number.parseInt(parts[2] ?? '', 10);
  return {
    month: Number.isFinite(month) && month >= 1 && month <= 12 ? month : null,
    dayOfMonth:
      Number.isFinite(dayOfMonth) && dayOfMonth >= 1 && dayOfMonth <= 31
        ? dayOfMonth
        : null
  };
}

const CONSERVATION_SEVERITY_RANK: Record<IucnThreatenedOrNtCategory, number> = {
  CR: 0,
  EN: 1,
  VU: 2,
  NT: 3
};

const CONSERVATION_FULL_LABELS: Record<
  IucnThreatenedOrNtCategory,
  ConservationFullLabel
> = {
  CR: 'Critically Endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near Threatened'
};

function buildMetricResult(
  status: MetricStatus,
  value: EcologicalInsightsValue | null,
  caveatNote: string | null,
  numeratorUnits: number,
  denominatorUnits: number
): MetricResult<EcologicalInsightsValue> {
  const coveragePct =
    denominatorUnits > 0
      ? Math.round((numeratorUnits / denominatorUnits) * 1000) / 10
      : 0;
  const coverage: MetricCoverage = {
    numeratorUnits,
    denominatorUnits,
    unit: 'Species',
    coveragePct
  };
  return {
    metricId: 'ecological_insights',
    tier: 'tier_2_conditional',
    isExperimental: false,
    status,
    coverage,
    value,
    caveatNote,
    formulaSummary:
      'Strict AviList v2026 / eBird reconciliation of observed species against Huashu AVONET traits and IUCN Red List status for The Standouts card.'
  };
}

/**
 * Standout tie-breaking comparator:
 * 1. Number of observations descending (checklistsCount desc: more observations wins).
 * 2. Scientific name in alphabetical order ascending (deterministic tie-breaker: 'A...' wins over 'Z...').
 */
function compareStandoutTieBreaker(
  a: Pick<
    EcologicalSpeciesItem,
    'checklistsCount' | 'resolvedScientificName' | 'speciesBinomial'
  >,
  b: Pick<
    EcologicalSpeciesItem,
    'checklistsCount' | 'resolvedScientificName' | 'speciesBinomial'
  >
): number {
  if (b.checklistsCount !== a.checklistsCount) {
    return b.checklistsCount - a.checklistsCount;
  }
  const sciA = a.resolvedScientificName || a.speciesBinomial;
  const sciB = b.resolvedScientificName || b.speciesBinomial;
  return sciA.localeCompare(sciB);
}

function toEcologicalSpeciesItem(ctx: ResolvedSpeciesContext): EcologicalSpeciesItem {
  return {
    speciesBinomial: ctx.speciesBinomial,
    resolvedScientificName: ctx.resolvedScientificName,
    ebirdId: ctx.ebirdId,
    commonName: ctx.commonName,
    checklistsCount: ctx.checklistsCount,
    quantifiedIndividualsSum: ctx.quantifiedIndividualsSum,
    isInferred: ctx.isInferred,
    firstObservedMonth: ctx.firstObservedMonth,
    firstObservedDayOfMonth: ctx.firstObservedDayOfMonth,
    locationName: ctx.locationName,
    county: ctx.county,
    stateProvince: ctx.stateProvince,
    countryCode: ctx.countryCode,
    countryName: ctx.countryName
  };
}

export function normalizeIucnCategory(
  rawCategory: string | undefined
): string | null {
  if (!rawCategory) return null;
  const trimmed = rawCategory.trim().toUpperCase();
  if (!trimmed) return null;
  if (trimmed === 'CR' || trimmed === 'CR (PE)' || trimmed === 'CR (PEW)') {
    return 'CR';
  }
  return trimmed;
}

function isThreatenedOrNtCategory(
  normalized: string
): normalized is IucnThreatenedOrNtCategory {
  return (
    normalized === 'CR' ||
    normalized === 'EN' ||
    normalized === 'VU' ||
    normalized === 'NT'
  );
}

export function getConservationStatusFullLabel(
  category: IucnThreatenedOrNtCategory
): ConservationFullLabel {
  return CONSERVATION_FULL_LABELS[category];
}

export function evaluateEcologicalInsights(
  speciesSummariesMap: ReadonlyMap<string, TaxonObservationSummary>,
  catalog: HuashuTraitsCatalog | null,
  checklistsMap?: ReadonlyMap<string, Checklist>
): MetricResult<EcologicalInsightsValue> {
  const totalObservedSpecies = speciesSummariesMap.size;
  if (!catalog) {
    return buildMetricResult(
      'insufficient_data',
      null,
      'Huashu ecological traits catalog has not been loaded.',
      0,
      totalObservedSpecies
    );
  }

  if (totalObservedSpecies === 0) {
    return buildMetricResult(
      'insufficient_data',
      null,
      'No countable species observations found in this year.',
      0,
      0
    );
  }

  let resolvedSpeciesCount = 0;
  let unresolvedSpeciesCount = 0;
  let withValidMassCount = 0;
  let withValidMigrationCount = 0;
  let withValidTrophicCount = 0;
  let withAnyTraitCount = 0;
  let withValidIucnCount = 0;
  let inferredSpeciesCount = 0;
  let lcCount = 0;
  let ddCount = 0;

  const massEntries: Array<ResolvedSpeciesContext & { massG: number }> = [];
  const travelerEntries: Array<
    ResolvedSpeciesContext & {
      migration: 'migratory' | 'partially migratory';
    }
  > = [];
  const predatorEntries: ResolvedSpeciesContext[] = [];
  const conservationEntries: EcologicalConservationSpeciesItem[] = [];

  for (const [speciesKey, summary] of speciesSummariesMap.entries()) {
    const speciesBinomial = summary.speciesBinomial ?? speciesKey;
    const resolution = resolveHuashuSpecies(speciesBinomial, catalog);

    if (resolution.status !== 'resolved') {
      unresolvedSpeciesCount += 1;
      continue;
    }

    resolvedSpeciesCount += 1;
    const { record, resolvedScientificName, ebirdId } = resolution;
    const isInferred = Boolean(record.inf);
    const { month: firstObservedMonth, dayOfMonth: firstObservedDayOfMonth } =
      parseIsoMonthAndDay(summary.firstSeenDate);
    const firstChecklist = checklistsMap?.get(summary.firstSeenSubmissionId);
    const locationName =
      firstChecklist?.locationName &&
      firstChecklist.locationName !== 'Unspecified Location'
        ? firstChecklist.locationName
        : null;
    const ctx: ResolvedSpeciesContext = {
      speciesBinomial,
      resolvedScientificName,
      ebirdId,
      commonName: summary.commonName || resolvedScientificName,
      checklistsCount: summary.checklistsCount,
      quantifiedIndividualsSum: summary.quantifiedIndividualsSum,
      isInferred,
      firstObservedMonth,
      firstObservedDayOfMonth,
      locationName,
      county: firstChecklist?.county ?? null,
      stateProvince: firstChecklist?.stateProvince ?? null,
      countryCode: firstChecklist?.countryCode ?? null,
      countryName: firstChecklist?.countryName ?? null,
      record
    };

    const hasMass =
      typeof record.m === 'number' && Number.isFinite(record.m) && record.m > 0;
    const hasMigration =
      record.g === 'sedentary' ||
      record.g === 'partially migratory' ||
      record.g === 'migratory';
    const hasTrophic =
      typeof record.tl === 'string' &&
      record.tl.trim().length > 0 &&
      typeof record.tn === 'string' &&
      record.tn.trim().length > 0;

    if (hasMass || hasMigration || hasTrophic) {
      withAnyTraitCount += 1;
      if (isInferred) {
        inferredSpeciesCount += 1;
      }
    }

    if (hasMass && record.m !== undefined) {
      withValidMassCount += 1;
      massEntries.push({ ...ctx, massG: record.m });
    }

    if (hasMigration && record.g) {
      withValidMigrationCount += 1;
      if (record.g === 'migratory' || record.g === 'partially migratory') {
        travelerEntries.push({ ...ctx, migration: record.g });
      }
    }

    if (hasTrophic) {
      withValidTrophicCount += 1;
      if (record.tl === 'Carnivore' && record.tn === 'Vertivore') {
        predatorEntries.push(ctx);
      }
    }

    const normalizedIucn = normalizeIucnCategory(record.c);
    if (normalizedIucn !== null) {
      withValidIucnCount += 1;
      const rawIucnCategory = record.c!.trim();

      if (normalizedIucn === 'LC') {
        lcCount += 1;
      } else if (normalizedIucn === 'DD') {
        ddCount += 1;
      } else if (isThreatenedOrNtCategory(normalizedIucn)) {
        conservationEntries.push({
          ...toEcologicalSpeciesItem(ctx),
          // Conservation status comes from AviList/BirdLife IUCN assessments, not AVONET trait imputation.
          isInferred: false,
          normalizedCategory: normalizedIucn,
          rawIucnCategory,
          statusLabel: CONSERVATION_FULL_LABELS[normalizedIucn]
        });
      }
    }
  }

  // 1. Tiny Wonder (<= 10 g, single winner with tie-breaking)
  let tinyWonder: EcologicalMassExtremeValue | null = null;
  // 2. Giant (> 1,000 g / > 1 kg, single winner with tie-breaking)
  let giant: EcologicalMassExtremeValue | null = null;

  if (massEntries.length > 0) {
    let minMassG = Infinity;
    let maxMassG = -Infinity;
    for (const entry of massEntries) {
      if (entry.massG < minMassG) minMassG = entry.massG;
      if (entry.massG > maxMassG) maxMassG = entry.massG;
    }

    if (minMassG <= 10) {
      const minTied = massEntries
        .filter((entry) => entry.massG === minMassG)
        .map(toEcologicalSpeciesItem)
        .sort(compareStandoutTieBreaker);
      const winner = minTied[0]!;
      tinyWonder = {
        massG: minMassG,
        species: [winner],
        hasInferredData: winner.isInferred
      };
    }

    if (maxMassG > 1000) {
      const maxTied = massEntries
        .filter((entry) => entry.massG === maxMassG)
        .map(toEcologicalSpeciesItem)
        .sort(compareStandoutTieBreaker);
      const winner = maxTied[0]!;
      giant = {
        massG: maxMassG,
        species: [winner],
        hasInferredData: winner.isInferred
      };
    }
  }

  // 3. Traveler (migratory | partially migratory -> single protagonist by checklists desc, scientific name asc)
  let traveler: EcologicalTravelerValue | null = null;
  if (travelerEntries.length > 0) {
    const sortedTravelers = [...travelerEntries].sort(compareStandoutTieBreaker);
    const lead = sortedTravelers[0]!;
    traveler = {
      featuredSpecies: {
        ...toEcologicalSpeciesItem(lead),
        migrationStatus: lead.migration
      },
      hasInferredFeatured: lead.isInferred
    };
  }

  // 4. Predator (strict Carnivore + Vertivore -> single protagonist by checklists desc, scientific name asc)
  let predator: EcologicalPredatorValue | null = null;
  if (predatorEntries.length > 0) {
    const sortedPredators = [...predatorEntries].sort(compareStandoutTieBreaker);
    const lead = sortedPredators[0]!;
    predator = {
      featuredSpecies: toEcologicalSpeciesItem(lead),
      hasInferredFeatured: lead.isInferred
    };
  }

  // 5. Conservation Watch (CR > EN > VU > NT, then checklists desc, then scientific name asc -> single protagonist)
  let conservationWatch: EcologicalConservationWatchValue | null = null;
  if (conservationEntries.length > 0) {
    const sortedConservation = [...conservationEntries].sort((a, b) => {
      const rankDiff =
        CONSERVATION_SEVERITY_RANK[a.normalizedCategory] -
        CONSERVATION_SEVERITY_RANK[b.normalizedCategory];
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return compareStandoutTieBreaker(a, b);
    });
    const lead = sortedConservation[0]!;
    conservationWatch = {
      featuredSpecies: lead,
      statusLabel: lead.statusLabel
    };
  }

  const coverage: EcologicalInsightsCoverage = {
    totalObservedSpecies,
    resolvedSpeciesCount,
    unresolvedSpeciesCount,
    withValidMassCount,
    withValidMigrationCount,
    withValidTrophicCount,
    withAnyTraitCount,
    withValidIucnCount,
    inferredSpeciesCount,
    lcCount,
    ddCount
  };

  const activeCategoriesCount = [
    tinyWonder,
    giant,
    traveler,
    predator,
    conservationWatch
  ].filter((cat) => cat !== null).length;

  const hasAnyInferredHighlight = Boolean(
    tinyWonder?.hasInferredData ||
      giant?.hasInferredData ||
      traveler?.hasInferredFeatured ||
      predator?.hasInferredFeatured
  );

  const hasCoverageGaps =
    unresolvedSpeciesCount > 0 ||
    withAnyTraitCount < totalObservedSpecies ||
    withValidIucnCount < totalObservedSpecies;

  const value: EcologicalInsightsValue = {
    sourceName: catalog.metadata.sourceRepository,
    sourceVersion: catalog.metadata.sourceVersion,
    taxonomy: catalog.metadata.taxonomy,
    coverage,
    tinyWonder,
    giant,
    traveler,
    predator,
    conservationWatch,
    activeCategoriesCount,
    hasAnyInferredHighlight
  };

  if (activeCategoriesCount === 0) {
    return buildMetricResult(
      'insufficient_data',
      value,
      `No standout ecological categories met criteria (${resolvedSpeciesCount}/${totalObservedSpecies} species reconciled).`,
      resolvedSpeciesCount,
      totalObservedSpecies
    );
  }

  return buildMetricResult(
    hasCoverageGaps ? 'calculable_with_caveats' : 'calculable',
    value,
    hasCoverageGaps
      ? `Reconciled ${resolvedSpeciesCount}/${totalObservedSpecies} species; Traits ${withAnyTraitCount}/${totalObservedSpecies}, IUCN ${withValidIucnCount}/${totalObservedSpecies}.`
      : null,
    resolvedSpeciesCount,
    totalObservedSpecies
  );
}
