import type {
  CanonicalFieldKey,
  CanonicalProtocolType,
  CountValue,
  DateFormatOrder,
  DateParseStatus,
  DateValidationIssue,
  HeaderMap,
  NormalizedObservation
} from '../../types/data-spec';

export const COUNTRY_NAMES_EN: Record<string, string> = {
  AR: 'Argentina',
  AU: 'Australia',
  BO: 'Bolivia',
  BR: 'Brazil',
  CA: 'Canada',
  CL: 'Chile',
  CO: 'Colombia',
  CR: 'Costa Rica',
  CU: 'Cuba',
  DE: 'Germany',
  DO: 'Dominican Republic',
  EC: 'Ecuador',
  ES: 'Spain',
  FR: 'France',
  GB: 'United Kingdom',
  GT: 'Guatemala',
  HN: 'Honduras',
  IN: 'India',
  IT: 'Italy',
  JP: 'Japan',
  KE: 'Kenya',
  MX: 'Mexico',
  NI: 'Nicaragua',
  NZ: 'New Zealand',
  PA: 'Panama',
  PE: 'Peru',
  PT: 'Portugal',
  PY: 'Paraguay',
  SV: 'El Salvador',
  US: 'United States',
  UY: 'Uruguay',
  VE: 'Venezuela',
  ZA: 'South Africa'
};

/**
 * Normalizes a scientific name string while preserving taxonomic tokens:
 * collapses internal multiple spaces and trims leading/trailing whitespace.
 */
export function normalizeScientificNameString(rawScientificName: string): string {
  if (!rawScientificName) return '';
  return rawScientificName
    .toString()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Parses an eBird Count value according to Data Specification v1.0:
 * - 'X' or 'x' -> { kind: 'presence_x' } (NEVER 0 or 1)
 * - Empty or invalid -> { kind: 'missing' } (NEVER 0)
 * - Valid non-negative integer -> { kind: 'numeric', value }
 */
export function parseCountValue(rawCount: string): CountValue {
  const trimmed = (rawCount ?? '').toString().trim();
  if (!trimmed) {
    return { kind: 'missing' };
  }

  if (trimmed.toUpperCase() === 'X') {
    return { kind: 'presence_x' };
  }

  // Handle comma-formatted integers like "1,200"
  const normalizedNum = trimmed.replace(/,/g, '');
  if (!/^\d+$/.test(normalizedNum)) {
    return { kind: 'missing' };
  }

  const parsed = Number.parseInt(normalizedNum, 10);
  if (Number.isNaN(parsed) || parsed < 0) {
    return { kind: 'missing' };
  }

  return { kind: 'numeric', value: parsed };
}

/**
 * Parses positive numeric effort fields (Duration, Distance, Area, Observers).
 * Rule: Missing or blank values must return null, NEVER 0.
 */
export function parseOptionalPositiveNumber(rawVal: string): number | null {
  const trimmed = (rawVal ?? '').toString().trim();
  if (!trimmed) return null;

  const num = Number.parseFloat(trimmed.replace(/,/g, ''));
  if (Number.isNaN(num) || num <= 0) {
    return null;
  }

  return num;
}

/**
 * Parses Taxonomic Order integer (returns null when missing).
 */
export function parseOptionalInt(rawVal: string): number | null {
  const trimmed = (rawVal ?? '').toString().trim();
  if (!trimmed) return null;

  const num = Number.parseInt(trimmed, 10);
  return Number.isNaN(num) ? null : num;
}

/**
 * Parses eBird "All Obs Reported" flag ('1', 'Y', 'yes', 'true', 'sí', 'si' -> true; '0', 'N', 'no', 'false' -> false; '' -> null).
 */
export function parseAllObsReported(rawVal: string): boolean | null {
  const trimmed = (rawVal ?? '').toString().trim().toLowerCase();
  if (!trimmed) return null;
  if (
    trimmed === '1' ||
    trimmed === 'y' ||
    trimmed === 'yes' ||
    trimmed === 'true' ||
    trimmed === 'si' ||
    trimmed === 'sí'
  ) {
    return true;
  }
  if (trimmed === '0' || trimmed === 'n' || trimmed === 'no' || trimmed === 'false') {
    return false;
  }
  return null;
}

/**
 * Normalizes bilingual EN/ES protocol strings into canonical protocol types.
 */
export function normalizeProtocol(rawProtocol: string): CanonicalProtocolType | null {
  const trimmed = (rawProtocol ?? '').toString().trim();
  if (!trimmed) return null;

  const lower = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (
    lower.includes('traveling') ||
    lower.includes('travelling') ||
    lower.includes('desplazamiento') ||
    lower.includes('recorrido')
  ) {
    return 'Traveling';
  }
  if (lower.includes('stationary') || lower.includes('estacionario')) {
    return 'Stationary';
  }
  if (lower.includes('incidental') || lower.includes('casual')) {
    return 'Incidental';
  }
  if (lower.includes('historical') || lower.includes('historico')) {
    return 'Historical';
  }

  return 'Other';
}

/**
 * Parses eBird Time string into minutes since midnight (0..1439).
 * Supports "07:15 AM", "06:30 PM", "14:45", "7:05".
 * Returns null if missing or invalid.
 */
export function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const clean = timeStr.trim().toUpperCase();
  if (!clean) return null;

  const isPM = clean.includes('PM') || clean.includes('P.M.');
  const isAM = clean.includes('AM') || clean.includes('A.M.');

  const match = clean.match(/(\d{1,2}):(\d{2})/);
  if (!match || !match[1] || !match[2]) return null;

  let hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);

  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;

  if (hours < 0 || hours > 23) return null;
  return hours * 60 + minutes;
}

