const DEFAULT_MAX_ARTWORK_SIDE = 320;
const DEFAULT_OUTLINE_PX = 11;
const DEFAULT_CANVAS_PAD_PX = 22;

export interface DieCutStickerOptions {
  readonly maxArtworkSide?: number;
  readonly outlinePx?: number;
  readonly padPx?: number;
  readonly withShadow?: boolean;
}

/**
 * Approved Wrapped-inspired die-cut sticker outline profile (recovered from poc-skins/main.ts).
 * Uses a thinner 6px white border and 14px canvas padding (vs. 11px / 22px in legacy cards).
 */
export const WRAPPED_DIE_CUT_STICKER_OPTIONS: Readonly<
  Required<Pick<DieCutStickerOptions, 'outlinePx' | 'padPx' | 'withShadow'>>
> = {
  outlinePx: 6,
  padPx: 14,
  withShadow: true
};

const dieCutStickerCache = new Map<string, Promise<string | null>>();

/**
 * Computes squared Euclidean distances to the nearest foreground pixel (`mask[i] !== 0`)
 * across a width × height grid in O(W * H) time using Felzenszwalb-Huttenlocher 1D passes.
 */
export function computeEuclideanDistanceSquaredMask(
  mask: Uint8Array,
  width: number,
  height: number
): Float32Array {
  const INF = 1e9;
  const grid = new Float32Array(width * height);
  for (let i = 0; i < grid.length; i += 1) {
    grid[i] = mask[i] ? 0 : INF;
  }

  const edt1d = (f: Float32Array, n: number): Float32Array => {
    const d = new Float32Array(n);
    const v = new Int32Array(n);
    const z = new Float32Array(n + 1);
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;

    for (let q = 1; q < n; q += 1) {
      let s =
        (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) /
        (2 * q - 2 * v[k]!);
      while (s <= z[k]!) {
        k -= 1;
        s =
          (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) /
          (2 * q - 2 * v[k]!);
      }
      k += 1;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }

    k = 0;
    for (let q = 0; q < n; q += 1) {
      while (z[k + 1]! < q) {
        k += 1;
      }
      const dx = q - v[k]!;
      d[q] = dx * dx + f[v[k]!]!;
    }
    return d;
  };

  const colBuf = new Float32Array(height);
  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < height; y += 1) {
      colBuf[y] = grid[y * width + x]!;
    }
    const dist = edt1d(colBuf, height);
    for (let y = 0; y < height; y += 1) {
      grid[y * width + x] = dist[y]!;
    }
  }

  const rowBuf = new Float32Array(width);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      rowBuf[x] = grid[rowOffset + x]!;
    }
    const dist = edt1d(rowBuf, width);
    for (let x = 0; x < width; x += 1) {
      grid[rowOffset + x] = dist[x]!;
    }
  }

  return grid;
}

/**
 * Composites a smooth white die-cut outline and subtle drop shadow behind a
 * transparent bird illustration without altering the original artwork pixels.
 */
export function buildDieCutStickerFromImage(
  img: HTMLImageElement,
  options?: DieCutStickerOptions
): string | null {
  if (
    typeof document === 'undefined' ||
    img.naturalWidth <= 0 ||
    img.naturalHeight <= 0
  ) {
    return null;
  }

  const maxArtworkSide = options?.maxArtworkSide ?? DEFAULT_MAX_ARTWORK_SIDE;
  const outlinePx = options?.outlinePx ?? DEFAULT_OUTLINE_PX;
  const pad = options?.padPx ?? DEFAULT_CANVAS_PAD_PX;
  const withShadow = options?.withShadow ?? true;

  const aspect = img.naturalWidth / img.naturalHeight;
  const drawW =
    aspect >= 1 ? maxArtworkSide : Math.max(1, Math.round(maxArtworkSide * aspect));
  const drawH =
    aspect >= 1 ? Math.max(1, Math.round(maxArtworkSide / aspect)) : maxArtworkSide;

  const width = drawW + pad * 2;
  const height = drawH + pad * 2;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) {
    return null;
  }

  srcCtx.drawImage(img, pad, pad, drawW, drawH);
  let rgba: Uint8ClampedArray;
  try {
    rgba = srcCtx.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }

  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i += 1) {
    if ((rgba[i * 4 + 3] ?? 0) >= 56) {
      mask[i] = 1;
    }
  }

  const distSq = computeEuclideanDistanceSquaredMask(mask, width, height);
  const outlineCanvas = document.createElement('canvas');
  outlineCanvas.width = width;
  outlineCanvas.height = height;
  const outlineCtx = outlineCanvas.getContext('2d');
  if (!outlineCtx) {
    return null;
  }

  const outImageData = outlineCtx.createImageData(width, height);
  const out = outImageData.data;
  const aaHalf = 0.75;
  const maxCheckDistSq = (outlinePx + aaHalf) * (outlinePx + aaHalf);

  for (let i = 0; i < distSq.length; i += 1) {
    const d2 = distSq[i]!;
    if (d2 > maxCheckDistSq) {
      continue;
    }
    const d = Math.sqrt(d2);
    const coverage =
      d <= outlinePx - aaHalf
        ? 1
        : Math.max(0, Math.min(1, (outlinePx + aaHalf - d) / (2 * aaHalf)));
    const p = i * 4;
    out[p] = 255;
    out[p + 1] = 255;
    out[p + 2] = 255;
    out[p + 3] = Math.round(coverage * 255);
  }
  outlineCtx.putImageData(outImageData, 0, 0);

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = width;
  finalCanvas.height = height;
  const finalCtx = finalCanvas.getContext('2d');
  if (!finalCtx) {
    return null;
  }

  if (withShadow) {
    finalCtx.save();
    finalCtx.shadowColor = 'rgba(16, 40, 31, 0.22)';
    finalCtx.shadowBlur = 7;
    finalCtx.shadowOffsetX = 0;
    finalCtx.shadowOffsetY = 4;
    finalCtx.drawImage(outlineCanvas, 0, 0);
    finalCtx.restore();
  } else {
    finalCtx.drawImage(outlineCanvas, 0, 0);
  }

  finalCtx.drawImage(img, pad, pad, drawW, drawH);
  return finalCanvas.toDataURL('image/png');
}

