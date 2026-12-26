import { parseCsvString, parseCsvStringSync } from './02-zip-csv-parser/zipCsvParser';
import {
  buildValidationReport,
  DataValidationError,
  validateRawHeaders
} from './03-data-validator/dataValidator';
import { normalizeRows } from './04-data-normalizer/dataNormalizer';
import { buildChecklists } from './05-checklist-engine/checklistEngine';
import {
  sliceDatasetByYear,
  summarizeTaxaObservations,
  type TaxonObservationSummary,
  type YearDatasetSlice
} from './06-observation-engine/observationEngine';
import {
  buildTaxonCatalog,
  TAXONOMY_METADATA,
  TAXONOMY_V2026_METADATA,
  type TaxonomyResolutionCatalogContext
} from './07-taxonomy-resolver/taxonomyResolver';
import { getCachedTaxonomySpeciesPayload } from './07-taxonomy-resolver/taxonomyCatalogLoader';
import type {
  Checklist,
  NormalizedObservation,
  ResolvedTaxon,
  TaxonomyMetadata,
  ValidationReport
} from '../types/data-spec';

/**
 * Pure data structure representing a processed eBird export.
 * Contains zero function closures or DOM nodes so it can be transferred
 * seamlessly across Web Worker boundaries via structuredClone / postMessage.
 */
export interface ProcessedDataset {
  sourceFileName: string;
  csvFileName: string;
  taxonomyMetadata: TaxonomyMetadata;
  validationReport: ValidationReport;
  observations: NormalizedObservation[];
  checklistsMap: Map<string, Checklist>;
  taxonCatalog: Map<string, ResolvedTaxon>;
  allTimeTaxaSummariesMap: Map<string, TaxonObservationSummary>;
  allTimeSpeciesSummariesMap: Map<string, TaxonObservationSummary>;
  activeDatesSorted: string[];
  availableYearsDesc: number[];
  defaultTargetYear: number;
}

/**
 * Pure helper to obtain a target year slice from a ProcessedDataset.
 * Defaults to `dataset.defaultTargetYear` (most recent active year).
 */
export function getDatasetYearSlice(
  dataset: ProcessedDataset,
  requestedYear?: number,
  referenceYear = new Date().getFullYear()
): YearDatasetSlice {
  return sliceDatasetByYear(
    dataset.observations,
    dataset.checklistsMap,
    dataset.taxonCatalog,
    dataset.availableYearsDesc,
    requestedYear,
    referenceYear
  );
}

function resolveDatasetTaxonomyMetadata(
  catalogContext?: TaxonomyResolutionCatalogContext
): TaxonomyMetadata {
  const hasV2026Catalog =
    catalogContext && 'speciesPayload' in catalogContext
      ? Boolean(catalogContext.speciesPayload?.taxa)
      : Boolean(getCachedTaxonomySpeciesPayload()?.taxa);
  return hasV2026Catalog ? TAXONOMY_V2026_METADATA : TAXONOMY_METADATA;
}

/**
 * Rebuilds taxonomy-derived structures (`taxonCatalog`, `checklistsMap`,
 * `allTimeTaxaSummariesMap`, `allTimeSpeciesSummariesMap`, and `taxonomyMetadata`)
 * on an already-normalized dataset. Used when canonical v2026 taxonomy catalogs
 * finish loading after an initial fallback pass.
 */
