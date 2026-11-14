import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatHtmlTemplate, getMessages } from '../../src/i18n';
import { renderInfoPage, renderNestHomeIcon } from '../../src/modules/10-story-player/infoPages';
import { renderLandingPage } from '../../src/modules/10-story-player/landingPage';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from '../../src/modules/10-story-player/siteFooter';
import {
  classifyStoryGesture,
  computeNextStoryIndex,
  formatStoryPositionCounter,
  getShareCompletionStatusMessage,
  isInteractiveStoryTarget,
  mountWrappedApp,
  recomputeStoryPlayerDeck,
  renderStoryCardBody,
  resolveStoryTapZone,
  resolveViewFromHash,
  syncDocumentMetaDescription,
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
    expect(resolveViewFromHash('')).toBe('landing');
    expect(resolveViewFromHash('#/')).toBe('landing');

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

      // 1. Interface in English + Common Names in Argentine Spanish
      setUserPreferences({ interfaceLocale: 'en', speciesNamePreference: 'es-AR' });
      recomputeStoryPlayerDeck(state);
      const topCardAr = state.deck!.cards.find((c) => c.cardId === 'top_three_frequent')!;
      expect(topCardAr.title).toBe('Top 3 Most Frequently Encountered');
      expect(topCardAr.rankedList?.[0]?.primaryLabel).toBe('Tero');

      // 2. Interface in Spanish + Common Names in English
      setUserPreferences({ interfaceLocale: 'es-419', speciesNamePreference: 'en' });
      recomputeStoryPlayerDeck(state);
      const topCardEn = state.deck!.cards.find((c) => c.cardId === 'top_three_frequent')!;
      expect(topCardEn.title).toBe('Las 3 Especies Más Observadas');
      expect(topCardEn.rankedList?.[0]?.primaryLabel).toBe('Southern Lapwing');

      // 3. Switch to Chilean Spanish ('es-CL') BEFORE its delta is loaded -> valid global Spanish fallback ('Avefría tero')
      setUserPreferences({ speciesNamePreference: 'es-CL' });
      recomputeStoryPlayerDeck(state);
      const topCardBeforeDelta = state.deck!.cards.find((c) => c.cardId === 'top_three_frequent')!;
      expect(topCardBeforeDelta.rankedList?.[0]?.primaryLabel).toBe('Avefría tero');

      // Simulate failed regional delta download -> fallback stays intact ('Avefría tero')
      const failed = await loadRegionalSpeciesNames('es-CL', {
        payload: { metadata: {}, names: undefined as unknown as Record<string, string> }
      });
      expect(failed).toBe(false);
      recomputeStoryPlayerDeck(state);
      expect(
        state.deck!.cards.find((c) => c.cardId === 'top_three_frequent')!.rankedList?.[0]?.primaryLabel
      ).toBe('Avefría tero');

      // Retry loading the regional delta -> updates immediately to Chilean common name ('Queltehue común')
      const loaded = await loadRegionalSpeciesNames('es-CL');
      expect(loaded).toBe(true);
      recomputeStoryPlayerDeck(state);
      const topCardAfterDelta = state.deck!.cards.find((c) => c.cardId === 'top_three_frequent')!;
      expect(topCardAfterDelta.rankedList?.[0]?.primaryLabel).toBe('Queltehue común');
      expect(topCardAfterDelta.rankedList?.[0]?.secondaryLabel).toBe('Vanellus chilensis');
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

    it('verifies static index.html has exact canonical title and English meta description', async () => {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');
      const htmlPath = path.resolve(process.cwd(), 'index.html');
      const htmlContent = await fs.readFile(htmlPath, 'utf-8');

      expect(htmlContent).toContain('<title>eBird Wrapped</title>');
      expect(htmlContent).toContain(
        'content="Turn your eBird observations into a personalized year-in-review story. Explore your birding highlights, species, and milestones, and share your year."'
      );
      // Ensure only one meta description tag exists in index.html
      const occurrences = (htmlContent.match(/name="description"/g) || []).length;
      expect(occurrences).toBe(1);
    });
  });
});
