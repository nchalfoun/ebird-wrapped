import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import speciesCatalog from '../../public/data/taxonomy-species.json';
import catalogReport from '../../public/data/taxonomy-catalog-report.json';
import {
  CentralizedSpeciesNameResolver,
  REGIONAL_DELTA_PREFERENCES,
  buildSpeciesNameResolverFromTaxonomy,
  isRegionalSpanishPreference,
  requiresRegionalDelta,
  type SpeciesNameResolutionInput
} from '../../src/modules/07-taxonomy-resolver/speciesNameResolver';
import {
  getTaxonomyResolversSync,
  loadRegionalSpeciesNames,
  loadTaxonomyCatalogs,
  resetTaxonomyCatalogCacheForTesting,
  waitForSpeciesNamePreferenceCatalog
} from '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader';
import {
  SUPPORTED_SPECIES_PREFERENCES,
  getUserPreferences,
  resetUserPreferences,
  type SpeciesNamePreference
} from '../../src/preferences';

type Taxon = {
  code: string;
  sci: string;
  cat: string;
  parent: string | null;
  es: string | null;
  en: string | null;
  es_AR: string | null;
  source: string | null;
};

const taxa = speciesCatalog.taxa as unknown as Record<string, Taxon>;
const REGIONAL_DIR = path.resolve('public/data/taxonomy-regional');
const FROZEN_NAMES = path.resolve('data/sources/ebird-spanish-names-v2026-fleshed.json');

const OFFICIAL_VARIANTS = [
  'es-AR', 'es-BO', 'es-CL', 'es-CR', 'es-CU', 'es-DO', 'es-EC', 'es-ES',
  'es-HN', 'es-MX', 'es-PA', 'es-PY', 'es-PE', 'es-PR', 'es-UY', 'es-VE'
] as const;

function readDelta(locale: string): { metadata: Record<string, unknown>; names: Record<string, string> } {
  return JSON.parse(fs.readFileSync(path.join(REGIONAL_DIR, `${locale}.json`), 'utf8'));
}

function inputFor(taxon: Taxon): SpeciesNameResolutionInput {
  return {
    speciesBinomial: taxon.sci,
    normalizedScientificName: taxon.sci,
    commonNameRaw: taxon.en ?? '',
    ebirdCode: taxon.code
  };
}

describe('Official regional Spanish catalog — preferences & registration', () => {
  it('registers the 16 official regional variants plus global Spanish, English and scientific', () => {
    for (const variant of OFFICIAL_VARIANTS) {
      expect(SUPPORTED_SPECIES_PREFERENCES).toContain(variant);
    }
    expect(SUPPORTED_SPECIES_PREFERENCES).toEqual(
      expect.arrayContaining(['en', 'es-419', 'scientific'])
    );
    expect(SUPPORTED_SPECIES_PREFERENCES).toHaveLength(OFFICIAL_VARIANTS.length + 3);
  });

  it('does not offer es-CO (eBird publishes no Colombian set in v2026)', () => {
    expect(SUPPORTED_SPECIES_PREFERENCES as readonly string[]).not.toContain('es-CO');
  });

  it('ships exactly 14 lazy deltas: es-AR lives in the base catalog and es-ES is not duplicated', () => {
    const files = fs.readdirSync(REGIONAL_DIR).sort();
    expect(files).toHaveLength(14);
    expect(REGIONAL_DELTA_PREFERENCES).toHaveLength(14);
    expect(files).toEqual(REGIONAL_DELTA_PREFERENCES.map((p) => `${p}.json`).sort());
    expect(files).not.toContain('es-AR.json');
    expect(files).not.toContain('es-ES.json');
    for (const pref of REGIONAL_DELTA_PREFERENCES) {
      const delta = readDelta(pref);
      expect(delta.metadata.locale).toBe(pref);
      expect(Object.keys(delta.names).length).toBe(delta.metadata.count);
    }
    expect(requiresRegionalDelta('es-MX')).toBe(true);
    expect(requiresRegionalDelta('es-AR')).toBe(false);
    expect(requiresRegionalDelta('es-ES')).toBe(false);
    expect(requiresRegionalDelta('es-419')).toBe(false);
    expect(isRegionalSpanishPreference('es-AR')).toBe(true);
    expect(isRegionalSpanishPreference('es-ES')).toBe(false);
    expect(isRegionalSpanishPreference('es-419')).toBe(false);
    expect(isRegionalSpanishPreference('en')).toBe(false);
  });

  it('migrates a legacy stored es-CO preference to global Spanish without breaking storage reads', () => {
    const originalWindow = globalThis.window;
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k)
    };
    try {
      // @ts-expect-error minimal window mock
      globalThis.window = { localStorage: storage };
      storage.setItem(
        'ebird_wrapped_user_preferences_v1',
        JSON.stringify({
          interfaceLocale: 'es-419',
          speciesNamePreference: 'es-CO',
          manualInterfaceChoice: true,
          manualSpeciesChoice: true
        })
      );
      const prefs = getUserPreferences();
      expect(prefs.speciesNamePreference).toBe('es-419');
      expect(prefs.manualSpeciesChoice).toBe(true);
    } finally {
      globalThis.window = originalWindow;
      resetUserPreferences();
    }
  });
});

