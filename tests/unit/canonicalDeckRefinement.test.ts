import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCsvTextFromZipBuffer } from '../../src/modules/02-zip-csv-parser/zipCsvParser';
import {
  setHuashuTraitsCatalog,
  type HuashuTraitsPayload
} from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeck,
  CANONICAL_STORY_ORDER
} from '../../src/modules/09-story-selector/storySelector';
import {
  BIRDING_PERSONALITY_BADGE_ASSETS,
  getBirdingPersonalityBadgeUrl
} from '../../src/modules/10-story-player/canonicalDeckCards';
import { CANONICAL_STORY_FOOTER } from '../../src/modules/10-story-player/canonicalTopThreePrototype';
import { resolveCardVisualSlot } from '../../src/config/wrappedVisuals';
import { formatTemplate, getMessages } from '../../src/i18n';
import type { WrappedPersonaCard } from '../../src/modules/09-story-selector/wrappedStorySelector';
import { renderStoryCardBody } from '../../src/modules/10-story-player/storyPlayer';
import { processCsvDataset } from '../../src/modules/pipeline';

const PERSONAL_ZIP_PATH = resolve(
  __dirname,
  '../fixtures/.PrivateFixtures/personal-ebird-export.zip'
);
const EN_FIXTURE_PATH = resolve(__dirname, '../fixtures/synthetic-export-en.csv');

async function buildFullDeckForTest() {
  const traitsPayload = JSON.parse(
    readFileSync(resolve(__dirname, '../../public/data/huashu-traits.json'), 'utf-8')
  ) as HuashuTraitsPayload;
  setHuashuTraitsCatalog(traitsPayload);

  if (existsSync(PERSONAL_ZIP_PATH)) {
    const zipBuffer = readFileSync(PERSONAL_ZIP_PATH);
    const { csvFileName, csvText } = await extractCsvTextFromZipBuffer(
      new Uint8Array(zipBuffer)
    );
    const dataset = processCsvDataset(
      csvText,
      'personal-ebird-export.zip',
      csvFileName
    );
    const metrics = evaluateWrappedMetrics(dataset, 2026);
    return buildWrappedStoryDeck(metrics);
  }
  const syntheticCsv = readFileSync(EN_FIXTURE_PATH, 'utf-8');
  const dataset = processCsvDataset(syntheticCsv, 'synthetic-export-en.csv');
  const metrics = evaluateWrappedMetrics(dataset, 2025, 2025);
  return buildWrappedStoryDeck(metrics);
}

