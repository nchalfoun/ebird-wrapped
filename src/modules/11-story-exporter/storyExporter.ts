import { APP_CONFIG } from '../../config/constants';
import {
  resolveWrappedBackgroundSrc,
  type WrappedVisualSlot
} from '../../config/wrappedVisuals';
import { resolveAssetUrl } from '../../themes';
import type { ShareCardAspectRatio } from '../../types/analytics';
import type { WrappedStoryCard } from '../../types/story';
import type { WrappedDeckCardV2 } from '../09-story-selector/wrappedStorySelector';
import { getBirdingPersonalityBadgeUrl } from '../10-story-player/canonicalDeckCards';
import type { RenderStoryCardOptions } from '../10-story-player/canonicalTopThreePrototype';

export type ExportableStoryCard = WrappedDeckCardV2 | WrappedStoryCard;

function isWrappedDeckCardV2(card: ExportableStoryCard): card is WrappedDeckCardV2 {
  return 'archetype' in card && 'visualSlot' in card;
}

export function getExportCardShareTitle(card: ExportableStoryCard): string {
  if (!isWrappedDeckCardV2(card)) {
    return card.title;
  }
  switch (card.archetype) {
    case 'intro':
      return card.headline;
    case 'big_stat':
      return card.eyebrow;
    case 'fraction_hero':
      return card.spanLabel || card.unitLabel;
    case 'monthly_chart':
    case 'diurnal_extreme':
    case 'species_spotlight':
    case 'ranked_list':
    case 'location_spotlight':
    case 'hotspot_spotlight':
      return card.title;
    case 'world_map_footprint':
      return card.unitLabel;
    case 'daily_record':
      return card.title || card.eyebrow || card.heroValue;
    case 'persona_badge':
      return card.personaTitle;
  }
}
import {
  hydrateCanonicalDieCutStickers,
  resolveDieCutStickerDataUrl,
  WRAPPED_DIE_CUT_STICKER_OPTIONS
} from '../12-sticker-resolver/dieCutSticker';
import { verifyStickerAvailability } from '../12-sticker-resolver/stickerAvailability';

const LEGACY_EXPORT_BASE_WIDTH_PX = 392;
const LEGACY_EXPORT_BASE_HEIGHT_PX = 697;
const CANONICAL_EXPORT_BASE_WIDTH_PX = 360;
const CANONICAL_EXPORT_BASE_HEIGHT_PX = 640;
const CANONICAL_POST_EXPORT_BASE_HEIGHT_PX = 450;

export const ARCHIVO_EXPORT_FONT_SOURCES = [
  {
    relativePath: 'fonts/Archivo-Variable-latin-ext.woff2',
    rootPath: '/fonts/Archivo-Variable-latin-ext.woff2',
    unicodeRange:
      'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'
  },
  {
    relativePath: 'fonts/Archivo-Variable-latin.woff2',
    rootPath: '/fonts/Archivo-Variable-latin.woff2',
    unicodeRange:
      'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
  }
] as const;

const inlinedImageCache = new Map<string, string>();
let archivoEmbeddedFontCssCache: string | null = null;
let archivoEmbeddedFontPromise: Promise<string> | null = null;

export interface ExportCardResult {
  readonly method: 'web_share' | 'download_fallback';
  readonly fileName: string;
}

export function collectDocumentCssText(): string {
  if (typeof document === 'undefined' || !document.styleSheets) {
    return '';
  }
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      for (const rule of Array.from(rules)) {
        chunks.push(rule.cssText);
      }
    } catch {
      // Ignore unreadable cross-origin stylesheets
    }
  }
  return chunks.join('\n');
}

async function waitForImageElement(img: HTMLImageElement): Promise<void> {
  if (img.complete && img.naturalWidth > 0) {
    return;
  }
  await new Promise<void>((resolve) => {
    const done = () => {
      img.removeEventListener('load', done);
      img.removeEventListener('error', done);
      resolve();
    };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to encode asset blob as data URL.'));
    reader.readAsDataURL(blob);
  });
}

