import type { ShareCardAspectRatio } from '../types/analytics';
import { APP_CONFIG } from './constants';
import { getEditorialPosition, type WrappedStoryCardId } from './editorialOrder';

/**
 * Definitive editorial background and accent configuration for the 30-card Wrapped deck.
 *
 * Fundamental rule:
 * - Each of the 30 fixed editorial positions (0..29 in `WRAPPED_EDITORIAL_ORDER`)
 *   has an explicit, visually validated background ID and accent color defined in
 *   `WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS`.
 * - Hiding cards due to visibility rules never shifts the background or accent
 *   assigned to subsequent visible cards.
 */

export const WRAPPED_BACKGROUNDS_BASE_PATH = 'assets/wrapped-backgrounds';

export const WRAPPED_BACKGROUND_ID_PATTERN = /^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const WRAPPED_BACKGROUND_FORMAT_DIRS: Readonly<
  Record<ShareCardAspectRatio, '9x16' | '4x5'>
> = {
  '9:16': '9x16',
  '4:5': '4x5'
};

export const WRAPPED_BACKGROUND_DIMENSIONS: Readonly<
  Record<ShareCardAspectRatio, { readonly width: number; readonly height: number }>
> = APP_CONFIG.shareCardDimensions;

export interface WrappedBackgroundToken {
  /** Base filename without extension (NN-slug), shared by 9x16 and 4x5 variants. */
  readonly id: string;
  /** Solid fallback color shown before the WebP asset decodes. */
  readonly fallbackColor: string;
  /** Optional scrim overlay override for fine-tuning contrast. */
  readonly scrimCss?: string;
}

export interface WrappedAccentToken {
  readonly id: string;
  readonly name?: string;
  readonly hex: string;
  readonly glowRgba: string;
  readonly softRgba: string;
}

export interface WrappedVisualSequences {
  readonly backgrounds: readonly WrappedBackgroundToken[];
  readonly accents: readonly WrappedAccentToken[];
}

export interface WrappedVisualSlot {
  readonly cardId: WrappedStoryCardId;
  readonly editorialPosition: number;
  readonly backgroundIndex: number;
  readonly accentIndex: number;
  readonly background: WrappedBackgroundToken;
  readonly accent: WrappedAccentToken;
}

/**
 * Simplified 2-background Wrapped system:
 * - Background A (`16-violet-green-top-arcs`): exclusive to #1 (`intro`) and #30 (`birding_personality`).
 * - Background B (`17-violet-green-bottom-waves`): shared by all central cards #2–#29.
 * Consumes optimized WebP assets from `public/assets/wrapped-backgrounds/{9x16,4x5}/`.
 */
export const WRAPPED_BACKGROUNDS: readonly WrappedBackgroundToken[] = [
  { id: '16-violet-green-top-arcs', fallbackColor: '#23222B' },
  { id: '17-violet-green-bottom-waves', fallbackColor: '#23222A' }
] as const;

/**
 * Definitive 2-color Wrapped accent palette:
 * - Lime (`#CCEC74`) and Lavender (`#A1A1F7`) are the only active accent colors.
 * - Bookends — Card #1 (`intro`) and Card #30 (`birding_personality`) — use Lavender (`#A1A1F7`).
 * - Central cards #2–#29 all use Lime (`#CCEC74`).
 */
export const WRAPPED_ACCENTS: readonly WrappedAccentToken[] = [
  {
    id: 'lime',
    name: 'Lime',
    hex: '#CCEC74',
    glowRgba: 'rgba(204, 236, 116, 0.28)',
    softRgba: 'rgba(204, 236, 116, 0.16)'
  },
  {
    id: 'lavender',
    name: 'Lavender',
    hex: '#A1A1F7',
    glowRgba: 'rgba(161, 161, 247, 0.28)',
    softRgba: 'rgba(161, 161, 247, 0.16)'
  }
] as const;

export type WrappedAccentId = 'lime' | 'lavender';

export interface WrappedEditorialVisualAssignment {
  /** 1-based editorial position (1..30) matching WRAPPED_EDITORIAL_ORDER. */
  readonly position: number;
  readonly backgroundId: string;
  readonly accentId: WrappedAccentId;
}

const BOOKEND_BACKGROUND_ID = '16-violet-green-top-arcs';
const CENTRAL_BACKGROUND_ID = '17-violet-green-bottom-waves';

/**
 * Definitive 30-position editorial visual configuration (single source of truth).
 * - #1 (`intro`): Background A + Lavender (`#A1A1F7`).
 * - #2–#29: Background B + Lime (`#CCEC74`).
 * - #30 (`birding_personality`): Background A + Lavender (`#A1A1F7`).
 */
export const WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS: readonly WrappedEditorialVisualAssignment[] =
  Array.from({ length: 30 }, (_, index) => {
    const position = index + 1;
    if (position === 1 || position === 30) {
      return {
        position,
        backgroundId: BOOKEND_BACKGROUND_ID,
        accentId: 'lavender' as const
      };
    }
    return {
      position,
      backgroundId: CENTRAL_BACKGROUND_ID,
      accentId: 'lime' as const
    };
  });

