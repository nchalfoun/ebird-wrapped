import { DEFAULT_LOCALE, isSupportedLocale, type SupportedLocale } from '../i18n';

/**
 * The 16 official regional Spanish name sets of eBird/Clements v2026
 * (workbook locales es_AR, es_BO, ... written here as BCP-47 `es-XX`).
 * There is no official Colombian set (es_CO) in v2026.
 *
 * - `es-AR` ships inside the base species catalog.
 * - `es-ES` is byte-identical to global Spanish in v2026 and resolves through it.
 * - The remaining variants are lazy-loaded deltas (see taxonomyCatalogLoader).
 */
export type RegionalSpanishVariant =
  | 'es-AR' // Argentina
  | 'es-BO' // Bolivia
  | 'es-CL' // Chile
  | 'es-CR' // Costa Rica
  | 'es-CU' // Cuba
  | 'es-DO' // Dominican Republic
  | 'es-EC' // Ecuador
  | 'es-ES' // Spain (identical to global Spanish in v2026)
  | 'es-HN' // Honduras
  | 'es-MX' // Mexico
  | 'es-PA' // Panama
  | 'es-PY' // Paraguay
  | 'es-PE' // Peru
  | 'es-PR' // Puerto Rico
  | 'es-UY' // Uruguay
  | 'es-VE'; // Venezuela

export type SpeciesNamePreference =
  | 'en'
  | 'es-419'
  | RegionalSpanishVariant
  | 'scientific';

export const REGIONAL_SPANISH_VARIANTS: readonly RegionalSpanishVariant[] = [
  'es-AR',
  'es-BO',
  'es-CL',
  'es-CR',
  'es-CU',
  'es-DO',
  'es-EC',
  'es-ES',
  'es-HN',
  'es-MX',
  'es-PA',
  'es-PY',
  'es-PE',
  'es-PR',
  'es-UY',
  'es-VE'
] as const;

export function isRegionalSpanishVariant(val: unknown): val is RegionalSpanishVariant {
  return (
    typeof val === 'string' &&
    (REGIONAL_SPANISH_VARIANTS as readonly string[]).includes(val)
  );
}

export const SUPPORTED_SPECIES_PREFERENCES: readonly SpeciesNamePreference[] = [
  'en',
  'es-419',
  ...REGIONAL_SPANISH_VARIANTS,
  'scientific'
] as const;

export function isSpeciesNamePreference(val: unknown): val is SpeciesNamePreference {
  return (
    typeof val === 'string' &&
    (SUPPORTED_SPECIES_PREFERENCES as readonly string[]).includes(val)
  );
}

export interface UserPreferences {
  readonly interfaceLocale: SupportedLocale;
  readonly speciesNamePreference: SpeciesNamePreference;
  readonly manualInterfaceChoice: boolean;
  readonly manualSpeciesChoice: boolean;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  interfaceLocale: DEFAULT_LOCALE,
  speciesNamePreference: 'en',
  manualInterfaceChoice: false,
  manualSpeciesChoice: false
};

const STORAGE_KEY = 'ebird_wrapped_user_preferences_v1';

// In-memory fallback for environments without localStorage or when cookies/storage are disabled
let inMemoryPreferences: UserPreferences | null = null;
const preferenceListeners = new Set<(prefs: UserPreferences) => void>();

function isStorageAvailable(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return false;
  }
  try {
    const testKey = '__ebird_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function getRuntimeBrowserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') {
    return [];
  }
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    return navigator.languages;
  }
  if (typeof navigator.language === 'string' && navigator.language.trim().length > 0) {
    return [navigator.language];
  }
  return [];
}

function detectInterfaceLocaleFromLanguageTags(
  langs: readonly string[]
): SupportedLocale {
  for (const raw of langs) {
    const cleaned = (raw || '').trim().replace(/_/g, '-');
    if (!cleaned) {
      continue;
    }
    const primary = cleaned.split('-')[0]?.toLowerCase();
    if (primary === 'es') {
      return 'es-419';
    }
    return DEFAULT_LOCALE;
  }
  return DEFAULT_LOCALE;
}

