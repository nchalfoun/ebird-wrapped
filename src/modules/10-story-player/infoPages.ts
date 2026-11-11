import {
  escapeHtml,
  formatHtmlTemplate,
  getMessages,
  type LocaleMessages,
  type SupportedLocale
} from '../../i18n';
import type { AnalyticsConsentState } from '../../types/analytics';
import { getConsentStatusText } from './consentUi';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from './siteFooter';

/**
 * Custom editorial vector icon of a woven bird nest cradling small eggs,
 * inspired by the illustrated personality of the eBird Wrapped landing page.
 */
export function renderNestHomeIcon(className = 'w-6 h-6'): string {
  return `
    <svg
      viewBox="0 0 32 32"
      class="${className}"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <!-- Subtle leafy sprig beside nest -->
      <path
        d="M5.5 18.5C3.5 16.5 3.5 13.5 5.8 12C7.4 13.8 7.4 16.3 5.5 18.5Z"
        fill="#438222"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linejoin="round"
      />
      <!-- Two small speckled eggs tucked inside the nest -->
      <ellipse
        cx="13"
        cy="14"
        rx="3.3"
        ry="4.2"
        transform="rotate(-12 13 14)"
        fill="#FDF5E8"
        stroke="currentColor"
        stroke-width="1.5"
      />
      <ellipse
        cx="19.2"
        cy="14.3"
        rx="3.2"
        ry="4.1"
        transform="rotate(14 19.2 14.3)"
        fill="#A9C86A"
        stroke="currentColor"
        stroke-width="1.5"
      />
      <circle cx="12.2" cy="12.8" r="0.6" fill="currentColor" />
      <circle cx="13.9" cy="14.2" r="0.55" fill="currentColor" />
      <circle cx="19.6" cy="12.8" r="0.55" fill="currentColor" />
      <!-- Woven nest bowl -->
      <path
        d="M5.5 16.5C6.2 22.8 10.6 26.2 16 26.2C21.4 26.2 25.8 22.8 26.5 16.5C23.5 18.3 19.8 19 16 19C12.2 19 8.5 18.3 5.5 16.5Z"
        fill="#E8B85B"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <!-- Woven twig texture strokes -->
      <path
        d="M8.5 20.4C11.4 21.7 15.2 22 19.4 21.2M10.2 23.4C13.6 24.3 18.2 24.1 22.1 22.5M6.2 16.7L4.4 15.6M25.8 16.7L27.8 15.7"
        stroke="currentColor"
        stroke-width="1.35"
        stroke-linecap="round"
      />
    </svg>
  `;
}

export interface InfoPageOptions {
  readonly page: InfoPageId;
  readonly hasActiveSession: boolean;
  readonly sessionYear?: number | null;
  readonly locale?: SupportedLocale;
  readonly analyticsConsentState?: AnalyticsConsentState;
  readonly onGoHome: () => void;
  readonly onResumeSession: () => void;
  readonly onNavigatePage: (page: InfoPageId) => void;
  readonly onOpenAnalyticsPreferences?: () => void;
  readonly onGrantAnalyticsConsent?: () => void;
  readonly onDeclineAnalyticsConsent?: () => void;
  readonly onPortfolioLinkClick?: () => void;
}

function renderAboutSectionHtml(
  about: LocaleMessages['infoPages']['about']
): string {
  const paragraphsHtml = about.paragraphs
    .map(
      (paragraph) =>
        `<p class="text-sm text-[#32453F] leading-relaxed">${escapeHtml(paragraph)}</p>`
    )
    .join('');

  const linksHtml = about.links
    .map(
      (link) => `
        <a
          href="${escapeHtml(link.url)}"
          target="_blank"
          rel="noopener noreferrer"
          ${link.url.includes('noeliachalfoun.com') ? 'data-portfolio-link="author_site"' : ''}
          class="inline-flex items-center min-h-8 underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors"
        >${escapeHtml(link.label)}</a>
      `
    )
    .join('<span class="text-[#174B3A]/35" aria-hidden="true">&middot;</span>');

  return `
    <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-3.5">
      ${paragraphsHtml}
    </div>
    <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-2.5">
      <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(about.moreAboutMeTitle)}</h2>
      <nav aria-label="${escapeHtml(about.moreAboutMeTitle)}" class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
        ${linksHtml}
      </nav>
    </div>
  `;
}

function renderTermsAnalyticsPreferenceCard(
  consentState: AnalyticsConsentState,
  locale?: SupportedLocale
): string {
  const copy = getMessages(locale).analyticsConsent;
  const statusText = getConsentStatusText(consentState, locale);
  const isGranted = consentState === 'granted';
  const isDeclined = consentState === 'declined';

  return `
    <div id="info-analytics-preference-card" class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-3">
      <div class="space-y-1">
        <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(copy.infoCardTitle)}</h2>
        <p class="text-xs text-[#32453F]">
          <span class="font-bold text-[#174B3A]">${escapeHtml(copy.statusLabelPrefix)}:</span>
          <span id="info-analytics-status" class="ml-1 font-semibold text-[#202B27]">${escapeHtml(statusText)}</span>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          id="info-analytics-decline-btn"
          aria-pressed="${isDeclined ? 'true' : 'false'}"
          class="inline-flex items-center justify-center min-h-11 rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
            isDeclined
              ? 'border-[#174B3A] bg-[#174B3A]/12 text-[#174B3A]'
              : 'border-[#174B3A]/35 bg-transparent text-[#174B3A] hover:bg-[#174B3A]/10'
          }"
        >
          ${escapeHtml(copy.declineLabel)}
        </button>
        <button
          type="button"
          id="info-analytics-accept-btn"
          aria-pressed="${isGranted ? 'true' : 'false'}"
          class="inline-flex items-center justify-center min-h-11 rounded-full px-5 py-2 text-xs font-bold transition-colors cursor-pointer ${
            isGranted
              ? 'bg-[#154D38] text-[#FDF5E8] ring-2 ring-[#E8B85B]'
              : 'bg-[#154D38] hover:bg-[#1D6147] text-[#FDF5E8]'
          }"
        >
          ${escapeHtml(copy.acceptLabel)}
        </button>
      </div>
    </div>
  `;
}