function utf8ToBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function getExportBaseDimensions(
  cardElement: HTMLElement,
  targetWidth: number = APP_CONFIG.shareCardDimensions['9:16'].width,
  targetHeight: number = APP_CONFIG.shareCardDimensions['9:16'].height
): {
  readonly baseWidth: number;
  readonly baseHeight: number;
  readonly isCanonical: boolean;
} {
  const is4x5 =
    cardElement.dataset.canonicalCanvas === '360x450' ||
    cardElement.dataset.canonicalFormat === '4:5' ||
    (targetWidth === APP_CONFIG.shareCardDimensions['4:5'].width &&
      targetHeight === APP_CONFIG.shareCardDimensions['4:5'].height);
  const isCanonical =
    cardElement.classList.contains('canonical-card-canvas') ||
    cardElement.dataset.canonicalCanvas === '360x640' ||
    cardElement.dataset.canonicalCanvas === '360x450' ||
    cardElement.dataset.canonicalFormat === '4:5';
  if (isCanonical) {
    return {
      baseWidth: CANONICAL_EXPORT_BASE_WIDTH_PX,
      baseHeight: is4x5
        ? CANONICAL_POST_EXPORT_BASE_HEIGHT_PX
        : CANONICAL_EXPORT_BASE_HEIGHT_PX,
      isCanonical: true
    };
  }
  return {
    baseWidth: LEGACY_EXPORT_BASE_WIDTH_PX,
    baseHeight: LEGACY_EXPORT_BASE_HEIGHT_PX,
    isCanonical: false
  };
}

async function fetchImageAsDataUrl(url: string, useCors = false): Promise<string | null> {
  const cached = inlinedImageCache.get(url);
  if (cached) {
    return cached;
  }
  try {
    const response = await fetch(url, useCors ? { mode: 'cors' } : undefined);
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    if (blob.size === 0 || (blob.type && !blob.type.startsWith('image/'))) {
      return null;
    }
    const dataUrl = await blobToDataUrl(blob);
    if (dataUrl) {
      inlinedImageCache.set(url, dataUrl);
      return dataUrl;
    }
  } catch {
    return null;
  }
  return null;
}

export interface PrewarmStoryCardOptions {
  readonly format?: ShareCardAspectRatio;
  /** Visual slot of the active Wrapped card (prewarms its WebP background). */
  readonly visualSlot?: WrappedVisualSlot;
  /** Optional visual slot of the next Wrapped card for instant transitions. */
  readonly nextVisualSlot?: WrappedVisualSlot;
}

async function arrayBufferToBase64(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fetchFontAsBase64DataUrl(
  candidateUrls: readonly string[],
  fetchImpl: typeof fetch
): Promise<string | null> {
  for (const url of candidateUrls) {
    try {
      const response = await fetchImpl(url);
      if (!response.ok) {
        continue;
      }
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength === 0) {
        continue;
      }
      const base64 = await arrayBufferToBase64(buffer);
      if (base64) {
        return `data:font/woff2;base64,${base64}`;
      }
    } catch {
      // Try next candidate URL
    }
  }
  return null;
}

function resolveRuntimeBaseUrl(): string | null {
  if (typeof document !== 'undefined' && document.baseURI) {
    return document.baseURI;
  }
  if (typeof window !== 'undefined' && window.location?.href) {
    return window.location.href;
  }
  return null;
}

/**
 * Loads the local Archivo variable font subsets and builds autonomous base64
 * `@font-face` rules for embedding inside SVG `<foreignObject>` PNG exports.
 * Fails gracefully (returns empty string) if fonts cannot be fetched.
 */
export async function loadArchivoEmbeddedFontCss(
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  if (archivoEmbeddedFontCssCache !== null) {
    return archivoEmbeddedFontCssCache;
  }
  if (archivoEmbeddedFontPromise) {
    return archivoEmbeddedFontPromise;
  }

  archivoEmbeddedFontPromise = (async () => {
    try {
      const baseUrl = resolveRuntimeBaseUrl();
      const rules = await Promise.all(
        ARCHIVO_EXPORT_FONT_SOURCES.map(async (source) => {
          const candidates = baseUrl
            ? [
                new URL(source.relativePath, baseUrl).href,
                source.rootPath
              ]
            : [source.relativePath, source.rootPath];

          const dataUrl = await fetchFontAsBase64DataUrl(candidates, fetchImpl);
          if (!dataUrl) {
            return '';
          }
          return [
            '@font-face {',
            '  font-family: "Archivo";',
            '  font-style: normal;',
            '  font-weight: 100 900;',
            '  font-stretch: 100%;',
            '  font-display: swap;',
            `  src: url("${dataUrl}") format("woff2");`,
            `  unicode-range: ${source.unicodeRange};`,
            '}'
          ].join('\n');
        })
      );

      const css = rules.filter(Boolean).join('\n');
      if (css) {
        archivoEmbeddedFontCssCache = css;
      }
      return css;
    } catch {
      return '';
    } finally {
      archivoEmbeddedFontPromise = null;
    }
  })();

  return archivoEmbeddedFontPromise;
}

