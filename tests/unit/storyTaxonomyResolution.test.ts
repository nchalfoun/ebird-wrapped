import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { processCsvDataset } from '../../src/modules/pipeline';
import { loadTaxonomyCatalogs } from '../../src/modules/07-taxonomy-resolver/taxonomyCatalogLoader';

const enFixturePath = resolve(__dirname, '../fixtures/synthetic-export-en.csv');
const syntheticEnCsvText = readFileSync(enFixturePath, 'utf-8');

describe('Story Selector Taxonomy Localization Integration (Etapa 2)', () => {
  beforeAll(async () => {
    // Ensure real taxonomy catalogs are loaded
    await loadTaxonomyCatalogs();
  });

  const dataset = processCsvDataset(syntheticEnCsvText, 'synthetic-export-en.csv');
  const metrics2025 = evaluateWrappedMetrics(dataset, 2025);

  it('resolves species names to Argentine Spanish (native eBird capitalization) when speciesNamePreference is es-AR', () => {
    const deckEsAr = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'es-AR'
    });

    expect(deckEsAr.speciesNamePreference).toBe('es-AR');

    // Card 4: top_birds_checklists
    const topChkCard = deckEsAr.cards.find((c) => c.cardId === 'top_three_frequent');
    expect(topChkCard).toBeDefined();
    expect(topChkCard?.rankedList).toBeDefined();

    const firstRanked = topChkCard?.rankedList?.[0];
    expect(firstRanked).toBeDefined();
    // Cyanocorax chrysops in es-AR is 'Urraca Criolla' (native eBird Title Case)
    expect(firstRanked?.primaryLabel).toBe('Urraca Criolla');
    expect(firstRanked?.secondaryLabel).toBe('Cyanocorax chrysops');

    // Card 8: family_diversity
    const famCard = deckEsAr.cards.find((c) => c.cardId === 'family_diversity');
    expect(famCard).toBeDefined();
    const firstFam = famCard?.rankedList?.[0];
    expect(firstFam).toBeDefined();
    // Corvidae in es-AR uses Argentine Title Case ('Cuervos, Urracas y Arrendajos')
    expect(firstFam?.primaryLabel).toBe('Cuervos, Urracas y Arrendajos');
    expect(firstFam?.secondaryLabel).toBe('Corvidae');

    // In es-419, Corvidae keeps Sentence case ('Cuervos, urracas y arrendajos')
    const deckEs419 = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'es-419'
    });
    const famCard419 = deckEs419.cards.find((c) => c.cardId === 'family_diversity');
    expect(famCard419?.rankedList?.[0]?.primaryLabel).toBe('Cuervos, urracas y arrendajos');
  });

  it('resolves species and family names to English when speciesNamePreference is en', () => {
    const deckEn = buildWrappedStoryDeck(metrics2025, {
      locale: 'en',
      speciesNamePreference: 'en'
    });

    const topChkCard = deckEn.cards.find((c) => c.cardId === 'top_three_frequent');
    const firstRanked = topChkCard?.rankedList?.[0];
    expect(firstRanked?.primaryLabel).toBe('Plush-crested Jay');
    expect(firstRanked?.secondaryLabel).toBe('Cyanocorax chrysops');

    const famCard = deckEn.cards.find((c) => c.cardId === 'family_diversity');
    const firstFam = famCard?.rankedList?.[0];
    expect(firstFam?.primaryLabel).toBe('Crows, Jays, and Magpies');
    expect(firstFam?.secondaryLabel).toBe('Corvidae');
  });

  it('resolves species and family names to Scientific when speciesNamePreference is scientific', () => {
    const deckSci = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'scientific'
    });

    const topChkCard = deckSci.cards.find((c) => c.cardId === 'top_three_frequent');
    const firstRanked = topChkCard?.rankedList?.[0];
    expect(firstRanked?.primaryLabel).toBe('Cyanocorax chrysops');

    const famCard = deckSci.cards.find((c) => c.cardId === 'family_diversity');
    const firstFam = famCard?.rankedList?.[0];
    expect(firstFam?.primaryLabel).toBe('Corvidae');
  });

  it('preserves raw names for records outside the catalog without inventing identifications', () => {
    // Construct custom metrics with unknown taxon
    const customMetrics = {
      ...metrics2025,
      topBirdsByChecklists: {
        ...metrics2025.topBirdsByChecklists,
        value: {
          ...metrics2025.topBirdsByChecklists.value!,
          birdOfTheYear: {
            ...metrics2025.topBirdsByChecklists.value!.birdOfTheYear!,
            speciesBinomial: 'Unknown sp.',
            scientificNameRaw: 'Unknown sp.',
            commonName: 'Rare hybrid duck x unknown',
            commonNameRaw: 'Rare hybrid duck x unknown'
          },
          rankings: [
            {
              ...metrics2025.topBirdsByChecklists.value!.rankings[0]!,
              speciesBinomial: 'Unknown sp.',
              scientificNameRaw: 'Unknown sp.',
              commonName: 'Rare hybrid duck x unknown',
              commonNameRaw: 'Rare hybrid duck x unknown'
            }
          ]
        }
      }
    };

    const deck = buildWrappedStoryDeck(customMetrics, {
      locale: 'es-419',
      speciesNamePreference: 'es-AR'
    });

    const card = deck.cards.find((c) => c.cardId === 'top_three_frequent');
    const firstItem = card?.rankedList?.[0];
    expect(firstItem?.primaryLabel).toBe('Rare hybrid duck x unknown');
  });

  it('localizes monthly chart headings (Cards 10 & 14) according to interfaceLocale, independently of speciesNamePreference', () => {
    // 1. Spanish interface with Argentine species names
    const deckEs = buildWrappedStoryDeck(metrics2025, {
      locale: 'es-419',
      speciesNamePreference: 'es-AR'
    });

    const card10Es = deckEs.cards.find((c) => c.cardId === 'peak_discovery_month')!;
    const card14Es = deckEs.cards.find((c) => c.cardId === 'most_active_month')!;

    expect(card10Es.monthlyChart?.chartHeading).toBe('Lifers por Mes');
    expect(card14Es.monthlyChart?.chartHeading).toBe('Listas por Mes');

    // 2. English interface with Argentine species names
    const deckEn = buildWrappedStoryDeck(metrics2025, {
      locale: 'en',
      speciesNamePreference: 'es-AR'
    });

    const card10En = deckEn.cards.find((c) => c.cardId === 'peak_discovery_month')!;
    const card14En = deckEn.cards.find((c) => c.cardId === 'most_active_month')!;

    expect(card10En.monthlyChart?.chartHeading).toBe('Lifers by Month');
    expect(card14En.monthlyChart?.chartHeading).toBe('Checklists by Month');
  });
});
