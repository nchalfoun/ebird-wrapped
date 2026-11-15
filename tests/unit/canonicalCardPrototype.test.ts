import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import {
  CANONICAL_CARD_HEIGHT_PX,
  CANONICAL_CARD_WIDTH_PX,
  CANONICAL_EXPORT_SCALE,
  CANONICAL_STORY_FOOTER,
  INSTAGRAM_STORIES_SAFE_ZONE_PX,
  computeCanonicalCardScale,
  getTopThreeContentGuardrails
} from '../../src/modules/10-story-player/canonicalTopThreePrototype';
import { renderStoryCardBody } from '../../src/modules/10-story-player/storyPlayer';
import {
  buildStandaloneExportSvgMarkup,
  scaleCssTextForExport
} from '../../src/modules/11-story-exporter/storyExporter';
import { computeEuclideanDistanceSquaredMask } from '../../src/modules/12-sticker-resolver/dieCutSticker';
import { processCsvDataset } from '../../src/modules/pipeline';
import type { WrappedStoryCard } from '../../src/types/story';

const enFixturePath = resolve(__dirname, '../fixtures/synthetic-export-en.csv');
const syntheticEnCsvText = readFileSync(enFixturePath, 'utf-8');

function getPrototypeCard(): WrappedStoryCard {
  const dataset = processCsvDataset(
    syntheticEnCsvText,
    'synthetic-export-en.csv'
  );
  const metrics = evaluateWrappedMetrics(dataset, 2025, 2025);
  const deck = buildWrappedStoryDeck(metrics);
  const card = deck.cards.find((c) => c.cardId === 'top_three_frequent');
  if (!card) {
    throw new Error('Expected top_three_frequent card in deck');
  }
  return card;
}

