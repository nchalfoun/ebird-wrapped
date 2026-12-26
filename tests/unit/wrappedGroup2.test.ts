import { describe, expect, it } from 'vitest';
import { resolveCardVisualSlot } from '../../src/config/wrappedVisuals';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeckV2,
  type WrappedBigStatCard,
  type WrappedDiurnalExtremeCard,
  type WrappedFractionHeroCard,
  type WrappedMonthlyChartCard
} from '../../src/modules/09-story-selector/wrappedStorySelector';
import { renderWrappedStoryCard } from '../../src/modules/10-story-player/wrappedDeckCards';
import { processCsvDataset } from '../../src/modules/pipeline';

const COMBINED_GROUP1_AND_2_CSV = [
  'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)',
  // Prior year (2024)
  'S91000,Rufous Hornero,Furnarius rufus,12050,2,AR-B,La Plata,Parque Pereyra,L1,2024-06-01,08:00 AM,Stationary,30,',
  // Target year (2025): 3-day consecutive streak (Jan 10, 11, 12), early 05:40 AM, late 09:15 PM, span Jan -> Dec
  'S91001,Rufous Hornero,Furnarius rufus,12050,3,AR-B,La Plata,Parque Pereyra,L1,2025-01-10,05:40 AM,Traveling,60,2.5',
  'S91002,Great Kiskadee,Pitangus sulphuratus,15600,4,AR-B,La Plata,Parque Pereyra,L1,2025-01-11,08:15 AM,Traveling,90,3.0',
  'S91003,Rufous-collared Sparrow,Zonotrichia capensis,29810,5,AR-C,Comuna 1,Reserva Costanera Sur,L2,2025-01-12,09:15 PM,Stationary,45,',
  'S91004,Plush-crested Jay,Cyanocorax chrysops,20100,2,AR-C,Comuna 1,Reserva Costanera Sur,L2,2025-12-05,04:30 PM,Traveling,75,4.0'
].join('\n');

