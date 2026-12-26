import type {
  AnalyticsConsentState,
  AnalyticsEventMap,
  AnalyticsEventName,
  IAnalyticsAdapter,
  IAnalyticsService,
  SafeEventParams,
  ShareCardAspectRatio,
  StoryCardType,
  UploadErrorCategory,
  UploadFileFormatCategory
} from '../../types/analytics';

export const ANALYTICS_CONSENT_STORAGE_KEY = 'ebird_wrapped_analytics_consent';
export const CANONICAL_PUBLIC_ORIGIN = 'https://noeliachalfoun.com';
export const CANONICAL_BASE_PATH = '/ebirdwrapped';
export const CANONICAL_PAGE_TITLE = 'eBird Wrapped';

export const ALLOWED_STORY_TYPES = new Set<StoryCardType>([
  'cover',
  'numbers',
  'top_bird',
  'world',
  'rhythm',
  'discoveries'
]);

export const ALLOWED_ERROR_CATEGORIES = new Set<UploadErrorCategory>([
  'empty_file',
  'file_too_large',
  'unsupported_format',
  'invalid_zip',
  'missing_columns',
  'parse_error'
]);

export const ALLOWED_DESTINATIONS = new Set<'author_site' | 'credits'>([
  'author_site',
  'credits'
]);

export const ALLOWED_SHARE_METHODS = new Set<
  'web_share' | 'download_fallback'
>([
  'web_share',
  'download_fallback'
]);

export const ALLOWED_FILE_FORMATS = new Set<UploadFileFormatCategory>([
  'zip',
  'csv',
  'demo'
]);

export const ALLOWED_CARD_FORMATS = new Set<ShareCardAspectRatio>([
  '9:16',
  '4:5'
]);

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
 * Strictly validates a single event parameter against closed allowlists or static types.
 * Any unallowlisted, unexpected, or un-coercible value returns null and is eliminated.
 */
export function validateParameterValue(
  key: string,
  val: unknown
): string | number | boolean | null {
  if (val === null || val === undefined) {
    return null;
  }

  switch (key) {
    case 'file_format':
      return typeof val === 'string' &&
        ALLOWED_FILE_FORMATS.has(val as UploadFileFormatCategory)
        ? val
        : null;

    case 'error_category':
      return typeof val === 'string' &&
        ALLOWED_ERROR_CATEGORIES.has(val as UploadErrorCategory)
        ? val
        : null;

    case 'story_type':
      return typeof val === 'string' &&
        ALLOWED_STORY_TYPES.has(val as StoryCardType)
        ? val
        : null;

    case 'card_format':
      return typeof val === 'string' &&
        ALLOWED_CARD_FORMATS.has(val as ShareCardAspectRatio)
        ? val
        : null;

    case 'share_method':
      return typeof val === 'string' &&
        ALLOWED_SHARE_METHODS.has(val as 'web_share' | 'download_fallback')
        ? val
        : null;

    case 'destination':
      return typeof val === 'string' &&
        ALLOWED_DESTINATIONS.has(val as 'author_site' | 'credits')
        ? val
        : null;

    case 'is_partial_year':
    case 'is_demo':
      return typeof val === 'boolean' ? val : null;

    case 'story_index':
      return typeof val === 'number' &&
        Number.isInteger(val) &&
        val >= 0 &&
        val <= 100
        ? val
        : null;

    case 'total_stories':
      return typeof val === 'number' &&
        Number.isInteger(val) &&
        val >= 1 &&
        val <= 100
        ? val
        : null;

    case 'page_path':
      return typeof val === 'string' ? sanitizePagePath(val) : null;

    case 'page_title':
      return CANONICAL_PAGE_TITLE;

    case 'page_location':
      return null;

    default:
      return null;
  }
}

