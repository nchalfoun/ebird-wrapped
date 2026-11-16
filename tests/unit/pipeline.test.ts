import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { APP_CONFIG } from '../../src/config/constants';
import {
  detectFileFormat,
  FileImportError,
  validateImportFile
} from '../../src/modules/01-file-importer/fileImporter';
import {
  DEFAULT_ZIP_SECURITY_LIMITS,
  extractCsvTextFromZipBuffer,
  isSuspiciousZipPath,
  loadJSZip,
  loadPapa,
  parseCsvString,
  parseCsvStringSync,
  selectCsvEntryFromZip,
  streamZipEntryToCsvString,
  ZipCsvParseError
} from '../../src/modules/02-zip-csv-parser/zipCsvParser';
import {
  cleanColumnName,
  DataValidationError,
  detectExportLanguage,
  inferExportDateFormat,
  resolveHeaderMap,
  validateRawHeaders
} from '../../src/modules/03-data-validator/dataValidator';
import {
  normalizeProtocol,
  normalizeScientificNameString,
  parseAllObsReported,
  parseCountValue,
  parseObservationDate,
  parseOptionalPositiveNumber,
  parseTimeToMinutes
} from '../../src/modules/04-data-normalizer/dataNormalizer';
import {
  classifyScientificName,
  TAXONOMY_METADATA
} from '../../src/modules/07-taxonomy-resolver/taxonomyResolver';
import {
  getDatasetYearSlice,
  processCsvDataset,
  processCsvDatasetAsync
} from '../../src/modules/pipeline';

const enFixturePath = resolve(__dirname, '../fixtures/synthetic-export-en.csv');
const esFixturePath = resolve(__dirname, '../fixtures/synthetic-export-es.csv');
const syntheticEnCsvText = readFileSync(enFixturePath, 'utf-8');
const syntheticEsCsvText = readFileSync(esFixturePath, 'utf-8');

