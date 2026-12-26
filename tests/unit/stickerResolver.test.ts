import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearStickerManifestCache,
  clearStickerResolverCache,
  getCachedStickerManifest,
  getStickerCatalogStats,
  isStickerManifestLoaded,
  loadStickerManifest,
  loadStickerResolverCatalogs,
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

describe('stickerResolver — Global Huashu Library & Multi-CDN Availability', () => {
  beforeEach(() => {
    clearStickerManifestCache();
    setAutoDiskSyncEnabledForTesting(true);
  });

  it('resolves Guira guira (Card 5 & 15) with exact upstream casing and Order/Family hierarchy', () => {
    const res = resolveBirdSticker('Guira guira', 'Guira Cuckoo', 'Cuculidae');
    expect(res.matchLevel).toBe('species');
    expect(res.isExactSpeciesMatch).toBe(true);
    expect(res.isBundledLocally).toBe(false);
    expect(res.resolvedScientificName).toBe('Guira guira');
    expect(res.assetPath).toBe('stickers/Cuculiformes/Cuculidae/Guira_guira.webp');
    expect(res.imageUrl).toContain('raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/stickers/Cuculiformes/Cuculidae/Guira_guira.webp');
    expect(res.svgMarkup).toContain('data-cdn-src="https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/stickers/Cuculiformes/Cuculidae/Guira_guira.webp"');
    expect(res.svgMarkup).toContain('data-mirror-src="https://cdn.jsdelivr.net/gh/alchaincyf/huashu-bird-sticker@main/stickers/Cuculiformes/Cuculidae/Guira_guira.webp"');
  });

  it('resolves Chlorostilbon lucidus (Card 9 Tiny Wonder) via scientific name and ebirdCode', () => {
    const res = resolveBirdSticker('Chlorostilbon lucidus', 'Glittering-bellied Emerald', null, 'glbeme1');
    expect(res.matchLevel).toBe('species');
    expect(res.assetPath).toBe('stickers/Apodiformes/Trochilidae/Chlorostilbon_lucidus.webp');
    expect(res.resolvedScientificName).toBe('Chlorostilbon lucidus');
    expect(res.imageUrl).toContain('Chlorostilbon_lucidus.webp');
  });

  it('resolves Chaetura pelagica (Card 9 Conservation Watch) via ebirdCode', () => {
    const res = resolveBirdSticker('Chaetura pelagica', 'Chimney Swift', null, 'chiswi');
    expect(res.matchLevel).toBe('species');
    expect(res.assetPath).toBe('stickers/Apodiformes/Apodidae/Chaetura_pelagica.webp');
    expect(res.ebirdCode).toBe('chiswi');
  });

  it('resolves Mimus saturninus and Turdus rufiventris (Card 15 Hotspot Species)', () => {
    const mimus = resolveBirdSticker('Mimus saturninus', 'Chalk-browed Mockingbird');
    expect(mimus.matchLevel).toBe('species');
    expect(mimus.assetPath).toBe('stickers/Passeriformes/Mimidae/Mimus_saturninus.webp');

    const turdus = resolveBirdSticker('Turdus rufiventris', 'Rufous-bellied Thrush');
    expect(turdus.matchLevel).toBe('species');
    expect(turdus.assetPath).toBe('stickers/Passeriformes/Turdidae/Turdus_rufiventris.webp');
  });

  it('strictly rejects non-species taxons (hybrids, spuhs, genus-only) without artificial silhouettes', () => {
    const spuh = resolveBirdSticker('Larus sp.', 'Gull sp.');
    expect(spuh.matchLevel).toBe('unmatched');
    expect(spuh.imageUrl).toBeNull();
    expect(spuh.svgMarkup).toBe('');

    const hybrid = resolveBirdSticker('Anas platyrhynchos x acuta', 'Mallard x Pintail hybrid');
    expect(hybrid.matchLevel).toBe('unmatched');
    expect(hybrid.imageUrl).toBeNull();
  });

  it('probes Primary and Mirror CDNs, distinguishing 404 from transient network errors', async () => {
    const {
      verifyStickerAvailability,
      getStickerAvailability,
      recordStickerAvailability,
      clearStickerAvailabilityCache,
      TRANSIENT_RETRY_INTERVAL_MS
    } = await import('../../src/modules/12-sticker-resolver/stickerAvailability');

    clearStickerAvailabilityCache();

    // 1. Successful on Primary CDN
    const mockPrimarySuccess = vi.fn().mockImplementation((url: string) => {
      if (url.includes('raw.githubusercontent.com')) {
        return Promise.resolve({ ok: true, status: 200 } as Response);
      }
      return Promise.resolve({ ok: false, status: 404 } as Response);
    });

    const status1 = await verifyStickerAvailability('stickers/Cuculiformes/Cuculidae/Guira_guira.webp', {
      fetchImpl: mockPrimarySuccess as unknown as typeof fetch
    });
    expect(status1).toBe('available');
    expect(getStickerAvailability('stickers/Cuculiformes/Cuculidae/Guira_guira.webp')).toBe('available');

    // 2. Fallback to Mirror when Primary returns 404
    clearStickerAvailabilityCache();
    const mockMirrorSuccess = vi.fn().mockImplementation((url: string) => {
      if (url.includes('cdn.jsdelivr.net')) {
        return Promise.resolve({ ok: true, status: 200 } as Response);
      }
      return Promise.resolve({ ok: false, status: 404 } as Response);
    });

    const status2 = await verifyStickerAvailability('stickers/Apodiformes/Trochilidae/Chlorostilbon_lucidus.webp', {
      fetchImpl: mockMirrorSuccess as unknown as typeof fetch
    });
    expect(status2).toBe('available');
    expect(mockMirrorSuccess).toHaveBeenCalledTimes(2); // Tried Primary, then Mirror

    // 3. Fallback to Mirror when Primary returns 500 (Primary 500 + Mirror 200 -> available)
    clearStickerAvailabilityCache();
    const mockPrimary500Mirror200 = vi.fn().mockImplementation((url: string) => {
      if (url.includes('raw.githubusercontent.com')) {
        return Promise.resolve({ ok: false, status: 500 } as Response);
      }
      return Promise.resolve({ ok: true, status: 200 } as Response);
    });
    const status3 = await verifyStickerAvailability('stickers/Test/Test/Primary500Mirror200.webp', {
      fetchImpl: mockPrimary500Mirror200 as unknown as typeof fetch
    });
    expect(status3).toBe('available');

    // 4. Permanent 404 ONLY when BOTH Primary and Mirror return 404
    clearStickerAvailabilityCache();
    const mockDouble404 = vi.fn().mockResolvedValue({ ok: false, status: 404 } as Response);
    const status4 = await verifyStickerAvailability('stickers/Unknown/Unknown/Missing_bird.webp', {
      fetchImpl: mockDouble404 as unknown as typeof fetch
    });
    expect(status4).toBe('not_found');
    expect(getStickerAvailability('stickers/Unknown/Unknown/Missing_bird.webp')).toBe('not_found');

    // 5. Primary 500 + Mirror 404 -> must be transient_error (NOT not_found)
    clearStickerAvailabilityCache();
    const mockPrimary500Mirror404 = vi.fn().mockImplementation((url: string) => {
      if (url.includes('raw.githubusercontent.com')) {
        return Promise.resolve({ ok: false, status: 500 } as Response);
      }
      return Promise.resolve({ ok: false, status: 404 } as Response);
    });
    const status5 = await verifyStickerAvailability('stickers/Test/Test/Primary500Mirror404.webp', {
      fetchImpl: mockPrimary500Mirror404 as unknown as typeof fetch
    });
    expect(status5).toBe('transient_error');
    expect(getStickerAvailability('stickers/Test/Test/Primary500Mirror404.webp')).toBe('transient_error');

    // 6. Primary 404 + Mirror 500 -> must be transient_error (NOT not_found)
    clearStickerAvailabilityCache();
    const mockPrimary404Mirror500 = vi.fn().mockImplementation((url: string) => {
      if (url.includes('raw.githubusercontent.com')) {
        return Promise.resolve({ ok: false, status: 404 } as Response);
      }
      return Promise.resolve({ ok: false, status: 500 } as Response);
    });
    const status6 = await verifyStickerAvailability('stickers/Test/Test/Primary404Mirror500.webp', {
      fetchImpl: mockPrimary404Mirror500 as unknown as typeof fetch
    });
    expect(status6).toBe('transient_error');
    expect(getStickerAvailability('stickers/Test/Test/Primary404Mirror500.webp')).toBe('transient_error');

    // 7. Transient error on network exception allows retry
    clearStickerAvailabilityCache();
    const mockNetworkFail = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const statusTransient = await verifyStickerAvailability('stickers/Test/Test/Transient_bird.webp', {
      fetchImpl: mockNetworkFail as unknown as typeof fetch
    });
    expect(statusTransient).toBe('transient_error');
    expect(getStickerAvailability('stickers/Test/Test/Transient_bird.webp')).toBe('transient_error');

    // 8. Transient error expires after retry interval TTL and transitions to 'unknown'
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now + TRANSIENT_RETRY_INTERVAL_MS + 1000);
    expect(getStickerAvailability('stickers/Test/Test/Transient_bird.webp')).toBe('unknown');
    vi.restoreAllMocks();

    // 9. When known 404, resolveBirdSticker rejects and returns unmatched with null imageUrl
    recordStickerAvailability('stickers/Cuculiformes/Cuculidae/Guira_guira.webp', 'not_found', 404);
    const rejectedRes = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
    expect(rejectedRes.matchLevel).toBe('unmatched');
    expect(rejectedRes.imageUrl).toBeNull();
    clearStickerAvailabilityCache();
  });

  it('triggers non-blocking verifyStickerAvailability when sticker availability is unknown', async () => {
    const {
      clearStickerAvailabilityCache,
      getStickerAvailability
    } = await import('../../src/modules/12-sticker-resolver/stickerAvailability');

    clearStickerAvailabilityCache();
    const targetAsset = 'stickers/Cuculiformes/Cuculidae/Guira_guira.webp';
    expect(getStickerAvailability(targetAsset)).toBe('unknown');

    // Calling resolveBirdSticker returns synchronously without blocking
    const res = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
    expect(res.matchLevel).toBe('species');
    expect(res.imageUrl).not.toBeNull();

    clearStickerAvailabilityCache();
  });

  it('strictly returns unmatched for global species when Huashu traits catalog is not loaded', () => {
    // Disable auto disk sync and clear all global resolver caches
    setAutoDiskSyncEnabledForTesting(false);
    clearStickerResolverCache();

    // With traits catalog not loaded, resolveBirdSticker must not speculate or resolve
    const res = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
    expect(res.matchLevel).toBe('unmatched');
    expect(res.imageUrl).toBeNull();
    expect(res.svgMarkup).toBe('');

    // Re-enable auto disk sync for subsequent test files
    setAutoDiskSyncEnabledForTesting(true);
  });

  describe('loadStickerResolverCatalogs timeout, error resilience and late resolution', () => {
    const sampleManifest: HuashuStickerManifestSchema = {
      metadata: {
        version: '1.0.0',
        taxonomy: 'AviList v2026',
        sourceRepository: 'https://github.com/huashu/stickers',
        credit: 'Huashu',
        stickerLicense: 'CC BY 4.0',
        dataLicense: 'CC BY 4.0',
        bundledProtagonistStickersCount: 1,
        catalogedSpeciesCount: 1
      },
      species: {
        'furnarius-rufus': {
          id: 'furnarius-rufus',
          scientificName: 'Furnarius rufus',
          commonNameEn: 'Rufous Hornero',
          order: 'Passeriformes',
          family: 'Furnariidae',
          ebirdCode: 'rufhor1',
          avibaseId: null,
          assetPath: 'stickers/Passeriformes/Furnariidae/Furnarius_rufus.webp',
          isBundledLocally: true,
          matchLevel: 'species',
          badgeLabelEn: 'Rufous Hornero',
          source: 'Huashu',
          artist: 'Huashu',
          license: 'CC BY 4.0',
          attributionText: 'CC BY 4.0'
        }
      },
      crosswalk: {},
      ebirdCodeMap: { rufhor1: 'Furnarius rufus' }
    };

    const sampleTaxonomySpecies = {
      metadata: { version: 'v2026' },
      taxa: {
        'guira guira': {
          code: 'guicuc1',
          sci: 'Guira guira',
          cat: 'species',
          order: 'Cuculiformes',
          family: 'Cuculidae',
          es: 'Pirinchoc',
          en: 'Guira Cuckoo'
        }
      }
    };

    const sampleTaxonomyFamilies = {
      metadata: { version: 'v2026' },
      families: {
        Cuculidae: { en: 'Cuckoos', es: 'Cucos' }
      }
    };

    const sampleHuashuTraits = {
      metadata: { version: '1.0' },
      species: [
        { s: 'Guira guira', e: 'Guira Cuckoo', c: 'SA', f: 'Cuculidae', o: 'Cuculiformes' }
      ]
    };

    beforeEach(async () => {
      const { resetTaxonomyCatalogCacheForTesting } = await import(
        '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader'
      );
      resetTaxonomyCatalogCacheForTesting();
      clearStickerResolverCache();
      setAutoDiskSyncEnabledForTesting(false);
    });

    it('1. Carga normal: loads within timeout and indexes both manifest and global taxonomy', async () => {
      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes('sticker-manifest.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleManifest });
        }
        if (url.includes('taxonomy-species.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleTaxonomySpecies });
        }
        if (url.includes('taxonomy-families.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleTaxonomyFamilies });
        }
        if (url.includes('huashu-traits.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleHuashuTraits });
        }
        return Promise.resolve({ ok: false, status: 404 });
      });

      const loaded = await loadStickerResolverCatalogs(mockFetch as unknown as typeof fetch, 1000);
      expect(loaded).toBe(true);

      // Tier 1 local manifest match
      const hornero = resolveBirdSticker('Furnarius rufus', 'Rufous Hornero');
      expect(hornero.matchLevel).toBe('species');
      expect(hornero.isBundledLocally).toBe(true);

      // Tier 2 global taxonomy match (enabled by taxonomy-species + huashu-traits)
      const guira = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
      expect(guira.matchLevel).toBe('species');
      expect(guira.assetPath).toBe('stickers/Cuculiformes/Cuculidae/Guira_guira.webp');
    });

    it('2. Carga que supera el timeout: returns bounded within timeoutMs without blocking on slow taxonomy', async () => {
      let resolveSlowTaxonomy: () => void = () => {};
      const slowTaxonomyPromise = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => {
        resolveSlowTaxonomy = () => {
          resolve({ ok: true, json: async () => sampleTaxonomySpecies });
        };
      });

      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes('sticker-manifest.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleManifest });
        }
        if (url.includes('taxonomy-species.json')) {
          return slowTaxonomyPromise;
        }
        if (url.includes('taxonomy-families.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleTaxonomyFamilies });
        }
        if (url.includes('huashu-traits.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleHuashuTraits });
        }
        return Promise.resolve({ ok: false, status: 404 });
      });

      const start = Date.now();
      // Bound timeout to 50ms while taxonomy promise hangs
      const loaded = await loadStickerResolverCatalogs(mockFetch as unknown as typeof fetch, 50);
      const elapsed = Date.now() - start;

      // Must return within ~150ms max, NOT hanging for the slow taxonomy
      expect(elapsed).toBeLessThan(400);
      expect(loaded).toBe(true);

      // Tier 1 still resolves because manifest loaded in time
      const hornero = resolveBirdSticker('Furnarius rufus', 'Rufous Hornero');
      expect(hornero.matchLevel).toBe('species');

      // Tier 2 is safely unmatched while taxonomy is pending
      const guiraPending = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
      expect(guiraPending.matchLevel).toBe('unmatched');

      // Clean up slow promise to avoid leaking
      resolveSlowTaxonomy();
    });

    it('3. Error de carga: handles network error in taxonomy gracefully without unhandled rejection', async () => {
      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes('sticker-manifest.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleManifest });
        }
        if (url.includes('taxonomy-species.json') || url.includes('taxonomy-families.json')) {
          return Promise.reject(new Error('Network 503 Service Unavailable'));
        }
        if (url.includes('huashu-traits.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleHuashuTraits });
        }
        return Promise.resolve({ ok: false, status: 404 });
      });

      // Must resolve without throwing
      const loaded = await loadStickerResolverCatalogs(mockFetch as unknown as typeof fetch, 50);
      expect(loaded).toBe(true);

      // Tier 1 still works
      const hornero = resolveBirdSticker('Furnarius rufus', 'Rufous Hornero');
      expect(hornero.matchLevel).toBe('species');

      // Global bird unmatched without crashing
      const guira = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
      expect(guira.matchLevel).toBe('unmatched');
    });

    it('4. Resolución tardía: applies taxonomy index as soon as background load finishes after timeout', async () => {
      let resolveDelayedTaxonomy: () => void = () => {};
      const delayedTaxonomyPromise = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => {
        resolveDelayedTaxonomy = () => {
          resolve({ ok: true, json: async () => sampleTaxonomySpecies });
        };
      });

      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes('sticker-manifest.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleManifest });
        }
        if (url.includes('taxonomy-species.json')) {
          return delayedTaxonomyPromise;
        }
        if (url.includes('taxonomy-families.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleTaxonomyFamilies });
        }
        if (url.includes('huashu-traits.json')) {
          return Promise.resolve({ ok: true, json: async () => sampleHuashuTraits });
        }
        return Promise.resolve({ ok: false, status: 404 });
      });

      // 1. Initial call times out after 40ms
      await loadStickerResolverCatalogs(mockFetch as unknown as typeof fetch, 40);
      expect(resolveBirdSticker('Guira guira', 'Guira Cuckoo').matchLevel).toBe('unmatched');

      // 2. Delayed background taxonomy load completes
      resolveDelayedTaxonomy();

      // Give microtasks time to execute the background .then()
      await new Promise((r) => setTimeout(r, 50));

      // 3. Now Tier 2 resolves because background handler applied the taxonomy index
      const guiraAfterLateLoad = resolveBirdSticker('Guira guira', 'Guira Cuckoo');
      expect(guiraAfterLateLoad.matchLevel).toBe('species');
      expect(guiraAfterLateLoad.assetPath).toBe('stickers/Cuculiformes/Cuculidae/Guira_guira.webp');
    });

    it('5. Ausencia de regresiones en fallbacks de taxonomía: preserves 4-tier chain', async () => {
      const {
        defaultSpeciesNameResolver,
        buildSpeciesNameResolverFromTaxonomy
      } = await import('../../src/modules/07-taxonomy-resolver/speciesNameResolver');

      // Baseline fallback with empty / uninitialized resolver
      const fallbackResult = defaultSpeciesNameResolver.resolveSpeciesName(
        {
          speciesBinomial: 'Unknown bird sp.',
          normalizedScientificName: 'Unknown bird sp.',
          commonNameRaw: 'Fallback Sparrow'
        },
        'es-AR'
      );
      expect(fallbackResult.displayName).toBe('Fallback Sparrow');

      // Full 4-tier chain with taxonomy payload
      const fullResolver = buildSpeciesNameResolverFromTaxonomy({
        metadata: { version: 'v2026' },
        taxa: {
          'furnarius rufus': {
            code: 'rufhor1',
            sci: 'Furnarius rufus',
            cat: 'species',
            es: 'Hornero común',
            es_AR: 'Hornero',
            en: 'Rufous Hornero'
          },
          'only global': {
            code: 'onglo1',
            sci: 'Only global',
            cat: 'species',
            es: 'Pájaro Global',
            en: 'Global Bird'
          },
          'only english': {
            code: 'oneng1',
            sci: 'Only english',
            cat: 'species',
            en: 'English Bird'
          },
          'only sci': {
            code: 'onsci1',
            sci: 'Only scientific',
            cat: 'species'
          }
        }
      });

      // Tier 1: regional Spanish (es-AR)
      const t1 = fullResolver.resolveSpeciesName(
        { speciesBinomial: 'Furnarius rufus', normalizedScientificName: 'Furnarius rufus', ebirdCode: 'rufhor1', commonNameRaw: 'Rufous Hornero' },
        'es-AR'
      );
      expect(t1.displayName).toBe('Hornero');
      expect(t1.source).toBe('regional_spanish');

      // Tier 2: global Spanish fallback
      const t2 = fullResolver.resolveSpeciesName(
        { speciesBinomial: 'Only global', normalizedScientificName: 'Only global', ebirdCode: 'onglo1', commonNameRaw: 'Only global' },
        'es-AR'
      );
      expect(t2.displayName).toBe('Pájaro Global');
      expect(t2.source).toBe('global_spanish');

      // Tier 3: English fallback
      const t3 = fullResolver.resolveSpeciesName(
        { speciesBinomial: 'Only english', normalizedScientificName: 'Only english', ebirdCode: 'oneng1', commonNameRaw: 'Only english' },
        'es-AR'
      );
      expect(t3.displayName).toBe('English Bird');
      expect(t3.source).toBe('english');

      // Tier 4: Scientific name fallback
      const t4 = fullResolver.resolveSpeciesName(
        { speciesBinomial: 'Only scientific', normalizedScientificName: 'Only scientific', ebirdCode: 'onsci1', commonNameRaw: '' },
        'es-AR'
      );
      expect(t4.displayName).toBe('Only scientific');
      expect(t4.source).toBe('scientific');
    });
  });
});