/**
 * Validates calendar month/day bounds (including leap year check for February).
 */
function isValidMonthDay(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

/**
 * Normalizes eBird dates into ISO YYYY-MM-DD, year, and month (1..12) using
 * the export-level `inferredDateFormat`.
 *
 * Strict rule:
 * - Never infer date order from a single ambiguous slash date alone.
 * - If `inferredDateFormat === 'AMBIGUOUS'` and a slash date has `p1 <= 12 && p2 <= 12 && p1 !== p2`,
 *   returns `dateParseStatus: 'ambiguous_warning'` with `date: ''`, `year: null`, `month: null`.
 * - If a date does not conform to a valid calendar date under the inferred format,
 *   returns `dateParseStatus: 'invalid_error'`.
 */
export function parseObservationDate(
  rawDate: string,
  inferredDateFormat: DateFormatOrder = 'ISO_YMD'
): {
  date: string;
  year: number | null;
  month: number | null;
  dateParseStatus: DateParseStatus;
  issueMessage?: string;
} {
  const trimmed = (rawDate ?? '').toString().trim();
  if (!trimmed) {
    return {
      date: '',
      year: null,
      month: null,
      dateParseStatus: 'invalid_error',
      issueMessage: 'Missing observation date.'
    };
  }

  // Standard ISO YYYY-MM-DD or YYYY/MM/DD is always unambiguous
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch && isoMatch[1] && isoMatch[2] && isoMatch[3]) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10);
    const day = Number.parseInt(isoMatch[3], 10);
    if (isValidMonthDay(year, month, day)) {
      const normalized = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { date: normalized, year, month, dateParseStatus: 'valid' };
    }
    return {
      date: '',
      year: null,
      month: null,
      dateParseStatus: 'invalid_error',
      issueMessage: `Invalid ISO calendar date "${trimmed}".`
    };
  }

  // Slash or hyphen date: p1/p2/YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (slashMatch && slashMatch[1] && slashMatch[2] && slashMatch[3]) {
    const p1 = Number.parseInt(slashMatch[1], 10);
    const p2 = Number.parseInt(slashMatch[2], 10);
    const year = Number.parseInt(slashMatch[3], 10);

    // If p1 === p2 (e.g. 05/05/2024), month and day are identical regardless of DMY vs MDY
    if (p1 === p2 && isValidMonthDay(year, p1, p2)) {
      const normalized = `${String(year).padStart(4, '0')}-${String(p1).padStart(2, '0')}-${String(p2).padStart(2, '0')}`;
      return { date: normalized, year, month: p1, dateParseStatus: 'valid' };
    }

    if (inferredDateFormat === 'AMBIGUOUS') {
      return {
        date: '',
        year: null,
        month: null,
        dateParseStatus: 'ambiguous_warning',
        issueMessage: `Ambiguous date "${trimmed}": export date order (MM/DD/YYYY vs DD/MM/YYYY) could not be reliably determined from export language or unambiguous sibling dates.`
      };
    }

    if (inferredDateFormat === 'INTL_DMY') {
      const day = p1;
      const month = p2;
      if (isValidMonthDay(year, month, day)) {
        const normalized = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return { date: normalized, year, month, dateParseStatus: 'valid' };
      }
      return {
        date: '',
        year: null,
        month: null,
        dateParseStatus: 'invalid_error',
        issueMessage: `Date "${trimmed}" is invalid for inferred DD/MM/YYYY format.`
      };
    }

    if (inferredDateFormat === 'US_MDY') {
      const month = p1;
      const day = p2;
      if (isValidMonthDay(year, month, day)) {
        const normalized = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return { date: normalized, year, month, dateParseStatus: 'valid' };
      }
      return {
        date: '',
        year: null,
        month: null,
        dateParseStatus: 'invalid_error',
        issueMessage: `Date "${trimmed}" is invalid for inferred MM/DD/YYYY format.`
      };
    }
  }

  return {
    date: '',
    year: null,
    month: null,
    dateParseStatus: 'invalid_error',
    issueMessage: `Unrecognized date format "${trimmed}".`
  };
}

/**
 * Resolves ISO country code and English name from explicit country column or State/Province prefix (e.g., 'AR-B' -> 'AR').
 */
