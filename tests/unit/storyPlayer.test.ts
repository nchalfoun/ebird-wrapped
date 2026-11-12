import { describe, expect, it } from 'vitest';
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
  renderStoryCardBody,
  resolveStoryTapZone,
  resolveViewFromHash
} from '../../src/modules/10-story-player/storyPlayer';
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
  it('renders the reusable global footer with required copyright, links, disclaimer, and context-appropriate Huashu attribution across tones', () => {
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
      if (tone === 'dialog') {
        expect(html).toContain('text-center');
        expect(html).toContain('justify-center');
        expect(html).not.toContain('text-left');
        expect(html).not.toContain('justify-start');
      }
      if (tone === 'landing') {
        expect(html).toContain('text-[10px] leading-tight');
        expect(html).not.toContain('huashu-bird-sticker');
        expect(html).not.toContain('Huashu (CC BY 4.0)');
      } else {
        expect(html).toContain('https://github.com/alchaincyf/huashu-bird-sticker');
        expect(html).toContain('huashu-bird-sticker');
        expect(html).toContain('Huashu (CC BY 4.0)');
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
      '100% client-side processing. Your eBird observation export never leaves your browser.'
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
      '100% client-side processing. Your eBird observation export never leaves your browser.'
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

  it('renders informational pages using the shared global footer', () => {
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
      expect(container.innerHTML).toContain('Huashu (CC BY 4.0)');
    }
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
    expect(html).toContain('1. 100% Local Processing');
    expect(html).toContain('2. Your Year in Birding');
    expect(html).toMatch(/<h2[^>]*>\s*3\. How to Share Your Wrapped\s*<\/h2>/);
    expect(html).not.toContain('Clean Card Sharing');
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
    expect(html).toContain('Hi! I&#39;m Noelia.');
    expect(html).toContain(
      'I created eBird Wrapped as a personal project, inspired by two things I enjoy: observing birds and building digital experiences.'
    );
    expect(html).toContain('So I decided to build it myself.');
    expect(html).toContain(
      'eBird Wrapped is an independent project, built with curiosity, creativity, and a lot of love for birds. It&#39;s free to use, and I hope it brings a little extra joy to looking back at your year.'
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
});
