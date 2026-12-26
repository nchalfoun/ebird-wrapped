import type { SupportedLocale } from './types';

export const DEFAULT_LOCALE: SupportedLocale = 'en';

export function resolveIntlLocale(locale: SupportedLocale = DEFAULT_LOCALE): string {
  return locale === 'es-419' ? 'es-419' : 'en-US';
}

const regionDisplayNamesCache = new Map<string, Intl.DisplayNames | null>();

function getRegionDisplayNames(
  locale: SupportedLocale
): Intl.DisplayNames | null {
  const intlLocale = resolveIntlLocale(locale);
  if (regionDisplayNamesCache.has(intlLocale)) {
    return regionDisplayNamesCache.get(intlLocale) ?? null;
  }
  try {
    const displayNames = new Intl.DisplayNames([intlLocale], {
      type: 'region'
    });
    regionDisplayNamesCache.set(intlLocale, displayNames);
    return displayNames;
  } catch {
    regionDisplayNamesCache.set(intlLocale, null);
    return null;
  }
}

/**
 * Resolves a localized country name from a 2-letter ISO 3166-1 alpha-2 country
 * code using the standard `Intl.DisplayNames` API for the active UI locale.
 *
 * Falls back cleanly to `fallbackName` when the code is absent, invalid, or
 * unrecognized by the runtime's Intl database.
 */
export function formatCountryName(
  countryCode?: string | null,
  fallbackName?: string | null,
  locale: SupportedLocale = DEFAULT_LOCALE
): string | null {
  const trimmedFallback = fallbackName?.trim() || null;
  const cleanCode = countryCode?.trim().toUpperCase() || '';

  if (/^[A-Z]{2}$/.test(cleanCode)) {
    const displayNames = getRegionDisplayNames(locale);
    if (displayNames) {
      try {
        const resolved = displayNames.of(cleanCode);
        if (resolved && resolved.trim().length > 0 && resolved !== cleanCode) {
          return resolved.trim();
        }
      } catch {
        // Fall back to canonical name below
      }
    }
  }

  return trimmedFallback;
}

/**
 * Formats a numeric value according to the specified locale.
 * Uses standard Intl.NumberFormat with en-US / es-419 calibration.
 */
export function formatNumber(
  value: number,
  locale: SupportedLocale = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions
): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return new Intl.NumberFormat(resolveIntlLocale(locale), options).format(value);
}

/**
 * Formats a percentage value (0 to 100) with localized decimal separators.
 */
export function formatPercent(
  value: number,
  locale: SupportedLocale = DEFAULT_LOCALE,
  decimals = 1
): string {
  if (!Number.isFinite(value)) {
    return '0%';
  }
  const formatted = new Intl.NumberFormat(resolveIntlLocale(locale), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
  return `${formatted}%`;
}

/**
 * Returns the localized full or short month name for month index 1..12.
 */
export function formatMonthName(
  monthNumber: number,
  locale: SupportedLocale = DEFAULT_LOCALE,
  style: 'long' | 'short' = 'long'
): string {
  if (!Number.isFinite(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    return '';
  }
  const date = new Date(2026, monthNumber - 1, 15);
  const raw = new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    month: style
  }).format(date);

  // In Spanish, months in prose are lowercase (enero, febrero).
  // Capitalize the first letter for standalone display/charts.
  if (locale === 'es-419' && raw.length > 0) {
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return raw;
}

/**
 * Lightweight pluralization helper returning the singular form when count === 1
 * and plural otherwise, compatible with English and Spanish grammatical counting.
 */
export function formatPlural(
  count: number,
  singular: string,
  plural: string
): string {
  return Math.abs(count) === 1 ? singular : plural;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Substitutes plain text tokens (such as `{year}` or `{count}`) in a localized
 * template string without HTML escaping.
 */
export function formatTemplate(
  template: string,
  replacements: Readonly<Record<string, string | number>>
): string {
  let result = template;
  for (const [token, val] of Object.entries(replacements)) {
    result = result.split(`{${token}}`).join(String(val));
  }
  return result;
}

/**
 * Escapes a localized template string first, then substitutes pre-escaped or
 * trusted HTML token replacements (such as links or inline <code> tags).
 */
export function formatHtmlTemplate(
  template: string,
  replacements: Readonly<Record<string, string>>
): string {
  let result = escapeHtml(template);
  for (const [token, htmlValue] of Object.entries(replacements)) {
    result = result.split(`{${token}}`).join(htmlValue);
  }
  return result;
}

/**
 * Formats a month range (e.g., "May to October" / "Mayo a Octubre").
 */
export function formatMonthRange(
  startMonth: number | null,
  endMonth: number | null,
  locale: SupportedLocale = DEFAULT_LOCALE
): string {
  if (startMonth === null || endMonth === null) {
    return locale === 'es-419' ? 'A lo largo del año' : 'Throughout the year';
  }
  const s = formatMonthName(startMonth, locale);
  const e = formatMonthName(endMonth, locale);
  if (startMonth === endMonth) {
    return s;
  }
  const connector = locale === 'es-419' ? 'a' : 'to';
  return `${s} ${connector} ${e}`;
}

/**
 * Formats a localized single date or date range.
 */
export function formatDateRange(
  startMonth: number | null,
  startDay: number | null,
  endMonth: number | null,
  endDay: number | null,
  locale: SupportedLocale = DEFAULT_LOCALE
): string {
  if (startMonth === null || endMonth === null) {
    return locale === 'es-419' ? 'A lo largo del año' : 'Throughout the year';
  }

  const formatSingle = (m: number, d: number | null): string => {
    const monthName = formatMonthName(m, locale);
    if (d === null || d < 1 || d > 31) {
      return monthName;
    }
    if (locale === 'es-419') {
      return `${d} de ${monthName.toLowerCase()}`;
    }
    return `${monthName} ${d}`;
  };

  const startStr = formatSingle(startMonth, startDay);
  const endStr = formatSingle(endMonth, endDay);
  if (startStr === endStr) {
    return startStr;
  }
  return `${startStr} – ${endStr}`;
}

/**
 * Recursively merges two dictionary objects, ensuring overrides take precedence
 * and missing properties fall back to the base object without mutating either.
 * Plain objects are merged recursively; arrays and primitive values are replaced.
 */
export function deepMerge<T extends object>(
  base: T,
  overrides?: Record<string, unknown>
): T {
  if (!overrides) {
    return base;
  }
  const baseRecord = base as Record<string, unknown>;
  const result: Record<string, unknown> = { ...baseRecord };
  for (const key of Object.keys(overrides)) {
    const overrideVal = overrides[key];
    const baseVal = baseRecord[key];
    if (
      overrideVal !== undefined &&
      overrideVal !== null &&
      typeof overrideVal === 'object' &&
      !Array.isArray(overrideVal) &&
      baseVal !== undefined &&
      baseVal !== null &&
      typeof baseVal === 'object' &&
      !Array.isArray(baseVal)
    ) {
      result[key] = deepMerge(
        baseVal as Record<string, unknown>,
        overrideVal as Record<string, unknown>
      );
    } else if (overrideVal !== undefined) {
      result[key] = overrideVal;
    }
  }
  return result as T;
}