describe('Grupo 2 — Wrapped Temporal, Streaks & Diurnal Cards (6 Cards)', () => {
  it('combines Groups 1 & 2 in exact editorial order with fixed Etapa 0B visualSlots and dynamic totalSteps', () => {
    const dataset = processCsvDataset(COMBINED_GROUP1_AND_2_CSV, 'g1g2.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });

    const GROUP1_AND_2_IDS = new Set([
      'intro',
      'total_lifers',
      'total_species',
      'total_birding_time',
      'total_distance_traveled',
      'longest_session',
      'single_outing',
      'unbroken_momentum',
      'time_well_spent',
      'checklists_submitted',
      'most_active_month',
      'peak_discovery_month',
      'early_birder',
      'night_owl'
    ]);

    expect(
      deck.cards
        .filter((c) => GROUP1_AND_2_IDS.has(c.cardId))
        .map((c) => c.cardId)
    ).toEqual([
      'intro',
      'total_lifers',
      'total_species',
      'total_birding_time',
      'most_active_month',
      'total_distance_traveled',
      'peak_discovery_month',
      'longest_session',
      'single_outing',
      'early_birder',
      'night_owl',
      'unbroken_momentum',
      'time_well_spent',
      'checklists_submitted'
    ]);

    expect(deck.cards.map((c) => c.stepNumber)).toEqual(
      Array.from({ length: deck.cards.length }, (_, i) => i + 1)
    );
    expect(deck.cards.every((c) => c.totalSteps === deck.cards.length)).toBe(true);

    // Every card retains its immutable Etapa 0B visualSlot
    for (const card of deck.cards) {
      expect(card.visualSlot).toEqual(resolveCardVisualSlot(card.cardId));
    }

    // unbroken_momentum copy & XXL scale
    const streak = deck.cards.find(
      (c) => c.cardId === 'unbroken_momentum'
    ) as WrappedBigStatCard;
    expect(streak.eyebrow).toBe('UNSTOPPABLE!');
    expect(streak.heroValue).toBe('3');
    expect(streak.heroScale).toBe('xxl');
    expect(streak.label).toBe('consecutive days of birding');
    expect(streak.context?.dateLabel).toBe('January 10 – January 12');

    // time_well_spent EN
    const tws = deck.cards.find(
      (c) => c.cardId === 'time_well_spent'
    ) as WrappedFractionHeroCard;
    expect(tws.spanLabel).toBe('From January to December');
    expect(tws.numerator).toBe('4');
    expect(tws.denominator).toBe('365');
    expect(tws.unitLabel).toBe('active birding days');
    expect(tws.pctConclusion.emphasizedPct).toBe('1.1%');

    const twsHtml = renderWrappedStoryCard(tws, { format: '9:16' });
    expect(twsHtml).not.toContain('Distinct Species');
    expect(twsHtml).not.toContain('Individuals Counted');
    expect(twsHtml).toContain('<strong class="wrapped-fraction-pct-value">1.1%</strong>');
    expect(twsHtml).toContain('<footer class="wrapped-card-footer">');
  });

  it('handles leap year denominator (366), single active month, and ES-419 localization on time_well_spent & unbroken_momentum', () => {
    const leapSingleMonthCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S92001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2024-05-01,08:00 AM,Stationary',
      'S92002,Great Kiskadee,Pitangus sulphuratus,15600,1,AR-B,Parque Pereyra,L1,2024-05-02,09:00 AM,Stationary'
    ].join('\n');

    const dataset = processCsvDataset(leapSingleMonthCsv, 'leap.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2024, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const twsEn = deckEn.cards.find(
      (c) => c.cardId === 'time_well_spent'
    ) as WrappedFractionHeroCard;
    expect(twsEn.spanLabel).toBe('In May');
    expect(twsEn.numerator).toBe('2');
    expect(twsEn.denominator).toBe('366');
    expect(twsEn.pctConclusion.emphasizedPct).toBe('0.5%');

    const twsEs = deckEs.cards.find(
      (c) => c.cardId === 'time_well_spent'
    ) as WrappedFractionHeroCard;
    expect(twsEs.spanLabel).toBe('En mayo');
    expect(twsEs.denominator).toBe('366');
    expect(twsEs.unitLabel).toBe('días activos de observación');
    expect(twsEs.pctConclusion.template).toBe('Estuviste pajareando el {pct} del año');
    expect(twsEs.pctConclusion.emphasizedPct).toBe('0,5%');

    const streakEs = deckEs.cards.find(
      (c) => c.cardId === 'unbroken_momentum'
    ) as WrappedBigStatCard;
    expect(streakEs.eyebrow).toBe('¡IMPARABLE!');
    expect(streakEs.label).toBe('días seguidos pajareando');
  });

  it('hides unbroken_momentum when longest streak is 1 day and handles tied peak months in monthly charts', () => {
    // Two non-consecutive days in different months (Mar & Oct) -> streak = 1 (hidden), tied peak months (Mar & Oct)
    const tiedMonthsCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S93001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-03-10,08:00 AM,Stationary',
      'S93002,Great Kiskadee,Pitangus sulphuratus,15600,2,AR-B,Parque Pereyra,L1,2025-10-15,04:00 PM,Stationary'
    ].join('\n');

    const dataset = processCsvDataset(tiedMonthsCsv, 'tied.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, { locale: 'en' });

    expect(deck.cards.some((c) => c.cardId === 'unbroken_momentum')).toBe(false);

    const activeMonth = deck.cards.find(
      (c) => c.cardId === 'most_active_month'
    ) as WrappedMonthlyChartCard;
    expect(activeMonth.isTiedLeader).toBe(true);
    expect(activeMonth.peakLabel).toBe('March & October');
    expect(activeMonth.bars).toHaveLength(12);
    expect(activeMonth.bars.filter((b) => b.isPeak)).toHaveLength(2);

    const chartHtml916 = renderWrappedStoryCard(activeMonth, { format: '9:16' });
    const chartHtml45 = renderWrappedStoryCard(activeMonth, { format: '4:5' });
    expect(chartHtml916).toContain('wrapped-chart-peak--compact');
    expect(chartHtml45).toContain('data-canonical-canvas="360x450"');
    expect(chartHtml45).toContain('data-canonical-format="4:5"');
  });

  it('enforces the exact 12:00 cutoff for early_birder vs night_owl on single-checklist and identical-time ties, and hides both when untimed', () => {
    const buildSingleTimeDeck = (timeStr: string) => {
      const csv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
        `S94001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,${timeStr},Stationary`
      ].join('\n');
      const ds = processCsvDataset(csv, 'single-time.csv');
      return buildWrappedStoryDeckV2(evaluateWrappedMetrics(ds, 2025, 2026), {
        locale: 'en'
      });
    };

    // 11:59 AM -> early_birder only
    const deck1159 = buildSingleTimeDeck('11:59 AM');
    expect(deck1159.cards.some((c) => c.cardId === 'early_birder')).toBe(true);
    expect(deck1159.cards.some((c) => c.cardId === 'night_owl')).toBe(false);

    // 12:00 PM (exact 720 min cutoff) -> night_owl only
    const deck1200 = buildSingleTimeDeck('12:00 PM');
    expect(deck1200.cards.some((c) => c.cardId === 'early_birder')).toBe(false);
    expect(deck1200.cards.some((c) => c.cardId === 'night_owl')).toBe(true);

    // After 12:00 PM (12:01 PM and 09:15 PM) -> night_owl only
    const deck1201 = buildSingleTimeDeck('12:01 PM');
    expect(deck1201.cards.some((c) => c.cardId === 'early_birder')).toBe(false);
    expect(deck1201.cards.some((c) => c.cardId === 'night_owl')).toBe(true);

    const deck2115 = buildSingleTimeDeck('09:15 PM');
    expect(deck2115.cards.some((c) => c.cardId === 'early_birder')).toBe(false);
    expect(deck2115.cards.some((c) => c.cardId === 'night_owl')).toBe(true);

    // Multiple checklists tied at exact same time before noon (08:30 AM) -> early_birder only
    const tiedMorningCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S94010,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,08:30 AM,Stationary',
      'S94011,Great Kiskadee,Pitangus sulphuratus,15600,3,AR-B,Parque Pereyra,L1,2025-05-12,08:30 AM,Stationary'
    ].join('\n');
    const dsTiedMorning = processCsvDataset(tiedMorningCsv, 'tied-morning.csv');
    const deckTiedMorning = buildWrappedStoryDeckV2(
      evaluateWrappedMetrics(dsTiedMorning, 2025, 2026),
      { locale: 'en' }
    );
    expect(deckTiedMorning.cards.some((c) => c.cardId === 'early_birder')).toBe(true);
    expect(deckTiedMorning.cards.some((c) => c.cardId === 'night_owl')).toBe(false);

    // Multiple checklists tied at exact same time >= 12:00 (06:00 PM) -> night_owl only
    const tiedEveningCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S94020,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-04-10,06:00 PM,Stationary',
      'S94021,Great Kiskadee,Pitangus sulphuratus,15600,3,AR-B,Parque Pereyra,L1,2025-05-12,06:00 PM,Stationary'
    ].join('\n');
    const dsTiedEvening = processCsvDataset(tiedEveningCsv, 'tied-evening.csv');
    const deckTiedEvening = buildWrappedStoryDeckV2(
      evaluateWrappedMetrics(dsTiedEvening, 2025, 2026),
      { locale: 'en' }
    );
    expect(deckTiedEvening.cards.some((c) => c.cardId === 'early_birder')).toBe(false);
    expect(deckTiedEvening.cards.some((c) => c.cardId === 'night_owl')).toBe(true);

    // Untimed checklist -> neither card shown
    const deckUntimed = buildSingleTimeDeck('');
    expect(deckUntimed.cards.some((c) => c.cardId === 'early_birder')).toBe(false);
    expect(deckUntimed.cards.some((c) => c.cardId === 'night_owl')).toBe(false);
  });

  it('omits sticker attribution footers, preserves institutional footer, redacts locationName without duplicating region/country, and renders 9:16 + 4:5 cleanly', () => {
    const dataset = processCsvDataset(COMBINED_GROUP1_AND_2_CSV, 'privacy-g2.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deck = buildWrappedStoryDeckV2(metrics, {
      locale: 'en',
      includeLocationNames: false
    });

    const early = deck.cards.find(
      (c) => c.cardId === 'early_birder'
    ) as WrappedDiurnalExtremeCard;
    const night = deck.cards.find(
      (c) => c.cardId === 'night_owl'
    ) as WrappedDiurnalExtremeCard;

    expect(early.clockLabel).toBe('05:40');
    expect(night.clockLabel).toBe('21:15');
    // Private hotspot names redacted; positive regional fallback without province duplication
    expect(early.location.hotspotName).toBe('Buenos Aires (AR-B)');
    expect(early.location.regionLine).toBe('La Plata · Argentina');
    expect(early.location.regionLine).not.toContain('Buenos Aires');

    expect(night.location.hotspotName).not.toBe('Reserva Costanera Sur');
    expect(night.location.hotspotName).toBeTruthy();
    if (night.location.regionLine) {
      expect(night.location.regionLine).not.toContain(night.location.hotspotName);
    }

    // Country-only fallback (no state/province) -> country appears once, regionLine is null
    const countryOnlyMetrics = structuredClone(metrics);
    const firstEarly = countryOnlyMetrics.diurnalRhythm.value?.earliestChecklists[0];
    if (firstEarly) {
      firstEarly.stateProvinceCode = null;
      firstEarly.county = null;
      firstEarly.countryName = 'Argentina';
    }
    const countryOnlyDeck = buildWrappedStoryDeckV2(countryOnlyMetrics, {
      locale: 'en',
      includeLocationNames: false
    });
    const countryOnlyEarly = countryOnlyDeck.cards.find(
      (c) => c.cardId === 'early_birder'
    ) as WrappedDiurnalExtremeCard;
    expect(countryOnlyEarly.location.hotspotName).toBe('Argentina');
    expect(countryOnlyEarly.location.regionLine).toBeNull();

    const earlyHtml916 = renderWrappedStoryCard(early, { format: '9:16' });
    const nightHtml45 = renderWrappedStoryCard(night, { format: '4:5' });

    expect(earlyHtml916).toContain('<footer class="wrapped-card-footer">');
    expect(earlyHtml916).toContain('noeliachalfoun.com/ebirdwrapped');
    expect(earlyHtml916).not.toContain('Huashu');
    expect(nightHtml45).toContain('data-canonical-canvas="360x450"');
    expect(nightHtml45).toContain('data-canonical-format="4:5"');
    expect(nightHtml45).toContain('<svg class="wrapped-diurnal-icon"');

    // Zero ISO dates or Submission IDs leaked in deck DTO
    const serialized = JSON.stringify(deck);
    expect(serialized).not.toMatch(/\bS9100\d\b/);
    expect(serialized).not.toMatch(/\b202[45]-\d{2}-\d{2}\b/);
  });

  it('scales unbroken_momentum hero typography for 1, 2, and 3-digit streaks and handles incomplete date ranges', () => {
    const dataset = processCsvDataset(COMBINED_GROUP1_AND_2_CSV, 'streak-scale.csv');
    const baseMetrics = evaluateWrappedMetrics(dataset, 2025, 2026);

    const buildStreakCard = (
      days: number,
      omitRange = false
    ): WrappedBigStatCard => {
      const m = structuredClone(baseMetrics);
      if (m.activeDaysAndStreak.value) {
        m.activeDaysAndStreak.value.longestStreakDays = days;
        if (omitRange) {
          m.activeDaysAndStreak.value.longestStreakStartMonth = null;
          m.activeDaysAndStreak.value.longestStreakStartDayOfMonth = null;
          m.activeDaysAndStreak.value.longestStreakEndMonth = null;
          m.activeDaysAndStreak.value.longestStreakEndDayOfMonth = null;
        }
      }
      const deck = buildWrappedStoryDeckV2(m, { locale: 'en' });
      return deck.cards.find(
        (c) => c.cardId === 'unbroken_momentum'
      ) as WrappedBigStatCard;
    };

    // 1-digit streak (2 days) -> xxl
    const oneDigit = buildStreakCard(2);
    expect(oneDigit.heroValue).toBe('2');
    expect(oneDigit.heroScale).toBe('xxl');
    expect(renderWrappedStoryCard(oneDigit, { format: '9:16' })).toContain(
      'wrapped-hero-number--xxl'
    );

    // 2-digit streak (42 days) -> xxl (not unnecessarily shrunk)
    const twoDigits = buildStreakCard(42);
    expect(twoDigits.heroValue).toBe('42');
    expect(twoDigits.heroScale).toBe('xxl');
    expect(renderWrappedStoryCard(twoDigits, { format: '4:5' })).toContain(
      'wrapped-hero-number--xxl'
    );

    // 3-digit streak (120 and 365 days) -> default hero scale to avoid overflow in 9:16 & 4:5
    const threeDigits = buildStreakCard(365);
    expect(threeDigits.heroValue).toBe('365');
    expect(threeDigits.heroScale).toBe('default');
    const html916 = renderWrappedStoryCard(threeDigits, { format: '9:16' });
    const html45 = renderWrappedStoryCard(threeDigits, { format: '4:5' });
    expect(html916).toContain('class="wrapped-hero-number"');
    expect(html916).not.toContain('wrapped-hero-number--xxl');
    expect(html45).toContain('class="wrapped-hero-number"');
    expect(html45).not.toContain('wrapped-hero-number--xxl');

    // Incomplete date range -> context omitted cleanly
    const incompleteRange = buildStreakCard(7, true);
    expect(incompleteRange.heroValue).toBe('7');
    expect(incompleteRange.context).toBeUndefined();
    expect(renderWrappedStoryCard(incompleteRange)).not.toContain(
      'wrapped-context-date'
    );
  });

  it('handles 3-month ties in EN and ES-419, long single month names, and empty-month bars', () => {
    const threeWayTieCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S95001,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-03-05,07:00 AM,Stationary',
      'S95002,Great Kiskadee,Pitangus sulphuratus,15600,3,AR-B,Parque Pereyra,L1,2025-07-10,07:00 AM,Stationary',
      'S95003,Chalk-browed Mockingbird,Mimus saturninus,23100,1,AR-B,Parque Pereyra,L1,2025-11-15,07:00 AM,Stationary'
    ].join('\n');

    const dsTie = processCsvDataset(threeWayTieCsv, 'three-way-tie.csv');
    const metricsTie = evaluateWrappedMetrics(dsTie, 2025, 2026);

    const deckEn = buildWrappedStoryDeckV2(metricsTie, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metricsTie, { locale: 'es-419' });

    const activeEn = deckEn.cards.find(
      (c) => c.cardId === 'most_active_month'
    ) as WrappedMonthlyChartCard;
    const activeEs = deckEs.cards.find(
      (c) => c.cardId === 'most_active_month'
    ) as WrappedMonthlyChartCard;

    expect(activeEn.isTiedLeader).toBe(true);
    expect(activeEn.peakLabel).toBe('March, July & November');
    expect(activeEs.isTiedLeader).toBe(true);
    expect(activeEs.peakLabel).toBe('Marzo, Julio y Noviembre');
    expect(activeEn.bars.filter((b) => b.isPeak)).toHaveLength(3);

    const emptyBars = activeEn.bars.filter((b) => b.primaryValue === 0);
    expect(emptyBars).toHaveLength(9);
    for (const bar of emptyBars) {
      expect(bar.heightPct).toBe(6);
      expect(bar.isPeak).toBe(false);
    }

    const tieHtml = renderWrappedStoryCard(activeEs, { format: '4:5' });
    expect(tieHtml).toContain('wrapped-chart-peak--compact');
    expect(tieHtml.match(/wrapped-chart-bar-fill is-peak/g)).toHaveLength(3);

    // Long single month name (September / Septiembre)
    const longMonthCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S95010,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Parque Pereyra,L1,2025-09-05,07:00 AM,Stationary',
      'S95011,Great Kiskadee,Pitangus sulphuratus,15600,3,AR-B,Parque Pereyra,L1,2025-09-10,08:00 AM,Stationary'
    ].join('\n');
    const dsLong = processCsvDataset(longMonthCsv, 'long-month.csv');
    const metricsLong = evaluateWrappedMetrics(dsLong, 2025, 2026);
    const activeLongEs = buildWrappedStoryDeckV2(metricsLong, {
      locale: 'es-419'
    }).cards.find((c) => c.cardId === 'most_active_month') as WrappedMonthlyChartCard;

    expect(activeLongEs.isTiedLeader).toBe(false);
    expect(activeLongEs.peakLabel).toBe('Septiembre');
    const longHtml = renderWrappedStoryCard(activeLongEs, { format: '9:16' });
    expect(longHtml).toContain('Septiembre');
    expect(longHtml.match(/wrapped-chart-bar-fill is-peak/g)).toHaveLength(1);
  });

  it('handles diurnal checklists with unquantified (X-only) species, missing topSpecies, and missing bird stickers', () => {
    // Checklist with only X counts and a species with no sticker match in the manifest
    const unquantifiedCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol',
      'S96001,Mystery Finch,Zzzunknownus fictionalis,99999,X,AR-B,Parque Pereyra,L1,2025-04-10,06:15 AM,Stationary'
    ].join('\n');
    const dsUnq = processCsvDataset(unquantifiedCsv, 'x-only.csv');
    const metricsUnq = evaluateWrappedMetrics(dsUnq, 2025, 2026);
    const deckUnq = buildWrappedStoryDeckV2(metricsUnq, { locale: 'en' });

    const earlyUnq = deckUnq.cards.find(
      (c) => c.cardId === 'early_birder'
    ) as WrappedDiurnalExtremeCard;
    expect(earlyUnq).toBeDefined();
    expect(earlyUnq.summaryLine).toContain('presence-only');
    expect(earlyUnq.spotlight?.sticker?.matchLevel).toBe('unmatched');
    expect(earlyUnq.spotlight?.sticker?.imageUrl).toBeNull();

    const htmlNoSticker = renderWrappedStoryCard(earlyUnq, { format: '9:16' });
    expect(htmlNoSticker).not.toContain('wrapped-sticker-img');

    // Explicit absence of topSpeciesByIndividuals -> spotlight omitted cleanly
    const noTopSpeciesMetrics = structuredClone(metricsUnq);
    const firstRecord =
      noTopSpeciesMetrics.diurnalRhythm.value?.earliestChecklists[0];
    if (firstRecord) {
      firstRecord.topSpeciesByIndividuals = null;
      firstRecord.tiedTopSpeciesByIndividuals = [];
    }
    const deckNoSpot = buildWrappedStoryDeckV2(noTopSpeciesMetrics, {
      locale: 'en'
    });
    const earlyNoSpot = deckNoSpot.cards.find(
      (c) => c.cardId === 'early_birder'
    ) as WrappedDiurnalExtremeCard;
    expect(earlyNoSpot.spotlight).toBeUndefined();
    const htmlNoSpot = renderWrappedStoryCard(earlyNoSpot, { format: '4:5' });
    expect(htmlNoSpot).not.toContain('wrapped-diurnal-spotlight');
  });

  it('restores original POC editorial copy and structure for early_birder (#19) and night_owl (#20)', () => {
    const dataset = processCsvDataset(COMBINED_GROUP1_AND_2_CSV, 'poc-diurnal.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    const earlyEn = deckEn.cards.find(
      (c) => c.cardId === 'early_birder'
    ) as WrappedDiurnalExtremeCard;
    const nightEn = deckEn.cards.find(
      (c) => c.cardId === 'night_owl'
    ) as WrappedDiurnalExtremeCard;

    expect(earlyEn.eyebrow).toBeNull();
    expect(earlyEn.title).toBe('Early Birder');
    expect(earlyEn.timeHeading).toBe('Earliest Checklist Start · January 10');
    expect(earlyEn.spotlight?.badgeLabel).toBe('MOST NUMEROUS SPECIES');
    expect(earlyEn.location.badgeLabel).toBe('Location');

    expect(nightEn.eyebrow).toBeNull();
    expect(nightEn.title).toBe('Night Owl');
    expect(nightEn.timeHeading).toBe('Latest Checklist Start · January 12');
    expect(nightEn.spotlight?.badgeLabel).toBe('MOST NUMEROUS SPECIES');
    expect(nightEn.location.badgeLabel).toBe('Location');

    const earlyHtml = renderWrappedStoryCard(earlyEn, { format: '9:16' });
    const nightHtml = renderWrappedStoryCard(nightEn, { format: '4:5' });

    expect(earlyHtml).not.toContain('FIRST LIGHT IN THE FIELD');
    expect(nightHtml).not.toContain('AFTER DARK IN THE FIELD');
    expect(earlyHtml).toContain('wrapped-diurnal-header');
    expect(earlyHtml).toContain('wrapped-diurnal-time-block');
    expect(earlyHtml).toContain('wrapped-diurnal-species-count-label');
    expect(nightHtml).toContain('wrapped-diurnal-header');
    expect(nightHtml).toContain('wrapped-diurnal-time-block');
    expect(nightHtml).toContain('wrapped-diurnal-location');

    const earlyEs = deckEs.cards.find(
      (c) => c.cardId === 'early_birder'
    ) as WrappedDiurnalExtremeCard;
    const nightEs = deckEs.cards.find(
      (c) => c.cardId === 'night_owl'
    ) as WrappedDiurnalExtremeCard;
    expect(earlyEs.eyebrow).toBeNull();
    expect(earlyEs.title).toBe('A Primera Hora');
    expect(nightEs.eyebrow).toBeNull();
    expect(nightEs.title).toBe('Pajareo Nocturno');
  });

  it('renders both descriptive metrics below the bar chart for most_active_month (#17) and peak_discovery_month (#18) in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(COMBINED_GROUP1_AND_2_CSV, 'chart-order.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    for (const deck of [deckEn, deckEs]) {
      for (const cardId of ['most_active_month', 'peak_discovery_month'] as const) {
        const card = deck.cards.find(
          (c) => c.cardId === cardId
        ) as WrappedMonthlyChartCard;
        expect(card).toBeDefined();

        for (const format of ['9:16', '4:5'] as const) {
          const html = renderWrappedStoryCard(card, { format });
          const idxTitle = html.indexOf('wrapped-chart-title');
          const idxPeak = html.indexOf('wrapped-chart-peak');
          const idxBars = html.indexOf('wrapped-chart-bars');
          const idxMetrics = html.indexOf('wrapped-chart-metrics');
          const idxUnit = html.indexOf('wrapped-chart-unit');
          const idxSupporting = html.indexOf('wrapped-chart-supporting');
          const idxFooter = html.indexOf('wrapped-card-footer');

          expect(idxTitle).toBeGreaterThan(-1);
          expect(idxPeak).toBeGreaterThan(idxTitle);
          expect(idxBars).toBeGreaterThan(idxPeak);
          expect(idxMetrics).toBeGreaterThan(idxBars);
          expect(idxUnit).toBeGreaterThan(idxMetrics);
          expect(idxSupporting).toBeGreaterThan(idxUnit);
          expect(idxFooter).toBeGreaterThan(idxSupporting);
        }
      }
    }
  });

  it('omits the LOCATION section label inside wrapped-diurnal-location for early_birder (#19) and night_owl (#20) in 9:16 and 4:5', () => {
    const dataset = processCsvDataset(COMBINED_GROUP1_AND_2_CSV, 'diurnal-loc.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2026);
    const deckEn = buildWrappedStoryDeckV2(metrics, { locale: 'en' });
    const deckEs = buildWrappedStoryDeckV2(metrics, { locale: 'es-419' });

    for (const deck of [deckEn, deckEs]) {
      for (const cardId of ['early_birder', 'night_owl'] as const) {
        const card = deck.cards.find(
          (c) => c.cardId === cardId
        ) as WrappedDiurnalExtremeCard;
        expect(card).toBeDefined();

        for (const format of ['9:16', '4:5'] as const) {
          const html = renderWrappedStoryCard(card, { format });
          const locMatch = html.match(
            /<div class="wrapped-diurnal-location">([\s\S]*?)<\/div>/
          );
          expect(locMatch).not.toBeNull();
          const locInner = locMatch?.[1] ?? '';
          expect(locInner).not.toContain('wrapped-diurnal-section-label');
          expect(locInner.startsWith('<p class="wrapped-diurnal-hotspot">')).toBe(true);
          expect(locInner).toContain('wrapped-diurnal-region');
        }
      }
    }
  });
});
