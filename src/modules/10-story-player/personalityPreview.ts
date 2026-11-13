import type { WrappedStoryCard } from '../../types/story';
import { getNaturalMotifSvg } from '../09-story-selector/naturalMotifs';
import { renderStoryCardBody } from './storyPlayer';

/**
 * Development-only fixture data for the six canonical Card 20 Birding Personalities.
 * Mirrors the exact canonical resolution logic from Module 09 (storySelector.ts).
 */
export const PERSONALITY_PREVIEW_FIXTURES: readonly WrappedStoryCard[] = [
  {
    cardId: 'birding_personality',
    targetYear: 2024,
    group: 'core',
    layoutArchetype: 'badge_persona',
    personalityId: 'horizon_seeker',
    eyebrow: 'YOUR BIRDING SIGNATURE',
    title: 'The Horizon Seeker',
    narrative:
      'Your binoculars never stayed in one place for long. Across 2024, curiosity carried you from one habitat to the next, turning unfamiliar horizons into a living field guide.',
    backgroundHex: '#174B3A',
    motifId: 'topographic_lines',
    motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
    status: 'calculable',
    isTiedLeader: false,
    heroStat: {
      value: 'The Horizon Seeker',
      unitLabel: '14 birding locations across 3 regions and 2 countries',
      supportingLine: 'Wide-Ranging Field Explorer'
    },
    supportingPills: [],
    contextNote: null,
    stepNumber: 20,
    totalSteps: 20
  },
  {
    cardId: 'birding_personality',
    targetYear: 2024,
    group: 'core',
    layoutArchetype: 'badge_persona',
    personalityId: 'life_list_pioneer',
    eyebrow: 'YOUR BIRDING SIGNATURE',
    title: 'The Life-List Pioneer',
    narrative:
      'Discovery defined your 2024 season. Nearly every trail, wetland, and forest edge held the quiet thrill of meeting a species for the very first time.',
    backgroundHex: '#174B3A',
    motifId: 'footprints_sprouts',
    motifSvgMarkup: getNaturalMotifSvg('footprints_sprouts'),
    status: 'calculable',
    isTiedLeader: false,
    heroStat: {
      value: 'The Life-List Pioneer',
      unitLabel: '38 brand-new lifers (24% of your 2024 species)',
      supportingLine: 'Collector of First Encounters'
    },
    supportingPills: [],
    contextNote: null,
    stepNumber: 20,
    totalSteps: 20
  },
  {
    cardId: 'birding_personality',
    targetYear: 2024,
    group: 'core',
    layoutArchetype: 'badge_persona',
    personalityId: 'local_guardian',
    eyebrow: 'YOUR BIRDING SIGNATURE',
    title: 'The Local Guardian',
    narrative:
      'You know the subtle seasonal shifts of home ground better than anyone. Returning again and again in 2024 revealed how deeply one place can come alive across the year.',
    backgroundHex: '#174B3A',
    motifId: 'leaves_branch',
    motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
    status: 'calculable',
    isTiedLeader: false,
    heroStat: {
      value: 'The Local Guardian',
      unitLabel: '62% of your checklists logged at Reserva Costanera Sur',
      supportingLine: 'Keeper of the Home Patch'
    },
    supportingPills: [],
    contextNote: null,
    stepNumber: 20,
    totalSteps: 20
  },
  {
    cardId: 'birding_personality',
    targetYear: 2024,
    group: 'core',
    layoutArchetype: 'badge_persona',
    personalityId: 'relentless_streaker',
    eyebrow: 'YOUR BIRDING SIGNATURE',
    title: 'The Relentless Streaker',
    narrative:
      'Rain or shine, stepping out to listen became part of your daily rhythm in 2024. One morning led naturally into the next, weaving ordinary days into a continuous thread of observation.',
    backgroundHex: '#174B3A',
    motifId: 'celestial_cycles',
    motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
    status: 'calculable',
    isTiedLeader: false,
    heroStat: {
      value: 'The Relentless Streaker',
      unitLabel: '47-day consecutive streak across 182 active days',
      supportingLine: 'Unbroken Daily Momentum'
    },
    supportingPills: [],
    contextNote: null,
    stepNumber: 20,
    totalSteps: 20
  },
  {
    cardId: 'birding_personality',
    targetYear: 2024,
    group: 'core',
    layoutArchetype: 'badge_persona',
    personalityId: 'dawn_dusk_sentinel',
    eyebrow: 'YOUR BIRDING SIGNATURE',
    title: 'The Dawn & Dusk Sentinel',
    narrative:
      'While the rest of the world was still asleep or winding down, you were listening to the edges of the day — capturing both the first dawn chorus and the quiet activity after dusk in 2024.',
    backgroundHex: '#174B3A',
    motifId: 'celestial_cycles',
    motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
    status: 'calculable',
    isTiedLeader: false,
    heroStat: {
      value: 'The Dawn & Dusk Sentinel',
      unitLabel: 'Out in the field from 05:42 to 21:15',
      supportingLine: 'Chaser of Twilight Choruses'
    },
    supportingPills: [],
    contextNote: null,
    stepNumber: 20,
    totalSteps: 20
  },
  {
    cardId: 'birding_personality',
    targetYear: 2024,
    group: 'core',
    layoutArchetype: 'badge_persona',
    personalityId: 'mindful_naturalist',
    eyebrow: 'YOUR BIRDING SIGNATURE',
    title: 'The Mindful Naturalist',
    narrative:
      'Every walk added a quiet, meaningful page to your 2024 field notes — savoring familiar birds and fleeting seasonal visitors alike with steady attention.',
    backgroundHex: '#174B3A',
    motifId: 'botanical_seeds',
    motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
    status: 'calculable',
    isTiedLeader: false,
    heroStat: {
      value: 'The Mindful Naturalist',
      unitLabel: '156 species observed across 84 active days',
      supportingLine: 'Attentive Seasonal Observer'
    },
    supportingPills: [],
    contextNote: null,
    stepNumber: 20,
    totalSteps: 20
  }
];

