import type {
  CanonicalFieldKey,
  Checklist,
  ChecklistInconsistency,
  DateFormatOrder,
  DateValidationIssue,
  ExportLanguage,
  FieldAvailability,
  HeaderMap,
  NormalizedObservation,
  RawParseResult,
  UploadErrorCategory,
  ValidationReport
} from '../../types/data-spec';

export class DataValidationError extends Error {
  public readonly code: string;
  public readonly errorCategory: UploadErrorCategory;
  public readonly missingRequiredFields: CanonicalFieldKey[];

  constructor(
    code: string,
    errorCategory: UploadErrorCategory,
    message: string,
    missingRequiredFields: CanonicalFieldKey[] = []
  ) {
    super(message);
    this.name = 'DataValidationError';
    this.code = code;
    this.errorCategory = errorCategory;
    this.missingRequiredFields = missingRequiredFields;
  }
}

/**
 * Normalizes a CSV column name for case-insensitive, accent-insensitive alias matching.
 */
export function cleanColumnName(col: string): string {
  if (!col) return '';
  return col
    .toString()
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Bilingual (EN/ES) eBird export header aliases mapped to canonical keys.
 */
export const COLUMN_ALIASES: Record<CanonicalFieldKey, readonly string[]> = {
  submissionId: [
    'submissionid',
    'iddeentrega',
    'iddeenvio',
    'identificadordelenvio',
    'checklistid',
    'checklist',
    'submission'
  ],
  commonName: [
    'commonname',
    'nombrecomun',
    'especie',
    'species',
    'primaryname'
  ],
  scientificName: [
    'scientificname',
    'nombrecientifico',
    'scientific',
    'latin'
  ],
  taxonomicOrder: [
    'taxonomicorder',
    'ordentaxonomico',
    'taxorder',
    'orden'
  ],
  count: [
    'count',
    'cantidad',
    'numero',
    'total',
    'howmany'
  ],
  stateProvince: [
    'stateprovince',
    'estadoprovincia',
    'estado',
    'provincia',
    'departamento',
    'subnational1code'
  ],
  county: [
    'county',
    'condado',
    'municipio',
    'partido'
  ],
  location: [
    'location',
    'ubicacion',
    'localidad',
    'sitio',
    'hotspot',
    'locality'
  ],
  locationId: [
    'locationid',
    'iddeubicacion',
    'iddelocalidad',
    'localityid'
  ],
  latitude: [
    'latitude',
    'latitud',
    'lat'
  ],
  longitude: [
    'longitude',
    'longitud',
    'lon',
    'lng'
  ],
  date: [
    'date',
    'fecha',
    'observationdate',
    'fechadeobservacion'
  ],
  time: [
    'time',
    'hora',
    'starttime',
    'horadeinicio'
  ],
  protocol: [
    'protocol',
    'protocolo'
  ],
  duration: [
    'durationmin',
    'duracionmin',
    'duration',
    'duracion'
  ],
  allObsReported: [
    'allobsreported',
    'todaslasobservaciones',
    'allobservationsreported',
    'senotificaron'
  ],
  distance: [
    'distancetraveledkm',
    'distanciarecorrida',
    'distanciarecorridakm',
    'distancekm',
    'distanciatraveled',
    'distance'
  ],
  area: [
    'areacoveredha',
    'areacubierta',
    'areacubiertaha',
    'areaha'
  ],
  observers: [
    'numberofobservers',
    'numerodeobservadores',
    'numobservers'
  ],
  mlCatalog: [
    'mlcatalognumbers',
    'macaulaylibrarycatalognumbers',
    'numerosdecatalogodeml',
    'mlcatalog',
    'medialinks'
  ],
  breedingCode: [
    'breedingcode',
    'codigodereproduccion'
  ],
  checklistComments: [
    'checklistcomments',
    'comentariosdelchecklist',
    'comentariosdelalista',
    'comments'
  ],
  observationDetails: [
    'observationdetails',
    'speciescomments',
    'detallesdelaobservacion',
    'comentariosdelaespecie'
  ],
  country: [
    'country',
    'pais',
    'countrycode',
    'codigodepais'
  ],
  family: [
    'family',
    'familia',
    'familyname',
    'nombredelafamilia',
    'taxonomicfamily'
  ]
};

const ENGLISH_HEADER_MARKERS = new Set([
  'submissionid',
  'commonname',
  'scientificname',
  'taxonomicorder',
  'count',
  'stateprovince',
  'county',
  'location',
  'locationid',
  'latitude',
  'longitude',
  'date',
  'time',
  'protocol',
  'durationmin',
  'allobsreported',
  'distancetraveledkm',
  'areacoveredha',
  'numberofobservers',
  'breedingcode',
  'checklistcomments',
  'observationdetails',
  'speciescomments',
  'mlcatalognumbers'
]);

const SPANISH_HEADER_MARKERS = new Set([
  'iddeentrega',
  'iddeenvio',
  'identificadordelenvio',
  'nombrecomun',
  'nombrecientifico',
  'ordentaxonomico',
  'cantidad',
  'numero',
  'estadoprovincia',
  'condado',
  'ubicacion',
  'localidad',
  'iddeubicacion',
  'iddelocalidad',
  'latitud',
  'longitud',
  'fecha',
  'hora',
  'protocolo',
  'duracionmin',
  'todaslasobservaciones',
  'senotificaron',
  'distanciarecorrida',
  'distanciarecorridakm',
  'areacubierta',
  'areacubiertaha',
  'numerodeobservadores',
  'codigodereproduccion',
  'comentariosdelchecklist',
  'comentariosdelalista',
  'detallesdelaobservacion',
  'comentariosdelaespecie',
  'numerosdecatalogodeml'
]);

/**
 * Identifies the export language from CSV header tokens so date format order
 * can be interpreted reliably.
 */
export function detectExportLanguage(headers: string[]): ExportLanguage {
  let enHits = 0;
  let esHits = 0;

  for (const rawHeader of headers) {
    const cleaned = cleanColumnName(rawHeader);
    if (!cleaned) continue;
    if (ENGLISH_HEADER_MARKERS.has(cleaned)) {
      enHits += 1;
    }
    if (SPANISH_HEADER_MARKERS.has(cleaned)) {
      esHits += 1;
    }
  }

  if (enHits > 0 && esHits === 0) return 'en';
  if (esHits > 0 && enHits === 0) return 'es';
  if (enHits > 0 && esHits > 0) return 'mixed';
  return 'unknown';
}

/**
 * Infers the export-wide date format order from unambiguous date rows across the file
 * and/or the identified export language.
 *
 * Rules:
 * 1. If all non-empty dates are ISO (`YYYY-MM-DD` or `YYYY/MM/DD`), returns `'ISO_YMD'`.
 * 2. If slash dates (`p1/p2/YYYY`) contain any `p1 > 12` and no `p2 > 12`, returns `'INTL_DMY'`.
 * 3. If slash dates (`p1/p2/YYYY`) contain any `p2 > 12` and no `p1 > 12`, returns `'US_MDY'`.
 * 4. If slash dates contain BOTH `p1 > 12` and `p2 > 12` in the same file, returns `'AMBIGUOUS'`.
 * 5. If all slash dates have `p1 <= 12 && p2 <= 12`, uses the identified export language:
 *    - `'en'` -> `'US_MDY'`
 *    - `'es'` -> `'INTL_DMY'`
 *    - `'mixed'` or `'unknown'` -> `'AMBIGUOUS'` (never guesses from ambiguous values alone).
 */
export function inferExportDateFormat(
  rawRows: Record<string, string>[],
  dateHeader: string | undefined,
  detectedLanguage: ExportLanguage
): DateFormatOrder {
  if (!dateHeader || rawRows.length === 0) {
    return detectedLanguage === 'es'
      ? 'INTL_DMY'
      : detectedLanguage === 'en'
        ? 'US_MDY'
        : 'ISO_YMD';
  }

  let isoCount = 0;
  let slashCount = 0;
  let firstTokenGt12 = 0;
  let secondTokenGt12 = 0;

  for (const row of rawRows) {
    const rawDate = (row[dateHeader] ?? '').trim();
    if (!rawDate) continue;

    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(rawDate)) {
      isoCount += 1;
      continue;
    }

    const slashMatch = rawDate.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (slashMatch && slashMatch[1] && slashMatch[2]) {
      slashCount += 1;
      const p1 = Number.parseInt(slashMatch[1], 10);
      const p2 = Number.parseInt(slashMatch[2], 10);
      if (p1 > 12 && p1 <= 31 && p2 >= 1 && p2 <= 12) {
        firstTokenGt12 += 1;
      } else if (p2 > 12 && p2 <= 31 && p1 >= 1 && p1 <= 12) {
        secondTokenGt12 += 1;
      }
    }
  }

  if (slashCount === 0 && isoCount > 0) {
    return 'ISO_YMD';
  }

  if (firstTokenGt12 > 0 && secondTokenGt12 > 0) {
    return 'AMBIGUOUS';
  }

  if (firstTokenGt12 > 0 && secondTokenGt12 === 0) {
    return 'INTL_DMY';
  }

  if (secondTokenGt12 > 0 && firstTokenGt12 === 0) {
    return 'US_MDY';
  }

  // All slash dates have p1 <= 12 and p2 <= 12: rely strictly on detected export language
  if (detectedLanguage === 'en') {
    return 'US_MDY';
  }
  if (detectedLanguage === 'es') {
    return 'INTL_DMY';
  }

  return slashCount > 0 ? 'AMBIGUOUS' : 'ISO_YMD';
}

