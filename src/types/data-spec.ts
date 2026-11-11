/**
 * eBird Wrapped — Data Specification v1.0 Types (Milestone 1)
 *
 * Strictly enforces:
 * - Submission ID identifies a checklist.
 * - CSV rows represent individual taxon observations.
 * - Count = 'X' means presence without known numeric quantity (never 0 or 1).
 * - Missing values are never treated as 0.
 * - Taxa are not automatically treated as species without taxonomic validation.
 * - Original scientific and common names from the export are always preserved separately from normalized taxonomic identities.
 * - Taxonomy source, version, resolution status, and evidence-backed confidence are recorded.
 * - Intra-checklist discrepancies and ambiguous date formats produce explicit warnings and never silently pick arbitrary values.
 */

export type ExportFileFormat = 'zip' | 'csv';

export type UploadErrorCategory =
  | 'empty_file'
  | 'file_too_large'
  | 'unsupported_format'
  | 'invalid_zip'
  | 'missing_columns'
  | 'parse_error';

export type ExportLanguage = 'en' | 'es' | 'mixed' | 'unknown';

export type DateFormatOrder =
  | 'ISO_YMD'    // YYYY-MM-DD or YYYY/MM/DD
  | 'US_MDY'     // MM/DD/YYYY (established via EN language or unambiguous >12 second token)
  | 'INTL_DMY'   // DD/MM/YYYY (established via ES language or unambiguous >12 first token)
  | 'AMBIGUOUS'; // Slash dates where order cannot be reliably established

export type DateParseStatus =
  | 'valid'
  | 'ambiguous_warning'
  | 'invalid_error';

export interface DateValidationIssue {
  rowId: number;
  submissionId: string;
  rawDate: string;
  status: 'ambiguous_warning' | 'invalid_error';
  message: string;
}

export interface ImportResult {
  fileName: string;
  format: ExportFileFormat;
  sizeBytes: number;
}

/**
 * Raw imported CSV payload (Module 02 output).
 * Kept strictly separate from normalized domain models.
 */
export interface RawParseResult {
  sourceFileName: string;
  csvFileName: string;
  headers: string[];
  rows: Record<string, string>[];
}

export type CanonicalFieldKey =
  | 'submissionId'
  | 'commonName'
  | 'scientificName'
  | 'taxonomicOrder'
  | 'count'
  | 'stateProvince'
  | 'county'
  | 'location'
  | 'locationId'
  | 'latitude'
  | 'longitude'
  | 'date'
  | 'time'
  | 'protocol'
  | 'duration'
  | 'allObsReported'
  | 'distance'
  | 'area'
  | 'observers'
  | 'mlCatalog'
  | 'breedingCode'
  | 'checklistComments'
  | 'observationDetails'
  | 'country'
  | 'family';

export type HeaderMap = Partial<Record<CanonicalFieldKey, string>>;

export interface FieldAvailability {
  canonicalKey: CanonicalFieldKey;
  label: string;
  unit: 'Checklist' | 'Observation';
  totalUnits: number;
  nonEmptyUnits: number;
  missingUnits: number;
  completenessPct: number;
}

export type ChecklistConflictField =
  | 'date'
  | 'timeRaw'
  | 'locationId'
  | 'protocol'
  | 'durationMinutes'
  | 'distanceKm'
  | 'allObsReported';

export interface ChecklistConflictObservation {
  rowId: number;
  value: string;
}

export interface ChecklistInconsistency {
  submissionId: string;
  field: ChecklistConflictField;
  observedValues: ChecklistConflictObservation[];
  warningMessage: string;
}

export interface ValidationReport {
  isValid: boolean;
  detectedLanguage: ExportLanguage;
  inferredDateFormat: DateFormatOrder;
  headerMap: HeaderMap;
  missingRequiredFields: CanonicalFieldKey[];
  inconsistencies: ChecklistInconsistency[];
  dateIssues: DateValidationIssue[];
  fieldAudit: FieldAvailability[];
}

/**
 * Discriminated union for Count.
 * - numeric: explicit non-negative integer count
 * - presence_x: Count = 'X' (observed, unquantified — never 0 or 1)
 * - missing: blank or unparseable (never 0)
 */
export type CountValue =
  | { readonly kind: 'numeric'; readonly value: number }
  | { readonly kind: 'presence_x' }
  | { readonly kind: 'missing' };

/**
 * Taxonomic classification of an observed Scientific Name.
 * Only validated 'species' and 'subspecies' resolve to a countable speciesBinomial.
 */
