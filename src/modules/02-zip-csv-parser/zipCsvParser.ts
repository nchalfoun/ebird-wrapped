import type JSZip from 'jszip';
import type Papa from 'papaparse';
import { APP_CONFIG } from '../../config/constants';
import { validateImportFile } from '../01-file-importer/fileImporter';
import type { RawParseResult, UploadErrorCategory } from '../../types/data-spec';

let cachedJSZip: typeof JSZip | null = null;
let cachedPapa: typeof Papa | null = null;

/**
 * Dynamically loads JSZip on-demand when unpacking a ZIP archive.
 */
export async function loadJSZip(): Promise<typeof JSZip> {
  if (cachedJSZip) {
    return cachedJSZip;
  }
  try {
    const mod = await import('jszip');
    cachedJSZip = ((mod as unknown as { default?: typeof JSZip }).default ?? mod) as typeof JSZip;
    return cachedJSZip;
  } catch {
    throw new ZipCsvParseError(
      'The ZIP processing library could not be loaded.',
      'invalid_zip'
    );
  }
}

/**
 * Dynamically loads PapaParse on-demand when parsing CSV observation text.
 */
export async function loadPapa(): Promise<typeof Papa> {
  if (cachedPapa) {
    return cachedPapa;
  }
  try {
    const mod = await import('papaparse');
    cachedPapa = ((mod as unknown as { default?: typeof Papa }).default ?? mod) as typeof Papa;
    return cachedPapa;
  } catch {
    throw new ZipCsvParseError(
      'The CSV parsing library could not be loaded.',
      'parse_error'
    );
  }
}

/**
 * Synchronous resolver for PapaParse in Node / Vitest test environments or when already cached.
 */
export function getSyncPapa(): typeof Papa {
  if (cachedPapa) {
    return cachedPapa;
  }
  if (typeof window === 'undefined' && typeof process !== 'undefined') {
    const nodeProcess = (globalThis as unknown as {
      process?: {
        getBuiltinModule?: (m: string) => unknown;
      };
    }).process;
    if (nodeProcess && typeof nodeProcess.getBuiltinModule === 'function') {
      try {
        const moduleMod = nodeProcess.getBuiltinModule('node:module') as {
          createRequire?: (url: string) => (id: string) => typeof Papa;
        };
        if (moduleMod?.createRequire) {
          const req = moduleMod.createRequire(import.meta.url);
          cachedPapa = req('papaparse');
          return cachedPapa;
        }
      } catch {
        // Fall through to error
      }
    }
  }
  throw new ZipCsvParseError(
    'PapaParse is not loaded. Call "await loadPapa()" or "await parseCsvString()" before invoking synchronous parsing.',
    'parse_error'
  );
}

export interface ParseProgress {
  stage: 'validate' | 'unzip' | 'extract' | 'read' | 'parse' | 'done';
  message: string;
  percent: number;
}

export type ProgressCallback = (progress: ParseProgress) => void;

export interface ZipSecurityLimits {
  maxZipEntries: number;
  maxUncompressedCsvSizeBytes: number;
  maxTotalUncompressedZipSizeBytes: number;
  maxCompressionRatio: number;
  compressionRatioThresholdBytes: number;
}

export const DEFAULT_ZIP_SECURITY_LIMITS: ZipSecurityLimits = {
  maxZipEntries: APP_CONFIG.zipSecurity.maxZipEntries,
  maxUncompressedCsvSizeBytes: APP_CONFIG.zipSecurity.maxUncompressedCsvSizeBytes,
  maxTotalUncompressedZipSizeBytes: APP_CONFIG.zipSecurity.maxTotalUncompressedZipSizeBytes,
  maxCompressionRatio: APP_CONFIG.zipSecurity.maxCompressionRatio,
  compressionRatioThresholdBytes: APP_CONFIG.zipSecurity.compressionRatioThresholdBytes
};

export class ZipCsvParseError extends Error {
  public readonly errorCategory: UploadErrorCategory;

  constructor(message: string, errorCategory: UploadErrorCategory) {
    super(message);
    this.name = 'ZipCsvParseError';
    this.errorCategory = errorCategory;
  }
}

/**
 * Detects directory traversal patterns, absolute paths, and dangerous control characters (Zip Slip protection).
 */
