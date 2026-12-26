import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  setHuashuTraitsCatalog,
  type HuashuTraitsPayload
} from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { getNaturalMotifSvg } from '../../src/modules/09-story-selector/naturalMotifs';
import {
  buildWrappedStoryDeck,
  CANONICAL_STORY_ORDER,
  MONTH_FULL_NAMES
} from '../../src/modules/09-story-selector/storySelector';
import { renderStoryCardBody } from '../../src/modules/10-story-player/storyPlayer';
import {
  formatIsoRegionDisplay,
  getCountryFlagEmoji,
  renderWorldMapSvg
} from '../../src/modules/10-story-player/worldMapSvg';
import {
  getStickerCatalogStats,
  resolveBirdSticker
} from '../../src/modules/12-sticker-resolver/stickerResolver';
import { processCsvDataset } from '../../src/modules/pipeline';

const REPO_ROOT = resolve(__dirname, '../..');
const enFixturePath = resolve(__dirname, '../fixtures/synthetic-export-en.csv');
const syntheticEnCsvText = readFileSync(enFixturePath, 'utf-8');

describe('Consolidated 19-Card Story Selector, Huashu Bird Sticker Resolver & Geographic Helpers (Modules 09, 10 & 12)', () => {
  it('resolves Huashu Bird Sticker (.webp) species assets by scientific name, taxonomic crosswalk synonym, and eBird code without substituting generic family silhouettes', () => {
    const stats = getStickerCatalogStats();
    expect(stats.catalogedSpeciesCount).toBeGreaterThanOrEqual(600);
    expect(stats.crosswalkSynonymsCount).toBeGreaterThanOrEqual(2);
    expect(stats.attributionText).toContain('huashu-bird-sticker');
    expect(stats.attributionText).toContain('CC BY 4.0');

    // 1. Exact scientific name match (Hornero -> Furnarius rufus)
    const exactMatch = resolveBirdSticker(
      'Furnarius rufus',
      'Rufous Hornero',
      'Furnariidae (Ovenbirds and Woodcreepers)'
    );
    expect(exactMatch.matchLevel).toBe('species');
    expect(exactMatch.resolvedVia).toBe('scientific_name');
    expect(exactMatch.isExactSpeciesMatch).toBe(true);
    expect(exactMatch.ebirdCode).toBe('rufhor2');
    expect(exactMatch.assetPath).toBe(
      'stickers/Passeriformes/Furnariidae/Furnarius_rufus.webp'
    );
    expect(exactMatch.imageUrl).toBe(
      '/stickers/Passeriformes/Furnariidae/Furnarius_rufus.webp'
    );
    expect(
      existsSync(resolve(REPO_ROOT, 'public', exactMatch.assetPath))
    ).toBe(true);

    // 2. Taxonomic crosswalk match (eBird/Clements Porphyrio poliocephalus -> AviList Porphyrio porphyrio)
    const crosswalkMatch = resolveBirdSticker(
      'Porphyrio poliocephalus',
      'Gray-headed Swamphen',
      'Rallidae (Rails, Gallinules, and Coots)'
    );
    expect(crosswalkMatch.matchLevel).toBe('species');
    expect(crosswalkMatch.resolvedVia).toBe('crosswalk_synonym');
    expect(crosswalkMatch.resolvedScientificName).toBe('Porphyrio porphyrio');
    expect(crosswalkMatch.assetPath).toBe(
      'stickers/Gruiformes/Rallidae/Porphyrio_porphyrio.webp'
    );

    // 3. Taxonomic crosswalk match (eBird/Clements Oressochen jubatus -> AviList Neochen jubata)
    const gooseCrosswalk = resolveBirdSticker(
      'Oressochen jubatus',
      'Orinoco Goose',
      'Anatidae (Ducks, Geese, and Waterfowl)'
    );
    expect(gooseCrosswalk.matchLevel).toBe('species');
    expect(gooseCrosswalk.resolvedVia).toBe('crosswalk_synonym');
    expect(gooseCrosswalk.resolvedScientificName).toBe('Neochen jubata');
    expect(gooseCrosswalk.assetPath).toBe(
      'stickers/Anseriformes/Anatidae/Neochen_jubata.webp'
    );

    // 4. Unmatched species: never substitutes a generic family silhouette or synthetic SVG
    const unmatched = resolveBirdSticker(
      'Unknownus fictitius',
      'Fictional Bird',
      'Accipitridae (Hawks, Eagles, and Kites)'
    );
    expect(unmatched.matchLevel).toBe('unmatched');
    expect(unmatched.resolvedVia).toBe('unmatched');
    expect(unmatched.isExactSpeciesMatch).toBe(false);
    expect(unmatched.imageUrl).toBeNull();
    expect(unmatched.svgMarkup).toBe('');
  });

  it('builds the consolidated 19-card story deck with prominent targetYear, full English month names, preserved real locality names by default, and Huashu species stickers', () => {
    const traitsPayload = JSON.parse(
      readFileSync(resolve(REPO_ROOT, 'public/data/huashu-traits.json'), 'utf-8')
    ) as HuashuTraitsPayload;
    setHuashuTraitsCatalog(traitsPayload);

    const dataset = processCsvDataset(
      syntheticEnCsvText,
      'synthetic-export-en.csv'
    );
    const metrics2025 = evaluateWrappedMetrics(dataset, 2025, 2025);

    const deck = buildWrappedStoryDeck(metrics2025);
    expect(deck.targetYear).toBe(2025);
    // Rule 1.3: Locality names preserved by default
    expect(deck.includeLocationNames).toBe(true);
    expect(deck.cards.length).toBeGreaterThanOrEqual(12);

    const cardIds = deck.cards.map((c) => c.cardId);
    expect(cardIds).toContain('time_well_spent');
    expect(cardIds).toContain('unbroken_momentum');
    expect(cardIds).toContain('hours_and_trails');
    expect(cardIds).toContain('your_year_in_feathers');
    expect(cardIds).toContain('every_bird_counted');
    expect(cardIds).toContain('top_three_frequent');
    expect(cardIds).toContain('biggest_flock');
    expect(cardIds).not.toContain('where_biggest_flock');
    expect(cardIds).toContain('family_diversity');
    // Synthetic 2025 fixture only has medium-weight sedentary LC insectivores/omnivores (<1kg, >10g) -> omitted cleanly
    expect(cardIds).not.toContain('ecological_insights');
    expect(cardIds).toContain('first_and_final_lifer');
    expect(cardIds).toContain('peak_discovery_month');
    expect(cardIds).toContain('where_you_looked_up');
    expect(cardIds).toContain('favorite_patch');
    expect(cardIds).toContain('richest_hotspot');
    expect(cardIds).toContain('most_active_month');
    expect(cardIds).toContain('early_birder');
    expect(cardIds).toContain('night_owl');
    expect(cardIds).toContain('birding_personality');

    for (const card of deck.cards) {
      // Rule 1.1: targetYear integrated on every card
      expect(card.targetYear).toBe(2025);
      expect(card.backgroundHex).toBe('#174B3A');
      expect(card.motifSvgMarkup).toBe(getNaturalMotifSvg(card.motifId));
      expect(card.totalSteps).toBe(deck.cards.length);
    }

    // Card 1: Time Well Spent Outside shows Checklists Submitted once (in pills only)
    const timeWellSpent = deck.cards.find(
      (c) => c.cardId === 'time_well_spent'
    )!;
    expect(timeWellSpent.heroStat.value).toBe('3 / 365');
    expect(timeWellSpent.heroStat.supportingLine).toBe('');
    expect(
      timeWellSpent.supportingPills.map((p) => p.label)
    ).toEqual([
      'Checklists Submitted',
      'Distinct Species',
      'Individuals Counted'
    ]);

    // Card 3: Hours & Trails features Total Time & Total Distance hero metrics without Timed/Distance Lists
    const hoursAndTrails = deck.cards.find(
      (c) => c.cardId === 'hours_and_trails'
    )!;
    expect(hoursAndTrails.secondaryHeroStat?.value).toMatch(/^\d+\.\d km$/);
    expect(hoursAndTrails.supportingPills).toHaveLength(0);
    expect(hoursAndTrails.spotlightPair?.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(hoursAndTrails)).not.toMatch(/timed lists|distance lists/i);

    // Card 1: Your Year in Feathers renders 5-row 7-milestone journey with real dates & 3 species stickers
    const yearInFeathers = deck.cards.find(
      (c) => c.cardId === 'your_year_in_feathers'
    )!;
    expect(yearInFeathers.heroStat.unitLabel).toBe('Distinct Species');
    expect(yearInFeathers.heroStat.supportingLine).toBe('');
    expect(
      yearInFeathers.supportingPills.map((p) => p.label)
    ).toEqual(['Active Days', 'Species / Active Day', 'Lifers']);
    expect(yearInFeathers.supportingPills[1]?.value).toMatch(/^\d+\.\d{2}$/);
    expect(yearInFeathers.spotlightPair?.map((s) => s.badge)).toEqual([
      'The Beginning',
      'Most Numerous Species',
      'The Final Chapter'
    ]);
    expect(yearInFeathers.spotlightPair?.[0]?.title).toBe('Great Kiskadee');
    expect(yearInFeathers.spotlightPair?.[0]?.metricValue).toBe('March 15');
    expect(yearInFeathers.spotlightPair?.[1]?.title).toBe('Plush-crested Jay');
    expect(yearInFeathers.spotlightPair?.[2]?.title).toBe('Plush-crested Jay');
    expect(yearInFeathers.spotlightPair?.[2]?.metricValue).toBe('April 21');

    // Card 5: Every Bird Counted has zero X-record disclaimers & features Most Seen Species sticker
    const everyBirdCounted = deck.cards.find(
      (c) => c.cardId === 'every_bird_counted'
    )!;
    expect(everyBirdCounted.sticker?.matchLevel).toBe('species');
    expect(everyBirdCounted.heroStat.supportingLine).toBe('');
    expect(everyBirdCounted.spotlightPair?.[0]?.title).toBe('Plush-crested Jay');
    expect(JSON.stringify(everyBirdCounted)).not.toMatch(
      /presence-only|present \(x\)|"X"|\bX records\b/i
    );

    // Card 6: Top 3 Most Frequently Encountered includes stickers for all 3 ranked species and preserves ties
    const topThreeCard = deck.cards.find(
      (c) => c.cardId === 'top_three_frequent'
    )!;
    expect(topThreeCard.rankedList).toHaveLength(3);
    for (const entry of topThreeCard.rankedList!) {
      expect(entry.sticker?.matchLevel).toBe('species');
      expect(entry.sticker?.assetPath.endsWith('.webp')).toBe(true);
      expect(entry.rank).toBe(1); // All 3 tied at 1 checklist in synthetic-export-en.csv 2025
    }

    // Card 9: Family Diversity shows recorded family count hero and has NO generic family silhouette sticker
    const familyCard = deck.cards.find(
      (c) => c.cardId === 'family_diversity'
    )!;
    expect(familyCard.heroStat.value).toMatch(/^\d+ (family|families)$/);
    expect(familyCard.sticker).toBeUndefined();
    expect(familyCard.supportingPills).toHaveLength(0);

    // Cards 12 & 13: Favorite Patch (1 deterministic species) and Richest Birding Hotspot (top 3 species) preserve real location names
    const favPatch = deck.cards.find((c) => c.cardId === 'favorite_patch')!;
    const richHotspot = deck.cards.find((c) => c.cardId === 'richest_hotspot')!;
    expect(favPatch.locationShowcase?.hotspotName).toBe('Bosques de Palermo');
    expect(richHotspot.locationShowcase?.hotspotName).toBe('Bosques de Palermo');
    expect(favPatch.spotlightPair).toHaveLength(1);
    expect(richHotspot.spotlightPair?.length).toBeGreaterThanOrEqual(1);
    expect(favPatch.sticker?.matchLevel).toBe('species');
    expect(richHotspot.sticker?.matchLevel).toBe('species');

    // Rule 1.2: Monthly charts use full month names (January .. December)
    const activeMonthCard = deck.cards.find(
      (c) => c.cardId === 'most_active_month'
    )!;
    expect(
      activeMonthCard.monthlyChart?.bars.map((b) => b.monthFullName)
    ).toEqual(MONTH_FULL_NAMES);

    // Privacy guardrails: no Submission IDs or raw YYYY-MM-DD dates in serialized deck
    const serializedDeck = JSON.stringify(deck);
    expect(serializedDeck).not.toMatch(/\b\d{4}-\d{2}-\d{2}\b/);
    expect(serializedDeck).not.toMatch(/\bS100[1-4]\b/);
  });

  it('renders a two-tier Country Heatmap SVG (visited vs Top 3 by species) and formats ISO region codes', () => {
    const svg = renderWorldMapSvg(['AR', 'DO', 'US', 'BR'], ['AR', 'BR', 'US']);
    expect(svg).toContain('fill="#E8B85B"');
    expect(svg).toContain('fill-opacity="0.96"');
    expect(svg).toContain('fill-opacity="0.42"');
    expect(svg).toContain('data-visited-pin="AR" data-top-pin="true"');
    expect(svg).toContain('data-country-code="DO"');
    expect(svg).toContain('data-visited-pin="DO" data-top-pin="false"');
    expect(getCountryFlagEmoji('AR')).toBe('🇦🇷');
    expect(formatIsoRegionDisplay('DO-10')).toBe('Independencia (DO-10)');
    expect(formatIsoRegionDisplay('AR-C')).toBe(
      'Ciudad Autónoma de Buenos Aires (AR-C)'
    );
  });

  it('ranks Card 12 Top 3 countries by species observed rather than checklist volume', () => {
    const dataset = processCsvDataset(
      [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers',
        // Argentina: 5 checklists, 1 species
        'S2001,Rufous Hornero,Furnarius rufus,1,1,AR-C,,L1,Palermo,-34.57,-58.41,2025-02-01,08:00,Stationary,15,1,,,,,,',
        'S2002,Rufous Hornero,Furnarius rufus,1,1,AR-C,,L1,Palermo,-34.57,-58.41,2025-02-02,08:00,Stationary,15,1,,,,,,',
        'S2003,Rufous Hornero,Furnarius rufus,1,1,AR-C,,L1,Palermo,-34.57,-58.41,2025-02-03,08:00,Stationary,15,1,,,,,,',
        'S2004,Rufous Hornero,Furnarius rufus,1,1,AR-C,,L1,Palermo,-34.57,-58.41,2025-02-04,08:00,Stationary,15,1,,,,,,',
        'S2005,Rufous Hornero,Furnarius rufus,1,1,AR-C,,L1,Palermo,-34.57,-58.41,2025-02-05,08:00,Stationary,15,1,,,,,,',
        // Brazil: 1 checklist, 3 species -> must outrank Argentina!
        'S2006,Great Kiskadee,Pitangus sulphuratus,2,2,BR-SP,,L2,Parque,-23.5,-46.6,2025-03-01,08:00,Traveling,30,1,1.5,,,,',
        'S2006,Blue-gray Tanager,Thraupis episcopus,3,1,BR-SP,,L2,Parque,-23.5,-46.6,2025-03-01,08:00,Traveling,30,1,1.5,,,,',
        'S2006,Sayaca Tanager,Thraupis sayaca,4,1,BR-SP,,L2,Parque,-23.5,-46.6,2025-03-01,08:00,Traveling,30,1,1.5,,,,'
      ].join('\n'),
      'species-country-ranking.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025);
    const deck = buildWrappedStoryDeck(metrics);
    const worldCard = deck.cards.find((c) => c.cardId === 'where_you_looked_up')!;

    expect(worldCard.rankedList?.[0]).toMatchObject({
      primaryLabel: 'Brazil',
      secondaryLabel: '1 checklist',
      metricBadge: '3 species'
    });
    expect(worldCard.rankedList?.[1]).toMatchObject({
      primaryLabel: 'Argentina',
      secondaryLabel: '5 checklists',
      metricBadge: '1 species'
    });
    expect(worldCard.topCountryCodes).toEqual(['BR', 'AR']);
  });

  it('renders unboxed prominent Huashu stickers, clean Card 3 effort layout, Card 5 without X disclaimers, and Card 12 heatmap legend in HTML', () => {
    const dataset = processCsvDataset(
      syntheticEnCsvText,
      'synthetic-export-en.csv'
    );
    const metrics2025 = evaluateWrappedMetrics(dataset, 2025, 2025);
    const deck = buildWrappedStoryDeck(metrics2025);

    deck.cards.forEach((card, index) => {
      const html = renderStoryCardBody(card);
      expect(card.stepNumber).toBe(index + 1);
      expect(html).toContain('story-card-frame');
      expect(html).toContain('eBird Wrapped');
      expect(html).not.toContain('where_biggest_flock');
      expect(html).not.toContain('Core Story');
      expect(html).not.toContain(`${index + 1} / ${deck.cards.length}`);

      // Stickers must stay unboxed and free-floating over the canvas
      expect(html).not.toContain('rounded-2xl bg-[#202B27]/85 border border-[#E8B85B]/50');
      if (card.sticker?.imageUrl) {
        expect(html).toContain('.webp');
        expect(html).toContain('story-sticker-float');
      }
    });

    const card3Html = renderStoryCardBody(
      deck.cards.find((c) => c.cardId === 'hours_and_trails')!
    );
    expect(card3Html).toContain('Total Birding Time');
    expect(card3Html).toContain('Total Distance Traveled');
    expect(card3Html).not.toMatch(/timed lists|distance lists/i);

    const card5Html = renderStoryCardBody(
      deck.cards.find((c) => c.cardId === 'every_bird_counted')!
    );
    expect(card5Html).toContain('story-sticker-float');
    expect(card5Html).not.toMatch(/presence-only|present \(x\)|"X"|\bX records\b/i);

    const card12Html = renderStoryCardBody(
      deck.cards.find((c) => c.cardId === 'where_you_looked_up')!
    );
    expect(card12Html).toContain('Top 3 by species');
    expect(card12Html).toContain('Sightings');
    expect(card12Html).toContain('No sightings');
  });

  it('computes Favorite Patch Total Visits from distinct visit days independently from Checklists count', () => {
    const dataset = processCsvDataset(
      [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers',
        // 5 checklists across 2 distinct visit dates at Patch Alpha
        'S3001,Rufous Hornero,Furnarius rufus,1,2,AR-C,,L1,Patch Alpha,-34.57,-58.41,2025-04-10,07:00,Stationary,20,1,,,,,,',
        'S3002,Rufous Hornero,Furnarius rufus,1,1,AR-C,,L1,Patch Alpha,-34.57,-58.41,2025-04-10,09:00,Stationary,20,1,,,,,,',
        'S3003,Great Kiskadee,Pitangus sulphuratus,2,3,AR-C,,L1,Patch Alpha,-34.57,-58.41,2025-04-10,11:00,Stationary,20,1,,,,,,',
        'S3004,Rufous Hornero,Furnarius rufus,1,4,AR-C,,L1,Patch Alpha,-34.57,-58.41,2025-05-02,07:30,Traveling,30,1,1.2,,,,',
        'S3005,Rufous Hornero,Furnarius rufus,1,2,AR-C,,L1,Patch Alpha,-34.57,-58.41,2025-05-02,16:00,Stationary,15,1,,,,,,'
      ].join('\n'),
      'visits-vs-checklists.csv'
    );
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025);
    const deck = buildWrappedStoryDeck(metrics);
    const favPatch = deck.cards.find((c) => c.cardId === 'favorite_patch')!;

    expect(favPatch.heroStat.unitLabel).toBe('2 Visits in 2025');
    expect(favPatch.locationShowcase?.primaryBadgeLabel).toBe('Total Visits');
    expect(favPatch.locationShowcase?.primaryBadgeValue).toBe('2 visits');
    expect(favPatch.locationShowcase?.secondaryBadgeLabel).toBe('Checklists');
    expect(favPatch.locationShowcase?.secondaryBadgeValue).toBe('5 checklists');
    expect(favPatch.spotlightPair?.[0]?.badge).toBe('MOST RECORDED SPECIES');
  });

  it('orders the 20-card story deck according to the canonical sticker-alternating narrative progression without omissions or duplicates', () => {
    expect(CANONICAL_STORY_ORDER).toEqual([
      'your_year_in_feathers',
      'time_well_spent',
      'every_bird_counted',
      'unbroken_momentum',
      'top_three_frequent',
      'hours_and_trails',
      'biggest_flock',
      'family_diversity',
      'ecological_insights',
      'peak_discovery_month',
      'first_and_final_lifer',
      'where_you_looked_up',
      'favorite_patch',
      'most_active_month',
      'richest_hotspot',
      'most_productive_day',
      'peak_species_day',
      'early_birder',
      'night_owl',
      'birding_personality'
    ]);
    expect(new Set(CANONICAL_STORY_ORDER).size).toBe(20);

    const dataset = processCsvDataset(
      syntheticEnCsvText,
      'synthetic-export-en.csv'
    );
    const metrics2025 = evaluateWrappedMetrics(dataset, 2025, 2025);
    const deck = buildWrappedStoryDeck(metrics2025);

    const deckOrderIndices = deck.cards.map((c) =>
      CANONICAL_STORY_ORDER.indexOf(c.cardId)
    );
    expect(deckOrderIndices.every((idx) => idx >= 0)).toBe(true);
    for (let i = 1; i < deckOrderIndices.length; i += 1) {
      expect(deckOrderIndices[i]).toBeGreaterThan(deckOrderIndices[i - 1]!);
    }
    expect(deck.cards[0]?.cardId).toBe('your_year_in_feathers');
    expect(deck.cards[deck.cards.length - 1]?.cardId).toBe(
      'birding_personality'
    );
    const earlyIdx = deck.cards.findIndex((c) => c.cardId === 'early_birder');
    const nightIdx = deck.cards.findIndex((c) => c.cardId === 'night_owl');
    expect(earlyIdx).toBeGreaterThan(-1);
    expect(nightIdx).toBe(earlyIdx + 1);
  });

  it('builds a fully localized Spanish (Latin America) story deck when locale is "es-419"', () => {
    const dataset = processCsvDataset(
      syntheticEnCsvText,
      'synthetic-export-en.csv'
    );
    const metrics2025 = evaluateWrappedMetrics(dataset, 2025, 2025);
    const esDeck = buildWrappedStoryDeck(metrics2025, { locale: 'es-419' });
    const enDeck = buildWrappedStoryDeck(metrics2025, { locale: 'en' });

    // Deck size, order and card IDs are identical
    expect(esDeck.cards.length).toBe(enDeck.cards.length);
    expect(esDeck.cards.map((c) => c.cardId)).toEqual(enDeck.cards.map((c) => c.cardId));

    // Card 1: your_year_in_feathers
    const c1 = esDeck.cards.find((c) => c.cardId === 'your_year_in_feathers')!;
    expect(c1.eyebrow).toBe('COLECCIÓN DE ESPECIES');
    expect(c1.title).toBe('Tu Año entre Plumas');
    expect(c1.heroStat.unitLabel).toBe('Especies Distintas');
    expect(c1.supportingPills.map((p) => p.label)).toEqual([
      'Días Activos',
      'Especies / Día Activo',
      'Lifers'
    ]);
    expect(c1.spotlightPair?.[0]?.badge).toBe('El Comienzo');
    expect(c1.spotlightPair?.[1]?.badge).toBe('Especie Más Numerosa');
    expect(c1.spotlightPair?.[2]?.badge).toBe('El Capítulo Final');

    // Card 2: time_well_spent
    const c2 = esDeck.cards.find((c) => c.cardId === 'time_well_spent')!;
    expect(c2.eyebrow).toBe('DÍAS EN EL CAMPO');
    expect(c2.title).toBe('Tiempo al Aire Libre');
    expect(c2.heroStat.unitLabel).toContain('Días Activos de Pajareo');
    expect(c2.supportingPills.map((p) => p.label)).toEqual([
      'Listas Enviadas',
      'Especies Distintas',
      'Individuos Contados'
    ]);

    // Card 3: unbroken_momentum
    const c3 = esDeck.cards.find((c) => c.cardId === 'unbroken_momentum');
    if (c3) {
      expect(c3.eyebrow).toBe('RACHA DE DEDICACIÓN');
      expect(c3.title).toBe('Racha Imparable');
      expect(c3.heroStat.unitLabel).toBe('Racha Consecutiva Más Larga');
      expect(c3.heroStat.value).toContain('días');
    }

    // Card 4: every_bird_counted
    const c4 = esDeck.cards.find((c) => c.cardId === 'every_bird_counted');
    if (c4) {
      expect(c4.eyebrow).toBe('EL GRAN CONTEO Y ESPECIE MÁS OBSERVADA');
      expect(c4.title).toBe('Todas las Aves Cuentan');
      expect(c4.heroStat.unitLabel).toBe('Individuos Contados');
    }

    // Card 6: top_three_frequent
    const c6 = esDeck.cards.find((c) => c.cardId === 'top_three_frequent');
    if (c6) {
      expect(c6.eyebrow).toBe('COMPAÑERAS MÁS FRECUENTES');
      expect(c6.title).toBe('Las 3 Especies Más Observadas');
      expect(c6.heroStat.unitLabel).toContain('Frecuencia');
      expect(c6.rankedList?.[0]?.metricBadge).toMatch(/lista/);
    }

    // Card 6 in canonical sequence: hours_and_trails (Tu Dedicación y Esfuerzo)
    const cHours = esDeck.cards.find((c) => c.cardId === 'hours_and_trails');
    if (cHours && cHours.spotlightPair?.[0]) {
      expect(cHours.spotlightPair[0].metricValue).toMatch(/^\d[\d,.]*\s+min$/);
      expect(cHours.spotlightPair[0].metricValue).not.toContain('{count}');
      expect(cHours.spotlightPair[0].metricValue).not.toContain('{minutes}');
    }

    // Card 13: favorite_patch
    const c13 = esDeck.cards.find((c) => c.cardId === 'favorite_patch');
    if (c13) {
      expect(c13.spotlightPair?.[0]?.badge).toBe('ESPECIE MÁS REGISTRADA');
    }

    // Card 17: peak_species_day
    const c17 = esDeck.cards.find((c) => c.cardId === 'peak_species_day');
    if (c17) {
      expect(c17.spotlightPair?.[0]?.badge).toBe('ESPECIE MÁS NUMEROSA');
      expect(c17.spotlightPair?.[0]?.badge).not.toContain('ESE DÍA');
    }

    // Card 18: early_birder
    const c18 = esDeck.cards.find((c) => c.cardId === 'early_birder');
    if (c18) {
      expect(c18.spotlightPair?.[0]?.badge).toBe('ESPECIE MÁS NUMEROSA');
      expect(c18.spotlightPair?.[0]?.badge).not.toContain('EN ESTA LISTA');
    }

    // Card 19: night_owl
    const c19 = esDeck.cards.find((c) => c.cardId === 'night_owl');
    if (c19) {
      expect(c19.spotlightPair?.[0]?.badge).toBe('ESPECIE MÁS NUMEROSA');
      expect(c19.spotlightPair?.[0]?.badge).not.toContain('EN ESTA LISTA');
    }

    // Card 20: birding_personality
    const c20 = esDeck.cards.find((c) => c.cardId === 'birding_personality')!;
    expect(c20.eyebrow).toBe('TU SELLO PAJARERO');
    // Title is one of the 6 Spanish archetypes
    expect([
      'El Explorador de Horizontes',
      'El Explorador de Nuevas Especies',
      'El Guardián de su Territorio',
      'El Pajarero Imparable',
      'El Guardián del Alba y el Ocaso',
      'El Observador Sensible'
    ]).toContain(c20.title);
    expect(c20.narrative).toBeTruthy();
  });
});
