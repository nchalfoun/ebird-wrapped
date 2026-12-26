import { describe, expect, it } from 'vitest';
import { resolveCardVisualSlot } from '../../src/config/wrappedVisuals';
import { buildHuashuTraitsCatalog } from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeckV2,
  type WrappedLocationSpotlightCard,
  type WrappedRankedListCard,
  type WrappedSpeciesSpotlightCard,
  type WrappedWorldMapFootprintCard
} from '../../src/modules/09-story-selector/wrappedStorySelector';
import { renderWrappedStoryCard } from '../../src/modules/10-story-player/wrappedDeckCards';
import { processCsvDataset } from '../../src/modules/pipeline';

const SYNTHETIC_HUASHU_CATALOG = buildHuashuTraitsCatalog({
  metadata: {
    sourceRepository: 'https://github.com/alchaincyf/huashu-bird-sticker',
    sourceFile: 'data/species.json',
    sourceVersion: '2.3.2',
    taxonomy: 'AviList v2026',
    dataLicense: 'MIT',
    speciesCount: 2,
    aliasesCount: 0
  },
  species: [
    {
      e: 'scihum1',
      s: 'Selasphorus scintilla',
      tc: 'same',
      m: 2.2,
      inf: true
    },
    {
      e: 'brnpel',
      s: 'Pelecanus occidentalis',
      tc: 'same',
      m: 3400,
      inf: false
    }
  ],
  aliases: {}
});

const FULL_GROUP1_2_3_CSV = [
  'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)',
  'S97001,Scintillant Hummingbird,Selasphorus scintilla,1800,1,CR-P,Puntarenas,Monteverde Cloud Forest,L10,2025-02-10,06:10 AM,Traveling,60,2.5',
  'S97002,Brown Pelican,Pelecanus occidentalis,4200,4,CR-P,Puntarenas,Tárcoles Estuary,L11,2025-02-11,07:20 AM,Stationary,45,',
  'S97003,Rufous Hornero,Furnarius rufus,12050,15,AR-B,La Plata,Parque Pereyra,L12,2025-02-12,08:00 AM,Traveling,90,4.0',
  'S97004,Rufous Hornero,Furnarius rufus,12050,20,AR-B,La Plata,Parque Pereyra,L12,2025-05-03,09:00 AM,Stationary,30,',
  'S97004,Great Kiskadee,Pitangus sulphuratus,15600,6,AR-B,La Plata,Parque Pereyra,L12,2025-05-03,09:00 AM,Stationary,30,',
  'S97005,Rufous Hornero,Furnarius rufus,12050,13,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S97005,Great Kiskadee,Pitangus sulphuratus,15600,5,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S97005,House Sparrow,Passer domesticus,31000,7,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S97006,House Sparrow,Passer domesticus,31000,3,US-CA,San Francisco,Golden Gate Park,L13,2025-11-04,04:15 PM,Traveling,50,1.5'
].join('\n');

