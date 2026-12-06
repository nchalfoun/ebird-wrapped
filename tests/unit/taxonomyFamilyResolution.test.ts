import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { extractCsvTextFromZipBuffer } from '../../src/modules/02-zip-csv-parser/zipCsvParser';
import {
  classifyScientificName,
  resolveObservationTaxon,
  resolveTaxonFamily
} from '../../src/modules/07-taxonomy-resolver/taxonomyResolver';
import {
  getCachedTaxonomyFamiliesPayload,
  getCachedTaxonomySpeciesPayload,
  loadTaxonomyCatalogs,
  resetTaxonomyCatalogCacheForTesting
} from '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import {
  processCsvDataset,
  rehydrateDatasetTaxonomy
} from '../../src/modules/pipeline';

const REPO_ROOT = resolve(__dirname, '../..');
const PRIVATE_FIXTURE_ABS_PATH = resolve(
  REPO_ROOT,
  'tests/fixtures/.PrivateFixtures/personal-ebird-export.zip'
);
const hasPersonalFixture = existsSync(PRIVATE_FIXTURE_ABS_PATH);

describe('v2026 Taxonomy Family Resolution & Card 8 Accuracy', () => {
  afterEach(() => {
    resetTaxonomyCatalogCacheForTesting();
  });

  describe('A. Taxonomic classification & family assignment', () => {
    it('assigns canonical v2026 families to species whose genera are absent from static GENUS_FAMILY_MAP_EN', async () => {
      const bundle = await loadTaxonomyCatalogs();
      expect(bundle.isLoaded).toBe(true);
      expect(getCachedTaxonomySpeciesPayload()).not.toBeNull();
      expect(getCachedTaxonomyFamiliesPayload()).not.toBeNull();

      // Trochilidae genera previously missing from GENUS_FAMILY_MAP_EN
      const colibri = classifyScientificName('Colibri coruscans', 'Sparkling Violetear', 4390);
      expect(colibri).toMatchObject({
        category: 'species',
        speciesBinomial: 'Colibri coruscans',
        isCountableSpecies: true,
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        familyFromLookup: 'Trochilidae (Hummingbirds)'
      });

      const florisuga = classifyScientificName('Florisuga mellivora', 'White-necked Jacobin', 4200);
      expect(florisuga.familyFromLookup).toBe('Trochilidae (Hummingbirds)');
      expect(florisuga.isCountableSpecies).toBe(true);

      // Thraupidae genera previously missing from GENUS_FAMILY_MAP_EN
      const ramphocelus = classifyScientificName('Ramphocelus carbo', 'Silver-beaked Tanager', 32500);
      expect(ramphocelus).toMatchObject({
        category: 'species',
        speciesBinomial: 'Ramphocelus carbo',
        isCountableSpecies: true,
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        familyFromLookup: 'Thraupidae (Tanagers and Allies)'
      });

      const stilpnia = classifyScientificName('Stilpnia cyanicollis', 'Blue-necked Tanager', 32600);
      expect(stilpnia.familyFromLookup).toBe('Thraupidae (Tanagers and Allies)');

      const coereba = classifyScientificName('Coereba flaveola', 'Bananaquit', 32700);
      expect(coereba.familyFromLookup).toBe('Thraupidae (Tanagers and Allies)');
    });

    it('falls back cleanly when the v2026 catalog is unavailable or a taxon is absent from it', () => {
      resetTaxonomyCatalogCacheForTesting();

      // Without v2026 loaded, unknown genus with taxonomicOrder uses controlled rule fallback
      const colibriFallback = classifyScientificName('Colibri coruscans', 'Sparkling Violetear', 4390);
      expect(colibriFallback).toMatchObject({
        category: 'species',
        speciesBinomial: 'Colibri coruscans',
        isCountableSpecies: true,
        resolutionStatus: 'resolved_rule',
        resolutionConfidence: 'medium',
        familyFromLookup: null
      });

      // Unknown binomial without supporting evidence remains unverified
      const fictitious = classifyScientificName('Fictitiousus inventus', 'Mystery Bird', null);
      expect(fictitious).toMatchObject({
        category: 'unverified',
        speciesBinomial: null,
        isCountableSpecies: false,
        resolutionStatus: 'unresolved',
        resolutionConfidence: 'low'
      });
    });

    it('consolidates subspecies, intergrades, and valid forms under their parent binomial without duplicating species', async () => {
      await loadTaxonomyCatalogs();

      // Trinomial issf in v2026
      const rheaSsp = classifyScientificName(
        'Rhea pennata tarapacensis/garleppi',
        'Lesser Rhea (Puna)',
        40
      );
      expect(rheaSsp).toMatchObject({
        category: 'subspecies',
        speciesBinomial: 'Rhea pennata',
        isCountableSpecies: true,
        familyFromLookup: 'Rheidae (Rheas)',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high'
      });

      // Valid form with species parent in v2026
      const brantForm = classifyScientificName(
        'Branta bernicla (Gray-bellied)',
        'Brant (Gray-bellied)',
        350
      );
      expect(brantForm).toMatchObject({
        category: 'subspecies',
        speciesBinomial: 'Branta bernicla',
        isCountableSpecies: true,
        familyFromLookup: 'Anatidae (Ducks, Geese, and Waterfowl)'
      });

      // Undescribed form with no species parent must remain non-countable
      const undescribed = classifyScientificName(
        'Odontophorus [undescribed form]',
        'Odontophorus [undescribed form]',
        900
      );
      expect(undescribed.isCountableSpecies).toBe(false);
      expect(undescribed.speciesBinomial).toBeNull();

      // Unlisted trinomial whose parent species IS in v2026
      const unlistedSsp = classifyScientificName(
        'Colibri coruscans germanus',
        'Sparkling Violetear (germanus)',
        4391
      );
      expect(unlistedSsp).toMatchObject({
        category: 'subspecies',
        speciesBinomial: 'Colibri coruscans',
        isCountableSpecies: true,
        familyFromLookup: 'Trochilidae (Hummingbirds)',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high'
      });

      // Nominate + subspecies in CSV must consolidate to 1 species in metrics
      const csv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers',
        'S100,Sparkling Violetear,Colibri coruscans,4390,1,CO-DC,,L1,Bogota,2026-03-01,07:00,eBird - Stationary Count,30,1,,,1',
        'S100,Sparkling Violetear (germanus),Colibri coruscans germanus,4391,2,CO-DC,,L1,Bogota,2026-03-01,07:00,eBird - Stationary Count,30,1,,,1'
      ].join('\n');
      const ds = processCsvDataset(csv, 'subspecies-consolidation.csv');
      const metrics = evaluateWrappedMetrics(ds, 2026);
      expect(metrics.taxonomicDiversity.value?.totalCountableSpecies).toBe(1);
      expect(metrics.taxonomicDiversity.value?.consolidatedSubspeciesCount).toBe(1);
      expect(metrics.taxonomicDiversity.value?.topFamilies).toEqual([
        expect.objectContaining({
          family: 'Trochilidae (Hummingbirds)',
          speciesCount: 1
        })
      ]);
    });

    it('resolves Passer domesticus, Chloephaga hybrida, and Chlidonias hybrida as valid species in BOTH v2026 and fallback modes', async () => {
      // 1. Fallback mode (v2026 catalog NOT loaded)
      resetTaxonomyCatalogCacheForTesting();

      const sparrowFallback = classifyScientificName('Passer domesticus', 'House Sparrow', 30100);
      expect(sparrowFallback).toMatchObject({
        category: 'species',
        speciesBinomial: 'Passer domesticus',
        isCountableSpecies: true
      });
      expect(resolveTaxonFamily(null, sparrowFallback.familyFromLookup, sparrowFallback.genus)).toBe(
        'Passeridae (Old World Sparrows)'
      );

      const kelpFallback = classifyScientificName('Chloephaga hybrida', 'Kelp Goose', 410);
      expect(kelpFallback).toMatchObject({
        category: 'species',
        speciesBinomial: 'Chloephaga hybrida',
        isCountableSpecies: true
      });
      expect(resolveTaxonFamily(null, kelpFallback.familyFromLookup, kelpFallback.genus)).toBe(
        'Anatidae (Ducks, Geese, and Waterfowl)'
      );

      const ternFallback = classifyScientificName('Chlidonias hybrida', 'Whiskered Tern', 6800);
      expect(ternFallback).toMatchObject({
        category: 'species',
        speciesBinomial: 'Chlidonias hybrida',
        isCountableSpecies: true
      });

      // 2. Canonical v2026 catalog mode
      await loadTaxonomyCatalogs();

      const sparrowV26 = classifyScientificName('Passer domesticus', 'House Sparrow', 30100);
      expect(sparrowV26).toMatchObject({
        category: 'species',
        speciesBinomial: 'Passer domesticus',
        isCountableSpecies: true,
        familyFromLookup: 'Passeridae (Old World Sparrows)',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high'
      });

      const kelpV26 = classifyScientificName('Chloephaga hybrida', 'Kelp Goose', 410);
      expect(kelpV26).toMatchObject({
        category: 'species',
        speciesBinomial: 'Chloephaga hybrida',
        isCountableSpecies: true,
        familyFromLookup: 'Anatidae (Ducks, Geese, and Waterfowl)',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high'
      });

      const ternV26 = classifyScientificName('Chlidonias hybrida', 'Whiskered Tern', 6800);
      expect(ternV26).toMatchObject({
        category: 'species',
        speciesBinomial: 'Chlidonias hybrida',
        isCountableSpecies: true,
        familyFromLookup: 'Laridae (Gulls, Terns, and Skimmers)',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high'
      });
    });

    it('preserves exclusion of legitimate domestic, hybrid, slash, and spuh taxa in both v2026 and fallback modes', async () => {
      const checkExclusions = () => {
        expect(
          classifyScientificName('Columba livia (Domestic type)', 'Rock Pigeon (Domestic type)', 1800)
        ).toMatchObject({ category: 'domestic', isCountableSpecies: false, speciesBinomial: null });

        expect(
          classifyScientificName('Columba livia', 'Rock Pigeon (Domestic type)', 1800)
        ).toMatchObject({ category: 'domestic', isCountableSpecies: false, speciesBinomial: null });

        expect(
          classifyScientificName('Anas platyrhynchos x rubripes', 'Mallard x American Black Duck (hybrid)', 500)
        ).toMatchObject({ category: 'hybrid', isCountableSpecies: false, speciesBinomial: null });

        expect(
          classifyScientificName('Empidonax alnorum/traillii', 'Alder/Willow Flycatcher', 15000)
        ).toMatchObject({ category: 'slash', isCountableSpecies: false, speciesBinomial: null });

        expect(
          classifyScientificName('Trochilidae sp.', 'hummingbird sp.', 4100)
        ).toMatchObject({ category: 'spuh', isCountableSpecies: false, speciesBinomial: null });
      };

      // Fallback mode
      resetTaxonomyCatalogCacheForTesting();
      checkExclusions();

      // v2026 loaded mode
      await loadTaxonomyCatalogs();
      checkExclusions();
    });
  });

  describe('B. Timing/order independence & late rehydration', () => {
    it('produces strictly identical metrics and Card 8 when rehydrating from fallback vs loading v2026 upfront', async () => {
      const csv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers',
        'S1,Sparkling Violetear,Colibri coruscans,4390,1,CO-DC,,L1,Bogota,2026-02-01,07:00,eBird - Stationary Count,30,1,,,1',
        'S1,White-necked Jacobin,Florisuga mellivora,4200,2,CO-DC,,L1,Bogota,2026-02-01,07:00,eBird - Stationary Count,30,1,,,1',
        'S1,Silver-beaked Tanager,Ramphocelus carbo,32500,1,CO-DC,,L1,Bogota,2026-02-01,07:00,eBird - Stationary Count,30,1,,,1',
        'S1,House Sparrow,Passer domesticus,30100,4,CO-DC,,L1,Bogota,2026-02-01,07:00,eBird - Stationary Count,30,1,,,1'
      ].join('\n');

      // Scenario 1: Process in fallback mode first (catalog NOT loaded yet)
      resetTaxonomyCatalogCacheForTesting();
      const fallbackDataset = processCsvDataset(csv, 'timing-test.csv');
      expect(fallbackDataset.taxonomyMetadata.version).toBe('v2024 (October 2024)');
      const fallbackMetrics = evaluateWrappedMetrics(fallbackDataset, 2026);
      expect(fallbackMetrics.taxonomicDiversity.value?.unassignedFamilySpeciesCount).toBe(3);

      // Catalog finishes loading later -> rehydrate dataset & re-evaluate metrics
      await loadTaxonomyCatalogs();
      const rehydratedDataset = rehydrateDatasetTaxonomy(fallbackDataset);
      expect(rehydratedDataset.taxonomyMetadata.version).toBe('v2026');
      const rehydratedMetrics = evaluateWrappedMetrics(rehydratedDataset, 2026);

      // Scenario 2: Process with v2026 catalog already loaded upfront
      const upfrontDataset = processCsvDataset(csv, 'timing-test.csv');
      const upfrontMetrics = evaluateWrappedMetrics(upfrontDataset, 2026);

      // Must be strictly identical regardless of load timing
      expect(rehydratedMetrics).toEqual(upfrontMetrics);
      expect(rehydratedMetrics.taxonomicDiversity.value?.unassignedFamilySpeciesCount).toBe(0);
      expect(rehydratedMetrics.taxonomicDiversity.value?.topFamilies).toEqual([
        expect.objectContaining({ family: 'Trochilidae (Hummingbirds)', speciesCount: 2 }),
        expect.objectContaining({ family: 'Passeridae (Old World Sparrows)', speciesCount: 1 }),
        expect.objectContaining({ family: 'Thraupidae (Tanagers and Allies)', speciesCount: 1 })
      ]);

      // Verify ResolvedTaxon carries v2026 metadata
      const sampleObs = upfrontDataset.observations[0]!;
      const resolved = resolveObservationTaxon(sampleObs);
      expect(resolved.taxonomyVersion).toBe('v2026');
      expect(resolved.family).toBe('Trochilidae (Hummingbirds)');
    });
  });

  describe.skipIf(!hasPersonalFixture)(
    'C. Card 8 reproduction on local personal export fixture (2026)',
    () => {
      it('matches v2026 reference counts for Trochilidae (23) and Thraupidae (31) with zero unassigned species', async () => {
        await loadTaxonomyCatalogs();
        const zipBuffer = readFileSync(PRIVATE_FIXTURE_ABS_PATH);
        const { csvFileName, csvText } = await extractCsvTextFromZipBuffer(
          new Uint8Array(zipBuffer)
        );

        const dataset = processCsvDataset(
          csvText,
          'personal-ebird-export.zip',
          csvFileName
        );
        const metrics2026 = evaluateWrappedMetrics(dataset, 2026);
        const div = metrics2026.taxonomicDiversity.value!;

        expect(dataset.taxonomyMetadata.version).toBe('v2026');
        expect(div.unassignedFamilySpeciesCount).toBe(0);

        const troch = div.topFamilies.find((f) => f.family.startsWith('Trochilidae'));
        const thraup = div.topFamilies.find((f) => f.family.startsWith('Thraupidae'));

        expect(thraup?.speciesCount).toBe(31);
        expect(troch?.speciesCount).toBe(23);

        // Card 8 podium includes both Thraupidae (#1) and Trochilidae (#2/#3)
        const resolvers = await loadTaxonomyCatalogs();
        const deck = buildWrappedStoryDeck(metrics2026, {
          locale: 'es-419',
          speciesNamePreference: 'es-AR',
          speciesNameResolver: resolvers.speciesResolver,
          familyNameResolver: resolvers.familyResolver
        });
        const card8 = deck.cards.find((c) => c.cardId === 'family_diversity');
        expect(card8).toBeDefined();
        const podiumFamilies = card8?.rankedList?.map((item) => item.secondaryLabel) ?? [];
        expect(podiumFamilies).toContain('Thraupidae');
        expect(podiumFamilies).toContain('Trochilidae');
      });
    }
  );
});