export type TaxonCategory =
  | 'species'           // Validated species (e.g., "Zonotrichia capensis")
  | 'subspecies'        // Subspecies or group (e.g., "Zonotrichia capensis australis")
  | 'spuh'              // Genus/unidentified (e.g., "Larus sp.", "Anas sp.")
  | 'slash'             // Species pair/group (e.g., "Empidonax alnorum/traillii")
  | 'hybrid'            // Hybrid (e.g., "Anas platyrhynchos x rubripes")
  | 'domestic'          // Domestic form (e.g., "Columba livia (Domestic type)")
  | 'higher_taxon'      // Single-word family/order/genus entry
  | 'unverified';       // Unresolved or unsupported identification

export type TaxonResolutionStatus =
  | 'resolved_lookup'   // Matched directly against authoritative eBird/Clements lookup
  | 'resolved_rule'     // Resolved via taxonomic structure + supporting ornithological evidence
  | 'unresolved';       // Insufficient evidence to establish reliable taxonomic identity

export type TaxonResolutionConfidence = 'high' | 'medium' | 'low';

export interface TaxonomyMetadata {
  source: string;
  version: string;
}

export interface ResolvedTaxon {
  scientificNameRaw: string;        // Exact original scientific name from export (never overwritten)
  commonNameRaw: string;            // Exact original common name from export (never overwritten)
  normalizedScientificName: string; // Canonical whitespace/format-normalized taxon string
  speciesBinomial: string | null;   // Validated parent species concept (null if non-species or unresolved)
  commonName: string;               // Display common name
  category: TaxonCategory;
  isCountableSpecies: boolean;
  genus: string | null;
  family: string | null;
  taxonomicOrder: number | null;
  resolutionStatus: TaxonResolutionStatus;
  resolutionConfidence: TaxonResolutionConfidence;
  supportingEvidence: string[];
  taxonomySource: string;
  taxonomyVersion: string;
}

export type CanonicalProtocolType =
  | 'Traveling'
  | 'Stationary'
  | 'Incidental'
  | 'Historical'
  | 'Other';

/**
 * Normalized individual CSV observation row.
 * Privacy rule: Exact coordinates and personal comments are stripped during normalization
 * so they can never leak to UI, share cards, or analytics.
 */
export interface NormalizedObservation {
  rowId: number;
  submissionId: string;
  commonNameRaw: string;            // Exact original common name from export
  commonName: string;
  scientificNameRaw: string;        // Exact original scientific name from export
  normalizedScientificName: string; // Canonical normalized scientific name
  taxonomicOrder: number | null;
  count: CountValue;
  countRaw: string;
  stateProvince: string | null;
  countryCode: string | null;
  countryName: string | null;
  county: string | null;
  locationName: string;
  locationId: string;
  dateRaw: string;
  date: string;                    // Normalized YYYY-MM-DD (or empty if ambiguous/invalid)
  dateParseStatus: DateParseStatus;
  year: number | null;
  month: number | null;            // 1..12
  timeRaw: string | null;
  startTimeMinutes: number | null; // Minutes since 00:00 (0..1439), null if missing
  protocolRaw: string | null;
  protocol: CanonicalProtocolType | null;
  durationMinutes: number | null;  // Strictly null when missing (never 0)
  distanceKm: number | null;       // Strictly null when missing (never 0)
  areaHa: number | null;           // Strictly null when missing (never 0)
  allObsReported: boolean | null;  // true ('1'/'Y'/'yes'), false ('0'/'N'/'no'), null if missing
  observersCount: number | null;
  mlCatalogNumbers: string[];
  breedingCode: string | null;
  familyRaw: string | null;
}

/**
 * Reconstructed eBird Checklist identified uniquely by Submission ID.
 * If rows within the same Submission ID contain conflicting checklist-level metadata,
 * `hasMetadataConflict` is set to true, `conflictingFields` preserves every observed
 * (rowId, value) pair for diagnosis, and the conflicted field is nullified rather than
 * silently picking an arbitrary value.
 */
export interface Checklist {
  submissionId: string;
  date: string;
  year: number | null;
  month: number | null;
  timeRaw: string | null;
  startTimeMinutes: number | null;
  protocolRaw: string | null;
  protocol: CanonicalProtocolType | null;
  durationMinutes: number | null;
  distanceKm: number | null;
  areaHa: number | null;
  allObsReported: boolean | null;
  observersCount: number | null;
  locationId: string;
  locationName: string;
  stateProvince: string | null;
  countryCode: string | null;
  countryName: string | null;
  county: string | null;
  observationRowIds: number[];
  uniqueNormalizedTaxa: Set<string>;
  uniqueSpeciesBinomials: Set<string>;
  hasMedia: boolean;
  hasMetadataConflict: boolean;
  conflictingFields: Partial<
    Record<ChecklistConflictField, ChecklistConflictObservation[]>
  >;
}

export type YearCoverageStatus =
  | 'complete'
  | 'partial_current_year'
  | 'partial_historical_year';