export const REQUIRED_FIELDS: readonly CanonicalFieldKey[] = [
  'submissionId',
  'scientificName',
  'date'
];

/**
 * Resolves raw CSV headers into a canonical HeaderMap.
 */
export function resolveHeaderMap(headers: string[]): HeaderMap {
  const map: HeaderMap = {};
  for (const rawHeader of headers) {
    const cleaned = cleanColumnName(rawHeader);
    if (!cleaned) continue;

    for (const [key, aliases] of Object.entries(COLUMN_ALIASES) as Array<
      [CanonicalFieldKey, readonly string[]]
    >) {
      if (map[key] === undefined && aliases.includes(cleaned)) {
        map[key] = rawHeader;
        break;
      }
    }
  }
  return map;
}

/**
 * Validates raw headers before normalization.
 */
export function validateRawHeaders(raw: RawParseResult): {
  isValid: boolean;
  detectedLanguage: ExportLanguage;
  inferredDateFormat: DateFormatOrder;
  headerMap: HeaderMap;
  missingRequiredFields: CanonicalFieldKey[];
} {
  const headerMap = resolveHeaderMap(raw.headers);
  const detectedLanguage = detectExportLanguage(raw.headers);
  const inferredDateFormat = inferExportDateFormat(
    raw.rows,
    headerMap.date,
    detectedLanguage
  );
  const missingRequiredFields = REQUIRED_FIELDS.filter(
    (field) => headerMap[field] === undefined
  );

  return {
    isValid: missingRequiredFields.length === 0 && raw.rows.length > 0,
    detectedLanguage,
    inferredDateFormat,
    headerMap,
    missingRequiredFields
  };
}

