import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveCardVisualSlot } from '../../src/config/wrappedVisuals';
import { renderWrappedCardShell } from '../../src/modules/10-story-player/wrappedDeckCards';
import { resolveAssetUrl } from '../../src/themes';
import {
  ARCHIVO_EXPORT_FONT_SOURCES,
  loadArchivoEmbeddedFontCss,
  prewarmWrappedBackgrounds,
  resetArchivoFontCacheForTests
} from '../../src/modules/11-story-exporter/storyExporter';

const REPO_ROOT = resolve(__dirname, '../..');

describe('Bloque A — Wrapped Shared Infrastructure (Shell, Archivo Font & Prewarm)', () => {
  afterEach(() => {
    resetArchivoFontCacheForTests();
    vi.restoreAllMocks();
  });

  describe('1. Archivo variable font assets & CSS isolation', () => {
    it('ships both Archivo variable woff2 subsets in public/fonts/ with valid WOFF2 headers', () => {
      for (const source of ARCHIVO_EXPORT_FONT_SOURCES) {
        const publicFontPath = resolve(REPO_ROOT, 'public', source.relativePath);
        expect(existsSync(publicFontPath)).toBe(true);
        const fontBytes = readFileSync(publicFontPath);
        expect(fontBytes.byteLength).toBeGreaterThan(10_000);
        expect(fontBytes.subarray(0, 4).toString('ascii')).toBe('wOF2');
      }
    });

    it('keeps wrapped-cards.css strictly scoped to .wrapped-card-shell with no rules targeting legacy canonical classes', () => {
      const css = readFileSync(
        resolve(REPO_ROOT, 'src/styles/wrapped-cards.css'),
        'utf-8'
      );
      expect(css).toContain('font-family: "Archivo"');
      expect(css).toContain('/fonts/Archivo-Variable-latin.woff2');
      expect(css).toContain('/fonts/Archivo-Variable-latin-ext.woff2');
      expect(css).toContain('.wrapped-card-shell');
      expect(css).toContain('.wrapped-card-shell.is-wrapped-4-5');
      expect(css).toContain('100dvh');

      // Ensure no selector targets legacy canonical card classes
      const strippedComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
      expect(strippedComments).not.toContain('.canonical-card-canvas');
      expect(strippedComments).not.toContain('.is-post-4-5');
    });
  });

  describe('2. Wrapped Card Shell (renderWrappedCardShell)', () => {
    it('applies visualSlot, 9:16 WebP background <img>, and accent CSS custom properties without header/footer/motifs', () => {
      const slot = resolveCardVisualSlot('intro');
      const html = renderWrappedCardShell({
        cardId: 'intro',
        targetYear: 2025,
        visualSlot: slot,
        format: '9:16',
        bodyHtml: '<h1 id="wrapped-title" class="wrapped-title">Your 2025 eBird Wrapped</h1>',
        ariaLabelledBy: 'wrapped-title'
      });

      expect(html).toContain('class="story-card-frame wrapped-card-shell"');
      expect(html).toContain('data-wrapped-shell="true"');
      expect(html).toContain('data-story-card-id="intro"');
      expect(html).toContain('data-editorial-position="0"');
      expect(html).toContain('data-wrapped-bg-id="16-violet-green-top-arcs"');
      expect(html).toContain('data-wrapped-accent-id="lavender"');
      expect(html).toContain('data-canonical-canvas="360x640"');
      expect(html).not.toContain('data-canonical-format="4:5"');
      expect(html).toContain('--wrapped-card-accent: #A1A1F7');
      expect(html).toContain('--wrapped-card-accent-glow: rgba(161, 161, 247, 0.28)');
      expect(html).toContain('--wrapped-card-accent-soft: rgba(161, 161, 247, 0.16)');
      expect(html).toContain(
        `<img class="wrapped-card-bg" src="${resolveAssetUrl('assets/wrapped-backgrounds/9x16/16-violet-green-top-arcs.webp')}"`
      );
      expect(html).toContain('<div class="wrapped-card-content">');
      expect(html).toContain('Your 2025 eBird Wrapped');
      // No legacy institutional header; discreet project footer is preserved
      expect(html).not.toContain('<header');
      expect(html).toContain('<footer class="wrapped-card-footer">');
      expect(html).toContain('noeliachalfoun.com/ebirdwrapped');
    });

    it('resolves 4:5 WebP background and 360x450 canvas attributes when format is 4:5', () => {
      const html = renderWrappedCardShell({
        cardId: 'birding_personality',
        targetYear: 2025,
        format: '4:5',
        bodyHtml: '<p class="wrapped-title">Horizon Seeker</p>'
      });

      expect(html).toContain('is-wrapped-4-5');
      expect(html).toContain('data-canonical-canvas="360x450"');
      expect(html).toContain('data-canonical-format="4:5"');
      expect(html).toContain('data-editorial-position="29"');
      expect(html).toContain('data-wrapped-bg-id="16-violet-green-top-arcs"');
      expect(html).toContain('data-wrapped-accent-id="lavender"');
      expect(html).toContain('--wrapped-card-accent: #A1A1F7');
      expect(html).toContain(
        `<img class="wrapped-card-bg" src="${resolveAssetUrl('assets/wrapped-backgrounds/4x5/16-violet-green-top-arcs.webp')}"`
      );
    });

    it('resolves identical visual slots regardless of visible navigation subset', () => {
      const fullDeckHtml = renderWrappedCardShell({
        cardId: 'every_bird_counted',
        targetYear: 2025,
        bodyHtml: '<p>48</p>'
      });
      const sparseDeckHtml = renderWrappedCardShell({
        cardId: 'every_bird_counted',
        targetYear: 2025,
        visualSlot: resolveCardVisualSlot('every_bird_counted'),
        bodyHtml: '<p>48</p>'
      });

      expect(fullDeckHtml).toBe(sparseDeckHtml);
      expect(fullDeckHtml).toContain('data-editorial-position="13"');
      expect(fullDeckHtml).toContain('data-wrapped-bg-id="17-violet-green-bottom-waves"');
      expect(fullDeckHtml).toContain('data-wrapped-accent-id="lime"');
    });
  });

  describe('3. Archivo base64 embedding for PNG export', () => {
    it('loads real Archivo woff2 files and builds autonomous base64 @font-face CSS rules', async () => {
      const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const match = ARCHIVO_EXPORT_FONT_SOURCES.find(
          (s) => url.endsWith(s.relativePath) || url.endsWith(s.rootPath)
        );
        if (!match) {
          return new Response(null, { status: 404 });
        }
        const bytes = readFileSync(resolve(REPO_ROOT, 'public', match.relativePath));
        return new Response(bytes, {
          status: 200,
          headers: { 'Content-Type': 'font/woff2' }
        });
      }) as unknown as typeof fetch;

      const css = await loadArchivoEmbeddedFontCss(mockFetch);
      expect(css).toContain('@font-face');
      expect(css).toContain('font-family: "Archivo"');
      expect(css).toContain('font-weight: 100 900');
      expect(css).toContain('data:font/woff2;base64,');
      // Both latin-ext and latin subsets embedded
      expect(css.match(/data:font\/woff2;base64,/g)).toHaveLength(2);

      // Second call uses in-memory cache without re-fetching
      const callCountAfterFirst = (mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
      const cachedCss = await loadArchivoEmbeddedFontCss(mockFetch);
      expect(cachedCss).toBe(css);
      expect((mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
        callCountAfterFirst
      );
    });

    it('fails gracefully (returns empty string without throwing) if Archivo fonts cannot be fetched', async () => {
      const failingFetch = vi.fn(async () => {
        throw new Error('Network unavailable');
      }) as unknown as typeof fetch;

      const css = await loadArchivoEmbeddedFontCss(failingFetch);
      expect(css).toBe('');
    });
  });

  describe('4. Wrapped WebP background prewarming', () => {
    it('prewarms only requested active + next slots for the selected format (9:16 and 4:5) and handles errors gracefully', async () => {
      const requestedUrls: string[] = [];
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          requestedUrls.push(String(input));
          return new Response(null, { status: 500 });
        })
      );

      const slot1 = resolveCardVisualSlot('intro');
      const slot2 = resolveCardVisualSlot('total_lifers');

      // 9:16 prewarm — should only request those 2 backgrounds (never all 30)
      await expect(
        prewarmWrappedBackgrounds([slot1, slot2, slot1], '9:16')
      ).resolves.toBeUndefined();
      expect(requestedUrls).toEqual([
        resolveAssetUrl('assets/wrapped-backgrounds/9x16/16-violet-green-top-arcs.webp'),
        resolveAssetUrl('assets/wrapped-backgrounds/9x16/17-violet-green-bottom-waves.webp')
      ]);

      // 4:5 prewarm — resolves 4x5 paths and handles network throw gracefully
      requestedUrls.length = 0;
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          requestedUrls.push(String(input));
          throw new Error('Offline');
        })
      );

      await expect(
        prewarmWrappedBackgrounds([slot1], '4:5')
      ).resolves.toBeUndefined();
      expect(requestedUrls).toEqual([
        resolveAssetUrl('assets/wrapped-backgrounds/4x5/16-violet-green-top-arcs.webp')
      ]);
    });
  });
});