describe('Official regional Spanish catalog — data integrity (speciesCode)', () => {
  it('has 18,631 unique, non-empty speciesCodes in the base catalog', () => {
    const codes = Object.values(taxa).map((t) => t.code);
    expect(codes).toHaveLength(18631);
    expect(codes.every((c) => typeof c === 'string' && c.length > 0)).toBe(true);
    expect(new Set(codes).size).toBe(18631);
  });

  it('records a clean speciesCode validation against the official workbook', () => {
    const v = catalogReport.verificationSummary.speciesCodeValidation;
    expect(v.workbookTaxa).toBe(18631);
    expect(v.catalogTaxa).toBe(18631);
    expect(v.duplicateCodes).toBe(0);
    expect(v.missingInWorkbook).toBe(0);
    expect(v.missingInCatalog).toBe(0);
    expect(v.scientificNameMismatches).toBe(0);
    expect(v.categoryMismatches).toBe(0);
    expect(v.globalEsDiffersFromEsEs).toBe(0);
    expect(catalogReport.verificationSummary.codeCollisions).toBe(0);
  });

  it('only references speciesCodes that exist in the catalog from every regional delta', () => {
    const known = new Set(Object.values(taxa).map((t) => t.code));
    for (const pref of REGIONAL_DELTA_PREFERENCES) {
      for (const code of Object.keys(readDelta(pref).names)) {
        expect(known.has(code)).toBe(true);
      }
    }
  });

  it(
    'deltas hold only Spanish names that differ from global es and never English values',
    () => {
      const byCode = new Map(Object.values(taxa).map((t) => [t.code, t]));
      for (const pref of REGIONAL_DELTA_PREFERENCES) {
        for (const [code, name] of Object.entries(readDelta(pref).names)) {
          const taxon = byCode.get(code)!;
          expect(name.trim().length).toBeGreaterThan(0);
          expect(name.toLowerCase()).not.toBe((taxon.en ?? '').toLowerCase());
          expect(name).not.toBe(taxon.es);
        }
      }
    },
    35000
  );

  const hasFrozenSource = fs.existsSync(FROZEN_NAMES);
  (hasFrozenSource ? it : it.skip)(
    'matches the frozen official workbook (Fleshed) verbatim: ids, global es, es_AR and deltas',
    () => {
      const frozen = JSON.parse(fs.readFileSync(FROZEN_NAMES, 'utf8')) as {
        metadata: { columns: string[]; taxaCount: number };
        taxa: Record<string, { sci: string; cat: string; en: string; v: string[] }>;
      };
      const col = Object.fromEntries(frozen.metadata.columns.map((c, i) => [c, i]));
      expect(Object.keys(frozen.taxa)).toHaveLength(18631);
      expect(frozen.metadata.columns).toHaveLength(17);

      const byCode = new Map(Object.values(taxa).map((t) => [t.code, t]));
      expect(byCode.size).toBe(18631);
      for (const [code, row] of Object.entries(frozen.taxa)) {
        const t = byCode.get(code);
        expect(t, `missing ${code}`).toBeDefined();
        expect(t!.sci).toBe(row.sci); // scientific names untouched
        if (t!.source === 'es') {
          expect(t!.es).toBe(row.v[col.es!]); // global es verbatim (native capitalization)
        }
        if (t!.es_AR) {
          expect(t!.es_AR).toBe(row.v[col.es_AR!]); // es_AR verbatim
        }
        // es_ES is identical to global es in v2026: no duplicated data needed
        expect(row.v[col.es_ES!]).toBe(row.v[col.es!]);
      }
      for (const pref of REGIONAL_DELTA_PREFERENCES) {
        const locale = pref.replace('-', '_');
        for (const [code, name] of Object.entries(readDelta(pref).names)) {
          expect(name).toBe(frozen.taxa[code]!.v[col[locale]!]);
        }
      }
    },
    35000
  );
});

