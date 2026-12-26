import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_CONFIG } from '../../src/config/constants';
import { processCsvDataset } from '../../src/modules/pipeline';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { renderStoryCardBody } from '../../src/modules/10-story-player/storyPlayer';
import {
  buildStandaloneExportSvgMarkup,
  shareOrDownloadStoryCard
} from '../../src/modules/11-story-exporter/storyExporter';
import { getMessages } from '../../src/i18n';

describe('Post 4:5 (1080x1350) Export & Layout Adaptation', () => {
  const sampleCsvPath = resolve(process.cwd(), 'tests/fixtures/synthetic-export-es.csv');
  const sampleCsv = readFileSync(sampleCsvPath, 'utf8');
  const dataset = processCsvDataset(sampleCsv, 'synthetic-export-es.csv');
  const metrics = evaluateWrappedMetrics(dataset, 2024);
  const deck = buildWrappedStoryDeck(metrics, {
    locale: 'es-419',
    speciesNamePreference: 'es-419'
  });

  it('defines exact 4:5 dimensions in APP_CONFIG for 1080x1350 px', () => {
    expect(APP_CONFIG.shareCardDimensions['4:5']).toEqual({
      width: 1080,
      height: 1350
    });
    expect(APP_CONFIG.shareCardDimensions['9:16']).toEqual({
      width: 1080,
      height: 1920
    });
  });

  it('renders all story cards in 4:5 format with canvas 360x450 and .is-post-4-5', () => {
    expect(deck.cards.length).toBeGreaterThan(0);

    for (const card of deck.cards) {
      const html916 = renderStoryCardBody(card, { format: '9:16' });
      const html45 = renderStoryCardBody(card, { format: '4:5' });

      // 9:16 verification
      expect(html916).toContain('data-canonical-canvas="360x640"');
      expect(html916).not.toContain('data-canonical-format="4:5"');
      expect(html916).not.toContain('is-post-4-5');

      // 4:5 verification
      expect(html45).toContain('data-canonical-canvas="360x450"');
      expect(html45).toContain('data-canonical-format="4:5"');
      expect(html45).toContain('is-post-4-5');
      expect(html45).toContain('pt-[24px] pb-[24px]');

      // Watermark footer integrity preserved in 4:5
      expect(html45).toContain('<footer');
      expect(html45).toContain('noeliachalfoun.com/ebirdwrapped');
    }
  });

  it('adapts Card 6 (top_three_frequent) layout in 4:5 format with reduced sticker and compact gaps', () => {
    const topThreeCard = deck.cards.find((c) => c.cardId === 'top_three_frequent');
    expect(topThreeCard).toBeDefined();
    if (!topThreeCard) return;

    const html916 = renderStoryCardBody(topThreeCard, { format: '9:16' });
    const html45 = renderStoryCardBody(topThreeCard, { format: '4:5' });

    expect(html916).toContain('pt-[80px] pb-[106px]');
    expect(html45).toContain('pt-[24px] pb-[24px]');
    expect(html45).toContain('data-canonical-canvas="360x450"');
    // Top 3 sticker is 58px in 4:5 vs 88px in 9:16 to guarantee ample vertical clearance
    expect(html45).toContain('w-[58px] h-[58px]');
    expect(html916).toContain('w-[88px] h-[88px]');
  });

  it('adapts Card 9 (ecological_insights) layout in 4:5 format with compact 2x2 grid', () => {
    const ecoCard = deck.cards.find((c) => c.cardId === 'ecological_insights');
    if (!ecoCard) return;

    const html45 = renderStoryCardBody(ecoCard, { format: '4:5' });

    expect(html45).toContain('data-canonical-canvas="360x450"');
    expect(html45).toContain('is-post-4-5');
    // Standout sticker size in 4:5 is 60px vs 76px in 9:16
    expect(html45).toContain('w-[60px] h-[60px]');
  });

  it('adapts Card 11/12 (where_you_looked_up) in 4:5 format with fully visible, unclipped world map', () => {
    const mapCard = deck.cards.find((c) => c.cardId === 'where_you_looked_up');
    if (!mapCard) return;

    const html45 = renderStoryCardBody(mapCard, { format: '4:5' });

    expect(html45).toContain('data-canonical-canvas="360x450"');
    expect(html45).toContain('is-post-4-5');
    // Map container must proportionally scale without clipping bottom shapes (no max-h or overflow-hidden clip)
    expect(html45).toContain('max-w-[260px]');
    expect(html45).not.toContain('max-h-[130px]');
    expect(html45).toContain('viewBox="0 0 680 340"');
  });

  it('buildStandaloneExportSvgMarkup generates exact 1080x1350 SVG for 4:5 format', () => {
    const card = deck.cards[0]!;
    const cardHtml = renderStoryCardBody(card, { format: '4:5' });

    const origDoc = (globalThis as any).document;
    const origXmlSerializer = (globalThis as any).XMLSerializer;
    (globalThis as any).XMLSerializer = class {
      serializeToString(node: any) {
        return node.innerHTML || node.outerHTML || '<article></article>';
      }
    };

    const createMockElement = (tag: string): any => {
      const el: any = {
        tagName: tag.toUpperCase(),
        style: {},
        innerHTML: '',
        outerHTML: '',
        setAttribute: (attr: string, val: string) => {
          if (attr !== 'style') {
            el[attr] = val;
          }
        },
        getAttribute: (attr: string) => el[attr] ?? null,
        appendChild: (child: any) => {
          el.children = el.children || [];
          el.children.push(child);
          return child;
        },
        removeChild: () => {},
        remove: () => {},
        querySelector: () => null,
        querySelectorAll: () => [],
        cloneNode: () => {
          const clone = createMockElement(tag);
          clone.dataset = { ...el.dataset };
          clone.outerHTML = el.outerHTML;
          return clone;
        },
        dataset: { canonicalCanvas: '360x450', canonicalFormat: '4:5' },
        classList: { contains: (cls: string) => cls === 'canonical-card-canvas' || cls === 'is-post-4-5' }
      };
      if (tag === 'article') {
        el.outerHTML = cardHtml;
      }
      return el;
    };

    (globalThis as any).document = {
      createElement: (tag: string) => createMockElement(tag),
      head: createMockElement('head'),
      body: createMockElement('body')
    };

    try {
      const mockElement = createMockElement('article') as HTMLElement;
      mockElement.outerHTML = cardHtml;
      const svg = buildStandaloneExportSvgMarkup(mockElement, '', 1080, 1350);

      expect(svg).toContain('width="1080"');
      expect(svg).toContain('height="1350"');
      expect(svg).toContain('viewBox="0 0 1080 1350"');
      expect(svg).toContain('<foreignObject x="0" y="0" width="1080" height="1350">');
    } finally {
      (globalThis as any).document = origDoc;
      (globalThis as any).XMLSerializer = origXmlSerializer;
    }
  });

  it('shareOrDownloadStoryCard names 4:5 downloads with -post-4x5 suffix', async () => {
    const card = deck.cards[0]!;

    let capturedUrl = '';
    let capturedDownloadAttr = '';
    const origDoc = (globalThis as any).document;
    const origXmlSerializer = (globalThis as any).XMLSerializer;
    (globalThis as any).XMLSerializer = class {
      serializeToString(node: any) {
        return node.innerHTML || node.outerHTML || '<article></article>';
      }
    };
    const origImage = (globalThis as any).Image;
    (globalThis as any).Image = class {
      width = 0;
      height = 0;
      private _src = '';
      onload: Function | null = null;
      onerror: Function | null = null;
      set src(v: string) {
        this._src = v;
        setTimeout(() => {
          if (typeof this.onload === 'function') {
            this.onload();
          }
        }, 0);
      }
      get src() {
        return this._src;
      }
      addEventListener(_: string, fn: Function) {
        setTimeout(fn, 0);
      }
      decode() {
        return Promise.resolve();
      }
    };
    const origCreateObjectURL = globalThis.URL?.createObjectURL;
    const origRevokeObjectURL = globalThis.URL?.revokeObjectURL;

    globalThis.URL = globalThis.URL || {};
    globalThis.URL.createObjectURL = () => 'blob:mock-4x5-image';
    globalThis.URL.revokeObjectURL = () => {};

    const mockLink = {
      style: {} as any,
      set href(val: string) {
        capturedUrl = val;
      },
      set download(val: string) {
        capturedDownloadAttr = val;
      },
      click: () => {},
      remove: () => {}
    };

    const cardArticleNode = {
      tagName: 'ARTICLE',
      style: {},
      innerHTML: '',
      outerHTML: renderStoryCardBody(card, { format: '4:5' }),
      setAttribute: () => {},
      getAttribute: () => null,
      appendChild: () => {},
      removeChild: () => {},
      remove: () => {},
      querySelectorAll: () => [],
      cloneNode: () => cardArticleNode,
      dataset: { canonicalCanvas: '360x450', canonicalFormat: '4:5' },
      classList: { contains: () => true }
    };

    const createMockElement = (tag: string): any => {
      const el: any = {
        tagName: tag.toUpperCase(),
        style: {},
        innerHTML: '',
        outerHTML: '',
        setAttribute: () => {},
        getAttribute: () => null,
        appendChild: () => {},
        removeChild: () => {},
        remove: () => {},
        querySelector: (_sel: string) => cardArticleNode,
        querySelectorAll: () => [],
        cloneNode: () => createMockElement(tag),
        dataset: { canonicalCanvas: '360x450', canonicalFormat: '4:5' },
        classList: { contains: () => true },
        firstElementChild: cardArticleNode
      };
      return el;
    };

    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {}
      }),
      toBlob: (cb: (b: Blob | null) => void) => {
        cb(new Blob(['mock-png-data'], { type: 'image/png' }));
      }
    };

    (globalThis as any).document = {
      createElement: (tag: string) => {
        const lower = tag.toLowerCase();
        if (lower === 'a') return mockLink;
        if (lower === 'canvas') return mockCanvas;
        if (lower === 'img') {
          return {
            complete: true,
            naturalWidth: 100,
            addEventListener: (_: string, fn: Function) => setTimeout(fn, 0),
            removeEventListener: () => {}
          };
        }
        return createMockElement(tag);
      },
      body: { appendChild: () => {}, removeChild: () => {} }
    };

    try {
      const res = await shareOrDownloadStoryCard(
        card,
        (c, opts) => renderStoryCardBody(c, opts),
        '4:5'
      );

      expect(res.fileName).toContain('-post-4x5.png');
      expect(res.fileName).toBe(`ebird-wrapped-${card.targetYear}-${card.cardId}-post-4x5.png`);
      expect(capturedDownloadAttr).toBe(res.fileName);
      expect(capturedUrl).toBe('blob:mock-4x5-image');
    } finally {
      (globalThis as any).document = origDoc;
      (globalThis as any).XMLSerializer = origXmlSerializer;
      (globalThis as any).Image = origImage;
      if (origCreateObjectURL) {
        globalThis.URL.createObjectURL = origCreateObjectURL;
      }
      if (origRevokeObjectURL) {
        globalThis.URL.revokeObjectURL = origRevokeObjectURL;
      }
    }
  });

  it('provides localized labels for format selector in English and Spanish', () => {
    const en = getMessages('en');
    const es = getMessages('es-419');

    expect(en.player.formatSelectorAriaLabel).toBe('Card export format');
    expect(en.player.formatStoryLabel).toBe('Story (9:16)');
    expect(en.player.formatPostLabel).toBe('Post (4:5)');

    expect(es.player.formatSelectorAriaLabel).toBe('Formato de exportación de la historia');
    expect(es.player.formatStoryLabel).toBe('Story (9:16)');
    expect(es.player.formatPostLabel).toBe('Post (4:5)');
  });

  it('aligns the format selector and download button on the same line with equal height and weight', () => {
    // Read storyPlayer.ts template to verify export bar styling
    const playerCodePath = resolve(process.cwd(), 'src/modules/10-story-player/storyPlayer.ts');
    const playerCode = readFileSync(playerCodePath, 'utf8');

    // Controls container must be on the same horizontal row (flex-nowrap, centered)
    expect(playerCode).toContain('id="story-export-controls"');
    expect(playerCode).toContain('flex-nowrap items-center justify-center');
    expect(playerCode).toContain('canonical-export-bar');

    // Both selector and share button must share equal height (h-11) and matching visual styling
    expect(playerCode).toMatch(/role="radiogroup"[\s\S]*?class="h-11 inline-flex items-center/);
    expect(playerCode).toMatch(/id="share-story-btn"[\s\S]*?class="h-11 inline-flex items-center/);

    // Verify main.css scales controls with dedicated export-bar scale variables on desktop and mobile to avoid overflow
    const cssPath = resolve(process.cwd(), 'src/styles/main.css');
    const cssCode = readFileSync(cssPath, 'utf8');
    expect(cssCode).toContain(
      'transform: translateX(-50%) scale(var(--canonical-export-bar-scale, var(--canonical-card-scale, 1)));'
    );
    expect(cssCode).toContain('transform: translateX(-50%) scale(var(--mobile-export-bar-scale, 1));');
    expect(cssCode).toContain('transform-origin: center bottom;');
  });
});
