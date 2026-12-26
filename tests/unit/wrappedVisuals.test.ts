import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_CONFIG } from '../../src/config/constants';
import {
  getEditorialPosition,
  WRAPPED_EDITORIAL_ORDER,
  type WrappedStoryCardId
} from '../../src/config/editorialOrder';
import {
  resolveAccentForEditorialPosition,
  resolveBackgroundForEditorialPosition,
  resolveCardBackgroundSrc,
  resolveCardVisualSlot,
  resolveWrappedBackgroundSrc,
  WRAPPED_ACCENTS,
  WRAPPED_BACKGROUND_DIMENSIONS,
  WRAPPED_BACKGROUNDS,
  WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS,
  type WrappedAccentToken,
  type WrappedBackgroundToken
} from '../../src/config/wrappedVisuals';

const SAMPLE_BACKGROUNDS: readonly WrappedBackgroundToken[] = [
  { id: '01-forest-canopy', fallbackColor: '#112920' },
  { id: '02-golden-dusk', fallbackColor: '#241B12' },
  { id: '03-twilight-mist', fallbackColor: '#151A26' },
  { id: '04-ochre-earth', fallbackColor: '#2A1812' },
  { id: '05-deep-moss', fallbackColor: '#132419' },
  { id: '06-night-sky', fallbackColor: '#0E1420' }
];

const SAMPLE_ACCENTS: readonly WrappedAccentToken[] = [
  { id: 'lavender', hex: '#a0a0f4', glowRgba: 'rgba(160,160,244,0.28)', softRgba: 'rgba(160,160,244,0.16)' },
  { id: 'lime', hex: '#ccec74', glowRgba: 'rgba(204,236,116,0.28)', softRgba: 'rgba(204,236,116,0.16)' },
  { id: 'amber', hex: '#f4c08c', glowRgba: 'rgba(244,192,140,0.28)', softRgba: 'rgba(244,192,140,0.16)' },
  { id: 'sky', hex: '#8cd4f4', glowRgba: 'rgba(140,212,244,0.28)', softRgba: 'rgba(140,212,244,0.16)' },
  { id: 'butter', hex: '#f4e08c', glowRgba: 'rgba(244,224,140,0.28)', softRgba: 'rgba(244,224,140,0.16)' }
];

