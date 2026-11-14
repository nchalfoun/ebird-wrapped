import { formatTemplate, getMessages, type SupportedLocale } from '../../i18n';
import type { WrappedStoryCard } from '../../types/story';
import { getNaturalMotifSvg } from '../09-story-selector/naturalMotifs';
import { renderStoryCardBody } from './storyPlayer';

/**
 * Generates the six canonical Card 20 Birding Personalities cards in the specified locale.
 * Mirrors the exact canonical resolution logic from Module 09 (storySelector.ts).
 */
export function getPersonalityPreviewCards(
  locale?: SupportedLocale
): readonly WrappedStoryCard[] {
  const p = getMessages(locale).personalities;

  return [
    {
      cardId: 'birding_personality',
      targetYear: 2024,
      group: 'core',
      layoutArchetype: 'badge_persona',
      personalityId: 'horizon_seeker',
      eyebrow: p.cardEyebrow,
      title: p.archetypes.horizon_seeker.title,
      narrative: formatTemplate(p.archetypes.horizon_seeker.descriptionTemplate, {
        year: 2024
      }),
      backgroundHex: '#174B3A',
      motifId: 'topographic_lines',
      motifSvgMarkup: getNaturalMotifSvg('topographic_lines'),
      status: 'calculable',
      isTiedLeader: false,
      locale,
      heroStat: {
        value: p.archetypes.horizon_seeker.title,
        unitLabel: formatTemplate(p.archetypes.horizon_seeker.taglineTemplate, {
          locations: '14',
          regionsCount: 3,
          regionsLabel: p.archetypes.horizon_seeker.regionPlural,
          countriesCount: 2,
          countriesLabel: p.archetypes.horizon_seeker.countryPlural
        }),
        supportingLine: p.archetypes.horizon_seeker.subtitle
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
      eyebrow: p.cardEyebrow,
      title: p.archetypes.life_list_pioneer.title,
      narrative: formatTemplate(p.archetypes.life_list_pioneer.descriptionTemplate, {
        year: 2024
      }),
      backgroundHex: '#174B3A',
      motifId: 'footprints_sprouts',
      motifSvgMarkup: getNaturalMotifSvg('footprints_sprouts'),
      status: 'calculable',
      isTiedLeader: false,
      locale,
      heroStat: {
        value: p.archetypes.life_list_pioneer.title,
        unitLabel: formatTemplate(p.archetypes.life_list_pioneer.taglineTemplate, {
          newLifers: '38',
          liferSharePct: 24,
          year: 2024
        }),
        supportingLine: p.archetypes.life_list_pioneer.subtitle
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
      eyebrow: p.cardEyebrow,
      title: p.archetypes.local_guardian.title,
      narrative: formatTemplate(p.archetypes.local_guardian.descriptionTemplate, {
        year: 2024
      }),
      backgroundHex: '#174B3A',
      motifId: 'leaves_branch',
      motifSvgMarkup: getNaturalMotifSvg('leaves_branch'),
      status: 'calculable',
      isTiedLeader: false,
      locale,
      heroStat: {
        value: p.archetypes.local_guardian.title,
        unitLabel: formatTemplate(p.archetypes.local_guardian.taglineTemplate, {
          topPatchSharePct: 62,
          locationName: 'Reserva Costanera Sur'
        }),
        supportingLine: p.archetypes.local_guardian.subtitle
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
      eyebrow: p.cardEyebrow,
      title: p.archetypes.relentless_streaker.title,
      narrative: formatTemplate(p.archetypes.relentless_streaker.descriptionTemplate, {
        year: 2024
      }),
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: 'calculable',
      isTiedLeader: false,
      locale,
      heroStat: {
        value: p.archetypes.relentless_streaker.title,
        unitLabel: formatTemplate(p.archetypes.relentless_streaker.taglineTemplate, {
          longestStreak: 47,
          activeDays: '182'
        }),
        supportingLine: p.archetypes.relentless_streaker.subtitle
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
      eyebrow: p.cardEyebrow,
      title: p.archetypes.dawn_dusk_sentinel.title,
      narrative: formatTemplate(p.archetypes.dawn_dusk_sentinel.descriptionTemplate, {
        year: 2024
      }),
      backgroundHex: '#174B3A',
      motifId: 'celestial_cycles',
      motifSvgMarkup: getNaturalMotifSvg('celestial_cycles'),
      status: 'calculable',
      isTiedLeader: false,
      locale,
      heroStat: {
        value: p.archetypes.dawn_dusk_sentinel.title,
        unitLabel: formatTemplate(p.archetypes.dawn_dusk_sentinel.taglineTemplate, {
          startTime: '05:42',
          endTime: '21:15'
        }),
        supportingLine: p.archetypes.dawn_dusk_sentinel.subtitle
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
      eyebrow: p.cardEyebrow,
      title: p.archetypes.mindful_naturalist.title,
      narrative: formatTemplate(p.archetypes.mindful_naturalist.descriptionTemplate, {
        year: 2024
      }),
      backgroundHex: '#174B3A',
      motifId: 'botanical_seeds',
      motifSvgMarkup: getNaturalMotifSvg('botanical_seeds'),
      status: 'calculable',
      isTiedLeader: false,
      locale,
      heroStat: {
        value: p.archetypes.mindful_naturalist.title,
        unitLabel: formatTemplate(p.archetypes.mindful_naturalist.taglineTemplate, {
          totalSpecies: '156',
          activeDays: '84'
        }),
        supportingLine: p.archetypes.mindful_naturalist.subtitle
      },
      supportingPills: [],
      contextNote: null,
      stepNumber: 20,
      totalSteps: 20
    }
  ];
}

/**
 * Backward-compatible canonical English fixtures for tests.
 */
export const PERSONALITY_PREVIEW_FIXTURES: readonly WrappedStoryCard[] =
  getPersonalityPreviewCards('en');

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
export function renderPersonalityGalleryHtml(locale?: SupportedLocale): string {
  const cards = getPersonalityPreviewCards(locale);
  const isEs = locale === 'es-419';
  const headingTitle = isEs
    ? 'Card 20: Distintivos de Personalidad Pajarera'
    : 'Card 20: Birding Personality Badges';
  const headingDesc = isEs
    ? 'Galería de inspección visual para las 6 variaciones de insignia ilustrada en su diseño canónico 360×640.'
    : 'Visual inspection gallery for all 6 illustrated badge variations in their canonical 360×640 card layout.';
  const backHomeLabel = isEs ? '← Volver al inicio' : '← Return to Home';
  const footerNote = isEs
    ? 'Vista previa aislada de desarrollo · Utiliza la lógica canónica de Card 20 y recursos de producción'
    : 'Isolated development preview · Uses canonical Card 20 rendering logic and production assets';

  const cardsHtml = cards
    .map((card, idx) => {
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
    })
    .join('');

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
              ${headingTitle}
            </h1>
          </div>
          <p class="text-xs text-[#F3F2E9]/70 mt-1 max-w-2xl">
            ${headingDesc}
          </p>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <a
            href="#/"
            id="preview-back-home-btn"
            class="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#FDF5E8]/10 hover:bg-[#FDF5E8]/20 text-[#FDF5E8] text-xs font-semibold border border-[#FDF5E8]/25 transition-colors"
          >
            ${backHomeLabel}
          </a>
        </div>
      </header>

      <!-- Grid of all 6 cards -->
      <div class="w-full max-w-7xl flex flex-col items-center gap-6 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-8 justify-items-center">
        ${cardsHtml}
      </div>

      <footer class="mt-12 text-center text-[11px] text-[#F3F2E9]/50">
        ${footerNote}
      </footer>
    </main>
  `;
}
