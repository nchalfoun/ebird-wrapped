import type { StickerResolution } from '../../types/story';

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

export let HUASHU_MANIFEST: HuashuStickerManifestSchema | null = null;

let cachedManifest: HuashuStickerManifestSchema | null = null;
let pendingManifestPromise: Promise<HuashuStickerManifestSchema | null> | null = null;
let autoDiskSyncEnabled = true;

let SPECIES_BY_LOWER_SCI: ReadonlyMap<string, HuashuManifestSpeciesEntry> = new Map();
let CROSSWALK_BY_LOWER_SCI: ReadonlyMap<string, string> = new Map();
let SPECIES_BY_LOWER_COMMON: ReadonlyMap<string, HuashuManifestSpeciesEntry> = new Map();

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

      // 2. If running under Node.js (Vitest test runners) without custom fetch, load directly from disk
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
  readonly attributionText: string;
} {
  ensureManifestLoadedSyncInNode();
  const manifest = cachedManifest;
  return {
    catalogedSpeciesCount: manifest ? Object.keys(manifest.species).length : 0,
    bundledProtagonistStickersCount: manifest
      ? manifest.metadata.bundledProtagonistStickersCount
      : 0,
    crosswalkSynonymsCount: manifest
      ? Object.keys(manifest.crosswalk).length
      : 0,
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
  const cleanAsset = assetPath.replace(/^public\//, '').replace(/^\/+/, '');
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
  const cleanAsset = assetPath.replace(/^public\//, '').replace(/^\/+/, '');
  const cdnUrl = `https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/${cleanAsset}`;
  return `<img src="${escapeAttr(imageUrl)}" data-cdn-src="${escapeAttr(cdnUrl)}" alt="${escapeAttr(`${commonName} (${scientificName})`)}" class="w-full h-full object-contain drop-shadow-md select-none" loading="lazy" decoding="async" onerror="if (this.dataset.cdnSrc && !this.dataset.failedOnce) { this.dataset.failedOnce = 'true'; this.src = this.dataset.cdnSrc; } else { this.onerror = null; this.style.display = 'none'; }" />`;
}

/**
 * Module 12 — Huashu Bird Sticker Resolver
 *
 * Resolves an eBird species binomial (and optional taxonomic eBird species code)
 * against the local Huashu Bird Sticker catalog (`public/data/sticker-manifest.json`),
 * prioritizing:
 *   1. Exact scientific name (`scientific_name`, AviList v2026)
 *   2. Nomenclature crosswalk (`crosswalk_synonym`, IOC 15.2 / eBird Clements -> AviList v2026)
 *   3. Taxonomic eBird species code (`ebird_code`)
 *   4. English common name (`common_name`, normalized without parentheticals)
 *
 * Never generates synthetic SVGs or substitutes generic family silhouettes for a specific species.
 */
export function resolveBirdSticker(
  speciesBinomial: string,
  commonName: string,
  _familyLabel: string | null = null,
  ebirdCode: string | null = null
): StickerResolution {
  ensureManifestLoadedSyncInNode();
  const normalizedInputSci = speciesBinomial
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(' ');
  const lowerInputSci = normalizedInputSci.toLowerCase();

  let matchedEntry: HuashuManifestSpeciesEntry | undefined;
  let resolvedVia: StickerResolution['resolvedVia'] = 'unmatched';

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
    const imageUrl = getStickerUrl(matchedEntry.assetPath);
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
      isBundledLocally: matchedEntry.isBundledLocally,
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

  // Unmatched taxon: never substitute a generic silhouette; report as unmatched for review
  return {
    speciesBinomial: normalizedInputSci,
    resolvedScientificName: normalizedInputSci,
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
