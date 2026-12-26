import { describe, expect, it } from 'vitest';
import { resolveCardVisualSlot } from '../../src/config/wrappedVisuals';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeckV2,
  type WrappedBigStatCard,
  type WrappedIntroCard
} from '../../src/modules/09-story-selector/wrappedStorySelector';
import { renderWrappedStoryCard } from '../../src/modules/10-story-player/wrappedDeckCards';
import { processCsvDataset } from '../../src/modules/pipeline';

const FULL_GROUP1_CSV = [
  'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)',
  // Prior year (2024) so 2025 is NOT a baseline first year
  'S90001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,La Plata,Parque Pereyra,L1,2024-06-10,08:00 AM,Stationary,45,',
  // Target year (2025) — 3 checklists, 4 species (3 lifers), duration + distance
  'S90010,Rufous Hornero,Furnarius rufus,12050,3,AR-B,La Plata,Parque Pereyra,L1,2025-02-14,07:00 AM,Traveling,90,3.5',
  'S90010,Great Kiskadee,Pitangus sulphuratus,15600,2,AR-B,La Plata,Parque Pereyra,L1,2025-02-14,07:00 AM,Traveling,90,3.5',
  'S90011,Rufous-collared Sparrow,Zonotrichia capensis,29810,5,AR-C,Comuna 1,Reserva Costanera Sur,L2,2025-04-20,08:30 AM,Traveling,180,5.0',
  'S90011,Plush-crested Jay,Cyanocorax chrysops,20100,1,AR-C,Comuna 1,Reserva Costanera Sur,L2,2025-04-20,08:30 AM,Traveling,180,5.0',
  'S90012,Great Kiskadee,Pitangus sulphuratus,15600,4,AR-B,La Plata,Parque Pereyra,L1,2025-07-05,09:00 AM,Stationary,30,'
].join('\n');

const GROUP1_IDS = new Set([
  'intro',
  'total_lifers',
  'total_species',
  'total_birding_time',
  'total_distance_traveled',
  'longest_session',
  'single_outing',
  'checklists_submitted'
]);