describe('Official regional Spanish catalog — global vs Argentine separation', () => {
  it('keeps Argentine names out of global Spanish', () => {
    const hornero = taxa['furnarius rufus']!;
    expect(hornero.es).toBe('Hornero común');
    expect(hornero.es_AR).toBe('Hornero');
    const jay = taxa['cyanocorax chrysops']!;
    expect(jay.es).toBe('Chara moñuda');
    expect(jay.es_AR).toBe('Urraca Criolla');

    const resolver = buildSpeciesNameResolverFromTaxonomy(speciesCatalog as never);
    const res419 = resolver.resolveSpeciesName(inputFor(jay), 'es-419');
    expect(res419.displayName).toBe('Chara moñuda');
    expect(res419.source).toBe('global_spanish');
    const resEs = resolver.resolveSpeciesName(inputFor(jay), 'es-ES');
    expect(resEs.displayName).toBe('Chara moñuda');
    const resAr = resolver.resolveSpeciesName(inputFor(jay), 'es-AR');
    expect(resAr.displayName).toBe('Urraca Criolla');
    expect(resAr.source).toBe('regional_spanish');
    expect(resAr.tier).toBe(1);
  });

  it('only a small minority of taxa has an Argentine name identical to the global one', () => {
    const argentine = Object.values(taxa).filter((t) => t.es_AR);
    expect(argentine.length).toBeGreaterThan(1900);
    const same = argentine.filter((t) => t.es === t.es_AR).length;
    expect(same).toBeLessThan(argentine.length * 0.05);
  });
});

