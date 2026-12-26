import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  WRAPPED_EDITORIAL_COUNT,
  WRAPPED_EDITORIAL_ORDER,
  type WrappedStoryCardId
} from '../../src/config/editorialOrder';
import {
  resolveCardVisualSlot,
  WRAPPED_ACCENTS,
  WRAPPED_BACKGROUNDS
} from '../../src/config/wrappedVisuals';
import { resolveAssetUrl } from '../../src/themes';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeckV2 } from '../../src/modules/09-story-selector/wrappedStorySelector';
import {
  getStoryCardAnalyticsType,
  recomputeStoryPlayerDeck,
  renderStoryCardBody,
  type StoryPlayerState
} from '../../src/modules/10-story-player/storyPlayer';
import {
  getExportCardShareTitle,
  scaleCssTextForExport
} from '../../src/modules/11-story-exporter/storyExporter';
import { WRAPPED_DIE_CUT_STICKER_OPTIONS } from '../../src/modules/12-sticker-resolver/dieCutSticker';
import { processCsvDataset } from '../../src/modules/pipeline';
import { buildWrappedProductionTestMetrics } from '../fixtures/wrappedCardFixtures';

const REPO_ROOT = resolve(__dirname, '../..');

describe('Wrapped 30-Card Production Migration & Permanent Soft Glow', () => {
  it('renders all 30 editorial cards in 9:16 and 4:5 across EN and ES-419 with exact approved backgrounds and Lavender/Lime accents', () => {
    expect(WRAPPED_EDITORIAL_COUNT).toBe(30);
    expect(WRAPPED_BACKGROUNDS.map((b) => b.id)).toEqual([
      '16-violet-green-top-arcs',
      '17-violet-green-bottom-waves'
    ]);
    expect(WRAPPED_ACCENTS.map((a) => a.id)).toEqual(['lime', 'lavender']);

    const metrics = buildWrappedProductionTestMetrics();
    for (const locale of ['en', 'es-419'] as const) {
      const deck = buildWrappedStoryDeckV2(metrics, {
        locale,
        speciesNamePreference: locale,
        includeLocationNames: true
      });
      for (let i = 0; i < WRAPPED_EDITORIAL_ORDER.length; i++) {
        const cardId = WRAPPED_EDITORIAL_ORDER[i]!;
        const card = deck.cards.find((c) => c.cardId === cardId);
        expect(card, `Expected card "${cardId}" to be generated for locale "${locale}"`).toBeDefined();
        if (!card) continue;

        const expectedSlot = resolveCardVisualSlot(cardId);
        const expectedAccentId = i === 0 || i === 29 ? 'lavender' : 'lime';
        const expectedAccentHex = i === 0 || i === 29 ? '#A1A1F7' : '#CCEC74';
        expect(card.visualSlot.editorialPosition).toBe(i);
        expect(card.visualSlot.background.id).toBe(expectedSlot.background.id);
        expect(card.visualSlot.accent.id).toBe(expectedAccentId);
        expect(card.visualSlot.accent.hex).toBe(expectedAccentHex);

        // 9:16 format — uses resolveAssetUrl so <base href="/ebirdwrapped/" /> never causes 404 in dev
        const expectedBgId =
          i === 0 || i === 29
            ? '16-violet-green-top-arcs'
            : '17-violet-green-bottom-waves';
        expect(expectedSlot.background.id).toBe(expectedBgId);
        expect(
          existsSync(
            resolve(REPO_ROOT, `public/assets/wrapped-backgrounds/9x16/${expectedBgId}.webp`)
          )
        ).toBe(true);
        expect(
          existsSync(
            resolve(REPO_ROOT, `public/assets/wrapped-backgrounds/4x5/${expectedBgId}.webp`)
          )
        ).toBe(true);

        const expectedBg916Src = resolveAssetUrl(
          `assets/wrapped-backgrounds/9x16/${expectedBgId}.webp`
        );
        const expectedBg45Src = resolveAssetUrl(
          `assets/wrapped-backgrounds/4x5/${expectedBgId}.webp`
        );

        const html916 = renderStoryCardBody(card, { format: '9:16' });
        expect(html916).toContain('wrapped-card-shell');
        expect(html916).toContain(`data-story-card-id="${cardId}"`);
        expect(html916).toContain(`data-editorial-position="${i}"`);
        expect(html916).toContain('data-canonical-canvas="360x640"');
        expect(html916).toContain(`<img class="wrapped-card-bg" src="${expectedBg916Src}"`);
        expect(html916).toContain(`--wrapped-card-accent: ${expectedSlot.accent.hex}`);

        // 4:5 format
        const html45 = renderStoryCardBody(card, { format: '4:5' });
        expect(html45).toContain('is-wrapped-4-5');
        expect(html45).toContain('data-canonical-canvas="360x450"');
        expect(html45).toContain('data-canonical-format="4:5"');
        expect(html45).toContain(`<img class="wrapped-card-bg" src="${expectedBg45Src}"`);
        expect(html45).toContain(`data-wrapped-accent-id="${expectedAccentId}"`);
        expect(html45).toContain(`--wrapped-card-accent: ${expectedAccentHex}`);

        // Accessible / share title non-empty
        expect(getExportCardShareTitle(card).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('includes permanent Soft Glow CSS in src/styles/wrapped-cards.css covering all 30 cards and scaling cleanly for 3x export', () => {
    const css = readFileSync(resolve(REPO_ROOT, 'src/styles/wrapped-cards.css'), 'utf-8');

    expect(css).toContain('--wrapped-glow-opacity: 0.34;');
    expect(css).toContain('--wrapped-glow-blur: 28px;');
    expect(css).toContain('--wrapped-glow-width: 112px;');
    expect(css).toContain('--wrapped-glow-height: 64px;');
    expect(css).toContain('--wrapped-glow-intensity: 75%;');

    // Every archetype's protagonist selector is wired to the permanent Soft Glow
    const requiredGlowSelectors = [
      '.wrapped-intro-headline',
      '.wrapped-hero-number',
      '.wrapped-fraction-figure',
      '.wrapped-chart-peak',
      '.wrapped-diurnal-clock',
      '.wrapped-species-hero-num:not(.wrapped-species-hero-num--date)',
      '.wrapped-family-hero-val',
      '.wrapped-top3-title',
      '.wrapped-footprint-hero',
      '.wrapped-location-stats',
      '.wrapped-hotspot-count',
      '.wrapped-peak-day-hero',
      '.wrapped-persona-badge-wrap',
      '[data-story-card-id="first_lifer"]',
      '[data-story-card-id="last_lifer"]',
      '[data-story-card-id="first_bird_of_year"]',
      '[data-story-card-id="last_bird_of_year"]'
    ];
    for (const sel of requiredGlowSelectors) {
      expect(css).toContain(sel);
    }

    // Verify Soft Glow px variables scale proportionally at 3x for 1080px PNG export
    const scaled = scaleCssTextForExport(
      '.wrapped-card-shell { --wrapped-glow-blur: 28px; --wrapped-glow-width: 112px; --wrapped-glow-height: 64px; }',
      3
    );
    expect(scaled).toContain('--wrapped-glow-blur: 84px;');
    expect(scaled).toContain('--wrapped-glow-width: 336px;');
    expect(scaled).toContain('--wrapped-glow-height: 192px;');
  });

  it('includes migrated approved typography and sticker refinements directly in src/styles/wrapped-cards.css without preview wrapper dependency', () => {
    const css = readFileSync(resolve(REPO_ROOT, 'src/styles/wrapped-cards.css'), 'utf-8');
    expect(css).not.toContain('.wp-card-mount');
    expect(css).toContain('font-size: 111px;');
    expect(css).toContain('font-size: 91px;');
    expect(css).toContain('width: 144px;');
    expect(css).toContain('height: 144px;');
    expect(css).toContain('width: 110.4px;');
    expect(css).toContain('height: 110.4px;');
    expect(css).toContain('font-size: 19px;');
    expect(css).toContain('font-size: 16.5px;');
  });

  it('maps all 30 WrappedStoryCardId values to valid analytics StoryCardType buckets', () => {
    const allowed = new Set(['cover', 'numbers', 'top_bird', 'world', 'rhythm', 'discoveries']);
    for (const cardId of WRAPPED_EDITORIAL_ORDER) {
      const bucket = getStoryCardAnalyticsType(cardId as WrappedStoryCardId);
      expect(allowed.has(bucket), `Card "${cardId}" mapped to invalid analytics type "${bucket}"`).toBe(
        true
      );
    }
  });

  it('wires recomputeStoryPlayerDeck to buildWrappedStoryDeckV2 with real dynamic CSV data and preserves visibility rules & editorial order', () => {
    const csv = readFileSync(resolve(REPO_ROOT, 'tests/fixtures/synthetic-export-en.csv'), 'utf-8');
    const dataset = processCsvDataset(csv, 'synthetic-export-en.csv');

    const state: StoryPlayerState = {
      dataset,
      selectedYear: 2025,
      metrics: null,
      currentCardIndex: 0,
      deck: null,
      activeView: 'story',
      isLoading: false,
      isExporting: false,
      shareStatusMessage: null,
      errorMessage: null
    };

    recomputeStoryPlayerDeck(state, {
      preferences: {
        interfaceLocale: 'en',
        speciesNamePreference: 'en',
        manualInterfaceChoice: false,
        manualSpeciesChoice: false
      }
    });

    expect(state.deck).not.toBeNull();
    expect(state.deck!.cards.length).toBeGreaterThan(0);
    expect(state.deck!.cards[0]?.cardId).toBe('intro');
    expect(state.deck!.cards[state.deck!.cards.length - 1]?.cardId).toBe('birding_personality');

    // Verify strictly ascending editorial positions even when some cards are omitted by visibility rules
    let prevPos = -1;
    for (const card of state.deck!.cards) {
      expect(card.visualSlot.editorialPosition).toBeGreaterThan(prevPos);
      prevPos = card.visualSlot.editorialPosition;
      const expectedSlot = resolveCardVisualSlot(card.cardId);
      expect(card.visualSlot.background.id).toBe(expectedSlot.background.id);
      expect(card.visualSlot.accent.id).toBe(expectedSlot.accent.id);
    }

    // Verify metrics match evaluateWrappedMetrics directly (no static/mock values)
    const directMetrics = evaluateWrappedMetrics(dataset, 2025);
    expect(state.metrics?.taxonomicDiversity.value?.totalCountableSpecies).toBe(
      directMetrics.taxonomicDiversity.value?.totalCountableSpecies
    );
  });

  it('centers #story-export-controls with responsive scaling and hides card footer only in live Story Player (preserving it for 9:16 and 4:5 PNG exports)', () => {
    const mainCss = readFileSync(resolve(REPO_ROOT, 'src/styles/main.css'), 'utf-8');
    expect(mainCss).toContain(
      '.story-player-viewport .wrapped-card-shell:not([data-export-offscreen="true"]) .wrapped-card-footer'
    );
    expect(mainCss).toContain('visibility: hidden;');
    expect(mainCss).toContain('var(--canonical-export-bar-scale, var(--canonical-card-scale, 1))');
    expect(mainCss).toContain('var(--mobile-export-bar-scale, 1)');

    const playerSrc = readFileSync(
      resolve(REPO_ROOT, 'src/modules/10-story-player/storyPlayer.ts'),
      'utf-8'
    );
    expect(playerSrc).toContain("cardStage.style.setProperty('--canonical-card-scale'");
    expect(playerSrc).toContain("'--canonical-export-bar-scale'");
    expect(playerSrc).toContain("'--mobile-export-bar-scale'");
  });

  it('applies the approved reduced white die-cut sticker outline (6px outline, 14px pad) across all Wrapped Story Cards in 9:16 and 4:5', () => {
    expect(WRAPPED_DIE_CUT_STICKER_OPTIONS).toEqual({
      outlinePx: 6,
      padPx: 14,
      withShadow: true
    });

    const dieCutSrc = readFileSync(
      resolve(REPO_ROOT, 'src/modules/12-sticker-resolver/dieCutSticker.ts'),
      'utf-8'
    );
    expect(dieCutSrc).toContain("img.closest('.wrapped-card-shell')");
    expect(dieCutSrc).toContain('WRAPPED_DIE_CUT_STICKER_OPTIONS');

    const exporterSrc = readFileSync(
      resolve(REPO_ROOT, 'src/modules/11-story-exporter/storyExporter.ts'),
      'utf-8'
    );
    expect(exporterSrc).toContain('WRAPPED_DIE_CUT_STICKER_OPTIONS');
  });

  it('swaps species name (upper) and date (lower) exclusively on Card 3 (first_lifer) and Card 4 (last_lifer) across 9:16, 4:5, EN, and ES-419', () => {
    for (const locale of ['en', 'es-419'] as const) {
      for (const cardId of ['first_lifer', 'last_lifer'] as const) {
        const metrics = buildWrappedProductionTestMetrics();
        const deck = buildWrappedStoryDeckV2(metrics, {
          locale,
          speciesNamePreference: locale,
          includeLocationNames: true
        });
        const card = deck.cards.find((c) => c.cardId === cardId);
        expect(card?.archetype).toBe('species_spotlight');
        if (!card || card.archetype !== 'species_spotlight') continue;

        for (const format of ['9:16', '4:5'] as const) {
          const html = renderStoryCardBody(card, { format });
          const heroRowIdx = html.indexOf('wrapped-species-hero-row');
          const identityIdx = html.indexOf('wrapped-species-identity');
          const speciesIdx = html.indexOf(card.speciesCommonName);
          const sciIdx = html.indexOf(card.speciesScientificName);
          const dateIdx = html.indexOf(card.heroValue);

          expect(heroRowIdx).toBeGreaterThan(-1);
          expect(identityIdx).toBeGreaterThan(heroRowIdx);
          // Species common & scientific name appear in upper hero row
          expect(speciesIdx).toBeGreaterThan(heroRowIdx);
          expect(speciesIdx).toBeLessThan(identityIdx);
          expect(sciIdx).toBeGreaterThan(heroRowIdx);
          expect(sciIdx).toBeLessThan(identityIdx);
          // Date appears in lower identity block
          expect(dateIdx).toBeGreaterThan(identityIdx);
        }
      }
    }
  });

  it('treats all sticker + side-text compositions as centered visual units with compact gaps in 9:16 and 4:5', () => {
    const css = readFileSync(resolve(REPO_ROOT, 'src/styles/wrapped-cards.css'), 'utf-8');
    expect(css).toContain('UNIFIED STICKER + SIDE-TEXT VISUAL UNITS');
    for (const unitSel of [
      '.wrapped-species-hero-row',
      '.wrapped-diurnal-spotlight',
      '.wrapped-top3-item',
      '.wrapped-top3-item.is-reversed',
      '.wrapped-location-species',
      '.wrapped-hotspot-species-row',
      '.wrapped-hotspot-species-row.is-reversed',
      '.wrapped-peak-day-species'
    ]) {
      expect(css).toContain(unitSel);
    }
    for (const metaSel of [
      '.wrapped-species-hero-metric',
      '.wrapped-diurnal-species-meta',
      '.wrapped-top3-info',
      '.wrapped-location-species-meta',
      '.wrapped-hotspot-species-meta',
      '.wrapped-peak-day-species-meta'
    ]) {
      expect(css).toContain(metaSel);
    }
    // Directional alignment toward sticker (right-aligned when sticker is on right, left-aligned when sticker is on left)
    expect(css).toContain('align-items: flex-end;');
    expect(css).toContain('text-align: right;');
    expect(css).toContain('align-items: flex-start;');
    expect(css).toContain('.wrapped-hotspot-species-row:not(.is-reversed) .wrapped-hotspot-species-meta');
    expect(css).toContain('.wrapped-hotspot-species-row.is-reversed .wrapped-hotspot-species-meta');
    // Card richest_hotspot (#2): rank sits immediately beside species name (order 2 before meta order 3)
    expect(css).toContain(
      '.wrapped-card-shell .wrapped-hotspot-species-row.is-reversed .wrapped-hotspot-rank {\n  text-align: left;\n  order: 2;\n}'
    );
    expect(css).toContain(
      '.wrapped-card-shell .wrapped-hotspot-species-row.is-reversed .wrapped-hotspot-species-meta {\n  align-items: flex-start;\n  text-align: left;\n  order: 3;\n}'
    );
    expect(css).toContain('.wrapped-top3-item.is-reversed .wrapped-top3-info');
    expect(css).toContain('.wrapped-top3-item:not(.is-reversed) .wrapped-top3-info');
  });

  it('localizes country names automatically across geographic story cards when toggling en and es-419', () => {
    const baseMetrics = buildWrappedProductionTestMetrics();
    const cloned = structuredClone(baseMetrics);

    // Ensure US, DO, and BR appear in countries, favorite patch, richest hotspot, early birder, first lifer, and peak species day
    if (cloned.geographicSummary.countries.value) {
      cloned.geographicSummary.countries.value.countries = [
        {
          countryCode: 'US',
          countryName: 'United States',
          resolutionSource: 'explicit_country_column',
          checklistsCount: 18,
          uniqueSpeciesCount: 120,
          lifersCount: 12
        },
        {
          countryCode: 'DO',
          countryName: 'Dominican Republic',
          resolutionSource: 'explicit_country_column',
          checklistsCount: 9,
          uniqueSpeciesCount: 84,
          lifersCount: 25
        },
        {
          countryCode: 'BR',
          countryName: 'Brazil',
          resolutionSource: 'explicit_country_column',
          checklistsCount: 6,
          uniqueSpeciesCount: 65,
          lifersCount: 19
        }
      ];
    }
    if (cloned.geographicSummary.locations.value?.mostVisitedLocation) {
      cloned.geographicSummary.locations.value.mostVisitedLocation = {
        ...cloned.geographicSummary.locations.value.mostVisitedLocation,
        locationName: 'Everglades Trail',
        countryCode: 'US',
        countryName: 'United States'
      };
    }
    if (cloned.geographicSummary.locations.value?.mostDiverseLocation) {
      cloned.geographicSummary.locations.value.mostDiverseLocation = {
        ...cloned.geographicSummary.locations.value.mostDiverseLocation,
        locationName: 'Parque Nacional Los Haitises',
        countryCode: 'DO',
        countryName: 'Dominican Republic'
      };
    }
    if (cloned.dailyRecords.value?.bigDayBySpecies) {
      cloned.dailyRecords.value.bigDayBySpecies.primaryLocationName = 'Pantanal Lodge';
      cloned.dailyRecords.value.bigDayBySpecies.countryCode = 'BR';
      cloned.dailyRecords.value.bigDayBySpecies.countryName = 'Brazil';
    }
    if (cloned.personalDiscoveries.value?.firstLifer) {
      cloned.personalDiscoveries.value.firstLifer.locationName = 'Central Park';
      cloned.personalDiscoveries.value.firstLifer.countryCode = 'US';
      cloned.personalDiscoveries.value.firstLifer.countryName = 'United States';
    }

    const deckEs = buildWrappedStoryDeckV2(cloned, {
      locale: 'es-419',
      speciesNamePreference: 'es-419',
      includeLocationNames: true
    });
    const deckEn = buildWrappedStoryDeckV2(cloned, {
      locale: 'en',
      speciesNamePreference: 'en',
      includeLocationNames: true
    });

    // Card #23 where_you_looked_up
    const mapEs = deckEs.cards.find((c) => c.cardId === 'where_you_looked_up');
    const mapEn = deckEn.cards.find((c) => c.cardId === 'where_you_looked_up');
    expect(mapEs?.archetype).toBe('world_map_footprint');
    expect(mapEn?.archetype).toBe('world_map_footprint');
    if (mapEs?.archetype === 'world_map_footprint' && mapEn?.archetype === 'world_map_footprint') {
      expect(mapEs.countries.map((c) => c.countryName)).toEqual([
        'Estados Unidos',
        'República Dominicana',
        'Brasil'
      ]);
      expect(mapEn.countries.map((c) => c.countryName)).toEqual([
        'United States',
        'Dominican Republic',
        'Brazil'
      ]);
      expect(mapEs.countries.map((c) => c.flagEmoji)).toEqual(['🇺🇸', '🇩🇴', '🇧🇷']);
    }

    // Card #24 favorite_patch
    const patchEs = deckEs.cards.find((c) => c.cardId === 'favorite_patch');
    const patchEn = deckEn.cards.find((c) => c.cardId === 'favorite_patch');
    expect(patchEs?.archetype).toBe('location_spotlight');
    expect(patchEn?.archetype).toBe('location_spotlight');
    if (patchEs?.archetype === 'location_spotlight' && patchEn?.archetype === 'location_spotlight') {
      expect(patchEs.location.hotspotName).toBe('Everglades Trail');
      expect(patchEs.location.flagEmoji).toBe('🇺🇸');
      expect(patchEs.location.regionLine).toContain('Estados Unidos');
      expect(patchEn.location.regionLine).toContain('United States');
    }

    // Card #25 richest_hotspot
    const hotspotEs = deckEs.cards.find((c) => c.cardId === 'richest_hotspot');
    const hotspotEn = deckEn.cards.find((c) => c.cardId === 'richest_hotspot');
    expect(hotspotEs?.archetype).toBe('hotspot_spotlight');
    expect(hotspotEn?.archetype).toBe('hotspot_spotlight');
    if (hotspotEs?.archetype === 'hotspot_spotlight' && hotspotEn?.archetype === 'hotspot_spotlight') {
      expect(hotspotEs.location.hotspotName).toBe('Parque Nacional Los Haitises');
      expect(hotspotEs.location.flagEmoji).toBe('🇩🇴');
      expect(hotspotEs.location.regionLine).toContain('República Dominicana');
      expect(hotspotEn.location.regionLine).toContain('Dominican Republic');
    }

    // Card #29 peak_species_day
    const peakEs = deckEs.cards.find((c) => c.cardId === 'peak_species_day');
    const peakEn = deckEn.cards.find((c) => c.cardId === 'peak_species_day');
    expect(peakEs?.archetype).toBe('daily_record');
    expect(peakEn?.archetype).toBe('daily_record');
    if (peakEs?.archetype === 'daily_record' && peakEn?.archetype === 'daily_record') {
      expect(peakEs.location?.hotspotName).toBe('Pantanal Lodge');
      expect(peakEs.location?.flagEmoji).toBe('🇧🇷');
      expect(peakEs.location?.regionLine).toContain('Brasil');
      expect(peakEn.location?.regionLine).toContain('Brazil');
    }

    // Card #3 first_lifer
    const firstLiferEs = deckEs.cards.find((c) => c.cardId === 'first_lifer');
    const firstLiferEn = deckEn.cards.find((c) => c.cardId === 'first_lifer');
    expect(firstLiferEs?.archetype).toBe('species_spotlight');
    expect(firstLiferEn?.archetype).toBe('species_spotlight');
    if (firstLiferEs?.archetype === 'species_spotlight' && firstLiferEn?.archetype === 'species_spotlight') {
      expect(firstLiferEs.metaLine).toContain('Central Park');
      expect(firstLiferEs.metaLine).toContain('🇺🇸 Estados Unidos');
      expect(firstLiferEn.metaLine).toContain('🇺🇸 United States');
    }
  });

  it('suppresses native focus outline on structural #story-layer-content while preserving accessible focus-visible outlines on interactive controls', () => {
    const mainCss = readFileSync(resolve(REPO_ROOT, 'src/styles/main.css'), 'utf-8');
    expect(mainCss).toContain('#story-layer-content:focus,\n#story-layer-content:focus-visible {\n  outline: none;\n}');
    expect(mainCss).toContain('button:focus-visible,\ninput:focus-visible,\nselect:focus-visible {\n  outline: 3px solid var(--color-golden);');
  });
});