/**
 * Audits field availability across reconstructed checklists and observations
 * in accordance with Data Specification v1.0.
 */
export function buildValidationReport(
  headerMap: HeaderMap,
  missingRequiredFields: CanonicalFieldKey[],
  detectedLanguage: ExportLanguage,
  inferredDateFormat: DateFormatOrder,
  observations: NormalizedObservation[],
  checklists: Map<string, Checklist>,
  inconsistencies: ChecklistInconsistency[],
  dateIssues: DateValidationIssue[]
): ValidationReport {
  const totalChecklists = checklists.size;
  const totalObs = observations.length;
  const checklistList = Array.from(checklists.values());

  const countChecklistNonEmpty = (predicate: (c: Checklist) => boolean): number =>
    checklistList.filter(predicate).length;

  const countObsNonEmpty = (predicate: (o: NormalizedObservation) => boolean): number =>
    observations.filter(predicate).length;

  const makeEntry = (
    canonicalKey: CanonicalFieldKey,
    label: string,
    unit: 'Checklist' | 'Observation',
    nonEmptyUnits: number
  ): FieldAvailability => {
    const totalUnits = unit === 'Checklist' ? totalChecklists : totalObs;
    const missingUnits = Math.max(0, totalUnits - nonEmptyUnits);
    const completenessPct =
      totalUnits > 0 ? Number(((nonEmptyUnits / totalUnits) * 100).toFixed(1)) : 0;

    return {
      canonicalKey,
      label,
      unit,
      totalUnits,
      nonEmptyUnits,
      missingUnits,
      completenessPct
    };
  };

  const fieldAudit: FieldAvailability[] = [
    makeEntry(
      'submissionId',
      'Submission ID',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.submissionId && !c.submissionId.startsWith('UNKNOWN-')))
    ),
    makeEntry(
      'date',
      'Date',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.date))
    ),
    makeEntry(
      'time',
      'Start Time',
      'Checklist',
      countChecklistNonEmpty((c) => c.startTimeMinutes !== null)
    ),
    makeEntry(
      'protocol',
      'Protocol',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.protocol))
    ),
    makeEntry(
      'duration',
      'Duration (Min)',
      'Checklist',
      countChecklistNonEmpty((c) => c.durationMinutes !== null)
    ),
    makeEntry(
      'distance',
      'Distance Traveled (km)',
      'Checklist',
      countChecklistNonEmpty((c) => c.distanceKm !== null)
    ),
    makeEntry(
      'allObsReported',
      'All Obs Reported',
      'Checklist',
      countChecklistNonEmpty((c) => c.allObsReported !== null)
    ),
    makeEntry(
      'location',
      'Location Name',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.locationName && c.locationName !== 'Unspecified Location'))
    ),
    makeEntry(
      'locationId',
      'Location ID',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.locationId && c.locationId !== 'CONFLICT'))
    ),
    makeEntry(
      'stateProvince',
      'State / Province',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.stateProvince))
    ),
    makeEntry(
      'county',
      'County',
      'Checklist',
      countChecklistNonEmpty((c) => Boolean(c.county))
    ),
    makeEntry(
      'commonName',
      'Common Name',
      'Observation',
      countObsNonEmpty((o) => Boolean(o.commonName && o.commonName !== 'Unnamed Taxon'))
    ),
    makeEntry(
      'scientificName',
      'Scientific Name',
      'Observation',
      countObsNonEmpty((o) => Boolean(o.normalizedScientificName))
    ),
    makeEntry(
      'count',
      'Count (Numeric or X)',
      'Observation',
      countObsNonEmpty((o) => o.count.kind !== 'missing')
    ),
    makeEntry(
      'taxonomicOrder',
      'Taxonomic Order',
      'Observation',
      countObsNonEmpty((o) => o.taxonomicOrder !== null)
    ),
    makeEntry(
      'mlCatalog',
      'ML Catalog Numbers',
      'Observation',
      countObsNonEmpty((o) => o.mlCatalogNumbers.length > 0)
    ),
    makeEntry(
      'breedingCode',
      'Breeding Code',
      'Observation',
      countObsNonEmpty((o) => Boolean(o.breedingCode))
    )
  ];

  const hasInvalidErrors = dateIssues.some((issue) => issue.status === 'invalid_error');

  return {
    isValid:
      missingRequiredFields.length === 0 &&
      observations.length > 0 &&
      !hasInvalidErrors,
    detectedLanguage,
    inferredDateFormat,
    headerMap,
    missingRequiredFields,
    inconsistencies,
    dateIssues,
    fieldAudit
  };
}