describe('Official regional Spanish catalog — lazy loading & regional resolution', () => {
  beforeEach(() => {
    resetTaxonomyCatalogCacheForTesting();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const tero = taxa['vanellus chilensis']!;
  const eudromia = taxa['eudromia elegans']!;

  it('loads no regional delta with the base catalogs', async () => {
    const bundle = await loadTaxonomyCatalogs();
    expect(bundle.isLoaded).toBe(true);
    const resolver = bundle.speciesResolver as CentralizedSpeciesNameResolver;
    for (const pref of REGIONAL_DELTA_PREFERENCES) {
      expect(resolver.hasRegionalCatalog(pref)).toBe(false);
    }
    // base-catalog preferences are always available
    expect(resolver.hasRegionalCatalog('es-AR')).toBe(true);
    expect(resolver.hasRegionalCatalog('es-ES')).toBe(true);
    expect(resolver.hasRegionalCatalog('en')).toBe(true);
  });

  it('before its delta loads, a regional preference falls back to global Spanish', async () => {
    const bundle = await loadTaxonomyCatalogs();
    const res = bundle.speciesResolver.resolveSpeciesName(inputFor(tero), 'es-MX');
    expect(res.displayName).toBe('Avefría tero');
    expect(res.source).toBe('global_spanish');
    expect(res.tier).toBe(2);
  });

  it('loads only the requested delta on demand and memoizes it', async () => {
    await loadTaxonomyCatalogs();
    expect(await loadRegionalSpeciesNames('es-MX')).toBe(true);
    const resolver = getTaxonomyResolversSync().speciesResolver as CentralizedSpeciesNameResolver;
    expect(resolver.hasRegionalCatalog('es-MX')).toBe(true);
    for (const pref of REGIONAL_DELTA_PREFERENCES.filter((p) => p !== 'es-MX')) {
      expect(resolver.hasRegionalCatalog(pref)).toBe(false);
    }
    expect(await loadRegionalSpeciesNames('es-MX')).toBe(true);
    // never needs a delta
    expect(await loadRegionalSpeciesNames('es-AR')).toBe(true);
    expect(await waitForSpeciesNamePreferenceCatalog('es-419')).toBe(true);
  });

  it('fetches taxonomy-species, taxonomy-families and only the requested delta in a browser-like environment', async () => {
    vi.stubGlobal('window', {});
    const requested: string[] = [];
    const fetchImpl = (async (url: string) => {
      requested.push(String(url));
      const rel = String(url).replace(/^.*?data\//, 'public/data/');
      const file = path.resolve(rel);
      if (!fs.existsSync(file)) {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      const body = JSON.parse(fs.readFileSync(file, 'utf8'));
      return { ok: true, status: 200, json: async () => body };
    }) as unknown as typeof fetch;

    await loadTaxonomyCatalogs({ fetchImpl });
    expect(await loadRegionalSpeciesNames('es-CL', { fetchImpl })).toBe(true);
    expect(requested.some((u) => u.endsWith('data/taxonomy-species.json'))).toBe(true);
    expect(requested.some((u) => u.endsWith('data/taxonomy-families.json'))).toBe(true);
    const regional = requested.filter((u) => u.includes('taxonomy-regional'));
    expect(regional).toHaveLength(1);
    expect(regional[0]!.endsWith('data/taxonomy-regional/es-CL.json')).toBe(true);

    const res = getTaxonomyResolversSync().speciesResolver.resolveSpeciesName(
      inputFor(tero),
      'es-CL'
    );
    expect(res.displayName).toBe('Queltehue común');
    expect(res.source).toBe('regional_spanish');
  });

  it('keeps a safe global fallback when a delta cannot be loaded and recovers on retry', async () => {
    await loadTaxonomyCatalogs();
    const failed = await loadRegionalSpeciesNames('es-PE', {
      payload: { metadata: {}, names: undefined as unknown as Record<string, string> }
    });
    expect(failed).toBe(false);
    const resolver = getTaxonomyResolversSync().speciesResolver;
    const fallback = resolver.resolveSpeciesName(inputFor(tero), 'es-PE');
    expect(fallback.displayName).toBe('Avefría tero');
    expect(fallback.tier).toBe(2);

    expect(await loadRegionalSpeciesNames('es-PE')).toBe(true);
    expect(resolver.resolveSpeciesName(inputFor(tero), 'es-PE').displayName).toBe('Avefría Tero');
  });

  it('shows regional names that differ from the global and Argentine ones', async () => {
    await loadTaxonomyCatalogs();
    await Promise.all(
      (['es-MX', 'es-CL', 'es-CR', 'es-PY', 'es-UY'] as const).map((p) => loadRegionalSpeciesNames(p))
    );
    const r = getTaxonomyResolversSync().speciesResolver;
    const name = (p: SpeciesNamePreference) => r.resolveSpeciesName(inputFor(tero), p).displayName;
    expect(name('es-419')).toBe('Avefría tero');
    expect(name('es-ES')).toBe('Avefría tero');
    expect(name('es-AR')).toBe('Tero');
    expect(name('es-MX')).toBe('Avefría Tero');
    expect(name('es-CL')).toBe('Queltehue común');
    expect(name('es-CR')).toBe('Chorlitazo Sureño');
    expect(name('es-PY')).toBe('Tero tero');
    expect(name('es-UY')).toBe('Tero');
    expect(name('en')).toBe('Southern Lapwing');
    expect(name('scientific')).toBe('Vanellus chilensis');
  });

  it('preserves the native capitalization of each variant', async () => {
    await loadTaxonomyCatalogs();
    await Promise.all((['es-MX', 'es-CL'] as const).map((p) => loadRegionalSpeciesNames(p)));
    const r = getTaxonomyResolversSync().speciesResolver;
    const name = (p: SpeciesNamePreference) => r.resolveSpeciesName(inputFor(eudromia), p).displayName;
    expect(name('es-419')).toBe('Martineta común'); // global: sentence case
    expect(name('es-AR')).toBe('Martineta Copetona'); // Argentina: Title Case
    expect(name('es-MX')).toBe('Tinamú Crestado Común'); // Mexico: Title Case
    expect(name('es-CL')).toBe('Perdiz copetona'); // Chile: sentence case
  });

  it('applies regional -> global -> English -> scientific for taxa missing a name', async () => {
    await loadTaxonomyCatalogs();
    await loadRegionalSpeciesNames('es-CL');
    const r = getTaxonomyResolversSync().speciesResolver;

    // Regional name absent -> global Spanish (Common Wood-Pigeon has no Chilean name)
    const pigeon = taxa['columba palumbus']!;
    const pigeonRes = r.resolveSpeciesName(inputFor(pigeon), 'es-CL');
    expect(pigeonRes.displayName).toBe('Paloma torcaz');
    expect(pigeonRes.source).toBe('global_spanish');

    // Uncataloged taxon with CSV English name -> English
    const rare: SpeciesNameResolutionInput = {
      speciesBinomial: 'Fictus avis',
      normalizedScientificName: 'Fictus avis',
      commonNameRaw: 'Fictional Bird'
    };
    const rareRes = r.resolveSpeciesName(rare, 'es-CL');
    expect(rareRes.source).toBe('english');
    expect(rareRes.displayName).toBe('Fictional Bird');

    // Nothing known -> scientific name
    const unknown: SpeciesNameResolutionInput = {
      speciesBinomial: 'Mysterious birdus',
      normalizedScientificName: 'Mysterious birdus',
      commonNameRaw: ''
    };
    const sciRes = r.resolveSpeciesName(unknown, 'es-CL');
    expect(sciRes.source).toBe('scientific');
    expect(sciRes.displayName).toBe('Mysterious birdus');
  });

  it('uses the full four-tier chain with explicit maps (regional -> global -> en -> scientific)', () => {
    const resolver = new CentralizedSpeciesNameResolver({
      byCodeMap: new Map([
        ['aaa', { sci: 'Aus aus', es: 'Global A', en: 'English A' }],
        ['bbb', { sci: 'Bus bus', es: null, en: 'English B' }]
      ])
    });
    resolver.registerRegionalCatalogByCode('es-CR', { aaa: 'Regional A' });
    const mk = (code: string, sci: string): SpeciesNameResolutionInput => ({
      speciesBinomial: sci,
      normalizedScientificName: sci,
      commonNameRaw: '',
      ebirdCode: code
    });
    expect(resolver.resolveSpeciesName(mk('aaa', 'Aus aus'), 'es-CR').displayName).toBe('Regional A');
    expect(resolver.resolveSpeciesName(mk('aaa', 'Aus aus'), 'es-CL').displayName).toBe('Global A');
    expect(resolver.resolveSpeciesName(mk('bbb', 'Bus bus'), 'es-CR').displayName).toBe('English B');
    expect(resolver.resolveSpeciesName(mk('ccc', 'Cus cus'), 'es-CR').displayName).toBe('Cus cus');
    expect(resolver.resolveSpeciesName(mk('aaa', 'Aus aus'), 'en').displayName).toBe('English A');
  });
});

describe('Official regional Spanish catalog — subspecies (issf) parent fallback', () => {
  beforeEach(() => {
    resetTaxonomyCatalogCacheForTesting();
  });

  const inheriting = Object.values(taxa).filter((t) => t.cat === 'issf' && t.source === 'parent_species');

  it('keeps a Spanish name for every issf: 460 inherit the parent species name (never an English trinomial)', () => {
    expect(inheriting).toHaveLength(460);
    for (const t of inheriting) {
      const parent = taxa[t.parent!]!;
      expect(parent.cat).toBe('species');
      expect(t.es).toBe(parent.es); // global parent name, not the Argentine one
    }
    expect(catalogReport.coverageByCategory.issf.requiresParentFallbackEs).toBe(460);
  });

  it('resolves global and Argentine names from the parent species while keeping the trinomial identity', async () => {
    const bundle = await loadTaxonomyCatalogs();
    const r = bundle.speciesResolver;
    const candidate = inheriting.find((t) => taxa[t.parent!]!.es_AR && !t.es_AR)!;
    expect(candidate).toBeDefined();
    const parent = taxa[candidate.parent!]!;

    const global = r.resolveSpeciesName(inputFor(candidate), 'es-419');
    expect(global.displayName).toBe(parent.es);
    expect(global.resolvedScientificName).toBe(candidate.sci);

    const ar = r.resolveSpeciesName(inputFor(candidate), 'es-AR');
    expect(ar.displayName).toBe(parent.es_AR);
    expect(ar.source).toBe('regional_spanish');
    expect(ar.resolvedScientificName).toBe(candidate.sci);

    const sci = r.resolveSpeciesName(inputFor(candidate), 'scientific');
    expect(sci.displayName).toBe(candidate.sci);
  });

  it('inherits the parent species regional name from a lazily loaded delta', async () => {
    await loadTaxonomyCatalogs();
    await loadRegionalSpeciesNames('es-MX');
    const delta = readDelta('es-MX').names;
    const candidate = inheriting.find((t) => delta[taxa[t.parent!]!.code] && !delta[t.code])!;
    expect(candidate).toBeDefined();
    const parent = taxa[candidate.parent!]!;
    const res = getTaxonomyResolversSync().speciesResolver.resolveSpeciesName(
      inputFor(candidate),
      'es-MX'
    );
    expect(res.displayName).toBe(delta[parent.code]);
    expect(res.resolvedScientificName).toBe(candidate.sci);
  });

  it('does not override an issf that has its own regional name', async () => {
    const bundle = await loadTaxonomyCatalogs();
    const own = taxa['zonotrichia capensis australis']!;
    expect(bundle.speciesResolver.resolveSpeciesName(inputFor(own), 'es-AR').displayName).toBe(
      'Chingolo (australis)'
    );
    expect(bundle.speciesResolver.resolveSpeciesName(inputFor(own), 'es-419').displayName).toBe(
      'Chingolo común (australis)'
    );
  });
});
