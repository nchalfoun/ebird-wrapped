/**
 * Module 07 — Taxonomy Catalog Loader & Runtime Cache
 *
 * Provides memoized, asynchronous and fault-tolerant loading of the canonical
 * eBird v2026 species and family taxonomy catalogs:
 * - Prefetches catalogs in the background when the app starts.
 * - Races loading against a bounded timeout during ingestion to prevent UI lag.
 * - Falls back safely to default resolvers if network or files are unavailable.
 * - Caches parsed resolvers in memory to guarantee sub-millisecond lookups.
 * - Lazy-loads regional Spanish deltas (public/data/taxonomy-regional/<locale>.json)
 *   only when the matching species-name preference is requested.
 */

import type { SpeciesNamePreference } from '../../preferences/userPreferences';
import {
  CentralizedSpeciesNameResolver,
  requiresRegionalDelta,
  type RegionalDeltaPayload,
  type ISpeciesNameResolver,
  type IFamilyNameResolver,
  type TaxonomySpeciesCatalogPayload,
  type TaxonomyFamiliesCatalogPayload,
  buildSpeciesNameResolverFromTaxonomy,
  CentralizedFamilyNameResolver,
  defaultSpeciesNameResolver,
  defaultFamilyNameResolver
} from './speciesNameResolver';

export interface TaxonomyResolversBundle {
  readonly speciesResolver: ISpeciesNameResolver;
  readonly familyResolver: IFamilyNameResolver;
  readonly isLoaded: boolean;
}

const DEFAULT_FALLBACK_BUNDLE: TaxonomyResolversBundle = {
  speciesResolver: defaultSpeciesNameResolver,
  familyResolver: defaultFamilyNameResolver,
  isLoaded: false
};

let cachedBundle: TaxonomyResolversBundle | null = null;
let cachedSpeciesPayload: TaxonomySpeciesCatalogPayload | null = null;
let cachedFamiliesPayload: TaxonomyFamiliesCatalogPayload | null = null;
let pendingCatalogPromise: Promise<TaxonomyResolversBundle> | null = null;
const pendingRegionalPromises = new Map<string, Promise<boolean>>();

export function getCachedTaxonomySpeciesPayload(): TaxonomySpeciesCatalogPayload | null {
  return cachedSpeciesPayload;
}

export function getCachedTaxonomyFamiliesPayload(): TaxonomyFamiliesCatalogPayload | null {
  return cachedFamiliesPayload;
}

export function getTaxonomySpeciesAssetUrl(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}data/taxonomy-species.json`;
}

export function getTaxonomyFamiliesAssetUrl(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}data/taxonomy-families.json`;
}