/** Test-only helper to reset in-memory Archivo font embedding cache. */
export function resetArchivoFontCacheForTests(): void {
  archivoEmbeddedFontCssCache = null;
  archivoEmbeddedFontPromise = null;
}

/**
 * Pre-fetches and caches only the requested Wrapped WebP backgrounds (e.g. active
 * and optionally next card) for the specified export aspect ratio. Never loads all
 * 30 backgrounds and silently ignores load failures so navigation is never blocked.
 */
export async function prewarmWrappedBackgrounds(
  slots: readonly WrappedVisualSlot[],
  format: ShareCardAspectRatio = '9:16'
): Promise<void> {
  const uniqueBgIds = new Set<string>();
  const baseUrl = resolveRuntimeBaseUrl();
  const entries: Array<{ resolvedUrl: string; rootFallbackUrl: string }> = [];

  for (const slot of slots) {
    if (!slot?.background?.id || uniqueBgIds.has(slot.background.id)) continue;
    uniqueBgIds.add(slot.background.id);
    const relPath = resolveWrappedBackgroundSrc(slot.background.id, format);
    const assetPath = resolveAssetUrl(relPath);
    const resolvedUrl = baseUrl ? new URL(assetPath, baseUrl).href : assetPath;
    const rootFallbackUrl = `/${relPath.replace(/^\/+/, '')}`;
    entries.push({ resolvedUrl, rootFallbackUrl });
  }

  await Promise.all(
    entries.map(async ({ resolvedUrl, rootFallbackUrl }) => {
      try {
        const primary = await fetchImageAsDataUrl(resolvedUrl);
        if (!primary && baseUrl && resolvedUrl !== rootFallbackUrl) {
          const fallback = await fetchImageAsDataUrl(rootFallbackUrl);
          if (fallback) {
            inlinedImageCache.set(resolvedUrl, fallback);
          }
        }
      } catch {
        // Non-blocking: ignore background prewarm failure
      }
    })
  );
}

/**
 * Pre-fetches and caches sticker assets (and optional Wrapped WebP backgrounds)
 * for the given card so subsequent Share taps run synchronously within iOS Safari's
 * transient activation window.
 */
