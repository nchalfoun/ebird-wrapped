import {
  escapeHtml,
  formatHtmlTemplate,
  getMessages,
  type SupportedLocale
} from '../../i18n';

export type InfoPageId = 'about' | 'how-it-works' | 'terms';

export type FooterTone = 'forest' | 'ivory' | 'dialog' | 'landing';

export interface GlobalFooterOptions {
  readonly tone?: FooterTone;
  readonly locale?: SupportedLocale;
  readonly includeStickerAttribution?: boolean;
}

/**
 * Single reusable global footer shared across the Landing Page,
 * Informational pages, and the Story Player's "About & Credits" modal.
 */
export function renderGlobalFooter(options: GlobalFooterOptions = {}): string {
  const tone = options.tone ?? 'ivory';
  const messages = getMessages(options.locale).footer;
  const isLanding = tone === 'landing';
  const isDialog = tone === 'dialog';
  const isForest = tone === 'forest';
  const includeStickerAttribution =
    options.includeStickerAttribution ?? !isLanding;

  const containerClass = isForest
    ? 'bg-[#10392B] text-[#F3F2E9]/90 border-t border-[#A9C86A]/20 px-5 py-6'
    : isDialog
      ? 'bg-[#FDF5E8] text-[#202B27] px-1 py-1'
      : isLanding
        ? 'landing-footer bg-transparent text-[#32453F] border-t border-[#174B3A]/12'
        : 'bg-[#F3F2E9] text-[#32453F] border-t border-[#174B3A]/15 px-5 py-6';

  const innerLayoutClass = isDialog
    ? 'space-y-3 text-center text-xs leading-relaxed'
    : isLanding
      ? 'max-w-xl mx-auto space-y-1 text-center leading-snug'
      : 'max-w-2xl mx-auto space-y-2.5 text-center text-xs leading-relaxed';

  const linkClass = isForest
    ? 'underline font-semibold text-[#E8B85B] hover:text-[#FDF5E8] transition-colors'
    : 'underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors';

  const primaryTextClass = isForest
    ? 'text-[#FDF5E8]'
    : 'text-[#174B3A]';

  const mutedTextClass = isForest
    ? 'text-[#F3F2E9]/75'
    : 'text-[#465750]';

  const dividerDotClass = isForest
    ? 'text-[#A9C86A]/60'
    : 'text-[#174B3A]/35';

  const authorLinkHtml = `<a
            href="${escapeHtml(messages.authorUrl)}"
            data-info-page="about"
            class="${linkClass}"
          >${escapeHtml(messages.authorName)}</a>`;

  const copyrightHtml = formatHtmlTemplate(messages.copyrightTemplate, {
    copyright: '&copy;',
    author: authorLinkHtml
  });

  const stickerLinkHtml = `<a
            href="${escapeHtml(messages.stickerProjectUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="${linkClass}"
          >${escapeHtml(messages.stickerProjectName)}</a>`;

  const attributionHtml = formatHtmlTemplate(
    messages.stickerAttributionTemplate,
    {
      link: stickerLinkHtml
    }
  );

  const copyrightNavHtml = isLanding
    ? `
        <div class="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs">
          <p class="font-semibold ${primaryTextClass}">
            ${copyrightHtml}
          </p>
          <span class="hidden md:inline ${dividerDotClass}" aria-hidden="true">&middot;</span>
          <nav
            aria-label="${escapeHtml(messages.navAriaLabel)}"
            class="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs"
          >
            <a
              href="#/how-it-works"
              data-info-page="how-it-works"
              class="inline-flex items-center py-0.5 ${linkClass}"
            >${escapeHtml(messages.howItWorksLabel)}</a>
            <span class="${dividerDotClass}" aria-hidden="true">&middot;</span>
            <a
              href="#/terms"
              data-info-page="terms"
              class="inline-flex items-center py-0.5 ${linkClass}"
            >${escapeHtml(messages.termsLabel)}</a>
            <span class="${dividerDotClass}" aria-hidden="true">&middot;</span>
            <button
              type="button"
              data-analytics-preferences="true"
              class="inline-flex items-center py-0.5 bg-transparent border-0 p-0 cursor-pointer ${linkClass}"
            >${escapeHtml(messages.analyticsPreferencesLabel)}</button>
          </nav>
        </div>`
    : `
        <p class="font-semibold ${primaryTextClass}">
          ${copyrightHtml}
        </p>

        <nav
          aria-label="${escapeHtml(messages.navAriaLabel)}"
          class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-0.5"
        >
          <a
            href="#/how-it-works"
            data-info-page="how-it-works"
            class="inline-flex items-center min-h-8 ${linkClass}"
          >${escapeHtml(messages.howItWorksLabel)}</a>
          <span class="${dividerDotClass}" aria-hidden="true">&middot;</span>
          <a
            href="#/terms"
            data-info-page="terms"
            class="inline-flex items-center min-h-8 ${linkClass}"
          >${escapeHtml(messages.termsLabel)}</a>
          <span class="${dividerDotClass}" aria-hidden="true">&middot;</span>
          <button
            type="button"
            data-analytics-preferences="true"
            class="inline-flex items-center min-h-8 bg-transparent border-0 p-0 cursor-pointer ${linkClass}"
          >${escapeHtml(messages.analyticsPreferencesLabel)}</button>
        </nav>`;

  return `
    <footer class="w-full ${containerClass}" data-global-footer="true">
      <div class="${innerLayoutClass}">
        ${copyrightNavHtml}

        <div class="${isLanding ? 'space-y-1 max-w-lg mx-auto' : 'space-y-2'}">
          <p class="${mutedTextClass} ${isLanding ? 'text-[10px] leading-tight' : 'text-[11px] leading-snug'}">
            ${escapeHtml(messages.disclaimer)}
          </p>
          ${
            includeStickerAttribution
              ? `
          <p class="${mutedTextClass} text-[11px] leading-snug">
            ${attributionHtml}
          </p>`
              : ''
          }
        </div>
      </div>
    </footer>
  `;
}

export function bindGlobalFooterLinks(
  container: ParentNode,
  onNavigateInfoPage?: (page: InfoPageId) => void,
  onOpenAnalyticsPreferences?: () => void
): void {
  if (onNavigateInfoPage) {
    container
      .querySelectorAll<HTMLAnchorElement>('a[data-info-page]')
      .forEach((link) => {
        link.addEventListener('click', (ev) => {
          const page = link.dataset.infoPage as InfoPageId | undefined;
          if (
            page === 'about' ||
            page === 'how-it-works' ||
            page === 'terms'
          ) {
            ev.preventDefault();
            onNavigateInfoPage(page);
          }
        });
      });
  }

  if (onOpenAnalyticsPreferences) {
    container
      .querySelectorAll<HTMLButtonElement>('button[data-analytics-preferences="true"]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          onOpenAnalyticsPreferences();
        });
      });
  }
}