describe('Grupo 3 — Wrapped Ecological Extremes, Rankings & Geographic Cards (7 Cards)', () => {
  it('combines Groups 1, 2 & 3 in exact 21-card editorial order with fixed Etapa 0B visualSlots', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'g1g2g3.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });

    const GROUP1_2_3_IDS = new Set([
      'intro',
      'total_lifers',
      'total_species',
      'tiny_wonder',
      'the_giant',
      'total_birding_time',
      'total_distance_traveled',
      'longest_session',
      'single_outing',
      'unbroken_momentum',
      'time_well_spent',
      'checklists_submitted',
      'every_bird_counted',
      'most_active_month',
      'peak_discovery_month',
      'early_birder',
      'night_owl',
      'family_diversity',
      'top_three_frequent',
      'where_you_looked_up',
      'favorite_patch'
    ]);

    expect(
      deck.cards
        .filter((c) => GROUP1_2_3_IDS.has(c.cardId))
        .map((c) => c.cardId)
    ).toEqual([
      'intro',
      'total_lifers',
      'total_species',
      'tiny_wonder',
      'the_giant',
      'total_birding_time',
      'most_active_month',
      'total_distance_traveled',
      'peak_discovery_month',
      'longest_session',
      'every_bird_counted',
      'single_outing',
      'early_birder',
      'night_owl',
      'unbroken_momentum',
      'top_three_frequent',
      'time_well_spent',
      'favorite_patch',
      'where_you_looked_up',
      'checklists_submitted',
      'family_diversity'
    ]);

    expect(deck.cards.map((c) => c.stepNumber)).toEqual(
      Array.from({ length: deck.cards.length }, (_, i) => i + 1)
    );
    expect(deck.cards.every((c) => c.totalSteps === deck.cards.length)).toBe(true);
    for (const card of deck.cards) {
      expect(card.visualSlot).toEqual(resolveCardVisualSlot(card.cardId));
    }

    // Verify exact definitive editorial slots for the 7 Group 3 cards (all central cards #2–#29 use Lime #CCEC74)
    const findCard = (id: string) => deck.cards.find((c) => c.cardId === id)!;
    expect(findCard('tiny_wonder').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('tiny_wonder').visualSlot.accent.hex).toBe('#CCEC74');
    expect(findCard('the_giant').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('the_giant').visualSlot.accent.hex).toBe('#CCEC74');
    expect(findCard('every_bird_counted').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('every_bird_counted').visualSlot.accent.hex).toBe('#CCEC74');
    expect(findCard('family_diversity').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('family_diversity').visualSlot.accent.hex).toBe('#CCEC74');
    expect(findCard('top_three_frequent').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('top_three_frequent').visualSlot.accent.hex).toBe('#CCEC74');
    expect(findCard('where_you_looked_up').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('where_you_looked_up').visualSlot.accent.hex).toBe('#CCEC74');
    expect(findCard('favorite_patch').visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(findCard('favorite_patch').visualSlot.accent.hex).toBe('#CCEC74');
  });

  it('builds tiny_wonder and the_giant with mass, date, geo, ES-419 parity, no inferred footnote, and hides when catalog or thresholds missing', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'eco.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });

    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const tinyEn = deckEn.cards.find(
      (c) => c.cardId === 'tiny_wonder'
    ) as WrappedSpeciesSpotlightCard;
    const giantEn = deckEn.cards.find(
      (c) => c.cardId === 'the_giant'
    ) as WrappedSpeciesSpotlightCard;
    const tinyEs = deckEs.cards.find(
      (c) => c.cardId === 'tiny_wonder'
    ) as WrappedSpeciesSpotlightCard;
    const giantEs = deckEs.cards.find(
      (c) => c.cardId === 'the_giant'
    ) as WrappedSpeciesSpotlightCard;

    expect(tinyEn.title).toBe('Tiny Wonder');
    expect(tinyEn.heroValue).toBe('2.2');
    expect(tinyEn.heroUnit).toBe('g');
    expect(tinyEn.speciesScientificName).toBe('Selasphorus scintilla');
    expect(tinyEn.metaLine).toContain('February 10');
    expect(tinyEn.metaLine).toContain('Monteverde Cloud Forest');

    expect(giantEn.title).toBe('The Giant');
    expect(giantEn.heroValue).toBe('3.4');
    expect(giantEn.heroUnit).toBe('kg');
    expect(giantEn.speciesScientificName).toBe('Pelecanus occidentalis');
    expect(giantEn.metaLine).toContain('February 11');

    expect(tinyEs.title).toBe('Pequeña Maravilla');
    expect(giantEs.title).toBe('El Gigante');

    // Decision 3: no inferred trait footnote even though tiny_wonder has inf: 1
    const tinyHtml = renderWrappedStoryCard(tinyEn, { format: '9:16' });
    expect(tinyHtml).not.toContain('Inferred trait');
    expect(tinyHtml).not.toContain('Huashu');
    expect(tinyHtml).toContain('<footer class="wrapped-card-footer">');

    // Privacy redaction removes hotspot name
    const privateDeck = buildWrappedStoryDeckV2(metrics, {
      locale: 'en',
      includeLocationNames: false
    });
    const privateTiny = privateDeck.cards.find(
      (c) => c.cardId === 'tiny_wonder'
    ) as WrappedSpeciesSpotlightCard;
    expect(privateTiny.metaLine).not.toContain('Monteverde Cloud Forest');

    // Without Huashu catalog -> both tiny_wonder and the_giant are hidden
    const metricsNoCatalog = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: null
    });
    const deckNoCatalog = buildWrappedStoryDeckV2(metricsNoCatalog, { locale: 'en' });
    expect(deckNoCatalog.cards.some((c) => c.cardId === 'tiny_wonder')).toBe(false);
    expect(deckNoCatalog.cards.some((c) => c.cardId === 'the_giant')).toBe(false);
  });

  it('uses mostSeenBird.quantifiedIndividualsSum for every_bird_counted (D2), approved copy (Decision 1), handles ties, and hides on X-only data', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'ebc.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const ebcEn = deckEn.cards.find(
      (c) => c.cardId === 'every_bird_counted'
    ) as WrappedSpeciesSpotlightCard;
    const ebcEs = deckEs.cards.find(
      (c) => c.cardId === 'every_bird_counted'
    ) as WrappedSpeciesSpotlightCard;

    // Rufous Hornero has 15 + 20 + 13 = 48 (whereas totalQuantifiedIndividualsInYear = 74)
    expect(ebcEn.title).toBe('YOU NEVER LOST COUNT!');
    expect(ebcEn.heroValue).toBe('48');
    expect(ebcEn.heroUnit).toBe('individuals counted');
    expect(ebcEn.speciesCommonName).toBe('Rufous Hornero');
    expect(ebcEn.metaLine).toBeNull();

    expect(ebcEs.title).toBe('¡NUNCA PERDISTE LA CUENTA!');
    expect(ebcEs.heroValue).toBe('48');
    expect(ebcEs.heroUnit).toBe('individuos contados');
    expect(ebcEs.metaLine).toBeNull();

    const ebcHtml45 = renderWrappedStoryCard(ebcEn, { format: '4:5' });
    expect(ebcHtml45).toContain('YOU NEVER LOST COUNT!');
    expect(ebcHtml45).not.toContain('Huashu');
    expect(ebcHtml45).not.toContain('wrapped-species-meta');
    expect(ebcHtml45).not.toContain('3 days');

    // Tied most numerous species
    const tiedCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S97101,Rufous Hornero,Furnarius rufus,12050,10,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary',
      'S97101,Great Kiskadee,Pitangus sulphuratus,15600,10,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary'
    ].join('\n');
    const tiedDeck = buildWrappedStoryDeckV2(
      evaluateWrappedMetrics(processCsvDataset(tiedCsv, 'tied-ebc.csv'), 2025, 2026),
      { locale: 'en' }
    );
    const tiedEbc = tiedDeck.cards.find(
      (c) => c.cardId === 'every_bird_counted'
    ) as WrappedSpeciesSpotlightCard;
    expect(tiedEbc.isTiedLeader).toBe(true);
    expect(tiedEbc.heroValue).toBe('10');
    expect(tiedEbc.speciesCommonName).toContain('·');
    expect(tiedEbc.metaLine).toBeNull();

    // X-only dataset -> every_bird_counted hidden
    const xOnlyCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S97102,Rufous Hornero,Furnarius rufus,12050,X,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary'
    ].join('\n');
    const xOnlyDeck = buildWrappedStoryDeckV2(
      evaluateWrappedMetrics(processCsvDataset(xOnlyCsv, 'xonly-ebc.csv'), 2025, 2026),
      { locale: 'en' }
    );
    expect(xOnlyDeck.cards.some((c) => c.cardId === 'every_bird_counted')).toBe(false);
  });

  it('supports 1, 2, and 3-species variants on top_three_frequent with approved title (Decision 2), ties, and 4:5 composition', () => {
    const buildFrequentCard = (csv: string, locale: 'en' | 'es-419' = 'en') => {
      const ds = processCsvDataset(csv, 'freq.csv');
      const deck = buildWrappedStoryDeckV2(evaluateWrappedMetrics(ds, 2025, 2026), {
        locale
      });
      return deck.cards.find(
        (c) => c.cardId === 'top_three_frequent'
      ) as WrappedRankedListCard;
    };

    // 1 species variant
    const oneSp = buildFrequentCard(
      [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
        'S97201,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary'
      ].join('\n'),
      'en'
    );
    expect(oneSp.title).toBe('Most Frequently Encountered');
    expect(oneSp.title).not.toMatch(/Top\s+3/i);
    expect(oneSp.items).toHaveLength(1);
    expect(oneSp.items[0]?.rank).toBe(1);

    // 2 species variant (tied) in ES-419
    const twoSpEs = buildFrequentCard(
      [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
        'S97202,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary',
        'S97202,Great Kiskadee,Pitangus sulphuratus,15600,3,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary'
      ].join('\n'),
      'es-419'
    );
    expect(twoSpEs.title).toBe('Especies Más Observadas');
    expect(twoSpEs.title).not.toMatch(/Las\s+3/i);
    expect(twoSpEs.items).toHaveLength(2);
    expect(twoSpEs.isTiedLeader).toBe(true);
    expect(twoSpEs.items[0]?.rank).toBe(1);
    expect(twoSpEs.items[1]?.rank).toBe(1);
    expect(twoSpEs.items[1]?.isTiedWithPrevious).toBe(true);

    // 3 species variant in 4:5
    const threeSp = buildFrequentCard(FULL_GROUP1_2_3_CSV, 'en');
    expect(threeSp.items).toHaveLength(3);
    expect(threeSp.items.map((i) => i.primaryLabel)).toEqual([
      'Rufous Hornero',
      'Great Kiskadee',
      'House Sparrow'
    ]);
    const html45 = renderWrappedStoryCard(threeSp, { format: '4:5' });
    expect(html45).toContain('data-canonical-canvas="360x450"');
    expect(html45).toContain('wrapped-ranked-count-3');
    expect(html45).not.toContain('<hr');
  });

  it('builds family_diversity with competition ranking ties and partial family lists', () => {
    const singleFamilyCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S97301,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary'
    ].join('\n');
    const ds = processCsvDataset(singleFamilyCsv, 'single-fam.csv');
    const metrics = evaluateWrappedMetrics(ds, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const fam = deck.cards.find(
      (c) => c.cardId === 'family_diversity'
    ) as WrappedRankedListCard;

    expect(fam).toBeDefined();
    expect(fam.items.length).toBeGreaterThanOrEqual(1);
    expect(fam.items[0]?.rank).toBe(1);

    // Synthetic tie in topFamilies -> verifies competition ranking (1, 1, 3)
    const tiedMetrics = structuredClone(metrics);
    if (tiedMetrics.taxonomicDiversity.value) {
      tiedMetrics.taxonomicDiversity.value.uniqueFamiliesCount = 3;
      tiedMetrics.taxonomicDiversity.value.topFamilies = [
        {
          family: 'Tyrannidae (Tyrant Flycatchers)',
          speciesCount: 5,
          checklistsCount: 10,
          highConfidenceSpeciesCount: 5,
          mediumConfidenceSpeciesCount: 0
        },
        {
          family: 'Furnariidae (Ovenbirds)',
          speciesCount: 5,
          checklistsCount: 8,
          highConfidenceSpeciesCount: 5,
          mediumConfidenceSpeciesCount: 0
        },
        {
          family: 'Trochilidae (Hummingbirds)',
          speciesCount: 2,
          checklistsCount: 4,
          highConfidenceSpeciesCount: 2,
          mediumConfidenceSpeciesCount: 0
        }
      ];
      tiedMetrics.taxonomicDiversity.value.tiedTopFamilies =
        tiedMetrics.taxonomicDiversity.value.topFamilies.slice(0, 2);
    }
    const tiedDeck = buildWrappedStoryDeckV2(tiedMetrics, { locale: 'en' });
    const tiedFam = tiedDeck.cards.find(
      (c) => c.cardId === 'family_diversity'
    ) as WrappedRankedListCard;
    expect(tiedFam.isTiedLeader).toBe(true);
    expect(tiedFam.items.map((i) => i.rank)).toEqual([1, 1, 3]);
    expect(tiedFam.items[1]?.isTiedWithPrevious).toBe(true);
    expect(tiedFam.items[2]?.isTiedWithPrevious).toBe(false);
  });

  it('builds where_you_looked_up with reused worldMapSvg, 1/3-country lists, 0-country fallback, and 4:5 composition', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'geo-3countries.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const footprint = deck.cards.find(
      (c) => c.cardId === 'where_you_looked_up'
    ) as WrappedWorldMapFootprintCard;

    expect(footprint.heroValue).toBe('4 locations');
    expect(footprint.countries).toHaveLength(3);
    expect(footprint.visitedCountryCodes).toHaveLength(3);

    for (const format of ['9:16', '4:5'] as const) {
      const html = renderWrappedStoryCard(footprint, { format });
      expect(html).toContain('<div class="wrapped-world-map"');
      expect(html).toContain('<svg');
      expect(html).toContain('<h2 id="story-card-title" class="wrapped-footprint-hero">4 locations</h2>');
      expect(html).toContain('wrapped-footprint-unit');
      expect(html).toContain('<li class="wrapped-country-row">');
      expect(html).not.toContain('wrapped-eyebrow');
      expect(html).not.toContain('BIRDING FOOTPRINT');
      expect(html).not.toContain('wrapped-callout');
      // Never exposes hotspot names on where_you_looked_up
      expect(html).not.toContain('Parque Pereyra');
      expect(html).not.toContain('Monteverde Cloud Forest');
    }
    const html45 = renderWrappedStoryCard(footprint, { format: '4:5' });
    expect(html45).toContain('data-canonical-canvas="360x450"');

    // Single-country dataset -> shows 1 country row, does not hide card
    const oneCountryCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S97401,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,08:00 AM,Stationary'
    ].join('\n');
    const oneCountryDeck = buildWrappedStoryDeckV2(
      evaluateWrappedMetrics(
        processCsvDataset(oneCountryCsv, 'one-country.csv'),
        2025,
        2026
      ),
      { locale: 'es-419' }
    );
    const oneFootprint = oneCountryDeck.cards.find(
      (c) => c.cardId === 'where_you_looked_up'
    ) as WrappedWorldMapFootprintCard;
    expect(oneFootprint.countries).toHaveLength(1);
    expect(oneFootprint.countries[0]?.rank).toBe(1);

    // 0 resolved countries -> still shows locations hero with fallback unitLabel and no broken map
    const zeroCountryMetrics = structuredClone(metrics);
    if (zeroCountryMetrics.geographicSummary.countries.value) {
      zeroCountryMetrics.geographicSummary.countries.value.uniqueCountriesCount = 0;
      zeroCountryMetrics.geographicSummary.countries.value.countries = [];
    }
    const zeroCountryDeck = buildWrappedStoryDeckV2(zeroCountryMetrics, { locale: 'en' });
    const zeroFootprint = zeroCountryDeck.cards.find(
      (c) => c.cardId === 'where_you_looked_up'
    ) as WrappedWorldMapFootprintCard;
    expect(zeroFootprint.countries).toHaveLength(0);
    expect(zeroFootprint.unitLabel).toBe('Recorded in 2025');
    const zeroHtml = renderWrappedStoryCard(zeroFootprint, { format: '9:16' });
    expect(zeroHtml).not.toContain('wrapped-world-map');
  });

  it('builds favorite_patch with non-duplicating regional fallback on privacy opt-out (Decision 4), single-day range, and optional topSpecies', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'patch.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);

    // Default (includeLocationNames: true)
    const deckPublic = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const patchPublic = deckPublic.cards.find(
      (c) => c.cardId === 'favorite_patch'
    ) as WrappedLocationSpotlightCard;
    expect(patchPublic.location.hotspotName).toBe('Parque Pereyra');
    expect(patchPublic.location.regionLine).toBe('La Plata · Buenos Aires (AR-B) · Argentina');
    expect(patchPublic.primaryStat.value).toBe('3');
    expect(patchPublic.primaryStat.label).toBe('Total Visits');
    expect(patchPublic.secondaryStat.value).toBe('3');
    expect(patchPublic.secondaryStat.label).toBe('Checklists');
    expect(patchPublic.topSpecies?.commonName).toBe('Rufous Hornero');

    // Privacy opt-out (includeLocationNames: false) -> Decision 4: no province/country duplication
    const deckPrivate = buildWrappedStoryDeckV2(metrics, {
      locale: 'en',
      includeLocationNames: false
    });
    const patchPrivate = deckPrivate.cards.find(
      (c) => c.cardId === 'favorite_patch'
    ) as WrappedLocationSpotlightCard;
    expect(patchPrivate.location.hotspotName).toBe('Buenos Aires (AR-B)');
    expect(patchPrivate.location.regionLine).toBe('La Plata · Argentina');
    expect(patchPrivate.location.regionLine).not.toContain('Buenos Aires');

    // Country-only fallback -> country appears once, regionLine is null
    const countryOnlyMetrics = structuredClone(metrics);
    const mv = countryOnlyMetrics.geographicSummary.locations.value?.mostVisitedLocation;
    if (mv) {
      mv.stateProvinceCode = null;
      mv.county = null;
      mv.countryName = 'Argentina';
      mv.topSpecies = null;
    }
    const countryOnlyDeck = buildWrappedStoryDeckV2(countryOnlyMetrics, {
      locale: 'en',
      includeLocationNames: false
    });
    const patchCountryOnly = countryOnlyDeck.cards.find(
      (c) => c.cardId === 'favorite_patch'
    ) as WrappedLocationSpotlightCard;
    expect(patchCountryOnly.location.hotspotName).toBe('Argentina');
    expect(patchCountryOnly.location.regionLine).toBeNull();
    expect(patchCountryOnly.topSpecies).toBeUndefined();

    const html45 = renderWrappedStoryCard(patchCountryOnly, { format: '4:5' });
    expect(html45).toContain('data-canonical-canvas="360x450"');
    expect(html45).not.toContain('wrapped-location-species');
    expect(html45).toContain('<footer class="wrapped-card-footer">');

    // Zero ISO dates or Submission IDs leaked in deck DTO
    const serialized = JSON.stringify(deckPrivate);
    expect(serialized).not.toMatch(/\bS9700\d\b/);
    expect(serialized).not.toMatch(/\b2025-\d{2}-\d{2}\b/);
  });

  it('restores original POC layout for family_diversity (#21) without leaking into top_three_frequent (#22)', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'poc-fam.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const famEn = deckEn.cards.find(
      (c) => c.cardId === 'family_diversity'
    ) as WrappedRankedListCard;
    const famEs = deckEs.cards.find(
      (c) => c.cardId === 'family_diversity'
    ) as WrappedRankedListCard;

    expect(famEn.heroValue).toMatch(/^\d+$/);
    expect(famEs.heroValue).toMatch(/^\d+$/);

    for (const [card, expectedUnit, forbiddenEyebrow, forbiddenTitle] of [
      [famEn, 'Bird Families Recorded', 'AVIAN LINEAGES', 'Family Diversity'],
      [famEs, 'Familias de Aves Registradas', 'LINAJES DE AVES', 'Diversidad de Familias']
    ] as const) {
      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(card, { format });
        expect(html).toContain('wrapped-family-hero');
        expect(html).toContain(`<span class="wrapped-family-hero-val">${card.heroValue}</span>`);
        expect(html).toContain(`<span class="wrapped-family-hero-unit">${expectedUnit}</span>`);
        expect(html).not.toContain(forbiddenEyebrow);
        expect(html).not.toContain(forbiddenTitle);
        expect(html).not.toContain('wrapped-callout');
        expect(html).toContain('wrapped-family-row is-leader');
        expect(html).toContain('wrapped-family-pos');
        expect(html).toContain('wrapped-family-common');
        expect(html).toContain('wrapped-family-sci');
        expect(html).toContain('wrapped-family-metrics');
      }
    }

    const topThree = deckEn.cards.find(
      (c) => c.cardId === 'top_three_frequent'
    ) as WrappedRankedListCard;
    const topThreeHtml = renderWrappedStoryCard(topThree, { format: '9:16' });
    expect(topThreeHtml).not.toContain('wrapped-family-stack');
  });

  it('restores original POC alternating editorial layout and correlative numbering for top_three_frequent (#22)', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'poc-top3.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const topEn = deckEn.cards.find(
      (c) => c.cardId === 'top_three_frequent'
    ) as WrappedRankedListCard;
    const topEs = deckEs.cards.find(
      (c) => c.cardId === 'top_three_frequent'
    ) as WrappedRankedListCard;

    expect(topEn.items).toHaveLength(3);
    expect(topEs.items).toHaveLength(3);

    for (const [card, expectedTitle, forbiddenEyebrow] of [
      [topEn, 'Most Frequently Encountered', 'MOST FREQUENT COMPANIONS'],
      [topEs, 'Especies Más Observadas', 'COMPAÑERAS MÁS FRECUENTES']
    ] as const) {
      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(card, { format });
        expect(html).toContain('wrapped-top3-stack');
        expect(html).toContain(`<h2 id="story-card-title" class="wrapped-top3-title">${expectedTitle}</h2>`);
        expect(html).not.toContain('wrapped-eyebrow');
        expect(html).not.toContain(forbiddenEyebrow);
        expect(html).not.toContain('wrapped-callout');
        expect(html).not.toContain('wrapped-ranked-row');

        // Verify alternating editorial blocks: #1 normal, #2 reversed, #3 normal
        const itemMatches = [...html.matchAll(/<li class="wrapped-top3-item([^"]*)">([\s\S]*?)<\/li>/g)];
        expect(itemMatches).toHaveLength(3);

        const item0Class = itemMatches[0]?.[1] ?? '';
        const item1Class = itemMatches[1]?.[1] ?? '';
        const item2Class = itemMatches[2]?.[1] ?? '';
        expect(item0Class).not.toContain('is-reversed');
        expect(item1Class).toContain('is-reversed');
        expect(item2Class).not.toContain('is-reversed');

        const item0Body = itemMatches[0]?.[2] ?? '';
        const item1Body = itemMatches[1]?.[2] ?? '';
        const item2Body = itemMatches[2]?.[2] ?? '';
        // #1 and #3 place sticker before info; #2 places info before sticker
        expect(item0Body.indexOf('wrapped-top3-sticker')).toBeLessThan(item0Body.indexOf('wrapped-top3-info'));
        expect(item1Body.indexOf('wrapped-top3-info')).toBeLessThan(item1Body.indexOf('wrapped-top3-sticker'));
        expect(item2Body.indexOf('wrapped-top3-sticker')).toBeLessThan(item2Body.indexOf('wrapped-top3-info'));

        // Verify correlative numbering #1, #2, #3 and dynamic data preservation
        const posLabels = [...html.matchAll(/<span class="wrapped-top3-pos"[^>]*>([^<]+)<\/span>/g)].map((m) => m[1] ?? '');
        expect(posLabels).toEqual(['#1', '#2', '#3']);

        for (const item of card.items) {
          expect(html).toContain(item.primaryLabel);
          if (item.secondaryLabel) expect(html).toContain(item.secondaryLabel);
          expect(html).toContain(item.metricBadge);
          if (item.subMetricBadge) expect(html).toContain(item.subMetricBadge);
        }
      }
    }

    // Explicitly verify correlative #1, #2, #3 even when #2 and #3 share the same competition rank (tie)
    const tiedCard: WrappedRankedListCard = {
      ...topEn,
      items: [
        topEn.items[0]!,
        { ...topEn.items[1]!, rank: 2, isTiedWithPrevious: false },
        { ...topEn.items[2]!, rank: 2, isTiedWithPrevious: true }
      ]
    };
    const tiedHtml = renderWrappedStoryCard(tiedCard, { format: '9:16' });
    const tiedPosLabels = [...tiedHtml.matchAll(/<span class="wrapped-top3-pos"[^>]*>([^<]+)<\/span>/g)].map((m) => m[1] ?? '');
    expect(tiedPosLabels).toEqual(['#1', '#2', '#3']);
  });

  it('restores original POC editorial layout for favorite_patch (#24) in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(FULL_GROUP1_2_3_CSV, 'poc-patch.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const patchEn = deckEn.cards.find(
      (c) => c.cardId === 'favorite_patch'
    ) as WrappedLocationSpotlightCard;
    const patchEs = deckEs.cards.find(
      (c) => c.cardId === 'favorite_patch'
    ) as WrappedLocationSpotlightCard;

    for (const [card, expectedEyebrow, forbiddenEyebrow] of [
      [patchEn, 'Favorite Patch', 'MOST VISITED LOCATION'],
      [patchEs, 'Tu Lugar Más Visitado', 'LUGAR MÁS VISITADO']
    ] as const) {
      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(card, { format });
        expect(html).toContain(`<p class="wrapped-eyebrow wrapped-location-eyebrow">${expectedEyebrow}</p>`);
        expect(html).not.toContain(forbiddenEyebrow);
        expect(html).not.toContain('wrapped-callout');

        // Verify POC vertical order: eyebrow -> region row -> hotspot name -> dates -> stats -> top species
        const idxEyebrow = html.indexOf('wrapped-location-eyebrow');
        const idxRegion = html.indexOf('wrapped-location-region-row');
        const idxName = html.indexOf('wrapped-location-name');
        const idxDates = html.indexOf('wrapped-location-dates');
        const idxStats = html.indexOf('wrapped-location-stats');
        const idxSpecies = html.indexOf('wrapped-location-species');
        expect(idxEyebrow).toBeGreaterThan(-1);
        expect(idxRegion).toBeGreaterThan(idxEyebrow);
        expect(idxName).toBeGreaterThan(idxRegion);
        expect(idxDates).toBeGreaterThan(idxName);
        expect(idxStats).toBeGreaterThan(idxDates);
        expect(idxSpecies).toBeGreaterThan(idxStats);

        // Verify top species places textual metadata before sticker (sticker on the right)
        const idxSpeciesMeta = html.indexOf('wrapped-location-species-meta');
        const idxSpeciesSticker = html.indexOf('wrapped-location-sticker');
        expect(idxSpeciesMeta).toBeGreaterThan(-1);
        expect(idxSpeciesSticker).toBeGreaterThan(idxSpeciesMeta);

        // Dynamic data preserved
        expect(html).toContain(card.location.hotspotName);
        expect(html).toContain(card.primaryStat.value);
        expect(html).toContain(card.primaryStat.label);
        expect(html).toContain(card.secondaryStat.value);
        expect(html).toContain(card.secondaryStat.label);
        if (card.topSpecies) {
          expect(html).toContain(card.topSpecies.badge);
          expect(html).toContain(card.topSpecies.commonName);
          expect(html).toContain(card.topSpecies.scientificName);
        }
      }
    }
  });
});
