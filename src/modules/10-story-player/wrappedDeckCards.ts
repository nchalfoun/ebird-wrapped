import type { WrappedStoryCardId } from '../../config/editorialOrder';
import {
  resolveCardVisualSlot,
  resolveWrappedBackgroundSrc,
  type WrappedVisualSlot
} from '../../config/wrappedVisuals';
import {
  escapeHtml,
  getMessages,
  type SupportedLocale
} from '../../i18n';
import { resolveAssetUrl } from '../../themes';
import type { ShareCardAspectRatio } from '../../types/analytics';
import type { StickerResolution } from '../../types/story';
import type {
  WrappedBigStatCard,
  WrappedDailyRecordCard,
  WrappedDeckCardV2,
  WrappedDiurnalExtremeCard,
  WrappedFractionHeroCard,
  WrappedHotspotSpotlightCard,
  WrappedIntroCard,
  WrappedLocationSpotlightCard,
  WrappedMonthlyChartCard,
  WrappedPersonaCard,
  WrappedRankedListCard,
  WrappedSpeciesSpotlightCard,
  WrappedWorldMapFootprintCard
} from '../09-story-selector/wrappedStorySelector';
import { getBirdingPersonalityBadgeUrl } from './canonicalDeckCards';
import { renderWorldMapSvg } from './worldMapSvg';

/**
 * Shared Wrapped-inspired Story Card shell & Group 1 renderers.
 *
 * - Renders the deterministic WebP background as an `<img>` (`object-fit: cover`)
 *   so `storyExporter.ts` (`inlineCardImages`) embeds it natively without parsing CSS.
 * - Injects accent colors via CSS custom properties from `WrappedVisualSlot`.
 * - Includes the discreet institutional project footer (disclaimer + URL from i18n).
 * - Strictly decoupled from visible navigation index and legacy `CARD_THEMES`.
 */

export interface WrappedCardShellInput {
  readonly cardId: WrappedStoryCardId;
  readonly targetYear: number;
  /** Optional explicit visual slot; defaults to deterministic resolution from `cardId`. */
  readonly visualSlot?: WrappedVisualSlot;
  /** Target presentation/export aspect ratio (`'9:16'` default or `'4:5'`). */
  readonly format?: ShareCardAspectRatio;
  /** Locale used for the institutional project footer (`'en'` default). */
  readonly locale?: SupportedLocale;
  /** Inner card body HTML markup hosted inside `.wrapped-card-content`. */
  readonly bodyHtml: string;
  /** Optional `aria-labelledby` element ID inside `bodyHtml`. */
  readonly ariaLabelledBy?: string;
  /** Optional extra CSS classes appended to the root `<article>`. */
  readonly extraClasses?: string;
}