export async function prewarmStoryCardAssets(
  card: ExportableStoryCard,
  options?: PrewarmStoryCardOptions
): Promise<void> {
  const seenUrls = new Set<string>();
  const urls: Array<{ url: string; cdnUrl?: string; mirrorUrl?: string; assetPath?: string }> = [];
  const collectSticker = (imageUrl?: string | null, assetPath?: string) => {
    if (!imageUrl || seenUrls.has(imageUrl)) return;
    seenUrls.add(imageUrl);
    const rawAsset = (assetPath || '').replace(/^public\//, '').replace(/^\/+/, '');
    const cdnUrl = rawAsset
      ? `https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/${rawAsset}`
      : undefined;
    const mirrorUrl = rawAsset
      ? `https://cdn.jsdelivr.net/gh/alchaincyf/huashu-bird-sticker@main/${rawAsset}`
      : undefined;
    urls.push({ url: imageUrl, cdnUrl, mirrorUrl, assetPath: rawAsset });
  };

  if (isWrappedDeckCardV2(card)) {
    switch (card.archetype) {
      case 'species_spotlight':
        collectSticker(card.sticker?.imageUrl, card.sticker?.assetPath);
        break;
      case 'diurnal_extreme':
        collectSticker(card.spotlight?.sticker?.imageUrl, card.spotlight?.sticker?.assetPath);
        break;
      case 'ranked_list':
        card.items.forEach((item) =>
          collectSticker(item.sticker?.imageUrl, item.sticker?.assetPath)
        );
        break;
      case 'location_spotlight':
        collectSticker(card.topSpecies?.sticker?.imageUrl, card.topSpecies?.sticker?.assetPath);
        break;
      case 'hotspot_spotlight':
        card.topSpecies.forEach((sp) =>
          collectSticker(sp.sticker?.imageUrl, sp.sticker?.assetPath)
        );
        break;
      case 'daily_record':
        collectSticker(card.topSpecies?.sticker?.imageUrl, card.topSpecies?.sticker?.assetPath);
        break;
      case 'persona_badge':
        urls.push({ url: getBirdingPersonalityBadgeUrl(card.personalityId) });
        break;
      default:
        break;
    }
  } else {
    collectSticker(card.sticker?.imageUrl, card.sticker?.assetPath);
    card.rankedList?.forEach((e) => collectSticker(e.sticker?.imageUrl, e.sticker?.assetPath));
    card.spotlightPair?.forEach((n) => collectSticker(n.sticker?.imageUrl, n.sticker?.assetPath));
    card.ecologicalStandouts?.forEach((cat) =>
      cat.species.forEach((sp) =>
        collectSticker(sp.sticker?.imageUrl, sp.sticker?.assetPath)
      )
    );
    if (card.cardId === 'birding_personality') {
      urls.push({ url: getBirdingPersonalityBadgeUrl(card.personalityId) });
    }
  }

  const stickerOptions = isWrappedDeckCardV2(card)
    ? WRAPPED_DIE_CUT_STICKER_OPTIONS
    : undefined;
  const tasks: Array<Promise<unknown>> = urls.map(
    async ({ url, cdnUrl, mirrorUrl, assetPath }) => {
      if (assetPath) {
        void verifyStickerAvailability(assetPath);
      }
      const bakedDataUrl = await resolveDieCutStickerDataUrl(
        url,
        cdnUrl,
        mirrorUrl,
        stickerOptions
      );
      const resolvedUrl =
        typeof window !== 'undefined' ? new URL(url, window.location.href).href : url;
      if (bakedDataUrl) {
        inlinedImageCache.set(resolvedUrl, bakedDataUrl);
      }
      const localDataUrl = await fetchImageAsDataUrl(resolvedUrl);
      if (!localDataUrl && cdnUrl) {
        const remoteDataUrl = await fetchImageAsDataUrl(cdnUrl, true);
        if (remoteDataUrl) {
          inlinedImageCache.set(resolvedUrl, remoteDataUrl);
        } else if (mirrorUrl) {
          const mirrorDataUrl = await fetchImageAsDataUrl(mirrorUrl, true);
          if (mirrorDataUrl) {
            inlinedImageCache.set(resolvedUrl, mirrorDataUrl);
          }
        }
      }
    }
  );

  const bgSlots: WrappedVisualSlot[] = [];
  const activeSlot =
    options?.visualSlot ?? (isWrappedDeckCardV2(card) ? card.visualSlot : undefined);
  if (activeSlot) {
    bgSlots.push(activeSlot);
  }
  if (options?.nextVisualSlot) {
    bgSlots.push(options.nextVisualSlot);
  }
  if (bgSlots.length > 0) {
    tasks.push(prewarmWrappedBackgrounds(bgSlots, options?.format ?? '9:16'));
    tasks.push(loadArchivoEmbeddedFontCss());
  }

  await Promise.all(tasks);
}

async function inlineCardImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      img.removeAttribute('loading');
      img.removeAttribute('decoding');
      img.removeAttribute('onerror');
      img.onerror = null;
      if (img.style.display === 'none') {
        img.style.display = '';
      }

      const currentSrc = img.src || '';
      const originalSrc = img.getAttribute('src');

      if (currentSrc.startsWith('data:') && (!originalSrc || !originalSrc.startsWith('data:'))) {
        img.setAttribute('src', currentSrc);
        return;
      }

      if (!originalSrc || originalSrc.startsWith('data:')) {
        return;
      }

      const resolvedUrl =
        typeof window !== 'undefined'
          ? new URL(originalSrc, window.location.href).href
          : originalSrc;
      const cachedOrLocal = await fetchImageAsDataUrl(resolvedUrl);
      if (cachedOrLocal) {
        img.setAttribute('src', cachedOrLocal);
        img.src = cachedOrLocal;
        await waitForImageElement(img);
        return;
      }

      const cdnSrc = img.dataset.cdnSrc;
      if (cdnSrc) {
        const remoteDataUrl = await fetchImageAsDataUrl(cdnSrc, true);
        if (remoteDataUrl) {
          inlinedImageCache.set(resolvedUrl, remoteDataUrl);
          img.setAttribute('src', remoteDataUrl);
          img.src = remoteDataUrl;
          await waitForImageElement(img);
          return;
        }
      }

      const mirrorSrc = img.dataset.mirrorSrc;
      if (mirrorSrc) {
        const mirrorDataUrl = await fetchImageAsDataUrl(mirrorSrc, true);
        if (mirrorDataUrl) {
          inlinedImageCache.set(resolvedUrl, mirrorDataUrl);
          img.setAttribute('src', mirrorDataUrl);
          img.src = mirrorDataUrl;
          await waitForImageElement(img);
          return;
        }
      }

      img.setAttribute('crossorigin', 'anonymous');
      await waitForImageElement(img);
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        return;
      }
      try {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = img.naturalWidth;
        tempCanvas.height = img.naturalHeight;
        const ctx = tempCanvas.getContext('2d');
        if (!ctx) {
          return;
        }
        ctx.drawImage(img, 0, 0);
        const dataUrl = tempCanvas.toDataURL('image/png');
        inlinedImageCache.set(resolvedUrl, dataUrl);
        img.setAttribute('src', dataUrl);
        img.src = dataUrl;
      } catch {
        // Fallback: keep original src if canvas conversion is blocked
      }
    })
  );
}