describe('Canonical 360×640 Story Card Prototype (Card 6: top_three_frequent)', () => {
  it('defines an exact 9:16 logical canvas (360×640) that scales by an integer 3× to 1080×1920', () => {
    expect(CANONICAL_CARD_WIDTH_PX / CANONICAL_CARD_HEIGHT_PX).toBe(9 / 16);
    expect(CANONICAL_CARD_WIDTH_PX * CANONICAL_EXPORT_SCALE).toBe(1080);
    expect(CANONICAL_CARD_HEIGHT_PX * CANONICAL_EXPORT_SCALE).toBe(1920);
  });

  it('computes uniform proportional scaling across MacBook Air, iPad mini (portrait & landscape), and iPhone 15 Pro (portrait & landscape)', () => {
    // MacBook Air 1440×900 (stage ~1240×678)
    const macScale = computeCanonicalCardScale(1240, 678);
    expect(macScale).toBeCloseTo(678 / 640, 3);
    expect((360 * macScale) / (640 * macScale)).toBeCloseTo(9 / 16, 6);

    // iPad mini Portrait 744×1133 (stage ~576×980) -> prioritizes available display area
    const ipadPortraitScale = computeCanonicalCardScale(576, 980);
    expect(ipadPortraitScale).toBeCloseTo(1.53125, 3);

    // iPad mini Landscape 1133×744 (stage ~940×530)
    const ipadLandscapeScale = computeCanonicalCardScale(940, 530);
    expect(ipadLandscapeScale).toBeCloseTo(530 / 640, 3);

    // iPhone 15 Pro Portrait 393×852 without 104px lateral nav reservation (stage ~361×730)
    const iphonePortraitScale = computeCanonicalCardScale(361, 730);
    expect(iphonePortraitScale).toBeCloseTo(361 / 360, 3);

    // iPhone 15 Pro Landscape 852×393 (stage ~680×287)
    const iphoneLandscapeScale = computeCanonicalCardScale(680, 287);
    expect(iphoneLandscapeScale).toBeCloseTo(287 / 640, 3);
  });

  it('renders Card 6 with zero viewport breakpoints (sm:/md:/lg:), zero cqi units, and zero player chrome', () => {
    const card = getPrototypeCard();
    const html = renderStoryCardBody(card);

    expect(html).toContain('canonical-card-canvas');
    expect(html).toContain('data-canonical-canvas="360x640"');
    expect(html).toContain('story-card-frame');
    expect(html).not.toMatch(/\b(sm|md|lg|xl):/);
    expect(html).not.toContain('story-card-title-display');
    expect(html).not.toContain('story-card-hero-num');
    expect(html).not.toContain('story-card-hero-mega');
    expect(html).not.toContain('cqi');

    // Zero player chrome
    expect(html).not.toContain('prev-story-btn');
    expect(html).not.toContain('next-story-btn');
    expect(html).not.toContain('share-story-btn');

    // Preserves visual identity, ranking, die-cut stickers, simplified header, IG safe zones & new footer
    expect(html).toContain('data-story-theme="cream"');
    expect(html).toContain('crossorigin="anonymous"');
    expect(html).toContain('data-die-cut="true"');
    expect(html).toContain('story-sticker-float');
    expect(html).toContain('#1');

    // Section 1: Simplified header without feather SVG
    const headerMatch = html.match(/<header[\s\S]*?<\/header>/);
    expect(headerMatch).toBeTruthy();
    expect(headerMatch?.[0]).toContain('eBird Wrapped');
    expect(headerMatch?.[0]).not.toContain('<svg');

    // Simplified hierarchy: no category pill (eyebrow) and no redundant narrative paragraph
    expect(html).not.toContain(card.eyebrow);
    if (card.narrative) {
      expect(html).not.toContain(card.narrative);
    }

    // Section 2: New standardized two-line footer without species/Huashu attribution
    const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
    expect(footerMatch).toBeTruthy();
    expect(footerMatch?.[0]).toContain(CANONICAL_STORY_FOOTER.disclaimer);
    expect(footerMatch?.[0]).toContain(CANONICAL_STORY_FOOTER.url);
    expect(footerMatch?.[0]).not.toContain('Huashu');
    expect(footerMatch?.[0]).not.toContain('CC BY 4.0');

    // Section 3: Instagram Stories safe-zone padding (80px top -> 240px, 106px bottom -> 318px)
    expect(INSTAGRAM_STORIES_SAFE_ZONE_PX.top * CANONICAL_EXPORT_SCALE).toBe(240);
    expect(INSTAGRAM_STORIES_SAFE_ZONE_PX.bottom * CANONICAL_EXPORT_SCALE).toBe(318);
    expect(html).toContain('pt-[80px]');
    expect(html).toContain('pb-[106px]');

    // Alternating sequence: sticker-first for 1st & 3rd entries, info-first for middle (2nd) entry
    const listItems = html.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
    expect(listItems).toHaveLength(3);
    listItems.forEach((itemHtml, idx) => {
      const stickerIdx = itemHtml.indexOf('story-sticker-float');
      const infoCellIdx = itemHtml.indexOf('rounded-[16px]');
      expect(stickerIdx).toBeGreaterThan(-1);
      expect(infoCellIdx).toBeGreaterThan(-1);
      if (idx === 1) {
        expect(infoCellIdx).toBeLessThan(stickerIdx);
        expect(itemHtml).toContain('-mr-[6px]');
        expect(itemHtml).toContain('justify-end');
      } else {
        expect(stickerIdx).toBeLessThan(infoCellIdx);
        expect(itemHtml).toContain('-ml-[6px]');
        expect(itemHtml).toContain('justify-start');
      }
    });
  });

  it('applies explicit, deterministic dynamic-content guardrails for long names, localized titles, ties, and missing stickers', () => {
    const base = getPrototypeCard();
    const stressCard: WrappedStoryCard = {
      ...base,
      title: 'Las 3 Especies Más Frecuentemente Observadas en el Año',
      narrative:
        'Northern Rough-winged Swallow, Black-crowned Night Heron, White-throated Toucan shared the top spot — each appearing on 14 checklists (42.5% of your 2025 lists).',
      rankedList: [
        {
          rank: 1,
          isTiedWithPrevious: false,
          primaryLabel: 'Northern Rough-winged Swallow',
          secondaryLabel: 'Stelgidopteryx serripennis',
          metricBadge: '14 checklists',
          subMetricBadge: '42.5% of lists',
          sticker: base.rankedList?.[0]?.sticker
        },
        {
          rank: 1,
          isTiedWithPrevious: true,
          primaryLabel: 'Black-crowned Night Heron',
          secondaryLabel: 'Nycticorax nycticorax',
          metricBadge: '14 checklists',
          subMetricBadge: '42.5% of lists',
          sticker: undefined
        },
        {
          rank: 3,
          isTiedWithPrevious: false,
          primaryLabel: 'White-throated Toucan (Yellow-throated)',
          secondaryLabel: 'Ramphastos tucanus culminatus',
          metricBadge: '9 checklists',
          subMetricBadge: '27.3% of lists',
          sticker: base.rankedList?.[2]?.sticker
        }
      ]
    };

    const guardrails = getTopThreeContentGuardrails(stressCard);
    expect(guardrails.titleFontPx).toBe(18);
    expect(guardrails.narrativeFontPx).toBe(10.5);
    expect(guardrails.entries[0]?.primaryFontPx).toBe(12);
    expect(guardrails.entries[1]?.primaryFontPx).toBe(12);
    expect(guardrails.entries[2]?.primaryFontPx).toBe(12);
    expect(guardrails.entries[2]?.secondaryFontPx).toBe(9.5);

    const html = renderStoryCardBody(stressCard);
    // Preserves full long species names via 2-line wrap rather than single-line CSS truncate
    expect(html).toContain('Northern Rough-winged Swallow');
    expect(html).toContain('White-throated Toucan (Yellow-throated)');
    expect(html).not.toContain('Tied');
    expect(html).toContain('#1');
    expect(html).toContain('#2');
    expect(html).toContain('#3');
    expect(html).not.toMatch(/\btruncate\b/);
  });

  it('produces a 1:1 1080×1920 SVG and foreignObject export payload with scaled CSS and inline px styles', () => {
    const canonicalCloneStyle: Record<string, string> = {};
    const canonicalChildAttrs: Record<string, string> = {
      style: 'font-size: 20px; bottom: 0.84em; transform: translateX(-38%);'
    };
    const fakeCanonicalDescendant = {
      getAttribute: (name: string) => canonicalChildAttrs[name] ?? null,
      setAttribute: (name: string, val: string) => {
        canonicalChildAttrs[name] = val;
      }
    } as unknown as HTMLElement;

    const canonicalCloneAttrs: Record<string, string> = {
      style: 'padding: 10px 12px;'
    };
    const fakeCanonicalEl = {
      classList: { contains: (cls: string) => cls === 'canonical-card-canvas' },
      dataset: { canonicalCanvas: '360x640' },
      cloneNode: () => ({
        style: canonicalCloneStyle,
        getAttribute: (name: string) => canonicalCloneAttrs[name] ?? null,
        setAttribute: (name: string, val: string) => {
          canonicalCloneAttrs[name] = val;
        },
        querySelectorAll: () => [fakeCanonicalDescendant]
      })
    } as unknown as HTMLElement;

    const legacyCloneStyle: Record<string, string> = {};
    const fakeLegacyEl = {
      classList: { contains: () => false },
      dataset: {},
      cloneNode: () => ({
        style: legacyCloneStyle
      })
    } as unknown as HTMLElement;

    const wrapperStyles: Array<Record<string, string>> = [];
    const origDoc = globalThis.document;
    const origSerializer = globalThis.XMLSerializer;

    (globalThis as unknown as Record<string, unknown>).document = {
      createElement: () => {
        const style: Record<string, string> = {};
        wrapperStyles.push(style);
        return {
          setAttribute: () => {},
          appendChild: () => {},
          style
        };
      }
    };
    (globalThis as unknown as Record<string, unknown>).XMLSerializer = class {
      serializeToString() {
        return '<div xmlns="http://www.w3.org/1999/xhtml"><article /></div>';
      }
    };

    try {
      const sampleCss = '.pt-\\[80px\\]{padding-top:80px;}';
      const canonicalSvg = buildStandaloneExportSvgMarkup(fakeCanonicalEl, sampleCss);
      expect(canonicalSvg).toContain('width="1080" height="1920" viewBox="0 0 1080 1920"');
      expect(canonicalSvg).toContain('<foreignObject x="0" y="0" width="1080" height="1920">');
      expect(canonicalSvg).toContain('<style><![CDATA[.pt-\\[80px\\]{padding-top:240px;}]]></style>');
      expect(canonicalCloneStyle.width).toBe('1080px');
      expect(canonicalCloneStyle.height).toBe('1920px');
      expect(canonicalCloneStyle.borderRadius).toBe('0px');
      expect(canonicalCloneStyle.borderWidth).toBe('0px');
      expect(canonicalCloneStyle.borderStyle).toBe('none');
      expect(wrapperStyles[0]?.width).toBe('1080px');
      expect(wrapperStyles[0]?.height).toBe('1920px');
      expect(wrapperStyles[0]?.fontSize).toBe('48px');
      expect(canonicalCloneAttrs.style).toBe('padding: 30px 36px;');
      expect(canonicalChildAttrs.style).toBe(
        'font-size: 60px; bottom: 0.84em; transform: translateX(-38%);'
      );

      const legacySvg = buildStandaloneExportSvgMarkup(fakeLegacyEl, '.box{padding:10px}');
      expect(legacySvg).toContain('width="1080" height="1920" viewBox="0 0 1080 1920"');
      expect(legacySvg).toContain('<foreignObject x="0" y="0" width="1080" height="1920">');
      expect(legacyCloneStyle.width).toBe('1080px');
      expect(legacyCloneStyle.height).toBe('1920px');
      expect(legacyCloneStyle.borderRadius).toBeUndefined();
      expect(wrapperStyles[1]?.width).toBe('1080px');
      expect(wrapperStyles[1]?.height).toBe('1920px');
    } finally {
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).XMLSerializer = origSerializer;
    }
  });

  it('scales CSS px and rem declaration values for export without mutating selectors, media queries, urls, strings, or em/% units', () => {
    const inputCss = [
      ':root{--spacing:.25rem;--text-xs:.75rem;}',
      '.pt-\\[80px\\]:hover{padding-top:80px;margin-left:-10px;line-height:1.12;font-size:.84em;}',
      '.story-pattern-dots{background-image:radial-gradient(#fff 1.35px,transparent 1.35px),url("data:image/svg+xml,<svg width=\\"10px\\"></svg>");background-size:16px 16px;}',
      '@media (max-width: 639px){.card{border-radius:18px;box-shadow:0 4px 12px rgba(0,0,0,.25);content:"20px";/* 10px comment */}}'
    ].join('');

    const scaled = scaleCssTextForExport(inputCss, 3);

    expect(scaled).toContain(':root{--spacing:12px;--text-xs:36px;}');
    expect(scaled).toContain('.pt-\\[80px\\]:hover{padding-top:240px;margin-left:-30px;line-height:1.12;font-size:.84em;}');
    expect(scaled).toContain(
      '.story-pattern-dots{background-image:radial-gradient(#fff 4.05px,transparent 4.05px),url("data:image/svg+xml,<svg width=\\"10px\\"></svg>");background-size:48px 48px;}'
    );
    expect(scaled).toContain(
      '@media (max-width: 639px){.card{border-radius:54px;box-shadow:0 12px 36px rgba(0,0,0,.25);content:"20px";/* 10px comment */}}'
    );
    expect(scaleCssTextForExport(inputCss, 1)).toBe(inputCss);
  });

  it('computes exact Euclidean silhouette distances for uniform white die-cut sticker outlines', () => {
    const w = 9;
    const h = 9;
    const mask = new Uint8Array(w * h);
    mask[4 * w + 4] = 1; // single center pixel at (4, 4)

    const distSq = computeEuclideanDistanceSquaredMask(mask, w, h);
    expect(distSq[4 * w + 4]).toBe(0);
    expect(distSq[4 * w + 6]).toBe(4); // dx = 2 -> distSq = 4
    expect(distSq[2 * w + 2]).toBe(8); // dx = -2, dy = -2 -> distSq = 8
    expect(distSq[0]).toBe(32); // dx = -4, dy = -4 -> distSq = 32
  });

  it('guarantees both first and final lifer stickers preserve data: URLs and strip onerror handlers during SVG export serialization', () => {
    const origDoc = globalThis.document;
    const origSerializer = globalThis.XMLSerializer;

    try {
      const sticker1Attrs: Record<string, string> = {
        src: 'data:image/png;base64,STICKER1',
        'data-die-cut': 'true',
        class: 'w-full h-full object-contain story-sticker-float',
        onerror: 'this.style.display="none"'
      };
      const sticker2Attrs: Record<string, string> = {
        src: './stickers/second-lifer.webp', // property was set to data: URL, but attribute was initially relative
        'data-die-cut': 'true',
        class: 'w-full h-full object-contain story-sticker-float',
        onerror: 'this.style.display="none"'
      };

      const parent1 = {
        className: 'w-[76px] h-[76px] justify-end -mr-[6px] shrink-0 flex items-center',
        style: {} as Record<string, string>
      };
      const parent2 = {
        className: 'w-[76px] h-[76px] justify-end -mr-[6px] shrink-0 flex items-center',
        style: {} as Record<string, string>
      };

      const sticker1El = {
        tagName: 'IMG',
        className: 'w-full h-full object-contain story-sticker-float',
        parentElement: parent1,
        src: 'data:image/png;base64,STICKER1',
        style: { display: '' } as Record<string, string>,
        getAttribute: (k: string) => sticker1Attrs[k] ?? null,
        setAttribute: (k: string, v: string) => {
          sticker1Attrs[k] = v;
        },
        removeAttribute: (k: string) => {
          delete sticker1Attrs[k];
        }
      };

      const sticker2El = {
        tagName: 'IMG',
        className: 'w-full h-full object-contain story-sticker-float',
        parentElement: parent2,
        src: 'data:image/png;base64,STICKER2',
        style: { display: 'none' } as Record<string, string>, // previously hidden by onerror before hydration
        getAttribute: (k: string) => sticker2Attrs[k] ?? null,
        setAttribute: (k: string, v: string) => {
          sticker2Attrs[k] = v;
        },
        removeAttribute: (k: string) => {
          delete sticker2Attrs[k];
        }
      };

      const cloneStyle: Record<string, string> = {};
      const fakeCardEl = {
        classList: { contains: (cls: string) => cls === 'canonical-card-canvas' },
        dataset: { canonicalCanvas: '360x640' },
        cloneNode: () => ({
          style: cloneStyle,
          getAttribute: () => null,
          setAttribute: () => {},
          querySelectorAll: (sel: string) => (sel === 'img' ? [sticker1El, sticker2El] : [])
        })
      } as unknown as HTMLElement;

      (globalThis as unknown as Record<string, unknown>).document = {
        createElement: () => ({
          setAttribute: () => {},
          appendChild: () => {},
          style: {}
        })
      };

      (globalThis as unknown as Record<string, unknown>).XMLSerializer = class {
        serializeToString() {
          return `<img src="${sticker1Attrs.src}" onerror="${sticker1Attrs.onerror ?? ''}" style="display:${sticker1El.style.display}" /><img src="${sticker2Attrs.src}" onerror="${sticker2Attrs.onerror ?? ''}" style="display:${sticker2El.style.display}" />`;
        }
      };

      const svg = buildStandaloneExportSvgMarkup(fakeCardEl, '');
      expect(svg).toContain('src="data:image/png;base64,STICKER1"');
      expect(svg).toContain('src="data:image/png;base64,STICKER2"');
      expect(sticker1Attrs.onerror).toBeUndefined();
      expect(sticker2Attrs.onerror).toBeUndefined();
      expect(sticker2El.style.display).not.toBe('none');
      // Explicit 228px (76px * 3) dimensions on attributes and GPU compositing layer to prevent WebKit foreignObject drop
      expect(sticker1Attrs.width).toBe('228');
      expect(sticker1Attrs.height).toBe('228');
      expect(sticker2Attrs.width).toBe('228');
      expect(sticker2Attrs.height).toBe('228');
      // No double-scaling via inline px styles: sizing is governed by scaled CSS classes and HTML attributes
      expect(sticker1El.style.width).toBeUndefined();
      expect(parent1.style.width).toBeUndefined();
      expect(sticker1El.style.transform).toBe('translateZ(0)');
      expect(sticker2El.style.transform).toBe('translateZ(0)');
      expect(parent1.style.transform).toBe('translateZ(0)');
      expect(parent2.style.transform).toBe('translateZ(0)');
    } finally {
      (globalThis as unknown as Record<string, unknown>).document = origDoc;
      (globalThis as unknown as Record<string, unknown>).XMLSerializer = origSerializer;
    }
  });
});