export function getTaxonomyRegionalAssetUrl(preference: SpeciesNamePreference): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}data/taxonomy-regional/${preference}.json`;
}

/**
 * Loads the species and families taxonomy catalogs asynchronously.
 * Memoized: Subsequent calls return the cached bundle immediately.
 */
export async function loadTaxonomyCatalogs(options?: {
  readonly fetchImpl?: typeof fetch;
  readonly speciesPayload?: TaxonomySpeciesCatalogPayload;
  readonly familiesPayload?: TaxonomyFamiliesCatalogPayload;
}): Promise<TaxonomyResolversBundle> {
  if (cachedBundle) {
    return cachedBundle;
  }

  // Pre-supplied payloads (useful for tests and SSR)
  if (options?.speciesPayload && options?.familiesPayload) {
    const speciesResolver = buildSpeciesNameResolverFromTaxonomy(options.speciesPayload);
    const familyResolver = new CentralizedFamilyNameResolver(options.familiesPayload);
    cachedSpeciesPayload = options.speciesPayload;
    cachedFamiliesPayload = options.familiesPayload;
    cachedBundle = {
      speciesResolver,
      familyResolver,
      isLoaded: true
    };
    return cachedBundle;
  }

  if (pendingCatalogPromise) {
    return pendingCatalogPromise;
  }

  pendingCatalogPromise = (async (): Promise<TaxonomyResolversBundle> => {
    try {
      let speciesPayload: TaxonomySpeciesCatalogPayload | null = null;
      let familiesPayload: TaxonomyFamiliesCatalogPayload | null = null;

      const isNode = typeof window === 'undefined' && typeof process !== 'undefined';
      const activeFetch = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);

      if (isNode && !options?.fetchImpl) {
        // Node / Vitest testing environment: load directly from disk
        try {
          const fs = await import(/* @vite-ignore */ 'node:fs/promises');
          const path = await import(/* @vite-ignore */ 'node:path');
          const cwd = process.cwd();
          const speciesPath = path.resolve(cwd, 'public/data/taxonomy-species.json');
          const familiesPath = path.resolve(cwd, 'public/data/taxonomy-families.json');

          const [speciesRaw, familiesRaw] = await Promise.all([
            fs.readFile(speciesPath, 'utf8'),
            fs.readFile(familiesPath, 'utf8')
          ]);

          speciesPayload = JSON.parse(speciesRaw) as TaxonomySpeciesCatalogPayload;
          familiesPayload = JSON.parse(familiesRaw) as TaxonomyFamiliesCatalogPayload;
        } catch {
          // If node fs fails, try activeFetch if available
        }
      }

      if ((!speciesPayload || !familiesPayload) && activeFetch) {
        const speciesUrl = getTaxonomySpeciesAssetUrl();
        const familiesUrl = getTaxonomyFamiliesAssetUrl();

        const [speciesRes, familiesRes] = await Promise.all([
          activeFetch(speciesUrl),
          activeFetch(familiesUrl)
        ]);

        if (speciesRes.ok && familiesRes.ok) {
          speciesPayload = (await speciesRes.json()) as TaxonomySpeciesCatalogPayload;
          familiesPayload = (await familiesRes.json()) as TaxonomyFamiliesCatalogPayload;
        }
      }

      if (speciesPayload?.taxa && familiesPayload?.families) {
        const speciesResolver = buildSpeciesNameResolverFromTaxonomy(speciesPayload);
        const familyResolver = new CentralizedFamilyNameResolver(familiesPayload);
        cachedSpeciesPayload = speciesPayload;
        cachedFamiliesPayload = familiesPayload;
        cachedBundle = {
          speciesResolver,
          familyResolver,
          isLoaded: true
        };
        return cachedBundle;
      }

      // If payload is incomplete or fetch returned non-ok status, return fallback
      return DEFAULT_FALLBACK_BUNDLE;
    } catch (err) {
      console.warn('[TaxonomyCatalogLoader] Failed to load taxonomy catalogs, using fallback resolvers:', err);
      return DEFAULT_FALLBACK_BUNDLE;
    } finally {
      pendingCatalogPromise = null;
    }
  })();

  return pendingCatalogPromise;
}

/**
 * Awaits taxonomy catalog loading with a bounded timeout to prevent blocking.
 * If the catalog fails to load within timeoutMs, returns the fallback bundle.
 */
export async function waitForTaxonomyCatalogs(
  timeoutMs = 3000,
  options?: { fetchImpl?: typeof fetch }
): Promise<TaxonomyResolversBundle> {
  if (cachedBundle) {
    return cachedBundle;
  }

  const loadPromise = loadTaxonomyCatalogs(options);

  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<TaxonomyResolversBundle>((resolve) => {
    timer = setTimeout(() => {
      resolve(cachedBundle ?? DEFAULT_FALLBACK_BUNDLE);
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([loadPromise, timeoutPromise]);
    return result;
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

/**
 * Fire-and-forget prefetch to start downloading catalogs in the background
 * immediately (e.g., when the user lands on the upload page).
 */
export function prefetchTaxonomyCatalogs(options?: { fetchImpl?: typeof fetch }): void {
  if (!cachedBundle && !pendingCatalogPromise) {
    void loadTaxonomyCatalogs(options).catch(() => {
      // Ignored: errors logged in loader
    });
  }
}

/**
 * Returns current resolvers synchronously (cached if loaded, otherwise fallback).
 */
export function getTaxonomyResolversSync(): TaxonomyResolversBundle {
  return cachedBundle ?? DEFAULT_FALLBACK_BUNDLE;
}

/**
 * Test helper to clear catalog cache and pending promises.
 */
export function resetTaxonomyCatalogCacheForTesting(): void {
  cachedBundle = null;
  cachedSpeciesPayload = null;
  cachedFamiliesPayload = null;
  pendingCatalogPromise = null;
  pendingRegionalPromises.clear();
}

/**
 * Lazy-loads the regional Spanish delta for a species-name preference and registers it
 * in the active species resolver. Resolves `true` when the preference can be served
 * (non-regional preferences, es-AR and es-ES are always served by the base catalog) and
 * `false` when the base catalog or the delta is unavailable; in that case resolution keeps
 * using the safe global Spanish -> English -> scientific fallback, and a later call retries.
 */
export function loadRegionalSpeciesNames(
  preference: SpeciesNamePreference,
  options?: {
    readonly fetchImpl?: typeof fetch;
    /** Pre-supplied delta (tests / SSR). */
    readonly payload?: RegionalDeltaPayload;
  }
): Promise<boolean> {
  if (!requiresRegionalDelta(preference)) {
    return Promise.resolve(true);
  }
  const pending = pendingRegionalPromises.get(preference);
  if (pending) {
    return pending;
  }

  const task = (async (): Promise<boolean> => {
    try {
      const bundle = await loadTaxonomyCatalogs(
        options?.fetchImpl ? { fetchImpl: options.fetchImpl } : undefined
      );
      const resolver = bundle.speciesResolver;
      if (!bundle.isLoaded || !(resolver instanceof CentralizedSpeciesNameResolver)) {
        return false;
      }
      if (resolver.hasRegionalCatalog(preference)) {
        return true;
      }

      let payload: RegionalDeltaPayload | null = options?.payload ?? null;
      const isNode = typeof window === 'undefined' && typeof process !== 'undefined';
      const activeFetch = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);

      if (!payload && isNode) {
        try {
          const fs = await import(/* @vite-ignore */ 'node:fs/promises');
          const path = await import(/* @vite-ignore */ 'node:path');
          const file = path.resolve(
            process.cwd(),
            `public/data/taxonomy-regional/${preference}.json`
          );
          payload = JSON.parse(await fs.readFile(file, 'utf8')) as RegionalDeltaPayload;
        } catch {
          // fall through to fetch
        }
      }

      if (!payload && activeFetch) {
        const res = await activeFetch(getTaxonomyRegionalAssetUrl(preference));
        if (res.ok) {
          payload = (await res.json()) as RegionalDeltaPayload;
        }
      }

      if (!payload?.names) {
        return false;
      }
      resolver.registerRegionalCatalogByCode(preference, payload.names);
      return true;
    } catch (err) {
      console.warn(
        `[TaxonomyCatalogLoader] Failed to load regional names for ${preference}; using global Spanish fallback:`,
        err
      );
      return false;
    }
  })();

  pendingRegionalPromises.set(preference, task);
  // A failed attempt must not be cached, so a later call can recover.
  void task.then((ok) => {
    if (!ok && pendingRegionalPromises.get(preference) === task) {
      pendingRegionalPromises.delete(preference);
    }
  });
  return task;
}

/**
 * Awaits the base catalogs plus the regional delta for `preference` with a bounded timeout.
 * Never rejects; resolves `false` when the regional names are not (yet) available.
 */
export async function waitForSpeciesNamePreferenceCatalog(
  preference: SpeciesNamePreference,
  timeoutMs = 3000,
  options?: { readonly fetchImpl?: typeof fetch }
): Promise<boolean> {
  if (!requiresRegionalDelta(preference)) {
    return true;
  }
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  try {
    return await Promise.race([loadRegionalSpeciesNames(preference, options), timeout]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}
