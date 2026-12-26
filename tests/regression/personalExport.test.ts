import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCsvTextFromZipBuffer } from '../../src/modules/02-zip-csv-parser/zipCsvParser';
import {
  setHuashuTraitsCatalog,
  type HuashuTraitsPayload
} from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import {
  evaluateWrappedMetrics,
  toShareSafeMetrics
} from '../../src/modules/08-metrics-engine/metricsEngine';
import {
  buildWrappedStoryDeck,
  MONTH_FULL_NAMES
} from '../../src/modules/09-story-selector/storySelector';
import {
  getDatasetYearSlice,
  processCsvDataset
} from '../../src/modules/pipeline';

const REPO_ROOT = resolve(__dirname, '../..');
const PRIVATE_FIXTURE_REL_PATH =
  'tests/fixtures/.PrivateFixtures/personal-ebird-export.zip';
const PRIVATE_FIXTURE_ABS_PATH = resolve(REPO_ROOT, PRIVATE_FIXTURE_REL_PATH);
const hasPersonalFixture = existsSync(PRIVATE_FIXTURE_ABS_PATH);

describe('Privacy & Git Ignore Guardrails for Personal Export Fixture', () => {
  it('explicitly ignores tests/fixtures/.PrivateFixtures/ and personal-ebird-export.zip in .gitignore', () => {
    const gitignorePath = resolve(REPO_ROOT, '.gitignore');
    expect(existsSync(gitignorePath)).toBe(true);

    const gitignoreRules = readFileSync(gitignorePath, 'utf-8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'));

    expect(gitignoreRules).toContain('.PrivateFixtures/');
    expect(gitignoreRules).toContain('tests/fixtures/.PrivateFixtures/');
    expect(gitignoreRules).toContain('**/personal-ebird-export.zip');
  });
});

describe.skipIf(!hasPersonalFixture)(
  'Local Regression Suite — Personal eBird Export (tests/fixtures/.PrivateFixtures/personal-ebird-export.zip)',
  () => {
    it('processes the local personal ZIP export end-to-end across all years and validates structural, privacy, sticker, and story deck invariants', async () => {
      const traitsPayload = JSON.parse(
        readFileSync(resolve(REPO_ROOT, 'public/data/huashu-traits.json'), 'utf-8')
      ) as HuashuTraitsPayload;
      setHuashuTraitsCatalog(traitsPayload);

      const zipBuffer = readFileSync(PRIVATE_FIXTURE_ABS_PATH);
      const { csvFileName, csvText } = await extractCsvTextFromZipBuffer(
        new Uint8Array(zipBuffer)
      );

      const dataset = processCsvDataset(
        csvText,
        'personal-ebird-export.zip',
        csvFileName
      );

      // 1. Structural & Schema Integrity
      expect(dataset.validationReport.isValid).toBe(true);
      expect(dataset.validationReport.missingRequiredFields).toHaveLength(0);
      expect(dataset.observations.length).toBeGreaterThan(0);
      expect(dataset.checklistsMap.size).toBeGreaterThan(0);
      expect(dataset.availableYearsDesc.length).toBeGreaterThan(0);

      // 2. Privacy Invariant: Normalized observations must NOT carry latitude, longitude, or personal comments
      const sampleObs = dataset.observations[0] as unknown as Record<
        string,
        unknown
      >;
      expect(sampleObs.latitude).toBeUndefined();
      expect(sampleObs.longitude).toBeUndefined();
      expect(sampleObs.checklistComments).toBeUndefined();
      expect(sampleObs.observationDetails).toBeUndefined();

      // 3. Default Year Slice points to the most recent recorded year
      const defaultYearSlice = getDatasetYearSlice(dataset);
      expect(defaultYearSlice.targetYear).toBe(dataset.availableYearsDesc[0]);

      // 4. Validate all recorded years in the export
      for (const yr of dataset.availableYearsDesc) {
        const metrics = evaluateWrappedMetrics(dataset, yr);
        expect(metrics.targetYear).toBe(yr);

        // Share-safe DTO must strip Submission IDs and exact ISO dates
        const shareSafe = toShareSafeMetrics(metrics);
        const shareJson = JSON.stringify(shareSafe);
        expect(shareJson).not.toMatch(/\bS\d{5,}\b/);
        expect(shareJson).not.toMatch(/\b\d{4}-\d{2}-\d{2}\b/);

        const deck = buildWrappedStoryDeck(metrics);
        expect(deck.targetYear).toBe(yr);
        expect(deck.includeLocationNames).toBe(true);
        expect(deck.cards.length).toBeGreaterThanOrEqual(1);
        expect(deck.cards.map((c) => c.stepNumber)).toEqual(
          Array.from({ length: deck.cards.length }, (_, i) => i + 1)
        );
        expect(
          deck.cards.every((c) => c.totalSteps === deck.cards.length)
        ).toBe(true);

        for (const card of deck.cards) {
          expect(card.targetYear).toBe(yr);
          expect(card.backgroundHex).toBe('#174B3A');

          // Ensure no unresolved template tokens leak into rendered card fields
          const cardJson = JSON.stringify(card);
          expect(cardJson).not.toContain('{count}');
          expect(cardJson).not.toContain('{year}');

          // Verify no abbreviated month names on monthly charts
          if (card.monthlyChart) {
            expect(
              card.monthlyChart.bars.map((b) => b.monthFullName)
            ).toEqual(MONTH_FULL_NAMES);
          }

          // Verify every locally bundled species sticker exists on disk as a .webp file
          const stickerCandidates = [
            card.sticker,
            ...(card.spotlightPair?.map((node) => node.sticker) ?? []),
            ...(card.rankedList?.map((entry) => entry.sticker) ?? [])
          ];
          for (const sticker of stickerCandidates) {
            if (!sticker) continue;
            expect(sticker.matchLevel).toBe('species');
            expect(sticker.assetPath.endsWith('.webp')).toBe(true);
            if (sticker.isBundledLocally) {
              expect(
                existsSync(resolve(REPO_ROOT, 'public', sticker.assetPath))
              ).toBe(true);
            }
          }
        }
      }
    });
  }
);
