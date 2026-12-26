import type { StickerResolution, StickerResolutionMethod } from '../../types/story';
import {
  HUASHU_CDN,
  cleanAssetPath,
  getPrimaryCdnUrl,
  getMirrorCdnUrl,
  getStickerAvailability,
  recordStickerAvailability,
  verifyStickerAvailability,
  clearStickerAvailabilityCache
} from './stickerAvailability';
import {
  getCachedTaxonomySpeciesPayload,
  loadTaxonomyCatalogs,
  waitForTaxonomyCatalogs
} from '../07-taxonomy-resolver/taxonomyCatalogLoader';
import {
  getCachedHuashuTraitsCatalog,
  loadHuashuTraitsCatalog,
  type HuashuTraitsPayload
} from '../07-taxonomy-resolver/huashuTraits';
import type {
  TaxonomySpeciesCatalogPayload,
  TaxonomyTaxonEntry
} from '../07-taxonomy-resolver/speciesNameResolver';

export {
  HUASHU_CDN,
  getPrimaryCdnUrl,
  getMirrorCdnUrl,
  getStickerAvailability,
  recordStickerAvailability,
  verifyStickerAvailability,
  clearStickerAvailabilityCache,
  cleanAssetPath
};

export interface HuashuManifestSpeciesEntry {
  readonly id: string;
  readonly scientificName: string;
  readonly commonNameEn: string;
  readonly order: string | null;
  readonly family: string | null;
  readonly ebirdCode: string | null;
  readonly avibaseId: string | null;
  readonly assetPath: string;
  readonly isBundledLocally: boolean;
  readonly matchLevel: 'species';
  readonly badgeLabelEn: string;
  readonly source: string;
  readonly artist: string;
  readonly license: string;
  readonly attributionText: string;
}

export interface HuashuStickerManifestSchema {
  readonly metadata: {
    readonly version: string;
    readonly taxonomy: string;
    readonly sourceRepository: string;
    readonly credit: string;
    readonly stickerLicense: string;
    readonly dataLicense: string;
    readonly bundledProtagonistStickersCount: number;
    readonly catalogedSpeciesCount: number;
  };
  readonly species: Readonly<Record<string, HuashuManifestSpeciesEntry>>;
  readonly crosswalk: Readonly<Record<string, string>>;
  readonly ebirdCodeMap: Readonly<Record<string, string>>;
}

export interface GlobalTaxonRecord {
  readonly code?: string;
  readonly sci: string;
  readonly cat?: string;
  readonly order?: string;
  readonly family?: string;
}

export let HUASHU_MANIFEST: HuashuStickerManifestSchema | null = null;

let cachedManifest: HuashuStickerManifestSchema | null = null;
let pendingManifestPromise: Promise<HuashuStickerManifestSchema | null> | null = null;
let autoDiskSyncEnabled = true;

let SPECIES_BY_LOWER_SCI: ReadonlyMap<string, HuashuManifestSpeciesEntry> = new Map();
let CROSSWALK_BY_LOWER_SCI: ReadonlyMap<string, string> = new Map();
let SPECIES_BY_LOWER_COMMON: ReadonlyMap<string, HuashuManifestSpeciesEntry> = new Map();

// Global Huashu & Clements taxonomy indexes (11,011 Huashu species & 18,631 taxa)
const TAXONOMY_SPECIES_BY_LOWER_SCI = new Map<string, GlobalTaxonRecord>();
const TAXONOMY_SPECIES_BY_CODE = new Map<string, GlobalTaxonRecord>();
const HUASHU_VALID_SPECIES_SET = new Set<string>();
const HUASHU_VALID_CODES_SET = new Set<string>();

function applyManifest(payload: HuashuStickerManifestSchema): void {
  cachedManifest = payload;
  HUASHU_MANIFEST = payload;
  SPECIES_BY_LOWER_SCI = new Map(
    Object.values(payload.species || {}).map((entry) => [
      entry.scientificName.toLowerCase(),
      entry
    ])
  );
  CROSSWALK_BY_LOWER_SCI = new Map(
    Object.entries(payload.crosswalk || {}).map(([fromSci, toSci]) => [
      fromSci.toLowerCase(),
      toSci
    ])
  );
  SPECIES_BY_LOWER_COMMON = new Map(
    Object.values(payload.species || {}).map((entry) => [
      entry.commonNameEn.toLowerCase(),
      entry
    ])
  );
}