const BACKGROUND_INDEX_BY_ID: ReadonlyMap<string, number> = new Map(
  WRAPPED_BACKGROUNDS.map((bg, index) => [bg.id, index])
);

const ACCENT_INDEX_BY_ID: ReadonlyMap<string, number> = new Map(
  WRAPPED_ACCENTS.map((acc, index) => [acc.id, index])
);

function assertValidEditorialPosition(editorialPosition: number): void {
  if (!Number.isInteger(editorialPosition) || editorialPosition < 0) {
    throw new RangeError(
      `Editorial position must be a non-negative integer, received: ${String(editorialPosition)}.`
    );
  }
}

/**
 * Resolves the relative WebP path for a background ID and aspect ratio format.
 * Uses relative paths without a leading slash to honor `<base href="/ebirdwrapped/" />`.
 */
export function resolveWrappedBackgroundSrc(
  backgroundId: string,
  format: ShareCardAspectRatio = '9:16'
): string {
  if (!WRAPPED_BACKGROUND_ID_PATTERN.test(backgroundId)) {
    throw new Error(
      `Invalid Wrapped background ID "${backgroundId}". Expected strict "NN-slug" format without extensions or path separators.`
    );
  }
  const formatDir = WRAPPED_BACKGROUND_FORMAT_DIRS[format];
  return `${WRAPPED_BACKGROUNDS_BASE_PATH}/${formatDir}/${backgroundId}.webp`;
}

export function resolveBackgroundForEditorialPosition(
  editorialPosition: number,
  backgrounds: readonly WrappedBackgroundToken[] = WRAPPED_BACKGROUNDS
): { readonly index: number; readonly token: WrappedBackgroundToken } {
  assertValidEditorialPosition(editorialPosition);
  if (backgrounds.length === 0) {
    throw new Error('Wrapped backgrounds sequence must contain at least one entry.');
  }

  if (backgrounds === WRAPPED_BACKGROUNDS) {
    const assignment = WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS[editorialPosition];
    if (!assignment) {
      throw new RangeError(
        `No editorial visual assignment configured for editorial position ${editorialPosition + 1} (index ${editorialPosition}).`
      );
    }
    const index = BACKGROUND_INDEX_BY_ID.get(assignment.backgroundId);
    const token = index !== undefined ? backgrounds[index] : undefined;
    if (index === undefined || !token) {
      throw new Error(
        `Configured background ID "${assignment.backgroundId}" at editorial position ${assignment.position} is not registered in WRAPPED_BACKGROUNDS.`
      );
    }
    return { index, token };
  }

  const index = editorialPosition % backgrounds.length;
  const token = backgrounds[index];
  if (!token) {
    throw new Error(`Failed to resolve background token at index ${index}.`);
  }
  return { index, token };
}

export function resolveAccentForEditorialPosition(
  editorialPosition: number,
  accents: readonly WrappedAccentToken[] = WRAPPED_ACCENTS
): { readonly index: number; readonly token: WrappedAccentToken } {
  assertValidEditorialPosition(editorialPosition);
  if (accents.length === 0) {
    throw new Error('Wrapped accents sequence must contain at least one entry.');
  }

  if (accents === WRAPPED_ACCENTS) {
    const assignment = WRAPPED_EDITORIAL_VISUAL_ASSIGNMENTS[editorialPosition];
    if (!assignment) {
      throw new RangeError(
        `No editorial visual assignment configured for editorial position ${editorialPosition + 1} (index ${editorialPosition}).`
      );
    }
    const index = ACCENT_INDEX_BY_ID.get(assignment.accentId);
    const token = index !== undefined ? accents[index] : undefined;
    if (index === undefined || !token) {
      throw new Error(
        `Configured accent ID "${assignment.accentId}" at editorial position ${assignment.position} is not registered in WRAPPED_ACCENTS.`
      );
    }
    return { index, token };
  }

  const index = editorialPosition % accents.length;
  const token = accents[index];
  if (!token) {
    throw new Error(`Failed to resolve accent token at index ${index}.`);
  }
  return { index, token };
}

/**
 * Deterministically resolves the visual slot (background + accent) for a card
 * based solely on its immutable editorial position.
 */
export function resolveCardVisualSlot(
  cardId: WrappedStoryCardId,
  sequences?: Partial<WrappedVisualSequences>
): WrappedVisualSlot {
  const editorialPosition = getEditorialPosition(cardId);
  const bg = resolveBackgroundForEditorialPosition(
    editorialPosition,
    sequences?.backgrounds ?? WRAPPED_BACKGROUNDS
  );
  const acc = resolveAccentForEditorialPosition(
    editorialPosition,
    sequences?.accents ?? WRAPPED_ACCENTS
  );

  return {
    cardId,
    editorialPosition,
    backgroundIndex: bg.index,
    accentIndex: acc.index,
    background: bg.token,
    accent: acc.token
  };
}

/**
 * Convenience helper to directly resolve the WebP asset path for a card and format.
 */
export function resolveCardBackgroundSrc(
  cardId: WrappedStoryCardId,
  format: ShareCardAspectRatio = '9:16',
  sequences?: Partial<WrappedVisualSequences>
): string {
  const slot = resolveCardVisualSlot(cardId, sequences);
  return resolveWrappedBackgroundSrc(slot.background.id, format);
}
