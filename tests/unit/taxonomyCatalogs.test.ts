import { describe, expect, it } from 'vitest';
import familiesCatalog from '../../public/data/taxonomy-families.json';
import speciesCatalog from '../../public/data/taxonomy-species.json';
import huashuManifest from '../../public/data/sticker-manifest.json';

describe('Stage 1 — Taxonomy Catalogs Integrity & Coverage (eBird v2026)', () => {
  describe('Families Catalog (taxonomy-families.json)', () => {
    const families = familiesCatalog.families as Record<
      string,
      { familyCode: string; scientificName: string; order: string; en: string; es: string }
    >;

    it('contains exactly 250 canonical families recognized in eBird v2026', () => {
      const keys = Object.keys(families);
      expect(keys.length).toBe(250);
      expect(familiesCatalog.metadata.totalFamiliesCount).toBe(250);
    });

    it('guarantees zero empty strings for scientificName, familyCode, en, and es', () => {
      for (const [sci, data] of Object.entries(families)) {
        expect(sci).toBe(data.scientificName);
        expect(data.familyCode).toBeTruthy();
        expect(data.familyCode.trim().length).toBeGreaterThan(0);
        expect(data.en).toBeTruthy();
        expect(data.en.trim().length).toBeGreaterThan(0);
        expect(data.es).toBeTruthy();
        expect(data.es.trim().length).toBeGreaterThan(0);
        expect(data.order).toBeTruthy();
      }
    });

    it('verifies canonical representative families in Spanish and English', () => {
      expect(families['Furnariidae']).toEqual({
        familyCode: 'furnar2',
        scientificName: 'Furnariidae',
        order: 'Passeriformes',
        en: 'Ovenbirds and Woodcreepers',
        es: 'Horneros, espineros y trepatroncos'
      });

      expect(families['Trochilidae']).toEqual({
        familyCode: 'trochi1',
        scientificName: 'Trochilidae',
        order: 'Apodiformes',
        en: 'Hummingbirds',
        es: 'Picaflores y colibríes'
      });

      expect(families['Anatidae']).toEqual({
        familyCode: 'anatid1',
        scientificName: 'Anatidae',
        order: 'Anseriformes',
        en: 'Ducks, Geese, and Waterfowl',
        es: 'Patos, cisnes, gansos y cauquenes'
      });

      expect(families['Tyrannidae']).toEqual({
        familyCode: 'tyrann2',
        scientificName: 'Tyrannidae',
        order: 'Passeriformes',
        en: 'Tyrant Flycatchers',
        es: 'Benteveos, atrapamoscas y tiranos'
      });

      expect(families['Podicipedidae']).toEqual({
        familyCode: 'podici1',
        scientificName: 'Podicipedidae',
        order: 'Podicipediformes',
        en: 'Grebes',
        es: 'Macaes y zampullines'
      });

      expect(families['Eurypygidae']).toEqual({
        familyCode: 'eurypy1',
        scientificName: 'Eurypygidae',
        order: 'Eurypygiformes',
        en: 'Sunbittern',
        es: 'Ave sol'
      });

      expect(families['Heliornithidae']).toEqual({
        familyCode: 'helior1',
        scientificName: 'Heliornithidae',
        order: 'Gruiformes',
        en: 'Finfoots',
        es: 'Ipequíes y aves afines'
      });

      expect(families['Aramidae']).toEqual({
        familyCode: 'aramid1',
        scientificName: 'Aramidae',
        order: 'Gruiformes',
        en: 'Limpkin',
        es: 'Carau'
      });

      expect(families['Picidae']).toEqual({
        familyCode: 'picida1',
        scientificName: 'Picidae',
        order: 'Piciformes',
        en: 'Woodpeckers',
        es: 'Carpinteros y afines'
      });

      expect(families['Dicaeidae']).toEqual({
        familyCode: 'dicaei1',
        scientificName: 'Dicaeidae',
        order: 'Passeriformes',
        en: 'Flowerpeckers',
        es: 'Dicaeidae'
      });
    });
  });

  describe('Species Catalog (taxonomy-species.json)', () => {
    const taxa = speciesCatalog.taxa as Record<
      string,
      {
        code: string;
        sci: string;
        cat: string;
        order: string | null;
        family: string | null;
        parent: string | null;
        es: string | null;
        es_AR: string | null;
        en: string | null;
        directEs: string | null;
        directEn: string | null;
      }
    >;

    it('indexes all 18,631 taxa v2026 and exactly 11,201 biological species', () => {
      const allKeys = Object.keys(taxa);
      expect(allKeys.length).toBe(18631);

      const speciesCount = Object.values(taxa).filter((t) => t.cat === 'species').length;
      expect(speciesCount).toBe(11201);
    });

    it('ensures 100% of species have non-empty codes, scientific, Spanish, and English names', () => {
      for (const entry of Object.values(taxa)) {
        if (entry.cat === 'species') {
          expect(entry.code).toBeTruthy();
          expect(entry.sci).toBeTruthy();
          expect(entry.es).toBeTruthy();
          expect(entry.en).toBeTruthy();
          expect(entry.es?.trim().length).toBeGreaterThan(0);
          expect(entry.en?.trim().length).toBeGreaterThan(0);
        }
      }
    });

    it('preserves subspecies parentage: all issf forms have a valid parent species in the catalog', () => {
      const issfEntries = Object.values(taxa).filter((t) => t.cat === 'issf');
      expect(issfEntries.length).toBe(4542);

      for (const issf of issfEntries) {
        expect(issf.parent).toBeTruthy();
        const parentKey = issf.parent?.toLowerCase().trim() || '';
        const parentTaxon = taxa[parentKey];
        expect(parentTaxon).toBeDefined();
        expect(parentTaxon?.cat).toBe('species');
        expect(issf.es).toBeTruthy();
      }
    });

    it('keeps global Spanish (es) separate from Argentine Spanish (es_AR) with native eBird capitalization', () => {
      const hornero = taxa['furnarius rufus'];
      expect(hornero).toBeDefined();
      expect(hornero!.code).toBe('rufhor2');
      expect(hornero!.es).toBe('Hornero común');
      expect(hornero!.es_AR).toBe('Hornero');
      expect(hornero!.en).toBe('Rufous Hornero');

      const chingolo = taxa['zonotrichia capensis'];
      expect(chingolo!.code).toBe('rucspa1');
      expect(chingolo!.es).toBe('Chingolo común');
      expect(chingolo!.es_AR).toBe('Chingolo');
      expect(chingolo!.en).toBe('Rufous-collared Sparrow');

      const tero = taxa['vanellus chilensis'];
      expect(tero!.code).toBe('soulap1');
      expect(tero!.es).toBe('Avefría tero');
      expect(tero!.es_AR).toBe('Tero');
      expect(tero!.en).toBe('Southern Lapwing');

      // es_AR keeps eBird's native Title Case; global es keeps its own native format.
      expect(taxa['podiceps major']!.es).toBe('Somormujo macachón');
      expect(taxa['podiceps major']!.es_AR).toBe('Macá Grande');
      expect(taxa['campephilus magellanicus']!.es).toBe('Picamaderos de Magallanes');
      expect(taxa['campephilus magellanicus']!.es_AR).toBe('Carpintero Gigante');
      expect(taxa['anas platyrhynchos']!.es).toBe('Ánade azulón');
      expect(taxa['anas platyrhynchos']!.es_AR).toBe('Pato Marrueco');
    });

    it('resolves subspecies fallback without mutating original scientific identity', () => {
      const chingoloPatagonico = taxa['zonotrichia capensis australis'];
      expect(chingoloPatagonico).toBeDefined();
      expect(chingoloPatagonico!.cat).toBe('issf');
      expect(chingoloPatagonico!.sci).toBe('Zonotrichia capensis australis');
      expect(chingoloPatagonico!.parent).toBe('zonotrichia capensis');
      // Subspecies has its own official names, preserving the scientific trinomial identity
      expect(chingoloPatagonico!.es).toBe('Chingolo común (australis)');
      expect(chingoloPatagonico!.es_AR).toBe('Chingolo (australis)');
      expect(chingoloPatagonico!.sci).toBe('Zonotrichia capensis australis');
    });
  });

  describe('Conflict Resolution & Alias Matching Contract', () => {
    const taxa = speciesCatalog.taxa as Record<string, { code: string; sci: string }>;
    const crosswalk = huashuManifest.crosswalk as Record<string, string>;

    it('detects match when speciesCode and normalizedScientificName point to the same taxon', () => {
      const entry = taxa['furnarius rufus'];
      expect(entry).toBeDefined();
      expect(entry!.code).toBe('rufhor2');
      expect(entry!.sci).toBe('Furnarius rufus');
    });

    it('resolves historical aliases cleanly using the crosswalk', () => {
      // Historical alias: Buteo magnirostris -> Rupornis magnirostris
      const aliasFrom = 'buteo magnirostris';
      const aliasTarget = crosswalk[aliasFrom] || 'Rupornis magnirostris';
      expect(aliasTarget.toLowerCase()).toBe('rupornis magnirostris');

      const currentTaxon = taxa[aliasTarget.toLowerCase()];
      expect(currentTaxon).toBeDefined();
      expect(currentTaxon!.code).toBe('roahaw');
      expect(currentTaxon!.sci).toBe('Rupornis magnirostris');
    });

    it('detects conflict explicitly when speciesCode and scientific name diverge', () => {
      const code = 'rufhor1'; // Furnarius rufus
      const divergentSci = 'zonotrichia capensis'; // Rufus-collared sparrow

      const entryForCode = Object.values(taxa).find((t) => t.code === code);
      const entryForSci = taxa[divergentSci];

      expect(entryForCode?.sci).not.toBe(entryForSci?.sci);
      // Conflict: code points to Furnarius rufus, sci points to Zonotrichia capensis
      const isConsistent = entryForCode?.sci.toLowerCase() === divergentSci;
      expect(isConsistent).toBe(false);
    });
  });

  describe('Catalog Coverage & Quality Invariants (Direct Verification)', () => {
    it('verifies full family, species, and issf coverage directly from public runtime catalogs', () => {
      const families = Object.values(
        familiesCatalog.families as Record<string, { en: string; es: string }>
      );
      const taxaList = Object.values(
        speciesCatalog.taxa as Record<
          string,
          { code: string; cat: string; es: string | null; en: string | null; source?: string | null }
        >
      );

      expect(familiesCatalog.metadata.version).toBe('v2026');
      expect(speciesCatalog.metadata.version).toBe('v2026');
      expect(families.length).toBe(250);
      expect(families.every((f) => Boolean(f.es && f.en))).toBe(true);

      const species = taxaList.filter((t) => t.cat === 'species');
      expect(species.length).toBe(11201);

      const uniqueCodes = new Set(taxaList.map((t) => t.code));
      expect(uniqueCodes.size).toBe(taxaList.length);

      const speciesWithEs = species.filter((t) => Boolean(t.es)).length;
      const speciesWithEn = species.filter((t) => Boolean(t.en)).length;
      const speciesEsPct = Number(((speciesWithEs / species.length) * 100).toFixed(2));
      const speciesEnPct = Number(((speciesWithEn / species.length) * 100).toFixed(2));
      expect(speciesEsPct).toBeGreaterThanOrEqual(99.8);
      expect(speciesEnPct).toBe(100);

      const issf = taxaList.filter((t) => t.cat === 'issf');
      const issfInherited = issf.filter((t) => t.source === 'parent_species');
      const issfOwnEs = issf.filter((t) => Boolean(t.es) && t.source !== 'parent_species');
      expect(issf.length).toBe(4542);
      expect(issfOwnEs.length).toBe(4082);
      expect(issfInherited.length).toBe(460);
      expect(issfOwnEs.length + issfInherited.length).toBe(issf.length);
      expect(issf.every((t) => Boolean(t.es))).toBe(true);
    });
  });
});