/**
 * Runtime sanitizer that filters an event's parameters through the strict
 * per-event allowlist and closed categorical allowlists, strictly rejecting
 * unexpected values without relying solely on regex patterns.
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
      sanitized.page_title = CANONICAL_PAGE_TITLE;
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

    const validVal = validateParameterValue(key, val);
    if (validVal !== null && validVal !== undefined) {
      if (typeof validVal === 'string' && containsSensitivePattern(validVal)) {
        continue;
      }
      sanitized[key] = validVal;
    }
  }

  if (eventName === 'page_view') {
    const cleanPath = sanitizePagePath(
      typeof sanitized.page_path === 'string' ? sanitized.page_path : undefined
    );
    sanitized.page_path = cleanPath;
    sanitized.page_location = `${CANONICAL_PUBLIC_ORIGIN}${cleanPath}`;
    sanitized.page_title = CANONICAL_PAGE_TITLE;
  }

  return sanitized;
}

/**
 * No-Op Analytics Adapter.
 * Used when Measurement ID is missing/invalid, whenever consent is pending/declined,
 * or in offline/test environments.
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

const GA4_PLACEHOLDER_ID = 'G-XXXXXXXXXX';
const GA4_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{4,}$/i;
const GA4_SCRIPT_BASE_URL = 'https://www.googletagmanager.com/gtag/js';

export function normalizeMeasurementId(rawId?: string | null): string | null {
  if (typeof rawId !== 'string') {
    return null;
  }
  const trimmed = rawId.trim();
  if (!trimmed || trimmed.toUpperCase() === GA4_PLACEHOLDER_ID) {
    return null;
  }
  if (!GA4_MEASUREMENT_ID_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function readConfiguredMeasurementId(): string | null {
  try {
    // Must access `import.meta.env.VITE_GA_MEASUREMENT_ID` directly (without optional chaining)
    // so Vite statically replaces it at build time.
    const raw = import.meta.env.VITE_GA_MEASUREMENT_ID;
    return normalizeMeasurementId(raw);
  } catch {
    return null;
  }
}

export interface GA4WindowLike {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [key: string]: unknown;
}

export interface GA4AnalyticsAdapterOptions {
  scriptBaseUrl?: string;
  windowRef?: GA4WindowLike | null;
  documentRef?: Document | null;
}

/**
 * Detects whether a cookie name corresponds to Google Analytics 4 (_ga or _ga_*).
 */
export function isGA4CookieName(name: string): boolean {
  return /^_ga(_.*)?$/i.test(name.trim());
}

/**
 * Returns candidate cookie domains to ensure cookies set on top-level or subdomains are reached.
 */
export function getCandidateCookieDomains(hostname?: string): string[] {
  if (!hostname || typeof hostname !== 'string') {
    return [''];
  }
  const cleanHost = hostname.trim().toLowerCase();
  if (!cleanHost) {
    return [''];
  }

  const domains = new Set<string>(['']); // '' means host-only cookie (no domain attribute)
  domains.add(cleanHost);
  domains.add(`.${cleanHost}`);

  // For domain names (not IPs or localhost), resolve parent domain hierarchies
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(cleanHost) || cleanHost.includes(':');
  if (!isIp && cleanHost.includes('.')) {
    const parts = cleanHost.split('.');
    for (let i = 1; i < parts.length - 1; i++) {
      const parentDomain = parts.slice(i).join('.');
      domains.add(parentDomain);
      domains.add(`.${parentDomain}`);
    }
  }

  return Array.from(domains);
}

/**
 * Returns candidate cookie paths where GA4 or the application might have placed cookies.
 */
export function getCandidateCookiePaths(pathname?: string): string[] {
  const paths = new Set<string>(['/', CANONICAL_BASE_PATH, `${CANONICAL_BASE_PATH}/`]);
  if (pathname && typeof pathname === 'string') {
    const clean = pathname.trim();
    if (clean) {
      paths.add(clean);
      if (!clean.endsWith('/')) {
        paths.add(`${clean}/`);
      }
      const segments = clean.split('/').filter(Boolean);
      let current = '';
      for (const seg of segments) {
        current += `/${seg}`;
        paths.add(current);
        paths.add(`${current}/`);
      }
    }
  }
  return Array.from(paths);
}

export interface ClearCookiesOptions {
  documentRef?: Document | null;
  measurementId?: string | null;
  hostname?: string;
  pathname?: string;
}

/**
 * Deletes all Google Analytics 4 cookies (_ga, _ga_*) across candidate domains and paths
 * without modifying any cookies unrelated to GA4.
 *
 * Wrapped in safe exception handling so strict browser security policies (e.g. sandboxed
 * iframes or SecurityError on document.cookie access) never disrupt the revocation lifecycle.
 */
