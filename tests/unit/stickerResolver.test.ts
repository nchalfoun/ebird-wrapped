import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearStickerManifestCache,
  getCachedStickerManifest,
  getStickerCatalogStats,
  isStickerManifestLoaded,
  loadStickerManifest,
  resolveBirdSticker,
  setAutoDiskSyncEnabledForTesting,
  setStickerManifest,
  type HuashuStickerManifestSchema
} from '../../src/modules/12-sticker-resolver/stickerResolver';

const mockManifest: HuashuStickerManifestSchema = {
  metadata: {
    version: '1.0.0',
    taxonomy: 'AviList v2026',
    sourceRepository: 'https://github.com/huashu/stickers',
    credit: 'Huashu',
    stickerLicense: 'CC BY 4.0',
    dataLicense: 'CC BY 4.0',
    bundledProtagonistStickersCount: 2,
    catalogedSpeciesCount: 2
  },
  species: {
    'turdus-migratorius': {
      id: 'turdus-migratorius',
      scientificName: 'Turdus migratorius',
      commonNameEn: 'American Robin',
      order: 'Passeriformes',
      family: 'Turdidae',
      ebirdCode: 'amerob',
      avibaseId: null,
      assetPath: 'assets/stickers/huashu/turdus_migratorius.png',
      isBundledLocally: true,
      matchLevel: 'species',
      badgeLabelEn: 'American Robin',
      source: 'Huashu',
      artist: 'Huashu',
      license: 'CC BY 4.0',
      attributionText: 'CC BY 4.0'
    },
    'parus-major': {
      id: 'parus-major',
      scientificName: 'Parus major',
      commonNameEn: 'Great Tit',
      order: 'Passeriformes',
      family: 'Paridae',
      ebirdCode: 'gretit',
      avibaseId: null,
      assetPath: 'assets/stickers/huashu/parus_major.png',
      isBundledLocally: true,
      matchLevel: 'species',
      badgeLabelEn: 'Great Tit',
      source: 'Huashu',
      artist: 'Huashu',
      license: 'CC BY 4.0',
      attributionText: 'CC BY 4.0'
    }
  },
  crosswalk: {
    'turdus confinis': 'Turdus migratorius'
  },
  ebirdCodeMap: {
    amerob: 'Turdus migratorius',
    gretit: 'Parus major'
  }
};

describe('stickerResolver (Optimization A1 on-demand decoupling)', () => {
  beforeEach(() => {
    clearStickerManifestCache();
    setAutoDiskSyncEnabledForTesting(false);
  });

  it('starts unloaded when cache is cleared and auto disk sync is off', () => {
    expect(isStickerManifestLoaded()).toBe(false);
    expect(getCachedStickerManifest()).toBeNull();
    const stats = getStickerCatalogStats();
    expect(stats.catalogedSpeciesCount).toBe(0);
  });

  it('gracefully returns unmatched when resolving stickers without manifest loaded', () => {
    const res = resolveBirdSticker('Turdus migratorius', 'American Robin');
    expect(res.matchLevel).toBe('unmatched');
    expect(res.resolvedVia).toBe('unmatched');
    expect(res.imageUrl).toBeNull();
  });

  it('loads manifest via async fetchImpl and caches it', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockManifest
    } as unknown as Response);

    const loaded = await loadStickerManifest(mockFetch as unknown as typeof fetch);
    expect(loaded).not.toBeNull();
    expect(isStickerManifestLoaded()).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Second call reuses in-memory cache
    const second = await loadStickerManifest(mockFetch as unknown as typeof fetch);
    expect(second).toBe(loaded);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent load requests with a singleton promise', async () => {
    let resolvePromise!: (val: unknown) => void;
    const fetchDeferred = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    const mockFetch = vi.fn().mockReturnValue(fetchDeferred);

    const promise1 = loadStickerManifest(mockFetch as unknown as typeof fetch);
    const promise2 = loadStickerManifest(mockFetch as unknown as typeof fetch);

    resolvePromise({
      ok: true,
      json: async () => mockManifest
    });

    const [res1, res2] = await Promise.all([promise1, promise2]);
    expect(res1).toBe(res2);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('handles network failure gracefully without throwing and allows retry', async () => {
    const failingFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404
    } as Response);

    const result = await loadStickerManifest(failingFetch as unknown as typeof fetch);
    expect(result).toBeNull();
    expect(isStickerManifestLoaded()).toBe(false);

    // Can retry after failure
    const succeedingFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockManifest
    } as unknown as Response);

    const retryResult = await loadStickerManifest(succeedingFetch as unknown as typeof fetch);
    expect(retryResult).not.toBeNull();
    expect(isStickerManifestLoaded()).toBe(true);
  });

  it('resolves stickers across all 4 tiers once loaded', () => {
    setStickerManifest(mockManifest);
    expect(isStickerManifestLoaded()).toBe(true);

    // Tier 1: Scientific Binomial Exact Match
    const t1 = resolveBirdSticker('Turdus migratorius', 'Robin');
    expect(t1.matchLevel).toBe('species');
    expect(t1.resolvedVia).toBe('scientific_name');
    expect(t1.resolvedScientificName).toBe('Turdus migratorius');

    // Tier 2: Taxonomic Crosswalk
    const t2 = resolveBirdSticker('Turdus confinis', 'Robin Subspecies');
    expect(t2.matchLevel).toBe('species');
    expect(t2.resolvedVia).toBe('crosswalk_synonym');
    expect(t2.resolvedScientificName).toBe('Turdus migratorius');

    // Tier 3: eBird Taxonomic Species Code
    const t3 = resolveBirdSticker('Unknown sp', 'Unknown bird', null, 'gretit');
    expect(t3.matchLevel).toBe('species');
    expect(t3.resolvedVia).toBe('ebird_code');
    expect(t3.resolvedScientificName).toBe('Parus major');

    // Tier 4: Common Name En Match
    const t4 = resolveBirdSticker('Unknown scientific', 'American Robin');
    expect(t4.matchLevel).toBe('species');
    expect(t4.resolvedVia).toBe('common_name');
    expect(t4.resolvedScientificName).toBe('Turdus migratorius');

    // Fallback: Unmatched
    const tFallback = resolveBirdSticker('Nonexistent bird', 'Mystery bird');
    expect(tFallback.matchLevel).toBe('unmatched');
    expect(tFallback.resolvedVia).toBe('unmatched');
    expect(tFallback.imageUrl).toBeNull();
  });
});
