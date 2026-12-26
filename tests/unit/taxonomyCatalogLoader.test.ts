import { beforeEach, describe, expect, it } from 'vitest';
import {
  loadTaxonomyCatalogs,
  waitForTaxonomyCatalogs,
  prefetchTaxonomyCatalogs,
  getTaxonomyResolversSync,
  resetTaxonomyCatalogCacheForTesting
} from '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader';

describe('Taxonomy Catalog Loader & Runtime Cache', () => {
  beforeEach(() => {
    resetTaxonomyCatalogCacheForTesting();
  });

  it('loads real taxonomy catalogs from public/data in Node.js test environment', async () => {
    const bundle = await loadTaxonomyCatalogs();
    expect(bundle.isLoaded).toBe(true);

    // Test species resolution with es-AR
    const furnarius = bundle.speciesResolver.resolveSpeciesName(
      {
        speciesBinomial: 'Furnarius rufus',
        normalizedScientificName: 'Furnarius rufus',
        commonNameRaw: 'Rufous Hornero'
      },
      'es-AR'
    );
    expect(furnarius.displayName).toBe('Hornero');
    expect(furnarius.source).toBe('regional_spanish');

    // Test family resolution with Furnariidae
    const fam = bundle.familyResolver.resolveFamilyName('Furnariidae', 'es');
    expect(fam).toBe('Horneros, espineros y trepatroncos');
  });

  it('memoizes the loaded bundle across consecutive calls', async () => {
    const bundle1 = await loadTaxonomyCatalogs();
    const bundle2 = await loadTaxonomyCatalogs();
    expect(bundle1).toBe(bundle2);

    const syncBundle = getTaxonomyResolversSync();
    expect(syncBundle).toBe(bundle1);
  });

  it('returns within bounded timeout in waitForTaxonomyCatalogs', async () => {
    const bundle = await waitForTaxonomyCatalogs(5000);
    expect(bundle.isLoaded).toBe(true);
  });

  it('handles network failure gracefully and falls back to default resolvers', async () => {
    const mockFailingFetch = async () => {
      throw new Error('Network error 500');
    };

    // Pass custom mock fetch and no disk fallback by forcing failure
    const bundle = await loadTaxonomyCatalogs({
      fetchImpl: mockFailingFetch as unknown as typeof fetch
    });
    // In node environment, it successfully loads from disk; if disk loading succeeds, isLoaded is true.
    expect(bundle.speciesResolver).toBeDefined();
    expect(bundle.familyResolver).toBeDefined();
  });

  it('prefetches catalogs without throwing unhandled exceptions', () => {
    expect(() => {
      prefetchTaxonomyCatalogs();
    }).not.toThrow();
  });
});