export function rehydrateDatasetTaxonomy(
  dataset: ProcessedDataset,
  catalogContext?: TaxonomyResolutionCatalogContext
): ProcessedDataset {
  const taxonCatalog = buildTaxonCatalog(dataset.observations, catalogContext);
  const { checklistsMap, activeDatesSorted, availableYearsDesc } =
    buildChecklists(dataset.observations, taxonCatalog);
  const allTimeTaxaSummariesMap = summarizeTaxaObservations(
    dataset.observations,
    taxonCatalog,
    'taxon'
  );
  const allTimeSpeciesSummariesMap = summarizeTaxaObservations(
    dataset.observations,
    taxonCatalog,
    'species'
  );

  return {
    ...dataset,
    taxonomyMetadata: resolveDatasetTaxonomyMetadata(catalogContext),
    checklistsMap,
    taxonCatalog,
    allTimeTaxaSummariesMap,
    allTimeSpeciesSummariesMap,
    activeDatesSorted,
    availableYearsDesc,
    defaultTargetYear: availableYearsDesc[0] ?? dataset.defaultTargetYear
  };
}

/**
 * Core transformation pipeline from RawParseResult into ProcessedDataset.
 */
function processParsedRawResult(
  raw: ReturnType<typeof parseCsvStringSync>,
  sourceFileName: string,
  csvFileName: string,
  catalogContext?: TaxonomyResolutionCatalogContext
): ProcessedDataset {
  const {
    headerMap,
    detectedLanguage,
    inferredDateFormat,
    missingRequiredFields
  } = validateRawHeaders(raw);

  if (missingRequiredFields.length > 0) {
    throw new DataValidationError(
      'MISSING_REQUIRED_COLUMNS',
      'missing_columns',
      `Missing required eBird export columns: ${missingRequiredFields.join(', ')}`,
      missingRequiredFields
    );
  }

  const { observations, dateIssues } = normalizeRows(
    raw.rows,
    headerMap,
    inferredDateFormat
  );
  const taxonCatalog = buildTaxonCatalog(observations, catalogContext);
  const { checklistsMap, inconsistencies, activeDatesSorted, availableYearsDesc } =
    buildChecklists(observations, taxonCatalog);

  const validationReport = buildValidationReport(
    headerMap,
    missingRequiredFields,
    detectedLanguage,
    inferredDateFormat,
    observations,
    checklistsMap,
    inconsistencies,
    dateIssues
  );

  const allTimeTaxaSummariesMap = summarizeTaxaObservations(
    observations,
    taxonCatalog,
    'taxon'
  );
  const allTimeSpeciesSummariesMap = summarizeTaxaObservations(
    observations,
    taxonCatalog,
    'species'
  );

  const defaultTargetYear = availableYearsDesc[0] ?? new Date().getFullYear();

  return {
    sourceFileName,
    csvFileName,
    taxonomyMetadata: resolveDatasetTaxonomyMetadata(catalogContext),
    validationReport,
    observations,
    checklistsMap,
    taxonCatalog,
    allTimeTaxaSummariesMap,
    allTimeSpeciesSummariesMap,
    activeDatesSorted,
    availableYearsDesc,
    defaultTargetYear
  };
}

/**
 * Orchestrates Modules 02 through 07 from raw CSV text into a validated,
 * normalized, checklist-reconstructed, and taxonomically resolved dataset.
 * Synchronous variant using parseCsvStringSync (e.g. for testing environments).
 */
export function processCsvDataset(
  csvText: string,
  sourceFileName = 'MyEBirdData.csv',
  csvFileName = sourceFileName,
  catalogContext?: TaxonomyResolutionCatalogContext
): ProcessedDataset {
  const raw = parseCsvStringSync(csvText, sourceFileName, csvFileName);
  return processParsedRawResult(raw, sourceFileName, csvFileName, catalogContext);
}

/**
 * Orchestrates Modules 02 through 07 asynchronously with dynamic PapaParse resolution.
 * Used during runtime browser file ingestion.
 */
export async function processCsvDatasetAsync(
  csvText: string,
  sourceFileName = 'MyEBirdData.csv',
  csvFileName = sourceFileName,
  catalogContext?: TaxonomyResolutionCatalogContext
): Promise<ProcessedDataset> {
  const raw = await parseCsvString(csvText, sourceFileName, csvFileName);
  return processParsedRawResult(raw, sourceFileName, csvFileName, catalogContext);
}
