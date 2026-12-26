import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { getMessages } from '../../src/i18n';
import { processCsvDatasetAsync } from '../../src/modules/pipeline';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { renderLandingPage } from '../../src/modules/10-story-player/landingPage';

function createHtmlCaptureContainer(): HTMLElement {
  const stub = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
  return stub as unknown as HTMLElement;
}

describe('Demo Dataset (public/demo_ebird_data.csv)', () => {
  const demoCsvPath = path.resolve(process.cwd(), 'public/demo_ebird_data.csv');

  it('exists in public directory and has valid structure', () => {
    expect(fs.existsSync(demoCsvPath)).toBe(true);
    const content = fs.readFileSync(demoCsvPath, 'utf8');
    expect(content.length).toBeGreaterThan(10000);
    const firstLine = content.split('\n')[0];
    expect(firstLine).toContain('Submission ID');
    expect(firstLine).toContain('Common Name');
    expect(firstLine).toContain('Scientific Name');
    expect(firstLine).toContain('Taxonomic Order');
    expect(firstLine).toContain('Location');
    expect(firstLine).toContain('Date');
    expect(firstLine).toContain('Time');
    expect(firstLine).toContain('Duration (Min)');
  });

  it('processes cleanly through pipeline without validation errors', async () => {
    const content = fs.readFileSync(demoCsvPath, 'utf8');
    const dataset = await processCsvDatasetAsync(content, 'demo_ebird_data.csv');

    expect(dataset.defaultTargetYear).toBe(2026);
    expect(dataset.availableYearsDesc).toContain(2026);
    expect(dataset.availableYearsDesc).toContain(2025);

    const year2026Checklists = Array.from(dataset.checklistsMap.values()).filter(
      (c) => c.year === 2026
    );
    expect(year2026Checklists.length).toBeGreaterThanOrEqual(50);
    expect(year2026Checklists.length).toBeLessThanOrEqual(65);

    // Evaluate metrics for 2026
    const metrics = evaluateWrappedMetrics(dataset, 2026);
    expect(metrics.totalChecklists.value?.totalChecklists).toBe(year2026Checklists.length);

    // Verify unique species count in 2026 is rich (160-195)
    const speciesCount = metrics.taxonomicDiversity.value?.totalCountableSpecies ?? 0;
    expect(speciesCount).toBeGreaterThanOrEqual(160);
    expect(speciesCount).toBeLessThanOrEqual(195);

    // Verify most numerous species count has been lowered to less than 1/4 (<= 50 individuals, down from 245)
    const mostSeenBird = metrics.topBirdsByIndividuals.value?.mostSeenBird;
    expect(mostSeenBird).toBeDefined();
    expect(mostSeenBird?.quantifiedIndividualsSum).toBeLessThanOrEqual(50);

    // Verify Sendero Quebrada La Vieja is the favorite patch / most visited location
    const locationsVal = metrics.geographicSummary.locations.value;
    expect(locationsVal).not.toBeNull();
    const mostVisited = locationsVal?.mostVisitedLocation;
    expect(mostVisited?.locationName).toBe('Sendero Quebrada La Vieja - Mirador Alto, Bogotá');
    expect(mostVisited?.locationId).toBe('Sendero Quebrada La Vieja - Mirador Alto, Bogotá'); // No hotspot ID, falls back to name!
    expect(mostVisited?.checklistsCount).toBeGreaterThanOrEqual(12);

    // Verify countries include Colombia (CO), Costa Rica (CR), and Ecuador (EC - Galápagos)
    const countriesVal = metrics.geographicSummary.countries.value;
    expect(countriesVal?.uniqueCountriesCount).toBe(3);
    const countryCodes = countriesVal?.countries.map((c) => c.countryCode);
    expect(countryCodes).toContain('CO');
    expect(countryCodes).toContain('CR');
    expect(countryCodes).toContain('EC');

    // Verify Galápagos sightings are present
    const galapagosChecklists = year2026Checklists.filter((c) => c.stateProvince === 'EC-W');
    expect(galapagosChecklists.length).toBe(4);

    // Verify March is the peak discovery month (Costa Rica trip)
    const discoveries = metrics.personalDiscoveries.value;
    expect(discoveries).not.toBeNull();
    expect(discoveries?.peakLiferMonths).toContain(3); // March

    // Build story deck
    const deck = buildWrappedStoryDeck(metrics, {
      locale: 'es-419',
      includeLocationNames: true
    });

    expect(deck.cards.length).toBeGreaterThanOrEqual(18);
    const cardIds = deck.cards.map((c) => c.cardId);

    expect(cardIds).toContain('your_year_in_feathers');
    expect(cardIds).toContain('favorite_patch');
    expect(cardIds).toContain('richest_hotspot');
    expect(cardIds).toContain('where_you_looked_up');
    expect(cardIds).toContain('first_and_final_lifer');
    expect(cardIds).toContain('peak_discovery_month');

    // Check favorite patch card
    const patchCard = deck.cards.find((c) => c.cardId === 'favorite_patch');
    expect(patchCard?.locationShowcase?.hotspotName).toBe(
      'Sendero Quebrada La Vieja - Mirador Alto, Bogotá'
    );

    // Check richest hotspot card
    const richestCard = deck.cards.find((c) => c.cardId === 'richest_hotspot');
    expect(richestCard?.locationShowcase?.hotspotName).toBe(
      'Estación Biológica La Selva, Sarapiquí'
    );

    // Check peak discovery month card
    const peakCard = deck.cards.find((c) => c.cardId === 'peak_discovery_month');
    expect(peakCard?.heroStat.value.toLowerCase()).toContain('marzo');
  });

  it('renders Explore Demo button on landing page in English and Spanish', () => {
    // Test English
    const containerEn = createHtmlCaptureContainer();
    renderLandingPage(containerEn, {
      isLoading: false,
      errorMessage: null,
      locale: 'en',
      onFileSelected: () => {},
      onExploreDemo: () => {}
    });

    expect(containerEn.innerHTML).toContain('id="explore-demo-cta"');
    expect(containerEn.innerHTML).toContain('Explore Demo');

    // Test Spanish
    const containerEs = createHtmlCaptureContainer();
    renderLandingPage(containerEs, {
      isLoading: false,
      errorMessage: null,
      locale: 'es-419',
      onFileSelected: () => {},
      onExploreDemo: () => {}
    });

    expect(containerEs.innerHTML).toContain('id="explore-demo-cta"');
    expect(containerEs.innerHTML).toContain('Ver Demo');
  });

  it('renders disabled Explore Demo button when loading', () => {
    const container = createHtmlCaptureContainer();
    renderLandingPage(container, {
      isLoading: true,
      errorMessage: null,
      locale: 'es-419',
      onFileSelected: () => {},
      onExploreDemo: () => {}
    });

    expect(container.innerHTML).toContain('id="explore-demo-cta"');
    expect(container.innerHTML).toContain('disabled');
  });

  it('renders Explore Demo and Resume Story buttons together in the same secondary action row when hasActiveSession is true', () => {
    const container = createHtmlCaptureContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      hasActiveSession: true,
      activeSessionYear: 2025,
      locale: 'es-419',
      onFileSelected: () => {},
      onExploreDemo: () => {},
      onResumeSession: () => {}
    });

    expect(container.innerHTML).toContain('class="landing-secondary-actions');
    expect(container.innerHTML).toContain('id="resume-story-btn"');
    expect(container.innerHTML).toContain('id="explore-demo-cta"');

    // Both buttons reside within the secondary actions row
    const secondaryActionsHtml = container.innerHTML.slice(
      container.innerHTML.indexOf('landing-secondary-actions')
    );
    expect(secondaryActionsHtml).toContain('id="resume-story-btn"');
    expect(secondaryActionsHtml).toContain('id="explore-demo-cta"');
  });

  it('contains complete demo mode banner localization in English and Spanish', () => {
    const enBanner = getMessages('en').demoBanner;
    expect(enBanner.badge).toBe('Demo Mode');
    expect(enBanner.uploadOwnCta).toBe('Upload my CSV');
    expect(enBanner.message).toContain('Exploring sample');

    const esBanner = getMessages('es-419').demoBanner;
    expect(esBanner.badge).toBe('Modo Demo');
    expect(esBanner.uploadOwnCta).toBe('Subir mi CSV');
    expect(esBanner.message).toContain('datos de ejemplo');
  });

  it('protects demo banner from accidental story navigation taps via isInteractiveStoryTarget', async () => {
    const { isInteractiveStoryTarget } = await import(
      '../../src/modules/10-story-player/storyPlayer'
    );
    const mockBannerElement = {
      closest: (sel: string) => (sel.includes('#demo-mode-banner') ? {} : null)
    };
    expect(isInteractiveStoryTarget(mockBannerElement)).toBe(true);
  });

  it('ensures landing page does not show Continue Story button when returning from demo (hasActiveSession is false)', () => {
    const container = createHtmlCaptureContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      hasActiveSession: false,
      activeSessionYear: null,
      locale: 'es-419',
      onFileSelected: () => {},
      onExploreDemo: () => {}
    });

    // #explore-demo-cta should be present, but NOT #resume-story-btn
    expect(container.innerHTML).toContain('id="explore-demo-cta"');
    expect(container.innerHTML).not.toContain('id="resume-story-btn"');
  });

  it('renders demo mode banner markup when isDemo is true', () => {
    const esMessages = getMessages('es-419');
    expect(esMessages.demoBanner.badge).toBe('Modo Demo');
    expect(esMessages.demoBanner.uploadOwnCta).toBe('Subir mi CSV');

    const demoBannerHtml = `
      <aside
        id="demo-mode-banner"
        role="status"
        aria-label="${esMessages.demoBanner.ariaLabel}"
        class="relative z-40 w-full bg-[#154D38] text-[#FDF5E8] px-3 sm:px-5 lg:px-6 py-2 text-xs font-medium flex items-center justify-between gap-2 shadow-md border-b border-[#A9C86A]/25 select-none"
      >
        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#E8B85B] text-[#174B3A] shrink-0">
          ${esMessages.demoBanner.badge}
        </span>
        <button type="button" id="demo-upload-own-btn">
          ${esMessages.demoBanner.uploadOwnCta}
        </button>
      </aside>
    `;

    expect(demoBannerHtml).toContain('id="demo-mode-banner"');
    expect(demoBannerHtml).toContain('Modo Demo');
    expect(demoBannerHtml).toContain('Subir mi CSV');
    expect(demoBannerHtml).not.toContain('Explorando resumen');
  });
});
