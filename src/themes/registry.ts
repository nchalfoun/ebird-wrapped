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
 * 2. If running in development mode (import.meta.env.DEV) and a `?theme=` search parameter
 *    is present on window.location, allow that theme.
 * 3. In all other cases (including all production builds), strictly use APP_CONFIG.activeThemeId.
 * 4. Fall back safely to originalTheme if an unknown ID is provided.
 */
export function getActiveTheme(explicitThemeId?: ThemeId | string): ThemeConfig {
  if (explicitThemeId && THEME_REGISTRY[explicitThemeId]) {
    return THEME_REGISTRY[explicitThemeId];
  }

  const isDev =
    typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);

  if (isDev && typeof window !== 'undefined' && window.location?.search) {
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