function detectSpeciesPreferenceFromLanguageTags(
  langs: readonly string[]
): SpeciesNamePreference {
  let primaryIsSpanish = false;
  let firstSpanishIndex = -1;

  for (let i = 0; i < langs.length; i += 1) {
    const cleaned = (langs[i] || '').trim().replace(/_/g, '-');
    if (!cleaned) {
      continue;
    }
    const primary = cleaned.split('-')[0]?.toLowerCase();
    if (primary === 'es') {
      primaryIsSpanish = true;
      firstSpanishIndex = i;
    }
    break;
  }

  if (!primaryIsSpanish) {
    return 'en';
  }

  for (let i = firstSpanishIndex; i < langs.length; i += 1) {
    const cleaned = (langs[i] || '').trim().replace(/_/g, '-');
    if (!cleaned) {
      continue;
    }
    const parts = cleaned.split('-').filter(Boolean);
    if (parts[0]?.toLowerCase() !== 'es') {
      continue;
    }
    for (let p = 1; p < parts.length; p += 1) {
      const subtag = parts[p]!;
      if (/^[a-zA-Z]{2}$/.test(subtag)) {
        const candidate = `es-${subtag.toUpperCase()}`;
        if (isRegionalSpanishVariant(candidate)) {
          return candidate;
        }
      }
    }
  }

  return 'es-419';
}

function readStoredPreferences(): UserPreferences | null {
  if (!isStorageAvailable()) {
    return inMemoryPreferences;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const hasValidInterfaceLocale = isSupportedLocale(parsed.interfaceLocale);
    const interfaceLocale = hasValidInterfaceLocale
      ? parsed.interfaceLocale
      : DEFAULT_USER_PREFERENCES.interfaceLocale;

    // 'es-CO' was accepted before the official v2026 catalog audit but never had
    // data (eBird publishes no Colombian set); map it to global Spanish.
    const rawSpeciesPreference: unknown =
      (parsed.speciesNamePreference as unknown) === 'es-CO'
        ? 'es-419'
        : parsed.speciesNamePreference;
    const hasValidSpeciesPreference = isSpeciesNamePreference(rawSpeciesPreference);
    const speciesNamePreference = hasValidSpeciesPreference
      ? rawSpeciesPreference
      : DEFAULT_USER_PREFERENCES.speciesNamePreference;

    const manualInterfaceChoice =
      typeof parsed.manualInterfaceChoice === 'boolean'
        ? parsed.manualInterfaceChoice && hasValidInterfaceLocale
        : hasValidInterfaceLocale;

    const manualSpeciesChoice =
      typeof parsed.manualSpeciesChoice === 'boolean'
        ? parsed.manualSpeciesChoice && hasValidSpeciesPreference
        : hasValidSpeciesPreference;

    return {
      interfaceLocale,
      speciesNamePreference,
      manualInterfaceChoice,
      manualSpeciesChoice
    };
  } catch {
    return null;
  }
}

function writeStoredPreferences(prefs: UserPreferences): void {
  inMemoryPreferences = { ...prefs };
  if (!isStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage quota exceeded or disabled in incognito mode
  }
}

/**
 * Returns the active user preferences, restoring manual selections from persistent
 * storage and applying browser autodetection for any preference not set manually.
 */
export function getUserPreferences(): UserPreferences {
  const stored = readStoredPreferences();
  const runtimeLangs = getRuntimeBrowserLanguages();
  const autoInterfaceLocale = detectInterfaceLocaleFromLanguageTags(runtimeLangs);
  const autoSpeciesPreference = detectSpeciesPreferenceFromLanguageTags(runtimeLangs);

  if (!stored) {
    return {
      interfaceLocale: autoInterfaceLocale,
      speciesNamePreference: autoSpeciesPreference,
      manualInterfaceChoice: false,
      manualSpeciesChoice: false
    };
  }

  return {
    interfaceLocale: stored.manualInterfaceChoice
      ? stored.interfaceLocale
      : autoInterfaceLocale,
    speciesNamePreference: stored.manualSpeciesChoice
      ? stored.speciesNamePreference
      : autoSpeciesPreference,
    manualInterfaceChoice: stored.manualInterfaceChoice,
    manualSpeciesChoice: stored.manualSpeciesChoice
  };
}