export function isSuspiciousZipPath(entryName: string): boolean {
  if (!entryName || typeof entryName !== 'string') return true;
  if (entryName.includes('\0')) return true;

  const normalized = entryName.replace(/\\/g, '/');
  const segments = normalized.split('/');
  for (const seg of segments) {
    if (seg === '..') return true;
  }

  // Reject absolute paths (/ or Windows drive letter)
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return true;
  }

  return false;
}

interface StreamWorkerLike {
  on(event: 'data', cb: (chunk: Uint8Array) => void): StreamWorkerLike;
  on(event: 'error', cb: (err: Error) => void): StreamWorkerLike;
  on(event: 'end', cb: () => void): StreamWorkerLike;
  pause(): void;
  resume(): void;
}

interface JSZipObjectInternal extends JSZip.JSZipObject {
  internalStream?(type: 'uint8array'): StreamWorkerLike;
  _data?: {
    uncompressedSize?: number;
    compressedSize?: number;
  };
}

/**
 * Streams a JSZip entry into a UTF-8 string, aborting immediately if the decompressed
 * byte length exceeds the provided maximum.
 */
export async function streamZipEntryToCsvString(
  zipEntry: JSZip.JSZipObject,
  maxBytes: number
): Promise<string> {
  const internalEntry = zipEntry as JSZipObjectInternal;
  const getStream = internalEntry.internalStream;

  // Require streaming decompression to guarantee in-flight byte-level limits
  if (typeof getStream !== 'function') {
    throw new ZipCsvParseError(
      `Unable to safely decompress "${zipEntry.name}". Streaming decompression interface is not supported.`,
      'invalid_zip'
    );
  }

  return new Promise((resolve, reject) => {
    let bytesRead = 0;
    let decodedText = '';
    let settled = false;
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const stream = getStream.call(internalEntry, 'uint8array');

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      decodedText = '';
      try {
        stream.pause();
      } catch {
        // Ignore stream pause issues
      }
      reject(err);
    };

    stream.on('data', (chunk: Uint8Array) => {
      if (settled) return;
      bytesRead += chunk.length;
      if (bytesRead > maxBytes) {
        const limitMb = (maxBytes / (1024 * 1024)).toFixed(0);
        fail(
          new ZipCsvParseError(
            `The extracted CSV exceeds the maximum allowed uncompressed limit of ${limitMb} MB.`,
            'file_too_large'
          )
        );
        return;
      }
      decodedText += decoder.decode(chunk, { stream: true });
    });

    stream.on('error', (err: Error) => {
      fail(
        new ZipCsvParseError(
          `Failed to decompress ZIP entry "${zipEntry.name}": ${err?.message || 'corrupted stream'}`,
          'invalid_zip'
        )
      );
    });

    stream.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        decodedText += decoder.decode();
        resolve(decodedText);
      } catch {
        decodedText = '';
        reject(
          new ZipCsvParseError(
            `Failed to decode UTF-8 text from "${zipEntry.name}".`,
            'parse_error'
          )
        );
      }
    });

    stream.resume();
  });
}

/**
 * Selects the best CSV candidate inside an eBird ZIP archive,
 * ignoring macOS resource fork folders (__MACOSX) and hidden files.
 */
export function selectCsvEntryFromZip(entryNames: string[]): string | null {
  const candidates = entryNames.filter((name) => {
    const normalized = name.replace(/\\/g, '/');
    const baseName = normalized.split('/').pop() || '';
    if (normalized.startsWith('__MACOSX/')) return false;
    if (baseName.startsWith('._') || baseName.startsWith('.')) return false;
    return baseName.toLowerCase().endsWith('.csv');
  });

  if (candidates.length === 0) {
    return null;
  }

  // Prefer official eBird export naming (e.g., MyEBirdData.csv)
  const preferred = candidates.find((n) => n.toLowerCase().includes('ebird'));
  return preferred ?? candidates[0] ?? null;
}

/**
 * Extracts raw CSV string from a ZIP buffer/blob or reads it directly.
 * Applies pre-decompression metadata checks, entry limits, compression ratio bounds,
 * and in-flight streaming size limits to prevent zip bomb resource exhaustion.
 */
