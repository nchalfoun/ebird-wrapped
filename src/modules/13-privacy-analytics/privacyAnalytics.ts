import type {
  AnalyticsConsentState,
  AnalyticsEventMap,
  AnalyticsEventName,
  IAnalyticsAdapter,
  IAnalyticsService,
  SafeEventParams
} from '../../types/analytics';

export const ANALYTICS_CONSENT_STORAGE_KEY = 'ebird_wrapped_analytics_consent';
export const CANONICAL_PUBLIC_ORIGIN = 'https://noeliachalfoun.com';
export const CANONICAL_BASE_PATH = '/ebirdwrapped';

/**
 * Strict allowlist of permitted parameter keys per event.
 * Any parameter key not in the event's allowlist is stripped at runtime.
 */
export const ALLOWED_EVENT_PARAMETERS: Record<
  AnalyticsEventName,
  readonly string[]
> = {
  page_view: ['page_path', 'page_title', 'page_location'],
  upload_started: ['file_format'],
  upload_completed: ['file_format'],
  upload_failed: ['error_category'],
  wrapped_generated: ['is_partial_year', 'is_demo'],
  story_viewed: ['story_type', 'story_index'],
  story_completed: ['total_stories'],
  card_downloaded: ['story_type', 'card_format'],
  share_clicked: ['story_type', 'card_format', 'share_method'],
  portfolio_clicked: ['destination']
};

/**
 * Keys that must NEVER be transmitted under any circumstance.
 */
export const FORBIDDEN_PARAMETER_KEYS = new Set([
  'file',
  'filename',
  'file_name',
  'csvfilename',
  'sourcefilename',
  'species',
  'commonname',
  'common_name',
  'scientificname',
  'scientific_name',
  'speciesbinomial',
  'taxon',
  'date',
  'time',
  'observation_date',
  'location',
  'location_name',
  'location_id',
  'locationid',
  'latitude',
  'longitude',
  'lat',
  'lng',
  'lon',
  'coordinates',
  'submission_id',
  'submissionid',
  'checklist_id',
  'checklistid',
  'count',
  'individuals',
  'total_checklists',
  'total_species',
  'user_id',
  'userid'
]);

/**
 * Strips query parameters, hash fragments, and filenames from any URL or path
 * so automatically or manually reported page paths never leak user data.
 */
export function sanitizePagePath(rawPath?: string): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return CANONICAL_BASE_PATH;
  }

  // Strip protocol/origin if a full URL was passed, and strip ?query and #hash
  const withoutOrigin = rawPath.replace(/^https?:\/\/[^/]+/i, '');
  const cleanPath = (withoutOrigin.split('?')[0] ?? '').split('#')[0]?.trim() || '';

  if (!cleanPath.startsWith(CANONICAL_BASE_PATH)) {
    return CANONICAL_BASE_PATH;
  }

  // Only allow known static route segments
  if (
    cleanPath === '/ebirdwrapped' ||
    cleanPath === '/ebirdwrapped/' ||
    cleanPath === '/ebirdwrapped/stories' ||
    cleanPath === '/ebirdwrapped/share'
  ) {
    return cleanPath === '/ebirdwrapped/' ? '/ebirdwrapped' : cleanPath;
  }

  return CANONICAL_BASE_PATH;
}

/**
 * Checks if a string value resembles sensitive eBird data:
 * - .zip or .csv filenames
 * - ISO dates (YYYY-MM-DD)
 * - eBird Submission IDs (e.g., S12345678)
 * - Decimal coordinates (e.g., -34.6083)
 */
export function containsSensitivePattern(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  // Filename extensions (.zip / .csv)
  if (/\.(zip|csv)\b/i.test(trimmed)) return true;

  // ISO Date pattern YYYY-MM-DD
  if (/\b\d{4}-\d{2}-\d{2}\b/.test(trimmed)) return true;

  // eBird Submission ID pattern (S followed by 4+ digits)
  if (/\bS\d{4,}\b/.test(trimmed)) return true;

  // Coordinate-like signed decimal pattern
  if (/^-?\d{1,3}\.\d{3,}/.test(trimmed)) return true;

  return false;
}

/**
 * Runtime sanitizer that filters an event's parameters through the strict
 * per-event allowlist and scrubs any value matching a sensitive pattern.
 */
