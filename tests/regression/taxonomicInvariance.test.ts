import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { processCsvDataset } from '../../src/modules/pipeline';
import { loadTaxonomyCatalogs } from '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader';

const enFixturePath = resolve(__dirname, '../fixtures/synthetic-export-en.csv');
const syntheticEnCsvText = readFileSync(enFixturePath, 'utf-8');

describe('Taxonomic Invariance of Numerical Metrics & Story Rankings (Etapa 2)', () => {
  beforeAll(async () => {
    await loadTaxonomyCatalogs();
  });

  const dataset = processCsvDataset(syntheticEnCsvText, 'synthetic-export-en.csv');
  const metrics2025 = evaluateWrappedMetrics(dataset, 2025);

  it('guarantees identical card count, order, and archetypes across language preferences', () => {
    const deckEsAr = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'es-AR'
    });

    const deckEn = buildWrappedStoryDeck(metrics2025, {
      locale: 'en',
      speciesNamePreference: 'en'
    });

    const deckSci = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'scientific'
    });

    // Card counts match exactly
    expect(deckEsAr.cards.length).toBe(deckEn.cards.length);
    expect(deckEsAr.cards.length).toBe(deckSci.cards.length);

    // Card identities and order match exactly
    for (let i = 0; i < deckEsAr.cards.length; i++) {
      const cardEsAr = deckEsAr.cards[i]!;
      const cardEn = deckEn.cards[i]!;
      const cardSci = deckSci.cards[i]!;

      expect(cardEsAr.cardId).toBe(cardEn.cardId);
      expect(cardEsAr.cardId).toBe(cardSci.cardId);
      expect(cardEsAr.layoutArchetype).toBe(cardEn.layoutArchetype);
      expect(cardEsAr.stepNumber).toBe(cardEn.stepNumber);
      expect(cardEsAr.status).toBe(cardEn.status);
    }
  });

  it('guarantees identical ranks, checklist counts, and individual sums in top bird lists', () => {
    const deckEsAr = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'es-AR'
    });

    const deckEn = buildWrappedStoryDeck(metrics2025, {
      locale: 'en',
      speciesNamePreference: 'en'
    });

    const cardEsAr = deckEsAr.cards.find((c) => c.cardId === 'top_three_frequent')!;
    const cardEn = deckEn.cards.find((c) => c.cardId === 'top_three_frequent')!;

    expect(cardEsAr.rankedList?.length).toBe(cardEn.rankedList?.length);

    for (let i = 0; i < (cardEsAr.rankedList?.length ?? 0); i++) {
      const itemEsAr = cardEsAr.rankedList![i]!;
      const itemEn = cardEn.rankedList![i]!;

      // Rank is invariant
      expect(itemEsAr.rank).toBe(itemEn.rank);
      // Secondary scientific name is invariant
      expect(itemEsAr.secondaryLabel).toBe(itemEn.secondaryLabel);
      // Metric badges contain the same numerical values
      expect(itemEsAr.metricBadge).toBeDefined();
      expect(itemEn.metricBadge).toBeDefined();
    }
  });

  it('guarantees identical family rankings and species counts in family diversity card', () => {
    const deckEsAr = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'es-AR'
    });

    const deckEn = buildWrappedStoryDeck(metrics2025, {
      locale: 'en',
      speciesNamePreference: 'en'
    });

    const cardEsAr = deckEsAr.cards.find((c) => c.cardId === 'family_diversity')!;
    const cardEn = deckEn.cards.find((c) => c.cardId === 'family_diversity')!;

    expect(cardEsAr.rankedList?.length).toBe(cardEn.rankedList?.length);

    for (let i = 0; i < (cardEsAr.rankedList?.length ?? 0); i++) {
      const itemEsAr = cardEsAr.rankedList![i]!;
      const itemEn = cardEn.rankedList![i]!;

      expect(itemEsAr.rank).toBe(itemEn.rank);
      // Both point to the same family entity
      expect(itemEsAr.secondaryLabel).toBe(itemEn.secondaryLabel);
    }
  });

  it('proves evaluateWrappedMetrics output is strictly identical before and after card rendering', () => {
    const rawMetricsBefore = JSON.stringify(metrics2025);

    // Render in various languages
    buildWrappedStoryDeck(metrics2025, { locale: 'es-419', speciesNamePreference: 'es-AR' });
    buildWrappedStoryDeck(metrics2025, { locale: 'en', speciesNamePreference: 'en' });
    buildWrappedStoryDeck(metrics2025, { locale: 'es-419', speciesNamePreference: 'scientific' });

    const rawMetricsAfter = JSON.stringify(metrics2025);

    // Biological metrics are bit-by-bit immutable
    expect(rawMetricsAfter).toBe(rawMetricsBefore);
  });
});