/**
 * Updates preferences, persisting them and notifying any registered listeners.
 * Explicitly setting interfaceLocale sets manualInterfaceChoice to true unless overridden.
 * Explicitly setting speciesNamePreference sets manualSpeciesChoice to true unless overridden.
 */
export function setUserPreferences(
  updates: Partial<UserPreferences>
): UserPreferences {
  const current = getUserPreferences();

  const nextInterfaceLocale =
    updates.interfaceLocale !== undefined && isSupportedLocale(updates.interfaceLocale)
      ? updates.interfaceLocale
      : current.interfaceLocale;

  const nextSpeciesPreference =
    updates.speciesNamePreference !== undefined &&
    isSpeciesNamePreference(updates.speciesNamePreference)
      ? updates.speciesNamePreference
      : current.speciesNamePreference;

  const manualInterfaceChoice =
    updates.manualInterfaceChoice !== undefined
      ? updates.manualInterfaceChoice
      : updates.interfaceLocale !== undefined
        ? true
        : current.manualInterfaceChoice;

  const manualSpeciesChoice =
    updates.manualSpeciesChoice !== undefined
      ? updates.manualSpeciesChoice
      : updates.speciesNamePreference !== undefined
        ? true
        : current.manualSpeciesChoice;

  const next: UserPreferences = {
    interfaceLocale: nextInterfaceLocale,
    speciesNamePreference: nextSpeciesPreference,
    manualInterfaceChoice,
    manualSpeciesChoice
  };

  writeStoredPreferences(next);
  preferenceListeners.forEach((listener) => {
    try {
      listener(next);
    } catch (err) {
      console.error('[UserPreferences] Listener error:', err);
    }
  });

  return next;
}

/**
 * Resets preferences to factory defaults and removes persisted storage.
 */
export function resetUserPreferences(): void {
  inMemoryPreferences = null;
  if (isStorageAvailable()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignored
    }
  }
  const fresh = getUserPreferences();
  preferenceListeners.forEach((listener) => listener(fresh));
}

/**
 * Subscribes a listener callback to preference updates.
 * Returns an unsubscription function.
 */
export function subscribeUserPreferences(
  listener: (prefs: UserPreferences) => void
): () => void {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}

/**
 * Suggests an interface locale based on browser languages or detected export language.
 * Never requests geolocation permissions and never stores coordinates.
 * Manual user selection always overrides autodetection.
 */
export function detectSuggestedLocale(options?: {
  readonly browserLanguages?: readonly string[];
  readonly detectedExportLanguage?: string | null;
}): SupportedLocale {
  const current = getUserPreferences();
  if (current.manualInterfaceChoice) {
    return current.interfaceLocale;
  }

  // 1. Detected export language suggestion
  if (options?.detectedExportLanguage === 'spanish') {
    return 'es-419';
  }

  // 2. Browser language suggestion
  const langs = options?.browserLanguages ?? getRuntimeBrowserLanguages();
  return detectInterfaceLocaleFromLanguageTags(langs);
}

/**
 * Suggests a species-name preference based on browser languages or detected export language.
 * - If the browser is in a supported regional Spanish variant, selects that regional variant.
 * - If the browser is in Spanish without a supported regional variant, selects global Spanish ('es-419').
 * - If the browser is not in Spanish, selects 'en' (or 'es-419' when detectedExportLanguage === 'spanish').
 * Manual user selection always overrides autodetection.
 */
export function detectSuggestedSpeciesPreference(options?: {
  readonly browserLanguages?: readonly string[];
  readonly detectedExportLanguage?: string | null;
}): SpeciesNamePreference {
  const current = getUserPreferences();
  if (current.manualSpeciesChoice) {
    return current.speciesNamePreference;
  }

  const langs = options?.browserLanguages ?? getRuntimeBrowserLanguages();
  const fromBrowser = detectSpeciesPreferenceFromLanguageTags(langs);
  if (fromBrowser !== 'en') {
    return fromBrowser;
  }

  if (options?.detectedExportLanguage === 'spanish') {
    return 'es-419';
  }

  return 'en';
}