export function applyTaxonomySpeciesIndex(
  taxa: Readonly<Record<string, TaxonomyTaxonEntry | GlobalTaxonRecord>>
): void {
  TAXONOMY_SPECIES_BY_LOWER_SCI.clear();
  TAXONOMY_SPECIES_BY_CODE.clear();

  for (const [key, entry] of Object.entries(taxa)) {
    if (!entry.sci) continue;
    const normKey = key.toLowerCase().trim();
    const record: GlobalTaxonRecord = {
      code: entry.code,
      sci: entry.sci,
      cat: entry.cat,
      order: entry.order ?? undefined,
      family: entry.family ?? undefined
    };
    TAXONOMY_SPECIES_BY_LOWER_SCI.set(normKey, record);
    TAXONOMY_SPECIES_BY_LOWER_SCI.set(entry.sci.toLowerCase().trim(), record);
    if (entry.code) {
      TAXONOMY_SPECIES_BY_CODE.set(entry.code.toLowerCase().trim(), record);
    }
  }
}

export function applyHuashuTraitsIndex(
  species: ReadonlyArray<{ readonly s: string; readonly e?: string }>
): void {
  HUASHU_VALID_SPECIES_SET.clear();
  HUASHU_VALID_CODES_SET.clear();

  for (const sp of species) {
    if (!sp.s) continue;
    HUASHU_VALID_SPECIES_SET.add(sp.s.toLowerCase().trim());
    if (sp.e) {
      HUASHU_VALID_CODES_SET.add(sp.e.toLowerCase().trim());
    }
  }
}

