import { describe, expect, it } from 'vitest';
import {
  getActiveTheme,
  originalTheme,
  personalCollectionTheme,
  resolveAssetUrl,
  THEME_REGISTRY
} from '../../src/themes';
import { renderLandingPage } from '../../src/modules/10-story-player/landingPage';

function createStubContainer(): HTMLElement {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  } as unknown as HTMLElement;
}

describe('Theme Architecture & Registry', () => {
  it('registers both original and personal-collection themes', () => {
    expect(THEME_REGISTRY['original']).toBe(originalTheme);
    expect(THEME_REGISTRY['personal-collection']).toBe(personalCollectionTheme);
    expect(THEME_REGISTRY['original']?.id).toBe('original');
    expect(THEME_REGISTRY['personal-collection']?.id).toBe('personal-collection');
  });

  it('resolves personal-collection theme as the default active theme', () => {
    const active = getActiveTheme();
    expect(active.id).toBe('personal-collection');
    expect(active.sky.mode).toBe('elements');
    expect(active.ground.mode).toBe('elements');
  });

  it('safely falls back to default active theme for unknown theme identifiers', () => {
    const active = getActiveTheme('non-existent-theme-xyz');
    expect(active.id).toBe('personal-collection');
    expect(active).toBe(personalCollectionTheme);
  });

  it('resolves theme from window.location.search parameter across environments', () => {
    const hadWindow = 'window' in globalThis;
    const originalWindow = (globalThis as { window?: unknown }).window;
    try {
      // 1. Explicit ?theme=original returns original theme
      (globalThis as { window: unknown }).window = {
        location: { search: '?theme=original' }
      };
      expect(getActiveTheme().id).toBe('original');

      // 2. Explicit ?theme=personal-collection returns personal-collection
      (globalThis as { window: unknown }).window = {
        location: { search: '?theme=personal-collection' }
      };
      expect(getActiveTheme().id).toBe('personal-collection');

      // 3. Invalid ?theme=unknown-theme -> falls back to default personal-collection
      (globalThis as { window: unknown }).window = {
        location: { search: '?theme=unknown-theme' }
      };
      expect(getActiveTheme().id).toBe('personal-collection');

      // 4. Without any theme param -> defaults to personal-collection
      (globalThis as { window: unknown }).window = {
        location: { search: '' }
      };
      expect(getActiveTheme().id).toBe('personal-collection');
    } finally {
      if (hadWindow) {
        (globalThis as { window: unknown }).window = originalWindow;
      } else {
        delete (globalThis as { window?: unknown }).window;
      }
    }
  });

  it('resolves personal-collection theme when explicitly requested with all 5 birds', () => {
    const theme = getActiveTheme('personal-collection');
    expect(theme.id).toBe('personal-collection');
    expect(theme.name).toBe('Personal Collection');
    expect(theme.sky.mode).toBe('elements');
    expect(theme.ground.mode).toBe('elements');

    if (theme.sky.mode === 'elements') {
      const skyBirdIds = theme.sky.elements.map((el) => el.id);
      expect(skyBirdIds).toEqual([
        's1-andean-motmot',
        's2-pink-headed-warbler',
        's3-collared-aracari'
      ]);
    }

    if (theme.ground.mode === 'elements') {
      const groundBirdIds = theme.ground.elements.map((el) => el.id);
      expect(groundBirdIds).toEqual([
        'g1-roseate-spoonbill',
        'g2-marvelous-spatuletail'
      ]);
    }
  });

  it('resolves asset URLs cleanly without leading slash duplication', () => {
    const url1 = resolveAssetUrl('assets/themes/personal-collection/s1-andean-motmot.png');
    expect(url1).toContain('assets/themes/personal-collection/s1-andean-motmot.png');
    expect(url1).not.toContain('//assets');

    const url2 = resolveAssetUrl('/assets/landing/landing-sky.png');
    expect(url2).toContain('assets/landing/landing-sky.png');
    expect(url2).not.toContain('//assets');
  });

  it('renders landing page with default personal-collection theme when themeId is omitted', () => {
    const container = createStubContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      onFileSelected: () => {}
    });

    const html = container.innerHTML;
    expect(html).toContain('data-theme="personal-collection"');
    expect(html).toContain('landing-sky-elements');
    expect(html).toContain('landing-ground-elements');
    expect(html).toContain('id="s1-andean-motmot"');
  });

  it('renders landing page with original theme preserving identical strip artwork', () => {
    const container = createStubContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      themeId: 'original',
      onFileSelected: () => {}
    });

    const html = container.innerHTML;
    expect(html).toContain('data-theme="original"');
    expect(html).toContain('class="landing-sky');
    expect(html).toContain('class="landing-ground');
    expect(html).toContain('landing-sky.png');
    expect(html).toContain('landing-sky-wide.png');
    expect(html).toContain('landing-ground.png');
    expect(html).toContain('landing-ground-wide.png');
    expect(html).not.toContain('s1-andean-motmot');
  });

  it('renders landing page with personal-collection theme featuring all 5 bird elements', () => {
    const container = createStubContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      themeId: 'personal-collection',
      onFileSelected: () => {}
    });

    const html = container.innerHTML;
    expect(html).toContain('data-theme="personal-collection"');
    expect(html).toContain('landing-sky-elements');
    expect(html).toContain('landing-ground-elements');

    // Upper scene birds (S1, S2, S3)
    expect(html).toContain('id="s1-andean-motmot"');
    expect(html).toContain('bird-s1');
    expect(html).toContain('Andean Motmot illustration');

    expect(html).toContain('id="s2-pink-headed-warbler"');
    expect(html).toContain('bird-s2');
    expect(html).toContain('Pink-headed Warbler illustration');

    expect(html).toContain('id="s3-collared-aracari"');
    expect(html).toContain('bird-s3');
    expect(html).toContain('Collared Aracari illustration');

    // Lower scene birds (G1, G2)
    expect(html).toContain('id="g1-roseate-spoonbill"');
    expect(html).toContain('bird-g1');
    expect(html).toContain('Roseate Spoonbill illustration');

    expect(html).toContain('id="g2-marvelous-spatuletail"');
    expect(html).toContain('bird-g2');
    expect(html).toContain('Marvelous Spatuletail illustration');

    // Core functionality and interactive markup intact
    expect(html).toContain('id="create-wrapped-cta"');
    expect(html).toContain('id="ebird-file-input"');
    expect(html).toContain('id="landing-supporting-block"');
  });

  it('renders responsive srcset, sizes, and optimized loading priority for personal-collection assets', () => {
    const container = createStubContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      themeId: 'personal-collection',
      onFileSelected: () => {}
    });

    const html = container.innerHTML;

    // LCP Critical Sky Backdrop: High fetch priority
    expect(html).toMatch(/<img[^>]+landing-sky-mobile\.webp[^>]+fetchpriority="high"/);

    // Ground Backdrop: Eager with auto fetch priority
    expect(html).toMatch(/<img[^>]+landing-ground-mobile\.webp[^>]+fetchpriority="auto"/);

    // All 5 bird illustrations: responsive srcset with 3x mobile and 2x desktop descriptors + sizes + fetchpriority="low"
    const birds = [
      { id: 's1-andean-motmot', mobW: '330w', dskW: '396w', sizes: '110px' },
      { id: 's2-pink-headed-warbler', mobW: '186w', dskW: '246w', sizes: '62px' },
      { id: 's3-collared-aracari', mobW: '390w', dskW: '492w', sizes: '130px' },
      { id: 'g1-roseate-spoonbill', mobW: '474w', dskW: '564w', sizes: '158px' },
      { id: 'g2-marvelous-spatuletail', mobW: '270w', dskW: '370w', sizes: '90px' },
    ];

    for (const b of birds) {
      expect(html).toContain(`id="${b.id}"`);
      expect(html).toContain(`${b.id}-mobile.webp ${b.mobW}`);
      expect(html).toContain(`${b.id}-desktop.webp ${b.dskW}`);
      expect(html).toContain(`sizes="(min-width: 1024px)`);
      expect(html).toContain(b.sizes);
      expect(html).toMatch(new RegExp(`<img[^>]+id="${b.id}"[^>]+fetchpriority="low"`));
    }
  });

  it('renders explicit intrinsic width and height on backdrops and bird illustrations for CLS prevention', () => {
    const container = createStubContainer();
    renderLandingPage(container, {
      isLoading: false,
      errorMessage: null,
      themeId: 'personal-collection',
      onFileSelected: () => {}
    });

    const html = container.innerHTML;

    // Sky backdrop picture
    expect(html).toContain('landing-sky-wide.webp" width="2048" height="330"');
    expect(html).toContain('landing-sky-mobile.webp"');
    expect(html).toContain('width="1050" height="365"');

    // Ground backdrop picture
    expect(html).toContain('landing-ground-wide.webp" width="2048" height="380"');
    expect(html).toContain('landing-ground-mobile.webp"');
    expect(html).toContain('width="1050" height="498"');

    // Bird illustrations
    expect(html).toContain('id="s1-andean-motmot"');
    expect(html).toContain('width="396" height="336"');

    expect(html).toContain('id="s2-pink-headed-warbler"');
    expect(html).toContain('width="246" height="185"');

    expect(html).toContain('id="s3-collared-aracari"');
    expect(html).toContain('width="492" height="367"');

    expect(html).toContain('id="g1-roseate-spoonbill"');
    expect(html).toContain('width="564" height="474"');

    expect(html).toContain('id="g2-marvelous-spatuletail"');
    expect(html).toContain('width="370" height="310"');

    // Also check original theme dimensions
    const origContainer = createStubContainer();
    renderLandingPage(origContainer, {
      isLoading: false,
      errorMessage: null,
      themeId: 'original',
      onFileSelected: () => {}
    });
    const origHtml = origContainer.innerHTML;
    expect(origHtml).toContain('landing-sky-wide.png" width="2200" height="355"');
    expect(origHtml).toContain('landing-sky.png"');
    expect(origHtml).toContain('width="1050" height="365"');
    expect(origHtml).toContain('landing-ground-wide.png" width="2640" height="490"');
    expect(origHtml).toContain('landing-ground.png"');
    expect(origHtml).toContain('width="1050" height="498"');
  });
});