async function fetchValidImageBlob(
  url: string,
  useCors: boolean
): Promise<Blob | null> {
  try {
    const response = await fetch(url, useCors ? { mode: 'cors' } : undefined);
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    if (blob.size === 0 || (blob.type && !blob.type.startsWith('image/'))) {
      return null;
    }
    return blob;
  } catch {
    return null;
  }
}

async function decodeBlobAndBuildDieCut(
  blob: Blob,
  options?: DieCutStickerOptions
): Promise<string | null> {
  if (typeof URL === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to decode sticker blob.'));
      img.src = objectUrl;
    });
    return buildDieCutStickerFromImage(img, options);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Fetches, caches, and generates a white die-cut sticker PNG data URL for any
 * bundled or CORS-enabled remote Huashu WebP asset.
 */
export function resolveDieCutStickerDataUrl(
  primaryUrl: string,
  cdnFallbackUrl?: string,
  mirrorFallbackUrl?: string,
  options?: DieCutStickerOptions
): Promise<string | null> {
  const resolvedPrimary =
    typeof window !== 'undefined'
      ? new URL(primaryUrl, window.location.href).href
      : primaryUrl;
  const outlineKey = options?.outlinePx ?? DEFAULT_OUTLINE_PX;
  const padKey = options?.padPx ?? DEFAULT_CANVAS_PAD_PX;
  const shadowKey = options?.withShadow ?? true;
  const sideKey = options?.maxArtworkSide ?? DEFAULT_MAX_ARTWORK_SIDE;
  const cacheKey = `${resolvedPrimary}::${cdnFallbackUrl ?? ''}::${mirrorFallbackUrl ?? ''}::${sideKey}:${outlineKey}:${padKey}:${shadowKey}`;
  const cached = dieCutStickerCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const job = (async () => {
    const localBlob = await fetchValidImageBlob(resolvedPrimary, false);
    if (localBlob) {
      const baked = await decodeBlobAndBuildDieCut(localBlob, options);
      if (baked) {
        return baked;
      }
    }

    if (cdnFallbackUrl) {
      const cdnBlob = await fetchValidImageBlob(cdnFallbackUrl, true);
      if (cdnBlob) {
        const baked = await decodeBlobAndBuildDieCut(cdnBlob, options);
        if (baked) {
          return baked;
        }
      }
    }

    if (mirrorFallbackUrl) {
      const mirrorBlob = await fetchValidImageBlob(mirrorFallbackUrl, true);
      if (mirrorBlob) {
        const baked = await decodeBlobAndBuildDieCut(mirrorBlob, options);
        if (baked) {
          return baked;
        }
      }
    }

    return null;
  })();

  dieCutStickerCache.set(cacheKey, job);
  return job;
}

/**
 * Upgrades all `<img data-die-cut="true">` stickers in a DOM subtree to their
 * cached Canvas-generated die-cut PNG cutouts for identical viewer and export output.
 * Automatically applies the slimmer Wrapped die-cut profile (outlinePx: 6, padPx: 14)
 * to all stickers rendered inside `.wrapped-card-shell`.
 */
export async function hydrateCanonicalDieCutStickers(
  container: ParentNode,
  options?: DieCutStickerOptions
): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }
  const images = Array.from(
    container.querySelectorAll<HTMLImageElement>('img[data-die-cut="true"]')
  );

  await Promise.all(
    images.map(async (img) => {
      if (img.dataset.dieCutBaked === 'true') {
        return;
      }
      const primarySrc =
        img.dataset.rawSrc || img.getAttribute('src') || '';
      if (!primarySrc || primarySrc.startsWith('data:')) {
        return;
      }
      const cdnSrc = img.dataset.cdnSrc || undefined;
      const mirrorSrc = img.dataset.mirrorSrc || undefined;
      const effectiveOptions =
        options ??
        (typeof img.closest === 'function' && img.closest('.wrapped-card-shell')
          ? WRAPPED_DIE_CUT_STICKER_OPTIONS
          : undefined);
      const bakedDataUrl = await resolveDieCutStickerDataUrl(
        primarySrc,
        cdnSrc,
        mirrorSrc,
        effectiveOptions
      );
      if (!bakedDataUrl) {
        return;
      }
      img.dataset.dieCutBaked = 'true';
      img.src = bakedDataUrl;
      img.setAttribute('src', bakedDataUrl);
      if (img.style.display === 'none') {
        img.style.display = '';
      }
      img.removeAttribute('onerror');
      img.onerror = null;
      if (!img.complete) {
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
    })
  );
}