export function resolveCountryFromFields(
  countryValue: string,
  stateProvinceValue: string
): { countryCode: string | null; countryName: string | null } {
  const rawCountry = (countryValue ?? '').trim();
  const rawState = (stateProvinceValue ?? '').trim();

  if (rawCountry.length === 2) {
    const code = rawCountry.toUpperCase();
    return {
      countryCode: code,
      countryName: COUNTRY_NAMES_EN[code] ?? code
    };
  }

  if (rawState.includes('-')) {
    const prefix = rawState.split('-')[0]?.trim().toUpperCase() ?? '';
    if (prefix.length === 2) {
      return {
        countryCode: prefix,
        countryName: COUNTRY_NAMES_EN[prefix] ?? prefix
      };
    }
  }

  if (rawCountry) {
    return {
      countryCode: null,
      countryName: rawCountry
    };
  }

  return { countryCode: null, countryName: null };
}

/**
 * Splits Macaulay Library catalog numbers string into individual tokens.
 */
export function parseMlCatalogNumbers(rawMl: string): string[] {
  const trimmed = (rawMl ?? '').toString().trim();
  if (!trimmed) return [];
  return trimmed
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

/**
 * Normalizes all raw CSV rows into privacy-safe NormalizedObservation records.
 * Preserves exact raw scientificNameRaw and commonNameRaw separately from normalized fields.
 * Coordinates (latitude, longitude) and personal comments (checklistComments, observationDetails)
 * are intentionally dropped here so they never enter downstream state.
 */
export function normalizeRows(
  rawRows: Record<string, string>[],
  headerMap: HeaderMap,
  inferredDateFormat: DateFormatOrder = 'ISO_YMD'
): {
  observations: NormalizedObservation[];
  dateIssues: DateValidationIssue[];
} {
  const dateIssues: DateValidationIssue[] = [];

  const observations = rawRows.map((row, idx) => {
    const rowId = idx + 1;
    const getFieldRaw = (key: CanonicalFieldKey): string => {
      const colName = headerMap[key];
      if (!colName) return '';
      const val = row[colName];
      return val !== undefined && val !== null ? val.toString() : '';
    };
    const getField = (key: CanonicalFieldKey): string => getFieldRaw(key).trim();

    const submissionId = getField('submissionId') || `UNKNOWN-CHKLST-${rowId}`;
    const commonNameRaw = getFieldRaw('commonName');
    const commonName = commonNameRaw.trim() || 'Unnamed Taxon';
    const scientificNameRaw = getFieldRaw('scientificName');
    const normalizedScientificName = normalizeScientificNameString(scientificNameRaw);
    const taxonomicOrder = parseOptionalInt(getField('taxonomicOrder'));
    const countRaw = getField('count');
    const count = parseCountValue(countRaw);

    const stateProvinceRaw = getField('stateProvince');
    const stateProvince = stateProvinceRaw || null;
    const countyRaw = getField('county');
    const county = countyRaw || null;
    const { countryCode, countryName } = resolveCountryFromFields(
      getField('country'),
      stateProvinceRaw
    );

    const locationName = getField('location') || 'Unspecified Location';
    const locationId = getField('locationId') || locationName;

    const dateRaw = getFieldRaw('date');
    const { date, year, month, dateParseStatus, issueMessage } = parseObservationDate(
      dateRaw,
      inferredDateFormat
    );

    if (dateParseStatus !== 'valid') {
      dateIssues.push({
        rowId,
        submissionId,
        rawDate: dateRaw.trim(),
        status: dateParseStatus,
        message: issueMessage ?? `Date issue on row ${rowId}.`
      });
    }

    const timeRawStr = getField('time');
    const timeRaw = timeRawStr || null;
    const startTimeMinutes = timeRaw ? parseTimeToMinutes(timeRaw) : null;

    const protocolRawStr = getField('protocol');
    const protocolRaw = protocolRawStr || null;
    const protocol = protocolRawStr ? normalizeProtocol(protocolRawStr) : null;
    const durationMinutes = parseOptionalPositiveNumber(getField('duration'));
    const distanceKm = parseOptionalPositiveNumber(getField('distance'));
    const areaHa = parseOptionalPositiveNumber(getField('area'));
    const allObsReported = parseAllObsReported(getField('allObsReported'));
    const observersCount = parseOptionalPositiveNumber(getField('observers'));

    const mlCatalogNumbers = parseMlCatalogNumbers(getField('mlCatalog'));
    const breedingCodeRaw = getField('breedingCode');
    const breedingCode = breedingCodeRaw || null;
    const familyRawStr = getField('family');
    const familyRaw = familyRawStr || null;

    return {
      rowId,
      submissionId,
      commonNameRaw,
      commonName,
      scientificNameRaw,
      normalizedScientificName,
      taxonomicOrder,
      count,
      countRaw,
      stateProvince,
      countryCode,
      countryName,
      county,
      locationName,
      locationId,
      dateRaw,
      date,
      dateParseStatus,
      year,
      month,
      timeRaw,
      startTimeMinutes,
      protocolRaw,
      protocol,
      durationMinutes,
      distanceKm,
      areaHa,
      allObsReported,
      observersCount,
      mlCatalogNumbers,
      breedingCode,
      familyRaw
    };
  });

  return { observations, dateIssues };
}
