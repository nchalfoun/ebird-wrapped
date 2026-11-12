import { APP_CONFIG } from '../../config/constants';
import type { StickerResolution, WrappedStoryCard } from '../../types/story';

export const CANONICAL_CARD_WIDTH_PX = 360;
export const CANONICAL_CARD_HEIGHT_PX = 640;
export const CANONICAL_EXPORT_SCALE = 3; // 360×3 = 1080, 640×3 = 1920 (exact 9:16)
export const CANONICAL_MIN_VIEWER_SCALE = 0.3;
export const CANONICAL_MAX_VIEWER_SCALE = 1.55;

/**
 * Instagram Stories organic safe-zone insets calibrated on the 360×640 logical canvas
 * (multiply by 3 for 1080×1920 PNG export):
 * - top: 80px (240px on 1080×1920) — clears IG progress bar, avatar, @username, and close button
 * - bottom: 106px (318px on 1080×1920) — clears IG reply bar, bottom controls, and in-app floating Share CTA
 * - horizontal: 22px (66px on 1080×1920) — clears lateral tap/swipe margins
 */
export const INSTAGRAM_STORIES_SAFE_ZONE_PX = {
  top: 80,
  bottom: 106,
  horizontal: 22
} as const;

/**
 * Shared canonical story card footer used consistently across prototype and future cards.
 */
export const CANONICAL_STORY_FOOTER = {
  disclaimer: 'eBird Wrapped is an independent project, not affiliated with eBird.',
  url: 'noeliachalfoun.com/ebirdwrapped'
} as const;

export interface CanonicalCardTheme {
  readonly tone: string;
  readonly isLight: boolean;
  readonly cardBgClass: string;
  readonly cardBorderClass: string;
  readonly inkPrimary: string;
  readonly inkSecondary: string;
  readonly inkMuted: string;
  readonly heroInk: string;
  readonly accentInk: string;
  readonly badgeClass: string;
  readonly yearPillClass: string;
  readonly surfaceTileClass: string;
  readonly pillChipClass: string;
  readonly dividerClass: string;
  readonly graphicPrimaryHex: string;
  readonly graphicSecondaryHex: string;
  readonly orbBgClass: string;
  readonly dotColorClass: string;
}