export function getStickerManifestAssetUrl(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}data/sticker-manifest.json`;
}

export function isStickerManifestLoaded(): boolean {
  return cachedManifest !== null;
}

export function getCachedStickerManifest(): HuashuStickerManifestSchema | null {
  return cachedManifest;
}

export function setAutoDiskSyncEnabledForTesting(enabled: boolean): void {
  autoDiskSyncEnabled = enabled;
}

export function setStickerManifest(
  input: HuashuStickerManifestSchema | null
): HuashuStickerManifestSchema | null {
  if (input === null) {
    cachedManifest = null;
    HUASHU_MANIFEST = null;
    pendingManifestPromise = null;
    SPECIES_BY_LOWER_SCI = new Map();
    CROSSWALK_BY_LOWER_SCI = new Map();
    SPECIES_BY_LOWER_COMMON = new Map();
    return null;
  }
  applyManifest(input);
  pendingManifestPromise = null;
  return cachedManifest;
}

export function clearStickerManifestCache(): void {
  setStickerManifest(null);
}

export function clearStickerResolverCache(): void {
  clearStickerManifestCache();
  TAXONOMY_SPECIES_BY_LOWER_SCI.clear();
  TAXONOMY_SPECIES_BY_CODE.clear();
  HUASHU_VALID_SPECIES_SET.clear();
  HUASHU_VALID_CODES_SET.clear();
  clearStickerAvailabilityCache();
}

/**
 * Initializes the sticker resolver with explicit in-memory payloads (ideal for unit testing).
 */
export function initStickerResolver(payloads: {
  readonly manifest?: HuashuStickerManifestSchema | null;
  readonly taxonomySpecies?: TaxonomySpeciesCatalogPayload | null;
  readonly huashuTraits?: HuashuTraitsPayload | null;
}): void {
  if (payloads.manifest !== undefined) {
    setStickerManifest(payloads.manifest);
  }
  if (payloads.taxonomySpecies?.taxa) {
    applyTaxonomySpeciesIndex(payloads.taxonomySpecies.taxa);
  }
  if (payloads.huashuTraits?.species) {
    applyHuashuTraitsIndex(payloads.huashuTraits.species);
  }
}

/**
 * Loads `public/data/sticker-manifest.json` on demand via `fetch` (or disk in Node) and caches it in memory.
 * Deduplicates concurrent network requests using a shared singleton promise.
 * Never throws if the asset is unavailable; returns `null` so deck rendering gracefully falls back to unmatched.
 */
export async function loadStickerManifest(
  fetchImpl?: typeof fetch
): Promise<HuashuStickerManifestSchema | null> {
  if (cachedManifest) {
    return cachedManifest;
  }
  if (pendingManifestPromise) {
    return pendingManifestPromise;
  }

  pendingManifestPromise = (async (): Promise<HuashuStickerManifestSchema | null> => {
    try {
      // 1. If custom fetchImpl provided (e.g. mock fetch in unit tests), use it directly
      if (fetchImpl) {
        const assetUrl = getStickerManifestAssetUrl();
        const response = await fetchImpl(assetUrl);
        if (!response.ok) {
          return null;
        }
        const payload = (await response.json()) as HuashuStickerManifestSchema;
        if (!payload || !payload.species) {
          return null;
        }
        applyManifest(payload);
        return cachedManifest;
      }

      // 2. If running under Node.js without custom fetch, load directly from disk
      if (typeof window === 'undefined' && typeof process !== 'undefined') {
        const nodeProcess = (globalThis as unknown as {
          process?: {
            getBuiltinModule?: (m: string) => unknown;
            cwd?: () => string;
          };
        }).process;
        if (nodeProcess && typeof nodeProcess.getBuiltinModule === 'function') {
          try {
            const fsModule = nodeProcess.getBuiltinModule('node:fs') as {
              existsSync: (p: string) => boolean;
              promises?: { readFile: (p: string, enc: string) => Promise<string> };
            };
            const pathModule = nodeProcess.getBuiltinModule('node:path') as {
              resolve: (...args: string[]) => string;
            };
            if (fsModule && pathModule && fsModule.promises) {
              const cwd = typeof nodeProcess.cwd === 'function' ? nodeProcess.cwd() : '.';
              const manifestPath = pathModule.resolve(cwd, 'public/data/sticker-manifest.json');
              if (fsModule.existsSync(manifestPath)) {
                const raw = await fsModule.promises.readFile(manifestPath, 'utf8');
                const payload = JSON.parse(raw) as HuashuStickerManifestSchema;
                applyManifest(payload);
                return cachedManifest;
              }
            }
          } catch {
            // Fall through to activeFetch
          }
        }
      }

      // 3. Browser runtime: use global fetch
      if (typeof fetch === 'function') {
        const assetUrl = getStickerManifestAssetUrl();
        const response = await fetch(assetUrl);
        if (!response.ok) {
          return null;
        }
        const payload = (await response.json()) as HuashuStickerManifestSchema;
        if (!payload || !payload.species) {
          return null;
        }
        applyManifest(payload);
        return cachedManifest;
      }

      return null;
    } catch {
      return null;
    } finally {
      pendingManifestPromise = null;
    }
  })();

  return pendingManifestPromise;
}

/**
 * Loads all catalogs required for global Huashu sticker resolution in one coordinated call:
 * - Sticker manifest (634 species, local bundled)
 * - Taxonomy species catalog (18,631 taxa)
 * - Huashu traits catalog (11,011 species)
 *
 * Ensures deterministic in-memory lookup before story cards are generated.
 */
export async function loadStickerResolverCatalogs(
  fetchImpl?: typeof fetch,
  timeoutMs = 3000
): Promise<boolean> {
  const [manifest, , traits] = await Promise.all([
    loadStickerManifest(fetchImpl),
    waitForTaxonomyCatalogs(timeoutMs, fetchImpl ? { fetchImpl } : undefined),
    loadHuashuTraitsCatalog(fetchImpl)
  ]);

  const taxSpecies = getCachedTaxonomySpeciesPayload();
  if (taxSpecies?.taxa) {
    applyTaxonomySpeciesIndex(taxSpecies.taxa);
  } else {
    // If taxonomy catalogs timed out or are still loading in the background,
    // ensure the sticker index is applied as soon as the background load completes.
    void loadTaxonomyCatalogs(fetchImpl ? { fetchImpl } : undefined)
      .then((bundle) => {
        if (bundle.isLoaded) {
          const lateTaxSpecies = getCachedTaxonomySpeciesPayload();
          if (lateTaxSpecies?.taxa) {
            applyTaxonomySpeciesIndex(lateTaxSpecies.taxa);
          }
        }
      })
      .catch(() => {
        // Ignore background errors; fallback resolvers are already active
      });
  }

  const traitsCat = traits ?? getCachedHuashuTraitsCatalog();
  if (traitsCat) {
    const speciesList: Array<{ s: string; e?: string }> = [];
    traitsCat.byLowerSci.forEach((record) => {
      speciesList.push({ s: record.s, e: record.e });
    });
    applyHuashuTraitsIndex(speciesList);
  }

  return Boolean(manifest !== null);
}

function ensureManifestLoadedSyncInNode(): void {
  if (cachedManifest || !autoDiskSyncEnabled) {
    return;
  }
  if (typeof window === 'undefined' && typeof process !== 'undefined') {
    try {
      const nodeProcess = (globalThis as unknown as {
        process?: {
          getBuiltinModule?: (m: string) => unknown;
          cwd?: () => string;
        };
      }).process;
      if (nodeProcess && typeof nodeProcess.getBuiltinModule === 'function') {
        const fsModule = nodeProcess.getBuiltinModule('node:fs') as {
          existsSync: (p: string) => boolean;
          readFileSync: (p: string, enc: string) => string;
        };
        const pathModule = nodeProcess.getBuiltinModule('node:path') as {
          resolve: (...args: string[]) => string;
        };
        if (fsModule && pathModule) {
          const cwd = typeof nodeProcess.cwd === 'function' ? nodeProcess.cwd() : '.';
          const manifestPath = pathModule.resolve(cwd, 'public/data/sticker-manifest.json');
          if (fsModule.existsSync(manifestPath)) {
            const raw = fsModule.readFileSync(manifestPath, 'utf8');
            const payload = JSON.parse(raw) as HuashuStickerManifestSchema;
            applyManifest(payload);
          }
        }
      }
    } catch {
      // Ignore
    }
  }
}

function ensureGlobalCatalogsLoadedSyncInNode(): void {
  ensureManifestLoadedSyncInNode();
  if (TAXONOMY_SPECIES_BY_LOWER_SCI.size > 0 || !autoDiskSyncEnabled) {
    return;
  }
  if (typeof window === 'undefined' && typeof process !== 'undefined') {
    try {
      const nodeProcess = (globalThis as unknown as {
        process?: {
          getBuiltinModule?: (m: string) => unknown;
          cwd?: () => string;
        };
      }).process;
      if (nodeProcess && typeof nodeProcess.getBuiltinModule === 'function') {
        const fsModule = nodeProcess.getBuiltinModule('node:fs') as {
          existsSync: (p: string) => boolean;
          readFileSync: (p: string, enc: string) => string;
        };
        const pathModule = nodeProcess.getBuiltinModule('node:path') as {
          resolve: (...args: string[]) => string;
        };
        if (fsModule && pathModule) {
          const cwd = typeof nodeProcess.cwd === 'function' ? nodeProcess.cwd() : '.';
          const taxPath = pathModule.resolve(cwd, 'public/data/taxonomy-species.json');
          const traitsPath = pathModule.resolve(cwd, 'public/data/huashu-traits.json');

          if (fsModule.existsSync(taxPath)) {
            const rawTax = fsModule.readFileSync(taxPath, 'utf8');
            const taxPayload = JSON.parse(rawTax) as { taxa?: Record<string, TaxonomyTaxonEntry> };
            if (taxPayload?.taxa) {
              applyTaxonomySpeciesIndex(taxPayload.taxa);
            }
          }
          if (fsModule.existsSync(traitsPath)) {
            const rawTraits = fsModule.readFileSync(traitsPath, 'utf8');
            const traitsPayload = JSON.parse(rawTraits) as {
              species?: Array<{ readonly s: string; readonly e?: string }>;
            };
            if (traitsPayload?.species) {
              applyHuashuTraitsIndex(traitsPayload.species);
            }
          }
        }
      }
    } catch {
      // Ignore
    }
  }
}

export const HUASHU_ATTRIBUTION = {
  creditText: 'Bird stickers: huashu-bird-sticker by Huashu, CC BY 4.0',
  repositoryUrl: 'https://github.com/alchaincyf/huashu-bird-sticker',
  licenseName: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
} as const;

export function getStickerCatalogStats(): {
  readonly catalogedSpeciesCount: number;
  readonly bundledProtagonistStickersCount: number;
  readonly crosswalkSynonymsCount: number;
  readonly globalHuashuSpeciesCount: number;
  readonly attributionText: string;
} {
  ensureGlobalCatalogsLoadedSyncInNode();
  const manifest = cachedManifest;
  return {
    catalogedSpeciesCount: manifest ? Object.keys(manifest.species).length : 0,
    bundledProtagonistStickersCount: manifest
      ? manifest.metadata.bundledProtagonistStickersCount
      : 0,
    crosswalkSynonymsCount: manifest
      ? Object.keys(manifest.crosswalk).length
      : 0,
    globalHuashuSpeciesCount: HUASHU_VALID_SPECIES_SET.size,
    attributionText: HUASHU_ATTRIBUTION.creditText
  };
}

function escapeAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function getStickerUrl(assetPath: string): string {
  const cleanAsset = cleanAssetPath(assetPath);
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${cleanAsset}`;
}