describe('Grupo 1 — Wrapped Story Selector & Renderer (8 Cards)', () => {
  it('builds all 8 Group 1 cards in exact editorial order with deterministic Etapa 0B visual slots and dynamic step counts', () => {
    const dataset = processCsvDataset(FULL_GROUP1_CSV, 'group1.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const group1Cards = deck.cards.filter((c) => GROUP1_IDS.has(c.cardId));

    expect(group1Cards.map((c) => c.cardId)).toEqual([
      'intro',
      'total_lifers',
      'total_species',
      'total_birding_time',
      'total_distance_traveled',
      'longest_session',
      'single_outing',
      'checklists_submitted'
    ]);

    // Dynamic stepNumber / totalSteps over the full visible deck
    expect(deck.cards.map((c) => c.stepNumber)).toEqual(
      Array.from({ length: deck.cards.length }, (_, i) => i + 1)
    );
    expect(deck.cards.every((c) => c.totalSteps === deck.cards.length)).toBe(true);

    // Simplified 2-background + 3-accent POC visual slots
    const intro = group1Cards[0] as WrappedIntroCard;
    expect(intro.visualSlot.editorialPosition).toBe(0);
    expect(intro.visualSlot.background.id).toBe('16-violet-green-top-arcs');
    expect(intro.visualSlot.accent.id).toBe('lavender');
    expect(intro.visualSlot.accent.hex).toBe('#A1A1F7');
    expect(intro.headline).toBe('Your 2025 eBird Wrapped is ready!');
    expect(intro.subtitle).toBe('Dive into your year of birding');

    const checklists = group1Cards[7] as WrappedBigStatCard;
    expect(checklists.visualSlot.editorialPosition).toBe(23);
    expect(checklists.visualSlot.background.id).toBe('17-violet-green-bottom-waves');
    expect(checklists.visualSlot.accent.id).toBe('lime');
    expect(checklists.visualSlot.accent.hex).toBe('#CCEC74');
    expect(checklists.eyebrow).toBe('WELL DOCUMENTED!');
    expect(checklists.heroValue).toBe('3');
    expect(checklists.label).toBe('checklists submitted');

    // Values & formatting
    const lifers = group1Cards[1] as WrappedBigStatCard;
    expect(lifers.eyebrow).toBe('GOOD JOB!');
    expect(lifers.heroValue).toBe('3');
    expect(lifers.label).toBe('new lifers');
    // 2024 had 1 lifer, 2025 had 3 lifers -> ((3 - 1) / 1) * 100 = +200%
    expect(lifers.footnote).toBe('200% more than 2024');

    const species = group1Cards[2] as WrappedBigStatCard;
    expect(species.heroValue).toBe('4');
    expect(species.label).toBe('different species recorded');
    expect(species.label.toLowerCase()).not.toContain('this year');
    expect(species.secondaryEmphasis?.emphasizedValue).toBe('1.33');

    const time = group1Cards[3] as WrappedBigStatCard;
    expect(time.heroValue).toBe('5'); // 300 min = 5h (no trailing .0)

    const dist = group1Cards[4] as WrappedBigStatCard;
    expect(dist.heroValue).toBe('8.5'); // 3.5 + 5.0 km

    const longest = group1Cards[5] as WrappedBigStatCard;
    expect(longest.heroValue).toBe('180');
    expect(longest.context?.hotspot).toBe('Reserva Costanera Sur');
    expect(longest.context?.dateLabel).toBe('April 20');

    const outing = group1Cards[6] as WrappedBigStatCard;
    expect(outing.heroValue).toBe('5'); // 5.0 km without trailing .0
    expect(outing.heroScale).toBe('xxl');
    expect(outing.context?.hotspot).toBe('Reserva Costanera Sur');
  });

  it('renders approved ES-419 copy, baseline first-year note on total_lifers, discreet footer, and 9:16 + 4:5 formats', () => {
    const baselineCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)',
      'S80001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,La Plata,Parque Pereyra,L1,2025-03-10,08:00 AM,Traveling,60,5.0'
    ].join('\n');

    const dataset = processCsvDataset(baselineCsv, 'baseline.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const intro = deckEs.cards.find((c) => c.cardId === 'intro') as WrappedIntroCard;
    expect(intro.headline).toBe('¡Tu eBird Wrapped 2025 está listo!');
    expect(intro.subtitle).toBe('Explora tu año de pajareo');

    const lifers = deckEs.cards.find((c) => c.cardId === 'total_lifers') as WrappedBigStatCard;
    expect(lifers.eyebrow).toBe('¡BUEN TRABAJO!');
    expect(lifers.label).toBe('nuevos lifers');
    expect(lifers.footnote).toBe(
      'Según tu historial exportado de eBird (primer año registrado en este archivo).'
    );

    const species = deckEs.cards.find((c) => c.cardId === 'total_species') as WrappedBigStatCard;
    expect(species.label).toBe('especies diferentes registradas');
    expect(species.label.toLowerCase()).not.toContain('este año');

    const checklists = deckEs.cards.find(
      (c) => c.cardId === 'checklists_submitted'
    ) as WrappedBigStatCard;
    expect(checklists.eyebrow).toBe('¡TODO BIEN REGISTRADO!');
    expect(checklists.label).toBe('listas enviadas');

    // Render 9:16 and 4:5 HTML
    const lifersHtml916 = renderWrappedStoryCard(lifers, { format: '9:16' });
    expect(lifersHtml916).toContain('data-canonical-canvas="360x640"');
    expect(lifersHtml916).toContain('assets/wrapped-backgrounds/9x16/17-violet-green-bottom-waves.webp');
    expect(lifersHtml916).toContain('<footer class="wrapped-card-footer">');
    expect(lifersHtml916).toContain('noeliachalfoun.com/ebirdwrapped');
    expect(lifersHtml916).toContain('wrapped-big-stat-footnote');

    const outing = deckEs.cards.find((c) => c.cardId === 'single_outing') as WrappedBigStatCard;
    const outingHtml45 = renderWrappedStoryCard(outing, { format: '4:5' });
    expect(outingHtml45).toContain('data-canonical-canvas="360x450"');
    expect(outingHtml45).toContain('data-canonical-format="4:5"');
    expect(outingHtml45).toContain('wrapped-hero-number--xxl');
    expect(outingHtml45).toContain('assets/wrapped-backgrounds/4x5/17-violet-green-bottom-waves.webp');
    expect(outingHtml45).toContain('<footer class="wrapped-card-footer">');

    const speciesHtml = renderWrappedStoryCard(species, { format: '9:16' });
    expect(speciesHtml).toContain('<strong class="wrapped-big-stat-emphasis">');
  });

  it('applies semantic visibility rules cleanly (0 lifers, stationary-only) without shifting visualSlot of remaining cards', () => {
    // 2025 has 0 new lifers (species already seen in 2024) and stationary-only (duration > 0, distance = 0)
    const sparseCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)',
      'S70001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,La Plata,Parque Pereyra,L1,2024-05-01,08:00 AM,Stationary,30,',
      'S70002,Rufous Hornero,Furnarius rufus,12050,3,AR-B,La Plata,Parque Pereyra,L1,2025-06-15,09:00 AM,Stationary,45,'
    ].join('\n');

    const dataset = processCsvDataset(sparseCsv, 'sparse.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });

    // total_lifers, total_distance_traveled, single_outing must be hidden
    const group1Cards = deck.cards.filter((c) => GROUP1_IDS.has(c.cardId));
    expect(group1Cards.map((c) => c.cardId)).toEqual([
      'intro',
      'total_species',
      'total_birding_time',
      'longest_session',
      'checklists_submitted'
    ]);
    expect(deck.cards.every((c) => c.totalSteps === deck.cards.length)).toBe(true);

    // Every remaining card retains its exact fixed-position visualSlot
    for (const card of deck.cards) {
      expect(card.visualSlot).toEqual(resolveCardVisualSlot(card.cardId));
    }
  });

  it('shows intro whenever any card in the full 30-card deck is eligible and hides intro when 0 data cards exist', () => {
    // Dataset with only non-countable spuh + no duration/distance -> 0 Group 1 species/lifers/effort cards,
    // only checklists_submitted if checklist exists; test with zero-card metrics snapshot
    const minimalCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S60001,duck sp.,Anas sp.,100,1,AR-B,Laguna,L9,2025-01-01,08:00 AM,Incidental'
    ].join('\n');

    const dataset = processCsvDataset(minimalCsv, 'minimal.csv');
    const baseMetrics = evaluateWrappedMetrics(dataset, 2025, 2026);

    // Force 0 eligible data cards across all registered groups
    const zeroDataMetrics = {
      ...baseMetrics,
      totalChecklists: {
        ...baseMetrics.totalChecklists,
        status: 'insufficient_data' as const,
        value: null
      },
      activeDaysAndStreak: {
        ...baseMetrics.activeDaysAndStreak,
        status: 'insufficient_data' as const,
        value: null
      },
      temporalRhythm: {
        ...baseMetrics.temporalRhythm,
        status: 'insufficient_data' as const,
        value: null
      },
      diurnalRhythm: {
        ...baseMetrics.diurnalRhythm,
        status: 'insufficient_data' as const,
        value: null
      },
      topBirdsByIndividuals: {
        ...baseMetrics.topBirdsByIndividuals,
        status: 'insufficient_data' as const,
        value: null
      },
      topBirdsByChecklists: {
        ...baseMetrics.topBirdsByChecklists,
        status: 'insufficient_data' as const,
        value: null
      },
      ecologicalInsights: {
        ...baseMetrics.ecologicalInsights,
        status: 'insufficient_data' as const,
        value: null
      },
      topSingleFlockRecords: {
        ...baseMetrics.topSingleFlockRecords,
        status: 'insufficient_data' as const,
        value: null
      },
      dailyRecords: {
        ...baseMetrics.dailyRecords,
        status: 'insufficient_data' as const,
        value: null
      },
      geographicSummary: {
        ...baseMetrics.geographicSummary,
        locations: {
          ...baseMetrics.geographicSummary.locations,
          status: 'insufficient_data' as const,
          value: null
        }
      }
    };

    const emptyDeck = buildWrappedStoryDeckV2(zeroDataMetrics, { locale: 'en' });
    expect(emptyDeck.cards).toHaveLength(0);

    // If a future group provides an eligible data card, `intro` appears and totalSteps updates dynamically
    const deckWithOtherGroup = buildWrappedStoryDeckV2(zeroDataMetrics, {
      locale: 'en',
      extraDataCardBuilders: [
        (safe, locale) => ({
          archetype: 'big_stat',
          cardId: 'biggest_flock',
          targetYear: safe.targetYear,
          locale,
          visualSlot: resolveCardVisualSlot('biggest_flock'),
          eyebrow: 'BIGGEST FLOCK',
          heroValue: '42',
          heroScale: 'default',
          label: 'individuals in one sighting'
        })
      ]
    });

    expect(deckWithOtherGroup.cards.map((c) => c.cardId)).toEqual([
      'intro',
      'biggest_flock'
    ]);
    expect(deckWithOtherGroup.cards[0]?.stepNumber).toBe(1);
    expect(deckWithOtherGroup.cards[0]?.totalSteps).toBe(2);
    expect(deckWithOtherGroup.cards[1]?.stepNumber).toBe(2);
    expect(deckWithOtherGroup.cards[1]?.totalSteps).toBe(2);
  });

  it('respects privacy redaction (includeLocationNames: false) and never leaks ISO dates or Submission IDs', () => {
    const dataset = processCsvDataset(FULL_GROUP1_CSV, 'privacy.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, {
      locale: 'en',
      includeLocationNames: false
    });

    const longest = deck.cards.find((c) => c.cardId === 'longest_session') as WrappedBigStatCard;
    const outing = deck.cards.find((c) => c.cardId === 'single_outing') as WrappedBigStatCard;
    expect(longest.context?.hotspot).toBeNull();
    expect(longest.context?.region).toContain('Argentina');
    expect(longest.context?.dateLabel).toBe('April 20');
    expect(outing.context?.hotspot).toBeNull();

    const serialized = JSON.stringify(deck);
    expect(serialized).not.toMatch(/\bS900\d+\b/);
    expect(serialized).not.toMatch(/\b202[45]-\d{2}-\d{2}\b/);
  });

  describe('Card 2 (total_lifers) dynamic YoY baseline note (2026 vs 2025)', () => {
    const HEADER =
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)';

    it('renders positive percentage increase (↑ 25% more lifers than 2025) in EN and ES-419', () => {
      // 4 lifers in 2025, 5 lifers in 2026 -> ((5 - 4) / 4) * 100 = +25%
      const csv = [
        HEADER,
        'S251,Species A,Genus spaa,100,1,AR-B,,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,Species B,Genus spab,101,1,AR-B,,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,Species C,Genus spac,102,1,AR-B,,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,Species D,Genus spad,103,1,AR-B,,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S261,Species E,Genus spae,104,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,',
        'S261,Species F,Genus spaf,105,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,',
        'S261,Species G,Genus spag,106,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,',
        'S261,Species H,Genus spah,107,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,',
        'S261,Species I,Genus spai,108,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,'
      ].join('\n');

      const dataset = processCsvDataset(csv, 'yoy-pos.csv');
      const metrics = evaluateWrappedMetrics(dataset, 2026, 2026);
      expect(metrics.personalDiscoveries.value?.previousYearLifersComparison).toEqual({
        previousYear: 2025,
        previousYearLifersCount: 4,
        targetYearLifersCount: 5,
        deltaPct: 25
      });

      const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
      const cardEn = deckEn.cards.find((c) => c.cardId === 'total_lifers') as WrappedBigStatCard;
      expect(cardEn.footnote).toBe('25% more than 2025');
      expect(renderWrappedStoryCard(cardEn, { format: '9:16' })).toContain(
        '<p class="wrapped-big-stat-footnote">25% more than 2025</p>'
      );

      const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });
      const cardEs = deckEs.cards.find((c) => c.cardId === 'total_lifers') as WrappedBigStatCard;
      expect(cardEs.footnote).toBe('25% más que en 2025');
      expect(renderWrappedStoryCard(cardEs, { format: '4:5' })).toContain(
        '<p class="wrapped-big-stat-footnote">25% más que en 2025</p>'
      );
    });

    it('renders negative rounded integer percentage (12% fewer than 2025) in EN and ES-419', () => {
      // 8 lifers in 2025, 7 lifers in 2026 -> ((7 - 8) / 8) * 100 = -12.5 -> Math.round(-12.5) = -12
      const rows2025 = Array.from({ length: 8 }, (_, idx) =>
        `S251,Bird A${idx},Genus prev${String.fromCharCode(97 + idx)},${100 + idx},1,AR-B,,Park,L1,2025-05-01,08:00 AM,Stationary,30,`
      );
      const rows2026 = Array.from({ length: 7 }, (_, idx) =>
        `S261,Bird B${idx},Genus curr${String.fromCharCode(97 + idx)},${200 + idx},1,AR-B,,Park,L1,2026-05-01,08:00 AM,Stationary,30,`
      );
      const csv = [HEADER, ...rows2025, ...rows2026].join('\n');

      const dataset = processCsvDataset(csv, 'yoy-neg.csv');
      const metrics = evaluateWrappedMetrics(dataset, 2026, 2026);
      expect(metrics.personalDiscoveries.value?.previousYearLifersComparison?.deltaPct).toBe(-12);

      const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
      const cardEn = deckEn.cards.find((c) => c.cardId === 'total_lifers') as WrappedBigStatCard;
      expect(cardEn.footnote).toBe('12% fewer than 2025');

      const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });
      const cardEs = deckEs.cards.find((c) => c.cardId === 'total_lifers') as WrappedBigStatCard;
      expect(cardEs.footnote).toBe('12% menos que en 2025');
    });

    it('omits comparison note and reserves no space when 2025 is missing (gap year) or has 0 lifers', () => {
      // Case A: Gap year — 2024 and 2026 present, NO 2025 logs (must NOT assume 2025 = 0)
      const gapCsv = [
        HEADER,
        'S241,Species A,Genus spaa,100,1,AR-B,,Park,L1,2024-03-01,08:00 AM,Stationary,30,',
        'S261,Species B,Genus spab,101,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,'
      ].join('\n');
      const gapMetrics = evaluateWrappedMetrics(processCsvDataset(gapCsv, 'gap.csv'), 2026, 2026);
      expect(gapMetrics.personalDiscoveries.value?.previousYearLifersComparison).toBeNull();
      const gapCard = buildWrappedStoryDeckV2(gapMetrics, { locale: 'en' }).cards.find(
        (c) => c.cardId === 'total_lifers'
      ) as WrappedBigStatCard;
      expect(gapCard.footnote).toBeNull();
      expect(renderWrappedStoryCard(gapCard)).not.toContain('wrapped-big-stat-footnote');

      // Case B: 2025 exists in CSV, but had 0 lifers (all species already seen in 2024)
      const zeroPrevCsv = [
        HEADER,
        'S241,Species A,Genus spaa,100,1,AR-B,,Park,L1,2024-03-01,08:00 AM,Stationary,30,',
        'S251,Species A,Genus spaa,100,2,AR-B,,Park,L1,2025-06-15,08:00 AM,Stationary,30,',
        'S261,Species B,Genus spab,101,1,AR-B,,Park,L1,2026-04-10,08:00 AM,Stationary,30,'
      ].join('\n');
      const zeroMetrics = evaluateWrappedMetrics(
        processCsvDataset(zeroPrevCsv, 'zero-prev.csv'),
        2026,
        2026
      );
      expect(zeroMetrics.personalDiscoveries.value?.previousYearLifersComparison).toBeNull();
      const zeroCard = buildWrappedStoryDeckV2(zeroMetrics, { locale: 'en' }).cards.find(
        (c) => c.cardId === 'total_lifers'
      ) as WrappedBigStatCard;
      expect(zeroCard.footnote).toBeNull();
      expect(renderWrappedStoryCard(zeroCard)).not.toContain('wrapped-big-stat-footnote');
    });
  });

  describe('Card 24 (checklists_submitted) total individuals recorded baseline note', () => {
    const HEADER =
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)';

    it('sums exact numeric counts across all observations in target-year checklists without estimating X/missing or adding breakdowns', () => {
      const csv = [
        HEADER,
        // Prior year (2024) — must be excluded from 2025 total
        'S240,Rufous Hornero,Furnarius rufus,12000,99,AR-B,La Plata,Park,L1,2024-08-10,08:00 AM,Stationary,30,',
        // 2025 checklist 1: 12 + 8 + X (ignored) + blank (ignored) + 5 (spuh, included as observation in checklist)
        'S251,Rufous Hornero,Furnarius rufus,12000,12,AR-B,La Plata,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,Great Kiskadee,Pitangus sulphuratus,15600,8,AR-B,La Plata,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,House Sparrow,Passer domesticus,29900,X,AR-B,La Plata,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,Picazuro Pigeon,Patagioenas picazuro,2500,,AR-B,La Plata,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        'S251,passerine sp.,Passeriformes sp.,99999,5,AR-B,La Plata,Park,L1,2025-03-01,08:00 AM,Stationary,30,',
        // 2025 checklist 2: 1,200 individuals
        'S252,Chalk-browed Mockingbird,Mimus saturninus,23100,"1,200",AR-B,La Plata,Park,L1,2025-04-12,09:00 AM,Traveling,45,2.0'
      ].join('\n');

      const dataset = processCsvDataset(csv, 'checklists-individuals.csv');
      // Guard against duplicate observation rowId double-counting
      const dupObs = dataset.observations.find((o) => o.submissionId === 'S251');
      if (dupObs) {
        dataset.observations.push({ ...dupObs });
      }

      const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
      // 12 + 8 + 5 + 1200 = 1225 (X, blank, 2024 row, and duplicate rowId all excluded)
      expect(metrics.totalChecklists.value?.totalChecklists).toBe(2);
      expect(metrics.totalChecklists.value?.totalQuantifiedIndividuals).toBe(1225);

      const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
      const cardEn = deckEn.cards.find(
        (c) => c.cardId === 'checklists_submitted'
      ) as WrappedBigStatCard;
      expect(cardEn.heroValue).toBe('2');
      expect(cardEn.label).toBe('checklists submitted');
      expect(cardEn.footnote).toBe('1,225 individuals recorded');

      const html916 = renderWrappedStoryCard(cardEn, { format: '9:16' });
      const html45 = renderWrappedStoryCard(cardEn, { format: '4:5' });
      for (const html of [html916, html45]) {
        expect(html).toContain(
          '<p class="wrapped-big-stat-footnote">1,225 individuals recorded</p>'
        );
      }

      const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });
      const cardEs = deckEs.cards.find(
        (c) => c.cardId === 'checklists_submitted'
      ) as WrappedBigStatCard;
      expect(cardEs.heroValue).toBe('2');
      expect(cardEs.label).toBe('listas enviadas');
      expect(cardEs.footnote).toMatch(/1[.,]225 individuos registrados/);
    });

    it('uses singular phrasing when exactly 1 individual is recorded and omits footnote when only X/missing counts exist', () => {
      const singularCsv = [
        HEADER,
        'S301,Rufous Hornero,Furnarius rufus,12000,1,AR-B,La Plata,Park,L1,2025-05-01,08:00 AM,Stationary,30,'
      ].join('\n');
      const singularMetrics = evaluateWrappedMetrics(
        processCsvDataset(singularCsv, 'singular.csv'),
        2025,
        2026
      );
      const singularEn = buildWrappedStoryDeckV2(singularMetrics, { locale: 'en' }).cards.find(
        (c) => c.cardId === 'checklists_submitted'
      ) as WrappedBigStatCard;
      const singularEs = buildWrappedStoryDeckV2(singularMetrics, { locale: 'es-419' }).cards.find(
        (c) => c.cardId === 'checklists_submitted'
      ) as WrappedBigStatCard;
      expect(singularEn.footnote).toBe('1 individual recorded');
      expect(singularEs.footnote).toBe('1 individuo registrado');

      const xOnlyCsv = [
        HEADER,
        'S302,Rufous Hornero,Furnarius rufus,12000,X,AR-B,La Plata,Park,L1,2025-05-02,08:00 AM,Stationary,30,',
        'S302,Great Kiskadee,Pitangus sulphuratus,15600,,AR-B,La Plata,Park,L1,2025-05-02,08:00 AM,Stationary,30,'
      ].join('\n');
      const xOnlyMetrics = evaluateWrappedMetrics(
        processCsvDataset(xOnlyCsv, 'x-only.csv'),
        2025,
        2026
      );
      expect(xOnlyMetrics.totalChecklists.value?.totalChecklists).toBe(1);
      expect(xOnlyMetrics.totalChecklists.value?.totalQuantifiedIndividuals).toBe(0);
      const xOnlyCard = buildWrappedStoryDeckV2(xOnlyMetrics, { locale: 'en' }).cards.find(
        (c) => c.cardId === 'checklists_submitted'
      ) as WrappedBigStatCard;
      expect(xOnlyCard.footnote).toBeNull();
      expect(renderWrappedStoryCard(xOnlyCard)).not.toContain('wrapped-big-stat-footnote');
    });
  });
});
