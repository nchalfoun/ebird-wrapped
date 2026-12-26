/**
 * Module 12 — Sticker Availability Cache & Multi-CDN Verifier
 *
 * Provides resilient, cached verification of remote Huashu WebP sticker availability:
 * - Distinguishes between permanent 404 errors (not_found) and transient network failures (transient_error).
 * - Implements primary CDN (raw.githubusercontent.com) and mirror fallback (cdn.jsdelivr.net).
 * - Avoids negative caching permanence for transient network drops (retries after backoff).
 * - Persists verified 404s in sessionStorage to avoid repeated 404 network storms during a user session.
 * - Deduplicates concurrent in-flight verification requests.
 */

export type StickerAvailabilityStatus =
  | 'available'
  | 'not_found'
  | 'transient_error'
  | 'pending';

export interface StickerAvailabilityRecord {
  readonly status: StickerAvailabilityStatus;
  readonly timestamp: number;
  readonly httpStatus?: number;
  readonly confirmedUrl?: string;
}

export const HUASHU_CDN = {
  primaryBase: 'https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/',
  mirrorBase: 'https://cdn.jsdelivr.net/gh/alchaincyf/huashu-bird-sticker@main/'
} as const;

export const TRANSIENT_RETRY_INTERVAL_MS = 30000;
const DEFAULT_VERIFY_TIMEOUT_MS = 4000;
const SESSION_STORAGE_404_PREFIX = 'ebird_sticker_404:';

const availabilityCache = new Map<string, StickerAvailabilityRecord>();
const inFlightChecks = new Map<string, Promise<StickerAvailabilityStatus>>();

export function cleanAssetPath(rawPath: string): string {
  return rawPath.replace(/^public\//, '').replace(/^\/+/, '');
}

export function getPrimaryCdnUrl(assetPath: string): string {
  const clean = cleanAssetPath(assetPath);
  return `${HUASHU_CDN.primaryBase}${clean}`;
}

export function getMirrorCdnUrl(assetPath: string): string {
  const clean = cleanAssetPath(assetPath);
  return `${HUASHU_CDN.mirrorBase}${clean}`;
}

function readSessionStorage404(cleanPath: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage?.getItem(`${SESSION_STORAGE_404_PREFIX}${cleanPath}`) === '1';
  } catch {
    return false;
  }
}

function writeSessionStorage404(cleanPath: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.setItem(`${SESSION_STORAGE_404_PREFIX}${cleanPath}`, '1');
  } catch {
    // Ignore sessionStorage quota or access errors (private mode)
  }
}

/**
 * Returns the currently cached availability status for an asset path.
 * If a previous transient error has expired beyond the retry interval, returns 'unknown'
 * so a retry can occur.
 */
export function getStickerAvailability(
  assetPath: string
): StickerAvailabilityStatus | 'unknown' {
  const clean = cleanAssetPath(assetPath);
  const entry = availabilityCache.get(clean);

  if (!entry) {
    if (readSessionStorage404(clean)) {
      availabilityCache.set(clean, {
        status: 'not_found',
        timestamp: Date.now(),
        httpStatus: 404
      });
      return 'not_found';
    }
    return 'unknown';
  }

  if (entry.status === 'transient_error') {
    if (Date.now() - entry.timestamp > TRANSIENT_RETRY_INTERVAL_MS) {
      availabilityCache.delete(clean);
      return 'unknown';
    }
    return 'transient_error';
  }

  return entry.status;
}

/**
 * Records an availability status directly into the in-memory cache and sessionStorage.
 */
export function recordStickerAvailability(
  assetPath: string,
  status: StickerAvailabilityStatus,
  httpStatus?: number,
  confirmedUrl?: string
): void {
  const clean = cleanAssetPath(assetPath);
  availabilityCache.set(clean, {
    status,
    timestamp: Date.now(),
    httpStatus,
    confirmedUrl
  });

  if (status === 'not_found') {
    writeSessionStorage404(clean);
  }
}

/**
 * Clears the availability cache (both in-memory and session storage).
 * Primarily used by test suites.
 */
export function clearStickerAvailabilityCache(): void {
  availabilityCache.clear();
  inFlightChecks.clear();
  if (typeof window !== 'undefined') {
    try {
      const storage = window.sessionStorage;
      if (storage) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < storage.length; i += 1) {
          const k = storage.key(i);
          if (k && k.startsWith(SESSION_STORAGE_404_PREFIX)) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => storage.removeItem(k));
      }
    } catch {
      // Ignore
    }
  }
}