describe('Canonical 360×640 Editorial & Visual Refinement Across All 19 Story Cards', () => {
  it('renders every story card in the deck inside the canonical 360×640 IG safe-zone shell with zero breakpoints, zero cqi, feather-free header, standardized footer, and die-cut stickers', async () => {
    const deck = await buildFullDeckForTest();
    expect(deck.cards.length).toBeGreaterThanOrEqual(12);

    for (const card of deck.cards) {
      const html = renderStoryCardBody(card);

      expect(html).toContain('canonical-card-canvas');
      expect(html).toContain('data-canonical-canvas="360x640"');
      expect(html).toContain('pt-[80px]');
      expect(html).toContain('pb-[106px]');
      expect(html).toContain('px-[22px]');
      expect(html).not.toMatch(/\b(sm|md|lg|xl):/);
      expect(html).not.toContain('cqi');
      expect(html).not.toContain('story-card-title-display');
      expect(html).not.toContain('story-card-hero-num');
      expect(html).not.toContain('story-card-hero-mega');

      // Simplified centered header: eBird Wrapped + year at matching 20px extrabold size, no perched bird or brand feather SVG
      const headerMatch = html.match(/<header[\s\S]*?<\/header>/);
      expect(headerMatch).toBeTruthy();
      expect(headerMatch?.[0]).toContain('justify-center');
      expect(headerMatch?.[0]).toContain('eBird Wrapped');
      expect(headerMatch?.[0]).toContain(String(card.targetYear));
      expect(headerMatch?.[0].match(/text-\[20px\]/g)?.length).toBe(2);
      expect(headerMatch?.[0].match(/font-extrabold/g)?.length).toBeGreaterThanOrEqual(2);
      expect(headerMatch?.[0]).not.toContain('data-header-bird');
      expect(headerMatch?.[0]).not.toContain('<img');
      expect(headerMatch?.[0]).not.toContain('<svg');
      const toneMatch = html.match(/data-story-theme="([^"]+)"/);
      const isLightTheme =
        toneMatch?.[1] === 'cream' || toneMatch?.[1] === 'golden';
      if (isLightTheme) {
        expect(headerMatch?.[0]).toContain('text-[#174B3A]');
        expect(headerMatch?.[0]).toContain('text-[#397B58]');
      } else {
        expect(headerMatch?.[0]).toContain('text-[#FDF5E8]');
        expect(headerMatch?.[0]).toContain('text-[#A9C86A]');
      }

      // Standardized 2-line footer without species-specific or Huashu attribution
      const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
      expect(footerMatch).toBeTruthy();
      expect(footerMatch?.[0]).toContain(CANONICAL_STORY_FOOTER.disclaimer);
      expect(footerMatch?.[0]).toContain(CANONICAL_STORY_FOOTER.url);
      expect(footerMatch?.[0]).not.toContain('Huashu');
      expect(footerMatch?.[0]).not.toContain('CC BY 4.0');

      // Every species sticker image uses canonical die-cut hydration attributes (excluding footprint tracks and personality badges)
      const imgTags = (html.match(/<img\b[^>]*>/g) ?? []).filter(
        (img) =>
          !img.includes('data-footprint-track="true"') &&
          !img.includes('data-personality-badge="true"')
      );
      for (const img of imgTags) {
        expect(img).toContain('data-die-cut="true"');
        expect(img).toContain('data-raw-src=');
        expect(img).toContain('crossorigin="anonymous"');
        expect(img).toContain('story-sticker-float');
      }
    }
  });

  it('implements Decisions 1–5 and card-specific editorial improvements cleanly', async () => {
    const deck = await buildFullDeckForTest();
    const byId = new Map(deck.cards.map((c) => [c.cardId, c]));

    // Decision 1: Cards 1 & 3 preserve data caveats inline immediately above footer (outside footer)
    const c1 = byId.get('time_well_spent')!;
    const c1Html = renderStoryCardBody(c1);
    expect(c1Html).not.toContain('DAYS IN THE FIELD');
    expect(c1Html).not.toContain('You stepped out to look and listen');
    if (c1.contextNote) {
      const escapedNote = c1.contextNote.replace(/'/g, '&#39;');
      const caveatIdx = c1Html.indexOf(escapedNote);
      const footerIdx = c1Html.indexOf('<footer');
      expect(caveatIdx).toBeGreaterThan(-1);
      expect(caveatIdx).toBeLessThan(footerIdx);
    }

    const c3 = byId.get('hours_and_trails')!;
    const c3Html = renderStoryCardBody(c3);
    expect(c3Html).not.toContain('FIELD EFFORT');
    if (c3.contextNote) {
      const escapedNote = c3.contextNote.replace(/'/g, '&#39;');
      const caveatIdx = c3Html.indexOf(escapedNote);
      const footerIdx = c3Html.indexOf('<footer');
      expect(caveatIdx).toBeGreaterThan(-1);
      expect(caveatIdx).toBeLessThan(footerIdx);
    }

    // Decision 2: Title-first ordering on Cards 1, 2, 4, and 8
    for (const id of [
      'time_well_spent',
      'unbroken_momentum',
      'your_year_in_feathers',
      'family_diversity'
    ] as const) {
      const card = byId.get(id);
      if (!card) continue;
      const html = renderStoryCardBody(card);
      const titleIdx = html.indexOf('id="story-card-title"');
      const heroValToken =
        id === 'time_well_spent'
          ? card.heroStat.value.split(' / ')[0]!
          : id === 'family_diversity'
            ? card.heroStat.value.replace(/\s+famil(y|ies)$/i, '')
            : card.heroStat.value;
      const valIdx = html.indexOf(heroValToken, titleIdx);
      expect(titleIdx).toBeGreaterThan(-1);
      expect(valIdx).toBeGreaterThan(titleIdx);
      expect(html).not.toContain(card.eyebrow);
    }

    // Decision 3: Card 1 (your_year_in_feathers) renders a 3-row composition (3-1-3) with all 7 milestones in exact order and 3 species stickers
    const c4 = byId.get('your_year_in_feathers');
    expect(c4).toBeDefined();
    const c4Html = renderStoryCardBody(c4!);
    const orderedLabels = [
      'The Beginning',
      'Active Days',
      'Lifers',
      'Most Numerous Species',
      'Distinct Species',
      'Species / Active Day',
      'The Final Chapter'
    ];
    let lastLabelIdx = -1;
    for (const label of orderedLabels) {
      const idx = c4Html.indexOf(label);
      expect(idx).toBeGreaterThan(lastLabelIdx);
      lastLabelIdx = idx;
    }
    for (const rowNum of [1, 2, 3]) {
      expect(c4Html).toContain(`data-feathers-row="${rowNum}"`);
    }
    expect(c4Html).not.toContain('data-feathers-row="4"');
    expect(c4Html).not.toContain('data-feathers-row="5"');
    expect(c4Html).toContain('grid-cols-[1.75fr_1fr_1fr]');
    expect(c4Html).toContain('grid-cols-[1fr_1fr_1.75fr]');
    expect(c4Html).not.toContain('Distinct Species Recorded');
    expect(c4Html).not.toContain('Most seen:');
    expect(c4Html).not.toContain('Logged across');
    expect(c4Html).not.toContain('lifers recorded');
    expect(c4Html).not.toContain('data-footprint-track');
    expect(c4Html).not.toContain('bird-footprint.png');
    expect(c4Html).toContain('individuals');
    expect(c4Html).toContain('tabular-nums');
    expect(c4Html.match(/font-size:\s*26px/g)?.length).toBe(4);
    expect(c4Html.match(/w-\[50px\] h-\[50px\]/g)?.length).toBe(2);
    expect(c4Html.match(/text-\[14px\].*whitespace-nowrap/g)?.length).toBe(2);
    expect(c4Html).toContain('text-[12px] leading-[14px] font-bold');
    const row1Html = c4Html.slice(
      c4Html.indexOf('data-feathers-row="1"'),
      c4Html.indexOf('data-feathers-row="2"')
    );
    expect(row1Html.indexOf('data-die-cut="true"')).toBeLessThan(
      row1Html.indexOf(c4!.spotlightPair![0]!.title)
    );
    for (const node of c4!.spotlightPair ?? []) {
      if (node.subtitle) {
        expect(c4Html).toContain(node.subtitle);
      }
    }
    expect(c4Html.match(/\bitalic\b/g)?.length).toBe(3);
    expect(c4Html).not.toContain('-webkit-line-clamp: 1');
    expect(c4Html.match(/text-\[8px\] leading-\[10px\] italic/g)?.length).toBe(2);
    expect(c4Html.match(/text-\[10\.5px\] leading-\[12\.5px\] italic/g)?.length).toBe(1);
    expect(c4Html).toContain('grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)]');
    expect(c4Html).toContain('w-[74px] h-[74px]');
    expect(c4Html).toContain('font-size: 31px');
    const feathersGridStart = c4Html.indexOf('data-feathers-row="1"');
    expect(c4Html.slice(feathersGridStart)).not.toContain('<svg');
    const dieCutStickersOnC4 =
      c4Html.match(/<img\b[^>]*data-die-cut="true"[^>]*>/g) ?? [];
    expect(dieCutStickersOnC4.length).toBe(3);

    // Graceful omission when stickers are unavailable + long species name step-down
    const c4NoStickers = {
      ...c4!,
      spotlightPair: c4!.spotlightPair?.map((node) => ({
        ...node,
        title: 'White-bellied Woodpecker-Finch (Extremely Long Common Name)',
        sticker: undefined
      }))
    };
    const c4NoStickersHtml = renderStoryCardBody(c4NoStickers);
    expect(
      c4NoStickersHtml.match(/<img\b[^>]*data-die-cut="true"[^>]*>/g) ?? []
    ).toHaveLength(0);
    expect(c4NoStickersHtml).toContain('canonical-line-clamp');
    expect(c4NoStickersHtml).toContain('font-size: 10.5px');
    expect(c4NoStickersHtml).toContain('font-size: 13.5px');

    // Card 1: Most numerous species allows natural 2-line wrap without sticker overlap (no whitespace-nowrap)
    const c4Short = {
      ...c4!,
      spotlightPair: [
        c4!.spotlightPair![0]!,
        { ...c4!.spotlightPair![1]!, title: 'Chingolo' },
        c4!.spotlightPair![2]!
      ]
    };
    const c4ShortHtml = renderStoryCardBody(c4Short);
    const c4ShortRow2 = c4ShortHtml.slice(
      c4ShortHtml.indexOf('data-feathers-row="2"'),
      c4ShortHtml.indexOf('data-feathers-row="3"')
    );
    expect(c4ShortRow2).toContain('Chingolo');
    expect(c4ShortRow2).toContain('canonical-line-clamp');
    expect(c4ShortRow2).not.toContain('whitespace-nowrap');
    expect(c4ShortRow2).toContain('-webkit-line-clamp: 2;');
    expect(c4ShortRow2).toContain('font-size: 15px;');

    const c4Long = {
      ...c4!,
      spotlightPair: [
        c4!.spotlightPair![0]!,
        { ...c4!.spotlightPair![1]!, title: 'Tordo renegrido' },
        c4!.spotlightPair![2]!
      ]
    };
    const c4LongHtml = renderStoryCardBody(c4Long);
    const c4LongRow2 = c4LongHtml.slice(
      c4LongHtml.indexOf('data-feathers-row="2"'),
      c4LongHtml.indexOf('data-feathers-row="3"')
    );
    expect(c4LongRow2).toContain('Tordo renegrido');
    expect(c4LongRow2).toContain('canonical-line-clamp');
    expect(c4LongRow2).not.toContain('whitespace-nowrap');
    expect(c4LongRow2).toContain('-webkit-line-clamp: 2;');
    expect(c4LongRow2).toContain('font-size: 14px;');

    // Card 1: Alternative state when no individuals were counted (in es-419 and en)
    const c4ZeroEs = {
      ...c4!,
      locale: 'es-419' as const,
      spotlightPair: [
        c4!.spotlightPair![0]!,
        {
          ...c4!.spotlightPair![1]!,
          metricValue: '0',
          title: 'Especie más numerosa',
          sticker: undefined
        },
        c4!.spotlightPair![2]!
      ]
    };
    const c4ZeroEsHtml = renderStoryCardBody(c4ZeroEs);
    const c4ZeroEsRow2 = c4ZeroEsHtml.slice(
      c4ZeroEsHtml.indexOf('data-feathers-row="2"'),
      c4ZeroEsHtml.indexOf('data-feathers-row="3"')
    );
    expect(c4ZeroEsRow2).toContain('Sin conteos de individuos');
    expect(c4ZeroEsRow2).not.toContain('tabular-nums');
    expect(c4ZeroEsRow2).not.toMatch(/>\s*0\s*</);
    expect(c4ZeroEsRow2).not.toContain('text-[12px] leading-[14px]');
    expect(c4ZeroEsHtml).toContain('data-feathers-row="1"');
    expect(c4ZeroEsHtml).toContain('data-feathers-row="3"');

    const c4ZeroEn = {
      ...c4!,
      locale: 'en' as const,
      spotlightPair: [
        c4!.spotlightPair![0]!,
        {
          ...c4!.spotlightPair![1]!,
          metricValue: '0',
          title: 'Most Numerous Species',
          sticker: undefined
        },
        c4!.spotlightPair![2]!
      ]
    };
    const c4ZeroEnHtml = renderStoryCardBody(c4ZeroEn);
    const c4ZeroEnRow2 = c4ZeroEnHtml.slice(
      c4ZeroEnHtml.indexOf('data-feathers-row="2"'),
      c4ZeroEnHtml.indexOf('data-feathers-row="3"')
    );
    expect(c4ZeroEnRow2).toContain('No individuals counted');
    expect(c4ZeroEnRow2).not.toContain('tabular-nums');
    expect(c4ZeroEnRow2).not.toMatch(/>\s*0\s*</);
    expect(c4ZeroEnRow2).not.toContain('text-[12px] leading-[14px]');
    expect(c4ZeroEnHtml).toContain('data-feathers-row="1"');
    expect(c4ZeroEnHtml).toContain('data-feathers-row="3"');

    // When there are counted individuals, numeric value and unit continue to render normally
    expect(c4Html).toContain('data-feathers-row="2"');
    const c4NormalRow2 = c4Html.slice(
      c4Html.indexOf('data-feathers-row="2"'),
      c4Html.indexOf('data-feathers-row="3"')
    );
    expect(c4NormalRow2).toContain('tabular-nums');
    expect(c4NormalRow2).toContain('individuals');
    expect(c4NormalRow2).not.toContain('No individuals counted');
    expect(c4NormalRow2).not.toContain('Sin conteos de individuos');

    // Decision 3b: Cards 5 & 15 anchor stickers beside named species + Card 15 compact 2-pill secondary row
    const c5 = byId.get('every_bird_counted');
    if (c5 && c5.spotlightPair?.[0] && c5.sticker?.imageUrl) {
      const c5Html = renderStoryCardBody(c5);
      const heroIdx = c5Html.indexOf(c5.heroStat.value);
      const speciesIdx = c5Html.indexOf(c5.spotlightPair[0].title);
      const stickerIdx = c5Html.indexOf('data-die-cut="true"');
      expect(speciesIdx).toBeGreaterThan(heroIdx);
      expect(stickerIdx).toBeGreaterThan(speciesIdx);
      expect(c5Html).not.toContain('MOST OBSERVED SPECIES BY INDIVIDUAL COUNT');
      expect(c5Html).not.toContain('ESPECIE MÁS OBSERVADA POR CONTEO DE INDIVIDUOS');
      expect(c5Html).not.toContain('individuals counted ·');
      expect(c5Html).not.toContain('individuos contados ·');
    }

    const c15 = byId.get('peak_species_day');
    if (c15 && c15.spotlightPair?.[0] && c15.spotlightPair?.[1]) {
      const c15Html = renderStoryCardBody(c15);
      expect(c15Html).not.toContain('LIFERS ON PEAK DAY');
      expect(c15Html).toContain('Lifer');
      expect(c15Html).toContain('checklist');
      expect(c15Html).toContain('MOST NUMEROUS SPECIES');
      expect(c15Html).not.toContain('THAT DAY');

      if (c15.sticker?.imageUrl) {
        const speciesIdx = c15Html.indexOf(c15.spotlightPair[0].title);
        const stickerIdx = c15Html.indexOf('data-die-cut="true"');
        expect(stickerIdx).toBeGreaterThan(speciesIdx);
      }
    }

    // Card 11 keeps 3-item map legend
    const c11 = byId.get('where_you_looked_up');
    if (c11) {
      const c11Html = renderStoryCardBody(c11);
      expect(c11Html).toContain('No sightings');
      expect(c11Html).toContain('Sightings');
      expect(c11Html).toContain('Top 3 by species');
    }

    // Card 13 differentiates visually by foregrounding distinct species richness and top 3 species stickers
    const c13 = byId.get('richest_hotspot');
    if (c13) {
      const c13Html = renderStoryCardBody(c13);
      expect(c13Html).toContain('Distinct Species');
      expect(c13Html).toContain('Recorded');
      expect(c13Html).not.toContain('Recorded Here');
      expect(c13Html).not.toContain('visits');
      expect(c13Html).toContain('Top Species');
      expect(c13Html).not.toContain('Top Species at This Hotspot');
    }

    // Card 13: Favorite Patch uses 'MOST RECORDED SPECIES' based on checklist count
    const c12Fav = byId.get('favorite_patch');
    if (c12Fav) {
      const c12FavHtml = renderStoryCardBody(c12Fav);
      expect(c12FavHtml).toContain('MOST RECORDED SPECIES');
      expect(c12FavHtml).not.toContain('MOST OBSERVED SPECIES');
      expect(c12FavHtml).not.toContain('AT THIS PATCH');
    }

    // Card 3: Equal-width centered orange label pills and single-line spotlight headings
    expect(c3Html).toContain('w-[120px] flex flex-col items-center justify-center text-center');
    if (c3.spotlightPair?.some((n) => n.badge === 'FARTHEST DISTANCE IN ONE OUTING')) {
      expect(c3Html).toContain('FARTHEST DISTANCE IN ONE OUTING');
      expect(c3Html).toContain('whitespace-nowrap');
    }

    // Card 7: Biggest Flock appends localized unit ('individuals' / 'individuos') immediately after dynamic count
    const c7Flock = byId.get('biggest_flock');
    if (c7Flock) {
      const c7EnHtml = renderStoryCardBody(c7Flock);
      expect(c7EnHtml).toContain(c7Flock.heroStat.value);
      expect(c7EnHtml).toContain('individuals');

      const c7EsHtml = renderStoryCardBody({ ...c7Flock, locale: 'es-419' });
      expect(c7EsHtml).toContain(c7Flock.heroStat.value);
      expect(c7EsHtml).toContain('individuos');
    }

    // Card 8: Uniform-width Species and Checklists pills with increased vertical pill gap
    const c8 = byId.get('family_diversity');
    if (c8) {
      const c8Html = renderStoryCardBody(c8);
      expect(c8Html).toContain('w-[92px]');
      expect(c8Html).toContain('gap-[6px]');
    }

    // Card 9: LIFERS + New Species Recorded + FIRST/LAST LIFER OF THE YEAR with 1 species each, date-only pills, and metric before title
    const c9 = byId.get('first_and_final_lifer');
    if (c9) {
      const c9Html = renderStoryCardBody(c9);
      expect(c9Html).toMatch(/>\s*LIFERS\s*</);
      expect(c9Html).toContain('New Species Recorded');
      expect(c9Html).toContain('FIRST LIFER OF THE YEAR');
      expect(c9Html).toContain('LAST LIFER OF THE YEAR');
      expect(c9Html).not.toContain('FINAL LIFER');
      expect(c9Html).not.toContain('TIED');
      expect(c9.spotlightPair?.[0]?.metricLabel).toBe('');
      expect(c9.spotlightPair?.[1]?.metricLabel).toBe('');
      expect(c9Html.indexOf(c9.heroStat.value)).toBeLessThan(c9Html.indexOf('LIFERS'));
    }

    // Card 11: Compact subtitle format without "Distinct Locations · Across" + equal-width Species/Lifers pills
    if (c11) {
      const c11Html = renderStoryCardBody(c11);
      expect(c11Html).toMatch(/\d+ locations?\./);
      expect(c11Html).not.toContain('Distinct Locations');
      expect(c11Html).toContain('w-[68px]');
    }

    // Card 13: Distinct Species Recorded fits on one line cleanly (no forced <br/>)
    if (c13) {
      const c13RenderHtml = renderStoryCardBody(c13);
      expect(c13RenderHtml).toContain('Distinct Species Recorded');
      expect(c13RenderHtml).not.toContain('Distinct Species<br/>Recorded');
    }

    // Card 15: Peak Species Day includes supporting location context
    if (c15 && c15.locationShowcase) {
      const c15Html = renderStoryCardBody(c15);
      expect(c15Html).toContain('Location');
      expect(c15Html).toContain(c15.locationShowcase.hotspotName);
    }

    // Decision 5: Cards 17 & 18 retain dawn sun & night crescent SVGs, move flag inline with hotspot, and remove flag-only badge
    for (const diurnalId of ['early_birder', 'night_owl'] as const) {
      const card = byId.get(diurnalId);
      if (!card) continue;
      const html = renderStoryCardBody(card);
      const bodyOnly = html.replace(/<header[\s\S]*?<\/header>/, '');
      expect(bodyOnly).toContain('<svg');
      expect(html).not.toContain(card.eyebrow);
      if (card.locationShowcase?.flagEmoji && card.locationShowcase.flagEmoji !== '🌐') {
        expect(html).toContain(
          `${card.locationShowcase.flagEmoji} ${card.locationShowcase.hotspotName}`
        );
      }
      expect(html).toContain('MOST NUMEROUS SPECIES');
      expect(html).not.toContain('MOST ABUNDANT');
      expect(html).not.toContain('IN THIS CHECKLIST');
    }

    // Decision 4: Card 19 finale avoids duplicating numbers between tagline and reflective narrative
    const c19 = byId.get('birding_personality')!;
    expect(c19.heroStat.unitLabel).toBeTruthy();
    expect(c19.narrative.length).toBeGreaterThan(40);
    // Ensure narrative does not copy standalone numeric counts from tagline (other than targetYear)
    const taglineNums = (c19.heroStat.unitLabel.match(/\b\d[\d,]*\b/g) ?? []).filter(
      (n) => n !== String(c19.targetYear)
    );
    for (const num of taglineNums) {
      expect(c19.narrative).not.toMatch(new RegExp(`\\b${num}\\b`));
    }
  });

  it('uses leap-year 366 denominator consistently on Card 1, breaks same-day Card 9 ties by checklist time when available, and ranks Card 15 big-day hotspot deterministically', () => {
    const leapCsv = [
      'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,Location,Location ID,Date,Time,Protocol,Duration (Min),All Obs Reported',
      'SL1,Rufous Hornero,Furnarius rufus,12050,2,AR-B,Site Alpha,L1,2024-02-29,07:30 AM,Traveling,60,1',
      'SL2,Rufous-collared Sparrow,Zonotrichia capensis,29810,3,AR-B,Site Beta,L2,2024-11-10,08:00 AM,Traveling,45,1',
      // Later afternoon checklist on Nov 10 adds Great Kiskadee (even though Pitangus has lower taxonomic order than Tanager below!)
      'SL3,Yellow-billed Cardinal,Paroaria capitata,32000,1,AR-B,Site Beta,L2,2024-11-10,08:00 AM,Traveling,45,1',
      'SL4,Great Kiskadee,Pitangus sulphuratus,15600,1,AR-B,Site Rich,L3,2024-11-10,04:15 PM,Traveling,30,1',
      'SL4,Blue-gray Tanager,Thraupis episcopus,31000,1,AR-B,Site Rich,L3,2024-11-10,04:15 PM,Traveling,30,1',
      'SL4,Southern House Wren,Troglodytes musculus,25000,1,AR-B,Site Rich,L3,2024-11-10,04:15 PM,Traveling,30,1'
    ].join('\n');

    const dataset = processCsvDataset(leapCsv, 'leap-year.csv');
    const metrics2024 = evaluateWrappedMetrics(dataset, 2024, 2026);
    const deck = buildWrappedStoryDeck(metrics2024);
    const byId = new Map(deck.cards.map((c) => [c.cardId, c]));

    // Card 1: 2024 is a leap year -> 2 / 366 and (2/366*100).toFixed(1) === "0.5"
    const c1 = byId.get('time_well_spent')!;
    expect(metrics2024.activeDaysAndStreak.value?.totalDaysInYear).toBe(366);
    expect(c1.heroStat.value).toBe('2 / 366');
    expect(c1.heroStat.unitLabel).toContain('0.5%');

    // Card 9: 2024-11-10 has morning lifers (08:00 AM) and afternoon lifers (04:15 PM) -> afternoon checklist wins last lifer!
    const c9 = byId.get('first_and_final_lifer')!;
    expect(c9.title).toBe('LIFERS');
    expect(c9.heroStat.unitLabel).toBe('New Species Recorded');
    expect(['Great Kiskadee', 'Blue-gray Tanager', 'Southern House Wren']).toContain(
      c9.spotlightPair?.[1]?.title
    );

    // Card 15: Big Day 2024-11-10 had Site Beta (2 sp) and Site Rich (3 sp) -> Site Rich wins primary hotspot!
    const c15 = byId.get('peak_species_day')!;
    expect(c15.locationShowcase?.hotspotName).toBe('Site Rich');
  });

  it('keeps Card 1 (your_year_in_feathers) as cream and avoids consecutive identical or same-green backgrounds across all 20 stories in canonical order', async () => {
    const deck = await buildFullDeckForTest();
    const byId = new Map(deck.cards.map((c) => [c.cardId, c]));
    const templateCard = deck.cards[0]!;
    const approvedTones = new Set([
      'cream',
      'forest',
      'ochre',
      'canopy',
      'golden',
      'twilight'
    ]);
    const greenTones = new Set(['forest', 'canopy']);

    expect(CANONICAL_STORY_ORDER).toHaveLength(20);
    expect(CANONICAL_STORY_ORDER[0]).toBe('your_year_in_feathers');

    const fullThemes = CANONICAL_STORY_ORDER.map((cardId, idx) => {
      const card = byId.get(cardId) ?? {
        ...templateCard,
        cardId,
        stepNumber: idx + 1,
        totalSteps: 20
      };
      const html = renderStoryCardBody(card);
      const match = html.match(/data-story-theme="([^"]+)"/);
      expect(match?.[1]).toBeTruthy();
      const tone = match![1]!;
      expect(approvedTones.has(tone)).toBe(true);
      return tone;
    });

    expect(fullThemes[0]).toBe('cream');

    for (let i = 1; i < fullThemes.length; i += 1) {
      const prev = fullThemes[i - 1]!;
      const curr = fullThemes[i]!;
      expect(curr).not.toBe(prev);
      expect(greenTones.has(prev) && greenTones.has(curr)).toBe(false);
    }

    const deckThemes = deck.cards.map((card) => {
      const html = renderStoryCardBody(card);
      const match = html.match(/data-story-theme="([^"]+)"/);
      return match![1]!;
    });
    expect(deckThemes[0]).toBe('cream');
    for (let i = 1; i < deckThemes.length; i += 1) {
      const prev = deckThemes[i - 1]!;
      const curr = deckThemes[i]!;
      expect(curr).not.toBe(prev);
      expect(greenTones.has(prev) && greenTones.has(curr)).toBe(false);
    }
  });

  it('resolves and verifies all six Birding Personality emblem assets for Card 20', () => {
    const expectedAssets = {
      horizon_seeker: 'assets/birding-personalities/01-horizon-seeker-swallow.webp',
      life_list_pioneer: 'assets/birding-personalities/02-life-list-pioneer-kingfisher.webp',
      local_guardian: 'assets/birding-personalities/03-local-guardian-robin.webp',
      relentless_streaker: 'assets/birding-personalities/04-relentless-streaker-woodpecker.webp',
      dawn_dusk_sentinel: 'assets/birding-personalities/05-dawn-dusk-sentinel-owl.webp',
      mindful_naturalist: 'assets/birding-personalities/06-mindful-naturalist-great-tit.webp'
    } as const;

    expect(BIRDING_PERSONALITY_BADGE_ASSETS).toEqual(expectedAssets);

    for (const [personaId, assetRelPath] of Object.entries(expectedAssets)) {
      const diskPath = resolve(__dirname, '../../public', assetRelPath);
      expect(existsSync(diskPath), `Missing asset file on disk: ${diskPath}`).toBe(true);
      const url = getBirdingPersonalityBadgeUrl(personaId as keyof typeof expectedAssets);
      expect(url).toContain(assetRelPath);
    }
  });

  it('renders complete unabridged narrative for all six personalities using the Card 30 Wrapped shell without line-clamp truncation', () => {
    const p = getMessages('en').personalities;
    const visualSlot = resolveCardVisualSlot('birding_personality');
    const personalityIds = [
      'horizon_seeker',
      'life_list_pioneer',
      'local_guardian',
      'relentless_streaker',
      'dawn_dusk_sentinel',
      'mindful_naturalist'
    ] as const;

    const fixtures: WrappedPersonaCard[] = personalityIds.map((personalityId) => ({
      archetype: 'persona_badge',
      cardId: 'birding_personality',
      targetYear: 2024,
      locale: 'en',
      visualSlot,
      personalityId,
      eyebrow: p.cardEyebrow,
      personaTitle: p.archetypes[personalityId].title,
      archetypeSubtitle: p.archetypes[personalityId].subtitle,
      tagline: p.archetypes[personalityId].subtitle,
      narrative: formatTemplate(p.archetypes[personalityId].descriptionTemplate, { year: 2024 }),
      stepNumber: 30,
      totalSteps: 30
    }));

    for (const fixture of fixtures) {
      const html = renderStoryCardBody(fixture);
      expect(html).toContain('data-wrapped-shell="true"');
      expect(html).toContain('data-story-card-id="birding_personality"');
      expect(html).toContain('data-editorial-position="29"');
      expect(html).toContain('data-wrapped-bg-id="16-violet-green-top-arcs"');
      expect(html).toContain('data-wrapped-accent-id="lavender"');
      expect(html).toContain(fixture.narrative);

      // Verify that the narrative paragraph itself does NOT have a line-clamp restriction
      const narrativeMatch = html.match(/<p\s+class="([^"]*wrapped-persona-narrative[^"]*)"[^>]*>/);
      expect(narrativeMatch, `Narrative paragraph missing in card ${fixture.personalityId}`).toBeTruthy();
      expect(narrativeMatch![1]).not.toContain('canonical-line-clamp');
      expect(narrativeMatch![0]).not.toContain('-webkit-line-clamp');

      const html4x5 = renderStoryCardBody(fixture, { format: '4:5' });
      expect(html4x5).toContain('is-wrapped-4-5');
      expect(html4x5).toContain('data-canonical-canvas="360x450"');
    }
  });

  it('renders consecutive positions (1, 2, 3...) on Card 8 (family_diversity) and Card 12 (where_you_looked_up) regardless of ties', () => {
    function extractRankNumbers(html: string): number[] {
      const matches = [...html.matchAll(/>#(\d+)</g)];
      return matches.map((m) => parseInt(m[1] ?? '0', 10));
    }

    const testScenarios = [
      {
        name: 'no ties (1, 2, 3)',
        entries: [
          { rank: 1, isTiedWithPrevious: false, primaryLabel: 'Item A', secondaryLabel: '', metricBadge: '10' },
          { rank: 2, isTiedWithPrevious: false, primaryLabel: 'Item B', secondaryLabel: '', metricBadge: '8' },
          { rank: 3, isTiedWithPrevious: false, primaryLabel: 'Item C', secondaryLabel: '', metricBadge: '5' }
        ],
        expected: [1, 2, 3]
      },
      {
        name: 'tie in first two positions (1, 1, 3)',
        entries: [
          { rank: 1, isTiedWithPrevious: false, primaryLabel: 'Item A', secondaryLabel: '', metricBadge: '10' },
          { rank: 1, isTiedWithPrevious: true, primaryLabel: 'Item B', secondaryLabel: '', metricBadge: '10' },
          { rank: 3, isTiedWithPrevious: false, primaryLabel: 'Item C', secondaryLabel: '', metricBadge: '5' }
        ],
        expected: [1, 2, 3]
      },
      {
        name: 'tie in subsequent positions (1, 2, 2)',
        entries: [
          { rank: 1, isTiedWithPrevious: false, primaryLabel: 'Item A', secondaryLabel: '', metricBadge: '10' },
          { rank: 2, isTiedWithPrevious: false, primaryLabel: 'Item B', secondaryLabel: '', metricBadge: '8' },
          { rank: 2, isTiedWithPrevious: true, primaryLabel: 'Item C', secondaryLabel: '', metricBadge: '8' }
        ],
        expected: [1, 2, 3]
      },
      {
        name: 'three-way tie (1, 1, 1)',
        entries: [
          { rank: 1, isTiedWithPrevious: false, primaryLabel: 'Item A', secondaryLabel: '', metricBadge: '10' },
          { rank: 1, isTiedWithPrevious: true, primaryLabel: 'Item B', secondaryLabel: '', metricBadge: '10' },
          { rank: 1, isTiedWithPrevious: true, primaryLabel: 'Item C', secondaryLabel: '', metricBadge: '10' }
        ],
        expected: [1, 2, 3]
      },
      {
        name: 'more than three elements with ties (1, 1, 3, 4)',
        entries: [
          { rank: 1, isTiedWithPrevious: false, primaryLabel: 'Item A', secondaryLabel: '', metricBadge: '10' },
          { rank: 1, isTiedWithPrevious: true, primaryLabel: 'Item B', secondaryLabel: '', metricBadge: '10' },
          { rank: 3, isTiedWithPrevious: false, primaryLabel: 'Item C', secondaryLabel: '', metricBadge: '5' },
          { rank: 4, isTiedWithPrevious: false, primaryLabel: 'Item D', secondaryLabel: '', metricBadge: '3' }
        ],
        expected: [1, 2, 3, 4]
      }
    ];

    for (const scenario of testScenarios) {
      // Test Card 8: family_diversity
      const card8 = {
        cardId: 'family_diversity' as const,
        targetYear: 2025,
        stepNumber: 8,
        totalSteps: 20,
        group: 'core' as const,
        layoutArchetype: 'hero_stat' as const,
        eyebrow: 'AVIAN LINEAGES',
        title: 'Family Diversity',
        narrative: '',
        backgroundHex: '#174B3A' as const,
        motifId: 'botanical_seeds' as const,
        motifSvgMarkup: '',
        status: 'calculable' as const,
        isTiedLeader: false,
        heroStat: {
          value: '42 families',
          unitLabel: 'Families',
          supportingLine: ''
        },
        supportingPills: [],
        rankedList: scenario.entries,
        contextNote: null
      };
      const html8 = renderStoryCardBody(card8);
      expect(extractRankNumbers(html8), `Card 8 failed for scenario: ${scenario.name}`).toEqual(scenario.expected);

      // Test Card 12: where_you_looked_up
      const card12 = {
        cardId: 'where_you_looked_up' as const,
        targetYear: 2025,
        stepNumber: 12,
        totalSteps: 20,
        group: 'core' as const,
        layoutArchetype: 'world_map_footprint' as const,
        eyebrow: 'BIRDING FOOTPRINT',
        title: 'Where You Looked Up',
        narrative: '',
        backgroundHex: '#174B3A' as const,
        motifId: 'topographic_lines' as const,
        motifSvgMarkup: '',
        status: 'calculable' as const,
        isTiedLeader: false,
        heroStat: {
          value: '5',
          unitLabel: 'countries',
          supportingLine: ''
        },
        supportingPills: [],
        visitedCountryCodes: ['AR', 'BR', 'US'],
        topCountryCodes: ['AR', 'BR', 'US'],
        rankedList: scenario.entries,
        contextNote: null
      };
      const html12 = renderStoryCardBody(card12);
      expect(extractRankNumbers(html12), `Card 12 failed for scenario: ${scenario.name}`).toEqual(scenario.expected);
    }
  });
});