export function clearGA4Cookies(options?: ClearCookiesOptions): string[] {
  try {
    const targetDoc =
      options?.documentRef !== undefined
        ? options.documentRef
        : typeof document !== 'undefined'
          ? document
          : null;

    if (!targetDoc || typeof targetDoc.cookie !== 'string') {
      return [];
    }

    const host =
      options?.hostname !== undefined
        ? options.hostname
        : typeof window !== 'undefined' && window.location
          ? window.location.hostname
          : '';
    const path =
      options?.pathname !== undefined
        ? options.pathname
        : typeof window !== 'undefined' && window.location
          ? window.location.pathname
          : '/';

    const candidateDomains = getCandidateCookieDomains(host);
    const candidatePaths = getCandidateCookiePaths(path);

    // Collect GA4 cookie names from current document.cookie
    const targetNames = new Set<string>();
    const rawCookie = targetDoc.cookie;
    if (rawCookie && rawCookie.trim()) {
      const entries = rawCookie.split(';');
      for (const entry of entries) {
        const eqIdx = entry.indexOf('=');
        const rawName = eqIdx === -1 ? entry : entry.slice(0, eqIdx);
        const name = rawName.trim();
        if (name && isGA4CookieName(name)) {
          targetNames.add(name);
        }
      }
    }

    // Also proactively target '_ga' and the specific stream container '_ga_<id>' if known
    targetNames.add('_ga');
    if (options?.measurementId) {
      const containerSuffix = options.measurementId.replace(/^G-/i, '').trim();
      if (containerSuffix) {
        targetNames.add(`_ga_${containerSuffix}`);
      }
    }

    const deletedCookieNames: string[] = [];

    for (const name of targetNames) {
      for (const domain of candidateDomains) {
        for (const p of candidatePaths) {
          const domainAttr = domain ? `; domain=${domain}` : '';
          try {
            targetDoc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; path=${p}${domainAttr}`;
          } catch {
            // Ignore individual cookie write restrictions
          }
        }
      }
      deletedCookieNames.push(name);
    }

    return deletedCookieNames;
  } catch {
    return [];
  }
}

/**
 * Privacy-Preserving Google Analytics 4 Adapter.
 *
 * - Never injects gtag.js or initializes GA4 until `initialize()` is called after explicit consent.
 * - Initializes GA4 at most once per page lifecycle.
 * - Disables Google Signals, ad personalization, and automatic un-sanitized page_view collection.
 */
export class GA4AnalyticsAdapter implements IAnalyticsAdapter {
  public readonly name = 'ga4' as const;
  private readonly measurementId: string | null;
  private readonly scriptBaseUrl: string;
  private readonly windowRef?: GA4WindowLike | null;
  private readonly documentRef?: Document | null;
  private initialized = false;
  private disabled = false;

  constructor(
    measurementId?: string | null,
    options?: GA4AnalyticsAdapterOptions
  ) {
    this.measurementId = normalizeMeasurementId(measurementId);
    this.scriptBaseUrl = options?.scriptBaseUrl ?? GA4_SCRIPT_BASE_URL;
    this.windowRef = options?.windowRef;
    this.documentRef = options?.documentRef;
  }

  public isConfigured(): boolean {
    return this.measurementId !== null;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  private resolveWindow(): GA4WindowLike | null {
    if (this.windowRef !== undefined) {
      return this.windowRef;
    }
    return typeof window !== 'undefined'
      ? (window as unknown as GA4WindowLike)
      : null;
  }

  private resolveDocument(): Document | null {
    if (this.documentRef !== undefined) {
      return this.documentRef;
    }
    return typeof document !== 'undefined' ? document : null;
  }

  public initialize(): void {
    if (!this.measurementId) {
      return;
    }

    const win = this.resolveWindow();
    const doc = this.resolveDocument();

    this.disabled = false;
    if (win) {
      win[`ga-disable-${this.measurementId}`] = false;
    }

    if (this.initialized || !win || !doc) {
      return;
    }

    win.dataLayer = Array.isArray(win.dataLayer) ? win.dataLayer : [];
    if (typeof win.gtag !== 'function') {
      win.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        win.dataLayer!.push(arguments);
      };
    }

    const scriptUrl = `${this.scriptBaseUrl}?id=${encodeURIComponent(this.measurementId)}`;
    const existingScript = doc.querySelector?.(
      `script[data-ga4-measurement-id="${this.measurementId}"], script[src="${scriptUrl}"]`
    );

    if (!existingScript) {
      const script = doc.createElement('script');
      script.async = true;
      script.src = scriptUrl;
      script.setAttribute('data-ga4-measurement-id', this.measurementId);
      const targetParent = doc.head ?? doc.body ?? doc.documentElement;
      targetParent?.appendChild(script);
    }

    win.gtag('js', new Date());
    win.gtag('config', this.measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      anonymize_ip: true,
      page_location: `${CANONICAL_PUBLIC_ORIGIN}${CANONICAL_BASE_PATH}`,
      page_path: CANONICAL_BASE_PATH,
      page_title: CANONICAL_PAGE_TITLE
    });

    this.initialized = true;
  }

  public disable(): void {
    this.disabled = true;
    const win = this.resolveWindow();
    if (win && this.measurementId) {
      win[`ga-disable-${this.measurementId}`] = true;
    }
    try {
      const doc = this.resolveDocument();
      clearGA4Cookies({
        documentRef: doc,
        measurementId: this.measurementId,
        hostname: (win as unknown as { location?: Location })?.location?.hostname,
        pathname: (win as unknown as { location?: Location })?.location?.pathname
      });
    } catch {
      // Guard against cookie clearance failures (e.g. strict sandbox/SecurityError)
    }
  }

  public trackEvent<K extends AnalyticsEventName>(
    eventName: K,
    params: SafeEventParams
  ): void {
    if (!this.measurementId || !this.initialized || this.disabled) {
      return;
    }

    const win = this.resolveWindow();
    if (typeof win?.gtag !== 'function') {
      return;
    }

    win.gtag('event', eventName, { ...params });
  }
}

export interface PrivacyAnalyticsOptions {
  initialConsent?: AnalyticsConsentState;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  adapter?: IAnalyticsAdapter | null;
  measurementId?: string | null;
}

export type ConsentChangeListener = (state: AnalyticsConsentState) => void;

/**
 * Centralized Consent-Aware Analytics Manager (Module 13).
 *
 * - Enforces explicit opt-in consent before initializing GA4 or dispatching events.
 * - Applies `sanitizeAnalyticsPayload()` to strip any prohibited or eBird-identifying data.
 * - Falls back safely to `NoOpAnalyticsAdapter` when consent is pending/declined or
 *   when `VITE_GA_MEASUREMENT_ID` is missing.
 */
export class PrivacyAnalyticsManager implements IAnalyticsService {
  private consentState: AnalyticsConsentState;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  private readonly noOpAdapter = new NoOpAnalyticsAdapter();
  private readonly customAdapter: IAnalyticsAdapter | null;
  private readonly consentListeners = new Set<ConsentChangeListener>();

  constructor(options?: PrivacyAnalyticsOptions) {
    this.storage =
      options?.storage !== undefined
        ? options.storage
        : typeof window !== 'undefined' && window.localStorage
          ? window.localStorage
          : null;

    this.consentState = options?.initialConsent ?? this.readStoredConsent();

    if (options && 'adapter' in options) {
      this.customAdapter = options.adapter ?? null;
    } else {
      const configuredId =
        options && 'measurementId' in options
          ? normalizeMeasurementId(options.measurementId)
          : readConfiguredMeasurementId();
      this.customAdapter = configuredId
        ? new GA4AnalyticsAdapter(configuredId)
        : null;
    }

    if (this.consentState === 'granted' && this.isCustomAdapterActive()) {
      this.customAdapter?.initialize();
    }
  }

  private isCustomAdapterActive(): boolean {
    if (!this.customAdapter) {
      return false;
    }
    if (this.customAdapter instanceof GA4AnalyticsAdapter) {
      return this.customAdapter.isConfigured();
    }
    return true;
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

  private notifyConsentListeners(): void {
    for (const listener of this.consentListeners) {
      listener(this.consentState);
    }
  }

  public subscribeConsentChange(listener: ConsentChangeListener): () => void {
    this.consentListeners.add(listener);
    return () => {
      this.consentListeners.delete(listener);
    };
  }

  public getConsentState(): AnalyticsConsentState {
    return this.consentState;
  }

  public getActiveAdapterName(): 'ga4' | 'noop' {
    if (this.consentState === 'granted' && this.isCustomAdapterActive()) {
      return this.customAdapter!.name;
    }
    return this.noOpAdapter.name;
  }

  public grantConsent(): void {
    this.consentState = 'granted';
    this.persistConsent('granted');
    if (this.isCustomAdapterActive()) {
      this.customAdapter?.initialize();
    }
    this.notifyConsentListeners();
  }

  public declineConsent(): void {
    this.consentState = 'declined';
    this.persistConsent('declined');
    try {
      this.customAdapter?.disable?.();
    } catch {
      // Guard against adapter disable failures
    }
    try {
      clearGA4Cookies({
        measurementId: readConfiguredMeasurementId()
      });
    } catch {
      // Guard against cookie clearance failures
    }
    this.notifyConsentListeners();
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

    const adapter = this.isCustomAdapterActive()
      ? this.customAdapter!
      : this.noOpAdapter;
    adapter.trackEvent(eventName, sanitized);
  }
}

/**
 * Default singleton analytics instance configured from `VITE_GA_MEASUREMENT_ID`
 * (falling back safely to NoOp when missing, pending, or declined).
 */
export const analytics = new PrivacyAnalyticsManager();
