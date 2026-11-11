import JSZip from 'jszip';
import Papa from 'papaparse';
import { validateImportFile } from '../01-file-importer/fileImporter';
import type { RawParseResult, UploadErrorCategory } from '../../types/data-spec';

export interface ParseProgress {
  stage: 'validate' | 'unzip' | 'extract' | 'read' | 'parse' | 'done';
  message: string;
  percent: number;
}

export type ProgressCallback = (progress: ParseProgress) => void;

export class ZipCsvParseError extends Error {
  public readonly errorCategory: UploadErrorCategory;

  constructor(message: string, errorCategory: UploadErrorCategory) {
    super(message);
    this.name = 'ZipCsvParseError';
    this.errorCategory = errorCategory;
  }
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
 */
export async function extractCsvTextFromZipBuffer(
  zipData: ArrayBuffer | Uint8Array | Blob,
  onProgress: ProgressCallback = () => {}
): Promise<{ csvFileName: string; csvText: string }> {
  onProgress({
    stage: 'unzip',
    message: 'Unpacking eBird ZIP archive in browser memory...',
    percent: 20
  });

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(zipData);
  } catch {
    throw new ZipCsvParseError(
      'The uploaded ZIP archive is corrupted or could not be unpacked.',
      'invalid_zip'
    );
  }

  const entryNames = Object.keys(zip.files).filter((name) => !zip.files[name]?.dir);
  const selectedCsvName = selectCsvEntryFromZip(entryNames);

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

  const csvText = await zipEntry.async('string');
  return { csvFileName: selectedCsvName, csvText };
}

/**
 * Parses raw CSV text into headers and raw row records using PapaParse.
 */
export function parseCsvString(
  csvText: string,
  sourceFileName = 'MyEBirdData.csv',
  csvFileName = sourceFileName,
  onProgress: ProgressCallback = () => {}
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

  const parsed = Papa.parse<Record<string, string>>(cleanText, {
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
