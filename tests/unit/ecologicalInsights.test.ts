import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TaxonObservationSummary } from '../../src/modules/06-observation-engine/observationEngine';
import {
  buildHuashuTraitsCatalog,
  getCachedHuashuTraitsCatalog,
  loadHuashuTraitsCatalog,
  resolveHuashuSpecies,
  setHuashuTraitsCatalog,
  type HuashuCompactSpeciesRecord,
  type HuashuTraitsCatalog,
  type HuashuTraitsPayload
} from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import {
  evaluateEcologicalInsights,
  getConservationStatusFullLabel,
  normalizeIucnCategory
} from '../../src/modules/08-metrics-engine/ecologicalInsights';
import {
  evaluateWrappedMetrics,
  toShareSafeMetrics
} from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import {
  computeNextStoryIndex,
  formatStoryPositionCounter,
  getStoryCardAnalyticsType,
  renderStoryCardBody
} from '../../src/modules/10-story-player/storyPlayer';
import { processCsvDataset } from '../../src/modules/pipeline';

const REPO_ROOT = resolve(__dirname, '../..');
const SYNTHETIC_EN_CSV_PATH = resolve(
  REPO_ROOT,
  'tests/fixtures/synthetic-export-en.csv'
);
const HUASHU_ASSET_PATH = resolve(REPO_ROOT, 'public/data/huashu-traits.json');

function makeSpeciesSummary(
  speciesBinomial: string,
  commonName: string,
  checklistsCount = 1,
  quantifiedIndividualsSum = checklistsCount
): TaxonObservationSummary {
  return {
    scientificNameRaw: speciesBinomial,
    commonNameRaw: commonName,
    normalizedScientificName: speciesBinomial.toLowerCase(),
    speciesBinomial,
    commonName,
    category: 'species',
    isCountableSpecies: true,
    family: 'Testidae',
    taxonomicOrder: 1,
    firstSeenDate: '2025-05-01',
    firstSeenSubmissionId: 'S1',
    firstSeenYear: 2025,
    checklistsCount,
    quantifiedIndividualsSum,
    quantifiedObservationsCount: checklistsCount,
    xCountObservationsCount: 0,
    missingCountObservationsCount: 0,
    uniqueLocationIds: new Set(['L1'])
  };
}

function makeSpeciesMap(
  entries: Array<[string, string, number?, number?]>
): Map<string, TaxonObservationSummary> {
  const map = new Map<string, TaxonObservationSummary>();
  for (const [
    binomial,
    commonName,
    checklistsCount = 1,
    quantifiedIndividualsSum = checklistsCount
  ] of entries) {
    map.set(
      binomial.toLowerCase(),
      makeSpeciesSummary(
        binomial,
        commonName,
        checklistsCount,
        quantifiedIndividualsSum
      )
    );
  }
  return map;
}

function makeCatalog(
  species: HuashuCompactSpeciesRecord[],
  aliases: Record<string, string> = {}
): HuashuTraitsCatalog {
  const payload: HuashuTraitsPayload = {
    metadata: {
      sourceRepository: 'https://github.com/alchaincyf/huashu-bird-sticker',
      sourceFile: 'data/species.json',
      sourceVersion: '2.3.2',
      taxonomy: 'AviList v2026',
      dataLicense: 'MIT (compilation); AVONET CC BY 4.0; AviList v2026 CC BY 4.0',
      speciesCount: species.length,
      aliasesCount: Object.keys(aliases).length
    },
    species,
    aliases
  };
  return buildHuashuTraitsCatalog(payload);
}