describe('Milestone 1 — Core Data Pipeline (Modules 01–07)', () => {
  describe('Module 01: File Importer & Error Categories', () => {
    it('accepts valid .zip and .csv files and categorizes empty, oversized, and unsupported files', () => {
      expect(detectFileFormat('MyEBirdData.zip')).toBe('zip');
      expect(detectFileFormat('observations.CSV')).toBe('csv');
      expect(detectFileFormat('notes.txt')).toBeNull();

      const valid = validateImportFile({ name: 'MyEBirdData.zip', size: 1024 });
      expect(valid.format).toBe('zip');

      try {
        validateImportFile({ name: 'empty.csv', size: 0 });
        expect.unreachable();
      } catch (err) {
        expect(err).toBeInstanceOf(FileImportError);
        expect((err as FileImportError).errorCategory).toBe('empty_file');
      }

      try {
        validateImportFile({
          name: 'huge.zip',
          size: APP_CONFIG.maxRecommendedFileSizeBytes + 1
        });
        expect.unreachable();
      } catch (err) {
        expect(err).toBeInstanceOf(FileImportError);
        expect((err as FileImportError).errorCategory).toBe('file_too_large');
      }

      try {
        validateImportFile({ name: 'photo.jpg', size: 5000 });
        expect.unreachable();
      } catch (err) {
        expect(err).toBeInstanceOf(FileImportError);
        expect((err as FileImportError).errorCategory).toBe('unsupported_format');
      }
    });
  });

  describe('Module 02: ZIP and CSV Parser & Malformed Archive Handling', () => {
    it('ignores __MACOSX metadata files and extracts the official eBird CSV from a ZIP', async () => {
      const entries = [
        '__MACOSX/._MyEBirdData.csv',
        '.DS_Store',
        'MyEBirdData.csv'
      ];
      expect(selectCsvEntryFromZip(entries)).toBe('MyEBirdData.csv');

      const zip = new JSZip();
      zip.file('__MACOSX/._MyEBirdData.csv', 'garbage');
      zip.file('MyEBirdData.csv', syntheticEnCsvText);
      const zipUint8 = await zip.generateAsync({ type: 'uint8array' });

      const extracted = await extractCsvTextFromZipBuffer(zipUint8);
      expect(extracted.csvFileName).toBe('MyEBirdData.csv');

      const parsed = await parseCsvString(
        extracted.csvText,
        'MyEBirdData.zip',
        extracted.csvFileName
      );
      expect(parsed.rows.length).toBe(10);
      expect(parsed.headers).toContain('Submission ID');

      const parsedSync = parseCsvStringSync(
        extracted.csvText,
        'MyEBirdData.zip',
        extracted.csvFileName
      );
      expect(parsedSync.rows.length).toBe(10);
      expect(parsedSync.headers).toContain('Submission ID');
    });

    it('rejects corrupt ZIP archives and ZIP archives containing no CSV file with invalid_zip category', async () => {
      const corruptBytes = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
      await expect(extractCsvTextFromZipBuffer(corruptBytes)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });

      const zipWithoutCsv = new JSZip();
      zipWithoutCsv.file('readme.txt', 'no csv here');
      const noCsvBytes = await zipWithoutCsv.generateAsync({ type: 'uint8array' });
      await expect(extractCsvTextFromZipBuffer(noCsvBytes)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });

      await expect(parseCsvString('   ', 'empty.csv')).rejects.toThrow(ZipCsvParseError);
      expect(() => parseCsvStringSync('   ', 'empty.csv')).toThrow(ZipCsvParseError);
    });

    it('enforces maximum zip entries guardrail and rejects archives with too many entries', async () => {
      expect(DEFAULT_ZIP_SECURITY_LIMITS.maxZipEntries).toBe(100);
      expect(DEFAULT_ZIP_SECURITY_LIMITS.maxUncompressedCsvSizeBytes).toBe(250 * 1024 * 1024);
      expect(DEFAULT_ZIP_SECURITY_LIMITS.maxTotalUncompressedZipSizeBytes).toBe(300 * 1024 * 1024);
      expect(DEFAULT_ZIP_SECURITY_LIMITS.maxCompressionRatio).toBe(100);

      const multiZip = new JSZip();
      multiZip.file('MyEBirdData.csv', syntheticEnCsvText);
      for (let i = 0; i < 5; i++) {
        multiZip.file(`extra_${i}.txt`, `extra content ${i}`);
      }
      const multiZipBytes = await multiZip.generateAsync({ type: 'uint8array' });

      // Custom limit of 4 entries triggers error on 6 entries
      await expect(
        extractCsvTextFromZipBuffer(multiZipBytes, () => {}, { maxZipEntries: 4 })
      ).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });

      // Passing with limit = 10 succeeds
      const result = await extractCsvTextFromZipBuffer(multiZipBytes, () => {}, {
        maxZipEntries: 10
      });
      expect(result.csvFileName).toBe('MyEBirdData.csv');

      // Test default boundary exceeding 100 entries
      const heavyZip = new JSZip();
      heavyZip.file('MyEBirdData.csv', syntheticEnCsvText);
      for (let i = 0; i < 105; i++) {
        heavyZip.file(`item_${i}.txt`, `val_${i}`);
      }
      const heavyBytes = await heavyZip.generateAsync({ type: 'uint8array' });
      await expect(extractCsvTextFromZipBuffer(heavyBytes)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });
    });

    it('detects and rejects Zip Slip directory traversal paths and absolute paths', async () => {
      expect(isSuspiciousZipPath('../evil.csv')).toBe(true);
      expect(isSuspiciousZipPath('../../etc/passwd')).toBe(true);
      expect(isSuspiciousZipPath('sub/../../evil.csv')).toBe(true);
      expect(isSuspiciousZipPath('/etc/passwd')).toBe(true);
      expect(isSuspiciousZipPath('C:\\evil.csv')).toBe(true);
      expect(isSuspiciousZipPath('evil\0.csv')).toBe(true);
      expect(isSuspiciousZipPath('MyEBirdData.csv')).toBe(false);
      expect(isSuspiciousZipPath('__MACOSX/._MyEBirdData.csv')).toBe(false);
      expect(isSuspiciousZipPath('subfolder/MyEBirdData.csv')).toBe(false);

      const slipZip = new JSZip();
      slipZip.file('MyEBirdData.csv', syntheticEnCsvText);
      slipZip.file('../evil.csv', 'malicious content');
      const slipBytes = await slipZip.generateAsync({ type: 'uint8array' });

      await expect(extractCsvTextFromZipBuffer(slipBytes)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });
    });

    it('rejects archives where declared uncompressed entry size or total size exceeds limits with file_too_large', async () => {
      const largeZip = new JSZip();
      largeZip.file('MyEBirdData.csv', syntheticEnCsvText);
      const largeBytes = await largeZip.generateAsync({ type: 'uint8array' });

      // Enforce small custom limit (e.g., 50 bytes) where syntheticEnCsvText (~1.5KB) exceeds it
      await expect(
        extractCsvTextFromZipBuffer(largeBytes, () => {}, {
          maxUncompressedCsvSizeBytes: 50
        })
      ).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'file_too_large'
      });

      // Total uncompressed archive limit
      await expect(
        extractCsvTextFromZipBuffer(largeBytes, () => {}, {
          maxTotalUncompressedZipSizeBytes: 50
        })
      ).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'file_too_large'
      });
    });

    it('aborts streaming decompression in-flight if stream emits more bytes than allowed', async () => {
      const zip = new JSZip();
      zip.file('MyEBirdData.csv', 'A'.repeat(5000));
      const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' });
      const loaded = await JSZip.loadAsync(zipBytes);
      const entry = loaded.file('MyEBirdData.csv')!;

      await expect(streamZipEntryToCsvString(entry, 1000)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'file_too_large'
      });

      // Within limit succeeds
      const result = await streamZipEntryToCsvString(entry, 10000);
      expect(result.length).toBe(5000);
    });

    it('detects and rejects zip bombs with suspicious compression ratio exceeding threshold', async () => {
      const bombZip = new JSZip();
      // Repetitive text that compresses at high ratio (>100:1)
      const repetitiveText = '0'.repeat(100000);
      bombZip.file('MyEBirdData.csv', repetitiveText);
      const bombBytes = await bombZip.generateAsync({
        type: 'uint8array',
        compression: 'DEFLATE'
      });

      // Custom ratio threshold of 1000 bytes and max ratio 20:1
      await expect(
        extractCsvTextFromZipBuffer(bombBytes, () => {}, {
          compressionRatioThresholdBytes: 1000,
          maxCompressionRatio: 20
        })
      ).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });
    });

    it('rejects a ZIP with a spoofed header declaring a small uncompressed size when real emitted bytes exceed the limit', async () => {
      const content = 'Row,Species,Count\n' + '1,Furnarius rufus,2\n'.repeat(2500);
      const zip = new JSZip();
      zip.file('MyEBirdData.csv', content, { compression: 'DEFLATE' });
      const originalBytes = await zip.generateAsync({ type: 'uint8array' });

      // Patch the declared uncompressed size in zip binary from ~50KB to 100 bytes
      const targetSize = new TextEncoder().encode(content).length;
      const targetBytes = new Uint8Array(4);
      new DataView(targetBytes.buffer).setUint32(0, targetSize, true);

      const patchedBytes = new Uint8Array(originalBytes);
      const buf = Buffer.from(patchedBytes.buffer);
      const targetBuf = Buffer.from(targetBytes);
      let idx = -1;
      while ((idx = buf.indexOf(targetBuf, idx + 1)) !== -1) {
        buf[idx] = 0x64; // 100 bytes
        buf[idx + 1] = 0x00;
        buf[idx + 2] = 0x00;
        buf[idx + 3] = 0x00;
      }

      // Verify loaded entry reports forged 100 bytes
      const loaded = await JSZip.loadAsync(patchedBytes);
      const entry = loaded.file('MyEBirdData.csv') as any;
      expect(entry._data.uncompressedSize).toBe(100);

      // Pre-decompression check passes (100 <= 1000), but streaming guard rejects with file_too_large
      await expect(
        extractCsvTextFromZipBuffer(patchedBytes, () => {}, {
          maxUncompressedCsvSizeBytes: 1000
        })
      ).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'file_too_large'
      });
    });

    it('correctly reconstructs multibyte UTF-8 characters split across streaming chunk boundaries', async () => {
      const sampleText = 'ID,Nombre,Notas\n1,Hornero 🐦,Observación en España ñandú\n';
      const encoded = new TextEncoder().encode(sampleText);

      // Locate the 4-byte emoji 🐦
      const emojiIndex = sampleText.indexOf('🐦');
      const emojiByteStart = new TextEncoder().encode(sampleText.slice(0, emojiIndex)).length;

      // Split chunk 1 right in the middle of the 4-byte emoji (2 bytes in chunk 1, 2 in chunk 2)
      const chunk1 = encoded.subarray(0, emojiByteStart + 2);
      const chunk2 = encoded.subarray(emojiByteStart + 2);

      const mockWorker = {
        listeners: {} as Record<string, ((arg?: any) => void)[]>,
        on(event: string, cb: (arg?: any) => void) {
          this.listeners[event] = this.listeners[event] || [];
          this.listeners[event].push(cb);
          return this;
        },
        pause() {},
        resume() {
          process.nextTick(() => {
            for (const fn of this.listeners['data'] || []) fn(chunk1);
            for (const fn of this.listeners['data'] || []) fn(chunk2);
            for (const fn of this.listeners['end'] || []) fn();
          });
        }
      };

      const mockZipEntry = {
        name: 'multibyte.csv',
        internalStream: () => mockWorker
      } as unknown as JSZip.JSZipObject;

      const result = await streamZipEntryToCsvString(mockZipEntry, 10000);
      expect(result).toBe(sampleText);
      expect(result).toContain('🐦');
      expect(result).toContain('Observación');
      expect(result).toContain('ñandú');
    });

    it('detects and rejects data corruption occurring during DEFLATE streaming decompression', async () => {
      const zip = new JSZip();
      const content = 'Row,Species,Count\n' + '1,Furnarius rufus,2\n'.repeat(200);
      zip.file('MyEBirdData.csv', content, { compression: 'DEFLATE' });
      const originalBytes = await zip.generateAsync({ type: 'uint8array' });

      // Corrupt deflate payload bytes while leaving central directory intact
      const corruptedBytes = new Uint8Array(originalBytes);
      corruptedBytes[45] = 0xAA;
      corruptedBytes[46] = 0x55;

      await expect(extractCsvTextFromZipBuffer(corruptedBytes)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });
    });

    it('rejects decompression when internalStream interface is unavailable without falling back to unbounded extraction', async () => {
      const mockZipEntry = {
        name: 'MyEBirdData.csv',
        internalStream: undefined
      } as unknown as JSZip.JSZipObject;

      await expect(streamZipEntryToCsvString(mockZipEntry, 1000)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'invalid_zip'
      });
    });

    it('rejects input buffer exceeding 150 MB guardrail with file_too_large', async () => {
      const fakeHugeBuffer = new Uint8Array(APP_CONFIG.maxRecommendedFileSizeBytes + 10);
      await expect(extractCsvTextFromZipBuffer(fakeHugeBuffer)).rejects.toMatchObject({
        name: 'ZipCsvParseError',
        errorCategory: 'file_too_large'
      });
    });

    it('dynamically loads JSZip and PapaParse on demand and memoizes constructors', async () => {
      const JSZipLoaded = await loadJSZip();
      expect(typeof JSZipLoaded).toBe('function');
      const secondJSZip = await loadJSZip();
      expect(secondJSZip).toBe(JSZipLoaded);

      const PapaLoaded = await loadPapa();
      expect(typeof PapaLoaded.parse).toBe('function');
      const secondPapa = await loadPapa();
      expect(secondPapa).toBe(PapaLoaded);
    });

    it('yields identical dataset via processCsvDatasetAsync compared to synchronous processCsvDataset', async () => {
      const syncDs = processCsvDataset(syntheticEnCsvText, 'synthetic-en.csv');
      const asyncDs = await processCsvDatasetAsync(syntheticEnCsvText, 'synthetic-en.csv');

      expect(asyncDs.observations.length).toBe(syncDs.observations.length);
      expect(asyncDs.availableYearsDesc).toEqual(syncDs.availableYearsDesc);
      expect(asyncDs.defaultTargetYear).toBe(syncDs.defaultTargetYear);
      expect(Object.keys(asyncDs.checklistsMap).length).toBe(Object.keys(syncDs.checklistsMap).length);
    });

    it('emits progress callbacks across extraction and parsing stages', async () => {
      const progressStages: string[] = [];
      const zip = new JSZip();
      zip.file('MyEBirdData.csv', 'Common Name,Count,Date\nHouse Sparrow,3,2024-05-01');
      const zipBytes = await zip.generateAsync({ type: 'uint8array' });

      const extracted = await extractCsvTextFromZipBuffer(zipBytes, (p) => {
        progressStages.push(p.stage);
      });
      expect(progressStages).toContain('unzip');
      expect(progressStages).toContain('extract');

      const parseStages: string[] = [];
      const parsed = await parseCsvString(extracted.csvText, 'test.csv', extracted.csvFileName, (p) => {
        parseStages.push(p.stage);
      });
      expect(parseStages).toContain('parse');
      expect(parseStages).toContain('done');
      expect(parsed.rows.length).toBe(1);
    });
  });

  describe('Module 03: Bilingual Header Resolution, Language Detection & Date Format Inference', () => {
    it('maps both English and Spanish eBird headers to canonical keys and detects export language', () => {
      expect(cleanColumnName('Duración (Min)')).toBe('duracionmin');
      const spanishHeaders = [
        'ID de entrega',
        'Nombre común',
        'Nombre científico',
        'Cantidad',
        'Fecha',
        'Hora de inicio',
        'Comentarios de la especie',
        'Comentarios de la lista'
      ];
      const map = resolveHeaderMap(spanishHeaders);
      expect(map.submissionId).toBe('ID de entrega');
      expect(map.commonName).toBe('Nombre común');
      expect(map.scientificName).toBe('Nombre científico');
      expect(map.count).toBe('Cantidad');
      expect(map.date).toBe('Fecha');
      expect(map.time).toBe('Hora de inicio');
      expect(map.observationDetails).toBe('Comentarios de la especie');
      expect(map.checklistComments).toBe('Comentarios de la lista');
      expect(detectExportLanguage(spanishHeaders)).toBe('es');

      const check = validateRawHeaders({
        sourceFileName: 'test.csv',
        csvFileName: 'test.csv',
        headers: spanishHeaders,
        rows: [{ 'ID de entrega': 'S1', Fecha: '05/04/2025' }]
      });
      expect(check.isValid).toBe(true);
      expect(check.detectedLanguage).toBe('es');
      expect(check.inferredDateFormat).toBe('INTL_DMY');
      expect(check.missingRequiredFields).toHaveLength(0);
    });

    it('infers date order from export language or unambiguous sibling dates and flags AMBIGUOUS when undeterminable', () => {
      // Ambiguous slash date (04/05/2025) in English export -> US_MDY
      expect(
        inferExportDateFormat([{ Date: '04/05/2025' }], 'Date', 'en')
      ).toBe('US_MDY');

      // Ambiguous slash date (04/05/2025) in Spanish export -> INTL_DMY
      expect(
        inferExportDateFormat([{ Fecha: '04/05/2025' }], 'Fecha', 'es')
      ).toBe('INTL_DMY');

      // Ambiguous slash date (04/05/2025) with mixed/unknown language and no >12 token -> AMBIGUOUS
      expect(
        inferExportDateFormat([{ Date: '04/05/2025' }], 'Date', 'mixed')
      ).toBe('AMBIGUOUS');

      // Unambiguous sibling date (25/04/2025) resolves format to INTL_DMY even if another row is 04/05/2025
      expect(
        inferExportDateFormat(
          [{ Date: '04/05/2025' }, { Date: '25/04/2025' }],
          'Date',
          'unknown'
        )
      ).toBe('INTL_DMY');

      // Contradictory slash dates in the same file (25/04/2025 and 04/25/2025) -> AMBIGUOUS
      expect(
        inferExportDateFormat(
          [{ Date: '25/04/2025' }, { Date: '04/25/2025' }],
          'Date',
          'en'
        )
      ).toBe('AMBIGUOUS');
    });

    it('throws DataValidationError with missing_columns category when required headers are absent', () => {
      const missingCsv = 'Common Name,Count\nRufous Hornero,2\n';
      try {
        processCsvDataset(missingCsv, 'bad.csv');
        expect.unreachable();
      } catch (err) {
        expect(err).toBeInstanceOf(DataValidationError);
        expect((err as DataValidationError).errorCategory).toBe('missing_columns');
        expect((err as DataValidationError).missingRequiredFields).toEqual([
          'submissionId',
          'scientificName',
          'date'
        ]);
      }
    });
  });

  describe('Module 04: Data Normalizer (Count = X, Missing != 0, Bilingual Protocols & Date Ambiguity Guard)', () => {
    it('distinguishes numeric counts from X presence and missing values without fabricating 0 or 1', () => {
      expect(parseCountValue('15')).toEqual({ kind: 'numeric', value: 15 });
      expect(parseCountValue('1,250')).toEqual({ kind: 'numeric', value: 1250 });
      expect(parseCountValue('X')).toEqual({ kind: 'presence_x' });
      expect(parseCountValue('x')).toEqual({ kind: 'presence_x' });
      expect(parseCountValue('')).toEqual({ kind: 'missing' });
    });

    it('preserves null for missing effort and time fields and normalizes EN/ES protocols', () => {
      expect(parseOptionalPositiveNumber('')).toBeNull();
      expect(parseOptionalPositiveNumber('0')).toBeNull();
      expect(parseOptionalPositiveNumber('3.2')).toBe(3.2);
      expect(parseTimeToMinutes('')).toBeNull();
      expect(parseTimeToMinutes('07:30 AM')).toBe(7 * 60 + 30);
      expect(parseTimeToMinutes('12:15 PM')).toBe(12 * 60 + 15);
      expect(parseTimeToMinutes('12:00 AM')).toBe(0);
      expect(parseAllObsReported('1')).toBe(true);
      expect(parseAllObsReported('Sí')).toBe(true);
      expect(parseAllObsReported('0')).toBe(false);
      expect(parseAllObsReported('')).toBeNull();
      expect(normalizeProtocol('Traveling')).toBe('Traveling');
      expect(normalizeProtocol('Desplazamiento')).toBe('Traveling');
      expect(normalizeProtocol('Estacionario')).toBe('Stationary');
      expect(normalizeProtocol('Incidental')).toBe('Incidental');
      expect(normalizeProtocol('Histórico')).toBe('Historical');
      expect(normalizeScientificNameString('  Zonotrichia   capensis  ')).toBe(
        'Zonotrichia capensis'
      );
    });

    it('never infers date order from ambiguous values alone and returns explicit ambiguous_warning when format is AMBIGUOUS', () => {
      expect(parseObservationDate('2025-04-20', 'ISO_YMD')).toEqual({
        date: '2025-04-20',
        year: 2025,
        month: 4,
        dateParseStatus: 'valid'
      });

      // Same slash string "04/05/2025" interpreted according to identified export format
      expect(parseObservationDate('04/05/2025', 'US_MDY')).toEqual({
        date: '2025-04-05',
        year: 2025,
        month: 4,
        dateParseStatus: 'valid'
      });
      expect(parseObservationDate('04/05/2025', 'INTL_DMY')).toEqual({
        date: '2025-05-04',
        year: 2025,
        month: 5,
        dateParseStatus: 'valid'
      });

      // Ambiguous date when format cannot be reliably determined -> explicit warning, never guessed
      const ambiguous = parseObservationDate('04/05/2025', 'AMBIGUOUS');
      expect(ambiguous.dateParseStatus).toBe('ambiguous_warning');
      expect(ambiguous.date).toBe('');
      expect(ambiguous.year).toBeNull();
      expect(ambiguous.month).toBeNull();
      expect(ambiguous.issueMessage).toContain('Ambiguous date');

      // Identical month and day (05/05/2025) is unambiguous even if export format is AMBIGUOUS
      expect(parseObservationDate('05/05/2025', 'AMBIGUOUS')).toEqual({
        date: '2025-05-05',
        year: 2025,
        month: 5,
        dateParseStatus: 'valid'
      });
    });
  });

  describe('Module 07: Taxonomy Resolver (Raw Preservation & Evidence-Based Confidence)', () => {
    it('documents taxonomy source and version and resolves lookup entries with high confidence', () => {
      expect(TAXONOMY_METADATA.source).toBe(
        'eBird/Clements Checklist of Birds of the World'
      );
      expect(TAXONOMY_METADATA.version).toBe('v2024 (October 2024)');

      const hornero = classifyScientificName('Furnarius rufus', 'Rufous Hornero', 12050);
      expect(hornero).toMatchObject({
        normalizedScientificName: 'Furnarius rufus',
        category: 'species',
        speciesBinomial: 'Furnarius rufus',
        isCountableSpecies: true,
        genus: 'Furnarius',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        supportingEvidence: ['clements_v2024_exact_match']
      });

      const chingoloSub = classifyScientificName(
        'Zonotrichia capensis australis',
        'Rufous-collared Sparrow (australis)',
        29812
      );
      expect(chingoloSub).toMatchObject({
        normalizedScientificName: 'Zonotrichia capensis australis',
        category: 'subspecies',
        speciesBinomial: 'Zonotrichia capensis',
        isCountableSpecies: true,
        genus: 'Zonotrichia',
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high'
      });
    });

    it('requires actual supporting evidence for rule-based matches and marks unsupported binomials as unresolved rather than forcing a match', () => {
      // Binomial not in lookup table, but has BOTH recognized avian genus (Buteo) AND positive taxonomicOrder -> high confidence rule match
      const supportedHigh = classifyScientificName(
        'Buteo albigula',
        'White-throated Hawk',
        8450
      );
      expect(supportedHigh).toMatchObject({
        category: 'species',
        speciesBinomial: 'Buteo albigula',
        isCountableSpecies: true,
        resolutionStatus: 'resolved_rule',
        resolutionConfidence: 'high',
        supportingEvidence: [
          'avian_genus_reference_match',
          'positive_taxonomic_order'
        ]
      });

      // Binomial not in lookup table, has recognized avian genus (Buteo) only -> medium confidence rule match
      const supportedMedium = classifyScientificName(
        'Buteo albigula',
        'White-throated Hawk',
        null
      );
      expect(supportedMedium).toMatchObject({
        category: 'species',
        speciesBinomial: 'Buteo albigula',
        isCountableSpecies: true,
        resolutionStatus: 'resolved_rule',
        resolutionConfidence: 'medium',
        supportingEvidence: ['avian_genus_reference_match']
      });

      // Binomial not in lookup table, unknown genus AND no taxonomicOrder -> MUST NOT force a match!
      const unsupportedBinomial = classifyScientificName(
        'Fictitiousus inventus',
        'Mystery Bird',
        null
      );
      expect(unsupportedBinomial).toMatchObject({
        normalizedScientificName: 'Fictitiousus inventus',
        category: 'unverified',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus: 'Fictitiousus',
        resolutionStatus: 'unresolved',
        resolutionConfidence: 'low',
        supportingEvidence: []
      });
    });

    it('correctly classifies domestic forms, spuhs, slashes, and hybrids as non-countable', () => {
      const feralPigeon = classifyScientificName(
        'Columba livia',
        'Rock Pigeon (Domestic type)'
      );
      expect(feralPigeon.category).toBe('domestic');
      expect(feralPigeon.isCountableSpecies).toBe(false);
      expect(feralPigeon.speciesBinomial).toBeNull();

      expect(classifyScientificName('Larus sp.')).toMatchObject({
        category: 'spuh',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus: 'Larus',
        resolutionStatus: 'resolved_rule',
        resolutionConfidence: 'high'
      });

      expect(classifyScientificName('Empidonax alnorum/traillii')).toMatchObject({
        category: 'slash',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus: 'Empidonax',
        resolutionStatus: 'resolved_rule',
        resolutionConfidence: 'high'
      });

      expect(
        classifyScientificName('Anas platyrhynchos x rubripes')
      ).toMatchObject({
        category: 'hybrid',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus: 'Anas',
        resolutionStatus: 'resolved_rule',
        resolutionConfidence: 'high'
      });
    });
  });

  describe('Modules 05 & 06: Checklist Reconstruction, Intra-Checklist Conflict Handling & Bilingual Fixtures', () => {
    it('processes the English synthetic fixture, strips private coordinates/comments, and preserves raw vs. normalized names', () => {
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );

      expect(dataset.validationReport.detectedLanguage).toBe('en');
      expect(dataset.validationReport.inferredDateFormat).toBe('ISO_YMD');
      expect(dataset.observations).toHaveLength(10);
      expect(dataset.checklistsMap.size).toBe(4);
      expect(dataset.availableYearsDesc).toEqual([2025, 2024]);
      expect(dataset.defaultTargetYear).toBe(2025);

      // Verify privacy boundary: coordinates and comments are stripped from NormalizedObservation
      const firstObsRecord = dataset.observations[0] as unknown as Record<
        string,
        unknown
      >;
      expect(firstObsRecord.latitude).toBeUndefined();
      expect(firstObsRecord.longitude).toBeUndefined();
      expect(firstObsRecord.checklistComments).toBeUndefined();
      expect(firstObsRecord.observationDetails).toBeUndefined();

      // Verify raw scientific name is preserved separately from normalized species identity
      const subRow = dataset.observations.find(
        (o) => o.scientificNameRaw === 'Zonotrichia capensis australis'
      );
      expect(subRow).toBeDefined();
      const resolvedSub = dataset.taxonCatalog.get(
        subRow!.normalizedScientificName
      );
      expect(resolvedSub?.scientificNameRaw).toBe(
        'Zonotrichia capensis australis'
      );
      expect(resolvedSub?.commonNameRaw).toBe(
        'Rufous-collared Sparrow (australis)'
      );
      expect(resolvedSub?.speciesBinomial).toBe('Zonotrichia capensis');

      // Taxon vs Species rollup check across all time:
      expect(dataset.allTimeTaxaSummariesMap.size).toBe(9);
      expect(dataset.allTimeSpeciesSummariesMap.size).toBe(4);

      const chingolo = dataset.allTimeSpeciesSummariesMap.get(
        'Zonotrichia capensis'
      );
      expect(chingolo?.quantifiedIndividualsSum).toBe(10); // 8 + 2 from same checklist S1001
      expect(chingolo?.checklistsCount).toBe(1);

      const kiskadee = dataset.allTimeSpeciesSummariesMap.get(
        'Pitangus sulphuratus'
      );
      expect(kiskadee?.quantifiedIndividualsSum).toBe(0); // Count = 'X' is never summed as 1
      expect(kiskadee?.xCountObservationsCount).toBe(1);

      // Year slice check: 2025 is the most recent active year and ends in April (partial year)
      const slice2025 = getDatasetYearSlice(dataset);
      expect(slice2025.targetYear).toBe(2025);
      expect(slice2025.yearCoverageStatus).toBe('partial_current_year');
      expect(slice2025.isPartialYear).toBe(true);
      expect(slice2025.isEligibleForYoYComparison).toBe(false);

      // Historical year 2024 slice
      const slice2024 = getDatasetYearSlice(dataset, 2024);
      expect(slice2024.targetYear).toBe(2024);
      expect(slice2024.yearCoverageStatus).toBe('complete');
      expect(slice2024.isPartialYear).toBe(false);
      expect(slice2024.isEligibleForYoYComparison).toBe(true);
    });

    it('processes the Spanish synthetic fixture (DD/MM/YYYY dates, Spanish headers & protocols) identically into canonical models', () => {
      const esDataset = processCsvDataset(
        syntheticEsCsvText,
        'synthetic-export-es.csv'
      );

      expect(esDataset.validationReport.isValid).toBe(true);
      expect(esDataset.validationReport.detectedLanguage).toBe('es');
      expect(esDataset.validationReport.inferredDateFormat).toBe('INTL_DMY');
      expect(esDataset.observations).toHaveLength(5);
      expect(esDataset.checklistsMap.size).toBe(3);

      // 04/02/2025 in Spanish export must be parsed as February 4, 2025 (2025-02-04), not April 2
      const chkS9002 = esDataset.checklistsMap.get('S9002');
      expect(chkS9002?.date).toBe('2025-02-04');
      expect(chkS9002?.month).toBe(2);
      expect(chkS9002?.protocol).toBe('Stationary');
      expect(chkS9002?.protocolRaw).toBe('Estacionario');

      // Subspecies Zonotrichia capensis australis and parent Zonotrichia capensis roll up to 1 species
      expect(esDataset.allTimeSpeciesSummariesMap.size).toBe(3); // Furnarius rufus, Zonotrichia capensis, Pitangus sulphuratus
      const chingoloEs = esDataset.allTimeSpeciesSummariesMap.get(
        'Zonotrichia capensis'
      );
      expect(chingoloEs?.checklistsCount).toBe(2); // S9001 + S9002
      expect(chingoloEs?.quantifiedIndividualsSum).toBe(7); // 5 + 2
    });

    it('preserves all conflicting values and generates explicit warnings without selecting arbitrary values when a Submission ID has inconsistent checklist metadata', () => {
      const conflictingCsv = [
        'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km),All Obs Reported',
        'S7777,Rufous Hornero,Furnarius rufus,12050,2,Parque Norte,L100,2025-03-10,07:00 AM,Traveling,60,2.5,1',
        'S7777,Great Kiskadee,Pitangus sulphuratus,15600,4,Parque Sur,L200,2025-03-11,08:30 AM,Stationary,90,4.0,0'
      ].join('\n');

      const dataset = processCsvDataset(conflictingCsv, 'conflict.csv');
      const chk = dataset.checklistsMap.get('S7777');
      expect(chk).toBeDefined();
      expect(chk!.hasMetadataConflict).toBe(true);

      // Conflicted checklist-level fields must NOT pick row 1 or row 2 arbitrarily
      expect(chk!.date).toBe('');
      expect(chk!.year).toBeNull();
      expect(chk!.timeRaw).toBeNull();
      expect(chk!.startTimeMinutes).toBeNull();
      expect(chk!.locationId).toBe('CONFLICT');
      expect(chk!.locationName).toBe('CONFLICT');
      expect(chk!.protocol).toBeNull();
      expect(chk!.durationMinutes).toBeNull();
      expect(chk!.distanceKm).toBeNull();
      expect(chk!.allObsReported).toBeNull();

      // Diagnostic evidence of every conflicting (rowId, value) pair must be preserved
      expect(chk!.conflictingFields.date).toEqual([
        { rowId: 1, value: '2025-03-10' },
        { rowId: 2, value: '2025-03-11' }
      ]);
      expect(chk!.conflictingFields.durationMinutes).toEqual([
        { rowId: 1, value: '60' },
        { rowId: 2, value: '90' }
      ]);
      expect(dataset.validationReport.inconsistencies).toHaveLength(7);
      expect(
        dataset.validationReport.inconsistencies[0]?.warningMessage
      ).toContain('Conflicted value was not arbitrarily selected');
    });

    it('is 100% structuredClone-serializable for Web Worker execution', () => {
      const dataset = processCsvDataset(
        syntheticEnCsvText,
        'synthetic-export-en.csv'
      );
      const cloned = structuredClone(dataset);

      expect(cloned.sourceFileName).toBe('synthetic-export-en.csv');
      expect(cloned.checklistsMap.size).toBe(4);
      expect(cloned.allTimeSpeciesSummariesMap.size).toBe(4);
      expect(cloned.taxonomyMetadata.version).toBe('v2024 (October 2024)');
    });
  });
});
