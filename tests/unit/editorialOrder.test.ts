import { describe, expect, it } from 'vitest';
import {
  EDITORIAL_POSITION_BY_ID,
  getEditorialPosition,
  getEditorialRank,
  isWrappedStoryCardId,
  POC_TO_PRODUCTION_CARD_ID_MAP,
  sortByEditorialOrder,
  WRAPPED_EDITORIAL_COUNT,
  WRAPPED_EDITORIAL_ORDER,
  type WrappedStoryCardId
} from '../../src/config/editorialOrder';

describe('Wrapped Editorial Order (30-Card Final Deck)', () => {
  it('defines exactly 30 unique card IDs with no poc_ prefixes', () => {
    expect(WRAPPED_EDITORIAL_ORDER).toHaveLength(30);
    expect(WRAPPED_EDITORIAL_COUNT).toBe(30);

    const uniqueIds = new Set(WRAPPED_EDITORIAL_ORDER);
    expect(uniqueIds.size).toBe(30);
    expect(EDITORIAL_POSITION_BY_ID.size).toBe(30);

    for (const id of WRAPPED_EDITORIAL_ORDER) {
      expect(id.startsWith('poc_')).toBe(false);
    }
  });

  it('matches the exact approved 30-card editorial sequence from position 0 to 29', () => {
    expect([...WRAPPED_EDITORIAL_ORDER]).toEqual([
      'intro',
      'total_lifers',
      'first_lifer',
      'last_lifer',
      'total_species',
      'biggest_flock',
      'tiny_wonder',
      'the_giant',
      'total_birding_time',
      'most_active_month',
      'total_distance_traveled',
      'peak_discovery_month',
      'longest_session',
      'every_bird_counted',
      'single_outing',
      'early_birder',
      'night_owl',
      'unbroken_momentum',
      'top_three_frequent',
      'time_well_spent',
      'favorite_patch',
      'where_you_looked_up',
      'richest_hotspot',
      'checklists_submitted',
      'first_bird_of_year',
      'last_bird_of_year',
      'family_diversity',
      'peak_species_day',
      'most_productive_day',
      'birding_personality'
    ]);
  });

  it('keeps the four narrative pairs consecutive in the editorial sequence', () => {
    const pairs: ReadonlyArray<readonly [WrappedStoryCardId, WrappedStoryCardId]> = [
      ['first_lifer', 'last_lifer'],
      ['tiny_wonder', 'the_giant'],
      ['early_birder', 'night_owl'],
      ['first_bird_of_year', 'last_bird_of_year']
    ];

    for (const [firstId, secondId] of pairs) {
      expect(getEditorialPosition(secondId) - getEditorialPosition(firstId)).toBe(1);
    }
  });

  it('guarantees intro is first (position 0) and birding_personality is last (position 29)', () => {
    expect(WRAPPED_EDITORIAL_ORDER[0]).toBe('intro');
    expect(WRAPPED_EDITORIAL_ORDER[29]).toBe('birding_personality');
    expect(getEditorialPosition('intro')).toBe(0);
    expect(getEditorialRank('intro')).toBe(1);
    expect(getEditorialPosition('birding_personality')).toBe(29);
    expect(getEditorialRank('birding_personality')).toBe(30);
  });

  it('maps all 14 normalized POC IDs to valid production IDs in the editorial order', () => {
    const entries = Object.entries(POC_TO_PRODUCTION_CARD_ID_MAP);
    expect(entries).toHaveLength(14);

    for (const [pocId, productionId] of entries) {
      expect(pocId.startsWith('poc_')).toBe(true);
      expect(isWrappedStoryCardId(productionId)).toBe(true);
      expect(productionId).toBe(pocId.replace(/^poc_/, ''));
    }
  });

  it('rejects retired canonical IDs and unnormalized poc_ IDs in type guard', () => {
    expect(isWrappedStoryCardId('your_year_in_feathers')).toBe(false);
    expect(isWrappedStoryCardId('hours_and_trails')).toBe(false);
    expect(isWrappedStoryCardId('ecological_insights')).toBe(false);
    expect(isWrappedStoryCardId('first_and_final_lifer')).toBe(false);
    expect(isWrappedStoryCardId('poc_intro')).toBe(false);
    expect(isWrappedStoryCardId('poc_traveler')).toBe(false);
    expect(isWrappedStoryCardId('poc_conservation')).toBe(false);
  });

  it('preserves all 16 existing canonical IDs', () => {
    const canonicalIds: readonly WrappedStoryCardId[] = [
      'biggest_flock',
      'unbroken_momentum',
      'time_well_spent',
      'every_bird_counted',
      'most_active_month',
      'peak_discovery_month',
      'early_birder',
      'night_owl',
      'family_diversity',
      'top_three_frequent',
      'where_you_looked_up',
      'favorite_patch',
      'richest_hotspot',
      'most_productive_day',
      'peak_species_day',
      'birding_personality'
    ];

    for (const id of canonicalIds) {
      expect(isWrappedStoryCardId(id)).toBe(true);
    }
  });

  it('sorts shuffled and partial card subsets in exact editorial order without mutating input', () => {
    const input: Array<{ readonly cardId: WrappedStoryCardId; readonly label: string }> = [
      { cardId: 'birding_personality', label: 'end' },
      { cardId: 'where_you_looked_up', label: 'map' },
      { cardId: 'intro', label: 'start' },
      { cardId: 'first_lifer', label: 'lifer' },
      { cardId: 'early_birder', label: 'dawn' }
    ];
    const snapshot = [...input];

    const sorted = sortByEditorialOrder(input);
    expect(sorted.map((item) => item.cardId)).toEqual([
      'intro',
      'first_lifer',
      'early_birder',
      'where_you_looked_up',
      'birding_personality'
    ]);
    expect(input).toEqual(snapshot);
  });
});