export interface RenderWrappedStoryCardOptions {
  readonly format?: ShareCardAspectRatio;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderWrappedCardShell(input: WrappedCardShellInput): string {
  const format: ShareCardAspectRatio = input.format ?? '9:16';
  const locale: SupportedLocale = input.locale ?? 'en';
  const is4x5 = format === '4:5';
  const slot = input.visualSlot ?? resolveCardVisualSlot(input.cardId);
  const bgSrc = resolveAssetUrl(
    resolveWrappedBackgroundSrc(slot.background.id, format)
  );
  const footerMsg = getMessages(locale).cardFooter;

  const canvasAttr = is4x5 ? '360x450' : '360x640';
  const formatAttr = is4x5 ? ' data-canonical-format="4:5"' : '';
  const ariaAttr = input.ariaLabelledBy
    ? ` aria-labelledby="${escapeAttr(input.ariaLabelledBy)}"`
    : '';

  const rootClasses = [
    'story-card-frame',
    'wrapped-card-shell',
    is4x5 ? 'is-wrapped-4-5' : '',
    input.extraClasses?.trim() ?? ''
  ]
    .filter(Boolean)
    .join(' ');

  const inlineStyle = [
    `background-color: ${slot.background.fallbackColor}`,
    `--wrapped-card-accent: ${slot.accent.hex}`,
    `--wrapped-card-accent-glow: ${slot.accent.glowRgba}`,
    `--wrapped-card-accent-soft: ${slot.accent.softRgba}`
  ].join('; ');

  const scrimHtml = slot.background.scrimCss
    ? `<div class="wrapped-card-scrim" aria-hidden="true" style="background: ${escapeAttr(slot.background.scrimCss)};"></div>`
    : '';

  const footerHtml = [
    '<footer class="wrapped-card-footer">',
    `<p class="wrapped-footer-disclaimer">${escapeHtml(footerMsg.disclaimer)}</p>`,
    `<p class="wrapped-footer-url">${escapeHtml(footerMsg.websiteUrl)}</p>`,
    '</footer>'
  ].join('');

  return [
    `<article class="${escapeAttr(rootClasses)}"`,
    ` data-wrapped-shell="true"`,
    ` data-story-card-id="${escapeAttr(slot.cardId)}"`,
    ` data-editorial-position="${slot.editorialPosition}"`,
    ` data-wrapped-bg-id="${escapeAttr(slot.background.id)}"`,
    ` data-wrapped-accent-id="${escapeAttr(slot.accent.id)}"`,
    ` data-story-year="${input.targetYear}"`,
    ` data-canonical-canvas="${canvasAttr}"`,
    formatAttr,
    ariaAttr,
    ` style="${escapeAttr(inlineStyle)}">`,
    `<img class="wrapped-card-bg" src="${escapeAttr(bgSrc)}" data-raw-src="${escapeAttr(bgSrc)}" alt="" aria-hidden="true" decoding="async" />`,
    scrimHtml,
    `<div class="wrapped-card-content">${input.bodyHtml}</div>`,
    footerHtml,
    `</article>`
  ].join('');
}

export function renderWrappedIntroCard(
  card: WrappedIntroCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const bodyHtml = [
    '<div class="wrapped-intro-stack">',
    `<h2 id="story-card-title" class="wrapped-intro-headline">${escapeHtml(card.headline)}</h2>`,
    `<p class="wrapped-intro-subtitle">${escapeHtml(card.subtitle)}</p>`,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

function renderSecondaryEmphasisHtml(
  template: string,
  emphasizedValue: string
): string {
  const token = '{avg}';
  const safeValue = `<strong class="wrapped-big-stat-emphasis">${escapeHtml(emphasizedValue)}</strong>`;
  const parts = template.split(token);
  if (parts.length !== 2) {
    return `<p class="wrapped-big-stat-conclusion">${escapeHtml(template.replace(token, emphasizedValue))}</p>`;
  }
  return `<p class="wrapped-big-stat-conclusion">${escapeHtml(parts[0] ?? '')}${safeValue}${escapeHtml(parts[1] ?? '')}</p>`;
}

export function renderWrappedBigStatCard(
  card: WrappedBigStatCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const numberClasses =
    card.heroScale === 'xxl'
      ? 'wrapped-hero-number wrapped-hero-number--xxl'
      : 'wrapped-hero-number';

  const secondaryHtml = card.secondaryEmphasis
    ? renderSecondaryEmphasisHtml(
        card.secondaryEmphasis.template,
        card.secondaryEmphasis.emphasizedValue
      )
    : '';

  const contextHtml = card.context
    ? [
        '<div class="wrapped-big-stat-context">',
        card.context.hotspot
          ? `<p class="wrapped-context-hotspot">${escapeHtml(card.context.hotspot)}</p>`
          : '',
        card.context.region
          ? `<p class="wrapped-context-region">${escapeHtml(card.context.region)}</p>`
          : '',
        card.context.dateLabel
          ? `<p class="wrapped-context-date">${escapeHtml(card.context.dateLabel)}</p>`
          : '',
        '</div>'
      ].join('')
    : '';

  const footnoteHtml = card.footnote
    ? `<p class="wrapped-big-stat-footnote">${escapeHtml(card.footnote)}</p>`
    : '';

  const bodyHtml = [
    '<div class="wrapped-big-stat-stack">',
    `<p id="story-card-title" class="wrapped-eyebrow">${escapeHtml(card.eyebrow)}</p>`,
    `<p class="${numberClasses}">${escapeHtml(card.heroValue)}</p>`,
    `<p class="wrapped-big-stat-label">${escapeHtml(card.label)}</p>`,
    secondaryHtml,
    contextHtml,
    footnoteHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

function renderWrappedDieCutSticker(
  sticker: StickerResolution | undefined,
  sizeClass: string
): string {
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
  const alt = escapeAttr(sticker.commonName || sticker.speciesBinomial);

  return [
    `<img class="wrapped-sticker-img ${escapeAttr(sizeClass)}"`,
    ` src="${escapeAttr(sticker.imageUrl)}"`,
    ` data-raw-src="${escapeAttr(sticker.imageUrl)}"`,
    cdnUrl ? ` data-cdn-src="${escapeAttr(cdnUrl)}"` : '',
    mirrorUrl ? ` data-mirror-src="${escapeAttr(mirrorUrl)}"` : '',
    rawAsset ? ` data-asset-path="${escapeAttr(rawAsset)}"` : '',
    ` data-die-cut="true"`,
    ` crossorigin="anonymous"`,
    ` loading="eager"`,
    ` alt="${alt}" />`
  ].join('');
}

function renderWrappedPctEmphasis(
  template: string,
  emphasizedPct: string
): string {
  const token = '{pct}';
  const safeVal = `<strong class="wrapped-fraction-pct-value">${escapeHtml(emphasizedPct)}</strong>`;
  const parts = template.split(token);
  if (parts.length !== 2) {
    return `<p class="wrapped-fraction-conclusion">${escapeHtml(template.replace(token, emphasizedPct))}</p>`;
  }
  return `<p class="wrapped-fraction-conclusion">${escapeHtml(parts[0] ?? '')}${safeVal}${escapeHtml(parts[1] ?? '')}</p>`;
}

export function renderWrappedFractionHeroCard(
  card: WrappedFractionHeroCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const spanHtml = card.spanLabel
    ? `<p class="wrapped-fraction-span">${escapeHtml(card.spanLabel)}</p>`
    : '';

  const bodyHtml = [
    '<div class="wrapped-fraction-stack">',
    spanHtml,
    '<p id="story-card-title" class="wrapped-fraction-figure">',
    `<span class="wrapped-fraction-num">${escapeHtml(card.numerator)}</span>`,
    `<span class="wrapped-fraction-denom"> / ${escapeHtml(card.denominator)}</span>`,
    '</p>',
    `<p class="wrapped-fraction-unit">${escapeHtml(card.unitLabel)}</p>`,
    renderWrappedPctEmphasis(
      card.pctConclusion.template,
      card.pctConclusion.emphasizedPct
    ),
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedMonthlyChartCard(
  card: WrappedMonthlyChartCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const isLongPeak = card.isTiedLeader || card.peakLabel.length > 13;
  const peakClass = isLongPeak
    ? 'wrapped-chart-peak wrapped-chart-peak--compact'
    : 'wrapped-chart-peak';

  const barsHtml = card.bars
    .map((bar) => {
      const fillClass = bar.isPeak
        ? 'wrapped-chart-bar-fill is-peak'
        : 'wrapped-chart-bar-fill';
      const monthClass = bar.isPeak
        ? 'wrapped-chart-month is-peak'
        : 'wrapped-chart-month';
      return [
        `<div class="wrapped-chart-col" title="${escapeAttr(bar.tooltipText)}">`,
        '<div class="wrapped-chart-track">',
        `<div class="${fillClass}" style="height: ${bar.heightPct}%;"></div>`,
        '</div>',
        `<span class="${monthClass}">${escapeHtml(bar.monthFullName)}</span>`,
        '</div>'
      ].join('');
    })
    .join('');

  const bodyHtml = [
    '<div class="wrapped-chart-stack">',
    `<p class="wrapped-eyebrow wrapped-chart-title">${escapeHtml(card.title)}</p>`,
    `<h2 id="story-card-title" class="${peakClass}">${escapeHtml(card.peakLabel)}</h2>`,
    `<p class="wrapped-chart-heading">${escapeHtml(card.chartHeading)}</p>`,
    `<div class="wrapped-chart-bars" role="img" aria-label="${escapeAttr(card.chartTitle)}">${barsHtml}</div>`,
    '<div class="wrapped-chart-metrics">',
    `<p class="wrapped-chart-unit">${escapeHtml(card.unitLabel)}</p>`,
    `<p class="wrapped-chart-supporting">${escapeHtml(card.supportingLine)}</p>`,
    '</div>',
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

function renderDiurnalIconSvg(
  theme: 'dawn' | 'night',
  accentHex: string
): string {
  if (theme === 'dawn') {
    return `<svg class="wrapped-diurnal-icon" viewBox="0 0 36 36" fill="none" stroke="${escapeAttr(accentHex)}" stroke-width="2.2" aria-hidden="true"><circle cx="18" cy="20" r="6" fill="${escapeAttr(accentHex)}" fill-opacity="0.75"/><path d="M18 7v3M8 20H5M31 20h-3M10.5 12.5l2.2 2.2M25.5 12.5l-2.2 2.2M4 26h28" stroke-linecap="round"/></svg>`;
  }
  return `<svg class="wrapped-diurnal-icon" viewBox="0 0 36 36" fill="none" stroke="${escapeAttr(accentHex)}" stroke-width="2.2" aria-hidden="true"><path d="M23.5 23.5A9 9 0 0 1 14 10.5a9 9 0 1 0 11.5 11.5z" fill="${escapeAttr(accentHex)}" fill-opacity="0.3"/><circle cx="26" cy="10" r="1.2" fill="${escapeAttr(accentHex)}" fill-opacity="0.75"/><circle cx="29" cy="15" r="1" fill="${escapeAttr(accentHex)}" fill-opacity="0.75"/></svg>`;
}

export function renderWrappedDiurnalExtremeCard(
  card: WrappedDiurnalExtremeCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const iconSvg = renderDiurnalIconSvg(
    card.diurnalTheme,
    card.visualSlot.accent.hex
  );

  const spotlightHtml = card.spotlight
    ? [
        '<div class="wrapped-diurnal-spotlight">',
        '<div class="wrapped-diurnal-species-meta">',
        `<p class="wrapped-diurnal-section-label">${escapeHtml(card.spotlight.badgeLabel)}</p>`,
        `<p class="wrapped-diurnal-species-common">${escapeHtml(card.spotlight.commonNamesLine)}</p>`,
        `<p class="wrapped-diurnal-species-sci">${escapeHtml(card.spotlight.scientificNamesLine)}</p>`,
        '<p class="wrapped-diurnal-species-count">',
        `<span class="wrapped-diurnal-species-count-val">${escapeHtml(card.spotlight.countValue)}</span>`,
        `<span class="wrapped-diurnal-species-count-label">${escapeHtml(card.spotlight.countLabel)}</span>`,
        '</p>',
        '</div>',
        renderWrappedDieCutSticker(
          card.spotlight.sticker,
          'wrapped-diurnal-sticker'
        ),
        '</div>'
      ].join('')
    : '';

  const flagPrefix =
    card.location.flagEmoji && card.location.flagEmoji !== '🌐'
      ? `${card.location.flagEmoji} `
      : '';

  const bodyHtml = [
    '<div class="wrapped-diurnal-stack">',
    '<div class="wrapped-diurnal-header">',
    iconSvg,
    `<h2 id="story-card-title" class="wrapped-diurnal-title">${escapeHtml(card.title)}</h2>`,
    '</div>',
    '<div class="wrapped-diurnal-time-block">',
    '<div class="wrapped-diurnal-time-meta">',
    `<p class="wrapped-diurnal-time-heading">${escapeHtml(card.timeHeading)}</p>`,
    `<p class="wrapped-diurnal-summary">${escapeHtml(card.summaryLine)}</p>`,
    '</div>',
    `<p class="wrapped-diurnal-clock">${escapeHtml(card.clockLabel)}</p>`,
    '</div>',
    spotlightHtml,
    '<div class="wrapped-diurnal-location">',
    `<p class="wrapped-diurnal-hotspot">${escapeHtml(flagPrefix)}${escapeHtml(card.location.hotspotName)}</p>`,
    card.location.regionLine
      ? `<p class="wrapped-diurnal-region">${escapeHtml(card.location.regionLine)}</p>`
      : '',
    '</div>',
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedSpeciesSpotlightCard(
  card: WrappedSpeciesSpotlightCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const eyebrowHtml = card.eyebrow
    ? `<p class="wrapped-eyebrow">${escapeHtml(card.eyebrow)}</p>`
    : '';
  const stickerHtml = renderWrappedDieCutSticker(
    card.sticker,
    'wrapped-species-spotlight-sticker'
  );
  const metaHtml = card.metaLine
    ? `<p class="wrapped-species-meta">${escapeHtml(card.metaLine)}</p>`
    : '';
  const isSwappedLiferCard =
    card.cardId === 'first_lifer' || card.cardId === 'last_lifer';
  const heroLen = card.heroValue.length;
  const heroClass =
    card.heroStyle === 'date'
      ? 'wrapped-species-hero-num wrapped-species-hero-num--date'
      : heroLen >= 5
        ? 'wrapped-species-hero-num wrapped-species-hero-num--compact'
        : 'wrapped-species-hero-num';
  const metricBlockHtml = isSwappedLiferCard
    ? [
        '<div class="wrapped-species-hero-metric">',
        `<p class="${heroClass}">${escapeHtml(card.speciesCommonName)}</p>`,
        `<p class="wrapped-species-sci">${escapeHtml(card.speciesScientificName)}</p>`,
        '</div>'
      ].join('')
    : card.heroValue
      ? [
          '<div class="wrapped-species-hero-metric">',
          `<p class="${heroClass}">${escapeHtml(card.heroValue)}</p>`,
          card.heroUnit
            ? `<p class="wrapped-species-hero-unit">${escapeHtml(card.heroUnit)}</p>`
            : '',
          '</div>'
        ].join('')
      : '';

  const identityBlockHtml = isSwappedLiferCard
    ? [
        '<div class="wrapped-species-identity">',
        card.heroValue
          ? `<p class="wrapped-species-common">${escapeHtml(card.heroValue)}</p>`
          : '',
        metaHtml,
        '</div>'
      ].join('')
    : [
        '<div class="wrapped-species-identity">',
        `<p class="wrapped-species-common">${escapeHtml(card.speciesCommonName)}</p>`,
        `<p class="wrapped-species-sci">${escapeHtml(card.speciesScientificName)}</p>`,
        metaHtml,
        '</div>'
      ].join('');

  const bodyHtml = [
    '<div class="wrapped-species-stack">',
    eyebrowHtml,
    `<h2 id="story-card-title" class="wrapped-species-title">${escapeHtml(card.title)}</h2>`,
    `<div class="wrapped-species-hero-row${stickerHtml ? ' has-sticker' : ''}">`,
    metricBlockHtml,
    stickerHtml,
    '</div>',
    identityBlockHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

function renderWrappedFamilyDiversityCard(
  card: WrappedRankedListCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const heroNumber = (card.heroValue ?? '').replace(
    /\s+(famil(y|ies)|familias)$/i,
    ''
  );

  const rowsHtml = card.items
    .map((item, idx) => {
      const leaderClass = idx === 0 ? ' is-leader' : '';
      return [
        `<li class="wrapped-family-row${leaderClass}">`,
        '<div class="wrapped-family-left">',
        `<span class="wrapped-family-pos" aria-hidden="true">#${item.rank}</span>`,
        '<div class="wrapped-family-names">',
        `<p class="wrapped-family-common">${escapeHtml(item.primaryLabel)}</p>`,
        item.secondaryLabel
          ? `<p class="wrapped-family-sci">${escapeHtml(item.secondaryLabel)}</p>`
          : '',
        '</div>',
        '</div>',
        '<div class="wrapped-family-metrics">',
        `<span class="wrapped-family-species">${escapeHtml(item.metricBadge)}</span>`,
        item.subMetricBadge
          ? `<span class="wrapped-family-checklists">${escapeHtml(item.subMetricBadge)}</span>`
          : '',
        '</div>',
        '</li>'
      ].join('');
    })
    .join('');

  const bodyHtml = [
    `<div class="wrapped-family-stack wrapped-ranked-count-${card.items.length}">`,
    '<h2 id="story-card-title" class="wrapped-family-hero">',
    `<span class="wrapped-family-hero-val">${escapeHtml(heroNumber)}</span>`,
    card.heroUnitLabel
      ? `<span class="wrapped-family-hero-unit">${escapeHtml(card.heroUnitLabel)}</span>`
      : '',
    '</h2>',
    `<ol class="wrapped-family-list" aria-label="${escapeAttr(card.listAriaLabel)}">${rowsHtml}</ol>`,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

function renderWrappedTopThreeFrequentCard(
  card: WrappedRankedListCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const rowsHtml = card.items
    .map((item, idx) => {
      const isMiddle = idx === 1;
      const stickerHtml = renderWrappedDieCutSticker(
        item.sticker,
        'wrapped-top3-sticker'
      );
      const infoHtml = [
        '<div class="wrapped-top3-info">',
        '<div class="wrapped-top3-name-row">',
        `<span class="wrapped-top3-pos" aria-hidden="true">#${idx + 1}</span>`,
        `<p class="wrapped-top3-common">${escapeHtml(item.primaryLabel)}</p>`,
        '</div>',
        `<p class="wrapped-top3-sci">${escapeHtml(item.secondaryLabel)}</p>`,
        '<div class="wrapped-top3-metrics">',
        `<span class="wrapped-top3-checklists">${escapeHtml(item.metricBadge)}</span>`,
        item.subMetricBadge
          ? `<span class="wrapped-top3-pct">${escapeHtml(item.subMetricBadge)}</span>`
          : '',
        '</div>',
        '</div>'
      ].join('');

      return [
        `<li class="wrapped-top3-item${isMiddle ? ' is-reversed' : ''}">`,
        isMiddle ? `${infoHtml}${stickerHtml}` : `${stickerHtml}${infoHtml}`,
        '</li>'
      ].join('');
    })
    .join('');

  const bodyHtml = [
    `<div class="wrapped-top3-stack wrapped-ranked-count-${card.items.length}">`,
    `<h2 id="story-card-title" class="wrapped-top3-title">${escapeHtml(card.title)}</h2>`,
    `<ol class="wrapped-top3-list" aria-label="${escapeAttr(card.listAriaLabel)}">${rowsHtml}</ol>`,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedRankedListCard(
  card: WrappedRankedListCard,
  options?: RenderWrappedStoryCardOptions
): string {
  if (card.cardId === 'family_diversity') {
    return renderWrappedFamilyDiversityCard(card, options);
  }
  if (card.cardId === 'top_three_frequent') {
    return renderWrappedTopThreeFrequentCard(card, options);
  }

  const heroHtml = card.heroValue
    ? [
        '<div class="wrapped-ranked-hero">',
        `<p class="wrapped-ranked-hero-val">${escapeHtml(card.heroValue)}</p>`,
        card.heroUnitLabel
          ? `<p class="wrapped-ranked-hero-unit">${escapeHtml(card.heroUnitLabel)}</p>`
          : '',
        '</div>'
      ].join('')
    : '';

  const rowsHtml = card.items
    .map((item) => {
      const stickerHtml = renderWrappedDieCutSticker(
        item.sticker,
        'wrapped-ranked-sticker'
      );
      return [
        `<li class="wrapped-ranked-row${stickerHtml ? ' has-sticker' : ''}">`,
        `<span class="wrapped-ranked-pos" aria-hidden="true">#${item.rank}</span>`,
        stickerHtml,
        '<div class="wrapped-ranked-meta">',
        `<p class="wrapped-ranked-primary">${escapeHtml(item.primaryLabel)}</p>`,
        `<p class="wrapped-ranked-secondary">${escapeHtml(item.secondaryLabel)}</p>`,
        '</div>',
        '<div class="wrapped-ranked-badges">',
        `<p class="wrapped-ranked-metric">${escapeHtml(item.metricBadge)}</p>`,
        item.subMetricBadge
          ? `<p class="wrapped-ranked-submetric">${escapeHtml(item.subMetricBadge)}</p>`
          : '',
        '</div>',
        '</li>'
      ].join('');
    })
    .join('');

  const bodyHtml = [
    `<div class="wrapped-ranked-stack wrapped-ranked-count-${card.items.length}">`,
    `<p class="wrapped-eyebrow">${escapeHtml(card.eyebrow)}</p>`,
    `<h2 id="story-card-title" class="wrapped-ranked-title">${escapeHtml(card.title)}</h2>`,
    heroHtml,
    `<ol class="wrapped-ranked-list" aria-label="${escapeAttr(card.listAriaLabel)}">${rowsHtml}</ol>`,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedWorldMapFootprintCard(
  card: WrappedWorldMapFootprintCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const mapHtml =
    card.visitedCountryCodes.length > 0
      ? `<div class="wrapped-world-map" role="img" aria-label="${escapeAttr(card.mapAriaLabel)}">${renderWorldMapSvg(card.visitedCountryCodes, card.topCountryCodes)}</div>`
      : '';

  const countriesHtml =
    card.countries.length > 0
      ? [
          `<ol class="wrapped-country-list" aria-label="${escapeAttr(card.listAriaLabel)}">`,
          ...card.countries.map((c) =>
            [
              '<li class="wrapped-country-row">',
              `<span class="wrapped-ranked-pos" aria-hidden="true">#${c.rank}</span>`,
              c.flagEmoji
                ? `<span class="wrapped-country-flag" aria-hidden="true">${escapeHtml(c.flagEmoji)}</span>`
                : '',
              '<div class="wrapped-country-meta">',
              `<p class="wrapped-country-name">${escapeHtml(c.countryName)}</p>`,
              `<p class="wrapped-country-sub">${escapeHtml(c.checklistsBadge)} · ${escapeHtml(c.lifersBadge)}</p>`,
              '</div>',
              `<p class="wrapped-country-species">${escapeHtml(c.speciesBadge)}</p>`,
              '</li>'
            ].join('')
          ),
          '</ol>'
        ].join('')
      : '';

  const bodyHtml = [
    `<div class="wrapped-footprint-stack wrapped-footprint-countries-${card.countries.length}">`,
    `<h2 id="story-card-title" class="wrapped-footprint-hero">${escapeHtml(card.heroValue)}</h2>`,
    `<p class="wrapped-footprint-unit">${escapeHtml(card.unitLabel)}</p>`,
    mapHtml,
    countriesHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedLocationSpotlightCard(
  card: WrappedLocationSpotlightCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const hasRegionRow = Boolean(card.location.flagEmoji || card.location.regionLine);
  const regionRowHtml = hasRegionRow
    ? [
        '<div class="wrapped-location-region-row">',
        card.location.flagEmoji
          ? `<span class="wrapped-location-flag" aria-hidden="true">${escapeHtml(card.location.flagEmoji)}</span>`
          : '',
        card.location.regionLine
          ? `<p class="wrapped-location-region">${escapeHtml(card.location.regionLine)}</p>`
          : '',
        '</div>'
      ].join('')
    : '';

  const topSpeciesHtml = card.topSpecies
    ? [
        '<div class="wrapped-location-species">',
        '<div class="wrapped-location-species-meta">',
        `<p class="wrapped-location-species-badge">${escapeHtml(card.topSpecies.badge)}</p>`,
        `<p class="wrapped-location-species-common">${escapeHtml(card.topSpecies.commonName)}</p>`,
        `<p class="wrapped-location-species-sci">${escapeHtml(card.topSpecies.scientificName)}</p>`,
        '</div>',
        renderWrappedDieCutSticker(
          card.topSpecies.sticker,
          'wrapped-location-sticker'
        ),
        '</div>'
      ].join('')
    : '';

  const bodyHtml = [
    '<div class="wrapped-location-stack">',
    `<p class="wrapped-eyebrow wrapped-location-eyebrow">${escapeHtml(card.title)}</p>`,
    '<div class="wrapped-location-hero-block">',
    '<div class="wrapped-location-header">',
    regionRowHtml,
    `<h2 id="story-card-title" class="wrapped-location-name">${escapeHtml(card.location.hotspotName)}</h2>`,
    card.visitRangeLabel
      ? `<p class="wrapped-location-dates">${escapeHtml(card.visitRangeLabel)}</p>`
      : '',
    '</div>',
    '<div class="wrapped-location-stats">',
    '<div class="wrapped-location-stat">',
    `<p class="wrapped-location-stat-val">${escapeHtml(card.primaryStat.value)}</p>`,
    `<p class="wrapped-location-stat-lbl">${escapeHtml(card.primaryStat.label)}</p>`,
    '</div>',
    '<div class="wrapped-location-stat">',
    `<p class="wrapped-location-stat-val">${escapeHtml(card.secondaryStat.value)}</p>`,
    `<p class="wrapped-location-stat-lbl">${escapeHtml(card.secondaryStat.label)}</p>`,
    '</div>',
    '</div>',
    '</div>',
    topSpeciesHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedHotspotSpotlightCard(
  card: WrappedHotspotSpotlightCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const hasRegionRow = Boolean(card.location.flagEmoji || card.location.regionLine);
  const regionRowHtml = hasRegionRow
    ? [
        '<div class="wrapped-hotspot-region-row">',
        card.location.flagEmoji
          ? `<span class="wrapped-hotspot-flag" aria-hidden="true">${escapeHtml(card.location.flagEmoji)}</span>`
          : '',
        card.location.regionLine
          ? `<p class="wrapped-hotspot-region">${escapeHtml(card.location.regionLine)}</p>`
          : '',
        '</div>'
      ].join('')
    : '';

  const topSpeciesHtml =
    card.topSpecies.length > 0
      ? [
          '<ol class="wrapped-hotspot-species-list">',
          ...card.topSpecies.map((sp) => {
            const isLeader = sp.rank === 1;
            const isStickerLeft = sp.rank % 2 === 0;
            const stickerHtml = renderWrappedDieCutSticker(
              sp.sticker,
              'wrapped-hotspot-sticker'
            );
            const infoHtml = [
              `<span class="wrapped-hotspot-rank" aria-hidden="true">#${sp.rank}</span>`,
              '<div class="wrapped-hotspot-species-meta">',
              `<p class="wrapped-hotspot-species-common">${escapeHtml(sp.commonName)}</p>`,
              `<p class="wrapped-hotspot-species-sci">${escapeHtml(sp.scientificName)}</p>`,
              '</div>'
            ].join('');
            return [
              `<li class="wrapped-hotspot-species-row${isLeader ? ' is-leader' : ''}${isStickerLeft ? ' is-reversed' : ''}${stickerHtml ? ' has-sticker' : ''}">`,
              isStickerLeft ? `${stickerHtml}${infoHtml}` : `${infoHtml}${stickerHtml}`,
              '</li>'
            ].join('');
          }),
          '</ol>'
        ].join('')
      : '';

  const bodyHtml = [
    '<div class="wrapped-hotspot-stack">',
    `<h2 id="story-card-title" class="wrapped-hotspot-title">${escapeHtml(card.title)}</h2>`,
    '<div class="wrapped-hotspot-metric-row">',
    `<span class="wrapped-hotspot-count">${escapeHtml(card.speciesCountValue)}</span>`,
    `<span class="wrapped-hotspot-count-label">${escapeHtml(card.speciesCountLabel)}</span>`,
    '</div>',
    '<div class="wrapped-hotspot-place">',
    regionRowHtml,
    `<p class="wrapped-hotspot-name">${escapeHtml(card.location.hotspotName)}</p>`,
    card.visitRangeLabel
      ? `<p class="wrapped-hotspot-dates">${escapeHtml(card.visitRangeLabel)}</p>`
      : '',
    '</div>',
    topSpeciesHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

function renderWrappedPeakSpeciesDayCard(
  card: WrappedDailyRecordCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const topSpeciesHtml = card.topSpecies
    ? [
        '<div class="wrapped-peak-day-species">',
        '<div class="wrapped-peak-day-species-meta">',
        `<p class="wrapped-peak-day-species-badge">${escapeHtml(card.topSpecies.badge)}</p>`,
        `<p class="wrapped-peak-day-species-common">${escapeHtml(card.topSpecies.commonNamesLine)}</p>`,
        `<p class="wrapped-peak-day-species-sci">${escapeHtml(card.topSpecies.scientificNamesLine)}</p>`,
        `<p class="wrapped-peak-day-species-count"><span class="wrapped-peak-day-species-count-num">${escapeHtml(card.topSpecies.metricValue)}</span> ${escapeHtml(card.topSpecies.metricLabel)}</p>`,
        '</div>',
        renderWrappedDieCutSticker(
          card.topSpecies.sticker,
          'wrapped-peak-day-sticker'
        ),
        '</div>'
      ].join('')
    : '';

  const locFlag =
    card.location?.flagEmoji && card.location.flagEmoji !== '🌐'
      ? card.location.flagEmoji
      : '';
  const hotspotLine = card.location
    ? [locFlag, card.location.hotspotName].filter(Boolean).join(' ')
    : '';
  const locationHtml = card.location
    ? [
        '<div class="wrapped-peak-day-location">',
        `<p class="wrapped-peak-day-hotspot">${escapeHtml(hotspotLine)}</p>`,
        card.location.regionLine
          ? `<p class="wrapped-peak-day-region">${escapeHtml(card.location.regionLine)}</p>`
          : '',
        '</div>'
      ].join('')
    : '';

  const bodyHtml = [
    '<div class="wrapped-peak-day-stack">',
    `<h2 id="story-card-title" class="wrapped-peak-day-title">${escapeHtml(card.title)}</h2>`,
    '<div class="wrapped-peak-day-hero-block">',
    `<p class="wrapped-peak-day-hero">${escapeHtml(card.heroValue)}</p>`,
    card.dateLabel
      ? `<p class="wrapped-peak-day-date">${escapeHtml(card.dateLabel)}</p>`
      : '',
    '</div>',
    topSpeciesHtml,
    locationHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedDailyRecordCard(
  card: WrappedDailyRecordCard,
  options?: RenderWrappedStoryCardOptions
): string {
  if (card.cardId === 'peak_species_day') {
    return renderWrappedPeakSpeciesDayCard(card, options);
  }
  const eyebrowHtml = card.eyebrow
    ? `<p id="story-card-title" class="wrapped-eyebrow">${escapeHtml(card.eyebrow)}</p>`
    : '';
  const labelHtml = card.dateLabel
    ? `<p class="wrapped-big-stat-label">${escapeHtml(card.dateLabel)}</p>`
    : '';
  const baselineNoteHtml = card.baselineNote
    ? `<p class="wrapped-big-stat-footnote">${escapeHtml(card.baselineNote)}</p>`
    : '';
  const metaHtml = card.metaLine
    ? `<p class="wrapped-species-meta">${escapeHtml(card.metaLine)}</p>`
    : '';

  const bodyHtml = [
    '<div class="wrapped-big-stat-stack">',
    eyebrowHtml,
    `<p class="wrapped-hero-number">${escapeHtml(card.heroValue)}</p>`,
    labelHtml,
    baselineNoteHtml,
    metaHtml,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedPersonaCard(
  card: WrappedPersonaCard,
  options?: RenderWrappedStoryCardOptions
): string {
  const badgeUrl = getBirdingPersonalityBadgeUrl(card.personalityId);
  const personaTitleHtml =
    card.personalityId === 'dawn_dusk_sentinel' &&
    (card.locale === 'es-419' || card.personaTitle.includes('El Guardián del'))
      ? 'El Guardián del<br>Alba y el Ocaso'
      : escapeHtml(card.personaTitle);

  const bodyHtml = [
    `<div class="wrapped-persona-stack" data-personality-id="${escapeAttr(card.personalityId)}">`,
    '<div class="wrapped-persona-badge-wrap">',
    `<img src="${escapeAttr(badgeUrl)}" data-raw-src="${escapeAttr(badgeUrl)}" data-personality-badge="true" alt="${escapeAttr(card.personaTitle)}" class="wrapped-persona-badge" loading="eager" />`,
    '</div>',
    '<div class="wrapped-persona-header">',
    `<p class="wrapped-persona-eyebrow">${escapeHtml(card.archetypeSubtitle)}</p>`,
    `<h2 id="story-card-title" class="wrapped-persona-title">${personaTitleHtml}</h2>`,
    `<p class="wrapped-persona-pill">${escapeHtml(card.tagline)}</p>`,
    '</div>',
    `<p class="wrapped-persona-narrative">${escapeHtml(card.narrative)}</p>`,
    '</div>'
  ].join('');

  return renderWrappedCardShell({
    cardId: card.cardId,
    targetYear: card.targetYear,
    visualSlot: card.visualSlot,
    format: options?.format,
    locale: card.locale,
    bodyHtml,
    ariaLabelledBy: 'story-card-title'
  });
}

export function renderWrappedStoryCard(
  card: WrappedDeckCardV2,
  options?: RenderWrappedStoryCardOptions
): string {
  switch (card.archetype) {
    case 'intro':
      return renderWrappedIntroCard(card, options);
    case 'big_stat':
      return renderWrappedBigStatCard(card, options);
    case 'fraction_hero':
      return renderWrappedFractionHeroCard(card, options);
    case 'monthly_chart':
      return renderWrappedMonthlyChartCard(card, options);
    case 'diurnal_extreme':
      return renderWrappedDiurnalExtremeCard(card, options);
    case 'species_spotlight':
      return renderWrappedSpeciesSpotlightCard(card, options);
    case 'ranked_list':
      return renderWrappedRankedListCard(card, options);
    case 'world_map_footprint':
      return renderWrappedWorldMapFootprintCard(card, options);
    case 'location_spotlight':
      return renderWrappedLocationSpotlightCard(card, options);
    case 'hotspot_spotlight':
      return renderWrappedHotspotSpotlightCard(card, options);
    case 'daily_record':
      return renderWrappedDailyRecordCard(card, options);
    case 'persona_badge':
      return renderWrappedPersonaCard(card, options);
  }
}
