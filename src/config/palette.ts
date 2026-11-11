/**
 * Approved Visual Palette & Art Direction Tokens for eBird Wrapped
 * Core principle: Visual simplicity, meaningful details.
 * All story cards share the same primary background color: Forest Green (#174B3A).
 */

export const PALETTE = {
  forestGreen: '#174B3A',  // Main background across all story cards
  birdingGreen: '#397B58', // Secondary surfaces and overlays
  canopyGreen: '#A9C86A',  // Decorative accents and highlights
  warmIvory: '#F3F2E9',    // Text and light surfaces
  charcoal: '#202B27',     // Dark text and contrast
  goldenHour: '#E8B85B'    // Important highlights
} as const;

export type PaletteKey = keyof typeof PALETTE;

export type NaturalMotifId =
  | 'botanical_seeds'      // My Birding Year: Small botanical elements, flowers and seeds
  | 'leaves_branch'        // A Year in Numbers: Leaves, branches and organic patterns
  | 'feather_wing'         // Your Top Bird: Subtle feather or wing motif
  | 'topographic_lines'    // Your Birding World: Topographic lines and abstract geographic forms
  | 'celestial_cycles'     // Your Birding Rhythm: Sun, moon and natural cycles
  | 'footprints_sprouts';  // New Discoveries: Bird footprints, tracks and emerging botanical elements
