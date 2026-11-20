import type {
  BirdingPersonalityId,
  EcologicalStandoutItem,
  EcologicalStandoutSpecies,
  StickerResolution,
  StorySpotlightNode,
  WrappedStoryCard
} from '../../types/story';
import { getMessages, type SupportedLocale } from '../../i18n';
import {
  renderCanonicalCardHeader,
  type CanonicalCardTheme,
  type RenderStoryCardOptions
} from './canonicalTopThreePrototype';
import { renderWorldMapSvg } from './worldMapSvg';

export type { RenderStoryCardOptions };

export interface CanonicalDeckTheme extends CanonicalCardTheme {
  readonly metricChipClass: string;
  readonly useStripes?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderCanonicalBackdrop(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme
): string {
  const c1 = theme.graphicPrimaryHex;
  const c2 = theme.graphicSecondaryHex;
  const patternClass = theme.useStripes
    ? 'story-pattern-stripes'
    : 'story-pattern-dots';

  let motifLayerSvg = '';
  switch (card.motifId) {
    case 'feather_wing':
      motifLayerSvg = `
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M-30 560C90 430 220 320 400 280" stroke="${c2}" stroke-opacity="0.22" stroke-width="3" stroke-linecap="round"/>
          <path d="M10 600C130 470 250 385 400 355" stroke="${c1}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="6 8" stroke-linecap="round"/>
          <path d="M170 430C215 360 295 315 380 302C340 375 268 430 170 430Z" fill="${c2}" fill-opacity="0.1"/>
        </svg>
      `;
      break;
    case 'topographic_lines':
      motifLayerSvg = `
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M-20 480C60 440 120 500 205 450C285 405 320 445 390 410" stroke="${c1}" stroke-opacity="0.18" stroke-width="2"/>
          <path d="M-20 520C70 480 135 540 220 490C300 445 330 485 390 450" stroke="${c2}" stroke-opacity="0.2" stroke-width="1.8"/>
          <path d="M-20 560C80 520 145 575 235 530C310 492 338 525 390 495" stroke="${c1}" stroke-opacity="0.16" stroke-width="1.5"/>
          <path d="M240 110C295 85 340 120 385 95" stroke="${c2}" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="5 6"/>
        </svg>
      `;
      break;
    case 'celestial_cycles':
      motifLayerSvg = `
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <circle cx="290" cy="140" r="88" stroke="${c2}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="5 7"/>
          <circle cx="290" cy="140" r="126" stroke="${c1}" stroke-opacity="0.16" stroke-width="1.5"/>
          <path d="M-20 540C95 450 265 450 380 540" stroke="${c2}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="4 6"/>
        </svg>
      `;
      break;
    case 'footprints_sprouts':
      motifLayerSvg = `
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M36 560C115 470 190 410 330 330" stroke="${c1}" stroke-opacity="0.18" stroke-width="2.2" stroke-dasharray="3 9" stroke-linecap="round"/>
          <circle cx="96" cy="500" r="5" fill="${c2}" fill-opacity="0.28"/>
          <circle cx="176" cy="434" r="5" fill="${c2}" fill-opacity="0.28"/>
          <circle cx="256" cy="376" r="5" fill="${c2}" fill-opacity="0.28"/>
          <path d="M298 610V515M298 560C272 552 260 532 272 515C288 518 298 538 298 560ZM298 542C324 534 336 514 324 497C308 500 298 520 298 542Z" fill="${c1}" fill-opacity="0.12"/>
        </svg>
      `;
      break;
    case 'leaves_branch':
      motifLayerSvg = `
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M-15 580C90 500 215 460 375 390" stroke="${c1}" stroke-opacity="0.18" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M120 515C110 472 142 442 182 452C170 492 146 510 120 515Z" fill="${c1}" fill-opacity="0.14"/>
          <path d="M235 462C225 418 258 390 296 400C284 438 260 456 235 462Z" fill="${c2}" fill-opacity="0.16"/>
        </svg>
      `;
      break;
    case 'botanical_seeds':
    default:
      motifLayerSvg = `
        <svg viewBox="0 0 360 640" class="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <circle cx="310" cy="520" r="95" stroke="${c1}" stroke-opacity="0.14" stroke-width="2"/>
          <circle cx="310" cy="520" r="62" stroke="${c2}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="4 6"/>
          <path d="M18 590C95 515 170 478 260 462" stroke="${c1}" stroke-opacity="0.2" stroke-width="2" stroke-linecap="round"/>
          <circle cx="264" cy="462" r="7" fill="${c2}" fill-opacity="0.24"/>
        </svg>
      `;
      break;
  }

  return `
    <div class="pointer-events-none absolute inset-0 overflow-clip" aria-hidden="true">
      <div class="absolute -top-[48px] -right-[48px] w-[240px] h-[240px] rounded-full ${theme.orbBgClass}"></div>
      <div class="absolute -bottom-[64px] -left-[48px] w-[208px] h-[208px] rounded-full ${theme.orbBgClass} opacity-75"></div>
      <div class="absolute top-0 right-0 w-[176px] h-[176px] ${patternClass} ${theme.dotColorClass} opacity-75"></div>
      <div class="absolute inset-0">${motifLayerSvg}</div>
    </div>
  `;
}

function renderCanonicalHeader(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme
): string {
  return renderCanonicalCardHeader(card, theme);
}

function renderCanonicalFooter(
  theme: CanonicalDeckTheme,
  locale?: SupportedLocale
): string {
  const footerMsg = getMessages(locale).cardFooter;
  return `
    <footer class="relative z-10 mt-[6px] pt-[6px] border-t ${theme.dividerClass} flex flex-col gap-[2px] text-center">
      <p class="text-[8.5px] leading-[11px] font-medium ${theme.inkMuted}">
        ${escapeHtml(footerMsg.disclaimer)}
      </p>
      <p class="text-[9.5px] leading-[12px] font-bold tracking-[0.01em] ${theme.inkSecondary}">
        ${escapeHtml(footerMsg.websiteUrl)}
      </p>
    </footer>
  `;
}

function renderMicroCaveatLine(
  note: string | null | undefined,
  theme: CanonicalDeckTheme
): string {
  if (!note) {
    return '';
  }
  return `
    <p class="relative z-10 pt-[4px] text-center text-[8.5px] leading-[11px] font-medium ${theme.inkMuted}">
      ${escapeHtml(note)}
    </p>
  `;
}

function renderCanonicalShell(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  bodyHtml: string,
  microCaveat?: string | null,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const canvasAttr = isPost4x5 ? '360x450' : '360x640';
  const postClass = isPost4x5 ? 'is-post-4-5 pt-[24px] pb-[24px]' : 'pt-[80px] pb-[106px]';
  const formatAttr = isPost4x5 ? ' data-canonical-format="4:5"' : '';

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
      ${renderCanonicalBackdrop(card, theme)}
      ${renderCanonicalHeader(card, theme)}

      <div class="relative z-10 flex-1 flex flex-col justify-center min-h-0">
        ${bodyHtml}
      </div>

      ${renderMicroCaveatLine(microCaveat, theme)}
      ${renderCanonicalFooter(theme, card.locale)}
    </article>
  `;
}

function renderCanonicalSticker(
  sticker: StickerResolution | undefined,
  sizeClass = 'w-[88px] h-[88px]',
  justifyClass = 'justify-end -mr-[6px]'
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
    const mirrorUrl = rawAsset
      ? `https://cdn.jsdelivr.net/gh/alchaincyf/huashu-bird-sticker@main/${rawAsset}`
      : '';
    return `
      <div class="${sizeClass} ${justifyClass} shrink-0 flex items-center pointer-events-none select-none">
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
          onerror="if (this.dataset.mirrorSrc && !this.dataset.failedMirror) { this.dataset.failedMirror = 'true'; this.src = this.dataset.mirrorSrc; } else { this.onerror = null; if (this.parentElement) this.parentElement.style.display = 'none'; else this.style.display = 'none'; }"
        />
      </div>
    `;
  }
  if (sticker.svgMarkup) {
    return `
      <div class="${sizeClass} ${justifyClass} shrink-0 flex items-center story-sticker-float">
        ${sticker.svgMarkup}
      </div>
    `;
  }
  return '';
}

function renderTitle(
  title: string,
  theme: CanonicalDeckTheme,
  fontPx = 21,
  alignClass = 'text-left'
): string {
  const adjustedPx = title.length > 34 ? Math.max(18, fontPx - 2) : fontPx;
  return `
    <h2
      id="story-card-title"
      class="canonical-line-clamp font-black tracking-[-0.025em] ${alignClass} ${theme.inkPrimary}"
      style="font-size: ${adjustedPx}px; line-height: 1.12; -webkit-line-clamp: 3;"
    >
      ${escapeHtml(title)}
    </h2>
  `;
}