function formatScaledPx(pxValue: number): string {
  const rounded = Number(pxValue.toFixed(4));
  return `${Object.is(rounded, -0) ? 0 : rounded}px`;
}

function scaleCssLengthValues(valueCss: string, scale: number): string {
  let out = '';
  let i = 0;
  let plainStart = 0;
  const len = valueCss.length;

  const flushPlain = (end: number): void => {
    if (end <= plainStart) return;
    const chunk = valueCss.slice(plainStart, end);
    out += chunk.replace(
      /(^|[\s,:;(/+])([+-]?(?:\d+\.?\d*|\.\d+))(px|rem)(?![a-zA-Z0-9_-])/g,
      (_match, prefix: string, numStr: string, unit: string) => {
        const numeric = Number(numStr);
        if (!Number.isFinite(numeric)) return `${prefix}${numStr}${unit}`;
        const scaled = unit === 'rem' ? numeric * 16 * scale : numeric * scale;
        return `${prefix}${formatScaledPx(scaled)}`;
      }
    );
  };

  while (i < len) {
    const ch = valueCss[i];
    if (ch === '/' && valueCss[i + 1] === '*') {
      flushPlain(i);
      const closeIdx = valueCss.indexOf('*/', i + 2);
      const end = closeIdx === -1 ? len : closeIdx + 2;
      out += valueCss.slice(i, end);
      i = end;
      plainStart = i;
      continue;
    }
    if (ch === '"' || ch === "'") {
      flushPlain(i);
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (valueCss[j] === '\\') {
          j += 2;
          continue;
        }
        if (valueCss[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      out += valueCss.slice(i, j);
      i = j;
      plainStart = i;
      continue;
    }
    if (
      (ch === 'u' || ch === 'U') &&
      valueCss.slice(i, i + 4).toLowerCase() === 'url('
    ) {
      flushPlain(i);
      let j = i + 4;
      let parenDepth = 1;
      while (j < len && parenDepth > 0) {
        const c = valueCss[j];
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '"' || c === "'") {
          const q = c;
          j += 1;
          while (j < len) {
            if (valueCss[j] === '\\') {
              j += 2;
              continue;
            }
            if (valueCss[j] === q) {
              j += 1;
              break;
            }
            j += 1;
          }
          continue;
        }
        if (c === '(') parenDepth += 1;
        else if (c === ')') parenDepth -= 1;
        j += 1;
      }
      out += valueCss.slice(i, j);
      i = j;
      plainStart = i;
      continue;
    }
    i += 1;
  }

  flushPlain(len);
  return out;
}

/**
 * Scales CSS declaration pixel and rem lengths by `scale` while leaving
 * selectors, @media/@supports queries, comments, strings, and url() untouched.
 * Rendering the exported SVG and foreignObject HTML directly at 1:1 target
 * dimensions (e.g. 1080×1920) avoids Safari/WebKit's SVG viewBox -> foreignObject
 * HTML scale-propagation bug on mobile devices.
 */
export function scaleCssTextForExport(cssText: string, scale: number): string {
  if (!cssText || !Number.isFinite(scale) || scale <= 0 || scale === 1) {
    return cssText;
  }

  let out = '';
  let stmtStart = 0;
  let i = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let firstColonIndex = -1;
  const len = cssText.length;

  const flushDeclaration = (endExcl: number): void => {
    if (firstColonIndex === -1 || firstColonIndex < stmtStart || firstColonIndex >= endExcl) {
      out += cssText.slice(stmtStart, endExcl);
      return;
    }
    out += cssText.slice(stmtStart, firstColonIndex + 1);
    out += scaleCssLengthValues(cssText.slice(firstColonIndex + 1, endExcl), scale);
  };

  while (i < len) {
    const ch = cssText[i];

    if (ch === '/' && cssText[i + 1] === '*') {
      const closeIdx = cssText.indexOf('*/', i + 2);
      i = closeIdx === -1 ? len : closeIdx + 2;
      continue;
    }
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      while (i < len) {
        if (cssText[i] === '\\') {
          i += 2;
          continue;
        }
        if (cssText[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
    } else if (ch === ')' && parenDepth > 0) {
      parenDepth -= 1;
    } else if (ch === '[') {
      bracketDepth += 1;
    } else if (ch === ']' && bracketDepth > 0) {
      bracketDepth -= 1;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      if (ch === ':' && firstColonIndex === -1) {
        firstColonIndex = i;
      } else if (ch === '{') {
        out += cssText.slice(stmtStart, i + 1);
        stmtStart = i + 1;
        firstColonIndex = -1;
      } else if (ch === ';' || ch === '}') {
        flushDeclaration(i);
        out += ch;
        stmtStart = i + 1;
        firstColonIndex = -1;
      }
    }

    i += 1;
  }

  if (stmtStart < len) {
    flushDeclaration(len);
  }
  return out;
}

function scaleInlineStyleAttr(el: HTMLElement, scale: number): void {
  if (typeof el.getAttribute !== 'function' || typeof el.setAttribute !== 'function') {
    return;
  }
  const styleAttr = el.getAttribute('style');
  if (!styleAttr) return;
  const scaled = scaleCssTextForExport(styleAttr, scale);
  if (scaled !== styleAttr) {
    el.setAttribute('style', scaled);
  }
}

function scaleInlineStylesForExport(root: HTMLElement, scale: number): void {
  if (!Number.isFinite(scale) || scale <= 0 || scale === 1) return;
  scaleInlineStyleAttr(root, scale);
  if (typeof root.querySelectorAll === 'function') {
    const descendants = root.querySelectorAll('[style]');
    for (const node of descendants) {
      scaleInlineStyleAttr(node as HTMLElement, scale);
    }
  }
}

/**
 * Serializes a standalone card node into an SVG <foreignObject> payload
 * using strictly the card's own DOM subtree and styles (no player chrome).
 */
export function buildStandaloneExportSvgMarkup(
  cardElement: HTMLElement,
  cssText: string,
  targetWidth: number = APP_CONFIG.shareCardDimensions['9:16'].width,
  targetHeight: number = APP_CONFIG.shareCardDimensions['9:16'].height,
  embeddedFontCss = ''
): string {
  const { baseWidth, isCanonical } = getExportBaseDimensions(
    cardElement,
    targetWidth,
    targetHeight
  );
  const scale = baseWidth > 0 && targetWidth > 0 ? targetWidth / baseWidth : 1;
  const clone = cardElement.cloneNode(true) as HTMLElement;
  if (typeof clone.querySelectorAll === 'function') {
    const cloneImages = Array.from(clone.querySelectorAll('img'));
    for (const img of cloneImages) {
      if (typeof img.removeAttribute === 'function') {
        img.removeAttribute('onerror');
        img.removeAttribute('loading');
        img.removeAttribute('decoding');
      }
      if (img.style && img.style.display === 'none') {
        img.style.display = '';
      }
      const currentSrc = (img as HTMLImageElement).src;
      const attrSrc =
        typeof img.getAttribute === 'function' ? img.getAttribute('src') : null;
      const rawSrc =
        typeof img.getAttribute === 'function' ? img.getAttribute('data-raw-src') : null;
      const cdnSrc =
        typeof img.getAttribute === 'function' ? img.getAttribute('data-cdn-src') : null;

      let dataUrlToUse = '';
      if (attrSrc && attrSrc.startsWith('data:')) {
        dataUrlToUse = attrSrc;
      } else if (currentSrc && currentSrc.startsWith('data:')) {
        dataUrlToUse = currentSrc;
      } else {
        const candidateKeys = [
          attrSrc,
          rawSrc,
          cdnSrc,
          attrSrc && typeof window !== 'undefined' ? new URL(attrSrc, window.location.href).href : null,
          rawSrc && typeof window !== 'undefined' ? new URL(rawSrc, window.location.href).href : null
        ].filter(Boolean) as string[];
        for (const k of candidateKeys) {
          const hit = inlinedImageCache.get(k);
          if (hit && hit.startsWith('data:')) {
            dataUrlToUse = hit;
            break;
          }
        }
      }

      if (dataUrlToUse && typeof img.setAttribute === 'function') {
        img.setAttribute('src', dataUrlToUse);
        (img as HTMLImageElement).src = dataUrlToUse;
      }
    }
  }
  scaleInlineStylesForExport(clone, scale);
  clone.style.width = `${targetWidth}px`;
  clone.style.height = `${targetHeight}px`;
  clone.style.maxWidth = 'none';
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';
  if (isCanonical) {
    clone.style.position = 'relative';
    clone.style.top = 'auto';
    clone.style.left = 'auto';
    clone.style.transform = 'none';
    clone.style.containerType = 'normal';
    // Full-bleed square corners for Instagram Stories PNG export while viewer keeps rounded corners
    clone.style.borderRadius = '0px';
    clone.style.borderWidth = '0px';
    clone.style.borderStyle = 'none';
  }

  const wrapper = document.createElement('div');
  wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  wrapper.style.width = `${targetWidth}px`;
  wrapper.style.height = `${targetHeight}px`;
  wrapper.style.margin = '0';
  wrapper.style.padding = '0';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.fontSize = formatScaledPx(16 * scale);
  wrapper.style.fontFamily =
    '"Archivo", Inter, Manrope, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  wrapper.appendChild(clone);

  const serializer = new XMLSerializer();
  const serializedCard = serializer.serializeToString(wrapper);
  const scaledCss = scaleCssTextForExport(cssText, scale);
  const combinedCss = embeddedFontCss
    ? `${embeddedFontCss}\n${scaledCss}`
    : scaledCss;
  const safeCss = combinedCss.replace(/\]\]>/g, ']]]]><![CDATA[>');

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${targetWidth} ${targetHeight}">
  <style><![CDATA[${safeCss}]]></style>
  <foreignObject x="0" y="0" width="${targetWidth}" height="${targetHeight}">
    ${serializedCard}
  </foreignObject>
</svg>
  `.trim();
}

/**
 * Renders the given story card cleanly from its standalone HTML markup into a
 * PNG Blob (9:16 1080×1920 or 4:5 1080×1350) without including any player navigation or overlay UI.
 */
export async function renderStoryCardToPngBlob<TCard extends ExportableStoryCard>(
  card: TCard,
  renderCardHtml: (card: TCard, options?: RenderStoryCardOptions) => string,
  aspectRatio: ShareCardAspectRatio = '9:16'
): Promise<Blob> {
  const { width, height } = APP_CONFIG.shareCardDimensions[aspectRatio];
  const html = renderCardHtml(card, { format: aspectRatio });
  const isCanonicalHtml =
    html.includes('canonical-card-canvas') ||
    html.includes('data-canonical-canvas="360x640"') ||
    html.includes('data-canonical-canvas="360x450"') ||
    html.includes('data-canonical-format="4:5"');
  const hostWidth = isCanonicalHtml
    ? CANONICAL_EXPORT_BASE_WIDTH_PX
    : LEGACY_EXPORT_BASE_WIDTH_PX;
  const hostHeight = isCanonicalHtml
    ? (aspectRatio === '4:5'
        ? CANONICAL_POST_EXPORT_BASE_HEIGHT_PX
        : CANONICAL_EXPORT_BASE_HEIGHT_PX)
    : LEGACY_EXPORT_BASE_HEIGHT_PX;

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = `${hostWidth}px`;
  host.style.height = `${hostHeight}px`;
  host.style.pointerEvents = 'none';
  host.style.opacity = '0';
  host.innerHTML = html;

  document.body.appendChild(host);

  try {
    const cardElement = host.querySelector<HTMLElement>('article.story-card-frame');
    if (!cardElement) {
      throw new Error('Could not find standalone story card element for export.');
    }

    cardElement.setAttribute('data-export-offscreen', 'true');
    if (isCanonicalHtml) {
      await hydrateCanonicalDieCutStickers(cardElement);
    }
    const [embeddedFontCss] = await Promise.all([
      loadArchivoEmbeddedFontCss(),
      inlineCardImages(cardElement)
    ]);
    const computedBgColor =
      isCanonicalHtml && typeof window !== 'undefined'
        ? window.getComputedStyle(cardElement).backgroundColor
        : '';
    const canvasFillBg =
      computedBgColor &&
      computedBgColor !== 'rgba(0, 0, 0, 0)' &&
      computedBgColor !== 'transparent'
        ? computedBgColor
        : '#F3F2E9';
    const cssText = collectDocumentCssText();
    const svgMarkup = buildStandaloneExportSvgMarkup(
      cardElement,
      cssText,
      width,
      height,
      embeddedFontCss
    );

    const svgDataUrl = `data:image/svg+xml;base64,${utf8ToBase64(svgMarkup)}`;

    const svgImg = new Image();
    svgImg.width = width;
    svgImg.height = height;

    await new Promise<void>((resolve, reject) => {
      svgImg.onload = () => resolve();
      svgImg.onerror = () =>
        reject(new Error('Failed to rasterize story card SVG for export.'));
      svgImg.src = svgDataUrl;
    });

    if (typeof svgImg.decode === 'function') {
      await svgImg.decode().catch(() => {});
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.fillStyle = canvasFillBg;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(svgImg, 0, 0, width, height);

    // Safari/WebKit compositing delay: Allow WebKit's asynchronous image decoding loop to paint all embedded foreignObject layers
    await new Promise<void>((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          setTimeout(resolve, 80);
        });
      } else {
        setTimeout(resolve, 80);
      }
    });

    ctx.fillStyle = canvasFillBg;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(svgImg, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    );
    if (!pngBlob) {
      throw new Error('Could not encode exported story card image.');
    }
    return pngBlob;
  } finally {
    host.remove();
  }
}

export async function shareOrDownloadStoryCard<TCard extends ExportableStoryCard>(
  card: TCard,
  renderCardHtml: (card: TCard, options?: RenderStoryCardOptions) => string,
  aspectRatio: ShareCardAspectRatio = '9:16'
): Promise<ExportCardResult> {
  const formatSuffix = aspectRatio === '4:5' ? '-post-4x5' : '';
  const fileName = `ebird-wrapped-${card.targetYear}-${card.cardId}${formatSuffix}.png`;
  const pngBlob = await renderStoryCardToPngBlob(card, renderCardHtml, aspectRatio);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    const shareFile = new File([pngBlob], fileName, { type: 'image/png' });
    const canShareFiles =
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [shareFile] });

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [shareFile],
          title: `${APP_CONFIG.appName} ${card.targetYear} · ${getExportCardShareTitle(card)}`
        });
        return { method: 'web_share', fileName };
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          throw err;
        }
        // If browser blocks async navigator.share() (e.g. expired gesture), fall through to PNG download.
      }
    }
  }

  const downloadUrl = URL.createObjectURL(pngBlob);
  try {
    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }

  return { method: 'download_fallback', fileName };
}
