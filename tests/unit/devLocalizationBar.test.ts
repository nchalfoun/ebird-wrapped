import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isDevToolbarMinimized,
  renderDevLocalizationBar,
  setDevToolbarMinimized,
  type DevToolbarOptions
} from '../../src/modules/10-story-player/devLocalizationBar';
import {
  getUserPreferences,
  resetUserPreferences
} from '../../src/preferences';

interface MockElement {
  id: string;
  className: string;
  innerHTML: string;
  attributes: Record<string, string>;
  children: MockElement[];
  listeners: Record<string, ((e?: any) => void)[]>;
  setAttribute: (key: string, val: string) => void;
  getAttribute: (key: string) => string | null;
  addEventListener: (event: string, fn: (e?: any) => void) => void;
  click: () => void;
  remove: () => void;
  querySelector: (sel: string) => MockElement | null;
  querySelectorAll: (sel: string) => MockElement[];
  textContent?: string;
}

var mockBody: MockElement;

function createMockElement(_tag: string = 'div'): MockElement {
  const el: MockElement = {
    id: '',
    className: '',
    innerHTML: '',
    attributes: {},
    children: [],
    listeners: {},
    setAttribute(key: string, val: string) {
      el.attributes[key] = val;
    },
    getAttribute(key: string) {
      return el.attributes[key] ?? null;
    },
    addEventListener(event: string, fn: (e?: any) => void) {
      if (!el.listeners[event]) {
        el.listeners[event] = [];
      }
      el.listeners[event]?.push(fn);
    },
    click() {
      const clickHandlers = el.listeners['click'] || [];
      for (const fn of clickHandlers) {
        fn();
      }
    },
    remove() {
      const idx = mockBody?.children.indexOf(el) ?? -1;
      if (idx !== -1) {
        mockBody.children.splice(idx, 1);
      }
    },
    querySelector(sel: string): MockElement | null {
      // Simple selector matching for tests: #id, [attr]
      if (sel.startsWith('#')) {
        const idTarget = sel.slice(1);
        const search = (node: MockElement): MockElement | null => {
          if (node.id === idTarget) return node;
          for (const child of node.children) {
            const found = search(child);
            if (found) return found;
          }
          return null;
        };
        return search(el);
      }
      return null;
    },
    querySelectorAll(_sel: string): MockElement[] {
      return [];
    }
  };
  return el;
}

// Simple HTML parser for mocked innerHTML
function parseHtmlElements(parent: MockElement, html: string): void {
  // Extract element ids, button clicks, and aria attributes
  const tagRegex = /<([a-z0-9-]+)([^>]*)>([\s\S]*?)<\/\1>|<([a-z0-9-]+)([^>]*)\/>/gi;
  let match;
  while ((match = tagRegex.exec(html)) !== null) {
    const tagName = match[1] || match[4] || 'div';
    const rawAttrs = match[2] || match[5] || '';
    const child = createMockElement(tagName);

    // Extract id
    const idMatch = /id=["']([^"']+)["']/i.exec(rawAttrs);
    if (idMatch && idMatch[1]) {
      child.id = idMatch[1];
    }

    // Extract aria-label
    const ariaLabelMatch = /aria-label=["']([^"']+)["']/i.exec(rawAttrs);
    if (ariaLabelMatch && ariaLabelMatch[1]) {
      child.setAttribute('aria-label', ariaLabelMatch[1]);
    }

    // Extract aria-expanded
    const ariaExpandedMatch = /aria-expanded=["']([^"']+)["']/i.exec(rawAttrs);
    if (ariaExpandedMatch && ariaExpandedMatch[1]) {
      child.setAttribute('aria-expanded', ariaExpandedMatch[1]);
    }

    // Extract inner content / textContent
    if (match[3]) {
      child.innerHTML = match[3];
      child.textContent = match[3].replace(/<[^>]*>/g, '').trim();
      // recursively parse inner children
      parseHtmlElements(child, match[3]);
    }

    parent.children.push(child);
  }
}