export async function extractCsvTextFromZipBuffer(
  zipData: ArrayBuffer | Uint8Array | Blob,
  onProgress: ProgressCallback = () => {},
  customLimits?: Partial<ZipSecurityLimits>
): Promise<{ csvFileName: string; csvText: string }> {
  const limits: ZipSecurityLimits = {
    ...DEFAULT_ZIP_SECURITY_LIMITS,
    ...customLimits
  };

  // Guard against oversized input buffers
  const inputByteLength =
    zipData instanceof Blob
      ? zipData.size
      : zipData instanceof ArrayBuffer
        ? zipData.byteLength
        : (zipData as Uint8Array).byteLength;

  if (
    inputByteLength !== undefined &&
    inputByteLength > APP_CONFIG.maxRecommendedFileSizeBytes
  ) {
    const sizeMb = (inputByteLength / (1024 * 1024)).toFixed(1);
    throw new ZipCsvParseError(
      `The ZIP archive (${sizeMb} MB) exceeds the maximum supported in-browser limit of 150 MB.`,
      'file_too_large'
    );
  }

  onProgress({
    stage: 'unzip',
    message: 'Unpacking eBird ZIP archive in browser memory...',
    percent: 20
  });

  const JSZipConstructor = await loadJSZip();
  let zip: JSZip;
  try {
    zip = await JSZipConstructor.loadAsync(zipData);
  } catch {
    throw new ZipCsvParseError(
      'The uploaded ZIP archive is corrupted or could not be unpacked.',
      'invalid_zip'
    );
  }

  const allEntryNames = Object.keys(zip.files);

  // 1. Entry count guardrail
  if (allEntryNames.length > limits.maxZipEntries) {
    throw new ZipCsvParseError(
      `The ZIP archive contains ${allEntryNames.length} entries, exceeding the maximum safe limit of ${limits.maxZipEntries} entries.`,
      'invalid_zip'
    );
  }

  // 2. Pre-decompression inspections: Zip Slip, uncompressed size & compression ratio checks
  let totalUncompressedBytes = 0;

  for (const name of allEntryNames) {
    const file = zip.files[name] as JSZipObjectInternal | undefined;
    if (
      isSuspiciousZipPath(name) ||
      (file?.unsafeOriginalName && isSuspiciousZipPath(file.unsafeOriginalName))
    ) {
      throw new ZipCsvParseError(
        `The ZIP archive contains an invalid or suspicious entry path: "${file?.unsafeOriginalName || name}".`,
        'invalid_zip'
      );
    }

    if (!file) continue;

    const data = file._data;
    if (data) {
      const uncomp = data.uncompressedSize;
      const comp = data.compressedSize;

      if (uncomp !== undefined) {
        if (typeof uncomp !== 'number' || !Number.isFinite(uncomp) || uncomp < 0) {
          throw new ZipCsvParseError(
            `The ZIP entry "${name}" contains invalid header size metadata.`,
            'invalid_zip'
          );
        }

        if (uncomp > limits.maxUncompressedCsvSizeBytes) {
          const limitMb = (limits.maxUncompressedCsvSizeBytes / (1024 * 1024)).toFixed(0);
          const sizeMb = (uncomp / (1024 * 1024)).toFixed(1);
          throw new ZipCsvParseError(
            `The file "${name}" inside the ZIP archive (${sizeMb} MB) exceeds the uncompressed limit of ${limitMb} MB.`,
            'file_too_large'
          );
        }

        totalUncompressedBytes += uncomp;
        if (totalUncompressedBytes > limits.maxTotalUncompressedZipSizeBytes) {
          const totalLimitMb = (limits.maxTotalUncompressedZipSizeBytes / (1024 * 1024)).toFixed(0);
          throw new ZipCsvParseError(
            `The total uncompressed size of the ZIP archive exceeds the maximum limit of ${totalLimitMb} MB.`,
            'file_too_large'
          );
        }

        // Zip bomb detection via compression ratio on meaningful uncompressed payloads
        if (uncomp > limits.compressionRatioThresholdBytes) {
          const safeComp = Math.max(
            typeof comp === 'number' && Number.isFinite(comp) && comp > 0 ? comp : 1,
            1
          );
          const ratio = uncomp / safeComp;
          if (ratio > limits.maxCompressionRatio) {
            throw new ZipCsvParseError(
              `The file "${name}" has a suspicious compression ratio (${ratio.toFixed(0)}:1), exceeding the safe threshold (potential zip bomb).`,
              'invalid_zip'
            );
          }
        }
      }
    }
  }

  // 3. Select CSV entry
  const nonDirEntries = allEntryNames.filter((name) => !zip.files[name]?.dir);
  const selectedCsvName = selectCsvEntryFromZip(nonDirEntries);

  if (!selectedCsvName) {
    throw new ZipCsvParseError(
      'The uploaded ZIP archive does not contain a valid eBird .csv file.',
      'invalid_zip'
    );
  }

  const zipEntry = zip.file(selectedCsvName);
  if (!zipEntry) {
    throw new ZipCsvParseError(
      `Could not read "${selectedCsvName}" from the ZIP archive.`,
      'invalid_zip'
    );
  }

  onProgress({
    stage: 'extract',
    message: `Extracting ${selectedCsvName}...`,
    percent: 50
  });

  // 4. In-flight extraction guard: streaming with byte count limit
  const csvText = await streamZipEntryToCsvString(
    zipEntry,
    limits.maxUncompressedCsvSizeBytes
  );

  return { csvFileName: selectedCsvName, csvText };
}