function buildImgMarkup(
  imageUrl: string,
  commonName: string,
  scientificName: string,
  assetPath: string
): string {
  const cleanAsset = cleanAssetPath(assetPath);
  const primaryCdn = getPrimaryCdnUrl(cleanAsset);
  const mirrorCdn = getMirrorCdnUrl(cleanAsset);
  return `<img src="${escapeAttr(imageUrl)}" data-raw-src="${escapeAttr(imageUrl)}" data-cdn-src="${escapeAttr(primaryCdn)}" data-mirror-src="${escapeAttr(mirrorCdn)}" data-asset-path="${escapeAttr(cleanAsset)}" alt="${escapeAttr(`${commonName} (${scientificName})`)}" class="w-full h-full object-contain drop-shadow-md select-none" loading="lazy" decoding="async" onerror="if (this.dataset.mirrorSrc && !this.dataset.failedMirror) { this.dataset.failedMirror = 'true'; this.src = this.dataset.mirrorSrc; } else { this.onerror = null; if (this.parentElement) this.parentElement.style.display = 'none'; else this.style.display = 'none'; }" />`;
}

function buildUnmatchedResolution(
  speciesBinomial: string,
  commonName: string
): StickerResolution {
  return {
    speciesBinomial,
    resolvedScientificName: speciesBinomial,
    huashuId: null,
    ebirdCode: null,
    avibaseId: null,
    commonName,
    matchLevel: 'unmatched',
    resolvedVia: 'unmatched',
    isExactSpeciesMatch: false,
    isBundledLocally: false,
    badgeLabelEn: 'Unmatched species (no Huashu sticker found)',
    assetPath: '',
    imageUrl: null,
    svgMarkup: '',
    source: HUASHU_ATTRIBUTION.repositoryUrl,
    sourceUrl: HUASHU_ATTRIBUTION.repositoryUrl,
    artist: 'Huashu',
    license: HUASHU_ATTRIBUTION.licenseName,
    attributionText: HUASHU_ATTRIBUTION.creditText
  };
}