describe('The Standouts (Card 9) & Huashu Traits Pipeline', () => {
  beforeEach(() => {
    setHuashuTraitsCatalog(null);
  });

  afterEach(() => {
    setHuashuTraitsCatalog(null);
  });

  it('ships compact public/data/huashu-traits.json without traits.habitat and preserves taxonConcept', () => {
    const raw = readFileSync(HUASHU_ASSET_PATH, 'utf-8');
    const payload = JSON.parse(raw) as HuashuTraitsPayload;

    expect(payload.metadata.sourceRepository).toBe(
      'https://github.com/alchaincyf/huashu-bird-sticker'
    );
    expect(payload.metadata.taxonomy).toBe('AviList v2026');
    expect(payload.species.length).toBeGreaterThan(10000);
    expect(Object.keys(payload.aliases ?? {}).length).toBeGreaterThan(50);

    for (const rec of payload.species) {
      expect(rec).not.toHaveProperty('habitat');
      expect(rec).not.toHaveProperty('h');
      expect(['same', 'broadened', 'narrowed', 'split', 'new']).toContain(rec.tc);
    }
  });

  it('loads Huashu catalog on demand via fetch, caches in memory, and fails safely without throwing', async () => {
    const samplePayload: HuashuTraitsPayload = {
      metadata: {
        sourceRepository: 'https://github.com/alchaincyf/huashu-bird-sticker',
        sourceFile: 'data/species.json',
        sourceVersion: '2.3.2',
        taxonomy: 'AviList v2026',
        dataLicense: 'CC BY 4.0',
        speciesCount: 1,
        aliasesCount: 0
      },
      species: [{ s: 'Furnarius rufus', tc: 'same', e: 'rufhor2', m: 48 }]
    };

    const failingFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500
    });
    expect(
      await loadHuashuTraitsCatalog(failingFetch as unknown as typeof fetch)
    ).toBeNull();
    expect(getCachedHuashuTraitsCatalog()).toBeNull();

    const successFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => samplePayload
    });

    const first = await loadHuashuTraitsCatalog(
      successFetch as unknown as typeof fetch
    );
    const second = await loadHuashuTraitsCatalog(
      successFetch as unknown as typeof fetch
    );

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(successFetch).toHaveBeenCalledTimes(1);
    expect(getCachedHuashuTraitsCatalog()).toBe(first);
  });

  it('enforces strict taxonomic reconciliation and rejects incompatible taxonConcept or partial matches', () => {
    const catalog = makeCatalog(
      [
        { s: 'Buteo swainsoni', tc: 'same', e: 'swahaw', m: 900, g: 'migratory', tl: 'Carnivore', tn: 'Vertivore', c: 'LC' },
        { s: 'Nannopterum brasilianum', tc: 'same', e: 'neocor', m: 1250, g: 'sedentary', tl: 'Carnivore', tn: 'Aquatic predator', c: 'LC' },
        { s: 'Porphyrio porphyrio', tc: 'broadened', e: 'purswa1', c: 'LC' },
        { s: 'Tangara splitus', tc: 'split', c: 'EN' },
        { s: 'Cyanocorax missing', tc: 'same', c: 'VU' }
      ],
      { 'phalacrocorax brasilianus': 'Nannopterum brasilianum' }
    );

    expect(resolveHuashuSpecies('Buteo swainsoni', catalog).status).toBe('resolved');
    expect(resolveHuashuSpecies('Buteo swainsoni swainsoni', catalog).status).toBe(
      'resolved'
    );
    const aliased = resolveHuashuSpecies('Phalacrocorax brasilianus', catalog);
    expect(aliased.status).toBe('resolved');
    if (aliased.status === 'resolved') {
      expect(aliased.resolvedScientificName).toBe('Nannopterum brasilianum');
    }

    expect(resolveHuashuSpecies('Porphyrio porphyrio', catalog)).toEqual({
      status: 'unresolved',
      reason: 'incompatible_taxon_concept',
      record: null
    });
    expect(resolveHuashuSpecies('Tangara splitus', catalog)).toEqual({
      status: 'unresolved',
      reason: 'incompatible_taxon_concept',
      record: null
    });
    expect(resolveHuashuSpecies('Cyanocorax missing', catalog)).toEqual({
      status: 'unresolved',
      reason: 'missing_ebird_id',
      record: null
    });
    expect(resolveHuashuSpecies('Buteo regalis', catalog)).toEqual({
      status: 'unresolved',
      reason: 'not_in_huashu',
      record: null
    });
    expect(resolveHuashuSpecies('Buteo sp.', catalog)).toEqual({
      status: 'unresolved',
      reason: 'invalid_binomial',
      record: null
    });
  });

  it('enforces <= 10 g threshold for Tiny Wonder and > 1,000 g (kg display) threshold for Giant', () => {
    const catalog = makeCatalog([
      { s: 'Chlorostilbon lucidus', tc: 'same', e: 'glibem1', m: 3.4, c: 'LC' },
      { s: 'Setophaga ruticilla', tc: 'same', e: 'amered', m: 10.0, c: 'LC' },
      { s: 'Passerella iliaca', tc: 'same', e: 'foxspa', m: 10.1, c: 'LC' },
      { s: 'Buteo platypterus', tc: 'same', e: 'brwhaw', m: 1000, c: 'LC' },
      { s: 'Grus americana', tc: 'same', e: 'whocra', m: 5826, c: 'LC' }
    ]);

    // Tiny Wonder <= 10 g & Giant > 1000 g
    const underAndOver = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Chlorostilbon lucidus', 'Glittering-bellied Emerald'],
        ['Grus americana', 'Whooping Crane']
      ]),
      catalog
    );
    expect(underAndOver.value?.tinyWonder?.massG).toBe(3.4);
    expect(underAndOver.value?.giant?.massG).toBe(5826);

    // Boundary: Tiny Wonder === 10 g included; Giant === 1000 g omitted
    const boundary = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Setophaga ruticilla', 'American Redstart'],
        ['Buteo platypterus', 'Broad-winged Hawk']
      ]),
      catalog
    );
    expect(boundary.value?.tinyWonder?.massG).toBe(10);
    expect(boundary.value?.giant).toBeNull();

    // > 10 g -> Tiny Wonder omitted
    const overTiny = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Passerella iliaca', 'Fox Sparrow'],
        ['Grus americana', 'Whooping Crane']
      ]),
      catalog
    );
    expect(overTiny.value?.tinyWonder).toBeNull();
    expect(overTiny.value?.giant?.massG).toBe(5826);

    // Check kg formatting on card: 5826 g -> 5.8 kg
    setHuashuTraitsCatalog(catalog);
    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: catalog
    });
    metrics.ecologicalInsights = underAndOver;
    const deck = buildWrappedStoryDeck(toShareSafeMetrics(metrics));
    const card = deck.cards.find((c) => c.cardId === 'ecological_insights')!;
    expect(card.title).toBe('The Standouts');
    expect(
      card.ecologicalStandouts?.find((s) => s.categoryId === 'tiny_wonder')
        ?.attributeLabel
    ).toBe('3.4 g');
    expect(
      card.ecologicalStandouts?.find((s) => s.categoryId === 'giant')
        ?.attributeLabel
    ).toBe('5.8 kg');
  });

  it('selects exactly one winner in Tiny Wonder and Giant breaking ties by checklists desc then scientific name asc', () => {
    const catalog = makeCatalog([
      { s: 'Discosura conversii', tc: 'same', e: 'grntho1', m: 3 },
      { s: 'Loddigesia mirabilis', tc: 'same', e: 'marspa1', m: 3 },
      { s: 'Aquila chrysaetos', tc: 'same', e: 'goleag', m: 4200 },
      { s: 'Haliaeetus leucocephalus', tc: 'same', e: 'baleag', m: 4200 }
    ]);

    const res = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Discosura conversii', 'Green Thorntail', 1, 2],
        ['Loddigesia mirabilis', 'Marvelous Spatuletail', 1, 1],
        ['Aquila chrysaetos', 'Golden Eagle', 2, 2],
        ['Haliaeetus leucocephalus', 'Bald Eagle', 4, 6]
      ]),
      catalog
    );

    // Green Thorntail (Discosura conversii) ties on mass (3g) and checklists (1) with Marvelous Spatuletail (Loddigesia mirabilis);
    // Alphabetical scientific name breaks the tie: Discosura < Loddigesia -> Green Thorntail wins alone.
    expect(res.value?.tinyWonder?.species.map((s) => s.commonName)).toEqual([
      'Green Thorntail'
    ]);
    // Bald Eagle (4 checklists) beats Golden Eagle (2 checklists) on mass tie (4200g).
    expect(res.value?.giant?.species.map((s) => s.commonName)).toEqual([
      'Bald Eagle'
    ]);

    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: catalog
    });
    metrics.ecologicalInsights = res;
    const deck = buildWrappedStoryDeck(toShareSafeMetrics(metrics));
    const card = deck.cards.find((c) => c.cardId === 'ecological_insights')!;
    const tinyStandout = card.ecologicalStandouts?.find(
      (s) => s.categoryId === 'tiny_wonder'
    )!;
    expect(tinyStandout.isTied).toBe(false);
    expect(tinyStandout.species).toHaveLength(1);
    expect(tinyStandout.species.every((sp) => Boolean(sp.sticker?.imageUrl))).toBe(
      true
    );

    const html = renderStoryCardBody(card);
    expect(html).toContain('Green Thorntail');
    expect(html).not.toContain('Marvelous Spatuletail');
    expect(html).toContain('3 g');
    expect(html).toContain('4.2 kg');
  });

  it('selects Traveler and Predator by checklists desc then scientific name asc, and removes aggregate counts/percentages', () => {
    const catalog = makeCatalog([
      { s: 'Ardea alba', tc: 'same', e: 'greegr', g: 'partially migratory', c: 'LC' },
      { s: 'Calidris bairdii', tc: 'same', e: 'baisan', g: 'migratory', c: 'LC' },
      { s: 'Charadrius vociferus', tc: 'same', e: 'killde', g: 'migratory', c: 'LC' },
      { s: 'Buteo nitidus', tc: 'same', e: 'grbhaw1', tl: 'Carnivore', tn: 'Vertivore', c: 'LC' },
      { s: 'Falco peregrinus', tc: 'same', e: 'perfal', tl: 'Carnivore', tn: 'Vertivore', c: 'LC' },
      { s: 'Phalacrocorax carbo', tc: 'same', e: 'grecor', tl: 'Carnivore', tn: 'Aquatic predator', c: 'LC' },
      { s: 'Furnarius rufus', tc: 'same', e: 'rufhor2', g: 'sedentary', tl: 'Carnivore', tn: 'Invertivore', c: 'LC' }
    ]);

    // Killdeer (6 checklists) beats Baird's Sandpiper (5 checklists);
    // Gray-lined Hawk (4 checklists) beats Peregrine Falcon (3 checklists);
    // Aquatic predator and Invertivore excluded from Predator.
    const res = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Calidris bairdii', "Baird's Sandpiper", 5, 4],
        ['Charadrius vociferus', 'Killdeer', 6, 12],
        ['Ardea alba', 'Great Egret', 2, 2],
        ['Buteo nitidus', 'Gray-lined Hawk', 4, 8],
        ['Falco peregrinus', 'Peregrine Falcon', 3, 2],
        ['Phalacrocorax carbo', 'Great Cormorant', 9, 40],
        ['Furnarius rufus', 'Rufous Hornero', 20, 30]
      ]),
      catalog
    );

    expect(res.value?.traveler?.featuredSpecies.commonName).toBe('Killdeer');
    expect(res.value?.traveler?.featuredSpecies.migrationStatus).toBe('migratory');
    expect(res.value?.predator?.featuredSpecies.commonName).toBe('Gray-lined Hawk');

    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: catalog
    });
    metrics.ecologicalInsights = res;
    const deck = buildWrappedStoryDeck(toShareSafeMetrics(metrics));
    const card = deck.cards.find((c) => c.cardId === 'ecological_insights')!;
    const html = renderStoryCardBody(card);

    expect(html).toContain('The Standouts');
    expect(html).toContain('Killdeer');
    expect(html).toContain('Migratory');
    expect(html).not.toContain('Gray-lined Hawk');
    expect(html).not.toContain('Vertebrate Predator');
    // Must not render removed migration percentages or runner-up lists
    const visibleText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(visibleText).not.toMatch(/\d+(?:\.\d+)?%/);
    expect(html).not.toContain("Baird's Sandpiper");
    expect(html).not.toContain('Peregrine Falcon');
    expect(html).not.toContain('Great Cormorant');
  });

  it('prioritizes Conservation Watch by threat level (CR > EN > VU > NT), then checklists, then individuals, in full words without IUCN codes', () => {
    expect(normalizeIucnCategory('CR (PE)')).toBe('CR');
    expect(normalizeIucnCategory('CR (PEW)')).toBe('CR');
    expect(getConservationStatusFullLabel('CR')).toBe('Critically Endangered');
    expect(getConservationStatusFullLabel('EN')).toBe('Endangered');
    expect(getConservationStatusFullLabel('VU')).toBe('Vulnerable');
    expect(getConservationStatusFullLabel('NT')).toBe('Near Threatened');

    const catalog = makeCatalog([
      { s: 'Ara ambiguus', tc: 'same', e: 'grgmac1', c: 'CR (PE)' },
      { s: 'Grus americana', tc: 'same', e: 'whocra', c: 'EN' },
      { s: 'Rhea americana', tc: 'same', e: 'grerhe1', c: 'VU' },
      { s: 'Loddigesia mirabilis', tc: 'same', e: 'marspa1', c: 'NT' },
      { s: 'Caprimulgus cryptus', tc: 'same', e: 'cryni1', c: 'DD' },
      { s: 'Passer montanus', tc: 'same', e: 'eutspa', c: 'LC' }
    ]);

    // CR (1 checklist) outranks EN (10 checklists)
    const crWins = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Ara ambiguus', 'Great Green Macaw', 1, 1],
        ['Grus americana', 'Whooping Crane', 10, 20],
        ['Caprimulgus cryptus', 'Cryptic Nightjar', 3, 3],
        ['Passer montanus', 'Eurasian Tree Sparrow', 12, 30]
      ]),
      catalog
    );
    expect(crWins.value?.conservationWatch?.featuredSpecies.commonName).toBe(
      'Great Green Macaw'
    );
    expect(crWins.value?.conservationWatch?.statusLabel).toBe(
      'Critically Endangered'
    );
    // DD never treated as LC
    expect(crWins.value?.coverage.ddCount).toBe(1);
    expect(crWins.value?.coverage.lcCount).toBe(1);

    // Same species can appear in both Giant (>1000g) and Conservation Watch without forcing diversity
    const multiCategoryCatalog = makeCatalog([
      { s: 'Grus americana', tc: 'same', e: 'whocra', m: 5826, c: 'EN' },
      { s: 'Ara ambiguus', tc: 'same', e: 'grgmac1', m: 1300, c: 'EN' }
    ]);
    const overlapRes = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Grus americana', 'Whooping Crane', 4, 8],
        ['Ara ambiguus', 'Great Green Macaw', 2, 2]
      ]),
      multiCategoryCatalog
    );
    expect(overlapRes.value?.giant?.species[0]?.commonName).toBe('Whooping Crane');
    expect(overlapRes.value?.conservationWatch?.featuredSpecies.commonName).toBe(
      'Whooping Crane'
    );
    expect(overlapRes.value?.conservationWatch?.statusLabel).toBe('Endangered');

    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: multiCategoryCatalog
    });
    metrics.ecologicalInsights = overlapRes;
    const deck = buildWrappedStoryDeck(toShareSafeMetrics(metrics));
    const card = deck.cards.find((c) => c.cardId === 'ecological_insights')!;
    const html = renderStoryCardBody(card);

    expect(html).toContain('Endangered');
    expect(html).not.toMatch(/\b(CR|EN|VU|NT)\b/);
    expect(html).not.toContain('Threatened:');
  });

  it('discloses inferred Huashu traits discreetly and balances rows without generic silhouettes when no sticker exists', async () => {
    const { recordStickerAvailability, clearStickerAvailabilityCache } = await import(
      '../../src/modules/12-sticker-resolver/stickerAvailability'
    );
    // Simulate species having no available sticker upstream (404)
    recordStickerAvailability(
      'stickers/Passeriformes/Hirundinidae/Progne_chalybea.webp',
      'not_found',
      404
    );

    const catalog = makeCatalog([
      {
        s: 'Furnarius rufus',
        tc: 'same',
        e: 'rufhor2',
        m: 5.5,
        g: 'sedentary',
        tl: 'Carnivore',
        tn: 'Vertivore',
        inf: true,
        c: 'LC'
      },
      {
        // Species without an available sticker
        s: 'Progne chalybea',
        tc: 'same',
        e: 'gybmar',
        m: 1500,
        g: 'migratory',
        c: 'VU'
      }
    ]);

    const ecoRes = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Furnarius rufus', 'Rufous Hornero', 3, 5],
        ['Progne chalybea', 'Gray-breasted Martin', 2, 4]
      ]),
      catalog
    );

    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: catalog
    });
    metrics.ecologicalInsights = ecoRes;
    const deck = buildWrappedStoryDeck(toShareSafeMetrics(metrics));
    const card = deck.cards.find((c) => c.cardId === 'ecological_insights')!;

    expect(card.ecologicalInsights?.hasAnyInferredHighlight).toBe(true);
    expect(card.contextNote).toBe('*Inferred trait (Huashu).');

    const html = renderStoryCardBody(card);
    // Furnarius rufus HAS a sticker -> die-cut img rendered; asterisk marks inferred result
    expect(html).toContain('Rufous Hornero*');
    expect(html).toContain('data-die-cut="true"');
    expect(html).not.toContain('Huashu coverage:');

    // All category pills must share the exact same unified pill styling
    const pillMatches = [...html.matchAll(/<span class="inline-block rounded-full ([^"]+?) px-\[7px\]/g)].map(
      (m) => m[1]
    );
    expect(pillMatches).toHaveLength(4);
    expect(new Set(pillMatches).size).toBe(1);

    // Progne chalybea has NO sticker -> no sticker slot in its Giant/Traveler/Conservation rows, and never substitutes a generic silhouette
    const progneStandouts = card.ecologicalStandouts?.filter(
      (s) => s.species[0]?.commonName === 'Gray-breasted Martin'
    );
    expect(progneStandouts?.length).toBeGreaterThanOrEqual(2);
    expect(progneStandouts?.every((s) => s.species[0]?.sticker === undefined)).toBe(
      true
    );
    clearStickerAvailabilityCache();
  });

  it('omits the card completely when 0 categories qualify and places it cleanly at index after family_diversity when >= 1 qualify', () => {
    const emptyTraitsCatalog = makeCatalog([
      { s: 'Spinus barbatus', tc: 'same', e: 'blksis2', g: 'sedentary', c: 'LC' }
    ]);

    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );

    const emptyMetrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: emptyTraitsCatalog
    });
    expect(emptyMetrics.ecologicalInsights.value?.activeCategoriesCount).toBe(0);
    const emptyDeck = buildWrappedStoryDeck(toShareSafeMetrics(emptyMetrics));
    expect(emptyDeck.cards.some((c) => c.cardId === 'ecological_insights')).toBe(
      false
    );

    // Only Giant (> 1000 g) qualifies -> 1 single hero showcase card rendered cleanly
    const oneCategoryCatalog = makeCatalog([
      { s: 'Furnarius rufus', tc: 'same', e: 'rufhor2', m: 2450, g: 'sedentary', c: 'LC' }
    ]);
    const oneMetrics = evaluateWrappedMetrics(dataset, 2025, 2025, {
      huashuCatalog: oneCategoryCatalog
    });
    expect(oneMetrics.ecologicalInsights.value?.activeCategoriesCount).toBe(1);
    const oneDeck = buildWrappedStoryDeck(toShareSafeMetrics(oneMetrics));
    const cardIds = oneDeck.cards.map((c) => c.cardId);

    expect(cardIds).toContain('ecological_insights');
    expect(cardIds.indexOf('ecological_insights')).toBe(
      cardIds.indexOf('family_diversity') + 1
    );
    expect(cardIds.indexOf('peak_discovery_month')).toBe(
      cardIds.indexOf('ecological_insights') + 1
    );

    const card = oneDeck.cards.find((c) => c.cardId === 'ecological_insights')!;
    expect(card.title).toBe('The Standouts');
    expect(card.group).toBe('bonus');
    expect(card.ecologicalStandouts).toHaveLength(1);
    expect(card.ecologicalStandouts?.[0]?.attributeLabel).toBe('2.5 kg');
    expect(getStoryCardAnalyticsType('ecological_insights')).toBe('discoveries');

    const idx = cardIds.indexOf('ecological_insights');
    expect(computeNextStoryIndex(idx - 1, oneDeck.cards.length, 'next')).toBe(idx);
    expect(formatStoryPositionCounter(idx, oneDeck.cards.length)).toBe(
      `${idx + 1} / ${oneDeck.cards.length}`
    );

    const html = renderStoryCardBody(card);
    expect(html).toContain('data-story-card-id="ecological_insights"');
    expect(html).toContain('The Standouts');
    expect(html).toContain('Rufous Hornero');
    expect(html).toContain('2.5 kg');
    expect(html).toContain('Furnarius rufus');
    expect(html).not.toMatch(/\b(sm|md|lg|xl):/);
    expect(html).not.toContain('cqi');
  });

  it('renders a balanced 2 × 2 grid layout for 4 featured standout species', () => {
    const dataset = processCsvDataset(
      readFileSync(SYNTHETIC_EN_CSV_PATH, 'utf-8'),
      'synthetic-export-en.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025);
    const deck = buildWrappedStoryDeck(toShareSafeMetrics(metrics));
    const baseCard = deck.cards.find((c) => c.cardId === 'time_well_spent')!;
    const templateSticker = deck.cards.find((c) => c.sticker)?.sticker!;

    const makeSticker = (commonName: string, sciName: string, slug: string) => ({
      ...templateSticker,
      speciesBinomial: sciName,
      resolvedScientificName: sciName,
      commonName,
      family: 'Testidae',
      source: 'huashu_local' as const,
      assetPath: `data/stickers/${slug}.webp`,
      imageUrl: `/data/stickers/${slug}.webp`,
      confidence: 'high' as const,
      matchStrategy: 'exact_scientific' as const
    });

    const standoutsCard = {
      ...baseCard,
      cardId: 'ecological_insights' as const,
      group: 'bonus' as const,
      layoutArchetype: 'ecological_insights' as const,
      title: 'The Standouts',
      eyebrow: 'ECOLOGICAL HIGHLIGHTS',
      ecologicalStandouts: [
        {
          categoryId: 'tiny_wonder' as const,
          categoryLabel: 'Tiny Wonder',
          attributeLabel: '2 g',
          isTied: false,
          hasInferredData: false,
          species: [
            {
              commonName: 'Gorgeted Woodstar',
              resolvedScientificName: 'Chaetocercus heliodor',
              family: 'Trochilidae',
              isInferred: false,
              sticker: makeSticker(
                'Gorgeted Woodstar',
                'Chaetocercus heliodor',
                'gorgeted-woodstar'
              )
            }
          ]
        },
        {
          categoryId: 'giant' as const,
          categoryLabel: 'Giant',
          attributeLabel: '5.8 kg',
          isTied: false,
          hasInferredData: false,
          species: [
            {
              commonName: 'Whooping Crane',
              resolvedScientificName: 'Grus americana',
              family: 'Gruidae',
              isInferred: false,
              sticker: makeSticker(
                'Whooping Crane',
                'Grus americana',
                'whooping-crane'
              )
            }
          ]
        },
        {
          categoryId: 'traveler' as const,
          categoryLabel: 'Traveler',
          attributeLabel: 'Partially Migratory',
          isTied: false,
          hasInferredData: false,
          species: [
            {
              commonName: 'Great Egret',
              resolvedScientificName: 'Ardea alba',
              family: 'Ardeidae',
              isInferred: false,
              sticker: makeSticker('Great Egret', 'Ardea alba', 'great-egret')
            }
          ]
        },
        {
          categoryId: 'conservation_watch' as const,
          categoryLabel: 'Conservation Watch',
          attributeLabel: 'Endangered',
          isTied: false,
          hasInferredData: false,
          species: [
            {
              commonName: 'Marbled Murrelet',
              resolvedScientificName: 'Brachyramphus marmoratus',
              family: 'Alcidae',
              isInferred: false,
              sticker: makeSticker(
                'Marbled Murrelet',
                'Brachyramphus marmoratus',
                'marbled-murrelet'
              )
            }
          ]
        }
      ]
    };

    const html = renderStoryCardBody(standoutsCard);

    // Verify 2x2 grid container
    expect(html).toContain('grid grid-cols-2 gap-[8px]');
    expect(html).not.toContain('Predator');
    expect(html).not.toContain('Gray-lined Hawk');

    // Verify all 4 categories and prominent 84px stickers
    const expected = [
      { id: 'tiny_wonder', label: 'Tiny Wonder', val: '2 g', name: 'Gorgeted Woodstar', sci: 'Chaetocercus heliodor' },
      { id: 'giant', label: 'Giant', val: '5.8 kg', name: 'Whooping Crane', sci: 'Grus americana' },
      { id: 'traveler', label: 'Traveler', val: 'Partially Migratory', name: 'Great Egret', sci: 'Ardea alba' },
      { id: 'conservation_watch', label: 'Conservation Watch', val: 'Endangered', name: 'Marbled Murrelet', sci: 'Brachyramphus marmoratus' }
    ];

    expected.forEach((item) => {
      expect(html).toContain(`data-standout-category="${item.id}"`);
      expect(html).toContain(item.label);
      expect(html).toContain(item.val);
      expect(html).toContain(item.name);
      expect(html).toContain(item.sci);
    });

    const stickerMatches = html.match(/w-\[84px\]\s+h-\[84px\]/g) ?? [];
    expect(stickerMatches).toHaveLength(4);
  });

  it('enforces single-species selection across all 4 categories breaking ties deterministically', () => {
    const catalog = makeCatalog([
      // Tiny wonder candidates (mass <= 10g)
      { s: 'Chaetocercus heliodor', tc: 'same', e: 'gorwoo2', m: 2.0 },
      { s: 'Mellisuga minima', tc: 'same', e: 'verhum1', m: 2.0 },
      { s: 'Selasphorus rufus', tc: 'same', e: 'rufhum', m: 2.0 },

      // Giant candidates (mass > 1000g)
      { s: 'Cygnus buccinator', tc: 'same', e: 'truswa', m: 11000 },
      { s: 'Pelecanus erythrorhynchos', tc: 'same', e: 'amwpel', m: 11000 },
      { s: 'Grus americana', tc: 'same', e: 'whocra', m: 11000 },

      // Traveler candidates (migratory / partially migratory)
      { s: 'Calidris bairdii', tc: 'same', e: 'baisan', g: 'migratory', c: 'LC' },
      { s: 'Charadrius vociferus', tc: 'same', e: 'killde', g: 'migratory', c: 'LC' },
      { s: 'Tringa flavipes', tc: 'same', e: 'lesyel', g: 'migratory', c: 'LC' },

      // Conservation Watch candidates (threatened categories)
      { s: 'Brachyramphus marmoratus', tc: 'same', e: 'marmur', c: 'EN' },
      { s: 'Grus japonensis', tc: 'same', e: 'redcra1', c: 'EN' },
      { s: 'Falco cherrug', tc: 'same', e: 'sakfal1', c: 'EN' }
    ]);

    // Test Case A: Two-species tie in principal criterion broken by checklists count
    const resTwoSpecies = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Chaetocercus heliodor', 'Gorgeted Woodstar', 3, 3],
        ['Mellisuga minima', 'Vervain Hummingbird', 8, 8],
        ['Cygnus buccinator', 'Trumpeter Swan', 2, 2],
        ['Pelecanus erythrorhynchos', 'American White Pelican', 5, 5],
        ['Calidris bairdii', "Baird's Sandpiper", 3, 3],
        ['Charadrius vociferus', 'Killdeer', 7, 7],
        ['Brachyramphus marmoratus', 'Marbled Murrelet', 2, 2],
        ['Grus japonensis', 'Red-crowned Crane', 6, 6]
      ]),
      catalog
    );

    // Vervain Hummingbird (8 obs > 3 obs) wins Tiny Wonder alone
    expect(resTwoSpecies.value?.tinyWonder?.species).toHaveLength(1);
    expect(resTwoSpecies.value?.tinyWonder?.species[0]?.commonName).toBe('Vervain Hummingbird');

    // American White Pelican (5 obs > 2 obs) wins Giant alone
    expect(resTwoSpecies.value?.giant?.species).toHaveLength(1);
    expect(resTwoSpecies.value?.giant?.species[0]?.commonName).toBe('American White Pelican');

    // Killdeer (7 obs > 3 obs) wins Traveler alone
    expect(resTwoSpecies.value?.traveler?.featuredSpecies.commonName).toBe('Killdeer');

    // Red-crowned Crane (6 obs > 2 obs) wins Conservation Watch alone
    expect(resTwoSpecies.value?.conservationWatch?.featuredSpecies.commonName).toBe('Red-crowned Crane');

    // Test Case B: Three-species tie in principal criterion broken by checklists count
    const resThreeSpecies = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Chaetocercus heliodor', 'Gorgeted Woodstar', 2, 2],
        ['Mellisuga minima', 'Vervain Hummingbird', 4, 4],
        ['Selasphorus rufus', 'Rufous Hummingbird', 9, 9],
        ['Cygnus buccinator', 'Trumpeter Swan', 1, 1],
        ['Pelecanus erythrorhynchos', 'American White Pelican', 8, 8],
        ['Grus americana', 'Whooping Crane', 3, 3]
      ]),
      catalog
    );
    expect(resThreeSpecies.value?.tinyWonder?.species).toHaveLength(1);
    expect(resThreeSpecies.value?.tinyWonder?.species[0]?.commonName).toBe('Rufous Hummingbird');
    expect(resThreeSpecies.value?.giant?.species).toHaveLength(1);
    expect(resThreeSpecies.value?.giant?.species[0]?.commonName).toBe('American White Pelican');

    // Test Case C: Tie in BOTH principal criterion AND number of observations -> broken alphabetically by scientific name
    const resTiedBoth = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Mellisuga minima', 'Vervain Hummingbird', 5, 5],
        ['Chaetocercus heliodor', 'Gorgeted Woodstar', 5, 5],
        ['Grus americana', 'Whooping Crane', 4, 4],
        ['Cygnus buccinator', 'Trumpeter Swan', 4, 4],
        ['Charadrius vociferus', 'Killdeer', 6, 6],
        ['Calidris bairdii', "Baird's Sandpiper", 6, 6],
        ['Grus japonensis', 'Red-crowned Crane', 3, 3],
        ['Brachyramphus marmoratus', 'Marbled Murrelet', 3, 3]
      ]),
      catalog
    );

    // Chaetocercus heliodor < Mellisuga minima
    expect(resTiedBoth.value?.tinyWonder?.species).toHaveLength(1);
    expect(resTiedBoth.value?.tinyWonder?.species[0]?.resolvedScientificName).toBe('Chaetocercus heliodor');

    // Cygnus buccinator < Grus americana
    expect(resTiedBoth.value?.giant?.species).toHaveLength(1);
    expect(resTiedBoth.value?.giant?.species[0]?.resolvedScientificName).toBe('Cygnus buccinator');

    // Calidris bairdii < Charadrius vociferus
    expect(resTiedBoth.value?.traveler?.featuredSpecies.resolvedScientificName).toBe('Calidris bairdii');

    // Brachyramphus marmoratus < Grus japonensis
    expect(resTiedBoth.value?.conservationWatch?.featuredSpecies.resolvedScientificName).toBe('Brachyramphus marmoratus');
  });

  it('enriches tinyWonder and giant with first-observation date and geography when checklistsMap is provided, stays backwards-compatible without it, and redacts locationName in toShareSafeMetrics()', () => {
    const catalog = makeCatalog([
      { s: 'Selasphorus rufus', tc: 'same', e: 'rufhum', m: 3.4, g: 'migratory', c: 'NT' },
      { s: 'Pelecanus erythrorhynchos', tc: 'same', e: 'amwpel', m: 7500, g: 'migratory', tl: 'Carnivore', tn: 'Vertivore', c: 'LC' }
    ]);

    // 1. Two-argument backwards compatibility (no checklistsMap): date parsed, geography null
    const twoArgRes = evaluateEcologicalInsights(
      makeSpeciesMap([
        ['Selasphorus rufus', 'Rufous Hummingbird', 2, 3],
        ['Pelecanus erythrorhynchos', 'American White Pelican', 1, 5]
      ]),
      catalog
    );
    expect(twoArgRes.value?.tinyWonder?.species[0]).toMatchObject({
      firstObservedMonth: 5,
      firstObservedDayOfMonth: 1,
      locationName: null,
      county: null,
      stateProvince: null,
      countryCode: null,
      countryName: null
    });
    expect(twoArgRes.value?.giant?.species[0]).toMatchObject({
      firstObservedMonth: 5,
      firstObservedDayOfMonth: 1,
      locationName: null,
      county: null,
      stateProvince: null,
      countryCode: null,
      countryName: null
    });

    // 2. End-to-end via evaluateWrappedMetrics (passes yearSlice.checklistsMap)
    const csv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol',
      'S55001,Rufous Hummingbird,Selasphorus rufus,2100,2,US-OR,Benton,Finley NWR,L501,2025-04-18,07:00 AM,Traveling',
      'S55002,American White Pelican,Pelecanus erythrorhynchos,4200,12,US-CA,Modoc,Tule Lake NWR,L502,2025-08-09,09:30 AM,Stationary'
    ].join('\n');

    const dataset = processCsvDataset(csv, 'eco-geo.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: catalog
    });

    expect(metrics.ecologicalInsights.value?.tinyWonder?.species[0]).toMatchObject({
      firstObservedMonth: 4,
      firstObservedDayOfMonth: 18,
      locationName: 'Finley NWR',
      county: 'Benton',
      stateProvince: 'US-OR',
      countryCode: 'US',
      countryName: 'United States'
    });
    expect(metrics.ecologicalInsights.value?.giant?.species[0]).toMatchObject({
      firstObservedMonth: 8,
      firstObservedDayOfMonth: 9,
      locationName: 'Tule Lake NWR',
      county: 'Modoc',
      stateProvince: 'US-CA',
      countryCode: 'US',
      countryName: 'United States'
    });

    // 3. Share-safe redaction with includeLocationNames: false across all EcologicalSpeciesItem consumers
    const redacted = toShareSafeMetrics(metrics, { includeLocationNames: false });
    expect(redacted.ecologicalInsights.value?.tinyWonder?.species[0]?.locationName).toBeNull();
    expect(redacted.ecologicalInsights.value?.giant?.species[0]?.locationName).toBeNull();
    expect(redacted.ecologicalInsights.value?.traveler?.featuredSpecies.locationName).toBeNull();
    expect(redacted.ecologicalInsights.value?.predator?.featuredSpecies.locationName).toBeNull();
    expect(redacted.ecologicalInsights.value?.conservationWatch?.featuredSpecies.locationName).toBeNull();

    // Non-PII geographic context (stateProvince, countryCode) preserved, zero ISO dates / Submission IDs / rowId
    expect(redacted.ecologicalInsights.value?.tinyWonder?.species[0]?.stateProvince).toBe('US-OR');
    expect(redacted.ecologicalInsights.value?.giant?.species[0]?.countryCode).toBe('US');

    const serialized = JSON.stringify(redacted);
    expect(serialized).not.toMatch(/\bS5500[12]\b/);
    expect(serialized).not.toMatch(/\b2025-\d{2}-\d{2}\b/);
    expect(serialized).not.toContain('rowId');
  });
});
