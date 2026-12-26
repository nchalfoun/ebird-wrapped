import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatHtmlTemplate, getMessages } from '../../src/i18n';
import { renderInfoPage, renderNestHomeIcon } from '../../src/modules/10-story-player/infoPages';
import { renderLandingPage } from '../../src/modules/10-story-player/landingPage';
import { renderNotFoundPage } from '../../src/modules/10-story-player/notFoundPage';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from '../../src/modules/10-story-player/siteFooter';
import {
  classifyStoryGesture,
  computeNextStoryIndex,
  formatRequiredFieldList,
  formatRequiredFieldName,
  formatStoryPositionCounter,
  getShareCompletionStatusMessage,
  isInteractiveStoryTarget,
  isAppRootPath,
  mountWrappedApp,
  recomputeStoryPlayerDeck,
  renderStoryCardBody,
  resolveAppView,
  resolveStoryTapZone,
  resolveViewFromHash,
  syncDocumentMetaDescription,
  syncDocumentMetaRobots,
  type StoryPlayerState
} from '../../src/modules/10-story-player/storyPlayer';
import {
  getUserPreferences,
  resetUserPreferences,
  setUserPreferences,
  SUPPORTED_SPECIES_PREFERENCES
} from '../../src/preferences/userPreferences';
import {
  loadRegionalSpeciesNames,
  loadTaxonomyCatalogs,
  resetTaxonomyCatalogCacheForTesting
} from '../../src/modules/07-taxonomy-resolver';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { processCsvDataset } from '../../src/modules/pipeline';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function createHtmlCaptureContainer(): HTMLElement {
  const stub = {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
  return stub as unknown as HTMLElement;
}

describe('Story Player & Global Footer Components', () => {
  it('renders the reusable global footer with required copyright, links, and disclaimer across tones without redundant Huashu attribution or standalone privacy button', () => {
    const tones = ['forest', 'ivory', 'dialog', 'landing'] as const;
    for (const tone of tones) {
      const html = renderGlobalFooter({ tone });
      expect(html).toContain('&copy; 2026 eBird Wrapped');
      expect(html).toContain('href="#/about"');
      expect(html).toContain('data-info-page="about"');
      expect(html).not.toContain('https://noeliachalfoun.com/');
      expect(html).toContain('Noelia Chalfoun');
      expect(html).toContain(
        'eBird Wrapped is an independent project and is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird.'
      );
      expect(html).toContain('How It Works');
      expect(html).toContain('Terms &amp; Conditions');
      expect(html).not.toContain('data-analytics-preferences="true"');
      expect(html).not.toContain('Privacy &amp; Analytics');
      expect(html).not.toContain('huashu-bird-sticker');
      expect(html).not.toContain('Huashu (CC BY 4.0)');
      if (tone === 'dialog') {
        expect(html).toContain('text-center');
        expect(html).toContain('justify-center');
        expect(html).not.toContain('text-left');
        expect(html).not.toContain('justify-start');
      }
      if (tone === 'landing') {
        expect(html).toContain('text-[10px] leading-tight');
      }
    }
  });

  it('centralizes landing, footer, and info page strings in the i18n dictionary and escapes templates safely', () => {
    const messages = getMessages('en');
    expect(messages.landing.titleLines).toEqual([
      'Your year. Your birds.',
      'Your story.'
    ]);
    expect(messages.landing.subtitle).toBe(
      'Your birding year transformed into a story worth sharing.'
    );
    expect(messages.landing.trustSignals).toBe('Free · No account required');
    expect(messages.landing.privacyStatement).toBe(
      'Your eBird data is processed directly in your browser.'
    );
    expect(messages.landing.privacyStatement).not.toContain('raw');
    expect(messages.footer.authorUrl).toBe('#/about');

    const interpolated = formatHtmlTemplate('<unsafe> & {link}', {
      link: '<a href="https://example.com">safe</a>'
    });
    expect(interpolated).toBe(
      '&lt;unsafe&gt; &amp; <a href="https://example.com">safe</a>'
    );
  });

  it('renders the landing page with a single unified supporting block below the CTA, exact approved order, and no Huashu attribution', () => {
    const container = createHtmlCaptureContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      onFileSelected: () => {}
    });

    const html = container.innerHTML;
    const ctaIdx = html.indexOf('id="create-wrapped-cta"');
    const blockIdx = html.indexOf('id="landing-supporting-block"');
    const trustIdx = html.indexOf('Free · No account required');
    const privacyIdx = html.indexOf(
      'Your eBird data is processed directly in your browser.'
    );
    const copyrightIdx = html.indexOf('&copy; 2026 eBird Wrapped');
    const navIdx = html.indexOf('How It Works');
    const disclaimerIdx = html.indexOf(
      'eBird Wrapped is an independent project and is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird.'
    );
    const groundIdx = html.indexOf('class="landing-ground');

    expect(ctaIdx).toBeGreaterThan(-1);
    expect(blockIdx).toBeGreaterThan(ctaIdx);
    expect(trustIdx).toBeGreaterThan(blockIdx);
    expect(privacyIdx).toBeGreaterThan(trustIdx);
    expect(copyrightIdx).toBeGreaterThan(privacyIdx);
    expect(navIdx).toBeGreaterThan(copyrightIdx);
    expect(disclaimerIdx).toBeGreaterThan(navIdx);
    expect(groundIdx).toBeGreaterThan(blockIdx);

    // Exactly one reusable global footer instance and one independence disclaimer
    expect(html.match(/data-global-footer="true"/g)).toHaveLength(1);
    expect(
      html.match(
        /eBird Wrapped is an independent project and is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird\./g
      )
    ).toHaveLength(1);

    // Approved HTML copy checks (including two-line headline, no comma after "year", and no "raw" / "100% Local" / Huashu footer on landing)
    expect(html).toContain('Your year. Your birds.');
    expect(html).toContain('Your story.');
    expect(html).toContain(
      'Your birding year transformed into a story worth sharing.'
    );
    expect(html).not.toContain('Free · 100% Local');
    expect(html).not.toContain('Your raw eBird');
    expect(html).toContain('href="#/about"');
    expect(html).toContain('data-info-page="about"');
    expect(html).not.toContain('https://noeliachalfoun.com/');
    expect(html).toContain('How It Works');
    expect(html).toContain('Terms &amp; Conditions');
    expect(html).not.toContain('huashu-bird-sticker');
    expect(html).not.toContain('Huashu (CC BY 4.0)');

    // No overlaid disclaimer element inside the ground illustration container
    expect(html).not.toContain('landing-disclaimer');
  });

  it('renders informational pages using the shared global footer and confines bird sticker attribution strictly to Terms & Conditions Artwork & Credits', () => {
    for (const page of ['about', 'how-it-works', 'terms'] as const) {
      const container = createHtmlCaptureContainer();
      renderInfoPage(container, {
        page,
        hasActiveSession: false,
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });
      expect(container.innerHTML.match(/data-global-footer="true"/g)).toHaveLength(1);
      expect(container.innerHTML).not.toContain('Privacy &amp; Analytics');
      const footerMatch = container.innerHTML.match(/<footer[\s\S]*?<\/footer>/);
      expect(footerMatch?.[0]).not.toContain('Huashu (CC BY 4.0)');
    }

    const termsContainer = createHtmlCaptureContainer();
    renderInfoPage(termsContainer, {
      page: 'terms',
      hasActiveSession: false,
      onGoHome: () => {},
      onResumeSession: () => {},
      onNavigatePage: () => {}
    });
    expect(termsContainer.innerHTML).toContain('Artwork &amp; Credits');
    expect(termsContainer.innerHTML).toContain(
      'Creative Commons Attribution 4.0 International (CC BY 4.0)'
    );
    expect(termsContainer.innerHTML).toContain('huashu-bird-sticker');
  });

  it('renders Backgrounds Supply attribution inside Artwork & Credits in English and Spanish with external link opening in a new tab', () => {
    const enContainer = createHtmlCaptureContainer();
    renderInfoPage(enContainer, {
      page: 'terms',
      locale: 'en',
      hasActiveSession: false,
      onGoHome: () => {},
      onResumeSession: () => {},
      onNavigatePage: () => {}
    });
    expect(enContainer.innerHTML).not.toContain('>Backgrounds</h3>');
    expect(enContainer.innerHTML).toContain(
      'Background gradients created with <a href="https://backgrounds.supply/tools/spotify-wrapped-template" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors">Backgrounds Supply</a>.'
    );

    const esContainer = createHtmlCaptureContainer();
    renderInfoPage(esContainer, {
      page: 'terms',
      locale: 'es-419',
      hasActiveSession: false,
      onGoHome: () => {},
      onResumeSession: () => {},
      onNavigatePage: () => {}
    });
    expect(esContainer.innerHTML).not.toContain('>Fondos</h3>');
    expect(esContainer.innerHTML).toContain(
      'Fondos creados con <a href="https://backgrounds.supply/tools/spotify-wrapped-template" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors">Backgrounds Supply</a>.'
    );
  });

  it('renders the How It Works page with "How It Works" as main heading and "3. How to Share Your Wrapped" as step 3 heading', () => {
    const container = createHtmlCaptureContainer();
    renderInfoPage(container, {
      page: 'how-it-works',
      hasActiveSession: false,
      onGoHome: () => {},
      onResumeSession: () => {},
      onNavigatePage: () => {}
    });

    const html = container.innerHTML;
    expect(html).toMatch(/<h1[^>]*>\s*How It Works\s*<\/h1>/);
    expect(html).toContain('1. Download Your eBird Data');
    expect(html).toContain('2. Upload Your Data');
    expect(html).toContain('3. Choose Your Language &amp; Species Names');
    expect(html).toContain('4. Discover Your Year of Birding');
    expect(html).toMatch(/<h2[^>]*>\s*5\. Share Your Wrapped\s*<\/h2>/);
    expect(html).toContain('https://ebird.org/downloadMyData');
  });

  it('renders the About eBird Wrapped page with approved copy, More about me links, and hash routing', () => {
    const container = createHtmlCaptureContainer();
    renderInfoPage(container, {
      page: 'about',
      hasActiveSession: true,
      sessionYear: 2025,
      onGoHome: () => {},
      onResumeSession: () => {},
      onNavigatePage: () => {}
    });

    const html = container.innerHTML;
    expect(html).toContain('About eBird Wrapped');
    expect(html).not.toContain('Hi! I&#39;m Noelia.');
    expect(html).toContain(
      'eBird Wrapped was created as a personal project, inspired by two things I love: observing birds and building digital experiences.'
    );
    expect(html).toContain('So I built it myself.');
    expect(html).toContain(
      'eBird Wrapped is an independent project, built with curiosity, creativity, and a lot of love for birds. It&#39;s free to use, and I hope it makes looking back on your year a little more special.'
    );
    expect(html).toContain('More about me');
    expect(html).toContain('https://noeliachalfoun.com/');
    expect(html).toContain('https://www.instagram.com/noeliachalfoun');
    expect(html).toContain('https://github.com/nchalfoun');
    expect(html).toContain('>Portfolio</a>');
    expect(html).toContain('>Instagram</a>');
    expect(html).toContain('>GitHub</a>');
    expect(html).toContain('Return to 2025 Story');

    expect(resolveViewFromHash('#/about')).toBe('about');
    expect(resolveViewFromHash('#/about/')).toBe('about');
    expect(resolveViewFromHash('#/how-it-works')).toBe('how-it-works');
    expect(resolveViewFromHash('#/terms')).toBe('terms');
    expect(resolveViewFromHash('#/preview-personalities')).toBe('not-found');
    expect(resolveViewFromHash('#/dev/personalities')).toBe('not-found');
    expect(resolveViewFromHash('')).toBe('landing');
    expect(resolveViewFromHash('#')).toBe('landing');
    expect(resolveViewFromHash('#/')).toBe('landing');
    expect(resolveViewFromHash('#/unknown-route')).toBe('not-found');
    expect(resolveViewFromHash('#/404')).toBe('not-found');

    const navigatedPages: InfoPageId[] = [];
    let prevented = false;
    const fakeAuthorLink = {
      dataset: { infoPage: 'about' },
      addEventListener: (
        _event: string,
        handler: (ev: { preventDefault: () => void }) => void
      ) => {
        handler({
          preventDefault: () => {
            prevented = true;
          }
        });
      }
    };
    const fakeRoot = {
      querySelectorAll: () => [fakeAuthorLink]
    } as unknown as ParentNode;
    bindGlobalFooterLinks(fakeRoot, (page) => navigatedPages.push(page));
    expect(prevented).toBe(true);
    expect(navigatedPages).toEqual(['about']);
  });

  it('renders an original SVG nest home icon containing eggs without emoji characters', () => {
    const svg = renderNestHomeIcon();
    expect(svg).toContain('<svg');
    expect(svg).toContain('<ellipse');
    expect(svg).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  it('renders standalone story cards without player overlay controls or pagination chrome', () => {
    const csv = readFileSync(
      resolve(__dirname, '../fixtures/synthetic-export-en.csv'),
      'utf-8'
    );
    const dataset = processCsvDataset(csv, 'synthetic-export-en.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025, 2025);
    const deck = buildWrappedStoryDeck(metrics);

    for (const card of deck.cards) {
      const html = renderStoryCardBody(card);
      expect(html).not.toContain('home-btn');
      expect(html).not.toContain('prev-story-btn');
      expect(html).not.toContain('next-story-btn');
      expect(html).not.toContain('share-story-btn');
      expect(html).not.toContain('about-credits-btn');
      expect(html).not.toContain('Story progress');
    }

    const finaleCard = deck.cards[deck.cards.length - 1]!;
    const finaleLiveHtml = renderStoryCardBody(finaleCard, {
      showAboutCreditsTrigger: true,
      aboutCreditsLabel: 'About & Credits'
    });
    expect(finaleLiveHtml).toContain('id="story-about-credits-btn"');
    expect(finaleLiveHtml).toContain('data-no-story-tap="true"');
    expect(finaleLiveHtml).toContain('About &amp; Credits');
  });

  it('resolves Instagram Stories 35% / 30% / 35% tap zones, swipe vs tap conflict guards, interactive target exclusions, and first/last boundaries', () => {
    const rect = { left: 100, width: 400 };
    // Left 35% (< 100 + 140 = 240)
    expect(resolveStoryTapZone(120, rect)).toBe('prev');
    expect(resolveStoryTapZone(239, rect)).toBe('prev');
    // Left outside card on desktop
    expect(resolveStoryTapZone(40, rect)).toBe('prev');
    // Center 30% (240..360)
    expect(resolveStoryTapZone(240, rect)).toBe('none');
    expect(resolveStoryTapZone(300, rect)).toBe('none');
    expect(resolveStoryTapZone(360, rect)).toBe('none');
    // Right 35% (> 360)
    expect(resolveStoryTapZone(361, rect)).toBe('next');
    expect(resolveStoryTapZone(490, rect)).toBe('next');
    // Right outside card on desktop
    expect(resolveStoryTapZone(560, rect)).toBe('next');
    expect(resolveStoryTapZone(100, { left: 0, width: 0 })).toBe('none');

    // Horizontal swipe vs vertical scroll vs tap classification
    expect(classifyStoryGesture(-80, 10)).toBe('swipe_next');
    expect(classifyStoryGesture(80, -12)).toBe('swipe_prev');
    expect(classifyStoryGesture(6, -70)).toBe('scroll_or_drag');
    expect(classifyStoryGesture(24, 20)).toBe('scroll_or_drag');
    expect(classifyStoryGesture(2, 3, 22)).toBe('scroll_or_drag');
    expect(classifyStoryGesture(3, -4, 5)).toBe('tap');

    // Interactive target protection (Share button, About & Credits control, nav links)
    expect(
      isInteractiveStoryTarget({ closest: (sel: string) => (sel.includes('button') ? {} : null) })
    ).toBe(true);
    expect(
      isInteractiveStoryTarget({ closest: () => null })
    ).toBe(false);
    expect(isInteractiveStoryTarget(null)).toBe(false);

    // First and last story boundaries must not wrap or restart
    expect(computeNextStoryIndex(0, 19, 'prev')).toBe(0);
    expect(computeNextStoryIndex(0, 19, 'next')).toBe(1);
    expect(computeNextStoryIndex(18, 19, 'next')).toBe(18);
    expect(computeNextStoryIndex(18, 19, 'prev')).toBe(17);

    // Simple text story position counter formatting
    expect(formatStoryPositionCounter(0, 19)).toBe('1 / 19');
    expect(formatStoryPositionCounter(1, 19)).toBe('2 / 19');
    expect(formatStoryPositionCounter(18, 19)).toBe('19 / 19');
    expect(formatStoryPositionCounter(-2, 19)).toBe('1 / 19');
    expect(formatStoryPositionCounter(40, 19)).toBe('19 / 19');
    expect(formatStoryPositionCounter(0, 0)).toBe('0 / 0');

    // 20-story Previous/Next traversal and 1/20..20/20 counter progression
    let idx = 0;
    const forwardVisited = [idx];
    const forwardCounters = [formatStoryPositionCounter(idx, 20)];
    for (let step = 0; step < 19; step += 1) {
      idx = computeNextStoryIndex(idx, 20, 'next');
      forwardVisited.push(idx);
      forwardCounters.push(formatStoryPositionCounter(idx, 20));
    }
    expect(forwardVisited).toEqual(Array.from({ length: 20 }, (_, i) => i));
    expect(forwardCounters[0]).toBe('1 / 20');
    expect(forwardCounters[19]).toBe('20 / 20');
    expect(computeNextStoryIndex(19, 20, 'next')).toBe(19);

    const backwardVisited = [idx];
    for (let step = 0; step < 19; step += 1) {
      idx = computeNextStoryIndex(idx, 20, 'prev');
      backwardVisited.push(idx);
    }
    expect(backwardVisited).toEqual(
      Array.from({ length: 20 }, (_, i) => 19 - i)
    );
    expect(computeNextStoryIndex(0, 20, 'prev')).toBe(0);
  });

  it('omits the floating "Story card shared" pill after Web Share while preserving download fallback status', () => {
    expect(getShareCompletionStatusMessage('web_share')).toBeNull();
    expect(getShareCompletionStatusMessage('download_fallback')).toBe(
      'Story card saved as PNG'
    );
  });

  describe('Stage 1 Architecture & State Layer Updates', () => {
    beforeEach(() => {
      resetUserPreferences();
    });

    afterEach(() => {
      resetUserPreferences();
    });

    it('caches annual metrics in StoryPlayerState and reuses them on presentation preference updates without recalculation', () => {
      const csv = readFileSync(
        resolve(__dirname, '../fixtures/synthetic-export-en.csv'),
        'utf-8'
      );
      const dataset = processCsvDataset(csv, 'synthetic-export-en.csv');

      const state: StoryPlayerState = {
        dataset,
        selectedYear: 2025,
        metrics: null,
        currentCardIndex: 2,
        deck: null,
        activeView: 'story',
        isLoading: false,
        isExporting: false,
        shareStatusMessage: null,
        errorMessage: null
      };

      // 1. Initial computation evaluates metrics when missing
      recomputeStoryPlayerDeck(state);
      expect(state.metrics).not.toBeNull();
      expect(state.deck).not.toBeNull();
      expect(state.metrics?.targetYear).toBe(2025);
      expect(state.currentCardIndex).toBe(2);

      const cachedMetricsRef = state.metrics;
      const initialCardsCount = state.deck!.cards.length;

      // 2. Change presentation preferences (interface language & species regional variant)
      setUserPreferences({
        interfaceLocale: 'es-419',
        speciesNamePreference: 'es-AR'
      });

      // 3. Recompute deck with updated preferences
      recomputeStoryPlayerDeck(state);

      // Verify cached metrics reference is strictly identical (NO re-evaluation of statistics)
      expect(state.metrics).toBe(cachedMetricsRef);
      // Story position preserved
      expect(state.currentCardIndex).toBe(2);
      // Deck is re-built with active preferences
      expect(state.deck).not.toBeNull();
      expect(state.deck!.cards.length).toBe(initialCardsCount);

      // Verify calculations / metrics unchanged
      expect(state.metrics?.targetYear).toBe(2025);
      expect(state.metrics?.totalChecklists.value?.totalChecklists).toBe(
        cachedMetricsRef?.totalChecklists.value?.totalChecklists
      );
      expect(state.metrics?.taxonomicDiversity.value?.totalCountableSpecies).toBe(
        cachedMetricsRef?.taxonomicDiversity.value?.totalCountableSpecies
      );

      // 4. Change selected birding year -> metrics MUST be recomputed
      state.selectedYear = 2024;
      recomputeStoryPlayerDeck(state);

      // Metrics recalculated for target year 2024
      expect(state.metrics).not.toBe(cachedMetricsRef);
      expect(state.metrics?.targetYear).toBe(2024);
    });

    it('passes active locale to getShareCompletionStatusMessage and returns localized toasts', () => {
      const enToast = getShareCompletionStatusMessage('download_fallback', 'en');
      const esToast = getShareCompletionStatusMessage('download_fallback', 'es-419');

      expect(enToast).toBe(getMessages('en').player.shareSuccessToast);
      expect(esToast).toBe(getMessages('es-419').player.shareSuccessToast);
      expect(getShareCompletionStatusMessage('web_share', 'es-419')).toBeNull();
    });

    it('dynamically refreshes player UI messages, accessible labels, document title, and lang on locale changes without reload', () => {
      const origDoc = globalThis.document;
      const origWin = globalThis.window;

      const docListeners: Record<string, Function[]> = {};
      const winListeners: Record<string, Function[]> = {};

      const mockDocElement = {
        lang: 'en',
        removeAttribute: vi.fn(),
        setAttribute: vi.fn()
      };

      const mockBody = {
        classList: {
          add: vi.fn(),
          remove: vi.fn()
        },
        setAttribute: vi.fn(),
        removeAttribute: vi.fn()
      };

      let currentDocTitle = '';
      let metaContent = getMessages('en').document.description;
      const mockMetaElement = {
        name: 'description',
        getAttribute: vi.fn((attr: string) => (attr === 'content' ? metaContent : null)),
        setAttribute: vi.fn((attr: string, val: string) => {
          if (attr === 'content') {
            metaContent = val;
          }
        })
      };

      const mockDocument = {
        get title() {
          return currentDocTitle;
        },
        set title(t: string) {
          currentDocTitle = t;
        },
        documentElement: mockDocElement,
        body: mockBody,
        activeElement: null,
        querySelector: vi.fn((selector: string) => {
          if (selector === 'meta[name="description"]') {
            return mockMetaElement;
          }
          return null;
        }),
        addEventListener: (event: string, fn: Function) => {
          docListeners[event] = docListeners[event] || [];
          docListeners[event].push(fn);
        }
      };

      const mockWindow = {
        location: { hash: '', pathname: '/', search: '' },
        addEventListener: (event: string, fn: Function) => {
          winListeners[event] = winListeners[event] || [];
          winListeners[event].push(fn);
        },
        removeEventListener: vi.fn(),
        scrollTo: vi.fn(),
        setTimeout: (fn: Function) => setTimeout(fn, 0),
        clearTimeout: (id: unknown) => clearTimeout(id as any)
      };

      (globalThis as unknown as Record<string, unknown>).document = mockDocument;
      (globalThis as unknown as Record<string, unknown>).window = mockWindow;

      try {
        let containerHtml = '';
        const mockElement = () => ({
          addEventListener: vi.fn(),
          focus: vi.fn(),
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        });

        const rootContainer = {
          get innerHTML() {
            return containerHtml;
          },
          set innerHTML(val: string) {
            containerHtml = val;
          },
          querySelector: () => mockElement(),
          querySelectorAll: () => [mockElement(), mockElement()],
          parentElement: null
        } as unknown as HTMLElement;

        // Mount the app while in default 'en' locale
        resetUserPreferences();
        const unmount = mountWrappedApp(rootContainer);

        expect(mockDocument.documentElement.lang).toBe('en');
        expect(mockDocument.title).toBe(getMessages('en').document.title);
        expect(metaContent).toBe(getMessages('en').document.description);
        expect(containerHtml).toContain(getMessages('en').landing.ctaLabel);
        expect(containerHtml).toContain(getMessages('en').landing.subtitle);

        // Dynamically change interfaceLocale to 'es-419'
        setUserPreferences({ interfaceLocale: 'es-419' });

        // Document language, title and meta description updated immediately without reload
        expect(mockDocument.documentElement.lang).toBe('es-419');
        expect(mockDocument.title).toBe(getMessages('es-419').document.title);
        expect(metaContent).toBe(getMessages('es-419').document.description);
        // Rendered view updated with Spanish messages
        expect(containerHtml).toContain(getMessages('es-419').landing.ctaLabel);
        expect(containerHtml).toContain(getMessages('es-419').landing.subtitle);

        // Switch back to 'en'
        setUserPreferences({ interfaceLocale: 'en' });
        expect(mockDocument.documentElement.lang).toBe('en');
        expect(mockDocument.title).toBe(getMessages('en').document.title);
        expect(metaContent).toBe(getMessages('en').document.description);
        expect(containerHtml).toContain(getMessages('en').landing.ctaLabel);

        unmount();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    });

    it('renders independent Interface Language and Common Name Language selectors in How It Works with human-readable labels, auto-save note, and loading/error retry states', () => {
      const handlers: Record<string, Record<string, (ev?: unknown) => void>> = {};
      const container = {
        innerHTML: '',
        querySelector: (selector: string) => {
          return {
            value: '',
            addEventListener: (event: string, fn: (ev?: unknown) => void) => {
              handlers[selector] = handlers[selector] ?? {};
              handlers[selector]![event] = fn;
            }
          };
        },
        querySelectorAll: () => []
      } as unknown as HTMLElement;

      setUserPreferences({
        interfaceLocale: 'en',
        speciesNamePreference: 'es-AR'
      });

      renderInfoPage(container, {
        page: 'how-it-works',
        hasActiveSession: false,
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });

      const html = container.innerHTML;
      expect(html).toContain('id="how-it-works-language-preferences"');
      expect(html).toContain('id="interface-language-select"');
      expect(html).toContain('id="common-name-language-select"');
      expect(html).toContain('Interface Language');
      expect(html).toContain('Common Name Language');
      expect(html).toContain('Your preferences are saved automatically on this device.');

      // Verify selected states match active preferences (en interface + es-AR bird names)
      expect(html).toContain('<option value="en" selected>English</option>');
      expect(html).toContain('<option value="es-419">Español</option>');
      expect(html).toContain('<option value="es-AR" selected>Spanish (Argentina)</option>');
      expect(html).toContain('<option value="es-419">Spanish (Global)</option>');
      expect(html).toContain('<option value="es-MX">Spanish (Mexico)</option>');
      expect(html).toContain('<option value="scientific">Scientific (Latin)</option>');

      // Verify all 19 supported species preferences exist as <option> values and no raw technical codes appear as visible labels
      for (const pref of SUPPORTED_SPECIES_PREFERENCES) {
        expect(html).toContain(`value="${pref}"`);
      }
      const optionLabels = Array.from(
        html.matchAll(/<option value="[^"]+"(?:\s+selected)?>([^<]+)<\/option>/g),
        (m) => m[1]!
      );
      expect(optionLabels).toHaveLength(2 + SUPPORTED_SPECIES_PREFERENCES.length);
      for (const label of optionLabels) {
        expect(label).not.toMatch(/^es-[A-Z0-9]+$/);
      }

      // Changing Common Name Language via selector updates only speciesNamePreference
      handlers['#common-name-language-select']?.change?.({
        currentTarget: { value: 'es-MX' }
      });
      expect(getUserPreferences().interfaceLocale).toBe('en');
      expect(getUserPreferences().speciesNamePreference).toBe('es-MX');
      expect(getUserPreferences().manualSpeciesChoice).toBe(true);

      // Changing Interface Language via selector updates only interfaceLocale
      handlers['#interface-language-select']?.change?.({
        currentTarget: { value: 'es-419' }
      });
      expect(getUserPreferences().interfaceLocale).toBe('es-419');
      expect(getUserPreferences().speciesNamePreference).toBe('es-MX');
      expect(getUserPreferences().manualInterfaceChoice).toBe(true);

      // Re-render in Spanish with loading and error states
      renderInfoPage(container, {
        page: 'how-it-works',
        hasActiveSession: false,
        regionalCatalogLoadState: 'loading',
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });
      expect(container.innerHTML).toContain('Idioma de la interfaz');
      expect(container.innerHTML).toContain('Idioma de nombres comunes');
      expect(container.innerHTML).toContain('<option value="es-MX" selected>Español (México)</option>');
      expect(container.innerHTML).toContain('id="regional-catalog-status"');
      expect(container.innerHTML).toContain('Cargando nombres regionales de aves…');

      let retried = false;
      renderInfoPage(container, {
        page: 'how-it-works',
        hasActiveSession: false,
        regionalCatalogLoadState: 'error',
        onRetryRegionalCatalog: () => {
          retried = true;
        },
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });
      expect(container.innerHTML).toContain('id="regional-catalog-error"');
      expect(container.innerHTML).toContain('id="retry-regional-catalog-btn"');
      handlers['#retry-regional-catalog-btn']?.click?.();
      expect(retried).toBe(true);
    });

    it('immediately updates common names across story cards when switching variants, keeps global Spanish fallback while a regional delta loads, and recovers on retry', async () => {
      resetTaxonomyCatalogCacheForTesting();
      await loadTaxonomyCatalogs();

      const csv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers',
        'S1,Southern Lapwing,Vanellus chilensis,5400,6,AR-C,CABA,L1,Reserva Costanera,-34.6,-58.35,2025-05-10,08:00 AM,eBird - Traveling Count,60,1,2.0,,1,,,,'
      ].join('\n');
      const dataset = processCsvDataset(csv, 'test.csv');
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

      const findTopThree = () => {
        const card = state.deck!.cards.find((c) => c.cardId === 'top_three_frequent');
        expect(card?.archetype).toBe('ranked_list');
        if (!card || card.archetype !== 'ranked_list') {
          throw new Error('Expected ranked_list card for top_three_frequent');
        }
        return card;
      };

      // 1. Interface in English + Common Names in Argentine Spanish
      setUserPreferences({ interfaceLocale: 'en', speciesNamePreference: 'es-AR' });
      recomputeStoryPlayerDeck(state);
      const topCardAr = findTopThree();
      expect(topCardAr.title).toBe('Most Frequently Encountered');
      expect(topCardAr.items[0]?.primaryLabel).toBe('Tero');

      // 2. Interface in Spanish + Common Names in English
      setUserPreferences({ interfaceLocale: 'es-419', speciesNamePreference: 'en' });
      recomputeStoryPlayerDeck(state);
      const topCardEn = findTopThree();
      expect(topCardEn.title).toBe('Especies Más Observadas');
      expect(topCardEn.items[0]?.primaryLabel).toBe('Southern Lapwing');

      // 3. Switch to Chilean Spanish ('es-CL') BEFORE its delta is loaded -> valid global Spanish fallback ('Avefría tero')
      setUserPreferences({ speciesNamePreference: 'es-CL' });
      recomputeStoryPlayerDeck(state);
      const topCardBeforeDelta = findTopThree();
      expect(topCardBeforeDelta.items[0]?.primaryLabel).toBe('Avefría tero');

      // Simulate failed regional delta download -> fallback stays intact ('Avefría tero')
      const failed = await loadRegionalSpeciesNames('es-CL', {
        payload: { metadata: {}, names: undefined as unknown as Record<string, string> }
      });
      expect(failed).toBe(false);
      recomputeStoryPlayerDeck(state);
      expect(findTopThree().items[0]?.primaryLabel).toBe('Avefría tero');

      // Retry loading the regional delta -> updates immediately to Chilean common name ('Queltehue común')
      const loaded = await loadRegionalSpeciesNames('es-CL');
      expect(loaded).toBe(true);
      recomputeStoryPlayerDeck(state);
      const topCardAfterDelta = findTopThree();
      expect(topCardAfterDelta.items[0]?.primaryLabel).toBe('Queltehue común');
      expect(topCardAfterDelta.items[0]?.secondaryLabel).toBe('Vanellus chilensis');
    });

    it('synchronizes meta description without duplicating tags and handles missing or non-DOM environments', () => {
      // 1. When existing meta tag is found, updates content in place without creating new tags
      const existingMeta = {
        setAttribute: vi.fn(),
        getAttribute: vi.fn().mockReturnValue('old')
      };
      const appendChildSpy = vi.fn();
      const createElementSpy = vi.fn();

      const origDoc = globalThis.document;
      try {
        (globalThis as unknown as Record<string, unknown>).document = {
          querySelector: vi.fn().mockReturnValue(existingMeta),
          head: { appendChild: appendChildSpy },
          createElement: createElementSpy
        };

        syncDocumentMetaDescription('New Description');
        expect(existingMeta.setAttribute).toHaveBeenCalledWith('content', 'New Description');
        expect(appendChildSpy).not.toHaveBeenCalled();
        expect(createElementSpy).not.toHaveBeenCalled();

        // 2. When meta tag does not exist, creates it once on head
        const createdMeta = { name: '', content: '' };
        (globalThis as unknown as Record<string, unknown>).document = {
          querySelector: vi.fn().mockReturnValue(null),
          head: { appendChild: appendChildSpy },
          createElement: vi.fn().mockReturnValue(createdMeta)
        };

        syncDocumentMetaDescription('Created Description');
        expect(createdMeta.name).toBe('description');
        expect(createdMeta.content).toBe('Created Description');
        expect(appendChildSpy).toHaveBeenCalledWith(createdMeta);

        // 3. Graceful handling when document is undefined or lacks querySelector
        (globalThis as unknown as Record<string, unknown>).document = undefined;
        expect(() => syncDocumentMetaDescription('any')).not.toThrow();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
      }
    });

    it('verifies static index.html has exact canonical title, English meta description, JSON-LD, noscript, and sr-only semantic block', async () => {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');
      const htmlPath = path.resolve(process.cwd(), 'index.html');
      const htmlContent = await fs.readFile(htmlPath, 'utf-8');

      expect(htmlContent).toContain(
        '<title>eBird Wrapped – Year in Birding Story &amp; MyEBirdData Visualizer</title>'
      );
      expect(htmlContent).toContain(
        'content="Turn your eBird ZIP or CSV export into a personalized year-in-birding story. Explore lifers, AVONET &amp; IUCN standouts, birder archetypes, and shareable cards—100% private in-browser."'
      );
      // Ensure only one meta description tag exists in index.html
      const occurrences = (htmlContent.match(/name="description"/g) || []).length;
      expect(occurrences).toBe(1);

      // Verify JSON-LD WebApplication schema
      const jsonLdMatch = htmlContent.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
      );
      expect(jsonLdMatch).not.toBeNull();
      const jsonLd = JSON.parse(jsonLdMatch![1]!);
      expect(jsonLd['@context']).toBe('https://schema.org');
      expect(jsonLd['@type']).toBe('WebApplication');
      expect(jsonLd.name).toBe('eBird Wrapped');
      expect(jsonLd.url).toBe('https://noeliachalfoun.com/ebirdwrapped/');
      expect(jsonLd.applicationCategory).toBe('UtilitiesApplication');
      expect(jsonLd.operatingSystem).toBe('Any');
      expect(jsonLd.isAccessibleForFree).toBe(true);
      expect(jsonLd.inLanguage).toEqual(['en', 'es']);

      // Verify noscript and sr-only blocks exist without mentioning a fixed card count
      expect(htmlContent).toContain('<noscript>');
      expect(htmlContent).toContain('MyEBirdData.zip');
      expect(htmlContent).toContain('class="sr-only"');
      expect(htmlContent).toContain('AVONET');
      expect(htmlContent).toContain('IUCN Red List');
      expect(htmlContent).toContain('Birder Archetypes');
      expect(htmlContent).not.toMatch(/20[- ]card/i);
    });

    it('verifies public/sitemap.xml and public/robots.txt SEO directives', async () => {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');
      const sitemap = await fs.readFile(
        path.resolve(process.cwd(), 'public/sitemap.xml'),
        'utf-8'
      );
      const robots = await fs.readFile(
        path.resolve(process.cwd(), 'public/robots.txt'),
        'utf-8'
      );

      expect(sitemap).toContain('<loc>https://noeliachalfoun.com/ebirdwrapped/</loc>');
      expect(sitemap).toContain('<lastmod>2026-11-20</lastmod>');
      expect(sitemap).toContain('<changefreq>weekly</changefreq>');
      expect(sitemap).toContain('<priority>1.0</priority>');
      expect(robots).toContain('Sitemap: https://noeliachalfoun.com/ebirdwrapped/sitemap.xml');
    });
  });

  describe('Functional Edge Cases: Invalid Dates, Missing Years & Empty Decks', () => {
    beforeEach(() => {
      resetUserPreferences();
    });

    afterEach(() => {
      resetUserPreferences();
    });

    it('identifies datasets without valid observation dates and keeps availableYearsDesc empty', () => {
      const csvNoValidDates = [
        'Submission ID,Common Name,Scientific Name,Count,Date',
        'S1001,Rufous Hornero,Furnarius rufus,2,INVALID_DATE_1',
        'S1002,Chalk-browed Mockingbird,Mimus saturninus,1,BAD_DATE_FORMAT'
      ].join('\n');

      const dataset = processCsvDataset(csvNoValidDates, 'invalid-dates.csv');
      expect(dataset.availableYearsDesc).toEqual([]);
      expect(dataset.validationReport.dateIssues.length).toBe(2);
      expect(dataset.validationReport.dateIssues[0]!.status).toBe('invalid_error');
    });

    it('safely handles datasets without available years in recomputeStoryPlayerDeck without generating deck or metrics', () => {
      const csvNoValidDates = [
        'Submission ID,Common Name,Scientific Name,Count,Date',
        'S1001,Rufous Hornero,Furnarius rufus,2,INVALID_DATE_1'
      ].join('\n');
      const dataset = processCsvDataset(csvNoValidDates, 'invalid-dates.csv');

      const state: StoryPlayerState = {
        dataset,
        selectedYear: 2026,
        metrics: null,
        currentCardIndex: 0,
        deck: null,
        activeView: 'landing',
        isLoading: false,
        isExporting: false,
        shareStatusMessage: null,
        errorMessage: null
      };

      recomputeStoryPlayerDeck(state);
      expect(state.deck).toBeNull();
      expect(state.metrics).toBeNull();
    });

    it('safely handles empty decks (cards: []) in recomputeStoryPlayerDeck without throwing exceptions', () => {
      const emptyDeck = {
        targetYear: 2025,
        availableYearsDesc: [2025],
        temporalContext: 'historical_year_observed_span' as const,
        temporalContextBadge: '2025 WRAPPED',
        includeLocationNames: true,
        locale: 'en' as const,
        speciesNamePreference: 'en' as const,
        cards: [],
        shareSafeMetrics: {} as any
      };

      const state: StoryPlayerState = {
        dataset: null,
        selectedYear: 2025,
        metrics: null,
        currentCardIndex: 3,
        deck: emptyDeck,
        activeView: 'story',
        isLoading: false,
        isExporting: false,
        shareStatusMessage: null,
        errorMessage: null
      };

      // recomputeStoryPlayerDeck resets currentCardIndex safely to 0
      recomputeStoryPlayerDeck(state);
      expect(state.currentCardIndex).toBe(0);
    });

    it('recovers gracefully to landing page without crash when activeView is story but deck is empty or null', () => {
      let capturedHtml = '';
      const docListeners: Record<string, Function[]> = {};
      const winListeners: Record<string, Function[]> = {};

      const mockDoc = {
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: { classList: { add: vi.fn(), remove: vi.fn() }, setAttribute: vi.fn(), removeAttribute: vi.fn() },
        title: '',
        addEventListener: (event: string, fn: Function) => {
          docListeners[event] = docListeners[event] || [];
          docListeners[event]!.push(fn);
        },
        removeEventListener: vi.fn(),
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([])
      };

      const mockWin = {
        addEventListener: (event: string, fn: Function) => {
          winListeners[event] = winListeners[event] || [];
          winListeners[event]!.push(fn);
        },
        removeEventListener: vi.fn(),
        location: { hash: '#/' },
        getComputedStyle: vi.fn().mockReturnValue({ paddingLeft: '0', paddingRight: '0', paddingTop: '0', paddingBottom: '0' })
      };

      const origDoc = globalThis.document;
      const origWin = globalThis.window;
      (globalThis as unknown as Record<string, unknown>).document = mockDoc;
      (globalThis as unknown as Record<string, unknown>).window = mockWin;

      try {
        const rootContainer = {
          get innerHTML() {
            return capturedHtml;
          },
          set innerHTML(val: string) {
            capturedHtml = val;
          },
          querySelector: vi.fn().mockReturnValue({
            addEventListener: vi.fn(),
            focus: vi.fn(),
            setAttribute: vi.fn(),
            removeAttribute: vi.fn()
          }),
          querySelectorAll: vi.fn().mockReturnValue([]),
          parentElement: null
        } as unknown as HTMLElement;

        setUserPreferences({ interfaceLocale: 'es-419' });
        const unmount = mountWrappedApp(rootContainer);

        // App mounted in landing mode cleanly without throw
        expect(capturedHtml).toContain(getMessages('es-419').landing.ctaLabel);
        expect(mockDoc.body.classList.add).toHaveBeenCalledWith('landing-mode');

        unmount();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    });

    it('rejects a file without valid dates during upload and displays the localized error on landing', async () => {
      let capturedHtml = '';
      const registeredListeners: Record<string, ((ev?: unknown) => void)[]> = {};

      const fileInputMock = {
        files: [] as File[],
        addEventListener: vi.fn((event: string, fn: (ev?: unknown) => void) => {
          registeredListeners[event] = registeredListeners[event] || [];
          registeredListeners[event]!.push(fn);
        }),
        focus: vi.fn(),
        setAttribute: vi.fn(),
        removeAttribute: vi.fn()
      };

      const rootContainer = {
        get innerHTML() {
          return capturedHtml;
        },
        set innerHTML(val: string) {
          capturedHtml = val;
        },
        querySelector: vi.fn((selector: string) => {
          if (selector === '#ebird-file-input') {
            return fileInputMock;
          }
          return {
            addEventListener: vi.fn(),
            focus: vi.fn(),
            setAttribute: vi.fn(),
            removeAttribute: vi.fn(),
            querySelectorAll: vi.fn().mockReturnValue([]),
            getBoundingClientRect: vi.fn().mockReturnValue({ width: 360, height: 60, top: 0, left: 0, bottom: 60, right: 360 }),
            clientWidth: 360,
            clientHeight: 640,
            style: { setProperty: vi.fn() },
            closest: vi.fn()
          };
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const mockDoc = {
        documentElement: { lang: 'es-419', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: { classList: { add: vi.fn(), remove: vi.fn() }, setAttribute: vi.fn(), removeAttribute: vi.fn() },
        title: '',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([])
      };

      const mockWin = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        location: { href: 'http://localhost/', hash: '#/', pathname: '/', search: '' },
        getComputedStyle: vi.fn().mockReturnValue({ paddingLeft: '0', paddingRight: '0', paddingTop: '0', paddingBottom: '0' })
      };

      const origDoc = globalThis.document;
      const origWin = globalThis.window;
      (globalThis as unknown as Record<string, unknown>).document = mockDoc;
      (globalThis as unknown as Record<string, unknown>).window = mockWin;

      try {
        setUserPreferences({ interfaceLocale: 'es-419' });
        const unmount = mountWrappedApp(rootContainer);

        const csvNoDates = [
          'Submission ID,Common Name,Scientific Name,Count,Date',
          'S1,Rufous Hornero,Furnarius rufus,2,INVALID_DATE'
        ].join('\n');
        const badFile = new File([csvNoDates], 'no-dates.csv', { type: 'text/csv' });

        fileInputMock.files = [badFile];
        const changeHandler = registeredListeners['change']?.[0];
        expect(changeHandler).toBeDefined();

        // Trigger file input change
        changeHandler!();

        // Wait for async ingestion to catch error and render localized error message in Spanish
        await vi.waitFor(() => {
          expect(capturedHtml).toContain(getMessages('es-419').errors.noValidDates);
          expect(capturedHtml).toContain('upload-status');
        });

        unmount();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    });

    it('prevents session state bleeding when a second file import fails after an active story session', async () => {
      let capturedHtml = '';
      const registeredListeners: Record<string, ((ev?: unknown) => void)[]> = {};

      const fileInputMock = {
        files: [] as File[],
        addEventListener: vi.fn((event: string, fn: (ev?: unknown) => void) => {
          registeredListeners[event] = registeredListeners[event] || [];
          registeredListeners[event]!.push(fn);
        }),
        focus: vi.fn(),
        setAttribute: vi.fn(),
        removeAttribute: vi.fn()
      };

      const mockBodyClasses = new Set<string>();
      const mockDoc = {
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: {
            add: vi.fn((cls: string) => mockBodyClasses.add(cls)),
            remove: vi.fn((...classes: string[]) => classes.forEach((c) => mockBodyClasses.delete(c)))
          },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        title: '',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([])
      };

      const mockWin = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        location: { href: 'http://localhost/', hash: '#/', pathname: '/', search: '' },
        getComputedStyle: vi.fn().mockReturnValue({ paddingLeft: '0', paddingRight: '0', paddingTop: '0', paddingBottom: '0' })
      };

      const rootContainer = {
        get innerHTML() {
          return capturedHtml;
        },
        set innerHTML(val: string) {
          capturedHtml = val;
        },
        querySelector: vi.fn((selector: string) => {
          if (selector === '#ebird-file-input') {
            return fileInputMock;
          }
          return {
            addEventListener: vi.fn(),
            focus: vi.fn(),
            setAttribute: vi.fn(),
            removeAttribute: vi.fn(),
            querySelectorAll: vi.fn().mockReturnValue([]),
            getBoundingClientRect: vi.fn().mockReturnValue({ width: 360, height: 60, top: 0, left: 0, bottom: 60, right: 360 }),
            clientWidth: 360,
            clientHeight: 640,
            style: { setProperty: vi.fn() },
            closest: vi.fn()
          };
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const origDoc = globalThis.document;
      const origWin = globalThis.window;
      (globalThis as unknown as Record<string, unknown>).document = mockDoc;
      (globalThis as unknown as Record<string, unknown>).window = mockWin;

      try {
        const unmount = mountWrappedApp(rootContainer);

        // Step 1: Upload a first valid file
        const validCsv = readFileSync(
          resolve(__dirname, '../fixtures/synthetic-export-en.csv'),
          'utf-8'
        );
        const validFile = new File([validCsv], 'valid-ebird.csv', { type: 'text/csv' });
        fileInputMock.files = [validFile];

        const changeHandler = registeredListeners['change']?.[0];
        expect(changeHandler).toBeDefined();

        changeHandler!();

        // Wait until story mode is mounted and active
        await vi.waitFor(() => {
          expect(mockBodyClasses.has('story-mode')).toBe(true);
          expect(capturedHtml).toContain('data-story-card-id');
        });

        // Step 2 & 3: Upload a second file that fails (missing required columns)
        const invalidCsv = 'Common Name,Count\nRufous Hornero,2\n';
        const invalidFile = new File([invalidCsv], 'invalid.csv', { type: 'text/csv' });
        fileInputMock.files = [invalidFile];

        changeHandler!();

        // Wait for failure and recovery to landing
        await vi.waitFor(() => {
          expect(mockBodyClasses.has('landing-mode')).toBe(true);
          expect(mockBodyClasses.has('story-mode')).toBe(false);
          expect(capturedHtml).toContain('upload-status');
          expect(capturedHtml).toContain('Missing required eBird export columns');
        });

        // Step 4 & 5: Confirm landing is coherent, no active session / resume button, and no state bleeding
        expect(capturedHtml).not.toContain('id="resume-story-btn"');
        expect(capturedHtml).toContain(getMessages('en').landing.ctaLabel);

        unmount();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    });

    it('resets all state properties (dataset, selectedYear, metrics, deck, currentCardIndex) to prevent mixed state on failed re-upload', () => {
      const csv = readFileSync(
        resolve(__dirname, '../fixtures/synthetic-export-en.csv'),
        'utf-8'
      );
      const dataset = processCsvDataset(csv, 'synthetic-export-en.csv');

      const state: StoryPlayerState = {
        dataset,
        selectedYear: 2025,
        metrics: evaluateWrappedMetrics(dataset, 2025),
        currentCardIndex: 2,
        deck: null,
        activeView: 'story',
        isLoading: false,
        isExporting: false,
        shareStatusMessage: 'Story card saved as PNG',
        errorMessage: null
      };
      recomputeStoryPlayerDeck(state);
      expect(state.deck).not.toBeNull();
      expect(state.metrics).not.toBeNull();
      expect(state.dataset).not.toBeNull();
      expect(state.selectedYear).toBe(2025);

      // Simulate a failed re-import in recomputeStoryPlayerDeck (dataset without available years)
      const emptyDatesDataset = processCsvDataset(
        'Submission ID,Common Name,Scientific Name,Date\nS1,A,B,BAD_DATE',
        'bad.csv'
      );
      state.dataset = emptyDatesDataset;
      state.selectedYear = 2025;
      recomputeStoryPlayerDeck(state);

      // Verify that all state properties are reset cleanly and no old deck or metrics remain
      expect(state.deck).toBeNull();
      expect(state.metrics).toBeNull();
      expect(state.currentCardIndex).toBe(0);
    });
  });

  describe('CSV Ingestion Error Localization & Technical Message Shielding', () => {
    it('formats canonical required field names into human-readable localized labels', () => {
      expect(formatRequiredFieldName('submissionId', 'es-419')).toBe('ID de envío');
      expect(formatRequiredFieldName('scientificName', 'es-419')).toBe('Nombre científico');
      expect(formatRequiredFieldName('date', 'es-419')).toBe('Fecha');

      expect(formatRequiredFieldName('submissionId', 'en')).toBe('Submission ID');
      expect(formatRequiredFieldName('scientificName', 'en')).toBe('Scientific Name');
      expect(formatRequiredFieldName('date', 'en')).toBe('Date');

      const fields = ['submissionId', 'scientificName', 'date'] as const;
      expect(formatRequiredFieldList(fields, 'es-419')).toBe('ID de envío, Nombre científico, Fecha');
      expect(formatRequiredFieldList(fields, 'en')).toBe('Submission ID, Scientific Name, Date');
    });

    async function testFileIngestionErrorMessage(
      file: File,
      locale: 'en' | 'es-419',
      expectedSnippet: string
    ): Promise<string> {
      setUserPreferences({ interfaceLocale: locale, manualInterfaceChoice: true });
      let capturedHtml = '';
      const registeredListeners: Record<string, ((ev?: unknown) => void)[]> = {};

      const fileInputMock = {
        files: [] as File[],
        addEventListener: vi.fn((event: string, fn: (ev?: unknown) => void) => {
          registeredListeners[event] = registeredListeners[event] || [];
          registeredListeners[event]!.push(fn);
        }),
        focus: vi.fn(),
        setAttribute: vi.fn(),
        removeAttribute: vi.fn()
      };

      const mockDoc = {
        documentElement: { lang: locale, setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: {
            add: vi.fn(),
            remove: vi.fn()
          },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        title: '',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([])
      };

      const mockWin = {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        location: { href: 'http://localhost/', hash: '#/', pathname: '/', search: '' },
        getComputedStyle: vi.fn().mockReturnValue({ paddingLeft: '0', paddingRight: '0', paddingTop: '0', paddingBottom: '0' })
      };

      const rootContainer = {
        get innerHTML() {
          return capturedHtml;
        },
        set innerHTML(val: string) {
          capturedHtml = val;
        },
        querySelector: vi.fn((selector: string) => {
          if (selector === '#ebird-file-input') {
            return fileInputMock;
          }
          return {
            addEventListener: vi.fn(),
            focus: vi.fn(),
            setAttribute: vi.fn(),
            removeAttribute: vi.fn(),
            querySelectorAll: vi.fn().mockReturnValue([]),
            getBoundingClientRect: vi.fn().mockReturnValue({ width: 360, height: 60 }),
            clientWidth: 360,
            clientHeight: 640,
            style: { setProperty: vi.fn() },
            closest: vi.fn()
          };
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const origDoc = globalThis.document;
      const origWin = globalThis.window;
      (globalThis as unknown as Record<string, unknown>).document = mockDoc;
      (globalThis as unknown as Record<string, unknown>).window = mockWin;

      try {
        const unmount = mountWrappedApp(rootContainer);
        fileInputMock.files = [file];
        const changeHandler = registeredListeners['change']?.[0];
        expect(changeHandler).toBeDefined();
        changeHandler!();

        await vi.waitFor(() => {
          expect(capturedHtml).toContain(expectedSnippet);
        });

        unmount();
        return capturedHtml;
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    }

    it('displays localized missing required columns error in Spanish without technical camelCase keys', async () => {
      const csv = 'Common Name,Count\nRufous Hornero,1\n';
      const file = new File([csv], 'missing-headers.csv', { type: 'text/csv' });
      const expected = 'Faltan columnas requeridas de la exportación de eBird: ID de envío, Nombre científico, Fecha';
      const html = await testFileIngestionErrorMessage(file, 'es-419', expected);

      expect(html).toContain(expected);
      expect(html).not.toContain('submissionId');
      expect(html).not.toContain('scientificName');
    });

    it('displays localized missing required columns error in English with human-readable labels', async () => {
      const csv = 'Common Name,Count\nRufous Hornero,1\n';
      const file = new File([csv], 'missing-headers.csv', { type: 'text/csv' });
      const expected = 'Missing required eBird export columns: Submission ID, Scientific Name, Date';
      const html = await testFileIngestionErrorMessage(file, 'en', expected);

      expect(html).toContain(expected);
      expect(html).not.toContain('submissionId');
      expect(html).not.toContain('scientificName');
    });

    it('displays localized csvEmpty error in Spanish when CSV contains only whitespace', async () => {
      const file = new File(['   \n\r\n\t  '], 'empty-text.csv', { type: 'text/csv' });
      const expected = getMessages('es-419').errors.csvEmpty;
      const html = await testFileIngestionErrorMessage(file, 'es-419', expected);

      expect(html).toContain(expected);
      expect(html).toContain('El archivo CSV está vacío y no contiene registros de observación.');
      expect(html).not.toContain('The CSV file is empty and contains no observation records.');
    });

    it('displays localized csvEmpty error in English when CSV contains only whitespace', async () => {
      const file = new File(['   \n\r\n\t  '], 'empty-text.csv', { type: 'text/csv' });
      const expected = getMessages('en').errors.csvEmpty;
      const html = await testFileIngestionErrorMessage(file, 'en', expected);

      expect(html).toContain(expected);
      expect(html).toContain('The CSV file is empty and contains no observation records.');
    });

    it('displays localized csvNoRows error in Spanish when CSV contains only headers but no data rows', async () => {
      const csvWithHeadersOnly = 'Submission ID,Common Name,Scientific Name,Date\n';
      const file = new File([csvWithHeadersOnly], 'headers-only.csv', { type: 'text/csv' });
      const expected = getMessages('es-419').errors.csvNoRows;
      const html = await testFileIngestionErrorMessage(file, 'es-419', expected);

      expect(html).toContain(expected);
      expect(html).toContain('El archivo CSV no contiene registros legibles de observación de eBird.');
      expect(html).not.toContain('The CSV file contains no readable eBird observation records.');
    });

    it('displays localized csvNoRows error in English when CSV contains only headers but no data rows', async () => {
      const csvWithHeadersOnly = 'Submission ID,Common Name,Scientific Name,Date\n';
      const file = new File([csvWithHeadersOnly], 'headers-only.csv', { type: 'text/csv' });
      const expected = getMessages('en').errors.csvNoRows;
      const html = await testFileIngestionErrorMessage(file, 'en', expected);

      expect(html).toContain(expected);
      expect(html).toContain('The CSV file contains no readable eBird observation records.');
    });

    it('shields user from internal technical exceptions and falls back to localized error without exposing raw error message', async () => {
      const failingFile = new File(['valid,headers\n'], 'data.csv', { type: 'text/csv' });
      // Simulate an internal file reading / filesystem failure
      vi.spyOn(failingFile, 'text').mockRejectedValueOnce(new Error('E_INTERNAL_CRASH: memory corruption at 0xdeadbeef'));

      const expectedEs = getMessages('es-419').landing.uploadFallbackError;
      const htmlEs = await testFileIngestionErrorMessage(failingFile, 'es-419', expectedEs);

      expect(htmlEs).toContain(expectedEs);
      expect(htmlEs).not.toContain('E_INTERNAL_CRASH');
      expect(htmlEs).not.toContain('0xdeadbeef');
    });
  });

  describe('404 Not Found View & Route Transitions', () => {
    function createMockNotFoundContainer() {
      let html = '';
      const listeners: Record<string, (() => void)[]> = {};
      const mockBtn = {
        addEventListener: (ev: string, fn: () => void) => {
          listeners[ev] = listeners[ev] ?? [];
          listeners[ev].push(fn);
        },
        click: () => {
          listeners['click']?.forEach((fn) => fn());
        }
      };
      return {
        get innerHTML() {
          return html;
        },
        set innerHTML(val: string) {
          html = val;
        },
        querySelector: (sel: string) => {
          if (sel === '#not-found-back-btn') return mockBtn;
          return null;
        },
        querySelectorAll: () => [],
        clickBackBtn: () => mockBtn.click()
      } as unknown as HTMLElement & { clickBackBtn: () => void };
    }

    it('renders the 404 view reusing the home landing template with approved English copy and footer', () => {
      const container = createMockNotFoundContainer();
      const onGoHome = vi.fn();
      const onNavigatePage = vi.fn();

      renderNotFoundPage(container, {
        locale: 'en',
        onGoHome,
        onNavigatePage
      });

      // Verifies home landing structure is preserved
      expect(container.innerHTML).toContain('id="landing-container"');
      expect(container.innerHTML).toContain('landing-shell');
      expect(container.innerHTML).toContain('landing-sky');
      expect(container.innerHTML).toContain('landing-ground');
      expect(container.innerHTML).toContain('landing-content');

      // Verifies approved 404 copy
      expect(container.innerHTML).toContain('404');
      expect(container.innerHTML).toContain('Looks like this bird flew the coop!');
      expect(container.innerHTML).toContain(
        'We couldn&#39;t find the page you&#39;re looking for. It may have flown somewhere else.'
      );
      expect(container.innerHTML).toContain('Back to eBird Wrapped');

      // Verifies home footer is preserved
      expect(container.innerHTML).toContain('&copy; 2026 eBird Wrapped');
      expect(container.innerHTML).toContain('How It Works');
      expect(container.innerHTML).toContain('Terms &amp; Conditions');

      // Verifies original home main block was replaced (no upload CTA, no privacy statement)
      expect(container.innerHTML).not.toContain('Your year. Your birds.');
      expect(container.innerHTML).not.toContain('Your eBird data is processed directly in your browser.');
      expect(container.innerHTML).not.toContain('id="create-wrapped-cta"');

      container.clickBackBtn();
      expect(onGoHome).toHaveBeenCalledTimes(1);
    });

    it('renders the 404 view reusing the home landing template with approved Spanish (es-419) copy', () => {
      const container = createMockNotFoundContainer();
      const onGoHome = vi.fn();

      renderNotFoundPage(container, {
        locale: 'es-419',
        onGoHome
      });

      // Verifies home landing structure is preserved
      expect(container.innerHTML).toContain('id="landing-container"');
      expect(container.innerHTML).toContain('landing-sky');
      expect(container.innerHTML).toContain('landing-ground');

      // Verifies approved 404 copy
      expect(container.innerHTML).toContain('404');
      expect(container.innerHTML).toContain('¡Parece que este pájaro levantó vuelo!');
      expect(container.innerHTML).toContain(
        'No encontramos la página que buscás. Puede que haya volado hacia otro lado.'
      );
      expect(container.innerHTML).toContain('Volver a eBird Wrapped');

      // Verifies home footer is preserved
      expect(container.innerHTML).toContain('&copy; 2026 eBird Wrapped');
      expect(container.innerHTML).toContain('Cómo Funciona');
      expect(container.innerHTML).toContain('Términos y Condiciones');

      // Verifies original home main block was replaced
      expect(container.innerHTML).not.toContain('Tu año. Tus aves.');
      expect(container.innerHTML).not.toContain('Tus datos de eBird se procesan directamente en tu navegador.');
      expect(container.innerHTML).not.toContain('id="create-wrapped-cta"');

      container.clickBackBtn();
      expect(onGoHome).toHaveBeenCalledTimes(1);
    });

    it('manages meta robots tag dynamically (noindex, nofollow on 404, clean removal on landing)', () => {
      const origDoc = globalThis.document;
      const headChildren: HTMLElement[] = [];
      const mockHead = {
        appendChild: (el: HTMLElement) => {
          headChildren.push(el);
          return el;
        }
      };
      let existingRobotsMeta: {
        name: string;
        content: string;
        setAttribute: (key: string, val: string) => void;
        remove: () => void;
      } | null = null;

      const mockDoc = {
        head: mockHead,
        querySelector: (selector: string) => {
          if (selector === 'meta[name="robots"]') {
            return existingRobotsMeta;
          }
          return null;
        },
        createElement: (tag: string) => {
          const el = {
            name: '',
            content: '',
            setAttribute: (key: string, val: string) => {
              if (key === 'content') el.content = val;
            },
            remove: () => {
              existingRobotsMeta = null;
            }
          };
          if (tag === 'meta') {
            existingRobotsMeta = el;
          }
          return el as unknown as HTMLElement;
        }
      };

      (globalThis as unknown as Record<string, unknown>).document = mockDoc;

      try {
        // Apply noindex, nofollow
        syncDocumentMetaRobots('noindex, nofollow');
        expect(existingRobotsMeta).not.toBeNull();
        expect((existingRobotsMeta as any)?.content).toBe('noindex, nofollow');

        // Apply null to restore / remove
        syncDocumentMetaRobots(null);
        expect(existingRobotsMeta).toBeNull();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
      }
    });

    it('mounts into 404 view when hash is unknown, sets noindex metadata and document title, and returns cleanly to landing', () => {
      const origDoc = globalThis.document;
      const origWin = globalThis.window;

      const registeredListeners: Record<string, ((ev?: unknown) => void)[]> = {};
      let replacedUrl = '';
      let metaRobots: { name: string; content: string; remove: () => void } | null = null;

      const mockDoc = {
        title: '',
        head: {
          appendChild: (el: any) => el
        },
        documentElement: {
          lang: 'en',
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        body: {
          setAttribute: vi.fn(),
          removeAttribute: vi.fn(),
          classList: {
            add: vi.fn(),
            remove: vi.fn(),
            contains: vi.fn().mockReturnValue(false)
          }
        },
        createElement: (tag: string) => {
          if (tag === 'meta') {
            const meta = {
              name: '',
              content: '',
              setAttribute: (_k: string, v: string) => {
                meta.content = v;
              },
              remove: () => {
                metaRobots = null;
              }
            };
            metaRobots = meta;
            return meta;
          }
          return {
            setAttribute: vi.fn(),
            focus: vi.fn(),
            addEventListener: vi.fn()
          };
        },
        querySelector: (sel: string) => {
          if (sel === 'meta[name="robots"]') return metaRobots;
          return null;
        },
        querySelectorAll: () => []
      };

      const mockWin = {
        location: {
          pathname: '/ebirdwrapped/',
          search: '',
          hash: '#/unknown-bird-route'
        },
        history: {
          replaceState: (_data: any, _title: string, url: string) => {
            replacedUrl = url;
            mockWin.location.hash = url.includes('#') ? url.substring(url.indexOf('#')) : '';
          }
        },
        addEventListener: (event: string, handler: (ev?: unknown) => void) => {
          registeredListeners[event] = registeredListeners[event] ?? [];
          registeredListeners[event].push(handler);
        },
        removeEventListener: vi.fn(),
        scrollTo: vi.fn(),
        setTimeout: (fn: Function) => setTimeout(fn, 0),
        clearTimeout: (id: unknown) => clearTimeout(id as any)
      };

      (globalThis as unknown as Record<string, unknown>).document = mockDoc;
      (globalThis as unknown as Record<string, unknown>).window = mockWin;

      try {
        let containerHtml = '';
        let buttonHandler: (() => void) | null = null;

        const rootContainer = {
          get innerHTML() {
            return containerHtml;
          },
          set innerHTML(val: string) {
            containerHtml = val;
          },
          querySelector: (sel: string) => {
            if (sel === '#not-found-back-btn') {
              return {
                addEventListener: (_ev: string, handler: () => void) => {
                  buttonHandler = handler;
                }
              };
            }
            return null;
          },
          querySelectorAll: () => []
        } as unknown as HTMLElement;

        resetUserPreferences();
        const unmount = mountWrappedApp(rootContainer);

        // Mounted directly into 404 view because of unknown hash
        expect(mockDoc.title).toBe('404: Page Not Found · eBird Wrapped');
        expect((metaRobots as any)?.content).toBe('noindex, nofollow');
        expect(containerHtml).toContain('Looks like this bird flew the coop!');
        expect(containerHtml).toContain('404');
        expect(buttonHandler).toBeDefined();

        // Click Back to eBird Wrapped button
        buttonHandler!();

        // Navigated back to landing
        expect(mockDoc.title).toBe(getMessages('en').document.title);
        expect(metaRobots).toBeNull();
        expect(replacedUrl).toBe('/ebirdwrapped/');
        expect(containerHtml).toContain(getMessages('en').landing.ctaLabel);

        // Trigger dynamic hashchange to another broken route
        mockWin.location.hash = '#/another-broken-link';
        const hashHandler = registeredListeners['hashchange']?.[0];
        expect(hashHandler).toBeDefined();
        hashHandler!();

        // 404 view activated dynamically
        expect(mockDoc.title).toBe('404: Page Not Found · eBird Wrapped');
        expect((metaRobots as any)?.content).toBe('noindex, nofollow');
        expect(containerHtml).toContain('Looks like this bird flew the coop!');

        // Trigger dynamic hashchange to landing
        mockWin.location.hash = '#/';
        hashHandler!();

        // Restored to landing
        expect(mockDoc.title).toBe(getMessages('en').document.title);
        expect(metaRobots).toBeNull();
        expect(replacedUrl).toBe('/ebirdwrapped/');
        expect(containerHtml).toContain(getMessages('en').landing.ctaLabel);

        unmount();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    });

    it('identifies valid app root pathnames and rejects unknown pathnames (isAppRootPath)', () => {
      // Valid paths
      expect(isAppRootPath('/ebirdwrapped/')).toBe(true);
      expect(isAppRootPath('/ebirdwrapped')).toBe(true);
      expect(isAppRootPath('/ebirdwrapped/index.html')).toBe(true);
      expect(isAppRootPath('/')).toBe(true);
      expect(isAppRootPath('/index.html')).toBe(true);
      expect(isAppRootPath('')).toBe(true);

      // Unknown / invalid paths (must trigger 404)
      expect(isAppRootPath('/ebirdwrapped/a')).toBe(false);
      expect(isAppRootPath('/ebirdwrapped/a.html')).toBe(false);
      expect(isAppRootPath('/ebirdwrapped/a/')).toBe(false);
      expect(isAppRootPath('/ebirdwrapped/a/b')).toBe(false);
      expect(isAppRootPath('/ebirdwrapped/about')).toBe(false);
      expect(isAppRootPath('/ebirdwrapped/random-page.html')).toBe(false);
      expect(isAppRootPath('/another-app')).toBe(false);
    });

    it('resolves AppView considering both pathname and hash (resolveAppView)', () => {
      // Valid pathnames with valid hashes
      expect(resolveAppView('/ebirdwrapped/', '')).toBe('landing');
      expect(resolveAppView('/ebirdwrapped/', '#/')).toBe('landing');
      expect(resolveAppView('/ebirdwrapped/index.html', '')).toBe('landing');
      expect(resolveAppView('/ebirdwrapped/', '#/about')).toBe('about');
      expect(resolveAppView('/ebirdwrapped/', '#/terms')).toBe('terms');
      expect(resolveAppView('/ebirdwrapped/', '#/how-it-works')).toBe('how-it-works');
      expect(resolveAppView('/ebirdwrapped/', '#/preview-personalities')).toBe('not-found');
      expect(resolveAppView('/ebirdwrapped/', '#/dev/personalities')).toBe('not-found');

      // Valid pathnames with unknown hashes
      expect(resolveAppView('/ebirdwrapped/', '#/unknown-route')).toBe('not-found');

      // Unknown pathnames without hash (all should resolve to 'not-found')
      expect(resolveAppView('/ebirdwrapped/a', '')).toBe('not-found');
      expect(resolveAppView('/ebirdwrapped/a.html', '')).toBe('not-found');
      expect(resolveAppView('/ebirdwrapped/a/', '')).toBe('not-found');
      expect(resolveAppView('/ebirdwrapped/a/b', '')).toBe('not-found');

      // Unknown pathnames with valid or invalid hashes (path takes precedence)
      expect(resolveAppView('/ebirdwrapped/a', '#/about')).toBe('not-found');
      expect(resolveAppView('/ebirdwrapped/a.html', '#/terms')).toBe('not-found');
    });

    it('mounts into 404 view for unknown pathnames (/ebirdwrapped/a, a.html, a/, a/b) and normalizes URL to /ebirdwrapped/ on return', () => {
      const origDoc = (globalThis as unknown as Record<string, unknown>).document;
      const origWin = (globalThis as unknown as Record<string, unknown>).window;

      const testUnknownPaths = [
        '/ebirdwrapped/a',
        '/ebirdwrapped/a.html',
        '/ebirdwrapped/a/',
        '/ebirdwrapped/a/b'
      ];

      for (const unknownPath of testUnknownPaths) {
        let metaRobots: { name: string; content: string; setAttribute: Function; remove: Function } | null = null;
        let replacedUrl = '';
        const registeredListeners: Record<string, Array<(ev?: unknown) => void>> = {};

        const mockDoc = {
          title: 'Initial Title',
          head: {
            appendChild: vi.fn((el) => el)
          },
          documentElement: {
            lang: 'en',
            setAttribute: vi.fn(),
            removeAttribute: vi.fn()
          },
          body: {
            setAttribute: vi.fn(),
            removeAttribute: vi.fn(),
            classList: {
              add: vi.fn(),
              remove: vi.fn(),
              contains: vi.fn().mockReturnValue(false)
            }
          },
          createElement: (tag: string) => {
            if (tag === 'meta') {
              const meta = {
                name: '',
                content: '',
                setAttribute: (_k: string, v: string) => {
                  meta.content = v;
                },
                remove: () => {
                  metaRobots = null;
                }
              };
              metaRobots = meta;
              return meta;
            }
            return {
              setAttribute: vi.fn(),
              focus: vi.fn(),
              addEventListener: vi.fn()
            };
          },
          querySelector: (sel: string) => {
            if (sel === 'meta[name="robots"]') return metaRobots;
            return null;
          },
          querySelectorAll: () => []
        };

        const mockWin = {
          location: {
            pathname: unknownPath,
            search: '',
            hash: ''
          },
          history: {
            replaceState: (_data: any, _title: string, url: string) => {
              replacedUrl = url;
              const pathOnly = (url.split('#')[0] ?? '').split('?')[0] ?? '';
              mockWin.location.pathname = pathOnly;
              mockWin.location.hash = url.includes('#') ? url.substring(url.indexOf('#')) : '';
            }
          },
          addEventListener: (event: string, handler: (ev?: unknown) => void) => {
            registeredListeners[event] = registeredListeners[event] ?? [];
            registeredListeners[event].push(handler);
          },
          removeEventListener: vi.fn(),
          scrollTo: vi.fn(),
          setTimeout: (fn: Function) => setTimeout(fn, 0),
          clearTimeout: (id: unknown) => clearTimeout(id as any)
        };

        (globalThis as unknown as Record<string, unknown>).document = mockDoc;
        (globalThis as unknown as Record<string, unknown>).window = mockWin;

        try {
          let containerHtml = '';
          let buttonHandler: (() => void) | null = null;

          const rootContainer = {
            get innerHTML() {
              return containerHtml;
            },
            set innerHTML(val: string) {
              containerHtml = val;
            },
            querySelector: (sel: string) => {
              if (sel === '#not-found-back-btn') {
                return {
                  addEventListener: (_ev: string, handler: () => void) => {
                    buttonHandler = handler;
                  }
                };
              }
              return null;
            },
            querySelectorAll: () => []
          } as unknown as HTMLElement;

          resetUserPreferences();
          const unmount = mountWrappedApp(rootContainer);

          // Booted directly into 404 because unknownPath is not an app root
          expect(mockDoc.title).toBe('404: Page Not Found · eBird Wrapped');
          expect((metaRobots as any)?.content).toBe('noindex, nofollow');
          expect(containerHtml).toContain('Looks like this bird flew the coop!');
          expect(containerHtml).toContain('404');
          expect(buttonHandler).toBeDefined();

          // Clicking Back to eBird Wrapped button
          buttonHandler!();

          // Navigated to landing AND erased the invalid pathname back to /ebirdwrapped/
          expect(mockDoc.title).toBe(getMessages('en').document.title);
          expect(metaRobots).toBeNull();
          expect(replacedUrl).toBe('/ebirdwrapped/');
          expect(mockWin.location.pathname).toBe('/ebirdwrapped/');
          expect(containerHtml).toContain(getMessages('en').landing.ctaLabel);

          unmount();
        } finally {
          (globalThis as unknown as Record<string, unknown>).document = origDoc;
          (globalThis as unknown as Record<string, unknown>).window = origWin;
        }
      }
    });

    it('synchronizes view on popstate and hashchange across valid and invalid paths', () => {
      const origDoc = (globalThis as unknown as Record<string, unknown>).document;
      const origWin = (globalThis as unknown as Record<string, unknown>).window;

      let metaRobots: { name: string; content: string; setAttribute: Function; remove: Function } | null = null;
      const registeredListeners: Record<string, Array<(ev?: unknown) => void>> = {};

      const mockDoc = {
        title: 'Initial Title',
        head: { appendChild: vi.fn((el) => el) },
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          setAttribute: vi.fn(),
          removeAttribute: vi.fn(),
          classList: { add: vi.fn(), remove: vi.fn(), contains: vi.fn().mockReturnValue(false) }
        },
        createElement: (tag: string) => {
          if (tag === 'meta') {
            const meta = {
              name: '',
              content: '',
              setAttribute: (_k: string, v: string) => { meta.content = v; },
              remove: () => { metaRobots = null; }
            };
            metaRobots = meta;
            return meta;
          }
          return { setAttribute: vi.fn(), focus: vi.fn(), addEventListener: vi.fn() };
        },
        querySelector: (sel: string) => {
          if (sel === 'meta[name="robots"]') return metaRobots;
          return null;
        },
        querySelectorAll: () => []
      };

      const mockWin = {
        location: { pathname: '/ebirdwrapped/', search: '', hash: '' },
        history: {
          replaceState: (_data: any, _title: string, url: string) => {
            const pathOnly = (url.split('#')[0] ?? '').split('?')[0] ?? '';
            mockWin.location.pathname = pathOnly;
            mockWin.location.hash = url.includes('#') ? url.substring(url.indexOf('#')) : '';
          }
        },
        addEventListener: (event: string, handler: (ev?: unknown) => void) => {
          registeredListeners[event] = registeredListeners[event] ?? [];
          registeredListeners[event].push(handler);
        },
        removeEventListener: vi.fn(),
        scrollTo: vi.fn(),
        setTimeout: (fn: Function) => setTimeout(fn, 0),
        clearTimeout: (id: unknown) => clearTimeout(id as any)
      };

      (globalThis as unknown as Record<string, unknown>).document = mockDoc;
      (globalThis as unknown as Record<string, unknown>).window = mockWin;

      try {
        let containerHtml = '';
        const rootContainer = {
          get innerHTML() { return containerHtml; },
          set innerHTML(val: string) { containerHtml = val; },
          querySelector: () => null,
          querySelectorAll: () => []
        } as unknown as HTMLElement;

        resetUserPreferences();
        const unmount = mountWrappedApp(rootContainer);

        // Starts on landing
        expect(containerHtml).toContain(getMessages('en').landing.ctaLabel);
        expect(mockDoc.title).toBe(getMessages('en').document.title);

        // Simulate popstate navigation to an invalid pathname
        mockWin.location.pathname = '/ebirdwrapped/a.html';
        const popHandler = registeredListeners['popstate']?.[0];
        expect(popHandler).toBeDefined();
        popHandler!();

        // Should switch to 404 view
        expect(mockDoc.title).toBe('404: Page Not Found · eBird Wrapped');
        expect(containerHtml).toContain('Looks like this bird flew the coop!');

        // Simulate popstate back to valid root with hash
        mockWin.location.pathname = '/ebirdwrapped/';
        mockWin.location.hash = '#/about';
        popHandler!();

        // Should switch to about view
        expect(mockDoc.title).toBe(`${getMessages('en').infoPages.about.title} · eBird Wrapped`);
        expect(containerHtml).toContain(getMessages('en').infoPages.about.title);

        unmount();
      } finally {
        (globalThis as unknown as Record<string, unknown>).document = origDoc;
        (globalThis as unknown as Record<string, unknown>).window = origWin;
      }
    });
  });
});
