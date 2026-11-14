import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_USER_PREFERENCES,
  detectSuggestedLocale,
  detectSuggestedSpeciesPreference,
  getUserPreferences,
  REGIONAL_SPANISH_VARIANTS,
  resetUserPreferences,
  setUserPreferences,
  subscribeUserPreferences
} from '../../src/preferences';

describe('User Preferences Architecture & Persistence (Stage 1 & Bloque 2)', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    resetUserPreferences();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('Defaults & Fallback', () => {
    it('returns canonical English defaults when no preferences are stored', () => {
      const prefs = getUserPreferences();
      expect(prefs.interfaceLocale).toBe('en');
      expect(prefs.speciesNamePreference).toBe('en');
      expect(prefs.manualInterfaceChoice).toBe(false);
      expect(prefs.manualSpeciesChoice).toBe(false);
    });

    it('ensures existing users without stored preferences default safely to English', () => {
      expect(DEFAULT_USER_PREFERENCES.interfaceLocale).toBe('en');
      expect(DEFAULT_USER_PREFERENCES.speciesNamePreference).toBe('en');
    });
  });

  describe('Persistence & Manual Selection Precedence', () => {
    it('persists manual interface language choice and sets manualInterfaceChoice to true', () => {
      setUserPreferences({ interfaceLocale: 'es-419' });
      const prefs = getUserPreferences();
      expect(prefs.interfaceLocale).toBe('es-419');
      expect(prefs.manualInterfaceChoice).toBe(true);

      // Verify species preference remains untouched
      expect(prefs.speciesNamePreference).toBe('en');
      expect(prefs.manualSpeciesChoice).toBe(false);
    });

    it('persists regional species-name preference independently of interface language', () => {
      setUserPreferences({ speciesNamePreference: 'es-AR' });
      const prefs = getUserPreferences();
      expect(prefs.interfaceLocale).toBe('en');
      expect(prefs.speciesNamePreference).toBe('es-AR');
      expect(prefs.manualSpeciesChoice).toBe(true);
      expect(prefs.manualInterfaceChoice).toBe(false);
    });

    it('manual choices override autodetection completely', () => {
      // Set manual English interface
      setUserPreferences({ interfaceLocale: 'en' });

      // Even if export language is Spanish and browser is Spanish, manual choice wins
      const suggestedLocale = detectSuggestedLocale({
        browserLanguages: ['es-419', 'es'],
        detectedExportLanguage: 'spanish'
      });
      expect(suggestedLocale).toBe('en');

      // Set manual Spanish species preference
      setUserPreferences({ speciesNamePreference: 'es-MX' });
      const suggestedSpecies = detectSuggestedSpeciesPreference({
        detectedExportLanguage: 'english'
      });
      expect(suggestedSpecies).toBe('es-MX');
    });
  });

  describe('Autodetection Without Geolocation or Coordinates', () => {
    it('autodetects es-419 from browser language when no manual choice exists', () => {
      const suggested = detectSuggestedLocale({
        browserLanguages: ['es-ES', 'es', 'en-US'],
        detectedExportLanguage: null
      });
      expect(suggested).toBe('es-419');
    });

    it('autodetects es-419 from detected Spanish export when no manual choice exists', () => {
      const suggested = detectSuggestedLocale({
        browserLanguages: ['en-US'],
        detectedExportLanguage: 'spanish'
      });
      expect(suggested).toBe('es-419');
    });

    it('defaults to en when browser languages are English or non-Spanish', () => {
      const suggested = detectSuggestedLocale({
        browserLanguages: ['en-US', 'en'],
        detectedExportLanguage: 'english'
      });
      expect(suggested).toBe('en');
    });

    it('autodetects supported regional Spanish species preferences from browser language tags', () => {
      for (const variant of REGIONAL_SPANISH_VARIANTS) {
        expect(
          detectSuggestedSpeciesPreference({
            browserLanguages: [variant, 'es', 'en-US'],
            detectedExportLanguage: null
          })
        ).toBe(variant);
      }

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['es_AR', 'es'],
          detectedExportLanguage: null
        })
      ).toBe('es-AR');

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['es', 'es-CL', 'en-US'],
          detectedExportLanguage: null
        })
      ).toBe('es-CL');
    });

    it('falls back to global Spanish (es-419) when the browser is in Spanish without a supported regional variant', () => {
      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['es'],
          detectedExportLanguage: null
        })
      ).toBe('es-419');

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['es-419', 'es'],
          detectedExportLanguage: null
        })
      ).toBe('es-419');

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['es-CO', 'es'],
          detectedExportLanguage: null
        })
      ).toBe('es-419');

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['es-GT', 'es-US'],
          detectedExportLanguage: null
        })
      ).toBe('es-419');
    });

    it('autodetects es-419 species preference from detected Spanish export when browser is not in Spanish', () => {
      const suggested = detectSuggestedSpeciesPreference({
        browserLanguages: ['en-US'],
        detectedExportLanguage: 'spanish'
      });
      expect(suggested).toBe('es-419');
    });

    it('defaults species preference to en when browser and export are English or non-Spanish', () => {
      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['en-US', 'en'],
          detectedExportLanguage: 'english'
        })
      ).toBe('en');

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['fr-FR', 'de-DE'],
          detectedExportLanguage: null
        })
      ).toBe('en');

      expect(
        detectSuggestedSpeciesPreference({
          browserLanguages: ['en-US', 'es-AR'],
          detectedExportLanguage: null
        })
      ).toBe('en');
    });

    it('applies initial browser autodetection directly in getUserPreferences() when no manual choices exist', () => {
      vi.stubGlobal('navigator', {
        language: 'es-AR',
        languages: ['es-AR', 'es', 'en-US']
      });
      const arPrefs = getUserPreferences();
      expect(arPrefs.interfaceLocale).toBe('es-419');
      expect(arPrefs.speciesNamePreference).toBe('es-AR');
      expect(arPrefs.manualInterfaceChoice).toBe(false);
      expect(arPrefs.manualSpeciesChoice).toBe(false);

      vi.stubGlobal('navigator', {
        language: 'es-CO',
        languages: ['es-CO', 'es']
      });
      const coPrefs = getUserPreferences();
      expect(coPrefs.interfaceLocale).toBe('es-419');
      expect(coPrefs.speciesNamePreference).toBe('es-419');

      vi.stubGlobal('navigator', {
        language: 'pt-BR',
        languages: ['pt-BR', 'en-US']
      });
      const ptPrefs = getUserPreferences();
      expect(ptPrefs.interfaceLocale).toBe('en');
      expect(ptPrefs.speciesNamePreference).toBe('en');
    });

    it('keeps both preferences strictly independent across combinations and overrides browser autodetection only for the manually chosen field', () => {
      vi.stubGlobal('navigator', {
        language: 'es-AR',
        languages: ['es-AR', 'es']
      });

      // 1. Interface in English + common names in Argentine Spanish (autodetected)
      setUserPreferences({ interfaceLocale: 'en' });
      expect(getUserPreferences()).toEqual({
        interfaceLocale: 'en',
        speciesNamePreference: 'es-AR',
        manualInterfaceChoice: true,
        manualSpeciesChoice: false
      });

      // 2. Interface in Spanish + common names in English
      setUserPreferences({ interfaceLocale: 'es-419' });
      setUserPreferences({ speciesNamePreference: 'en' });
      expect(getUserPreferences()).toEqual({
        interfaceLocale: 'es-419',
        speciesNamePreference: 'en',
        manualInterfaceChoice: true,
        manualSpeciesChoice: true
      });

      // 3. Interface in Spanish + common names in Mexican Spanish
      setUserPreferences({ speciesNamePreference: 'es-MX' });
      expect(getUserPreferences()).toEqual({
        interfaceLocale: 'es-419',
        speciesNamePreference: 'es-MX',
        manualInterfaceChoice: true,
        manualSpeciesChoice: true
      });

      // Changing interface back to English must NOT touch Mexican Spanish common names
      setUserPreferences({ interfaceLocale: 'en' });
      expect(getUserPreferences().interfaceLocale).toBe('en');
      expect(getUserPreferences().speciesNamePreference).toBe('es-MX');
    });

    it('restores persisted manual preferences from localStorage across app reloads and migrates legacy es-CO safely', () => {
      const store = new Map<string, string>();
      const mockStorage = {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => {
          store.clear();
        }
      };
      vi.stubGlobal('window', { localStorage: mockStorage });
      vi.stubGlobal('navigator', {
        language: 'es-CL',
        languages: ['es-CL', 'es']
      });

      // Persist manual choices
      setUserPreferences({ interfaceLocale: 'en', speciesNamePreference: 'es-PE' });
      expect(store.get('ebird_wrapped_user_preferences_v1')).toBeDefined();

      // Even with a Chilean Spanish browser, reopening reads the persisted manual choices
      const restored = getUserPreferences();
      expect(restored.interfaceLocale).toBe('en');
      expect(restored.speciesNamePreference).toBe('es-PE');
      expect(restored.manualInterfaceChoice).toBe(true);
      expect(restored.manualSpeciesChoice).toBe(true);

      // Legacy payload with 'es-CO' and omitted manual flags
      store.set(
        'ebird_wrapped_user_preferences_v1',
        JSON.stringify({
          interfaceLocale: 'es-419',
          speciesNamePreference: 'es-CO'
        })
      );
      const migrated = getUserPreferences();
      expect(migrated.interfaceLocale).toBe('es-419');
      expect(migrated.speciesNamePreference).toBe('es-419');
      expect(migrated.manualInterfaceChoice).toBe(true);
      expect(migrated.manualSpeciesChoice).toBe(true);
    });

    it('never invokes geolocation APIs and never stores coordinates', () => {
      // Verify geolocation object is never touched by preferences
      const geolocationSpy = vi.fn();
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        vi.spyOn(navigator.geolocation, 'getCurrentPosition').mockImplementation(geolocationSpy);
      }

      setUserPreferences({ interfaceLocale: 'es-419', speciesNamePreference: 'es-CR' });
      const prefs = getUserPreferences();

      expect(geolocationSpy).not.toHaveBeenCalled();
      // Confirm preference structure contains no geographic coordinates
      expect((prefs as unknown as Record<string, unknown>).latitude).toBeUndefined();
      expect((prefs as unknown as Record<string, unknown>).longitude).toBeUndefined();
      expect((prefs as unknown as Record<string, unknown>).coordinates).toBeUndefined();
    });
  });

  describe('Subscription & Storage Resilience', () => {
    it('notifies registered listeners when preferences change', () => {
      const listener = vi.fn();
      const unsubscribe = subscribeUserPreferences(listener);

      setUserPreferences({ interfaceLocale: 'es-419' });
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          interfaceLocale: 'es-419',
          manualInterfaceChoice: true
        })
      );

      unsubscribe();
      setUserPreferences({ interfaceLocale: 'en' });
      expect(listener).toHaveBeenCalledTimes(1); // Not called after unsubscribe
    });

    it('falls back gracefully to in-memory state if localStorage throws', () => {
      const originalWindow = globalThis.window;
      const throwingStorage = {
        getItem: vi.fn(() => {
          throw new Error('QuotaExceededError or StorageDisabled');
        }),
        setItem: vi.fn(() => {
          throw new Error('QuotaExceededError or StorageDisabled');
        }),
        removeItem: vi.fn(() => {
          throw new Error('QuotaExceededError or StorageDisabled');
        }),
        clear: vi.fn()
      };

      // @ts-expect-error Mocking window environment for resilience test
      globalThis.window = { localStorage: throwingStorage };

      const updated = setUserPreferences({ interfaceLocale: 'es-419' });
      expect(updated.interfaceLocale).toBe('es-419');

      const retrieved = getUserPreferences();
      expect(retrieved.interfaceLocale).toBe('es-419');

      globalThis.window = originalWindow;
    });

    it('clears preferences on resetUserPreferences and restores defaults', () => {
      setUserPreferences({ interfaceLocale: 'es-419', speciesNamePreference: 'es-PE' });
      expect(getUserPreferences().interfaceLocale).toBe('es-419');

      resetUserPreferences();
      const fresh = getUserPreferences();
      expect(fresh.interfaceLocale).toBe('en');
      expect(fresh.speciesNamePreference).toBe('en');
      expect(fresh.manualInterfaceChoice).toBe(false);
      expect(fresh.manualSpeciesChoice).toBe(false);
    });
  });
});