export interface TopThreeGuardrails {
  readonly titleFontPx: number;
  readonly titleLineClamp: number;
  readonly narrativeFontPx: number;
  readonly narrativeLineClamp: number;
  readonly entries: readonly {
    readonly primaryFontPx: number;
    readonly secondaryFontPx: number;
  }[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Computes the uniform proportional scale factor for fitting the canonical
 * 360×640 card inside the available story stage area without altering internal layout.
 */
export function computeCanonicalCardScale(
  availableWidthPx: number,
  availableHeightPx: number,
  maxScale = CANONICAL_MAX_VIEWER_SCALE
): number {
  if (
    !Number.isFinite(availableWidthPx) ||
    !Number.isFinite(availableHeightPx) ||
    availableWidthPx <= 0 ||
    availableHeightPx <= 0
  ) {
    return 1;
  }
  const widthScale = availableWidthPx / CANONICAL_CARD_WIDTH_PX;
  const heightScale = availableHeightPx / CANONICAL_CARD_HEIGHT_PX;
  const rawScale = Math.min(widthScale, heightScale);
  const clamped = Math.max(
    CANONICAL_MIN_VIEWER_SCALE,
    Math.min(maxScale, rawScale)
  );
  return Math.round(clamped * 10000) / 10000;
}

/**
 * Deterministic dynamic-content guardrails for Card 6 (`top_three_frequent`)
 * calibrated specifically for the 360×640 canonical canvas inside Instagram Stories safe zones:
 * - Card title: 20px default, steps down to 18px when >36 chars (long localization), max 3 lines.
 * - Narrative: 11px default, steps down to 10.5px when >95 chars (e.g. 3-way tie), max 4 lines.
 * - Species common name (`primaryLabel`): 13.5px default, steps down to 12px when >22 chars
 *   (or >18 chars alongside a TIED badge), wraps up to 2 lines instead of single-line truncation.
 * - Scientific name (`secondaryLabel`): 10px default, steps down to 9.5px when >26 chars, max 2 lines.
 */
export function getTopThreeContentGuardrails(
  card: WrappedStoryCard
): TopThreeGuardrails {
  const titleFontPx = card.title.length > 36 ? 18 : 20;
  const narrativeFontPx = card.narrative.length > 95 ? 10.5 : 11;

  const entries = (card.rankedList ?? []).map((entry) => {
    const primaryThreshold = entry.isTiedWithPrevious ? 18 : 22;
    const primaryFontPx =
      entry.primaryLabel.length > primaryThreshold ? 12 : 13.5;
    const secondaryFontPx = entry.secondaryLabel.length > 26 ? 9.5 : 10;
    return { primaryFontPx, secondaryFontPx };
  });

  return {
    titleFontPx,
    titleLineClamp: 3,
    narrativeFontPx,
    narrativeLineClamp: 4,
    entries
  };
}

function renderCanonicalBackdropArtwork(theme: CanonicalCardTheme): string {
  const c1 = theme.graphicPrimaryHex;
  const c2 = theme.graphicSecondaryHex;
  return `
    <div class="pointer-events-none absolute inset-0 overflow-clip" aria-hidden="true">
      <div class="absolute -top-[48px] -right-[48px] w-[240px] h-[240px] rounded-full ${theme.orbBgClass}"></div>
      <div class="absolute -bottom-[64px] -left-[48px] w-[208px] h-[208px] rounded-full ${theme.orbBgClass} opacity-75"></div>
      <div class="absolute top-0 right-0 w-[176px] h-[176px] story-pattern-dots ${theme.dotColorClass} opacity-75"></div>
      <div class="absolute inset-0">
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M-30 560C90 430 220 320 400 280" stroke="${c2}" stroke-opacity="0.22" stroke-width="3" stroke-linecap="round"/>
          <path d="M10 600C130 470 250 385 400 355" stroke="${c1}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="6 8" stroke-linecap="round"/>
          <path d="M170 430C215 360 295 315 380 302C340 375 268 430 170 430Z" fill="${c2}" fill-opacity="0.1"/>
        </svg>
      </div>
    </div>
  `;
}

function renderCanonicalSticker(
  sticker: StickerResolution | undefined
): string {
  if (!sticker) {
    return '';
  }
  if (sticker.imageUrl) {
    const rawAsset = (sticker.assetPath || '')
      .replace(/^public\//, '')
      .replace(/^\/+/, '');
    const cdnUrl = rawAsset
      ? `https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/${rawAsset}`
      : '';
    return `
      <div class="w-[88px] h-[88px] -mr-[6px] shrink-0 flex items-center justify-end pointer-events-none select-none">
        <img
          src="${escapeHtml(sticker.imageUrl)}"
          data-raw-src="${escapeHtml(sticker.imageUrl)}"
          ${cdnUrl ? `data-cdn-src="${escapeHtml(cdnUrl)}"` : ''}
          data-die-cut="true"
          crossorigin="anonymous"
          alt="${escapeHtml(sticker.commonName)} (${escapeHtml(sticker.resolvedScientificName)})"
          class="w-full h-full object-contain story-sticker-float"
          loading="eager"
          onerror="if (this.dataset.cdnSrc && !this.dataset.failedOnce) { this.dataset.failedOnce = 'true'; this.src = this.dataset.cdnSrc; } else { this.onerror = null; this.style.display = 'none'; }"
        />
      </div>
    `;
  }
  if (sticker.svgMarkup) {
    return `
      <div class="w-[88px] h-[88px] -mr-[6px] shrink-0 flex items-center justify-end story-sticker-float">
        ${sticker.svgMarkup}
      </div>
    `;
  }
  return '';
}

function getHeaderBirdAssetUrl(filename: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}assets/header-birds/${filename}`;
}

function renderYearWithPerchedBird(year: number): string {
  const yearStr = String(year);
  const digits = Array.from(yearStr);
  const lastIndex = digits.length - 1;
  const birdUrl = getHeaderBirdAssetUrl('bird-perch-6.png');

  const digitSpans = digits
    .map((digit, index) => {
      if (index !== lastIndex) {
        return `<span class="inline-block">${escapeHtml(digit)}</span>`;
      }
      return `
        <span class="relative inline-block">
          <span>${escapeHtml(digit)}</span>
          <img
            src="${escapeHtml(birdUrl)}"
            data-header-bird="true"
            crossorigin="anonymous"
            alt=""
            aria-hidden="true"
            draggable="false"
            loading="eager"
            decoding="sync"
            class="pointer-events-none select-none absolute left-1/2 max-w-none"
            style="bottom: 0.84em; width: 2.05em; height: 2.08em; transform: translateX(-38%);"
          />
        </span>
      `.trim();
    })
    .join('');

  return `
    <span class="sr-only">${escapeHtml(yearStr)}</span>
    <span aria-hidden="true" class="inline-flex items-baseline">${digitSpans}</span>
  `.trim();
}

export function renderCanonicalCardHeader(
  card: WrappedStoryCard,
  theme: CanonicalCardTheme
): string {
  return `
    <header class="relative z-10 flex flex-wrap items-baseline justify-center gap-x-[7px] gap-y-[2px] pb-[6px] border-b ${theme.dividerClass} text-center">
      <span class="text-[17px] leading-[18px] font-extrabold tracking-[-0.02em] whitespace-nowrap ${theme.inkPrimary}">${escapeHtml(APP_CONFIG.appName)}</span>
      <span class="text-[13px] leading-[18px] font-semibold ${theme.inkMuted}" aria-hidden="true">&middot;</span>
      <span
        class="story-year-pill shrink-0 text-[15px] leading-[18px] font-bold tracking-[0.03em] tabular-nums ${theme.inkMuted} whitespace-nowrap"
        aria-label="Selected birding year ${card.targetYear}"
      >
        ${renderYearWithPerchedBird(card.targetYear)}
      </span>
    </header>
  `;
}

/**
 * Renders Card 6 (`top_three_frequent`) inside an immutable 360×640 px canonical canvas
 * with Instagram Stories safe-zone padding (80px top / 106px bottom / 22px sides).
 * Zero viewport breakpoints (`sm:`, `md:`, `lg:`) and zero container-query (`cqi`) units
 * are used anywhere inside the card, guaranteeing identical geometry across MacBook Air,
 * iPad mini, iPhone 15 Pro, and 1080×1920 PNG exports.
 */
export function renderCanonicalTopThreeCard(
  card: WrappedStoryCard,
  theme: CanonicalCardTheme
): string {
  const entries = card.rankedList ?? [];
  const guardrails = getTopThreeContentGuardrails(card);

  return `
    <article
      class="canonical-card-canvas story-card-frame relative flex flex-col justify-between rounded-[24px] ${theme.cardBgClass} border ${theme.cardBorderClass} pt-[80px] pb-[106px] px-[22px] shadow-2xl"
      data-story-card-id="${escapeHtml(card.cardId)}"
      data-story-archetype="${escapeHtml(card.layoutArchetype)}"
      data-story-theme="${escapeHtml(theme.tone)}"
      data-story-year="${card.targetYear}"
      data-canonical-canvas="360x640"
      aria-labelledby="story-card-title"
    >
      ${renderCanonicalBackdropArtwork(theme)}

      ${renderCanonicalCardHeader(card, theme)}

      <div class="relative z-10 flex-1 flex flex-col justify-center min-h-0">
        <div class="my-auto flex flex-col gap-[18px] pt-[6px] pb-[2px]">
          <h2
            id="story-card-title"
            class="canonical-line-clamp font-black tracking-[-0.025em] text-left ${theme.inkPrimary}"
            style="font-size: ${guardrails.titleFontPx}px; line-height: 1.13; -webkit-line-clamp: ${guardrails.titleLineClamp};"
          >
            ${escapeHtml(card.title)}
          </h2>

          <ol class="flex flex-col gap-[12px]" aria-label="Top 3 most frequently encountered species">
            ${entries
              .map((entry, idx) => {
                const entryGuard = guardrails.entries[idx] ?? {
                  primaryFontPx: 13.5,
                  secondaryFontPx: 10
                };
                return `
              <li class="flex items-center justify-between gap-[6px]">
                <div class="flex-1 min-w-0 rounded-[16px] ${theme.surfaceTileClass} px-[12px] py-[7px] text-left flex flex-col gap-[3px]">
                  <div class="flex items-baseline gap-[6px] min-w-0">
                    <span class="text-[13.5px] leading-[16px] font-black shrink-0 ${
                      idx === 0 ? 'text-[#E85A2A]' : 'text-[#438222]'
                    } tabular-nums">#${entry.rank}</span>
                    ${
                      entry.isTiedWithPrevious
                        ? `<span class="shrink-0 text-[8.5px] leading-[11px] uppercase tracking-[0.06em] font-extrabold text-[#D6882B]">Tied</span>`
                        : ''
                    }
                    <p
                      class="canonical-line-clamp min-w-0 font-extrabold ${theme.inkPrimary}"
                      style="font-size: ${entryGuard.primaryFontPx}px; line-height: 1.18; -webkit-line-clamp: 2;"
                    >
                      ${escapeHtml(entry.primaryLabel)}
                    </p>
                  </div>
                  <p
                    class="canonical-line-clamp italic ${theme.inkMuted}"
                    style="font-size: ${entryGuard.secondaryFontPx}px; line-height: 1.2; -webkit-line-clamp: 2;"
                  >
                    ${escapeHtml(entry.secondaryLabel)}
                  </p>
                  <div class="flex flex-wrap items-center gap-[4px] pt-[2px]">
                    <span class="inline-block rounded-full ${theme.pillChipClass} px-[8px] py-[2px] text-[9.5px] leading-[12px] font-bold tabular-nums">
                      ${escapeHtml(entry.metricBadge)}
                    </span>
                    ${
                      entry.subMetricBadge
                        ? `<span class="inline-block rounded-full bg-[#E8B85B]/45 text-[#174B3A] px-[8px] py-[2px] text-[9.5px] leading-[12px] font-extrabold tabular-nums">${escapeHtml(entry.subMetricBadge)}</span>`
                        : ''
                    }
                  </div>
                </div>
                ${renderCanonicalSticker(entry.sticker)}
              </li>
            `;
              })
              .join('')}
          </ol>
        </div>
      </div>

      <footer class="relative z-10 mt-[6px] pt-[6px] border-t ${theme.dividerClass} flex flex-col gap-[2px] text-center">
        <p class="text-[8.5px] leading-[11px] font-medium ${theme.inkMuted}">
          ${escapeHtml(CANONICAL_STORY_FOOTER.disclaimer)}
        </p>
        <p class="text-[9.5px] leading-[12px] font-bold tracking-[0.01em] ${theme.inkSecondary}">
          ${escapeHtml(CANONICAL_STORY_FOOTER.url)}
        </p>
      </footer>
    </article>
  `;
}