export const PERSONALITY_ASSET_LABELS: Record<string, string> = {
  horizon_seeker: '01-horizon-seeker-swallow.png',
  life_list_pioneer: '02-life-list-pioneer-kingfisher.png',
  local_guardian: '03-local-guardian-robin.png',
  relentless_streaker: '04-relentless-streaker-woodpecker.png',
  dawn_dusk_sentinel: '05-dawn-dusk-sentinel-owl.png',
  mindful_naturalist: '06-mindful-naturalist-great-tit.png'
};

/**
 * Renders the isolated development gallery preview containing all 6 Card 20 variations.
 */
export function renderPersonalityGalleryHtml(): string {
  const cardsHtml = PERSONALITY_PREVIEW_FIXTURES.map((card, idx) => {
    const assetFilename =
      (card.personalityId && PERSONALITY_ASSET_LABELS[card.personalityId]) || 'unknown';
    const cardBodyHtml = renderStoryCardBody(card, {
      showAboutCreditsTrigger: false
    });

    return `
      <section
        class="flex flex-col items-center gap-2.5 p-2 sm:p-4 rounded-[20px] bg-[#102E24]/60 border border-[#A9C86A]/20 shadow-lg mx-auto"
        data-preview-personality="${card.personalityId ?? ''}"
      >
        <header class="w-full text-center space-y-1">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F5B718]/15 border border-[#F5B718]/30 text-[11px] font-bold text-[#F5B718]">
            <span>${idx + 1}. ${card.title}</span>
          </div>
          <p class="text-[10px] text-[#F3F2E9]/65 font-mono truncate">
            ${assetFilename}
          </p>
        </header>

        <div class="canonical-card-viewport-box personality-preview-card-viewport relative shadow-2xl rounded-[24px] overflow-hidden">
          ${cardBodyHtml}
        </div>
      </section>
    `;
  }).join('');

  return `
    <main class="min-h-screen bg-[#0D281F] text-[#F3F2E9] px-2 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col items-center overflow-x-hidden w-full">
      <!-- Preview Header -->
      <header class="w-full max-w-7xl mb-6 sm:mb-8 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-3 pb-4 border-b border-[#A9C86A]/20">
        <div class="min-w-0">
          <div class="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-[#F5B718] text-[#174B3A] shrink-0">
              Dev Preview
            </span>
            <h1 class="text-base sm:text-2xl font-black text-[#FDF5E8] tracking-tight">
              Card 20 — Birding Personality Badges
            </h1>
          </div>
          <p class="text-xs text-[#F3F2E9]/70 mt-1 max-w-2xl">
            Visual inspection gallery for all 6 illustrated badge variations in their canonical 360×640 card layout.
          </p>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <a
            href="#/"
            id="preview-back-home-btn"
            class="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#FDF5E8]/10 hover:bg-[#FDF5E8]/20 text-[#FDF5E8] text-xs font-semibold border border-[#FDF5E8]/25 transition-colors"
          >
            ← Return to Home
          </a>
        </div>
      </header>

      <!-- Grid of all 6 cards -->
      <div class="w-full max-w-7xl flex flex-col items-center gap-6 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-8 justify-items-center">
        ${cardsHtml}
      </div>

      <footer class="mt-12 text-center text-[11px] text-[#F3F2E9]/50">
        Isolated development preview · Uses canonical Card 20 rendering logic and production assets
      </footer>
    </main>
  `;
}
