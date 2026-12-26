import { APP_CONFIG } from '../../config/constants';
import { getMessages } from '../../i18n';
import type { StickerResolution, WrappedStoryCard } from '../../types/story';

export const CANONICAL_CARD_WIDTH_PX = 360;
export const CANONICAL_CARD_HEIGHT_PX = 640;
export const CANONICAL_POST_CARD_HEIGHT_PX = 450;
export const CANONICAL_EXPORT_SCALE = 3; // 360×3 = 1080, 640×3 = 1920 (exact 9:16), 450×3 = 1350 (exact 4:5)
export const CANONICAL_MIN_VIEWER_SCALE = 0.3;
export const CANONICAL_MAX_VIEWER_SCALE = 1.55;

export interface RenderStoryCardOptions {
  readonly showAboutCreditsTrigger?: boolean;
  readonly aboutCreditsLabel?: string;
  readonly format?: '9:16' | '4:5';
}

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
    const primaryThreshold = 22;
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
  sticker: StickerResolution | undefined,
  placement: 'left' | 'right' = 'left',
  sizeClass = 'w-[88px] h-[88px]'
): string {
  if (!sticker) {
    return '';
  }
  const alignmentClasses =
    placement === 'right' ? '-mr-[6px] justify-end' : '-ml-[6px] justify-start';
  if (sticker.imageUrl) {
    const rawAsset = (sticker.assetPath || '')
      .replace(/^public\//, '')
      .replace(/^\/+/, '');
    const cdnUrl = rawAsset
      ? `https://raw.githubusercontent.com/alchaincyf/huashu-bird-sticker/main/${rawAsset}`
      : '';
    const mirrorUrl = rawAsset
      ? `https://cdn.jsdelivr.net/gh/alchaincyf/huashu-bird-sticker@main/${rawAsset}`
      : '';
    return `
      <div class="${sizeClass} ${alignmentClasses} shrink-0 flex items-center pointer-events-none select-none">
        <img
          src="${escapeHtml(sticker.imageUrl)}"
          data-raw-src="${escapeHtml(sticker.imageUrl)}"
          ${cdnUrl ? `data-cdn-src="${escapeHtml(cdnUrl)}"` : ''}
          ${mirrorUrl ? `data-mirror-src="${escapeHtml(mirrorUrl)}"` : ''}
          data-asset-path="${escapeHtml(rawAsset)}"
          data-die-cut="true"
          crossorigin="anonymous"
          alt="${escapeHtml(sticker.commonName)} (${escapeHtml(sticker.resolvedScientificName)})"
          class="w-full h-full object-contain story-sticker-float"
          loading="eager"
          onerror="if (this.dataset.mirrorSrc && !this.dataset.failedMirror) { this.dataset.failedMirror = 'true'; this.src = this.dataset.mirrorSrc; } else { this.onerror = null; this.style.display = 'none'; }"
        />
      </div>
    `;
  }
  if (sticker.svgMarkup) {
    return `
      <div class="${sizeClass} ${alignmentClasses} shrink-0 flex items-center story-sticker-float">
        ${sticker.svgMarkup}
      </div>
    `;
  }
  return '';
}

export function renderCanonicalCardHeader(
  card: WrappedStoryCard,
  theme: CanonicalCardTheme
): string {
  const brandColorClass = theme.isLight ? 'text-[#174B3A]' : 'text-[#FDF5E8]';
  const yearColorClass = theme.isLight ? 'text-[#397B58]' : 'text-[#A9C86A]';

  return `
    <header class="relative z-10 flex flex-wrap items-baseline justify-center gap-x-[7px] gap-y-[2px] pb-[6px] border-b ${theme.dividerClass} text-center">
      <span class="text-[20px] leading-[22px] font-extrabold tracking-[-0.02em] whitespace-nowrap ${brandColorClass}">${escapeHtml(APP_CONFIG.appName)}</span>
      <span class="text-[16px] leading-[22px] font-extrabold ${theme.inkMuted}" aria-hidden="true">&middot;</span>
      <span
        class="story-year-pill shrink-0 text-[20px] leading-[22px] font-extrabold tracking-[-0.01em] tabular-nums ${yearColorClass} whitespace-nowrap"
        aria-label="Selected birding year ${card.targetYear}"
      >
        ${card.targetYear}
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
  theme: CanonicalCardTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const canvasAttr = isPost4x5 ? '360x450' : '360x640';
  const postClass = isPost4x5 ? 'is-post-4-5 pt-[24px] pb-[24px]' : 'pt-[80px] pb-[106px]';
  const formatAttr = isPost4x5 ? ' data-canonical-format="4:5"' : '';
  const entries = card.rankedList ?? [];
  const guardrails = getTopThreeContentGuardrails(card);

  const listGapClass = isPost4x5 ? 'gap-[6px]' : 'gap-[12px]';
  const titleGapClass = isPost4x5 ? 'gap-[6px]' : 'gap-[18px]';
  const stickerSize = isPost4x5 ? 'w-[58px] h-[58px]' : 'w-[88px] h-[88px]';
  const cellPyClass = isPost4x5 ? 'py-[3.5px]' : 'py-[7px]';
  const titleFontPx = isPost4x5
    ? Math.min(17, guardrails.titleFontPx - 2)
    : guardrails.titleFontPx;

  return `
    <article
      class="canonical-card-canvas story-card-frame relative flex flex-col justify-between rounded-[24px] ${theme.cardBgClass} border ${theme.cardBorderClass} ${postClass} px-[22px] shadow-2xl"
      data-story-card-id="${escapeHtml(card.cardId)}"
      data-story-archetype="${escapeHtml(card.layoutArchetype)}"
      data-story-theme="${escapeHtml(theme.tone)}"
      data-story-year="${card.targetYear}"
      data-canonical-canvas="${canvasAttr}"${formatAttr}
      aria-labelledby="story-card-title"
    >
      ${renderCanonicalBackdropArtwork(theme)}

      ${renderCanonicalCardHeader(card, theme)}

      <div class="relative z-10 flex-1 flex flex-col justify-center min-h-0">
        <div class="my-auto flex flex-col ${titleGapClass} ${isPost4x5 ? 'py-0' : 'pt-[6px] pb-[2px]'}">
          <h2
            id="story-card-title"
            class="canonical-line-clamp font-black tracking-[-0.025em] text-left ${theme.inkPrimary}"
            style="font-size: ${titleFontPx}px; line-height: 1.12; -webkit-line-clamp: ${guardrails.titleLineClamp};"
          >
            ${escapeHtml(card.title)}
          </h2>

          <ol class="flex flex-col ${listGapClass}" aria-label="Top 3 most frequently encountered species">
            ${entries
              .map((entry, idx) => {
                const entryGuard = guardrails.entries[idx] ?? {
                  primaryFontPx: 13.5,
                  secondaryFontPx: 10
                };
                const primaryPx = isPost4x5
                  ? (entry.primaryLabel.length > 20 ? 11.5 : 12.5)
                  : entryGuard.primaryFontPx;
                const secondaryPx = isPost4x5 ? 9 : entryGuard.secondaryFontPx;
                const isMiddleEntry = idx === 1;
                const stickerMarkup = renderCanonicalSticker(
                  entry.sticker,
                  isMiddleEntry ? 'right' : 'left',
                  stickerSize
                );
                const infoCellMarkup = `
                <div class="flex-1 min-w-0 ${isPost4x5 ? 'rounded-[14px]' : 'rounded-[16px]'} ${theme.surfaceTileClass} ${isPost4x5 ? 'px-[10px]' : 'px-[12px]'} ${cellPyClass} text-left flex flex-col ${isPost4x5 ? 'gap-[2px]' : 'gap-[3px]'}">
                  <div class="flex items-baseline gap-[5px] min-w-0">
                    <span class="${isPost4x5 ? 'text-[12px] leading-[14px]' : 'text-[13.5px] leading-[16px]'} font-black shrink-0 ${
                      idx === 0 ? 'text-[#E85A2A]' : 'text-[#438222]'
                    } tabular-nums">#${idx + 1}</span>
                    <p
                      class="canonical-line-clamp min-w-0 font-extrabold ${theme.inkPrimary}"
                      style="font-size: ${primaryPx}px; line-height: 1.15; -webkit-line-clamp: 2;"
                    >
                      ${escapeHtml(entry.primaryLabel)}
                    </p>
                  </div>
                  <p
                    class="canonical-line-clamp italic ${theme.inkMuted}"
                    style="font-size: ${secondaryPx}px; line-height: 1.15; -webkit-line-clamp: 1;"
                  >
                    ${escapeHtml(entry.secondaryLabel)}
                  </p>
                  <div class="flex flex-wrap items-center gap-[4px] ${isPost4x5 ? 'pt-[1px]' : 'pt-[2px]'}">
                    <span class="inline-block rounded-full ${theme.pillChipClass} ${isPost4x5 ? 'px-[6px] py-[1.5px] text-[8.5px] leading-[11px]' : 'px-[8px] py-[2px] text-[9.5px] leading-[12px]'} font-bold tabular-nums">
                      ${escapeHtml(entry.metricBadge)}
                    </span>
                    ${
                      entry.subMetricBadge
                        ? `<span class="inline-block rounded-full bg-[#E8B85B]/45 text-[#174B3A] ${isPost4x5 ? 'px-[6px] py-[1.5px] text-[8.5px] leading-[11px]' : 'px-[8px] py-[2px] text-[9.5px] leading-[12px]'} font-extrabold tabular-nums">${escapeHtml(entry.subMetricBadge)}</span>`
                        : ''
                    }
                  </div>
                </div>`;
                return `
              <li class="flex items-center justify-between gap-[6px]">
                ${isMiddleEntry ? `${infoCellMarkup}${stickerMarkup}` : `${stickerMarkup}${infoCellMarkup}`}
              </li>
            `;
              })
              .join('')}
          </ol>
        </div>
      </div>

      <footer class="relative z-10 ${isPost4x5 ? 'mt-[4px] pt-[4px]' : 'mt-[6px] pt-[6px]'} border-t ${theme.dividerClass} flex flex-col gap-[2px] text-center">
        <p class="text-[8.5px] leading-[11px] font-medium ${theme.inkMuted}">
          ${escapeHtml(getMessages(card.locale).cardFooter.disclaimer)}
        </p>
        <p class="text-[9.5px] leading-[12px] font-bold tracking-[0.01em] ${theme.inkSecondary}">
          ${escapeHtml(getMessages(card.locale).cardFooter.websiteUrl)}
        </p>
      </footer>
    </article>
  `;
}