export function sanitizeAnalyticsPayload<K extends AnalyticsEventName>(
  eventName: K,
  rawParams?: Record<string, unknown>
): SafeEventParams | null {
  const allowedKeys = ALLOWED_EVENT_PARAMETERS[eventName];
  if (!allowedKeys) {
    return null;
  }

  const sanitized: SafeEventParams = {};
  if (!rawParams || typeof rawParams !== 'object') {
    if (eventName === 'page_view') {
      sanitized.page_path = CANONICAL_BASE_PATH;
      sanitized.page_location = `${CANONICAL_PUBLIC_ORIGIN}${CANONICAL_BASE_PATH}`;
    }
    return sanitized;
  }

  for (const [key, val] of Object.entries(rawParams)) {
    const normalizedKey = key.toLowerCase().trim();
    if (FORBIDDEN_PARAMETER_KEYS.has(normalizedKey)) {
      continue;
    }
    if (!allowedKeys.includes(key)) {
      continue;
    }

    if (typeof val === 'boolean' || typeof val === 'number') {
      if (Number.isFinite(val) || typeof val === 'boolean') {
        sanitized[key] = val;
      }
    } else if (typeof val === 'string') {
      if (key === 'page_path') {
        sanitized.page_path = sanitizePagePath(val);
      } else if (!containsSensitivePattern(val)) {
        sanitized[key] = val.slice(0, 64);
      }
    }
  }

  if (eventName === 'page_view') {
    const cleanPath = sanitizePagePath(
      typeof sanitized.page_path === 'string' ? sanitized.page_path : undefined
    );
    sanitized.page_path = cleanPath;
    sanitized.page_location = `${CANONICAL_PUBLIC_ORIGIN}${cleanPath}`;
  }

  return sanitized;
}

/**
 * No-Op Analytics Adapter.
 * Used throughout Milestone 1 (before M5 GA4 script/consent UI integration)
 * and whenever consent is pending/declined or in offline/test environments.
 */
export class NoOpAnalyticsAdapter implements IAnalyticsAdapter {
  public readonly name = 'noop' as const;

  public initialize(): void {
    // Intentionally empty: zero network activity, zero DOM scripts.
  }

  public trackEvent<K extends AnalyticsEventName>(
    _eventName: K,
    _params: SafeEventParams
  ): void {
    // Intentionally empty.
  }
}

export interface PrivacyAnalyticsOptions {
  initialConsent?: AnalyticsConsentState;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  adapter?: IAnalyticsAdapter;
}

/**
 * Centralized Consent-Aware Analytics Manager (Module 13 — Milestone 1 Interface & Sanitizer Layer).
 *
 * Milestone 1 Boundary:
 * - Provides the typed event contract, consent state persistence interface, strict payload sanitizer,
 *   and `NoOpAnalyticsAdapter` by default.
 * - Actual GA4 `gtag.js` script injection and network event transmission are deferred to Milestone 5
 *   when end-to-end consent UI is implemented.
 * - Zero GA4 requests are ever made in Milestone 1.
 */
export class PrivacyAnalyticsManager implements IAnalyticsService {
  private consentState: AnalyticsConsentState;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  private readonly noOpAdapter = new NoOpAnalyticsAdapter();
  private readonly customAdapter: IAnalyticsAdapter | null;

  constructor(options?: PrivacyAnalyticsOptions) {
    this.storage =
      options?.storage !== undefined
        ? options.storage
        : typeof window !== 'undefined' && window.localStorage
          ? window.localStorage
          : null;

    this.consentState = options?.initialConsent ?? this.readStoredConsent();
    this.customAdapter = options?.adapter ?? null;

    if (this.consentState === 'granted' && this.customAdapter) {
      this.customAdapter.initialize();
    }
  }

  private readStoredConsent(): AnalyticsConsentState {
    try {
      const val = this.storage?.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
      if (val === 'granted' || val === 'declined') {
        return val;
      }
    } catch {
      // Ignore storage access errors in private browsing modes
    }
    return 'pending';
  }

  private persistConsent(state: AnalyticsConsentState): void {
    try {
      this.storage?.setItem(ANALYTICS_CONSENT_STORAGE_KEY, state);
    } catch {
      // Ignore storage write errors
    }
  }

  public getConsentState(): AnalyticsConsentState {
    return this.consentState;
  }

  public getActiveAdapterName(): 'ga4' | 'noop' {
    if (this.consentState === 'granted' && this.customAdapter) {
      return this.customAdapter.name;
    }
    return this.noOpAdapter.name;
  }

  public grantConsent(): void {
    this.consentState = 'granted';
    this.persistConsent('granted');
    if (this.customAdapter) {
      this.customAdapter.initialize();
    }
  }

  public declineConsent(): void {
    this.consentState = 'declined';
    this.persistConsent('declined');
  }

  public trackEvent<K extends AnalyticsEventName>(
    eventName: K,
    params?: AnalyticsEventMap[K]
  ): void {
    if (this.consentState !== 'granted') {
      return;
    }

    const sanitized = sanitizeAnalyticsPayload(
      eventName,
      params as Record<string, unknown> | undefined
    );
    if (!sanitized) return;

    const adapter = this.customAdapter ?? this.noOpAdapter;
    adapter.trackEvent(eventName, sanitized);
  }
}

/**
 * Default singleton analytics instance (uses NoOpAnalyticsAdapter in Milestone 1).
 */
export const analytics = new PrivacyAnalyticsManager();
