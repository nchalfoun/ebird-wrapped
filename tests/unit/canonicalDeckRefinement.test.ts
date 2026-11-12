import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCsvTextFromZipBuffer } from '../../src/modules/02-zip-csv-parser/zipCsvParser';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { CANONICAL_STORY_FOOTER } from '../../src/modules/10-story-player/canonicalTopThreePrototype';
import { renderStoryCardBody } from '../../src/modules/10-story-player/storyPlayer';
import { processCsvDataset } from '../../src/modules/pipeline';

const PERSONAL_ZIP_PATH = resolve(
  __dirname,
  '../fixtures/.PrivateFixtures/personal-ebird-export.zip'
);
const EN_FIXTURE_PATH = resolve(__dirname, '../fixtures/synthetic-export-en.csv');

async function buildFullDeckForTest() {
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

      // Simplified centered header: eBird Wrapped + subdued year together with perched bird, no brand feather SVG
      const headerMatch = html.match(/<header[\s\S]*?<\/header>/);
      expect(headerMatch).toBeTruthy();
      expect(headerMatch?.[0]).toContain('justify-center');
      expect(headerMatch?.[0]).toContain('eBird Wrapped');
      expect(headerMatch?.[0]).toContain(String(card.targetYear));
      expect(headerMatch?.[0]).toContain('text-[17px]');
      expect(headerMatch?.[0]).toContain('text-[15px]');
      expect(headerMatch?.[0]).toContain('data-header-bird="true"');
      expect(headerMatch?.[0]).not.toContain('<svg');

      // Standardized 2-line footer without species-specific or Huashu attribution
      const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
      expect(footerMatch).toBeTruthy();
      expect(footerMatch?.[0]).toContain(CANONICAL_STORY_FOOTER.disclaimer);
      expect(footerMatch?.[0]).toContain(CANONICAL_STORY_FOOTER.url);
      expect(footerMatch?.[0]).not.toContain('Huashu');
      expect(footerMatch?.[0]).not.toContain('CC BY 4.0');

      // Every species sticker image uses canonical die-cut hydration attributes (excluding decorative header bird)
      const imgTags = (html.match(/<img\b[^>]*>/g) ?? []).filter(
        (img) => !img.includes('data-header-bird="true"')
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

    // Decision 3: Cards 5 & 15 anchor stickers beside named species + Card 15 compact 2-pill secondary row
    const c5 = byId.get('every_bird_counted');
    if (c5 && c5.spotlightPair?.[0] && c5.sticker?.imageUrl) {
      const c5Html = renderStoryCardBody(c5);
      const heroIdx = c5Html.indexOf(c5.heroStat.value);
      const speciesIdx = c5Html.indexOf(c5.spotlightPair[0].title);
      const stickerIdx = c5Html.indexOf('data-die-cut="true"');
      expect(speciesIdx).toBeGreaterThan(heroIdx);
      expect(stickerIdx).toBeGreaterThan(speciesIdx);
    }

    const c15 = byId.get('peak_species_day');
    if (c15 && c15.spotlightPair?.[0] && c15.spotlightPair?.[1]) {
      const c15Html = renderStoryCardBody(c15);
      expect(c15Html).not.toContain('LIFERS ON PEAK DAY');
      expect(c15Html).toContain('New Lifer');
      expect(c15Html).toContain('checklist');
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

    // Card 12: Favorite Patch removes redundant "AT THIS PATCH" suffix
    const c12Fav = byId.get('favorite_patch');
    if (c12Fav) {
      const c12FavHtml = renderStoryCardBody(c12Fav);
      expect(c12FavHtml).toContain('MOST OBSERVED SPECIES');
      expect(c12FavHtml).not.toContain('MOST OBSERVED SPECIES AT THIS PATCH');
    }

    // Card 3: Equal-width centered orange label pills and single-line spotlight headings
    expect(c3Html).toContain('w-[120px] flex flex-col items-center justify-center text-center');
    if (c3.spotlightPair?.some((n) => n.badge === 'FARTHEST DISTANCE IN ONE OUTING')) {
      expect(c3Html).toContain('FARTHEST DISTANCE IN ONE OUTING');
      expect(c3Html).toContain('whitespace-nowrap');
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
      expect(c15Html).toContain('Peak Day Location');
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
});