/**
 * Derives the canonical upstream WebP path in `alchaincyf/huashu-bird-sticker`
 * strictly respecting exact directory and filename casing:
 * `stickers/{Order}/{Family}/{Genus}_{species}.webp`
 */
function deriveCanonicalHuashuAssetPath(
  order: string,
  family: string,
  scientificName: string
): string | null {
  const cleanOrder = order.trim();
  const cleanFamily = family.trim();
  const words = scientificName.trim().split(/\s+/).filter(Boolean);

  if (words.length < 2 || !cleanOrder || !cleanFamily) {
    return null;
  }

  // Exact upstream casing:
  // Order: Capitalized (e.g. Cuculiformes, Apodiformes, Passeriformes)
  // Family: Capitalized (e.g. Cuculidae, Trochilidae, Apodidae)
  // Genus: Capitalized (e.g. Guira, Chlorostilbon, Chaetura)
  // Epithet: Lowercase (e.g. guira, lucidus, pelagica)
  const genus = words[0]!.charAt(0).toUpperCase() + words[0]!.slice(1).toLowerCase();
  const epithet = words[1]!.toLowerCase();

  return `stickers/${cleanOrder}/${cleanFamily}/${genus}_${epithet}.webp`;
}

/**
 * Module 12 — Huashu Bird Sticker Resolver
 *
 * Resolves an eBird species binomial (and optional taxonomic eBird species code)
 * against:
 *   1. Local/cataloged manifest (`public/data/sticker-manifest.json`, 634 species, 96 bundled local)
 *   2. Global Huashu library (11,011 species, AviList v2026 + eBird/Clements v2026 taxonomy)
 *
 * Prioritizes:
 *   1. Exact scientific name (`scientific_name`)
 *   2. Nomenclature crosswalk (`crosswalk_synonym`)
 *   3. Taxonomic eBird species code (`ebird_code`)
 *   4. English common name (`common_name`)
 *
 * Never generates synthetic SVGs or substitutes generic family silhouettes for a specific species.
 */
