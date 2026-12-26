/**
 * Canonical 30-card editorial order for the active Wrapped-inspired story deck.
 *
 * Technical IDs are decoupled from editorial position:
 * - Never use card numbers as technical identifiers.
 * - `intro` is always first (editorialPosition = 0).
 * - `birding_personality` is always last (editorialPosition = 29).
 * - Visual assignments (background and accent) depend on the stable editorial
 *   position here, never on the filtered subset of visible cards.
 */

export const WRAPPED_EDITORIAL_ORDER = [
  // Apertura
  'intro',
  // Bloque 1 — Logros y registros destacados
  'total_lifers',
  'first_lifer',
  'last_lifer',
  'total_species',
  'biggest_flock',
  'tiny_wonder',
  'the_giant',
  // Bloque 2 — Actividad, ritmo y constancia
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
  // Bloque 3 — Lugares, hitos y diversidad
  'favorite_patch',
  'where_you_looked_up',
  'richest_hotspot',
  'checklists_submitted',
  'first_bird_of_year',
  'last_bird_of_year',
  'family_diversity',
  'peak_species_day',
  'most_productive_day',
  // Cierre — Personalidad (siempre última posición)
  'birding_personality'
] as const;

export type WrappedStoryCardId = (typeof WRAPPED_EDITORIAL_ORDER)[number];

export const WRAPPED_EDITORIAL_COUNT = WRAPPED_EDITORIAL_ORDER.length;

/**
 * Traceability map from the 14 normalized POC identifiers (`poc_*`) to their
 * production technical identifiers. The 16 existing canonical IDs remain unchanged.
 */
export const POC_TO_PRODUCTION_CARD_ID_MAP: Readonly<Record<string, WrappedStoryCardId>> = {
  poc_intro: 'intro',
  poc_total_lifers: 'total_lifers',
  poc_first_lifer: 'first_lifer',
  poc_last_lifer: 'last_lifer',
  poc_total_species: 'total_species',
  poc_tiny_wonder: 'tiny_wonder',
  poc_the_giant: 'the_giant',
  poc_total_birding_time: 'total_birding_time',
  poc_total_distance_traveled: 'total_distance_traveled',
  poc_longest_session: 'longest_session',
  poc_single_outing: 'single_outing',
  poc_checklists_submitted: 'checklists_submitted',
  poc_first_bird_of_year: 'first_bird_of_year',
  poc_last_bird_of_year: 'last_bird_of_year'
};

export const EDITORIAL_POSITION_BY_ID: ReadonlyMap<WrappedStoryCardId, number> = new Map(
  WRAPPED_EDITORIAL_ORDER.map((cardId, index) => [cardId, index])
);

export function isWrappedStoryCardId(value: string): value is WrappedStoryCardId {
  return EDITORIAL_POSITION_BY_ID.has(value as WrappedStoryCardId);
}

/**
 * Returns the stable 0-based editorial position (0..29) for a card identifier.
 */
export function getEditorialPosition(cardId: WrappedStoryCardId): number {
  const position = EDITORIAL_POSITION_BY_ID.get(cardId);
  if (position === undefined) {
    throw new Error(`Unknown Wrapped story card ID: "${String(cardId)}".`);
  }
  return position;
}

/**
 * Returns the 1-based editorial rank (1..30) for display/reporting purposes only.
 */
export function getEditorialRank(cardId: WrappedStoryCardId): number {
  return getEditorialPosition(cardId) + 1;
}

/**
 * Pure non-mutating sort placing any subset of cards in canonical editorial order.
 */
export function sortByEditorialOrder<T extends { readonly cardId: WrappedStoryCardId }>(
  items: readonly T[]
): T[] {
  return [...items].sort(
    (a, b) => getEditorialPosition(a.cardId) - getEditorialPosition(b.cardId)
  );
}
