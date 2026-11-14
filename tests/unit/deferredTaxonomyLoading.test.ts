import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mountWrappedApp } from '../../src/modules/10-story-player/storyPlayer';
import {
  resetTaxonomyCatalogCacheForTesting
} from '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader';
import { resetUserPreferences } from '../../src/preferences';

describe('Deferred Taxonomy Catalog Loading (Optimization A2)', () => {
  beforeEach(() => {
    resetTaxonomyCatalogCacheForTesting();
    resetUserPreferences();
    vi.restoreAllMocks();
  });

  function createMockElement(id = ''): Record<string, unknown> {
    const listeners: Record<string, Array<(e?: unknown) => void>> = {};
    return {
      id,
      listeners,
      addEventListener(event: string, handler: (e?: unknown) => void) {
        listeners[event] = listeners[event] || [];
        listeners[event].push(handler);
      },
      removeEventListener(event: string, handler: (e?: unknown) => void) {
        if (!listeners[event]) return;
        listeners[event] = listeners[event].filter((h) => h !== handler);
      },
      dispatchEvent(event: string, eventObj?: unknown) {
        const ev = eventObj || { preventDefault: vi.fn(), stopPropagation: vi.fn() };
        const handlers = listeners[event] || [];
        handlers.forEach((h) => h(ev));
      },
      click: vi.fn(),
      classList: {
        add: vi.fn(),
        remove: vi.fn(),
        contains: vi.fn().mockReturnValue(false)
      },
      setAttribute: vi.fn(),
      removeAttribute: vi.fn(),
      focus: vi.fn(),
      contains: vi.fn().mockReturnValue(true)
    };
  }

  it('does NOT initiate fetch for taxonomy catalogs when mounting the landing page', () => {
    const fetchSpy = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({})
      })
    );
    const origFetch = globalThis.fetch;
    (globalThis as unknown as Record<string, unknown>).fetch = fetchSpy;

    const origDoc = globalThis.document;
    const origWin = globalThis.window;

    try {
      const mockDocument = {
        title: '',
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: { add: vi.fn(), remove: vi.fn() },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([]),
        getElementById: vi.fn().mockReturnValue(null),
        head: { appendChild: vi.fn() },
        createElement: vi.fn().mockReturnValue({ setAttribute: vi.fn() })
      };
      (globalThis as unknown as Record<string, unknown>).document = mockDocument;
      (globalThis as unknown as Record<string, unknown>).window = {
        location: { hash: '' },
        history: { replaceState: vi.fn() },
        scrollTo: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      };

      const rootContainer = {
        innerHTML: '',
        querySelector: vi.fn().mockImplementation((sel: string) => {
          if (sel === '#create-wrapped-cta') return createMockElement('create-wrapped-cta');
          if (sel === '#ebird-file-input') return createMockElement('ebird-file-input');
          if (sel === '#landing-container') return createMockElement('landing-container');
          return null;
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const unmount = mountWrappedApp(rootContainer);

      // Verify ZERO network calls were made to taxonomy-species.json or taxonomy-families.json
      const catalogCalls = fetchSpy.mock.calls.filter(([url]) =>
        typeof url === 'string' && (url.includes('taxonomy-species') || url.includes('taxonomy-families'))
      );
      expect(catalogCalls.length).toBe(0);

      unmount();
    } finally {
      (globalThis as unknown as Record<string, unknown>).fetch = origFetch;
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).window = origWin;
    }
  });

  it('does NOT trigger catalog warmup when moving cursor over the landing background, but triggers when user hovers or focuses the upload CTA button', () => {
    const fetchSpy = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ taxa: {}, families: {} })
      })
    );
    const origFetch = globalThis.fetch;
    (globalThis as unknown as Record<string, unknown>).fetch = fetchSpy;

    const origDoc = globalThis.document;
    const origWin = globalThis.window;

    try {
      const mockCta = createMockElement('create-wrapped-cta');
      const mockInput = createMockElement('ebird-file-input');
      const mockLanding = createMockElement('landing-container');

      const mockDocument = {
        title: '',
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: { add: vi.fn(), remove: vi.fn() },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([]),
        getElementById: vi.fn().mockReturnValue(null),
        head: { appendChild: vi.fn() },
        createElement: vi.fn().mockReturnValue({ setAttribute: vi.fn() })
      };
      (globalThis as unknown as Record<string, unknown>).document = mockDocument;
      (globalThis as unknown as Record<string, unknown>).window = {
        location: { hash: '' },
        history: { replaceState: vi.fn() },
        scrollTo: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      };

      const rootContainer = {
        innerHTML: '',
        querySelector: vi.fn().mockImplementation((sel: string) => {
          if (sel === '#create-wrapped-cta') return mockCta;
          if (sel === '#ebird-file-input') return mockInput;
          if (sel === '#landing-container') return mockLanding;
          return null;
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const unmount = mountWrappedApp(rootContainer);
      expect(fetchSpy).not.toHaveBeenCalled();

      // Moving cursor over landing container (pointerenter on #landing-container) must NOT trigger download
      (mockLanding as { dispatchEvent: (evt: string) => void }).dispatchEvent('pointerenter');
      expect(fetchSpy).not.toHaveBeenCalled();

      // Interacting with the CTA button (pointerenter) MUST initiate taxonomy prefetch
      (mockCta as { dispatchEvent: (evt: string) => void }).dispatchEvent('pointerenter');

      // Now taxonomy prefetch should have been initiated
      const catalogCalls = fetchSpy.mock.calls.filter(([url]) =>
        typeof url === 'string' && (url.includes('taxonomy-species') || url.includes('taxonomy-families'))
      );
      expect(catalogCalls.length).toBeGreaterThan(0);

      unmount();
    } finally {
      (globalThis as unknown as Record<string, unknown>).fetch = origFetch;
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).window = origWin;
    }
  });

  it('triggers catalog warmup when a file is dragged over the drop zone', () => {
    const fetchSpy = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ taxa: {}, families: {} })
      })
    );
    const origFetch = globalThis.fetch;
    (globalThis as unknown as Record<string, unknown>).fetch = fetchSpy;

    const origDoc = globalThis.document;
    const origWin = globalThis.window;

    try {
      const mockCta = createMockElement('create-wrapped-cta');
      const mockInput = createMockElement('ebird-file-input');
      const mockLanding = createMockElement('landing-container');

      const mockDocument = {
        title: '',
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: { add: vi.fn(), remove: vi.fn() },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([]),
        getElementById: vi.fn().mockReturnValue(null),
        head: { appendChild: vi.fn() },
        createElement: vi.fn().mockReturnValue({ setAttribute: vi.fn() })
      };
      (globalThis as unknown as Record<string, unknown>).document = mockDocument;
      (globalThis as unknown as Record<string, unknown>).window = {
        location: { hash: '' },
        history: { replaceState: vi.fn() },
        scrollTo: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      };

      const rootContainer = {
        innerHTML: '',
        querySelector: vi.fn().mockImplementation((sel: string) => {
          if (sel === '#create-wrapped-cta') return mockCta;
          if (sel === '#ebird-file-input') return mockInput;
          if (sel === '#landing-container') return mockLanding;
          return null;
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const unmount = mountWrappedApp(rootContainer);
      expect(fetchSpy).not.toHaveBeenCalled();

      // Trigger dragover on the landing container
      (mockLanding as { dispatchEvent: (evt: string) => void }).dispatchEvent('dragover');

      // Now taxonomy prefetch should have been initiated
      const catalogCalls = fetchSpy.mock.calls.filter(([url]) =>
        typeof url === 'string' && (url.includes('taxonomy-species') || url.includes('taxonomy-families'))
      );
      expect(catalogCalls.length).toBeGreaterThan(0);

      unmount();
    } finally {
      (globalThis as unknown as Record<string, unknown>).fetch = origFetch;
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).window = origWin;
    }
  });

  it('triggers catalog warmup when navigating to how-it-works for the common name language selector', () => {
    const fetchSpy = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ taxa: {}, families: {} })
      })
    );
    const origFetch = globalThis.fetch;
    (globalThis as unknown as Record<string, unknown>).fetch = fetchSpy;

    const origDoc = globalThis.document;
    const origWin = globalThis.window;

    try {
      const mockDocument = {
        title: '',
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: { add: vi.fn(), remove: vi.fn() },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([]),
        getElementById: vi.fn().mockReturnValue(null),
        head: { appendChild: vi.fn() },
        createElement: vi.fn().mockReturnValue({ setAttribute: vi.fn() })
      };
      (globalThis as unknown as Record<string, unknown>).document = mockDocument;
      (globalThis as unknown as Record<string, unknown>).window = {
        location: { hash: '#/how-it-works' },
        history: { replaceState: vi.fn() },
        scrollTo: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      };

      const rootContainer = {
        innerHTML: '',
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const unmount = mountWrappedApp(rootContainer);

      // On direct how-it-works route, warmup is triggered to populate the selector
      const catalogCalls = fetchSpy.mock.calls.filter(([url]) =>
        typeof url === 'string' && (url.includes('taxonomy-species') || url.includes('taxonomy-families'))
      );
      expect(catalogCalls.length).toBeGreaterThan(0);

      unmount();
    } finally {
      (globalThis as unknown as Record<string, unknown>).fetch = origFetch;
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).window = origWin;
    }
  });

  it('deduplicates multiple interaction triggers so catalogs are fetched only once', () => {
    const fetchSpy = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ taxa: {}, families: {} })
      })
    );
    const origFetch = globalThis.fetch;
    (globalThis as unknown as Record<string, unknown>).fetch = fetchSpy;

    const origDoc = globalThis.document;
    const origWin = globalThis.window;

    try {
      const mockCta = createMockElement('create-wrapped-cta');
      const mockInput = createMockElement('ebird-file-input');
      const mockLanding = createMockElement('landing-container');

      const mockDocument = {
        title: '',
        documentElement: { lang: 'en', setAttribute: vi.fn(), removeAttribute: vi.fn() },
        body: {
          classList: { add: vi.fn(), remove: vi.fn() },
          setAttribute: vi.fn(),
          removeAttribute: vi.fn()
        },
        querySelector: vi.fn().mockReturnValue(null),
        querySelectorAll: vi.fn().mockReturnValue([]),
        getElementById: vi.fn().mockReturnValue(null),
        head: { appendChild: vi.fn() },
        createElement: vi.fn().mockReturnValue({ setAttribute: vi.fn() })
      };
      (globalThis as unknown as Record<string, unknown>).document = mockDocument;
      (globalThis as unknown as Record<string, unknown>).window = {
        location: { hash: '' },
        history: { replaceState: vi.fn() },
        scrollTo: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      };

      const rootContainer = {
        innerHTML: '',
        querySelector: vi.fn().mockImplementation((sel: string) => {
          if (sel === '#create-wrapped-cta') return mockCta;
          if (sel === '#ebird-file-input') return mockInput;
          if (sel === '#landing-container') return mockLanding;
          return null;
        }),
        querySelectorAll: vi.fn().mockReturnValue([]),
        parentElement: null
      } as unknown as HTMLElement;

      const unmount = mountWrappedApp(rootContainer);

      // Trigger multiple rapid user gestures
      (mockCta as { dispatchEvent: (evt: string) => void }).dispatchEvent('pointerenter');
      (mockCta as { dispatchEvent: (evt: string) => void }).dispatchEvent('focus');
      (mockLanding as { dispatchEvent: (evt: string) => void }).dispatchEvent('dragover');
      (mockLanding as { dispatchEvent: (evt: string) => void }).dispatchEvent('pointerenter');
      (mockInput as { dispatchEvent: (evt: string) => void }).dispatchEvent('focus');

      const speciesCalls = fetchSpy.mock.calls.filter(([url]) =>
        typeof url === 'string' && url.includes('taxonomy-species.json')
      );
      const familiesCalls = fetchSpy.mock.calls.filter(([url]) =>
        typeof url === 'string' && url.includes('taxonomy-families.json')
      );

      // Exactly 1 fetch for species and 1 fetch for families
      expect(speciesCalls.length).toBe(1);
      expect(familiesCalls.length).toBe(1);

      unmount();
    } finally {
      (globalThis as unknown as Record<string, unknown>).fetch = origFetch;
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).window = origWin;
    }
  });

  it('preserves species name resolution integrity for es-AR and regional variants', async () => {
    // When catalogs are loaded, verifies Furnarius rufus in es-AR and Zonotrichia capensis
    const { loadTaxonomyCatalogs } = await import(
      '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader'
    );
    const bundle = await loadTaxonomyCatalogs();
    expect(bundle.isLoaded).toBe(true);

    const hornero = bundle.speciesResolver.resolveSpeciesName(
      {
        speciesBinomial: 'Furnarius rufus',
        normalizedScientificName: 'Furnarius rufus',
        commonNameRaw: 'Rufous Hornero',
        ebirdCode: 'rufhor1'
      },
      'es-AR'
    );
    expect(hornero.displayName).toBe('Hornero');
    expect(hornero.source).toBe('regional_spanish');

    const chingolo = bundle.speciesResolver.resolveSpeciesName(
      {
        speciesBinomial: 'Zonotrichia capensis',
        normalizedScientificName: 'Zonotrichia capensis',
        commonNameRaw: 'Rufous-collared Sparrow',
        ebirdCode: 'rucspa1'
      },
      'es-AR'
    );
    expect(chingolo.displayName).toBe('Chingolo');
  });
});
