import { APP_CONFIG } from '../../config/constants';
import type {
  ExportFileFormat,
  ImportResult,
  UploadErrorCategory
} from '../../types/data-spec';

export class FileImportError extends Error {
  public readonly errorCategory: UploadErrorCategory;

  constructor(message: string, errorCategory: UploadErrorCategory) {
    super(message);
    this.name = 'FileImportError';
    this.errorCategory = errorCategory;
  }
}

/**
 * Module 01: File Importer
 * Validates user-selected eBird export files (.zip or .csv) before parsing.
 * No network calls, 100% local validation.
 */
export function detectFileFormat(
  fileName: string,
  mimeType = ''
): ExportFileFormat | null {
  const lowerName = (fileName || '').trim().toLowerCase();
  const lowerMime = (mimeType || '').trim().toLowerCase();

  if (
    lowerName.endsWith('.zip') ||
    lowerMime === 'application/zip' ||
    lowerMime === 'application/x-zip-compressed'
  ) {
    return 'zip';
  }

  if (
    lowerName.endsWith('.csv') ||
    lowerMime === 'text/csv' ||
    lowerMime === 'application/csv'
  ) {
    return 'csv';
  }

  return null;
}

export function validateImportFile(file: {
  name: string;
  size: number;
  type?: string;
}): ImportResult {
  if (!file || !file.name) {
    throw new FileImportError(
      'Please select a valid eBird export file (.zip or .csv).',
      'unsupported_format'
    );
  }

  if (file.size <= 0) {
    throw new FileImportError(
      `The file "${file.name}" is empty (0 bytes).`,
      'empty_file'
    );
  }

  if (file.size > APP_CONFIG.maxRecommendedFileSizeBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new FileImportError(
      `The file "${file.name}" (${sizeMb} MB) exceeds the maximum supported in-browser limit of 150 MB.`,
      'file_too_large'
    );
  }

  const format = detectFileFormat(file.name, file.type);
  if (!format) {
    throw new FileImportError(
      `Unsupported file format for "${file.name}". Please upload your official eBird .zip or .csv export.`,
      'unsupported_format'
    );
  }

  return {
    fileName: file.name,
    format,
    sizeBytes: file.size
  };
}
