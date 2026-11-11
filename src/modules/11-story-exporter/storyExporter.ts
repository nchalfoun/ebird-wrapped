import { APP_CONFIG } from '../../config/constants';
import type { WrappedStoryCard } from '../../types/story';
import {
  hydrateCanonicalDieCutStickers,
  resolveDieCutStickerDataUrl
} from '../12-sticker-resolver/dieCutSticker';

const LEGACY_EXPORT_BASE_WIDTH_PX = 392;
const LEGACY_EXPORT_BASE_HEIGHT_PX = 697;
const CANONICAL_EXPORT_BASE_WIDTH_PX = 360;
const CANONICAL_EXPORT_BASE_HEIGHT_PX = 640;

const inlinedImageCache = new Map<string, string>();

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

function getExportBaseDimensions(cardElement: HTMLElement): {
  readonly baseWidth: number;
  readonly baseHeight: number;
  readonly isCanonical: boolean;
} {
  const isCanonical =
    cardElement.classList.contains('canonical-card-canvas') ||
    cardElement.dataset.canonicalCanvas === '360x640';
  if (isCanonical) {
    return {
      baseWidth: CANONICAL_EXPORT_BASE_WIDTH_PX,
      baseHeight: CANONICAL_EXPORT_BASE_HEIGHT_PX,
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

/**
 * Pre-fetches and caches sticker assets for the given card so subsequent
 * Share taps run synchronously within iOS Safari's transient activation window.
 */
export async function prewarmStoryCardAssets(card: WrappedStoryCard): Promise<void> {
  const urls: Array<{ url: string; cdnUrl?: string }> = [];
  const collectSticker = (imageUrl?: string | null, assetPath?: string) => {
    if (!imageUrl) return;
    const rawAsset = (assetPath || '').replace(/^public\//, '').replace(/^\/+/, '');
    const cdnUrl = rawAsset
      ? `https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/${rawAsset}`
      : undefined;
    urls.push({ url: imageUrl, cdnUrl });
  };
  collectSticker(card.sticker?.imageUrl, card.sticker?.assetPath);
  card.rankedList?.forEach((e) => collectSticker(e.sticker?.imageUrl, e.sticker?.assetPath));
  card.spotlightPair?.forEach((n) => collectSticker(n.sticker?.imageUrl, n.sticker?.assetPath));

  await Promise.all(
    urls.map(async ({ url, cdnUrl }) => {
      await resolveDieCutStickerDataUrl(url, cdnUrl);
      const resolvedUrl =
        typeof window !== 'undefined' ? new URL(url, window.location.href).href : url;
      const localDataUrl = await fetchImageAsDataUrl(resolvedUrl);
      if (!localDataUrl && cdnUrl) {
        const remoteDataUrl = await fetchImageAsDataUrl(cdnUrl, true);
        if (remoteDataUrl) {
          inlinedImageCache.set(resolvedUrl, remoteDataUrl);
        }
      }
    })
  );
}

async function inlineCardImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      img.removeAttribute('loading');
      img.removeAttribute('decoding');
      const originalSrc = img.getAttribute('src');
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
        await waitForImageElement(img);
        return;
      }

      const cdnSrc = img.dataset.cdnSrc;
      if (cdnSrc) {
        const remoteDataUrl = await fetchImageAsDataUrl(cdnSrc, true);
        if (remoteDataUrl) {
          inlinedImageCache.set(resolvedUrl, remoteDataUrl);
          img.setAttribute('src', remoteDataUrl);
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
      } catch {
        // Fallback: keep original src if canvas conversion is blocked
      }
    })
  );
}

/**
 * Serializes a standalone card node into an SVG <foreignObject> payload
 * using strictly the card's own DOM subtree and styles (no player chrome).
 */
export function buildStandaloneExportSvgMarkup(
  cardElement: HTMLElement,
  cssText: string,
  targetWidth = APP_CONFIG.shareCardDimensions['9:16'].width,
  targetHeight = APP_CONFIG.shareCardDimensions['9:16'].height
): string {
  const { baseWidth, baseHeight, isCanonical } = getExportBaseDimensions(cardElement);
  const clone = cardElement.cloneNode(true) as HTMLElement;
  clone.style.width = `${baseWidth}px`;
  clone.style.height = `${baseHeight}px`;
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
  wrapper.style.width = `${baseWidth}px`;
  wrapper.style.height = `${baseHeight}px`;
  wrapper.style.margin = '0';
  wrapper.style.padding = '0';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.fontFamily =
    'Inter, Manrope, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  wrapper.appendChild(clone);

  const serializer = new XMLSerializer();
  const serializedCard = serializer.serializeToString(wrapper);
  const safeCss = cssText.replace(/\]\]>/g, ']]]]><![CDATA[>');

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${targetWidth}" height="${targetHeight}" viewBox="0 0 ${baseWidth} ${baseHeight}">
  <style><![CDATA[${safeCss}]]></style>
  <foreignObject x="0" y="0" width="${baseWidth}" height="${baseHeight}">
    ${serializedCard}
  </foreignObject>
</svg>
  `.trim();
}

/**
 * Renders the given story card cleanly from its standalone HTML markup into a
 * 1080×1920 PNG Blob without including any player navigation or overlay UI.
 */
export async function renderStoryCardToPngBlob(
  card: WrappedStoryCard,
  renderCardHtml: (card: WrappedStoryCard) => string
): Promise<Blob> {
  const { width, height } = APP_CONFIG.shareCardDimensions['9:16'];
  const html = renderCardHtml(card);
  const isCanonicalHtml =
    html.includes('canonical-card-canvas') || html.includes('data-canonical-canvas="360x640"');
  const hostWidth = isCanonicalHtml
    ? CANONICAL_EXPORT_BASE_WIDTH_PX
    : LEGACY_EXPORT_BASE_WIDTH_PX;
  const hostHeight = isCanonicalHtml
    ? CANONICAL_EXPORT_BASE_HEIGHT_PX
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

    if (isCanonicalHtml) {
      await hydrateCanonicalDieCutStickers(cardElement);
    }
    await inlineCardImages(cardElement);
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
      height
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

export async function shareOrDownloadStoryCard(
  card: WrappedStoryCard,
  renderCardHtml: (card: WrappedStoryCard) => string
): Promise<ExportCardResult> {
  const fileName = `ebird-wrapped-${card.targetYear}-${card.cardId}.png`;
  const pngBlob = await renderStoryCardToPngBlob(card, renderCardHtml);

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
          title: `${APP_CONFIG.appName} ${card.targetYear} — ${card.title}`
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
