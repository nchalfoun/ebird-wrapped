import { describe, expect, it } from 'vitest';
import { WRAPPED_EDITORIAL_ORDER } from '../../src/config/editorialOrder';
import { resolveCardVisualSlot } from '../../src/config/wrappedVisuals';
import { buildHuashuTraitsCatalog } from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeckV2,
  type WrappedDailyRecordCard,
  type WrappedHotspotSpotlightCard,
  type WrappedPersonaCard,
  type WrappedSpeciesSpotlightCard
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
      inf: false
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

const FULL_30_CARDS_CSV = [
  'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)',
  'S99000,Rufous Hornero,Furnarius rufus,12050,2,AR-B,La Plata,Parque Pereyra,L12,2024-06-15,08:00 AM,Stationary,30,',
  'S99001,Scintillant Hummingbird,Selasphorus scintilla,1800,1,CR-P,Puntarenas,Monteverde Cloud Forest,L10,2025-02-10,06:10 AM,Traveling,60,2.5',
  'S99002,Brown Pelican,Pelecanus occidentalis,4200,4,CR-P,Puntarenas,Tárcoles Estuary,L11,2025-02-11,07:20 AM,Stationary,45,',
  'S99003,Rufous Hornero,Furnarius rufus,12050,15,AR-B,La Plata,Parque Pereyra,L12,2025-02-12,08:00 AM,Traveling,90,4.0',
  'S99004,Rufous Hornero,Furnarius rufus,12050,20,AR-B,La Plata,Parque Pereyra,L12,2025-05-03,09:00 AM,Stationary,30,',
  'S99004,Great Kiskadee,Pitangus sulphuratus,15600,6,AR-B,La Plata,Parque Pereyra,L12,2025-05-03,09:00 AM,Stationary,30,',
  'S99005,Rufous Hornero,Furnarius rufus,12050,13,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S99005,Great Kiskadee,Pitangus sulphuratus,15600,5,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S99005,House Sparrow,Passer domesticus,31000,7,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S99006,House Sparrow,Passer domesticus,31000,3,US-CA,San Francisco,Golden Gate Park,L13,2025-11-04,04:15 PM,Traveling,50,1.5'
].join('\n');

