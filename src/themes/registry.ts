import { APP_CONFIG } from '../config/constants';
import { originalTheme } from './definitions/original.theme';
import { personalCollectionTheme } from './definitions/personalCollection.theme';
import type { ThemeConfig, ThemeId } from './types';

export const THEME_REGISTRY: Record<string, ThemeConfig> = {
  [originalTheme.id]: originalTheme,
  [personalCollectionTheme.id]: personalCollectionTheme
};

/**
 * Resolves an asset URL relative to Vite's configured BASE_URL.
 */
export function resolveAssetUrl(path: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Resolves the active theme.
 *
 * Rules:
 * 1. If explicitThemeId is provided, look up that theme (used for programmatic testing/preview).
 * 2. If a `?theme=` search parameter is present on window.location and matches a registered theme,
 *    use that theme across all environments (including production).
 * 3. When no parameter is present, strictly default to APP_CONFIG.activeThemeId ('personal-collection').
 * 4. Fall back safely to originalTheme if an unknown ID is provided.
 */
export function getActiveTheme(explicitThemeId?: ThemeId | string): ThemeConfig {
  if (explicitThemeId && THEME_REGISTRY[explicitThemeId]) {
    return THEME_REGISTRY[explicitThemeId];
  }

  if (typeof window !== 'undefined' && window.location?.search) {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryTheme = params.get('theme');
      if (queryTheme && THEME_REGISTRY[queryTheme]) {
        return THEME_REGISTRY[queryTheme];
      }
    } catch {
      // Ignore URL parsing errors and continue to configured default
    }
  }

  const configuredId = APP_CONFIG.activeThemeId;
  return THEME_REGISTRY[configuredId] ?? originalTheme;
}