function parseCsvStringWithPapa(
  PapaParser: typeof Papa,
  csvText: string,
  sourceFileName: string,
  csvFileName: string,
  onProgress: ProgressCallback
): RawParseResult {
  onProgress({
    stage: 'parse',
    message: 'Parsing CSV observation rows...',
    percent: 75
  });

  const cleanText = (csvText ?? '').replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    throw new ZipCsvParseError(
      'The CSV file is empty and contains no observation records.',
      'parse_error'
    );
  }

  const parsed = PapaParser.parse<Record<string, string>>(cleanText, {
    header: true,
    skipEmptyLines: 'greedy'
  });

  const headers = (parsed.meta.fields ?? []).map((h) => h.trim()).filter(Boolean);
  const rows = parsed.data ?? [];

  if (headers.length === 0 || rows.length === 0) {
    throw new ZipCsvParseError(
      'The CSV file contains no readable eBird observation records.',
      'parse_error'
    );
  }

  onProgress({
    stage: 'done',
    message: `Loaded ${rows.length.toLocaleString()} observation rows.`,
    percent: 100
  });

  return {
    sourceFileName,
    csvFileName,
    headers,
    rows
  };
}

/**
 * Parses raw CSV text into headers and raw row records using dynamically loaded PapaParse.
 */
export async function parseCsvString(
  csvText: string,
  sourceFileName = 'MyEBirdData.csv',
  csvFileName = sourceFileName,
  onProgress: ProgressCallback = () => {}
): Promise<RawParseResult> {
  const PapaParser = await loadPapa();
  return parseCsvStringWithPapa(PapaParser, csvText, sourceFileName, csvFileName, onProgress);
}

/**
 * Synchronous variant of parseCsvString (e.g. for Node unit tests or when PapaParse is already loaded).
 */
export function parseCsvStringSync(
  csvText: string,
  sourceFileName = 'MyEBirdData.csv',
  csvFileName = sourceFileName,
  onProgress: ProgressCallback = () => {}
): RawParseResult {
  const PapaParser = getSyncPapa();
  return parseCsvStringWithPapa(PapaParser, csvText, sourceFileName, csvFileName, onProgress);
}

/**
 * Full browser File / Blob entrypoint for Module 02.
 */
export async function parseExportFile(
  file: File,
  onProgress: ProgressCallback = () => {}
): Promise<RawParseResult> {
  onProgress({
    stage: 'validate',
    message: 'Validating export file...',
    percent: 5
  });

  const importMeta = validateImportFile(file);

  if (importMeta.format === 'zip') {
    const buffer = await file.arrayBuffer();
    const { csvFileName, csvText } = await extractCsvTextFromZipBuffer(
      buffer,
      onProgress
    );
    return parseCsvString(csvText, file.name, csvFileName, onProgress);
  }

  onProgress({
    stage: 'read',
    message: 'Reading local CSV file...',
    percent: 40
  });

  const csvText = await file.text();
  return parseCsvString(csvText, file.name, file.name, onProgress);
}