describe('Wrapped Visuals — Deterministic Background & Accent Assignment', () => {
  it('reuses APP_CONFIG.shareCardDimensions as single source of truth for 9:16 and 4:5 variants', () => {
    expect(WRAPPED_BACKGROUND_DIMENSIONS).toBe(APP_CONFIG.shareCardDimensions);
    expect(WRAPPED_BACKGROUND_DIMENSIONS['9:16']).toEqual({ width: 1080, height: 1920 });
    expect(WRAPPED_BACKGROUND_DIMENSIONS['4:5']).toEqual({ width: 1080, height: 1350 });
  });

  it('resolves relative WebP asset paths for 9:16 and 4:5 formats', () => {
    expect(resolveWrappedBackgroundSrc('01-forest-canopy', '9:16')).toBe(
      'assets/wrapped-backgrounds/9x16/01-forest-canopy.webp'
    );
    expect(resolveWrappedBackgroundSrc('01-forest-canopy', '4:5')).toBe(
      'assets/wrapped-backgrounds/4x5/01-forest-canopy.webp'
    );
    expect(resolveWrappedBackgroundSrc('01-forest-canopy')).toBe(
      'assets/wrapped-backgrounds/9x16/01-forest-canopy.webp'
    );
  });

  it('cycles background and accent sequences independently by editorial position', () => {
    const sequences = { backgrounds: SAMPLE_BACKGROUNDS, accents: SAMPLE_ACCENTS };
    const seenPairs = new Set<string>();

    for (const cardId of WRAPPED_EDITORIAL_ORDER) {
      const pos = getEditorialPosition(cardId);
      const slot = resolveCardVisualSlot(cardId, sequences);

      expect(slot.editorialPosition).toBe(pos);
      expect(slot.backgroundIndex).toBe(pos % SAMPLE_BACKGROUNDS.length);
      expect(slot.accentIndex).toBe(pos % SAMPLE_ACCENTS.length);
      expect(slot.background.id).toBe(SAMPLE_BACKGROUNDS[pos % SAMPLE_BACKGROUNDS.length]?.id);
      expect(slot.accent.id).toBe(SAMPLE_ACCENTS[pos % SAMPLE_ACCENTS.length]?.id);

      seenPairs.add(`${slot.background.id}::${slot.accent.id}`);
    }

    // With 6 backgrounds and 5 accents (coprime), all 30 editorial positions get unique pairs
    expect(seenPairs.size).toBe(30);
  });

  it('keeps background and accent assignments completely stable when cards are hidden', () => {
    const sequences = { backgrounds: SAMPLE_BACKGROUNDS, accents: SAMPLE_ACCENTS };

    // Baseline: full 30-card deck
    const baselineByCard = new Map(
      WRAPPED_EDITORIAL_ORDER.map((cardId) => [cardId, resolveCardVisualSlot(cardId, sequences)])
    );

    // Simulated sparse visible deck (e.g., 0 lifers, no distance, no ecological standouts, no streak)
    const visibleSubset: readonly WrappedStoryCardId[] = [
      'intro',
      'total_species',
      'total_birding_time',
      'time_well_spent',
      'checklists_submitted',
      'where_you_looked_up',
      'first_bird_of_year',
      'birding_personality'
    ];

    for (const cardId of visibleSubset) {
      const visibleSlot = resolveCardVisualSlot(cardId, sequences);
      const baselineSlot = baselineByCard.get(cardId);
      expect(visibleSlot).toEqual(baselineSlot);
    }

    // Also verify direct background src resolution for both formats matches baseline
    expect(resolveCardBackgroundSrc('birding_personality', '9:16', sequences)).toBe(
      `assets/wrapped-backgrounds/9x16/${baselineByCard.get('birding_personality')?.background.id}.webp`
    );
    expect(resolveCardBackgroundSrc('birding_personality', '4:5', sequences)).toBe(
      `assets/wrapped-backgrounds/4x5/${baselineByCard.get('birding_personality')?.background.id}.webp`
    );
  });

  it('validates approved background and accent sequences have unique NN-slug background IDs and unique accent IDs', () => {
    expect(WRAPPED_BACKGROUNDS).toHaveLength(2);
    expect(WRAPPED_ACCENTS).toHaveLength(2);

    const bgIds = new Set(WRAPPED_BACKGROUNDS.map((bg) => bg.id));
    expect(bgIds.size).toBe(2);
    for (const bg of WRAPPED_BACKGROUNDS) {
      expect(bg.id).toMatch(/^\d{2}-[a-z0-9-]+$/);
    }

    const accentIds = new Set(WRAPPED_ACCENTS.map((a) => a.id));
    expect(accentIds.size).toBe(2);
  });

  it('matches the simplified 2-background system and definitive 2-accent palette (Lime #CCEC74 & Lavender #A1A1F7)', () => {
    expect(WRAPPED_BACKGROUNDS.map((bg) => bg.id)).toEqual([
      '16-violet-green-top-arcs',
      '17-violet-green-bottom-waves'
    ]);

    expect(
      WRAPPED_ACCENTS.map((a) => ({ id: a.id, name: a.name, hex: a.hex }))
    ).toEqual([
      { id: 'lime', name: 'Lime', hex: '#CCEC74' },
      { id: 'lavender', name: 'Lavender', hex: '#A1A1F7' }
    ]);
  });

  it('matches the definitive 30-position editorial visual configuration (exact background ID and accent per position)', () => {
    const expectedTable: readonly {
      readonly position: number;
      readonly backgroundId: string;
      readonly accentId: string;
      readonly hex: string;
    }[] = Array.from({ length: 30 }, (_, idx) => {
      const position = idx + 1;
      if (position === 1 || position === 30) {
        return {
          position,
          backgroundId: '16-violet-green-top-arcs',
          accentId: 'lavender',
          hex: '#A1A1F7'
        };
      }
      return {
        position,
        backgroundId: '17-violet-green-bottom-waves',
        accentId: 'lime',
        hex: '#CCEC74'
      };
    });

    // Exactly 30 editorial assignments with unique positions 1..30 (no missing or duplicates)
    expect(WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS).toHaveLength(30);
    const seenPositions = new Set(
      WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS.map((a) => a.position)
    );
    expect(seenPositions.size).toBe(30);
    expect(WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS.map((a) => a.position)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 1)
    );

    const registeredBgIds = new Set(WRAPPED_BACKGROUNDS.map((bg) => bg.id));
    const registeredAccentIds = new Set(WRAPPED_ACCENTS.map((a) => a.id));

    for (const expected of expectedTable) {
      const idx = expected.position - 1;
      const cardId = WRAPPED_EDITORIAL_ORDER[idx]!;
      const assignment = WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS[idx]!;

      expect(registeredBgIds.has(assignment.backgroundId)).toBe(true);
      expect(registeredAccentIds.has(assignment.accentId)).toBe(true);

      const slot = resolveCardVisualSlot(cardId);
      expect(slot.editorialPosition).toBe(idx);
      expect(slot.background.id).toBe(expected.backgroundId);
      expect(slot.accent.id).toBe(expected.accentId);
      expect(slot.accent.hex).toBe(expected.hex);

      const directBg = resolveBackgroundForEditorialPosition(idx);
      const directAcc = resolveAccentForEditorialPosition(idx);
      expect(directBg.token.id).toBe(expected.backgroundId);
      expect(directAcc.token.id).toBe(expected.accentId);
      expect(directAcc.token.hex).toBe(expected.hex);
    }

    // Hiding cards does not alter the definitive editorial assignments of remaining cards
    const sparseVisible: readonly WrappedStoryCardId[] = [
      'intro',
      'total_species',
      'every_bird_counted',
      'where_you_looked_up',
      'birding_personality'
    ];
    for (const cardId of sparseVisible) {
      const pos = getEditorialPosition(cardId);
      const expected = expectedTable[pos]!;
      const slot = resolveCardVisualSlot(cardId);
      expect(slot.background.id).toBe(expected.backgroundId);
      expect(slot.accent.id).toBe(expected.accentId);
      expect(slot.accent.hex).toBe(expected.hex);
    }

    // Out-of-range editorial position throws RangeError
    expect(() => resolveBackgroundForEditorialPosition(30)).toThrow(RangeError);
    expect(() => resolveAccentForEditorialPosition(30)).toThrow(RangeError);
  });

  it('verifies all configured WebP assets (9x16 and 4x5) exist on disk', () => {
    const publicDir = resolve(__dirname, '../../public');
    for (const bg of WRAPPED_BACKGROUNDS) {
      const rel916 = resolveWrappedBackgroundSrc(bg.id, '9:16');
      const rel45 = resolveWrappedBackgroundSrc(bg.id, '4:5');
      expect(rel916).toBe(`assets/wrapped-backgrounds/9x16/${bg.id}.webp`);
      expect(rel45).toBe(`assets/wrapped-backgrounds/4x5/${bg.id}.webp`);
      expect(existsSync(resolve(publicDir, rel916))).toBe(true);
      expect(existsSync(resolve(publicDir, rel45))).toBe(true);
    }
  });

  it('throws clear errors on invalid editorial positions, empty sequences, or unsafe background IDs', () => {
    expect(() => resolveBackgroundForEditorialPosition(-1, SAMPLE_BACKGROUNDS)).toThrow(RangeError);
    expect(() => resolveAccentForEditorialPosition(1.5, SAMPLE_ACCENTS)).toThrow(RangeError);
    expect(() => resolveBackgroundForEditorialPosition(0, [])).toThrow();
    expect(() => resolveAccentForEditorialPosition(0, [])).toThrow();

    const invalidIds = [
      '',
      '   ',
      '01-forest.webp',
      '01-forest.png',
      '9x16/01-forest',
      '../01-forest',
      '01-forest/../02-dusk',
      '01-Forest',
      'forest-canopy',
      '1-forest-canopy',
      '01--forest',
      '01-forest-',
      ' 01-forest '
    ];
    for (const invalidId of invalidIds) {
      expect(() => resolveWrappedBackgroundSrc(invalidId)).toThrow();
    }
  });
});