function isNonSpeciesTaxon(scientificName: string, commonName: string): boolean {
  const sci = scientificName.trim();
  const lowerSci = sci.toLowerCase();
  const lowerCommon = (commonName || '').toLowerCase();

  return (
    /\b(sp\.|spuh|slash|hybrid)\b/i.test(lowerSci) ||
    /\b(sp\.|spuh|slash|hybrid)\b/i.test(lowerCommon) ||
    /\s+x\s+/i.test(sci) ||
    lowerSci.startsWith('x ') ||
    sci.includes('/') ||
    sci.includes('[') ||
    sci.includes(']')
  );
}

export function resolveBirdSticker(
  speciesBinomial: string,
  commonName: string,
  _familyLabel: string | null = null,
  ebirdCode: string | null = null
): StickerResolution {
  if (isNonSpeciesTaxon(speciesBinomial, commonName)) {
    return buildUnmatchedResolution(speciesBinomial.trim(), commonName);
  }

  ensureGlobalCatalogsLoadedSyncInNode();

  const normalizedInputSci = speciesBinomial
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ');
  const lowerInputSci = normalizedInputSci.toLowerCase();

  let matchedEntry: HuashuManifestSpeciesEntry | undefined;
  let resolvedVia: StickerResolutionMethod = 'unmatched';

  // =========================================================================
  // TIER 1: Manifest lookup (634 cataloged entries, 96 bundled local)
  // =========================================================================

  // 1. Priority 1: Exact scientific binomial in AviList v2026 catalog
  matchedEntry = SPECIES_BY_LOWER_SCI.get(lowerInputSci);
  if (matchedEntry) {
    resolvedVia = 'scientific_name';
  }

  // 2. Priority 2: Crosswalk / nomenclature synonym (IOC 15.2 / eBird Clements -> AviList v2026)
  if (!matchedEntry) {
    const mappedSci = CROSSWALK_BY_LOWER_SCI.get(lowerInputSci);
    if (mappedSci) {
      matchedEntry = SPECIES_BY_LOWER_SCI.get(mappedSci.toLowerCase());
      if (matchedEntry) {
        resolvedVia = 'crosswalk_synonym';
      }
    }
  }

  // 3. Priority 3: Taxonomic eBird species code
  if (!matchedEntry && ebirdCode && cachedManifest) {
    const mappedSciFromCode = cachedManifest.ebirdCodeMap?.[ebirdCode.trim()];
    if (mappedSciFromCode) {
      matchedEntry = SPECIES_BY_LOWER_SCI.get(mappedSciFromCode.toLowerCase());
      if (matchedEntry) {
        resolvedVia = 'ebird_code';
      }
    }
  }

  // 4. Priority 4: Secondary fallback by normalized English common name
  if (!matchedEntry && commonName) {
    const cleanCommon = commonName
      .replace(/\s*\([^)]*\)/g, '')
      .trim()
      .toLowerCase();
    matchedEntry =
      SPECIES_BY_LOWER_COMMON.get(cleanCommon) ??
      SPECIES_BY_LOWER_COMMON.get(cleanCommon.replace(/gray/g, 'grey'));
    if (matchedEntry) {
      resolvedVia = 'common_name';
    }
  }

  if (matchedEntry) {
    const isBundled = matchedEntry.isBundledLocally;
    const cleanAsset = cleanAssetPath(matchedEntry.assetPath);

    // If remote, verify it is not a known 404
    if (!isBundled) {
      const avail = getStickerAvailability(cleanAsset);
      if (avail === 'not_found') {
        return buildUnmatchedResolution(normalizedInputSci, commonName);
      }
      if (avail === 'unknown') {
        void verifyStickerAvailability(cleanAsset);
      }
    }

    const imageUrl = isBundled
      ? getStickerUrl(matchedEntry.assetPath)
      : getPrimaryCdnUrl(matchedEntry.assetPath);

    return {
      speciesBinomial: normalizedInputSci,
      resolvedScientificName: matchedEntry.scientificName,
      huashuId: matchedEntry.id,
      ebirdCode: matchedEntry.ebirdCode,
      avibaseId: matchedEntry.avibaseId,
      commonName,
      matchLevel: 'species',
      resolvedVia,
      isExactSpeciesMatch: true,
      isBundledLocally: isBundled,
      badgeLabelEn: matchedEntry.badgeLabelEn,
      assetPath: matchedEntry.assetPath,
      imageUrl,
      svgMarkup: buildImgMarkup(
        imageUrl,
        commonName,
        matchedEntry.scientificName,
        matchedEntry.assetPath
      ),
      source: matchedEntry.source,
      sourceUrl: HUASHU_ATTRIBUTION.repositoryUrl,
      artist: matchedEntry.artist,
      license: matchedEntry.license,
      attributionText: matchedEntry.attributionText
    };
  }

  // =========================================================================
  // TIER 2: Global Huashu library resolution (11,011 species)
  // =========================================================================
  if (TAXONOMY_SPECIES_BY_LOWER_SCI.size > 0) {
    let taxRecord: GlobalTaxonRecord | undefined =
      TAXONOMY_SPECIES_BY_LOWER_SCI.get(lowerInputSci);

    let globalResolvedVia: StickerResolutionMethod = 'scientific_name';

    if (!taxRecord && ebirdCode) {
      taxRecord = TAXONOMY_SPECIES_BY_CODE.get(ebirdCode.toLowerCase().trim());
      if (taxRecord) {
        globalResolvedVia = 'ebird_code';
      }
    }

    if (taxRecord && taxRecord.order && taxRecord.family) {
      const isSpecies = !taxRecord.cat || taxRecord.cat === 'species';
      const sciLower = taxRecord.sci.toLowerCase().trim();
      const codeLower = taxRecord.code?.toLowerCase().trim();

      // Verify that Huashu traits catalog has been loaded AND that this species is recognized by Huashu
      const isHuashuLoaded = HUASHU_VALID_SPECIES_SET.size > 0;
      const isHuashuValidated =
        isHuashuLoaded &&
        (HUASHU_VALID_SPECIES_SET.has(sciLower) ||
          (codeLower && HUASHU_VALID_CODES_SET.has(codeLower)));

      if (isSpecies && isHuashuValidated) {
        const canonicalAssetPath = deriveCanonicalHuashuAssetPath(
          taxRecord.order,
          taxRecord.family,
          taxRecord.sci
        );

        if (canonicalAssetPath) {
          // If already verified as 404 upstream, reject to avoid broken image icons
          const avail = getStickerAvailability(canonicalAssetPath);
          if (avail === 'not_found') {
            return buildUnmatchedResolution(normalizedInputSci, commonName);
          }
          if (avail === 'unknown') {
            void verifyStickerAvailability(canonicalAssetPath);
          }

          const primaryUrl = getPrimaryCdnUrl(canonicalAssetPath);
          const slugWords = taxRecord.sci.trim().toLowerCase().split(/\s+/);
          const huashuSlug = `huashu-global-${slugWords.join('-')}`;

          return {
            speciesBinomial: normalizedInputSci,
            resolvedScientificName: taxRecord.sci,
            huashuId: huashuSlug,
            ebirdCode: taxRecord.code || ebirdCode,
            avibaseId: null,
            commonName,
            matchLevel: 'species',
            resolvedVia: globalResolvedVia,
            isExactSpeciesMatch: true,
            isBundledLocally: false,
            badgeLabelEn: `${commonName || taxRecord.sci} Sticker`,
            assetPath: canonicalAssetPath,
            imageUrl: primaryUrl,
            svgMarkup: buildImgMarkup(
              primaryUrl,
              commonName,
              taxRecord.sci,
              canonicalAssetPath
            ),
            source: HUASHU_ATTRIBUTION.repositoryUrl,
            sourceUrl: HUASHU_ATTRIBUTION.repositoryUrl,
            artist: 'Huashu',
            license: HUASHU_ATTRIBUTION.licenseName,
            attributionText: HUASHU_ATTRIBUTION.creditText
          };
        }
      }
    }
  }

  // =========================================================================
  // Unmatched taxon: never substitute a generic silhouette
  // =========================================================================
  return buildUnmatchedResolution(normalizedInputSci, commonName);
}