describe('DevLocalizationBar (QA Toolbar)', () => {
  let mockDocument: any;
  let options: DevToolbarOptions;
  let origDocument: any;
  let origLocalStorage: any;
  let storedItems: Record<string, string>;

  beforeEach(() => {
    resetUserPreferences();
    storedItems = {};

    origLocalStorage = globalThis.localStorage;
    (globalThis as any).localStorage = {
      getItem: (key: string) => storedItems[key] ?? null,
      setItem: (key: string, val: string) => {
        storedItems[key] = val;
      },
      removeItem: (key: string) => {
        delete storedItems[key];
      },
      clear: () => {
        storedItems = {};
      }
    };

    setDevToolbarMinimized(false);

    mockBody = createMockElement('body');
    mockBody.children = [];

    mockDocument = {
      body: {
        appendChild: (child: MockElement) => {
          mockBody.children.push(child);
          return child;
        }
      },
      createElement: (tag: string) => {
        const el = createMockElement(tag);
        // Intercept innerHTML assignment to parse mock children
        let inner = '';
        Object.defineProperty(el, 'innerHTML', {
          get: () => inner,
          set: (val: string) => {
            inner = val;
            el.children = [];
            parseHtmlElements(el, val);
          }
        });
        return el;
      },
      getElementById: (id: string) => {
        const search = (node: MockElement): MockElement | null => {
          if (node.id === id) return node;
          for (const child of node.children) {
            const found = search(child);
            if (found) return found;
          }
          return null;
        };
        for (const root of mockBody.children) {
          const found = search(root);
          if (found) return found;
        }
        return null;
      }
    };

    origDocument = globalThis.document;
    (globalThis as any).document = mockDocument;

    options = {
      activeView: 'landing',
      hasActiveDeck: false,
      onNavigateView: vi.fn(),
      onLoadDemoFile: vi.fn()
    };
  });

  afterEach(() => {
    (globalThis as any).document = origDocument;
    (globalThis as any).localStorage = origLocalStorage;
  });

  it('renders the expanded QA toolbar by default with all developer tools and a minimize button', () => {
    renderDevLocalizationBar(options);

    const bar = mockDocument.getElementById('ebird-dev-qa-bar');
    expect(bar).not.toBeNull();
    expect(bar?.getAttribute('aria-label')).toBe('Development QA Toolbar');

    // Language pills
    expect(bar?.querySelector('#dev-btn-lang-en')).not.toBeNull();
    expect(bar?.querySelector('#dev-btn-lang-es')).not.toBeNull();

    // Navigation and data buttons
    expect(bar?.querySelector('#dev-btn-preview-personalities')).not.toBeNull();
    expect(bar?.querySelector('#dev-btn-load-demo')).not.toBeNull();

    // Minimize buttons
    const toggleBtn = bar?.querySelector('#dev-btn-toggle-qa');
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn?.getAttribute('aria-expanded')).toBe('true');

    const badgeBtn = bar?.querySelector('#dev-badge-minimize');
    expect(badgeBtn).not.toBeNull();
  });

  it('minimizes the toolbar when clicking the minimize button', () => {
    renderDevLocalizationBar(options);

    const toggleBtn = mockDocument.getElementById('dev-btn-toggle-qa');
    expect(toggleBtn).not.toBeNull();
    toggleBtn?.click();

    expect(isDevToolbarMinimized()).toBe(true);

    const bar = mockDocument.getElementById('ebird-dev-qa-bar');
    expect(bar).not.toBeNull();

    // In minimized state, full controls are hidden and compact button is shown
    expect(bar?.querySelector('#dev-btn-lang-en')).toBeNull();
    expect(bar?.querySelector('#dev-btn-load-demo')).toBeNull();

    const expandBtn = bar?.querySelector('#dev-btn-toggle-qa');
    expect(expandBtn).not.toBeNull();
    expect(expandBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(expandBtn?.textContent).toContain('QA DEV');
  });

  it('minimizes the toolbar when clicking the QA DEV badge', () => {
    renderDevLocalizationBar(options);

    const badgeBtn = mockDocument.getElementById('dev-badge-minimize');
    expect(badgeBtn).not.toBeNull();
    badgeBtn?.click();

    expect(isDevToolbarMinimized()).toBe(true);

    const bar = mockDocument.getElementById('ebird-dev-qa-bar');
    const expandBtn = bar?.querySelector('#dev-btn-toggle-qa');
    expect(expandBtn).not.toBeNull();
    expect(expandBtn?.getAttribute('aria-expanded')).toBe('false');
  });

  it('restores the expanded toolbar when clicking the minimized trigger', () => {
    setDevToolbarMinimized(true);
    renderDevLocalizationBar(options);

    const expandBtn = mockDocument.getElementById('dev-btn-toggle-qa');
    expect(expandBtn).not.toBeNull();
    expect(expandBtn?.getAttribute('aria-expanded')).toBe('false');

    expandBtn?.click();

    expect(isDevToolbarMinimized()).toBe(false);

    const bar = mockDocument.getElementById('ebird-dev-qa-bar');
    expect(bar?.querySelector('#dev-btn-lang-en')).not.toBeNull();
    expect(bar?.querySelector('#dev-btn-load-demo')).not.toBeNull();
    expect(bar?.querySelector('#dev-btn-toggle-qa')?.getAttribute('aria-expanded')).toBe('true');
  });

  it('preserves minimized state across re-renders', () => {
    setDevToolbarMinimized(true);

    renderDevLocalizationBar(options);
    let bar = mockDocument.getElementById('ebird-dev-qa-bar');
    expect(bar?.querySelector('#dev-btn-lang-en')).toBeNull();

    // Re-render (e.g. view switch or update)
    renderDevLocalizationBar({ ...options, activeView: 'story' });
    bar = mockDocument.getElementById('ebird-dev-qa-bar');
    expect(bar?.querySelector('#dev-btn-lang-en')).toBeNull();
    expect(bar?.querySelector('#dev-btn-toggle-qa')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('triggers navigation and demo load events as expected when expanded', () => {
    renderDevLocalizationBar(options);

    const previewBtn = mockDocument.getElementById('dev-btn-preview-personalities');
    previewBtn?.click();
    expect(options.onNavigateView).toHaveBeenCalledWith('preview-personalities');

    const loadDemoBtn = mockDocument.getElementById('dev-btn-load-demo');
    loadDemoBtn?.click();
    expect(options.onLoadDemoFile).toHaveBeenCalledWith(expect.any(File));
  });

  it('switches languages when EN/ES buttons are clicked', () => {
    renderDevLocalizationBar(options);

    const esBtn = mockDocument.getElementById('dev-btn-lang-es');
    esBtn?.click();
    expect(getUserPreferences().interfaceLocale).toBe('es-419');

    const enBtn = mockDocument.getElementById('dev-btn-lang-en');
    enBtn?.click();
    expect(getUserPreferences().interfaceLocale).toBe('en');
  });
});

