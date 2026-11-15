export type HuashuTaxonConcept =
  | 'same'
  | 'broadened'
  | 'narrowed'
  | 'split'
  | 'new';

export type HuashuMigrationValue =
  | 'sedentary'
  | 'partially migratory'
  | 'migratory';

export interface HuashuCompactSpeciesRecord {
  /** Scientific name in AviList v2026 */
  readonly s: string;
  /** AviList vs IOC 15.2 / eBird taxonomic concept compatibility */
  readonly tc: HuashuTaxonConcept;
  /** eBird 6-letter species code (omitted when eBird delimits differently) */
  readonly e?: string;
  /** Body mass in grams (AVONET) */
  readonly m?: number;
  /** Migration status (AVONET) */
  readonly g?: HuashuMigrationValue;
  /** Trophic level (AVONET) */
  readonly tl?: string;
  /** Trophic niche (AVONET) */
  readonly tn?: string;
  /** True when AVONET traits were imputed from related species */
  readonly inf?: boolean;
  /** IUCN Red List status (AviList v2026 / BirdLife v10) */
  readonly c?: string;
}

export interface HuashuTraitsMetadata {
  readonly sourceRepository: string;
  readonly sourceFile: string;
  readonly sourceVersion: string;
  readonly taxonomy: string;
  readonly dataLicense: string;
  readonly speciesCount: number;
  readonly aliasesCount: number;
}

export interface HuashuTraitsPayload {
  readonly metadata: HuashuTraitsMetadata;
  readonly species: readonly HuashuCompactSpeciesRecord[];
  readonly aliases?: Readonly<Record<string, string>>;
}

export interface HuashuTraitsCatalog {
  readonly metadata: HuashuTraitsMetadata;
  readonly byLowerSci: ReadonlyMap<string, HuashuCompactSpeciesRecord>;
  readonly byEbirdCode: ReadonlyMap<string, HuashuCompactSpeciesRecord>;
  readonly aliases: ReadonlyMap<string, string>;
}

export type HuashuResolutionResult =
  | {
      readonly status: 'resolved';
      readonly resolvedScientificName: string;
      readonly ebirdId: string;
      readonly record: HuashuCompactSpeciesRecord;
    }
  | {
      readonly status: 'unresolved';
      readonly reason:
        | 'invalid_binomial'
        | 'not_in_huashu'
        | 'incompatible_taxon_concept'
        | 'missing_ebird_id';
      readonly record: null;
    };

let cachedCatalog: HuashuTraitsCatalog | null = null;
let pendingCatalogPromise: Promise<HuashuTraitsCatalog | null> | null = null;