export function renderInfoPage(
  container: HTMLElement,
  options: InfoPageOptions
): void {
  const {
    page,
    hasActiveSession,
    sessionYear,
    locale,
    analyticsConsentState = 'pending',
    onGoHome,
    onResumeSession,
    onNavigatePage,
    onOpenAnalyticsPreferences,
    onGrantAnalyticsConsent,
    onDeclineAnalyticsConsent,
    onPortfolioLinkClick
  } = options;

  const messages = getMessages(locale).infoPages;
  let pageTitle: string;
  let mainSectionHtml: string;

  if (page === 'about') {
    pageTitle = messages.about.title;
    mainSectionHtml = renderAboutSectionHtml(messages.about);
  } else {
    const pageContent =
      page === 'how-it-works' ? messages.howItWorks : messages.terms;

    const stickerLinkHtml = `<a href="${escapeHtml(messages.terms.stickerCollectionUrl)}" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors">${escapeHtml(messages.terms.stickerCollectionName)}</a>`;

    const sectionReplacements: Readonly<Record<string, string>> = {
      zipCode: '<code>.zip</code>',
      csvCode: '<code>.csv</code>',
      stickerLink: stickerLinkHtml
    };

    const sectionsHtml = pageContent.sections
      .map(
        (section) => `
          <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-2.5">
            <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(section.title)}</h2>
            <p class="text-sm text-[#32453F] leading-relaxed">
              ${formatHtmlTemplate(section.bodyTemplate, sectionReplacements)}
            </p>
          </div>
        `
      )
      .join('');

    const preferenceCardHtml =
      page === 'terms'
        ? renderTermsAnalyticsPreferenceCard(analyticsConsentState, locale)
        : '';

    pageTitle = pageContent.title;
    mainSectionHtml = `
      <p class="text-sm sm:text-base leading-relaxed text-[#32453F]">
        ${escapeHtml(pageContent.intro)}
      </p>
      ${sectionsHtml}
      ${preferenceCardHtml}
    `;
  }

  const returnLabel = sessionYear
    ? formatHtmlTemplate(messages.returnToStoryWithYearTemplate, {
        year: escapeHtml(String(sessionYear))
      })
    : escapeHtml(messages.returnToStoryTemplate);

  container.innerHTML = `
    <div class="min-h-dvh w-full flex flex-col justify-between bg-[#F3F2E9] text-[#202B27]">
      <header class="w-full max-w-2xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          id="info-home-btn"
          class="inline-flex items-center gap-2 min-h-11 rounded-full bg-[#FDF5E8] border border-[#174B3A]/20 px-3.5 py-2 text-xs font-bold text-[#174B3A] shadow-xs hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors cursor-pointer"
          aria-label="${escapeHtml(messages.homeAriaLabel)}"
        >
          ${renderNestHomeIcon('w-5 h-5 shrink-0')}
          <span>${escapeHtml(messages.homeLabel)}</span>
        </button>

        ${
          hasActiveSession
            ? `
          <button
            type="button"
            id="info-resume-btn"
            class="inline-flex items-center gap-1.5 min-h-11 rounded-full bg-[#154D38] hover:bg-[#1D6147] px-4 py-2 text-xs font-bold text-[#F3F2E9] shadow-sm transition-colors cursor-pointer"
          >
            <span>${returnLabel}</span>
          </button>
        `
            : ''
        }
      </header>

      <main class="flex-1 w-full max-w-2xl mx-auto px-5 py-6 space-y-6">
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight text-[#174B3A]">
          ${escapeHtml(pageTitle)}
        </h1>
        <section class="space-y-4">
          ${mainSectionHtml}
        </section>
      </main>

      ${renderGlobalFooter({ tone: 'ivory', locale })}
    </div>
  `;

  container
    .querySelector<HTMLButtonElement>('#info-home-btn')
    ?.addEventListener('click', onGoHome);

  container
    .querySelector<HTMLButtonElement>('#info-resume-btn')
    ?.addEventListener('click', onResumeSession);

  if (onGrantAnalyticsConsent) {
    container
      .querySelector<HTMLButtonElement>('#info-analytics-accept-btn')
      ?.addEventListener('click', onGrantAnalyticsConsent);
  }

  if (onDeclineAnalyticsConsent) {
    container
      .querySelector<HTMLButtonElement>('#info-analytics-decline-btn')
      ?.addEventListener('click', onDeclineAnalyticsConsent);
  }

  if (onPortfolioLinkClick) {
    container
      .querySelectorAll<HTMLAnchorElement>('a[data-portfolio-link="author_site"]')
      .forEach((link) => {
        link.addEventListener('click', () => {
          onPortfolioLinkClick();
        });
      });
  }

  bindGlobalFooterLinks(
    container,
    onNavigatePage,
    onOpenAnalyticsPreferences
  );
}