async function probeUrl(
  url: string,
  activeFetch: typeof fetch,
  timeoutMs: number
): Promise<{ ok: boolean; status: number }> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    let res = await activeFetch(url, {
      method: 'HEAD',
      signal: controller?.signal
    });

    // Some CDNs / proxies return 405 Method Not Allowed or 403 on HEAD: fallback to lightweight GET with Range
    if (res.status === 405 || res.status === 403) {
      res = await activeFetch(url, {
        method: 'GET',
        headers: { Range: 'bytes=0-0' },
        signal: controller?.signal
      });
    }

    return { ok: res.ok || res.status === 206, status: res.status };
  } catch (err: unknown) {
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.includes('abort'));
    return { ok: false, status: isAbort ? 408 : 0 };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Actively checks availability of a remote sticker asset across Primary CDN and Mirror.
 * - Deduplicates concurrent calls for the same assetPath.
 * - Records definitive 404s vs transient errors.
 */
export async function verifyStickerAvailability(
  assetPath: string,
  options?: {
    readonly fetchImpl?: typeof fetch;
    readonly timeoutMs?: number;
  }
): Promise<StickerAvailabilityStatus> {
  const clean = cleanAssetPath(assetPath);
  const existing = getStickerAvailability(clean);
  if (existing === 'available' || existing === 'not_found') {
    return existing;
  }

  const inFlight = inFlightChecks.get(clean);
  if (inFlight) {
    return inFlight;
  }

  const activeFetch = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!activeFetch) {
    // If running in environment without fetch (e.g. Node tests without mock fetch),
    // check if local file exists on disk
    if (typeof window === 'undefined' && typeof process !== 'undefined') {
      try {
        const nodeProcess = (globalThis as unknown as {
          process?: {
            getBuiltinModule?: (m: string) => unknown;
            cwd?: () => string;
          };
        }).process;
        if (nodeProcess && typeof nodeProcess.getBuiltinModule === 'function') {
          const fsModule = nodeProcess.getBuiltinModule('node:fs') as {
            existsSync: (p: string) => boolean;
          };
          const pathModule = nodeProcess.getBuiltinModule('node:path') as {
            resolve: (...args: string[]) => string;
          };
          if (fsModule && pathModule) {
            const cwd = typeof nodeProcess.cwd === 'function' ? nodeProcess.cwd() : '.';
            const localFile = pathModule.resolve(cwd, 'public', clean);
            if (fsModule.existsSync(localFile)) {
              recordStickerAvailability(clean, 'available', 200, localFile);
              return 'available';
            }
          }
        }
      } catch {
        // Fall through
      }
    }
    // Without network or local file, return unknown
    return 'unknown' as StickerAvailabilityStatus;
  }

  const timeoutMs = options?.timeoutMs ?? DEFAULT_VERIFY_TIMEOUT_MS;
  const primaryUrl = getPrimaryCdnUrl(clean);
  const mirrorUrl = getMirrorCdnUrl(clean);

  const checkPromise = (async (): Promise<StickerAvailabilityStatus> => {
    try {
      // 1. Try Primary CDN
      const primaryRes = await probeUrl(primaryUrl, activeFetch, timeoutMs);
      if (primaryRes.ok) {
        recordStickerAvailability(clean, 'available', primaryRes.status, primaryUrl);
        return 'available';
      }

      // 2. Primary failed or was 404: probe Mirror CDN
      const mirrorRes = await probeUrl(mirrorUrl, activeFetch, timeoutMs);
      if (mirrorRes.ok) {
        recordStickerAvailability(clean, 'available', mirrorRes.status, mirrorUrl);
        return 'available';
      }

      // 3. Both failed: classify as permanent 'not_found' ONLY if BOTH CDNs returned 404
      if (primaryRes.status === 404 && mirrorRes.status === 404) {
        recordStickerAvailability(clean, 'not_found', 404);
        return 'not_found';
      }

      // 4. If either Primary or Mirror failed due to 5xx, timeout, or network drop,
      // it must remain a transient error (retryable), never marked as permanent not_found.
      const representativeStatus =
        primaryRes.status !== 404 && primaryRes.status !== 0
          ? primaryRes.status
          : mirrorRes.status !== 404 && mirrorRes.status !== 0
            ? mirrorRes.status
            : primaryRes.status || mirrorRes.status;

      recordStickerAvailability(clean, 'transient_error', representativeStatus);
      return 'transient_error';
    } finally {
      inFlightChecks.delete(clean);
    }
  })();

  inFlightChecks.set(clean, checkPromise);
  return checkPromise;
}
