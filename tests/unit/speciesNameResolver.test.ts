import { describe, expect, it } from 'vitest';
import {
  CentralizedSpeciesNameResolver,
  CentralizedFamilyNameResolver,
  defaultSpeciesNameResolver,
  buildSpeciesNameResolverFromTaxonomy,
  toArgentineTitleCase,
  type SpeciesNameResolutionInput
} from '../../src/modules/07-taxonomy-resolver/speciesNameResolver';
import speciesCatalog from '../../public/data/taxonomy-species.json';
import familiesCatalog from '../../public/data/taxonomy-families.json';

describe('Regional Species-Name Resolver Contract & 4-Tier Fallback (Stage 1)', () => {
  const sampleTaxon: SpeciesNameResolutionInput = {
    speciesBinomial: 'Furnarius rufus',
    normalizedScientificName: 'Furnarius rufus',
    commonNameRaw: 'Rufous Hornero',
    ebirdCode: 'rufhor1'
  };

  describe('Contractual 4-Tier Resolution Order', () => {
    // Construct a resolver with mock catalogs representing the future data layers
    const regionalCatalogs = new Map<string, ReadonlyMap<string, string>>([
      [
        'es-AR',
        new Map([
          ['furnarius rufus', 'Hornero'],
          ['cyanocorax chrysops', 'Urraca común']
        ])
      ],
      [
        'es-MX',
        new Map([
          ['tyrannus melancholicus', 'Tirano tropical']
        ])
      ]
    ]);

    const globalSpanishCatalog = new Map([
      ['furnarius rufus', 'Hornero común'],
      ['cyanocorax chrysops', 'Chara moñuda'],
      ['tyrannus melancholicus', 'Tirano melancólico'],
      ['zonotrichia capensis', 'Chingolo común']
    ]);

    const englishCatalog = new Map([
      ['furnarius rufus', 'Rufous Hornero'],
      ['cyanocorax chrysops', 'Plush-crested Jay'],
      ['zonotrichia capensis', 'Rufous-collared Sparrow']
    ]);

    const testResolver = new CentralizedSpeciesNameResolver({
      regionalCatalogs,
      globalSpanishCatalog,
      englishCatalog
    });

    it('resolves Tier 1: Selected Regional Spanish name when available', () => {
      const res = testResolver.resolveSpeciesName(sampleTaxon, 'es-AR');
      expect(res.tier).toBe(1);
      expect(res.source).toBe('regional_spanish');
      expect(res.displayName).toBe('Hornero');
      expect(res.resolvedScientificName).toBe('Furnarius rufus');
    });

    it('falls back to Tier 2: Global Spanish common name (formatted to Argentine Title Case for es-AR) when regional variant is absent', () => {
      // Zonotrichia capensis has no es-AR regional override in mock, but has global Spanish
      const chingolo: SpeciesNameResolutionInput = {
        speciesBinomial: 'Zonotrichia capensis',
        normalizedScientificName: 'Zonotrichia capensis',
        commonNameRaw: 'Rufous-collared Sparrow',
        ebirdCode: 'rucspa1'
      };

      const res = testResolver.resolveSpeciesName(chingolo, 'es-AR');
      expect(res.tier).toBe(2);
      expect(res.source).toBe('global_spanish');
      expect(res.displayName).toBe('Chingolo Común');
    });

    it('resolves Tier 2 directly when preference is global Spanish (es-419)', () => {
      const res = testResolver.resolveSpeciesName(sampleTaxon, 'es-419');
      expect(res.tier).toBe(2);
      expect(res.source).toBe('global_spanish');
      expect(res.displayName).toBe('Hornero común');
    });

    it('falls back to Tier 3: English common name when Spanish name is unavailable', () => {
      const rareBird: SpeciesNameResolutionInput = {
        speciesBinomial: 'Acrocephalus familiaris',
        normalizedScientificName: 'Acrocephalus familiaris',
        commonNameRaw: 'Millerbird',
        ebirdCode: 'miller'
      };

      // Not in regional or global Spanish catalog; should fall back to English
      const res = testResolver.resolveSpeciesName(rareBird, 'es-AR');
      expect(res.tier).toBe(3);
      expect(res.source).toBe('english');
      expect(res.displayName).toBe('Millerbird');
    });

    it('falls back to Tier 4: Scientific name when no common name exists in any language', () => {
      const uncatalogedTaxon: SpeciesNameResolutionInput = {
        speciesBinomial: 'Mysterious birdus',
        normalizedScientificName: 'Mysterious birdus',
        commonNameRaw: '',
        ebirdCode: null
      };

      const res = testResolver.resolveSpeciesName(uncatalogedTaxon, 'es-AR');
      expect(res.tier).toBe(4);
      expect(res.source).toBe('scientific');
      expect(res.displayName).toBe('Mysterious birdus');
      expect(res.resolvedScientificName).toBe('Mysterious birdus');
    });

    it('bypasses common names directly to Tier 4 when preference is explicitly "scientific"', () => {
      const res = testResolver.resolveSpeciesName(sampleTaxon, 'scientific');
      expect(res.tier).toBe(4);
      expect(res.source).toBe('scientific');
      expect(res.displayName).toBe('Furnarius rufus');
    });
  });

  describe('Default Resolver Behavior (Stage 1 Decoupled State)', () => {
    it('provides clean fallback to commonNameRaw or scientific name before regional datasets are integrated', () => {
      const res = defaultSpeciesNameResolver.resolveSpeciesName(sampleTaxon, 'es-AR');
      // In Stage 1 without regional dataset loaded, falls through cleanly to raw English common name
      expect(res.tier).toBe(3);
      expect(res.source).toBe('english');
      expect(res.displayName).toBe('Rufous Hornero');
    });

    it('resolves cleanly to scientific name if commonNameRaw is Unnamed Taxon', () => {
      const unnamed: SpeciesNameResolutionInput = {
        speciesBinomial: 'Buteo polyosoma',
        normalizedScientificName: 'Buteo polyosoma',
        commonNameRaw: 'Unnamed Taxon'
      };
      const res = defaultSpeciesNameResolver.resolveSpeciesName(unnamed, 'es-419');
      expect(res.tier).toBe(4);
      expect(res.source).toBe('scientific');
      expect(res.displayName).toBe('Buteo polyosoma');
    });
  });

  describe('Integration with eBird v2026 Taxonomy Catalogs', () => {
    const liveResolver = buildSpeciesNameResolverFromTaxonomy(speciesCatalog as any);
    const familyResolver = new CentralizedFamilyNameResolver(familiesCatalog as any);

    it('resolves species names with Argentine priority', () => {
      const horneroInput: SpeciesNameResolutionInput = {
        speciesBinomial: 'Furnarius rufus',
        normalizedScientificName: 'Furnarius rufus',
        commonNameRaw: 'Rufous Hornero',
        ebirdCode: 'rufhor2'
      };

      const resAr = liveResolver.resolveSpeciesName(horneroInput, 'es-AR');
      expect(resAr.displayName).toBe('Hornero');
      expect(resAr.tier).toBe(1);
      expect(resAr.source).toBe('regional_spanish');

      const resEn = liveResolver.resolveSpeciesName(horneroInput, 'en');
      expect(resEn.displayName).toBe('Rufous Hornero');
      expect(resEn.tier).toBe(3);
      expect(resEn.source).toBe('english');

      const resSci = liveResolver.resolveSpeciesName(horneroInput, 'scientific');
      expect(resSci.displayName).toBe('Furnarius rufus');
      expect(resSci.tier).toBe(4);
      expect(resSci.source).toBe('scientific');
    });

    it('falls back from es-AR to global Spanish for species without an Argentine regional name', () => {
      const aricaInput: SpeciesNameResolutionInput = {
        speciesBinomial: 'Eulidia yarrellii',
        normalizedScientificName: 'Eulidia yarrellii',
        commonNameRaw: 'Chilean Woodstar',
        ebirdCode: 'chiwoo1'
      };

      const resAr = liveResolver.resolveSpeciesName(aricaInput, 'es-AR');
      expect(resAr.displayName).toBe('Colibrí de Arica');
      expect(resAr.tier).toBe(2);
      expect(resAr.source).toBe('global_spanish');
    });

    it('resolves by ebirdCode directly when species code index is queried', () => {
      const codeOnlyInput: SpeciesNameResolutionInput = {
        speciesBinomial: null,
        normalizedScientificName: '',
        commonNameRaw: '',
        ebirdCode: 'roahaw'
      };

      const resAr = liveResolver.resolveSpeciesName(codeOnlyInput, 'es-AR');
      expect(resAr.displayName).toBe('Taguató');
      expect(resAr.tier).toBe(1);

      const resEn = liveResolver.resolveSpeciesName(codeOnlyInput, 'en');
      expect(resEn.displayName).toBe('Roadside Hawk');
      expect(resEn.tier).toBe(3);
    });

    it('resolves canonical family names according to the approved v2026 editorial catalog', () => {
      expect(familyResolver.resolveFamilyName('Podicipedidae', 'es')).toBe('Macaes y zampullines');
      expect(familyResolver.resolveFamilyName('Podicipedidae', 'en')).toBe('Grebes');
      expect(familyResolver.resolveFamilyName('Podicipedidae', 'scientific')).toBe('Podicipedidae');

      expect(familyResolver.resolveFamilyName('Eurypygidae', 'es')).toBe('Ave sol');
      expect(familyResolver.resolveFamilyName('Eurypygidae', 'en')).toBe('Sunbittern');

      expect(familyResolver.resolveFamilyName('Heliornithidae', 'es')).toBe('Ipequíes y aves afines');
      expect(familyResolver.resolveFamilyName('Heliornithidae', 'en')).toBe('Finfoots');

      expect(familyResolver.resolveFamilyName('Aramidae', 'es')).toBe('Carau');
      expect(familyResolver.resolveFamilyName('Aramidae', 'en')).toBe('Limpkin');

      expect(familyResolver.resolveFamilyName('Picidae', 'es')).toBe('Carpinteros y afines');
      expect(familyResolver.resolveFamilyName('Picidae', 'en')).toBe('Woodpeckers');

      expect(familyResolver.resolveFamilyName('Dicaeidae', 'es')).toBe('Dicaeidae');
      expect(familyResolver.resolveFamilyName('Dicaeidae', 'en')).toBe('Flowerpeckers');

      // Lookup by familyCode
      expect(familyResolver.resolveFamilyName('furnar2', 'es')).toBe('Horneros, espineros y trepatroncos');
      expect(familyResolver.resolveFamilyName('trochi1', 'es')).toBe('Picaflores y colibríes');
    });

    it('applies Argentine Title Case to family names only when locale is es-AR', () => {
      expect(familyResolver.resolveFamilyName('Furnariidae', 'es-AR')).toBe('Horneros, Espineros y Trepatroncos');
      expect(familyResolver.resolveFamilyName('Anatidae', 'es-AR')).toBe('Patos, Cisnes, Gansos y Cauquenes');
      expect(familyResolver.resolveFamilyName('Corvidae', 'es-AR')).toBe('Cuervos, Urracas y Arrendajos');
      expect(familyResolver.resolveFamilyName('Heliornithidae', 'es-AR')).toBe('Ipequíes y Aves Afines');
      expect(familyResolver.resolveFamilyName('Dicaeidae', 'es-AR')).toBe('Dicaeidae');

      // Other Spanish variants and global Spanish remain in Sentence case
      expect(familyResolver.resolveFamilyName('Furnariidae', 'es-419')).toBe('Horneros, espineros y trepatroncos');
      expect(familyResolver.resolveFamilyName('Furnariidae', 'es-ES')).toBe('Horneros, espineros y trepatroncos');
      expect(familyResolver.resolveFamilyName('Furnariidae', 'es-CL')).toBe('Horneros, espineros y trepatroncos');
      expect(familyResolver.resolveFamilyName('Furnariidae', 'es-MX')).toBe('Horneros, espineros y trepatroncos');
      expect(familyResolver.resolveFamilyName('Furnariidae', 'en')).toBe('Ovenbirds and Woodcreepers');
      expect(familyResolver.resolveFamilyName('Furnariidae', 'scientific')).toBe('Furnariidae');
    });

    it('normalizes global fallback names to Argentine Title Case for es-AR while leaving native es-AR, other regional variants, English, and Scientific untouched', () => {
      // 1. Native es-AR names (Tier 1) are returned verbatim without modification
      const calandria: SpeciesNameResolutionInput = {
        speciesBinomial: 'Mimus saturninus',
        normalizedScientificName: 'Mimus saturninus',
        commonNameRaw: 'Chalk-browed Mockingbird',
        ebirdCode: 'chbmoc1'
      };
      const resCalandriaAr = liveResolver.resolveSpeciesName(calandria, 'es-AR');
      expect(resCalandriaAr.tier).toBe(1);
      expect(resCalandriaAr.source).toBe('regional_spanish');
      expect(resCalandriaAr.displayName).toBe('Calandria Grande');

      // 2. Global Spanish fallback (Tier 2) under es-AR converts Sentence case to Argentine Title Case
      const tytoAlba: SpeciesNameResolutionInput = {
        speciesBinomial: 'Tyto alba',
        normalizedScientificName: 'Tyto alba',
        commonNameRaw: 'Western Barn Owl',
        ebirdCode: null
      };
      const resTytoAr = liveResolver.resolveSpeciesName(tytoAlba, 'es-AR');
      expect(resTytoAr.tier).toBe(2);
      expect(resTytoAr.source).toBe('global_spanish');
      expect(resTytoAr.displayName).toBe('Lechuza Común Occidental');
      expect(resTytoAr.resolvedScientificName).toBe('Tyto alba');

      // 3. Other Spanish preferences keep native Sentence case on global fallback
      expect(liveResolver.resolveSpeciesName(tytoAlba, 'es-419').displayName).toBe('Lechuza común occidental');
      expect(liveResolver.resolveSpeciesName(tytoAlba, 'es-ES').displayName).toBe('Lechuza común occidental');
      expect(liveResolver.resolveSpeciesName(tytoAlba, 'es-CL').displayName).toBe('Lechuza común occidental');
      expect(liveResolver.resolveSpeciesName(tytoAlba, 'es-MX').displayName).toBe('Lechuza común occidental');

      // 4. English and Scientific remain untouched
      expect(liveResolver.resolveSpeciesName(tytoAlba, 'en').displayName).toBe('Western Barn Owl');
      expect(liveResolver.resolveSpeciesName(tytoAlba, 'scientific').displayName).toBe('Tyto alba');
    });

    it('handles prepositions, conjunctions, accents, hyphens, punctuation, and bracketed/parenthesized qualifiers in toArgentineTitleCase', () => {
      // Prepositions, articles, and conjunctions inside names stay lowercase
      expect(toArgentineTitleCase('Gallito de las rocas andino')).toBe('Gallito de las Rocas Andino');
      expect(toArgentineTitleCase('Colibrí de Arica')).toBe('Colibrí de Arica');
      expect(toArgentineTitleCase('Horneros, espineros y trepatroncos')).toBe('Horneros, Espineros y Trepatroncos');
      expect(toArgentineTitleCase('Águila pescadora del norte')).toBe('Águila Pescadora del Norte');

      // First word and words following major separators are capitalized even if minor
      expect(toArgentineTitleCase('del bosque andino')).toBe('Del Bosque Andino');
      expect(toArgentineTitleCase('Cisne coscoroba / ganso blanco')).toBe('Cisne Coscoroba / Ganso Blanco');
      expect(toArgentineTitleCase('Ave: de los pantanos')).toBe('Ave: De los Pantanos');

      // Accents, ñ, ü, and hyphenated compounds
      expect(toArgentineTitleCase('Pájaro-paraguas longipendulado')).toBe('Pájaro-Paraguas Longipendulado');
      expect(toArgentineTitleCase('Águila-azor blanca')).toBe('Águila-Azor Blanca');
      expect(toArgentineTitleCase('Gaviota-de-capucho gris')).toBe('Gaviota-de-Capucho Gris');
      expect(toArgentineTitleCase('Ñandú común')).toBe('Ñandú Común');
      expect(toArgentineTitleCase('Pingüino de penacho amarillo')).toBe('Pingüino de Penacho Amarillo');

      // Taxonomic qualifiers in parentheses/brackets, sp., and hybrid 'x' remain untouched
      expect(toArgentineTitleCase('Chingolo común (australis)')).toBe('Chingolo Común (australis)');
      expect(toArgentineTitleCase('Hornero común [grupo leucopus]')).toBe('Hornero Común [grupo leucopus]');
      expect(toArgentineTitleCase('Pato real x pato maicero (híbrido)')).toBe('Pato Real x Pato Maicero (híbrido)');
      expect(toArgentineTitleCase('Colibrí sp.')).toBe('Colibrí sp.');
      expect(toArgentineTitleCase('Gaviota spp.')).toBe('Gaviota spp.');
    });
  });
});