function renderSpotlightCard(
  node: StorySpotlightNode,
  theme: CanonicalDeckTheme,
  opts?: {
    stickerSizeClass?: string;
    compact?: boolean;
    fallbackSticker?: StickerResolution;
    metricPillClass?: string;
    fullWidthBadge?: boolean;
    hideBadge?: boolean;
    hideMetricPill?: boolean;
  }
): string {
  const effectiveSticker = node.sticker ?? opts?.fallbackSticker;
  const stickerHtml = effectiveSticker
    ? renderCanonicalSticker(
        effectiveSticker,
        opts?.stickerSizeClass ?? 'w-[84px] h-[84px]'
      )
    : '';
  const padClass = opts?.compact
    ? 'px-[12px] py-[8px]'
    : opts?.hideBadge && opts?.hideMetricPill
      ? 'px-[16px] py-[16px]'
      : opts?.hideBadge
        ? 'px-[14px] py-[13px]'
        : 'px-[12px] py-[10px]';
  const titlePx = node.title.length > 26 ? 13 : 14;

  const badgeHtml =
    node.badge && !opts?.hideBadge
      ? `<p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(node.badge)}
        </p>`
      : '';

  if (stickerHtml) {
    return `
      <div class="flex items-center justify-between gap-[6px]">
        <div class="flex-1 min-w-0 rounded-[16px] ${theme.surfaceTileClass} ${padClass} text-left flex flex-col justify-center gap-[3px]">
          ${badgeHtml}
          <p
            class="canonical-line-clamp font-extrabold ${theme.inkPrimary}"
            style="font-size: ${titlePx}px; line-height: 1.18; -webkit-line-clamp: 2;"
          >
            ${escapeHtml(node.title)}
          </p>
          ${
            node.subtitle
              ? `<p class="canonical-line-clamp text-[10px] italic ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 2;">${escapeHtml(node.subtitle)}</p>`
              : ''
          }
          ${
            node.locationLine
              ? `<p class="canonical-line-clamp text-[9.5px] font-semibold ${theme.inkSecondary}" style="line-height: 1.22; -webkit-line-clamp: 2;">${escapeHtml(node.locationLine)}</p>`
              : ''
          }
          ${
            node.metricValue && !opts?.hideMetricPill
              ? `<div class="pt-[2px]">
                  <span class="inline-flex items-baseline gap-[5px] rounded-full ${theme.metricChipClass} px-[9px] py-[2px]">
                    <span class="text-[11px] leading-[14px] font-black tabular-nums">${escapeHtml(node.metricValue)}</span>
                    ${
                      node.metricLabel
                        ? `<span class="text-[8.5px] leading-[11px] uppercase tracking-[0.05em] font-bold opacity-85">${escapeHtml(node.metricLabel)}</span>`
                        : ''
                    }
                  </span>
                </div>`
              : ''
          }
        </div>
        ${stickerHtml}
      </div>
    `;
  }

  if (opts?.fullWidthBadge) {
    return `
      <div class="rounded-[16px] ${theme.surfaceTileClass} ${padClass} flex flex-col gap-[3px]">
        ${badgeHtml}
        <div class="flex items-center justify-between gap-[8px]">
          <div class="min-w-0 flex-1 flex flex-col gap-[2px] text-left">
            <p
              class="canonical-line-clamp font-extrabold ${theme.inkPrimary}"
              style="font-size: ${titlePx}px; line-height: 1.18; -webkit-line-clamp: 2;"
            >
              ${escapeHtml(node.title)}
            </p>
            ${
              node.subtitle
                ? `<p class="canonical-line-clamp text-[10px] italic ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 2;">${escapeHtml(node.subtitle)}</p>`
                : ''
            }
            ${
              node.locationLine
                ? `<p class="canonical-line-clamp text-[9.5px] font-semibold ${theme.inkSecondary}" style="line-height: 1.22; -webkit-line-clamp: 2;">${escapeHtml(node.locationLine)}</p>`
                : ''
            }
          </div>
          ${
            node.metricValue
              ? `<div class="shrink-0 ${opts?.metricPillClass ?? 'text-right'} rounded-[12px] ${theme.metricChipClass} px-[10px] py-[5px]">
                  <p class="text-[12px] leading-[15px] font-black tabular-nums">
                    ${escapeHtml(node.metricValue)}
                  </p>
                  ${
                    node.metricLabel
                      ? `<p class="text-[8.5px] leading-[11px] uppercase tracking-[0.05em] font-bold opacity-85">${escapeHtml(node.metricLabel)}</p>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  return `
    <div class="rounded-[16px] ${theme.surfaceTileClass} ${padClass} flex items-center justify-between gap-[8px]">
      <div class="min-w-0 flex-1 flex flex-col gap-[2px] text-left">
        ${badgeHtml}
        <p
          class="canonical-line-clamp font-extrabold ${theme.inkPrimary}"
          style="font-size: ${titlePx}px; line-height: 1.18; -webkit-line-clamp: 2;"
        >
          ${escapeHtml(node.title)}
        </p>
        ${
          node.subtitle
            ? `<p class="canonical-line-clamp text-[10px] italic ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 2;">${escapeHtml(node.subtitle)}</p>`
            : ''
        }
        ${
          node.locationLine
            ? `<p class="canonical-line-clamp text-[9.5px] font-semibold ${theme.inkSecondary}" style="line-height: 1.22; -webkit-line-clamp: 2;">${escapeHtml(node.locationLine)}</p>`
            : ''
        }
      </div>
      ${
        node.metricValue
          ? `<div class="shrink-0 ${opts?.metricPillClass ?? 'text-right'} rounded-[12px] ${theme.metricChipClass} px-[10px] py-[5px]">
              <p class="text-[12px] leading-[15px] font-black tabular-nums">
                ${escapeHtml(node.metricValue)}
              </p>
              ${
                node.metricLabel
                  ? `<p class="text-[8.5px] leading-[11px] uppercase tracking-[0.05em] font-bold opacity-85">${escapeHtml(node.metricLabel)}</p>`
                  : ''
              }
            </div>`
          : ''
      }
    </div>
  `;
}

// =============================================================================
// Card 1 — Time Well Spent Outside (time_well_spent)
// =============================================================================
function renderTimeWellSpent(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const [leftPart, rightPart] = card.heroStat.value.split(' / ');
  const activeSpanMatchEn = card.narrative.match(/active from ([^.]+)\./i);
  const activeSpanMatchEs = card.narrative.match(/con actividad de ([^.]+)\./i);
  const activePillText =
    card.heroStat.supportingLine?.trim() ||
    (activeSpanMatchEn?.[1]
      ? `Active ${activeSpanMatchEn[1].trim()}`
      : activeSpanMatchEs?.[1]
        ? `Actividad de ${activeSpanMatchEs[1].trim()}`
        : '');

  const body = `
    <div class="my-auto flex flex-col gap-[16px] py-[4px] text-left">
      <div class="flex flex-col gap-[6px]">
        ${renderTitle(card.title, theme, 22)}
        ${
          activePillText
            ? `<p class="inline-block self-start rounded-full ${theme.pillChipClass} px-[10px] py-[3px] text-[10.5px] leading-[13px] font-bold">${escapeHtml(activePillText)}</p>`
            : ''
        }
      </div>

      <div class="flex flex-col gap-[4px]">
        <div class="flex items-baseline gap-[6px]">
          <span class="font-black text-[#F5B718] tabular-nums tracking-[-0.04em]" style="font-size: 52px; line-height: 0.94;">
            ${escapeHtml(leftPart ?? card.heroStat.value)}
          </span>
          ${
            rightPart
              ? `<span class="text-[22px] leading-[24px] font-extrabold text-[#A9C86A]/90 tabular-nums">/ ${escapeHtml(rightPart)}</span>`
              : ''
          }
        </div>
        <p class="text-[11px] leading-[15px] font-extrabold uppercase tracking-[0.08em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
      </div>

      <div class="grid grid-cols-3 gap-[6px] pt-[4px]">
        ${card.supportingPills
          .map(
            (pill) => `
          <div class="rounded-[12px] ${theme.surfaceTileClass} px-[9px] py-[8px] flex flex-col justify-between gap-[3px]">
            <p class="text-[8.5px] leading-[11px] font-bold uppercase tracking-[0.05em] ${theme.accentInk}">
              ${escapeHtml(pill.label)}
            </p>
            <p class="text-[15px] leading-[18px] font-black ${theme.inkPrimary} tabular-nums">
              ${escapeHtml(pill.value)}
            </p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  return renderCanonicalShell(card, theme, body, card.contextNote, options);
}

// =============================================================================
// Card 2 — Unbroken Momentum (unbroken_momentum)
// =============================================================================
function renderUnbrokenMomentum(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const body = `
    <div class="my-auto flex flex-col gap-[18px] py-[8px] text-left">
      ${renderTitle(card.title, theme, 22)}

      <div class="rounded-[20px] ${theme.surfaceTileClass} px-[16px] py-[20px] flex flex-col gap-[8px]">
        <p class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: 52px; line-height: 0.96;">
          ${escapeHtml(card.heroStat.value)}
        </p>
        <p class="text-[11px] leading-[15px] font-extrabold uppercase tracking-[0.08em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
        ${
          card.heroStat.supportingLine
            ? `<div class="pt-[4px]">
                <span class="inline-block rounded-full ${theme.metricChipClass} px-[12px] py-[4px] text-[11.5px] leading-[14px] font-black">
                  ${escapeHtml(card.heroStat.supportingLine)}
                </span>
              </div>`
            : ''
        }
      </div>
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 3 — Hours & Trails (hours_and_trails)
// =============================================================================
function renderHoursAndTrails(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const heroSection = card.secondaryHeroStat
    ? `
      <div class="grid grid-cols-2 gap-[8px]">
        <div class="rounded-[16px] bg-[#174B3A] text-[#FDF5E8] px-[12px] py-[11px] text-left shadow-sm">
          <p class="text-[24px] leading-[26px] font-black tracking-[-0.025em] text-[#F5B718] tabular-nums">
            ${escapeHtml(card.heroStat.value)}
          </p>
          <p class="mt-[5px] text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.06em] text-[#FDF5E8]/90">
            ${escapeHtml(card.heroStat.unitLabel)}
          </p>
        </div>
        <div class="rounded-[16px] bg-[#FDF5E8] text-[#174B3A] px-[12px] py-[11px] text-left shadow-sm">
          <p class="text-[24px] leading-[26px] font-black tracking-[-0.025em] text-[#174B3A] tabular-nums">
            ${escapeHtml(card.secondaryHeroStat.value)}
          </p>
          <p class="mt-[5px] text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.06em] text-[#438222]">
            ${escapeHtml(card.secondaryHeroStat.unitLabel)}
          </p>
        </div>
      </div>
    `
    : `
      <div class="rounded-[16px] ${theme.surfaceTileClass} px-[14px] py-[12px] flex items-baseline justify-between gap-[10px]">
        <p class="text-[10.5px] leading-[14px] font-bold uppercase tracking-[0.06em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
        <p class="text-[34px] leading-[36px] font-black ${theme.heroInk} tabular-nums shrink-0">
          ${escapeHtml(card.heroStat.value)}
        </p>
      </div>
    `;

  const spotlightsHtml = (card.spotlightPair ?? [])
    .map((node) =>
      renderSpotlightCard(node, theme, {
        compact: true,
        fullWidthBadge: true,
        metricPillClass: 'w-[120px] flex flex-col items-center justify-center text-center'
      })
    )
    .join('');

  const body = `
    <div class="my-auto flex flex-col gap-[12px] py-[2px] text-left">
      ${renderTitle(card.title, theme, 21)}
      ${heroSection}
      ${
        spotlightsHtml
          ? `<div class="flex flex-col gap-[8px]">${spotlightsHtml}</div>`
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, card.contextNote, options);
}

// =============================================================================
// Card 1 — Your Year in Feathers (your_year_in_feathers)
// =============================================================================
function renderFeathersCompactStatCell(
  label: string,
  value: string,
  theme: CanonicalDeckTheme
): string {
  return `
    <div class="rounded-[14px] ${theme.surfaceTileClass} px-[6px] py-[8px] flex flex-col items-center justify-start gap-[4px] text-center min-w-0">
      <p class="text-[8px] leading-[10px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}">
        ${escapeHtml(label)}
      </p>
      <div class="flex-1 flex items-center justify-center">
        <p
          class="font-black ${theme.heroInk} tabular-nums tracking-[-0.03em]"
          style="font-size: 26px; line-height: 1;"
        >
          ${escapeHtml(value)}
        </p>
      </div>
    </div>
  `;
}

function renderFeathersEndpointCell(
  node: StorySpotlightNode | undefined,
  theme: CanonicalDeckTheme,
  opts?: { stickerFirst?: boolean }
): string {
  if (!node) return '';
  const stickerHtml = node.sticker
    ? renderCanonicalSticker(node.sticker, 'w-[50px] h-[50px]', 'justify-center')
    : '';
  const speciesFontPx = node.title.length > 26 ? 10.5 : 11.5;
  const scientificName =
    node.subtitle ?? node.sticker?.resolvedScientificName ?? '';
  const textBlockHtml = `
    <div class="flex-1 min-w-0 flex flex-col items-center text-center">
      <p
        class="canonical-line-clamp font-bold ${theme.inkSecondary} text-center"
        style="font-size: ${speciesFontPx}px; line-height: 1.18; -webkit-line-clamp: 2;"
      >
        ${escapeHtml(node.title)}
      </p>
      ${
        scientificName
          ? `<p class="text-[8px] leading-[10px] italic font-medium ${theme.inkMuted} text-center break-words mt-[1px]">
              ${escapeHtml(scientificName)}
            </p>`
          : ''
      }
    </div>
  `;

  return `
    <div
      class="rounded-[14px] ${theme.surfaceTileClass} px-[8px] py-[7px] flex flex-col items-center justify-start gap-[3px] text-center min-w-0"
    >
      <div class="w-full flex flex-col items-center text-center">
        <p class="text-[8px] leading-[10px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(node.badge)}
        </p>
        <p class="text-[14px] leading-[17px] font-black tracking-[-0.02em] ${theme.inkPrimary} tabular-nums whitespace-nowrap mt-[2px]">
          ${escapeHtml(node.metricValue)}
        </p>
      </div>
      <div class="w-full flex-1 flex items-center justify-center gap-[6px] min-w-0">
        ${opts?.stickerFirst ? `${stickerHtml}${textBlockHtml}` : `${textBlockHtml}${stickerHtml}`}
      </div>
    </div>
  `;
}

function renderYourYearInFeathers(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const firstNode = card.spotlightPair?.[0];
  const centerNode = card.spotlightPair?.[1];
  const lastNode = card.spotlightPair?.[2];
  const activeDaysPill = card.supportingPills[0];
  const dailyAvgPill = card.supportingPills[1];
  const lifersPill = card.supportingPills[2];

  const centerStickerHtml = centerNode?.sticker
    ? renderCanonicalSticker(
        centerNode.sticker,
        'w-[74px] h-[74px]',
        'justify-center'
      )
    : '';
  const centerCountValue = centerNode?.metricValue ?? '0';
  const centerCountPx = centerCountValue.length > 6 ? 27 : 31;
  const rawMetricDigits = centerCountValue.replace(/\D/g, '');
  const hasCountedIndividuals =
    rawMetricDigits.length > 0 && parseInt(rawMetricDigits, 10) > 0;
  const centerSpeciesName = centerNode?.title ?? '';
  const centerSpeciesPx =
    centerSpeciesName.length > 24
      ? 13.5
      : centerSpeciesName.length > 14
        ? 14
        : 15;
  const centerScientificName =
    centerNode?.subtitle ?? centerNode?.sticker?.resolvedScientificName ?? '';

  const body = `
    <div class="my-auto w-full flex flex-col gap-[14px] py-[4px] text-left">
      <div style="text-wrap: balance;">
        ${renderTitle(card.title, theme, 20, 'text-left')}
      </div>

      <div class="flex flex-col gap-[7px]">
        <!-- Row 1 — Activity: The Beginning (wide), Active Days (narrow), Lifers (narrow) -->
        <div
          data-feathers-row="1"
          class="grid grid-cols-[1.75fr_1fr_1fr] gap-[6px] items-stretch"
        >
          ${renderFeathersEndpointCell(firstNode, theme, { stickerFirst: true })}
          ${renderFeathersCompactStatCell(
            activeDaysPill?.label ?? 'Active Days',
            activeDaysPill?.value ?? '0',
            theme
          )}
          ${renderFeathersCompactStatCell(
            lifersPill?.label ?? 'Lifers',
            lifersPill?.value ?? '0',
            theme
          )}
        </div>

        <!-- Row 2 — Main highlight: Most Seen (3-zone horizontal composition) -->
        ${
          centerNode
            ? `<div
                data-feathers-row="2"
                class="rounded-[16px] bg-[#E8B85B]/20 border border-[#C86A22]/25 px-[10px] py-[9px] grid ${
                  centerStickerHtml
                    ? 'grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)]'
                    : 'grid-cols-[minmax(0,1fr)_auto]'
                } items-center gap-[4px]"
              >
                <div class="self-stretch min-w-0 flex flex-col items-start justify-start text-left">
                  <p class="text-[8.5px] leading-[10px] font-extrabold uppercase tracking-[0.08em] text-[#9A4B12]">
                    ${escapeHtml(centerNode.badge)}
                  </p>
                  <div class="flex-1 flex flex-col items-start justify-center min-w-0 w-full">
                    <p
                      class="canonical-line-clamp font-extrabold tracking-[-0.025em] ${theme.inkPrimary}"
                      style="font-size: ${centerSpeciesPx}px; line-height: 1.18; -webkit-line-clamp: 2;"
                    >
                      ${escapeHtml(centerSpeciesName)}
                    </p>
                    ${
                      centerScientificName
                        ? `<p class="text-[10.5px] leading-[12.5px] italic font-medium ${theme.inkMuted} break-words mt-[1px]">
                            ${escapeHtml(centerScientificName)}
                          </p>`
                        : ''
                    }
                  </div>
                </div>
                ${centerStickerHtml}
                <div class="min-w-0 flex flex-col items-end justify-center text-right">
                  ${
                    hasCountedIndividuals
                      ? `<span
                          class="font-black ${theme.heroInk} tabular-nums tracking-[-0.035em]"
                          style="font-size: ${centerCountPx}px; line-height: 0.96;"
                        >
                          ${escapeHtml(centerCountValue)}
                        </span>
                        <span class="text-[12px] leading-[14px] font-bold ${theme.inkMuted} mt-[2px]">
                          ${escapeHtml(getMessages(card.locale).storyCards.your_year_in_feathers.individualsUnitLabel)}
                        </span>`
                      : `<span
                          class="font-bold ${theme.inkSecondary} text-right text-[11px] leading-[13.5px] tracking-[-0.01em]"
                          style="max-width: 110px;"
                        >
                          ${escapeHtml(getMessages(card.locale).storyCards.your_year_in_feathers.noIndividualsCounted)}
                        </span>`
                  }
                </div>
              </div>`
            : ''
        }

        <!-- Row 3 — Diversity: Distinct Species (narrow), Species / Active Day (narrow), The Final Chapter (wide) -->
        <div
          data-feathers-row="3"
          class="grid grid-cols-[1fr_1fr_1.75fr] gap-[6px] items-stretch"
        >
          ${renderFeathersCompactStatCell(
            card.heroStat.unitLabel,
            card.heroStat.value,
            theme
          )}
          ${renderFeathersCompactStatCell(
            dailyAvgPill?.label ?? 'Species / Active Day',
            dailyAvgPill?.value ?? '0.00',
            theme
          )}
          ${renderFeathersEndpointCell(lastNode, theme)}
        </div>
      </div>
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 5 — Every Bird Counted (every_bird_counted)
// =============================================================================
function renderEveryBirdCounted(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const topSpeciesNode = card.spotlightPair?.[0];
  const heroDigitsLen = card.heroStat.value.length;
  const heroPx = heroDigitsLen > 7 ? 46 : 54;

  const speciesSection = topSpeciesNode
    ? renderSpotlightCard(topSpeciesNode, theme, {
        stickerSizeClass: 'w-[128px] h-[128px]',
        fallbackSticker: card.sticker,
        hideBadge: true,
        hideMetricPill: true
      })
    : card.sticker
      ? `<div class="flex justify-end">${renderCanonicalSticker(card.sticker, 'w-[132px] h-[132px]')}</div>`
      : '';

  const body = `
    <div class="my-auto flex flex-col gap-[20px] py-[8px] text-left">
      ${renderTitle(card.title, theme, 21)}

      <div class="flex flex-col gap-[4px]">
        <p class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: ${heroPx}px; line-height: 0.92;">
          ${escapeHtml(card.heroStat.value)}
        </p>
        <p class="text-[11px] leading-[15px] font-extrabold uppercase tracking-[0.08em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
      </div>

      ${speciesSection}
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 7 — Biggest Flock (biggest_flock)
// =============================================================================
function parseFlockSpeciesLabel(unitLabel: string): {
  commonLine: string;
  scientificLine: string;
} {
  const segments = unitLabel
    .split(' · ')
    .map((s) => s.trim())
    .filter(Boolean);
  const commons: string[] = [];
  const scientifics: string[] = [];

  for (const seg of segments) {
    const match = seg.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (match) {
      commons.push(match[1]!.trim());
      scientifics.push(match[2]!.trim());
    } else {
      commons.push(seg);
    }
  }

  return {
    commonLine: commons.join(' · ') || unitLabel,
    scientificLine: scientifics.join(' · ')
  };
}

function renderBiggestFlock(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const { commonLine, scientificLine } = parseFlockSpeciesLabel(
    card.heroStat.unitLabel
  );
  const countLen = card.heroStat.value.length;
  const countPx = countLen > 5 ? 46 : 56;
  const commonPx = commonLine.length > 26 ? 13 : 15;
  const unitText =
    getMessages(card.locale).storyCards.biggest_flock.unitLabelIndividuals;

  const body = `
    <div class="my-auto flex flex-col gap-[14px] py-[4px] text-left">
      <div class="flex flex-col gap-[3px]">
        <p class="text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.09em] ${theme.accentInk}">
          ${escapeHtml(card.eyebrow)}
        </p>
        ${renderTitle(card.title, theme, 22)}
      </div>

      <div class="flex items-center justify-between gap-[8px]">
        <div class="min-w-0 flex-1 flex flex-col gap-[4px]">
          <div class="flex items-baseline gap-x-[6px] gap-y-[2px] flex-wrap">
            <span class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: ${countPx}px; line-height: 0.9;">
              ${escapeHtml(card.heroStat.value)}
            </span>
            <span class="text-[13px] leading-[17px] font-bold ${theme.accentInk} lowercase">
              ${escapeHtml(unitText)}
            </span>
          </div>
          <p
            class="canonical-line-clamp font-extrabold ${theme.inkPrimary} pt-[3px]"
            style="font-size: ${commonPx}px; line-height: 1.18; -webkit-line-clamp: 3;"
          >
            ${escapeHtml(commonLine)}
          </p>
          ${
            scientificLine
              ? `<p class="canonical-line-clamp text-[10.5px] italic ${theme.inkMuted}" style="line-height: 1.22; -webkit-line-clamp: 2;">
                  ${escapeHtml(scientificLine)}
                </p>`
              : ''
          }
        </div>
        ${renderCanonicalSticker(card.sticker, 'w-[138px] h-[138px]')}
      </div>

      ${
        card.heroStat.supportingLine
          ? `<div class="rounded-[14px] ${theme.surfaceTileClass} px-[12px] py-[9px]">
              <p class="canonical-line-clamp text-[11px] font-bold ${theme.inkSecondary}" style="line-height: 1.3; -webkit-line-clamp: 3;">
                ${escapeHtml(card.heroStat.supportingLine)}
              </p>
            </div>`
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 8 — Family Diversity (family_diversity)
// =============================================================================
function renderFamilyDiversity(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const familyNumberOnly = card.heroStat.value.replace(
    /\s+(famil(y|ies)|familias)$/i,
    ''
  );
  const entries = card.rankedList ?? [];

  const podiumHtml = entries
    .map(
      (entry, idx) => `
      <li class="flex items-center justify-between gap-[8px] rounded-[14px] ${
        idx === 0 && !theme.isLight
          ? 'bg-[#102E24]/92 border border-[#F5B718]/50'
          : theme.surfaceTileClass
      } px-[11px] py-[11px]">
        <div class="min-w-0 flex items-start gap-[8px] text-left">
          <span class="font-black text-[13.5px] leading-[16px] ${
            idx === 0 ? 'text-[#E85A2A]' : theme.heroInk
          } shrink-0 tabular-nums pt-[1px]">#${idx + 1}</span>
          <div class="min-w-0 flex flex-col gap-[2px]">
            <p class="canonical-line-clamp text-[12.5px] font-extrabold ${theme.inkPrimary}" style="line-height: 1.18; -webkit-line-clamp: 2;">
              ${escapeHtml(entry.primaryLabel)}
            </p>
            ${
              entry.secondaryLabel
                ? `<p class="canonical-line-clamp text-[10px] font-medium ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 2;">
                    ${escapeHtml(entry.secondaryLabel)}
                  </p>`
                : ''
            }
          </div>
        </div>
        <div class="shrink-0 flex flex-col items-end gap-[6px]">
          <span class="w-[92px] inline-flex items-center justify-center text-center rounded-full ${theme.metricChipClass} px-[6px] py-[2px] text-[9.5px] leading-[12px] font-extrabold tabular-nums whitespace-nowrap">
            ${escapeHtml(entry.metricBadge)}
          </span>
          ${
            entry.subMetricBadge
              ? `<span class="w-[92px] inline-flex items-center justify-center text-center rounded-full ${theme.pillChipClass} px-[6px] py-[2px] text-[9px] leading-[11px] font-bold tabular-nums whitespace-nowrap">${escapeHtml(entry.subMetricBadge)}</span>`
              : ''
          }
        </div>
      </li>
    `
    )
    .join('');

  const body = `
    <div class="my-auto flex flex-col gap-[16px] py-[4px] text-left">
      ${renderTitle(card.title, theme, 21)}

      <div class="flex items-baseline gap-[10px]">
        <span class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: 48px; line-height: 0.92;">
          ${escapeHtml(familyNumberOnly)}
        </span>
        <span class="text-[11px] leading-[14px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </span>
      </div>

      ${
        podiumHtml
          ? `<ol class="flex flex-col gap-[9px]" aria-label="Top bird families observed">${podiumHtml}</ol>`
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 9 — First & Final Lifer (first_and_final_lifer)
// =============================================================================
function renderFirstAndFinalLifer(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const nodesHtml = (card.spotlightPair ?? [])
    .map((node) =>
      renderSpotlightCard(node, theme, {
        stickerSizeClass: isPost4x5 ? 'w-[62px] h-[62px]' : 'w-[76px] h-[76px]',
        compact: true
      })
    )
    .join('');

  const body = `
    <div class="my-auto flex flex-col ${isPost4x5 ? 'gap-[6px]' : 'gap-[8px]'} py-[2px] text-left">
      <div class="flex flex-col gap-[2px]">
        <p class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: ${isPost4x5 ? '32px' : '38px'}; line-height: 0.92;">
          ${escapeHtml(card.heroStat.value)}
        </p>
        <p class="text-[10px] leading-[13px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
        <div class="pt-[2px]">
          ${renderTitle(card.title, theme, isPost4x5 ? 18 : 20)}
        </div>
      </div>

      ${
        card.narrative
          ? `<p class="canonical-line-clamp text-[10px] leading-[13px] ${theme.inkSecondary}" style="-webkit-line-clamp: 2;">
              ${escapeHtml(card.narrative)}
            </p>`
          : ''
      }

      ${
        nodesHtml
          ? `<div class="flex flex-col ${isPost4x5 ? 'gap-[6px]' : 'gap-[8px]'}">${nodesHtml}</div>`
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Cards 10 & 14 — Peak Discovery Month & Most Active Month (bar_chart)
// =============================================================================
function renderMonthlyBarChartCard(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const valLen = card.heroStat.value.length;
  const heroPx = valLen > 16 ? 24 : valLen > 10 ? 31 : (isPost4x5 ? 34 : 40);
  const chart = card.monthlyChart;
  const isDiscovery = card.cardId === 'peak_discovery_month';
  const boxSurfaceClass = isDiscovery
    ? 'bg-[#102E24]/92 border border-[#174B3A]/30'
    : 'bg-[#0F3124]/92 border border-[#FDF5E8]/20';
  const cardMessages = getMessages(card.locale);
  const chartHeading =
    chart?.chartHeading ??
    (isDiscovery
      ? cardMessages.storyCards.peak_discovery_month.chartHeading
      : cardMessages.storyCards.most_active_month.chartHeading);

  const chartHeightClass = isPost4x5 ? 'h-[92px]' : 'h-[116px]';
  const boxPaddingClass = isPost4x5 ? 'px-[10px] pt-[8px] pb-[8px]' : 'px-[10px] pt-[10px] pb-[11px]';

  const chartHtml = chart
    ? `
      <div class="rounded-[16px] ${boxSurfaceClass} ${boxPaddingClass} shadow-inner text-[#FDF5E8]">
        <p class="text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.08em] text-[#A9C86A] mb-[8px] text-left">
          ${escapeHtml(chartHeading)}
        </p>
        <div class="grid grid-cols-12 gap-[3px] items-end ${chartHeightClass}" role="img" aria-label="${escapeHtml(chart.chartTitle)}">
          ${chart.bars
            .map(
              (m) => `
            <div class="flex flex-col items-center justify-end h-full min-w-0">
              <span class="text-[8px] leading-[10px] font-extrabold mb-[2px] tabular-nums ${
                m.isPeak
                  ? 'text-[#F5B718]'
                  : m.primaryValue > 0
                    ? 'text-[#FDF5E8]/85'
                    : 'text-transparent'
              }">${m.primaryValue > 0 ? escapeHtml(String(m.primaryValue)) : '0'}</span>
              <div
                class="w-full rounded-t-[3px] story-month-bar ${
                  m.isPeak
                    ? theme.isLight
                      ? 'bg-[#E85A2A] shadow-[0_0_8px_rgba(232,90,42,0.5)]'
                      : 'bg-[#F5B718] shadow-[0_0_8px_rgba(245,183,24,0.45)]'
                    : m.primaryValue > 0
                      ? 'bg-[#A9C86A]/85'
                      : 'bg-[#FDF5E8]/14'
                }"
                style="--bar-height: ${m.heightPct};"
                title="${escapeHtml(m.tooltipText)}"
              ></div>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="grid grid-cols-12 gap-[3px] mt-[5px] pt-[5px] border-t border-[#A9C86A]/20">
          ${chart.bars
            .map(
              (m) => `
            <div class="flex justify-center">
              <span class="story-month-axis-label text-[8px] leading-[10px] ${
                m.isPeak
                  ? 'text-[#F5B718] font-extrabold'
                  : 'text-[#FDF5E8]/80 font-medium'
              }">${escapeHtml(m.monthFullName)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
    : '';

  const body = `
    <div class="my-auto flex flex-col ${isPost4x5 ? 'gap-[8px]' : 'gap-[12px]'} py-[2px] text-left">
      <div class="flex flex-col gap-[4px]">
        ${renderTitle(card.title, theme, 20)}
        <p class="font-black ${theme.heroInk} tracking-[-0.03em] pt-[2px]" style="font-size: ${heroPx}px; line-height: 1.02;">
          ${escapeHtml(card.heroStat.value)}
        </p>
        <p class="text-[10.5px] leading-[13px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
        ${
          card.heroStat.supportingLine
            ? `<p class="text-[10.5px] leading-[13px] font-semibold ${theme.inkSecondary}">${escapeHtml(card.heroStat.supportingLine)}</p>`
            : ''
        }
      </div>

      ${chartHtml}
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 11 — Where You Looked Up (where_you_looked_up)
// =============================================================================
function renderWhereYouLookedUp(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const mapSvg = renderWorldMapSvg(
    card.visitedCountryCodes ?? [],
    card.topCountryCodes ?? []
  );
  const countries = card.rankedList ?? [];

  const podiumHtml = countries
    .map(
      (entry, idx) => `
      <li class="flex items-center justify-between gap-[6px] rounded-[12px] ${
        idx === 0
          ? 'bg-[#102E24]/95 border border-[#F5B718]/55'
          : theme.surfaceTileClass
      } ${isPost4x5 ? 'px-[8px] py-[3.5px]' : 'px-[10px] py-[6px]'}">
        <div class="min-w-0 flex items-center gap-[6px] text-left">
          <span class="font-black text-[12px] leading-[14px] ${
            idx === 0 ? 'text-[#E85A2A]' : theme.heroInk
          } shrink-0 tabular-nums">#${idx + 1}</span>
          ${
            entry.flagEmoji
              ? `<span class="text-[14px] leading-none shrink-0" aria-hidden="true">${escapeHtml(entry.flagEmoji)}</span>`
              : ''
          }
          <div class="min-w-0">
            <p class="canonical-line-clamp ${isPost4x5 ? 'text-[11px]' : 'text-[11.5px]'} leading-[13px] font-extrabold ${theme.inkPrimary}" style="-webkit-line-clamp: 1;">
              ${escapeHtml(entry.primaryLabel)}
            </p>
            ${
              entry.secondaryLabel
                ? `<p class="${isPost4x5 ? 'text-[8.5px] leading-[10px]' : 'text-[9px] leading-[11px]'} font-semibold ${theme.inkMuted} tabular-nums">${escapeHtml(entry.secondaryLabel)}</p>`
                : ''
            }
          </div>
        </div>
        <div class="shrink-0 flex items-center gap-[4px]">
          <span class="${isPost4x5 ? 'w-[66px] py-[1.5px] text-[8.5px] leading-[10.5px]' : 'w-[68px] py-[2px] text-[9px] leading-[11px]'} inline-flex items-center justify-center text-center rounded-full ${theme.metricChipClass} px-[4px] font-extrabold tabular-nums whitespace-nowrap">
            ${escapeHtml(entry.metricBadge)}
          </span>
          ${
            entry.subMetricBadge
              ? `<span class="${isPost4x5 ? 'w-[66px] py-[1.5px] text-[8.5px] leading-[10.5px]' : 'w-[68px] py-[2px] text-[9px] leading-[11px]'} inline-flex items-center justify-center text-center rounded-full ${theme.pillChipClass} px-[4px] font-bold tabular-nums whitespace-nowrap">${escapeHtml(entry.subMetricBadge)}</span>`
              : ''
          }
        </div>
      </li>
    `
    )
    .join('');

  const legendNoSightings = card.locale === 'es-419' ? 'Sin registros' : 'No sightings';
  const legendSightings = card.locale === 'es-419' ? 'Registros' : 'Sightings';
  const legendTopThree = card.locale === 'es-419' ? 'Top 3 en especies' : 'Top 3 by species';
  const listAria = card.locale === 'es-419' ? 'Principales países por especies observadas' : 'Top countries by species observed';

  const body = `
    <div class="my-auto flex flex-col ${isPost4x5 ? 'gap-[6px]' : 'gap-[8px]'} py-[2px] text-left">
      <div class="flex flex-col gap-[2px]">
        ${renderTitle(card.title, theme, isPost4x5 ? 19 : 20)}
        <p class="text-[11px] leading-[14px] font-extrabold ${theme.accentInk}">
          ${escapeHtml(card.heroStat.value)} ${escapeHtml(card.heroStat.unitLabel)}
        </p>
      </div>

      <div class="w-full flex justify-center">
        <div class="w-full ${isPost4x5 ? 'max-w-[260px]' : ''}">
          ${mapSvg}
        </div>
      </div>

      <div class="flex items-center justify-end gap-[10px] text-[8.5px] leading-[11px] font-bold uppercase tracking-[0.05em] ${theme.inkMuted}">
        <span class="inline-flex items-center gap-[4px] whitespace-nowrap">
          <span class="inline-block w-[9px] h-[9px] rounded-[2px] bg-[#2A473C] border border-[#397B58]/60" aria-hidden="true"></span>
          ${escapeHtml(legendNoSightings)}
        </span>
        <span class="inline-flex items-center gap-[4px] whitespace-nowrap">
          <span class="inline-block w-[9px] h-[9px] rounded-[2px] bg-[#E8B85B]/45 border border-[#E8B85B]/80" aria-hidden="true"></span>
          ${escapeHtml(legendSightings)}
        </span>
        <span class="inline-flex items-center gap-[4px] whitespace-nowrap">
          <span class="inline-block w-[9px] h-[9px] rounded-[2px] bg-[#E8B85B] border border-[#FDF5E8]" aria-hidden="true"></span>
          ${escapeHtml(legendTopThree)}
        </span>
      </div>

      ${
        podiumHtml
          ? `<ol class="flex flex-col ${isPost4x5 ? 'gap-[3px]' : 'gap-[5px]'}" aria-label="${escapeHtml(listAria)}">${podiumHtml}</ol>`
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 12 — Favorite Patch (favorite_patch)
// =============================================================================
function renderFavoritePatch(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const loc = card.locationShowcase;
  const geoLine = loc
    ? [loc.countyName, loc.regionDisplay, loc.countryName]
        .filter(Boolean)
        .join(' · ') || 'Birding Location'
    : '';
  const topSpeciesNode = card.spotlightPair?.[0];

  const body = `
    <div class="my-auto flex flex-col gap-[12px] py-[2px] text-left">
      ${renderTitle(card.title, theme, 21)}

      ${
        loc
          ? `<div class="rounded-[18px] ${theme.surfaceTileClass} p-[12px] flex flex-col gap-[8px]">
              <div class="flex flex-col gap-[3px]">
                <div class="flex items-center gap-[6px]">
                  ${
                    loc.flagEmoji
                      ? `<span class="text-[16px] leading-none shrink-0" aria-hidden="true">${escapeHtml(loc.flagEmoji)}</span>`
                      : ''
                  }
                  <span class="canonical-line-clamp text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}" style="-webkit-line-clamp: 2;">
                    ${escapeHtml(geoLine)}
                  </span>
                </div>
                <h3 class="canonical-line-clamp text-[18px] font-black tracking-[-0.02em] ${theme.inkPrimary}" style="line-height: 1.15; -webkit-line-clamp: 3;">
                  ${escapeHtml(loc.hotspotName)}
                </h3>
                ${
                  loc.dateRangeOrDateLabel
                    ? `<p class="text-[10px] leading-[13px] font-semibold ${theme.inkMuted}">${escapeHtml(loc.dateRangeOrDateLabel)}</p>`
                    : ''
                }
              </div>

              <div class="grid ${loc.secondaryBadgeValue ? 'grid-cols-2' : 'grid-cols-1'} gap-[7px]">
                <div class="rounded-[12px] ${theme.metricChipClass} px-[10px] py-[6px]">
                  <p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.06em] opacity-85">
                    ${escapeHtml(loc.primaryBadgeLabel)}
                  </p>
                  <p class="text-[14px] leading-[17px] font-black tabular-nums">
                    ${escapeHtml(loc.primaryBadgeValue)}
                  </p>
                </div>
                ${
                  loc.secondaryBadgeValue
                    ? `<div class="rounded-[12px] ${theme.pillChipClass} px-[10px] py-[6px]">
                        <p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.06em] opacity-80">
                          ${escapeHtml(loc.secondaryBadgeLabel ?? '')}
                        </p>
                        <p class="text-[14px] leading-[17px] font-black tabular-nums">
                          ${escapeHtml(loc.secondaryBadgeValue)}
                        </p>
                      </div>`
                    : ''
                }
              </div>
            </div>`
          : ''
      }

      ${
        topSpeciesNode
          ? renderSpotlightCard(topSpeciesNode, theme, {
              stickerSizeClass: isPost4x5 ? 'w-[64px] h-[64px]' : 'w-[84px] h-[84px]',
              compact: true,
              fallbackSticker: card.sticker
            })
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 13 — Richest Birding Hotspot (richest_hotspot)
// Differentiated from Card 12 by leading visually with biodiversity richness.
// =============================================================================
function renderRichestHotspot(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const loc = card.locationShowcase;
  const geoLine = loc
    ? [loc.countyName, loc.regionDisplay, loc.countryName]
        .filter(Boolean)
        .join(' · ') || 'Birding Location'
    : '';
  const speciesCountMatch = loc?.primaryBadgeValue.match(/^(\d[\d,]*)\s*(.*)$/);
  const speciesNum = speciesCountMatch?.[1] ?? loc?.primaryBadgeValue ?? '';
  const topSpeciesNodes = (card.spotlightPair ?? []).slice(0, 3);

  const topSpeciesHtml =
    topSpeciesNodes.length > 0
      ? `
      <div class="flex flex-col gap-[5px]">
        <p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(getMessages(card.locale).storyCards.richest_hotspot.topSpeciesBadge ?? (card.locale === 'es-419' ? 'Especies Destacadas' : 'Top Species'))}
        </p>
        <div class="flex flex-col ${isPost4x5 ? 'gap-[3px]' : 'gap-[5px]'}">
          ${topSpeciesNodes
            .map(
              (node) => `
            <div class="rounded-[14px] ${theme.surfaceTileClass} px-[11px] ${isPost4x5 ? 'py-[3px]' : 'py-[5px]'} flex items-center justify-between gap-[8px]">
              <div class="min-w-0 flex-1 flex flex-col gap-[1px] text-left">
                <p class="canonical-line-clamp text-[12.5px] font-extrabold ${theme.inkPrimary}" style="line-height: 1.18; -webkit-line-clamp: 1;">
                  ${escapeHtml(node.title)}
                </p>
                ${
                  node.subtitle
                    ? `<p class="canonical-line-clamp text-[10px] italic ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 1;">
                        ${escapeHtml(node.subtitle)}
                      </p>`
                    : ''
                }
              </div>
              ${renderCanonicalSticker(node.sticker, isPost4x5 ? 'w-[40px] h-[40px]' : 'w-[50px] h-[50px]', 'justify-end')}
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
      : '';

  const body = `
    <div class="my-auto flex flex-col gap-[9px] py-[2px] text-left">
      ${renderTitle(card.title, theme, 20)}

      ${
        loc
          ? `<div class="flex items-baseline gap-[8px]">
              <span class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em] shrink-0" style="font-size: ${isPost4x5 ? '36px' : '42px'}; line-height: 0.9;">
                ${escapeHtml(speciesNum)}
              </span>
              <span class="text-[10px] leading-[13px] font-extrabold uppercase tracking-[0.05em] whitespace-nowrap ${theme.accentInk}">
                ${escapeHtml(loc?.primaryBadgeLabel ?? (card.locale === 'es-419' ? 'Especies Distintas Registradas' : 'Distinct Species Recorded'))}
              </span>
            </div>

            <div class="rounded-[15px] ${theme.surfaceTileClass} px-[12px] ${isPost4x5 ? 'py-[6px]' : 'py-[8px]'} flex flex-col gap-[2px]">
              <div class="flex items-center gap-[5px]">
                ${
                  loc.flagEmoji
                    ? `<span class="text-[14px] leading-none shrink-0" aria-hidden="true">${escapeHtml(loc.flagEmoji)}</span>`
                    : ''
                }
                <span class="canonical-line-clamp text-[9px] leading-[11px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}" style="-webkit-line-clamp: 1;">
                  ${escapeHtml(geoLine)}
                </span>
              </div>
              <h3 class="canonical-line-clamp ${isPost4x5 ? 'text-[14px]' : 'text-[15.5px]'} font-black tracking-[-0.02em] ${theme.inkPrimary}" style="line-height: 1.15; -webkit-line-clamp: 2;">
                ${escapeHtml(loc.hotspotName)}
              </h3>
              ${
                loc.dateRangeOrDateLabel
                  ? `<p class="text-[9.5px] leading-[12px] font-semibold ${theme.inkMuted}">${escapeHtml(loc.dateRangeOrDateLabel)}</p>`
                  : ''
              }
            </div>`
          : ''
      }

      ${topSpeciesHtml}
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 15 — Peak Species Day (peak_species_day)
// =============================================================================
function renderPeakSpeciesDay(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const topSpeciesNode = card.spotlightPair?.[0];
  const liferSummaryNode = card.spotlightPair?.[1];
  const heroLen = card.heroStat.value.length;
  const heroPx = heroLen > 11 ? (isPost4x5 ? 36 : 42) : (isPost4x5 ? 42 : 48);

  // Extract Lifers & Checklists cleanly into a compact 2-pill row
  let liferValue = '';
  let liferLabel = 'Lifers';
  let checklistsValue = '';
  let checklistsLabel = 'Checklists';

  if (liferSummaryNode) {
    const liferMatch = liferSummaryNode.title.match(/^([\d,]+)\s+(.+)$/);
    if (liferMatch) {
      liferValue = liferMatch[1]!;
      liferLabel = liferMatch[2]!;
    } else {
      liferValue = liferSummaryNode.title;
    }
    checklistsValue = liferSummaryNode.metricValue;
    checklistsLabel = liferSummaryNode.metricLabel || 'Checklists';
  }

  const secondaryPillsHtml = liferSummaryNode
    ? `
      <div class="grid grid-cols-2 gap-[8px]">
        <div class="rounded-[14px] ${theme.surfaceTileClass} px-[12px] py-[8px] flex items-center justify-between gap-[6px]">
          <span class="text-[9px] leading-[12px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}">
            ${escapeHtml(liferLabel)}
          </span>
          <span class="text-[16px] leading-[18px] font-black ${theme.inkPrimary} tabular-nums">
            ${escapeHtml(liferValue)}
          </span>
        </div>
        <div class="rounded-[14px] ${theme.surfaceTileClass} px-[12px] py-[8px] flex items-center justify-between gap-[6px]">
          <span class="text-[9px] leading-[12px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}">
            ${escapeHtml(checklistsLabel)}
          </span>
          <span class="text-[16px] leading-[18px] font-black ${theme.inkPrimary} tabular-nums">
            ${escapeHtml(checklistsValue)}
          </span>
        </div>
      </div>
    `
    : card.heroStat.supportingLine
      ? `<p class="text-[11px] leading-[14px] font-bold ${theme.accentInk}">${escapeHtml(card.heroStat.supportingLine)}</p>`
      : '';

  const loc = card.locationShowcase;
  const locGeoLine = loc
    ? [loc.countyName, loc.regionDisplay, loc.countryName]
        .filter(Boolean)
        .join(' · ')
    : '';
  const locFlagPrefix =
    loc?.flagEmoji && loc.flagEmoji !== '🌐' ? `${loc.flagEmoji} ` : '';
  const locationContextHtml = loc
    ? `
      <div class="rounded-[14px] ${theme.surfaceTileClass} px-[12px] py-[8px] flex flex-col gap-[2px] text-left">
        <p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${card.locale === 'es-419' ? 'Lugar' : 'Location'}
        </p>
        <p class="canonical-line-clamp text-[12px] font-extrabold ${theme.inkPrimary}" style="line-height: 1.2; -webkit-line-clamp: 2;">
          ${escapeHtml(locFlagPrefix)}${escapeHtml(loc.hotspotName)}
        </p>
        ${
          locGeoLine
            ? `<p class="canonical-line-clamp text-[9.5px] font-medium ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 2;">
                ${escapeHtml(locGeoLine)}
              </p>`
            : ''
        }
      </div>
    `
    : '';

  const body = `
    <div class="my-auto flex flex-col ${isPost4x5 ? 'gap-[7px]' : 'gap-[10px]'} py-[2px] text-left">
      ${renderTitle(card.title, theme, 21)}

      <div class="flex flex-col gap-[4px]">
        <p class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: ${heroPx}px; line-height: 0.92;">
          ${escapeHtml(card.heroStat.value)}
        </p>
        <p class="text-[11px] leading-[14px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
      </div>

      ${
        topSpeciesNode
          ? renderSpotlightCard(topSpeciesNode, theme, {
              stickerSizeClass: isPost4x5 ? 'w-[64px] h-[64px]' : 'w-[88px] h-[88px]',
              compact: true,
              fallbackSticker: card.sticker
            })
          : card.sticker
            ? `<div class="flex justify-end">${renderCanonicalSticker(card.sticker, isPost4x5 ? 'w-[72px] h-[72px]' : 'w-[96px] h-[96px]')}</div>`
            : ''
      }

      ${secondaryPillsHtml}
      ${locationContextHtml}
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Card 16 — Most Productive Day (most_productive_day)
// =============================================================================
function renderMostProductiveDay(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const loc = card.locationShowcase;
  const geoLine = loc
    ? [loc.countyName, loc.regionDisplay, loc.countryName]
        .filter(Boolean)
        .join(' · ') || 'Birding Location'
    : '';
  const heroLen = card.heroStat.value.length;
  const heroPx = heroLen > 10 ? (isPost4x5 ? 38 : 44) : (isPost4x5 ? 44 : 52);

  const diversityParts = (loc?.secondaryBadgeValue ?? '')
    .split(' · ')
    .map((s) => s.trim())
    .filter(Boolean);

  const pillsHtml =
    diversityParts.length >= 2
      ? `
      <div class="grid grid-cols-2 gap-[8px]">
        ${diversityParts
          .slice(0, 2)
          .map((part) => {
            const m = part.match(/^([\d,]+)\s+(.+)$/);
            const num = m?.[1] ?? part;
            const lbl = m?.[2] ?? '';
            return `
            <div class="rounded-[12px] ${theme.pillChipClass} px-[10px] py-[7px]">
              <p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.06em] opacity-80">
                ${escapeHtml(lbl)}
              </p>
              <p class="text-[15px] leading-[18px] font-black tabular-nums mt-[2px]">
                ${escapeHtml(num)}
              </p>
            </div>
          `;
          })
          .join('')}
      </div>
    `
      : loc?.secondaryBadgeValue
        ? `<div class="rounded-[12px] ${theme.pillChipClass} px-[10px] py-[7px]">
            <p class="text-[13px] leading-[16px] font-black tabular-nums">${escapeHtml(loc.secondaryBadgeValue)}</p>
          </div>`
        : '';

  const body = `
    <div class="my-auto flex flex-col ${isPost4x5 ? 'gap-[10px]' : 'gap-[14px]'} py-[4px] text-left">
      ${renderTitle(card.title, theme, 21)}

      <div class="flex flex-col gap-[4px]">
        <p class="font-black ${theme.heroInk} tabular-nums tracking-[-0.04em]" style="font-size: ${heroPx}px; line-height: 0.92;">
          ${escapeHtml(card.heroStat.value)}
        </p>
        ${
          card.heroStat.unitLabel
            ? `<p class="text-[11px] leading-[14px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
                ${escapeHtml(card.heroStat.unitLabel)}
              </p>`
            : ''
        }
      </div>

      ${
        loc
          ? `<div class="rounded-[16px] ${theme.surfaceTileClass} p-[12px] flex flex-col gap-[8px]">
              <div class="flex flex-col gap-[3px]">
                <div class="flex items-center gap-[6px]">
                  ${
                    loc.flagEmoji
                      ? `<span class="text-[15px] leading-none shrink-0" aria-hidden="true">${escapeHtml(loc.flagEmoji)}</span>`
                      : ''
                  }
                  <span class="canonical-line-clamp text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}" style="-webkit-line-clamp: 2;">
                    ${escapeHtml(geoLine)}
                  </span>
                </div>
                <h3 class="canonical-line-clamp text-[17px] font-black tracking-[-0.02em] ${theme.inkPrimary}" style="line-height: 1.15; -webkit-line-clamp: 3;">
                  ${escapeHtml(loc.hotspotName)}
                </h3>
              </div>
              ${pillsHtml}
            </div>`
          : ''
      }
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

// =============================================================================
// Cards 17 & 18 — Early Birder & Night Owl (diurnal_extreme)
// =============================================================================
function renderDiurnalExtreme(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const isDawn = card.diurnalTheme === 'dawn';
  const skyIconSvg = isDawn
    ? `<svg viewBox="0 0 36 36" class="w-[30px] h-[30px] text-[#E85A2A] shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
         <circle cx="18" cy="20" r="6" fill="#F5B718" fill-opacity="0.45"/>
         <path d="M18 7v3M8 20H5M31 20h-3M10.5 12.5l2.2 2.2M25.5 12.5l-2.2 2.2M4 26h28" stroke-linecap="round"/>
       </svg>`
    : `<svg viewBox="0 0 36 36" class="w-[30px] h-[30px] text-[#F5B718] shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
         <path d="M23.5 23.5A9 9 0 0 1 14 10.5a9 9 0 1 0 11.5 11.5z" fill="currentColor" fill-opacity="0.3"/>
         <circle cx="26" cy="10" r="1.2" fill="#E85A2A"/>
         <circle cx="29" cy="15" r="1" fill="currentColor"/>
       </svg>`;

  const speciesNode = card.spotlightPair?.find((n) => Boolean(n.sticker));
  const locationNode = card.spotlightPair?.find((n) => !n.sticker);
  const diurnalFlagEmoji = card.locationShowcase?.flagEmoji;
  const diurnalFlagPrefix =
    diurnalFlagEmoji && diurnalFlagEmoji !== '🌐'
      ? `${diurnalFlagEmoji} `
      : '';

  const locationStripHtml = locationNode
    ? `
      <div class="rounded-[14px] ${theme.surfaceTileClass} px-[12px] py-[8px] flex flex-col gap-[2px] text-left">
        <p class="text-[8.5px] leading-[11px] font-extrabold uppercase tracking-[0.07em] ${theme.accentInk}">
          ${escapeHtml(locationNode.badge)}
        </p>
        <p class="canonical-line-clamp text-[12px] font-extrabold ${theme.inkPrimary}" style="line-height: 1.2; -webkit-line-clamp: 2;">
          ${escapeHtml(diurnalFlagPrefix)}${escapeHtml(locationNode.title)}
        </p>
        ${
          locationNode.subtitle
            ? `<p class="canonical-line-clamp text-[9.5px] ${theme.inkMuted}" style="line-height: 1.2; -webkit-line-clamp: 2;">
                ${escapeHtml(locationNode.subtitle)}
              </p>`
            : ''
        }
      </div>
    `
    : '';

  const body = `
    <div class="my-auto flex flex-col ${isPost4x5 ? 'gap-[8px]' : 'gap-[12px]'} py-[2px] text-left">
      <div class="flex items-center gap-[8px]">
        ${skyIconSvg}
        ${renderTitle(card.title, theme, 21)}
      </div>

      <div class="rounded-[16px] ${theme.surfaceTileClass} px-[14px] ${isPost4x5 ? 'py-[8px]' : 'py-[11px]'} flex items-center justify-between gap-[8px]">
        <div class="min-w-0 flex-1">
          <p class="text-[9.5px] leading-[12px] font-extrabold uppercase tracking-[0.06em] ${theme.accentInk}">
            ${escapeHtml(card.heroStat.unitLabel)}
          </p>
          ${
            card.heroStat.supportingLine
              ? `<p class="text-[11px] leading-[14px] font-semibold ${theme.inkSecondary} mt-[2px]">${escapeHtml(card.heroStat.supportingLine)}</p>`
              : ''
          }
        </div>
        <p class="font-black ${theme.heroInk} shrink-0 font-mono tabular-nums tracking-[-0.04em]" style="font-size: ${isPost4x5 ? '32px' : '38px'}; line-height: 0.95;">
          ${escapeHtml(card.heroStat.value)}
        </p>
      </div>

      ${
        speciesNode
          ? renderSpotlightCard(speciesNode, theme, {
              stickerSizeClass: isPost4x5 ? 'w-[78px] h-[78px]' : 'w-[104px] h-[104px]',
              compact: true,
              fallbackSticker: card.sticker
            })
          : card.sticker
            ? `<div class="flex justify-end">${renderCanonicalSticker(card.sticker, isPost4x5 ? 'w-[80px] h-[80px]' : 'w-[108px] h-[108px]')}</div>`
            : ''
      }

      ${locationStripHtml}
    </div>
  `;

  return renderCanonicalShell(card, theme, body, card.contextNote, options);
}

// =============================================================================
// Card 20 — Birding Personality Finale (birding_personality)
// =============================================================================
export const BIRDING_PERSONALITY_BADGE_ASSETS: Readonly<
  Record<BirdingPersonalityId, string>
> = {
  horizon_seeker: 'assets/birding-personalities/01-horizon-seeker-swallow.webp',
  life_list_pioneer: 'assets/birding-personalities/02-life-list-pioneer-kingfisher.webp',
  local_guardian: 'assets/birding-personalities/03-local-guardian-robin.webp',
  relentless_streaker: 'assets/birding-personalities/04-relentless-streaker-woodpecker.webp',
  dawn_dusk_sentinel: 'assets/birding-personalities/05-dawn-dusk-sentinel-owl.webp',
  mindful_naturalist: 'assets/birding-personalities/06-mindful-naturalist-great-tit.webp'
};

export function getBirdingPersonalityBadgeUrl(
  personalityId: BirdingPersonalityId | undefined
): string {
  const asset =
    (personalityId && BIRDING_PERSONALITY_BADGE_ASSETS[personalityId]) ||
    BIRDING_PERSONALITY_BADGE_ASSETS.mindful_naturalist;
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${asset.replace(/^\/+/, '')}`;
}

function renderPersonaBadgeIllustration(
  card: WrappedStoryCard,
  badgeSizeClass = 'w-[112px] h-[112px]'
): string {
  const badgeUrl = getBirdingPersonalityBadgeUrl(card.personalityId);
  return `
    <div class="relative mx-auto ${badgeSizeClass} flex items-center justify-center pointer-events-none select-none">
      <img
        src="${escapeHtml(badgeUrl)}"
        data-raw-src="${escapeHtml(badgeUrl)}"
        data-personality-badge="true"
        alt="${escapeHtml(card.title)}"
        class="w-full h-full object-contain pointer-events-none select-none"
        loading="eager"
      />
    </div>
  `;
}

function renderBirdingPersonality(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const isPost4x5 = options?.format === '4:5';
  const showAboutCreditsTrigger = Boolean(options?.showAboutCreditsTrigger);
  const aboutCreditsLabel = options?.aboutCreditsLabel || 'About & Credits';
  const aboutLinkHtml = showAboutCreditsTrigger
    ? `
      <div class="pt-[2px]">
        <button
          type="button"
          id="story-about-credits-btn"
          data-no-story-tap="true"
          class="inline-flex items-center justify-center min-h-[28px] px-[10px] py-[2px] text-[11px] leading-[14px] font-semibold underline underline-offset-[3px] decoration-current/60 ${theme.inkMuted} hover:text-[#FDF5E8] transition-colors cursor-pointer bg-transparent border-0"
        >
          ${escapeHtml(aboutCreditsLabel)}
        </button>
      </div>
    `
    : '';

  const personaTitleHtml =
    card.personalityId === 'dawn_dusk_sentinel' &&
    (card.locale === 'es-419' || card.title.includes('El Guardián del'))
      ? 'El Guardián del<br>Alba y el Ocaso'
      : escapeHtml(card.title);

  const body = `
    <div class="my-auto flex flex-col items-center ${isPost4x5 ? 'gap-[7px]' : 'gap-[11px]'} py-[2px] text-center">
      ${renderPersonaBadgeIllustration(card, isPost4x5 ? 'w-[88px] h-[88px]' : 'w-[112px] h-[112px]')}

      <div class="flex flex-col items-center gap-[5px]">
        <p class="text-[10px] leading-[13px] font-extrabold uppercase tracking-[0.09em] ${theme.accentInk}">
          ${escapeHtml(card.heroStat.supportingLine)}
        </p>
        <h2
          id="story-card-title"
          class="canonical-line-clamp font-black tracking-[-0.03em] ${theme.heroInk}"
          style="font-size: ${isPost4x5 ? '24px' : '28px'}; line-height: 1.05; -webkit-line-clamp: 2;"
        >
          ${personaTitleHtml}
        </h2>
        <p class="inline-block rounded-full ${theme.pillChipClass} px-[13px] py-[4.5px] text-[10.5px] leading-[14px] font-bold">
          ${escapeHtml(card.heroStat.unitLabel)}
        </p>
      </div>

      ${
        card.narrative
          ? `<p class="text-[11px] leading-[15.5px] ${theme.inkSecondary} max-w-[36ch] mx-auto" style="text-wrap: pretty;">
              ${escapeHtml(card.narrative)}
            </p>`
          : ''
      }
      ${aboutLinkHtml}
    </div>
  `;

  return renderCanonicalShell(card, theme, body, null, options);
}

function getStandoutBadgeClass(theme: CanonicalDeckTheme): string {
  if (theme.tone === 'ochre') {
    return 'bg-[#9E4214] text-[#FDF5E8]';
  }
  return theme.pillChipClass;
}

function renderStandoutStickerImg(
  sp: EcologicalStandoutSpecies,
  sizeClass: string,
  extraClass = ''
): string {
  const sticker = sp.sticker;
  if (!sticker?.imageUrl) {
    return '';
  }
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
    <div class="${sizeClass} ${extraClass} shrink-0 flex items-center justify-center pointer-events-none select-none">
      <img
        src="${escapeHtml(sticker.imageUrl)}"
        data-raw-src="${escapeHtml(sticker.imageUrl)}"
        ${cdnUrl ? `data-cdn-src="${escapeHtml(cdnUrl)}"` : ''}
        ${mirrorUrl ? `data-mirror-src="${escapeHtml(mirrorUrl)}"` : ''}
        data-asset-path="${escapeHtml(rawAsset)}"
        data-die-cut="true"
        crossorigin="anonymous"
        alt="${escapeHtml(sp.commonName)} (${escapeHtml(sp.resolvedScientificName)})"
        class="w-full h-full object-contain story-sticker-float drop-shadow-md"
        loading="eager"
        onerror="if (this.dataset.mirrorSrc && !this.dataset.failedMirror) { this.dataset.failedMirror = 'true'; this.src = this.dataset.mirrorSrc; } else { this.onerror = null; if (this.parentElement) this.parentElement.style.display = 'none'; else this.style.display = 'none'; }"
      />
    </div>
  `;
}

function renderStandoutStickersSlot(
  species: readonly EcologicalStandoutSpecies[],
  totalRows: number,
  placement: 'left' | 'right' = 'right'
): string {
  const withStickers = species.filter((sp) => Boolean(sp.sticker?.imageUrl));
  if (withStickers.length === 0) {
    return '';
  }

  const edgeMarginClass = placement === 'left' ? '-ml-[2px]' : '-mr-[2px]';
  const clusterJustifyClass =
    placement === 'left' ? 'justify-start' : 'justify-end';

  if (withStickers.length === 1) {
    const sizeClass =
      totalRows >= 5
        ? `w-[62px] h-[62px] ${edgeMarginClass}`
        : totalRows === 4
          ? `w-[74px] h-[74px] ${edgeMarginClass}`
          : totalRows === 3
            ? 'w-[86px] h-[86px] -my-[4px]'
            : totalRows === 2
              ? 'w-[98px] h-[98px]'
              : 'w-[132px] h-[132px] mx-auto';
    return renderStandoutStickerImg(withStickers[0]!, sizeClass);
  }

  // Tied winners with multiple stickers (Tiny Wonder / Giant)
  const shown = withStickers.slice(0, 3);
  const tiedSizeClass =
    totalRows >= 5
      ? 'w-[48px] h-[48px] -my-[4px]'
      : totalRows >= 3
        ? 'w-[56px] h-[56px] -my-[4px]'
        : 'w-[72px] h-[72px]';
  const images = shown
    .map((sp, idx) =>
      renderStandoutStickerImg(sp, tiedSizeClass, idx > 0 ? '-ml-[10px]' : '')
    )
    .join('');
  return `<div class="shrink-0 flex items-center ${clusterJustifyClass} ${edgeMarginClass}">${images}</div>`;
}

function formatStandoutCommonNames(
  species: readonly EcologicalStandoutSpecies[]
): string {
  const maxShown = 2;
  const shown = species.slice(0, maxShown).map((sp) =>
    sp.isInferred ? `${escapeHtml(sp.commonName)}*` : escapeHtml(sp.commonName)
  );
  const remaining = species.length - shown.length;
  if (remaining > 0) {
    return `${shown.join(', ')} +${remaining} tied`;
  }
  return shown.join(' · ');
}

function formatStandoutScientificNames(
  species: readonly EcologicalStandoutSpecies[]
): string {
  if (species.length === 0) return '';
  if (species.length === 1) {
    return escapeHtml(species[0]!.resolvedScientificName);
  }
  const shown = species
    .slice(0, 2)
    .map((sp) => escapeHtml(sp.resolvedScientificName));
  return species.length > 2
    ? `${shown.join(', ')} +${species.length - 2}`
    : shown.join(' · ');
}

function renderEcologicalInsights(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  const standouts = card.ecologicalStandouts ?? [];
  if (standouts.length === 0) {
    return renderCanonicalShell(
      card,
      theme,
      renderTitle(card.title, theme, 20),
      card.contextNote,
      options
    );
  }

  const count = standouts.length;
  const isPost4x5 = options?.format === '4:5';

  // Single standout hero showcase
  if (count === 1) {
    const item = standouts[0]!;
    const badgeClass = getStandoutBadgeClass(theme);
    const stickerSlot = renderStandoutStickersSlot(item.species, 1);
    const commonNamesHtml = formatStandoutCommonNames(item.species);
    const sciNamesHtml = formatStandoutScientificNames(item.species);

    const singleBody = `
      <div class="flex flex-col items-center gap-[12px] text-center">
        ${renderTitle(card.title, theme, isPost4x5 ? 20 : 22, 'text-center')}
        <div class="w-full rounded-[18px] ${theme.surfaceTileClass} px-[18px] ${isPost4x5 ? 'py-[12px]' : 'py-[18px]'} flex flex-col items-center gap-[8px]" data-standout-category="${escapeHtml(item.categoryId)}">
          ${stickerSlot}
          <div class="flex flex-wrap items-center justify-center gap-[6px]">
            <span class="inline-block rounded-full ${badgeClass} px-[9px] py-[2.5px] text-[9px] leading-[11px] font-extrabold uppercase tracking-[0.06em]">
              ${escapeHtml(item.categoryLabel)}${item.isTied ? ` · ${item.species.length} tied` : ''}
            </span>
            <span class="text-[12px] leading-[14px] font-black ${theme.heroInk}">
              ${escapeHtml(item.attributeLabel)}
            </span>
          </div>
          <p class="canonical-line-clamp text-[18px] leading-[22px] font-black ${theme.inkPrimary}" style="-webkit-line-clamp: 2;">
            ${commonNamesHtml}
          </p>
          ${
            sciNamesHtml
              ? `<p class="truncate max-w-full text-[11px] leading-[14px] italic ${theme.inkMuted}">${sciNamesHtml}</p>`
              : ''
          }
        </div>
      </div>
    `;
    return renderCanonicalShell(card, theme, singleBody, card.contextNote, options);
  }

  // 2 × 2 Featured Species Grid (Tiny Wonder, Giant / Traveler, Conservation Watch)
  if (count === 4) {
    const badgeClass = getStandoutBadgeClass(theme);
    const tilesHtml = standouts
      .map((item: EcologicalStandoutItem) => {
        const commonNamesHtml = formatStandoutCommonNames(item.species);
        const sciNamesHtml = formatStandoutScientificNames(item.species);
        const tiedBadgeSuffix = item.isTied ? ` · ${item.species.length} tied` : '';
        const withStickers = item.species.filter((s) => Boolean(s.sticker?.imageUrl));
        let stickerImgHtml = '';
        if (withStickers.length === 1) {
          stickerImgHtml = renderStandoutStickerImg(
            withStickers[0]!,
            isPost4x5
              ? 'w-[58px] h-[58px] mx-auto standout-sticker-slot'
              : 'w-[84px] h-[84px] mx-auto standout-sticker-slot',
            'my-[1px]'
          );
        } else if (withStickers.length > 1) {
          const shown = withStickers.slice(0, 2);
          const images = shown
            .map((s, idx) =>
              renderStandoutStickerImg(
                s,
                isPost4x5 ? 'w-[42px] h-[42px]' : 'w-[58px] h-[58px]',
                idx > 0 ? (isPost4x5 ? '-ml-[10px]' : '-ml-[14px]') : ''
              )
            )
            .join('');
          stickerImgHtml = `<div class="shrink-0 flex items-center justify-center my-[1px] pointer-events-none select-none standout-sticker-slot is-tied-slot">${images}</div>`;
        }

        return `
          <div
            class="rounded-[16px] ${theme.surfaceTileClass} ${isPost4x5 ? 'px-[8px] py-[6px] gap-[2px]' : 'px-[10px] py-[8px] gap-[4px]'} flex flex-col justify-between items-center text-center min-h-0 standout-cell"
            data-standout-category="${escapeHtml(item.categoryId)}"
          >
            <div class="w-full flex flex-col items-center gap-[1px]">
              <span class="inline-block rounded-full ${badgeClass} px-[7px] py-[1.5px] text-[8.5px] leading-[10.5px] font-extrabold uppercase tracking-[0.06em]">
                ${escapeHtml(item.categoryLabel)}${escapeHtml(tiedBadgeSuffix)}
              </span>
              <span class="text-[11.5px] leading-[13px] font-black ${theme.heroInk} tabular-nums">
                ${escapeHtml(item.attributeLabel)}
              </span>
            </div>
            ${stickerImgHtml}
            <div class="w-full flex flex-col items-center gap-[1px]">
              <p class="w-full canonical-line-clamp ${isPost4x5 ? 'text-[11px] leading-[13px]' : 'text-[12px] leading-[14px]'} font-black ${theme.inkPrimary}" style="-webkit-line-clamp: 2;">
                ${commonNamesHtml}
              </p>
              ${
                sciNamesHtml
                  ? `<p class="w-full truncate text-[8.5px] leading-[10.5px] italic ${theme.inkMuted}">${sciNamesHtml}</p>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');

    const body = `
      <div class="standouts-grid-container flex flex-col ${isPost4x5 ? 'gap-[6px]' : 'gap-[10px]'} text-center">
        ${renderTitle(card.title, theme, isPost4x5 ? 18 : 20)}
        <div class="standouts-grid grid grid-cols-2 ${isPost4x5 ? 'gap-[6px]' : 'gap-[8px]'}">
          ${tilesHtml}
        </div>
      </div>
    `;

    return renderCanonicalShell(card, theme, body, card.contextNote, options);
  }

  // Fallback linear layout for variable count (<4 or >4)
  const isFiveRows = count >= 5;
  const padClass = isPost4x5
    ? (isFiveRows ? 'px-[9px] py-[3px] h-[46px]' : count === 3 ? 'px-[12px] py-[5px] h-[64px]' : 'px-[14px] py-[7px] h-[80px]')
    : (isFiveRows ? 'px-[11px] py-[6px] h-[64px]' : count === 3 ? 'px-[12px] py-[8px] h-[86px]' : 'px-[14px] py-[10px] h-[102px]');
  const stackGapClass = isPost4x5
    ? (isFiveRows ? 'gap-[4px]' : count === 3 ? 'gap-[6px]' : 'gap-[8px]')
    : (isFiveRows ? 'gap-[6px]' : count === 3 ? 'gap-[9px]' : 'gap-[11px]');
  const nameFontClass = isPost4x5
    ? (isFiveRows ? 'text-[12px] leading-[14px]' : count === 3 ? 'text-[13px] leading-[15.5px]' : 'text-[15px] leading-[18px]')
    : (isFiveRows ? 'text-[13px] leading-[15.5px]' : count === 3 ? 'text-[14.5px] leading-[17.5px]' : 'text-[16px] leading-[19.5px]');

  const rowsHtml = standouts
    .map((item: EcologicalStandoutItem, idx: number) => {
      const badgeClass = getStandoutBadgeClass(theme);
      const isStickerFirst = idx % 2 === 0;
      const stickerSlot = renderStandoutStickersSlot(
        item.species,
        count,
        isStickerFirst ? 'left' : 'right'
      );
      const commonNamesHtml = formatStandoutCommonNames(item.species);
      const sciNamesHtml = formatStandoutScientificNames(item.species);
      const tiedBadgeSuffix = item.isTied ? ` · ${item.species.length} tied` : '';
      const textAlignClass = isStickerFirst ? 'text-right' : 'text-left';
      const cellItemsAlignClass = isStickerFirst ? 'items-end' : 'items-start';
      const badgeJustifyClass = isStickerFirst ? 'justify-end' : 'justify-start';
      const infoCellHtml = `
          <div class="flex-1 min-w-0 rounded-[14px] ${theme.surfaceTileClass} ${padClass} flex flex-col justify-center ${cellItemsAlignClass} ${textAlignClass} gap-[2px]">
            <div class="w-full flex flex-wrap items-center ${badgeJustifyClass} gap-x-[6px] gap-y-[2px]">
              <span class="inline-block rounded-full ${badgeClass} px-[7px] py-[1.5px] text-[9px] leading-[11px] font-extrabold uppercase tracking-[0.06em]">
                ${escapeHtml(item.categoryLabel)}${escapeHtml(tiedBadgeSuffix)}
              </span>
              <span class="text-[10.5px] leading-[12px] font-black ${theme.heroInk}">
                ${escapeHtml(item.attributeLabel)}
              </span>
            </div>
            <p class="w-full canonical-line-clamp ${nameFontClass} font-black ${theme.inkPrimary} ${textAlignClass}" style="-webkit-line-clamp: 2;">
              ${commonNamesHtml}
            </p>
            ${
              sciNamesHtml
                ? `<p class="w-full truncate text-[9px] leading-[11px] italic ${theme.inkMuted} ${textAlignClass}">${sciNamesHtml}</p>`
                : ''
            }
          </div><!-- info-cell-end -->`;

      return `
        <div
          class="flex items-center justify-between gap-[8px]"
          data-standout-category="${escapeHtml(item.categoryId)}"
        >
          ${isStickerFirst ? `${stickerSlot}${infoCellHtml}` : `${infoCellHtml}${stickerSlot}`}
        </div>
      `;
    })
    .join('');

  const body = `
    <div class="flex flex-col ${stackGapClass}">
      ${renderTitle(card.title, theme, isFiveRows ? (isPost4x5 ? 18 : 20) : (isPost4x5 ? 19 : 21))}
      <div class="flex flex-col ${stackGapClass}">
        ${rowsHtml}
      </div>
    </div>
  `;

  return renderCanonicalShell(card, theme, body, card.contextNote, options);
}

/**
 * Dispatcher for all canonical 360×640 story cards
 * (Card 6 `top_three_frequent` continues to use `renderCanonicalTopThreeCard`).
 */
export function renderCanonicalStoryCard(
  card: WrappedStoryCard,
  theme: CanonicalDeckTheme,
  options?: RenderStoryCardOptions
): string {
  switch (card.cardId) {
    case 'time_well_spent':
      return renderTimeWellSpent(card, theme, options);
    case 'unbroken_momentum':
      return renderUnbrokenMomentum(card, theme, options);
    case 'hours_and_trails':
      return renderHoursAndTrails(card, theme, options);
    case 'your_year_in_feathers':
      return renderYourYearInFeathers(card, theme, options);
    case 'every_bird_counted':
      return renderEveryBirdCounted(card, theme, options);
    case 'biggest_flock':
      return renderBiggestFlock(card, theme, options);
    case 'family_diversity':
      return renderFamilyDiversity(card, theme, options);
    case 'ecological_insights':
      return renderEcologicalInsights(card, theme, options);
    case 'first_and_final_lifer':
      return renderFirstAndFinalLifer(card, theme, options);
    case 'peak_discovery_month':
    case 'most_active_month':
      return renderMonthlyBarChartCard(card, theme, options);
    case 'where_you_looked_up':
      return renderWhereYouLookedUp(card, theme, options);
    case 'favorite_patch':
      return renderFavoritePatch(card, theme, options);
    case 'richest_hotspot':
      return renderRichestHotspot(card, theme, options);
    case 'peak_species_day':
      return renderPeakSpeciesDay(card, theme, options);
    case 'most_productive_day':
      return renderMostProductiveDay(card, theme, options);
    case 'early_birder':
    case 'night_owl':
      return renderDiurnalExtreme(card, theme, options);
    case 'birding_personality':
      return renderBirdingPersonality(card, theme, options);
    default:
      return renderUnbrokenMomentum(card, theme, options);
  }
}