describe('Grupos 4 y 5 — Complete 30-Card Wrapped Deck Integration', () => {
  it('generates all 30 cards in exact WRAPPED_EDITORIAL_ORDER with deterministic Etapa 0B visualSlots', () => {
    const dataset = processCsvDataset(FULL_30_CARDS_CSV, 'full-30.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });

    expect(deck.cards).toHaveLength(30);
    expect(deck.cards.map((c) => c.cardId)).toEqual([...WRAPPED_EDITORIAL_ORDER]);
    expect(deck.cards[0]?.cardId).toBe('intro');
    expect(deck.cards[29]?.cardId).toBe('birding_personality');
    expect(deck.cards.map((c) => c.stepNumber)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 1)
    );
    expect(deck.cards.every((c) => c.totalSteps === 30)).toBe(true);

    // Every single position retains its immutable definitive editorial visual slot
    deck.cards.forEach((card, idx) => {
      const slot = resolveCardVisualSlot(card.cardId);
      expect(card.visualSlot).toEqual(slot);
      expect(card.visualSlot.editorialPosition).toBe(idx);
    });

    // All 30 cards render cleanly in both 9:16 and 4:5 with institutional footer
    for (const card of deck.cards) {
      const html916 = renderWrappedStoryCard(card, { format: '9:16' });
      const html45 = renderWrappedStoryCard(card, { format: '4:5' });
      expect(html916).toContain(`data-story-card-id="${card.cardId}"`);
      expect(html916).toContain('<footer class="wrapped-card-footer">');
      expect(html45).toContain('data-canonical-canvas="360x450"');
    }
  });

  it('enforces D3 (single lifer hides last_lifer), D4 (single observation hides last_bird_of_year), and D6 (>= 2 thresholds)', () => {
    const singleObsCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol',
      'S99101,Rufous Hornero,Furnarius rufus,12050,1,AR-B,La Plata,Parque Pereyra,L12,2025-04-10,08:00 AM,Stationary'
    ].join('\n');
    const ds = processCsvDataset(singleObsCsv, 'single-obs.csv');
    const metrics = evaluateWrappedMetrics(ds, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const ids = deck.cards.map((c) => c.cardId);

    // D3: 1 lifer -> first_lifer visible, last_lifer hidden
    expect(ids).toContain('first_lifer');
    expect(ids).not.toContain('last_lifer');

    // D4: 1 countable observation -> first_bird_of_year visible, last_bird_of_year hidden
    expect(ids).toContain('first_bird_of_year');
    expect(ids).not.toContain('last_bird_of_year');

    // D6: count=1 & species=1 -> biggest_flock, most_productive_day, peak_species_day hidden
    expect(ids).not.toContain('biggest_flock');
    expect(ids).not.toContain('most_productive_day');
    expect(ids).not.toContain('peak_species_day');

    // VisualSlots remain strictly tied to fixed editorial positions even when 12+ cards are hidden
    for (const card of deck.cards) {
      expect(card.visualSlot).toEqual(resolveCardVisualSlot(card.cardId));
    }
  });

  it('handles first_bird_of_year / last_bird_of_year count kinds (numeric, presence_x, missing) and ES-419 copy', () => {
    const mixedCountsCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol',
      'S99201,Rufous Hornero,Furnarius rufus,12050,X,AR-B,La Plata,Parque Pereyra,L12,2025-01-05,07:00 AM,Stationary',
      'S99202,Great Kiskadee,Pitangus sulphuratus,15600,3,AR-B,La Plata,Parque Pereyra,L12,2025-12-20,05:00 PM,Stationary'
    ].join('\n');
    const ds = processCsvDataset(mixedCountsCsv, 'mixed-counts.csv');
    const metrics = evaluateWrappedMetrics(ds, 2025, 2026);

    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });
    const firstEs = deckEs.cards.find(
      (c) => c.cardId === 'first_bird_of_year'
    ) as WrappedSpeciesSpotlightCard;
    const lastEs = deckEs.cards.find(
      (c) => c.cardId === 'last_bird_of_year'
    ) as WrappedSpeciesSpotlightCard;

    expect(firstEs.title).toBe('Primera Especie Registrada');
    expect(firstEs.heroValue).toBe('X');
    expect(firstEs.heroUnit).toBe('registro de presencia');

    expect(lastEs.title).toBe('Última Especie Registrada');
    expect(lastEs.heroValue).toBe('3');
    expect(lastEs.heroUnit).toBe('individuos');

    // Missing countKind renders cleanly without fabricating a count
    const missingMetrics = structuredClone(metrics);
    if (missingMetrics.taxonomicDiversity.value?.firstObservation) {
      missingMetrics.taxonomicDiversity.value.firstObservation = {
        ...missingMetrics.taxonomicDiversity.value.firstObservation,
        countKind: 'missing',
        countNumeric: null
      };
    }
    const deckMissing = buildWrappedStoryDeckV2(missingMetrics, { locale: 'en' });
    const firstMissing = deckMissing.cards.find(
      (c) => c.cardId === 'first_bird_of_year'
    ) as WrappedSpeciesSpotlightCard;
    expect(firstMissing.heroValue).toBe('');
    const htmlMissing = renderWrappedStoryCard(firstMissing, { format: '9:16' });
    expect(htmlMissing).not.toContain('wrapped-species-hero-metric');
  });

  it('builds richest_hotspot, most_productive_day, peak_species_day & birding_personality with privacy redaction and ES-419 parity', () => {
    const dataset = processCsvDataset(FULL_30_CARDS_CSV, 'privacy-g45.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });

    const deckPrivateEn = buildWrappedStoryDeckV2(metrics, {
      locale: 'en',
      includeLocationNames: false
    });
    const deckEs = buildWrappedStoryDeckV2(metrics, {
      locale: 'es-419',
      includeLocationNames: true
    });

    const hotspot = deckPrivateEn.cards.find(
      (c) => c.cardId === 'richest_hotspot'
    ) as WrappedHotspotSpotlightCard;
    expect(hotspot.location.hotspotName).toBe('Buenos Aires (AR-B)');
    expect(hotspot.location.regionLine).toBe('La Plata · Argentina');
    expect(hotspot.location.regionLine).not.toContain('Buenos Aires');
    expect(hotspot.topSpecies.map((s) => s.rank)).toEqual([1, 2, 3]);

    const prodEn = deckPrivateEn.cards.find(
      (c) => c.cardId === 'most_productive_day'
    ) as WrappedDailyRecordCard;
    const prodEs = deckEs.cards.find(
      (c) => c.cardId === 'most_productive_day'
    ) as WrappedDailyRecordCard;
    expect(prodEn.title).toBe('');
    expect(prodEs.title).toBe('');
    expect(prodEn.heroValue).toBe('26');
    expect(prodEs.heroValue).toBe('26');
    expect(prodEn.dateLabel).toBe('individuals');
    expect(prodEs.dateLabel).toBe('individuos');
    expect(prodEn.baselineNote).toContain('species');
    expect(prodEn.baselineNote).toContain('checklist');
    expect(prodEs.baselineNote).toContain('especies');
    expect(prodEs.baselineNote).toContain('lista');
    expect(prodEn.metaLine).toContain('May 3');
    expect(prodEs.metaLine).toContain('3 de mayo');
    expect(prodEn.stats).toEqual([]);
    expect(prodEn.location?.hotspotName).toBe('Buenos Aires (AR-B)');
    expect(prodEn.location?.regionLine).not.toContain('Buenos Aires');

    const peakDay = deckPrivateEn.cards.find(
      (c) => c.cardId === 'peak_species_day'
    ) as WrappedDailyRecordCard;
    expect(peakDay.heroValue).toContain('3');
    expect(peakDay.location?.hotspotName).toBe('Buenos Aires (AR-B)');
    expect(peakDay.topSpecies?.commonNamesLine).toBe('Rufous Hornero');

    const personaEn = deckPrivateEn.cards.find(
      (c) => c.cardId === 'birding_personality'
    ) as WrappedPersonaCard;
    const personaEs = deckEs.cards.find(
      (c) => c.cardId === 'birding_personality'
    ) as WrappedPersonaCard;
    expect(personaEn.stepNumber).toBe(30);
    expect(personaEn.totalSteps).toBe(30);
    expect(personaEn.eyebrow).toBe('YOUR BIRDING SIGNATURE');
    expect(personaEs.eyebrow).toBe('TU SELLO PAJARERO');

    // Privacy check across entire serialized 30-card deck
    const serialized = JSON.stringify(deckPrivateEn);
    expect(serialized).not.toContain('Parque Pereyra');
    expect(serialized).not.toContain('Monteverde Cloud Forest');
    expect(serialized).not.toContain('Golden Gate Park');
    expect(serialized).not.toMatch(/\bS9900\d\b/);
    expect(serialized).not.toMatch(/\b202[45]-\d{2}-\d{2}\b/);
  });

  it('restores original POC editorial layout for richest_hotspot (#25) in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(FULL_30_CARDS_CSV, 'poc-hotspot.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });

    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const hotspotEn = deckEn.cards.find(
      (c) => c.cardId === 'richest_hotspot'
    ) as WrappedHotspotSpotlightCard;
    const hotspotEs = deckEs.cards.find(
      (c) => c.cardId === 'richest_hotspot'
    ) as WrappedHotspotSpotlightCard;

    for (const [card, expectedTitle, forbiddenEyebrow] of [
      [hotspotEn, 'Richest Hotspot', 'BIODIVERSITY HOTSPOT'],
      [hotspotEs, 'Hotspot Más Diverso', 'HOTSPOT DE BIODIVERSIDAD']
    ] as const) {
      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(card, { format });
        expect(html).toContain(`<h2 id="story-card-title" class="wrapped-hotspot-title">${expectedTitle}</h2>`);
        expect(html).not.toContain('wrapped-eyebrow');
        expect(html).not.toContain(forbiddenEyebrow);
        expect(html).not.toContain('wrapped-callout');

        // Verify POC vertical order inside hotspot place: region -> name -> dates
        const idxRegion = html.indexOf('wrapped-hotspot-region-row');
        const idxName = html.indexOf('wrapped-hotspot-name');
        const idxDates = html.indexOf('wrapped-hotspot-dates');
        expect(idxRegion).toBeGreaterThan(-1);
        expect(idxName).toBeGreaterThan(idxRegion);
        expect(idxDates).toBeGreaterThan(idxName);

        // Verify top 3 species rows: #1/#2/#3 alternating sticker Right -> Left -> Right by editorial rank
        const rows = [...html.matchAll(/<li class="wrapped-hotspot-species-row([^"]*)">([\s\S]*?)<\/li>/g)];
        expect(rows).toHaveLength(3);
        const ranks = rows.map((m) => m[2]?.match(/<span class="wrapped-hotspot-rank"[^>]*>([^<]+)<\/span>/)?.[1] ?? '');
        expect(ranks).toEqual(['#1', '#2', '#3']);

        rows.forEach((row, idx) => {
          const classes = row[1] ?? '';
          const body = row[2] ?? '';
          const isEvenRank = (idx + 1) % 2 === 0;
          const idxRank = body.indexOf('wrapped-hotspot-rank');
          const idxMeta = body.indexOf('wrapped-hotspot-species-meta');
          const idxSticker = body.indexOf('wrapped-hotspot-sticker');
          expect(idxRank).toBeGreaterThan(-1);
          expect(idxMeta).toBeGreaterThan(idxRank);
          if (isEvenRank) {
            expect(classes).toContain('is-reversed');
          } else {
            expect(classes).not.toContain('is-reversed');
          }
          if (idxSticker !== -1) {
            if (isEvenRank) {
              // #2: sticker on the left, info block on the right
              expect(idxSticker).toBeLessThan(idxRank);
            } else {
              // #1 and #3: info block on the left, sticker on the right
              expect(idxSticker).toBeGreaterThan(idxMeta);
            }
          }
        });

        // Dynamic data preserved
        expect(html).toContain(card.speciesCountValue);
        expect(html).toContain(card.speciesCountLabel);
        expect(html).toContain(card.location.hotspotName);
        for (const sp of card.topSpecies) {
          expect(html).toContain(sp.commonName);
          expect(html).toContain(sp.scientificName);
        }
      }
    }
  });

  it('renders most_productive_day (#28) using the big-stat hero date and baseline note pattern without ONE FOR THE BOOKS! in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(FULL_30_CARDS_CSV, 'daily-record.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });

    for (const locale of ['en', 'es-419'] as const) {
      const deck = buildWrappedStoryDeckV2(metrics, { locale });
      const productiveDay = deck.cards.find(
        (c) => c.cardId === 'most_productive_day'
      );

      expect(productiveDay).toBeDefined();

      for (const format of ['9:16', '4:5'] as const) {
        const productiveHtml = renderWrappedStoryCard(productiveDay!, { format });
        expect(productiveHtml).not.toContain('wrapped-callout');
        expect(productiveHtml).not.toContain('ONE FOR THE BOOKS!');
        expect(productiveHtml).not.toContain('¡PARA EL RECUERDO!');
        expect(productiveHtml).not.toContain('birds');
        expect(productiveHtml).toContain('wrapped-big-stat-stack');
        expect(productiveHtml).toContain('wrapped-hero-number');
        expect(productiveHtml).toContain('wrapped-big-stat-footnote');
        expect(productiveHtml).toContain('wrapped-species-meta');
        expect(productiveHtml).not.toContain('wrapped-daily-stat');
      }
    }
  });

  it('restores original POC editorial layout for peak_species_day (#29) in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(FULL_30_CARDS_CSV, 'poc-peak-day.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });

    for (const [locale, expectedTitle, forbiddenEyebrow, expectedLocLabel] of [
      ['en', 'Peak Species Day', 'THE BIG DAY', 'LOCATION'],
      ['es-419', 'Tu Día Récord de Especies', 'EL BIG DAY', 'LUGAR']
    ] as const) {
      const deck = buildWrappedStoryDeckV2(metrics, { locale });
      const peakCard = deck.cards.find((c) => c.cardId === 'peak_species_day');
      expect(peakCard).toBeDefined();
      expect(peakCard?.archetype).toBe('daily_record');

      if (!peakCard || peakCard.archetype !== 'daily_record') continue;

      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(peakCard, { format });
        expect(html).toContain(
          `<h2 id="story-card-title" class="wrapped-peak-day-title">${expectedTitle}</h2>`
        );
        expect(html).not.toContain('wrapped-eyebrow');
        expect(html).not.toContain(forbiddenEyebrow);
        expect(html).not.toContain('wrapped-callout');

        // Species spotlight: meta before sticker (sticker on the right)
        const idxMeta = html.indexOf('wrapped-peak-day-species-meta');
        const idxSticker = html.indexOf('wrapped-peak-day-sticker');
        expect(idxMeta).toBeGreaterThan(-1);
        if (idxSticker !== -1) {
          expect(idxSticker).toBeGreaterThan(idxMeta);
        }

        // Location block without LOCATION / LUGAR label
        expect(html).not.toContain('wrapped-peak-day-location-label');
        expect(html).not.toContain(`>${expectedLocLabel}<`);

        // Secondary LIFERS / CHECKLISTS metrics removed
        expect(peakCard.stats).toEqual([]);
        expect(html).not.toContain('wrapped-peak-day-stats');

        // Dynamic data preserved
        expect(html).toContain(peakCard.heroValue);
        expect(html).toContain(peakCard.dateLabel);
        if (peakCard.topSpecies) {
          expect(html).toContain(peakCard.topSpecies.commonNamesLine);
          expect(html).toContain(peakCard.topSpecies.scientificNamesLine);
        }
        if (peakCard.location) {
          expect(html).toContain(peakCard.location.hotspotName);
        }
      }
    }
  });

  it('restores original POC editorial layout for birding_personality (#30) across personalities in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(FULL_30_CARDS_CSV, 'poc-persona.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026, {
      huashuCatalog: SYNTHETIC_HUASHU_CATALOG
    });

    // 1. Dynamic deck card (#30) in both EN and ES-419
    for (const [locale, forbiddenGenericEyebrow] of [
      ['en', 'YOUR BIRDING SIGNATURE'],
      ['es-419', 'TU SELLO PAJARERO']
    ] as const) {
      const deck = buildWrappedStoryDeckV2(metrics, { locale });
      const personaCard = deck.cards.find(
        (c) => c.cardId === 'birding_personality'
      ) as WrappedPersonaCard;
      expect(personaCard).toBeDefined();

      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(personaCard, { format });

        // Emblem -> Eyebrow (archetypeSubtitle) -> Title -> Pill (tagline) -> Narrative
        const idxBadge = html.indexOf('data-personality-badge="true"');
        const idxEyebrow = html.indexOf('wrapped-persona-eyebrow');
        const idxTitle = html.indexOf('id="story-card-title"');
        const idxPill = html.indexOf('wrapped-persona-pill');
        const idxNarrative = html.indexOf('wrapped-persona-narrative');
        expect(idxBadge).toBeGreaterThan(-1);
        expect(idxEyebrow).toBeGreaterThan(idxBadge);
        expect(idxTitle).toBeGreaterThan(idxEyebrow);
        expect(idxPill).toBeGreaterThan(idxTitle);
        expect(idxNarrative).toBeGreaterThan(idxPill);

        // No legacy preview artifacts
        expect(html).not.toContain(forbiddenGenericEyebrow);
        expect(html).not.toContain('wrapped-persona-subtitle');
        expect(html).not.toContain('wrapped-callout');

        // Lavender accent applied to Card #30 bookend
        expect(html).toContain('data-wrapped-accent-id="lavender"');
        expect(html).toContain('--wrapped-card-accent: #A1A1F7');

        // Dynamic fields rendered
        expect(html).toContain(personaCard.archetypeSubtitle);
        expect(html).toContain(personaCard.tagline);
        expect(html).toContain(personaCard.narrative);
      }
    }

    // 2. Verify dynamic emblem + content across multiple distinct personalities
    const baseDeck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const basePersona = baseDeck.cards.find(
      (c) => c.cardId === 'birding_personality'
    ) as WrappedPersonaCard;

    const samples: ReadonlyArray<{
      readonly personalityId: WrappedPersonaCard['personalityId'];
      readonly expectedAsset: string;
      readonly personaTitle: string;
      readonly archetypeSubtitle: string;
      readonly tagline: string;
      readonly narrative: string;
    }> = [
      {
        personalityId: 'life_list_pioneer',
        expectedAsset: '02-life-list-pioneer-kingfisher.webp',
        personaTitle: 'The Life-List Pioneer',
        archetypeSubtitle: 'Always in Search of Lifers',
        tagline: '170 lifers (87% of your 2026 species)',
        narrative: 'Every new species brought a moment of excitement in 2026.'
      },
      {
        personalityId: 'dawn_dusk_sentinel',
        expectedAsset: '05-dawn-dusk-sentinel-owl.webp',
        personaTitle: 'The Dawn & Dusk Sentinel',
        archetypeSubtitle: 'At Home in the Early and Late Hours',
        tagline: 'Out in the field from 06:10 to 21:30',
        narrative: 'Your birding days often began before sunrise.'
      },
      {
        personalityId: 'horizon_seeker',
        expectedAsset: '01-horizon-seeker-swallow.webp',
        personaTitle: 'The Horizon Seeker',
        archetypeSubtitle: 'Curious Explorer of New Places',
        tagline: '14 birding locations across 3 regions and 2 countries',
        narrative: 'Curiosity kept calling you to new places in 2026.'
      }
    ];

    for (const sample of samples) {
      const card: WrappedPersonaCard = {
        ...basePersona,
        personalityId: sample.personalityId,
        personaTitle: sample.personaTitle,
        archetypeSubtitle: sample.archetypeSubtitle,
        tagline: sample.tagline,
        narrative: sample.narrative
      };
      for (const format of ['9:16', '4:5'] as const) {
        const html = renderWrappedStoryCard(card, { format });
        expect(html).toContain(sample.expectedAsset);
        expect(html).toContain(`<p class="wrapped-persona-eyebrow">${sample.archetypeSubtitle}</p>`);
        const escapedTitle = sample.personaTitle.replace(/&/g, '&amp;');
        expect(html).toContain(
          `<h2 id="story-card-title" class="wrapped-persona-title">${escapedTitle}</h2>`
        );
        expect(html).toContain(`<p class="wrapped-persona-pill">${sample.tagline}</p>`);
        expect(html).toContain(`<p class="wrapped-persona-narrative">${sample.narrative}</p>`);
      }
    }
  });
});