export function getHuashuTraitsAssetUrl(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}data/huashu-traits.json`;
}

export function buildHuashuTraitsCatalog(
  payload: HuashuTraitsPayload
): HuashuTraitsCatalog {
  const byLowerSci = new Map<string, HuashuCompactSpeciesRecord>();
  const byEbirdCode = new Map<string, HuashuCompactSpeciesRecord>();

  for (const record of payload.species) {
    if (!record.s) continue;
    byLowerSci.set(record.s.trim().toLowerCase(), record);
    if (record.e) {
      byEbirdCode.set(record.e.trim().toLowerCase(), record);
    }
  }

  const aliases = new Map<string, string>();
  if (payload.aliases) {
    for (const [aliasLower, targetSci] of Object.entries(payload.aliases)) {
      if (aliasLower && targetSci) {
        aliases.set(aliasLower.trim().toLowerCase(), targetSci.trim());
      }
    }
  }

  return {
    metadata: payload.metadata,
    byLowerSci,
    byEbirdCode,
    aliases
  };
}

function isHuashuCatalog(
  value: HuashuTraitsPayload | HuashuTraitsCatalog
): value is HuashuTraitsCatalog {
  return 'byLowerSci' in value && value.byLowerSci instanceof Map;
}

/**
 * Populates or clears the in-memory Huashu traits catalog cache.
 * Useful for deterministic testing or pre-loaded environments.
 */
export function setHuashuTraitsCatalog(
  input: HuashuTraitsPayload | HuashuTraitsCatalog | null
): HuashuTraitsCatalog | null {
  if (input === null) {
    cachedCatalog = null;
    pendingCatalogPromise = null;
    return null;
  }
  cachedCatalog = isHuashuCatalog(input) ? input : buildHuashuTraitsCatalog(input);
  pendingCatalogPromise = null;
  return cachedCatalog;
}

/**
 * Returns the cached Huashu traits catalog if already loaded into memory.
 */
export function getCachedHuashuTraitsCatalog(): HuashuTraitsCatalog | null {
  return cachedCatalog;
}

/**
 * Loads `public/data/huashu-traits.json` on demand via `fetch` and caches it in memory.
 * Never throws if the asset is unavailable; returns `null` so the rest of the deck still renders.
 */
export async function loadHuashuTraitsCatalog(
  fetchImpl?: typeof fetch
): Promise<HuashuTraitsCatalog | null> {
  if (cachedCatalog) {
    return cachedCatalog;
  }
  if (pendingCatalogPromise) {
    return pendingCatalogPromise;
  }

  const activeFetch =
    fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!activeFetch) {
    return null;
  }

  const assetUrl = getHuashuTraitsAssetUrl();
  pendingCatalogPromise = (async () => {
    try {
      if (fetchImpl) {
        const response = await fetchImpl(assetUrl);
        if (!response.ok) {
          return null;
        }
        const payload = (await response.json()) as HuashuTraitsPayload;
        if (!payload || !Array.isArray(payload.species)) {
          return null;
        }
        cachedCatalog = buildHuashuTraitsCatalog(payload);
        return cachedCatalog;
      }

      if (typeof window === 'undefined' && typeof process !== 'undefined') {
        try {
          const fs = await import(/* @vite-ignore */ 'node:fs/promises');
          const path = await import(/* @vite-ignore */ 'node:path');
          const filePath = path.resolve(process.cwd(), 'public/data/huashu-traits.json');
          const raw = await fs.readFile(filePath, 'utf8');
          const payload = JSON.parse(raw) as HuashuTraitsPayload;
          if (payload && Array.isArray(payload.species)) {
            cachedCatalog = buildHuashuTraitsCatalog(payload);
            return cachedCatalog;
          }
        } catch {
          // Fall through to activeFetch
        }
      }

      if (!activeFetch) {
        return null;
      }

      const response = await activeFetch(assetUrl);
      if (!response.ok) {
        return null;
      }
      const payload = (await response.json()) as HuashuTraitsPayload;
      if (!payload || !Array.isArray(payload.species)) {
        return null;
      }
      cachedCatalog = buildHuashuTraitsCatalog(payload);
      return cachedCatalog;
    } catch {
      return null;
    } finally {
      pendingCatalogPromise = null;
    }
  })();

  return pendingCatalogPromise;
}

function normalizeStrictBinomial(speciesBinomial: string): string | null {
  const words = speciesBinomial.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) {
    return null;
  }
  const genus = words[0]!;
  const epithet = words[1]!;
  if (!/^[A-Z][a-zA-Z-]+$/.test(genus) || !/^[a-z][a-z-]+$/.test(epithet)) {
    return null;
  }
  return `${genus} ${epithet}`;
}

/**
 * Strictly resolves an observed eBird species binomial against Huashu AviList v2026:
 * - Never matches by partial genus, common name, or unverified fuzzy similarity.
 * - Accepts aliases only from verified concept-preserving synonyms (`aliases`).
 * - Rejects any entry where `taxonConcept !== 'same'` or `ids.ebird` is omitted/null.
 */
export function resolveHuashuSpecies(
  speciesBinomial: string,
  catalog: HuashuTraitsCatalog
): HuashuResolutionResult {
  const normalized = normalizeStrictBinomial(speciesBinomial);
  if (!normalized) {
    return { status: 'unresolved', reason: 'invalid_binomial', record: null };
  }

  const lower = normalized.toLowerCase();
  let matched = catalog.byLowerSci.get(lower);

  if (!matched) {
    const mappedSci = catalog.aliases.get(lower);
    if (mappedSci) {
      matched = catalog.byLowerSci.get(mappedSci.toLowerCase());
    }
  }

  if (!matched) {
    return { status: 'unresolved', reason: 'not_in_huashu', record: null };
  }

  if (matched.tc !== 'same') {
    return {
      status: 'unresolved',
      reason: 'incompatible_taxon_concept',
      record: null
    };
  }

  if (!matched.e) {
    return {
      status: 'unresolved',
      reason: 'missing_ebird_id',
      record: null
    };
  }

  return {
    status: 'resolved',
    resolvedScientificName: matched.s,
    ebirdId: matched.e,
    record: matched
  };
}
