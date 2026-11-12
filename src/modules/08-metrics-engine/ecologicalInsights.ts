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
  record: HuashuCompactSpeciesRecord;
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
 * Ranks species candidates by annual checklists descending, then total recorded
 * individuals descending, with deterministic alphabetical tie-breaking.
 */
function compareStandoutFrequency(
  a: Pick<
    EcologicalSpeciesItem,
    'checklistsCount' | 'quantifiedIndividualsSum' | 'commonName' | 'speciesBinomial'
  >,
  b: Pick<
    EcologicalSpeciesItem,
    'checklistsCount' | 'quantifiedIndividualsSum' | 'commonName' | 'speciesBinomial'
  >
): number {
  if (b.checklistsCount !== a.checklistsCount) {
    return b.checklistsCount - a.checklistsCount;
  }
  if (b.quantifiedIndividualsSum !== a.quantifiedIndividualsSum) {
    return b.quantifiedIndividualsSum - a.quantifiedIndividualsSum;
  }
  const commonDiff = a.commonName.localeCompare(b.commonName);
  if (commonDiff !== 0) {
    return commonDiff;
  }
  return a.speciesBinomial.localeCompare(b.speciesBinomial);
}

function toEcologicalSpeciesItem(ctx: ResolvedSpeciesContext): EcologicalSpeciesItem {
  return {
    speciesBinomial: ctx.speciesBinomial,
    resolvedScientificName: ctx.resolvedScientificName,
    ebirdId: ctx.ebirdId,
    commonName: ctx.commonName,
    checklistsCount: ctx.checklistsCount,
    quantifiedIndividualsSum: ctx.quantifiedIndividualsSum,
    isInferred: ctx.isInferred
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
  catalog: HuashuTraitsCatalog | null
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
    const ctx: ResolvedSpeciesContext = {
      speciesBinomial,
      resolvedScientificName,
      ebirdId,
      commonName: summary.commonName || resolvedScientificName,
      checklistsCount: summary.checklistsCount,
      quantifiedIndividualsSum: summary.quantifiedIndividualsSum,
      isInferred,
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

  // 1. Tiny Wonder (<= 10 g, all tied winners preserved)
  let tinyWonder: EcologicalMassExtremeValue | null = null;
  // 2. Giant (> 1,000 g / > 1 kg, all tied winners preserved)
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
        .sort(compareStandoutFrequency);
      tinyWonder = {
        massG: minMassG,
        species: minTied,
        hasInferredData: minTied.some((item) => item.isInferred)
      };
    }

    if (maxMassG > 1000) {
      const maxTied = massEntries
        .filter((entry) => entry.massG === maxMassG)
        .map(toEcologicalSpeciesItem)
        .sort(compareStandoutFrequency);
      giant = {
        massG: maxMassG,
        species: maxTied,
        hasInferredData: maxTied.some((item) => item.isInferred)
      };
    }
  }

  // 3. Traveler (migratory | partially migratory -> single protagonist by checklists desc, individuals desc)
  let traveler: EcologicalTravelerValue | null = null;
  if (travelerEntries.length > 0) {
    const sortedTravelers = [...travelerEntries].sort(compareStandoutFrequency);
    const lead = sortedTravelers[0]!;
    traveler = {
      featuredSpecies: {
        ...toEcologicalSpeciesItem(lead),
        migrationStatus: lead.migration
      },
      hasInferredFeatured: lead.isInferred
    };
  }

  // 4. Predator (strict Carnivore + Vertivore -> single protagonist by checklists desc, individuals desc)
  let predator: EcologicalPredatorValue | null = null;
  if (predatorEntries.length > 0) {
    const sortedPredators = [...predatorEntries].sort(compareStandoutFrequency);
    const lead = sortedPredators[0]!;
    predator = {
      featuredSpecies: toEcologicalSpeciesItem(lead),
      hasInferredFeatured: lead.isInferred
    };
  }

  // 5. Conservation Watch (CR > EN > VU > NT, then checklists desc, then individuals desc -> single protagonist)
  let conservationWatch: EcologicalConservationWatchValue | null = null;
  if (conservationEntries.length > 0) {
    const sortedConservation = [...conservationEntries].sort((a, b) => {
      const rankDiff =
        CONSERVATION_SEVERITY_RANK[a.normalizedCategory] -
        CONSERVATION_SEVERITY_RANK[b.normalizedCategory];
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return compareStandoutFrequency(a, b);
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
