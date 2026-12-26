import {
  escapeHtml,
  formatHtmlTemplate,
  getMessages,
  isSupportedLocale,
  type LocaleMessages,
  type SupportedLocale
} from '../../i18n';
import {
  getUserPreferences,
  isSpeciesNamePreference,
  setUserPreferences,
  SUPPORTED_SPECIES_PREFERENCES,
  type SpeciesNamePreference
} from '../../preferences';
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

export type RegionalCatalogLoadState = 'idle' | 'loading' | 'error';

export interface InfoPageOptions {
  readonly page: InfoPageId;
  readonly hasActiveSession: boolean;
  readonly sessionYear?: number | null;
  readonly locale?: SupportedLocale;
  readonly speciesNamePreference?: SpeciesNamePreference;
  readonly regionalCatalogLoadState?: RegionalCatalogLoadState;
  readonly analyticsConsentState?: AnalyticsConsentState;
  readonly onGoHome: () => void;
  readonly onResumeSession: () => void;
  readonly onNavigatePage: (page: InfoPageId) => void;
  readonly onInterfaceLocaleChange?: (locale: SupportedLocale) => void;
  readonly onSpeciesPreferenceChange?: (preference: SpeciesNamePreference) => void;
  readonly onRetryRegionalCatalog?: () => void;
  readonly onOpenAnalyticsPreferences?: () => void;
  readonly onGrantAnalyticsConsent?: () => void;
  readonly onDeclineAnalyticsConsent?: () => void;
  readonly onPortfolioLinkClick?: () => void;
}

function renderLinksHtml(
  links: readonly { readonly label: string; readonly url: string }[]
): string {
  return links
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

  return `
    <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-3.5">
      ${paragraphsHtml}
    </div>
    <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-2.5">
      <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(about.moreAboutMeTitle)}</h2>
      <nav aria-label="${escapeHtml(about.moreAboutMeTitle)}" class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
        ${renderLinksHtml(about.links)}
      </nav>
    </div>
  `;
}

function renderTermsAnalyticsPreferenceCard(
  consentState: AnalyticsConsentState,
  locale?: SupportedLocale
): string {
  const messages = getMessages(locale);
  const copy = messages.analyticsConsent;
  const section = messages.infoPages.terms.usageAnalyticsAndPrivacy;
  const statusText = getConsentStatusText(consentState, locale);
  const isGranted = consentState === 'granted';
  const isDeclined = consentState === 'declined';

  return `
    <div id="info-analytics-preference-card" class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-3.5">
      <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(section.title)}</h2>
      <p class="text-sm text-[#32453F] leading-relaxed">
        ${escapeHtml(section.whatWeMeasure)}
      </p>
      <p class="text-sm text-[#32453F] leading-relaxed">
        ${escapeHtml(section.whatIsNeverTransmitted)}
      </p>
      <div class="pt-1 border-t border-[#174B3A]/10 space-y-2.5">
        <p class="text-sm text-[#32453F] leading-relaxed">
          ${escapeHtml(section.yourChoice)}
        </p>
        <p class="text-xs text-[#32453F]">
          <span class="font-bold text-[#174B3A]">${escapeHtml(copy.statusLabelPrefix)}:</span>
          <span id="info-analytics-status" class="ml-1 font-semibold text-[#202B27]">${escapeHtml(statusText)}</span>
        </p>
        <div class="flex flex-wrap items-center gap-2.5 pt-0.5">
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
    </div>
  `;
}

function renderHowItWorksLanguagePreferencesControls(
  langPrefs: LocaleMessages['infoPages']['howItWorks']['languagePreferences'],
  activeLocale: SupportedLocale,
  activeSpeciesPreference: SpeciesNamePreference,
  regionalCatalogLoadState: RegionalCatalogLoadState
): string {
  const interfaceLocales: readonly SupportedLocale[] = ['en', 'es-419'];
  const interfaceOptionsHtml = interfaceLocales
    .map((loc) => {
      const isSelected = loc === activeLocale;
      const label = langPrefs.interfaceLanguageOptions[loc];
      return `<option value="${escapeHtml(loc)}"${isSelected ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    })
    .join('');

  const speciesOptionsHtml = SUPPORTED_SPECIES_PREFERENCES.map((pref) => {
    const isSelected = pref === activeSpeciesPreference;
    const label = langPrefs.commonNameLanguageOptions[pref];
    return `<option value="${escapeHtml(pref)}"${isSelected ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  }).join('');

  let regionalStatusHtml = '';
  if (regionalCatalogLoadState === 'loading') {
    regionalStatusHtml = `
      <p id="regional-catalog-status" role="status" aria-live="polite" class="text-xs font-medium text-[#174B3A] flex items-center gap-1.5">
        <span>${escapeHtml(langPrefs.regionalLoadingNote)}</span>
      </p>
    `;
  } else if (regionalCatalogLoadState === 'error') {
    regionalStatusHtml = `
      <div id="regional-catalog-error" role="status" aria-live="polite" class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#174B3A]/8 border border-[#174B3A]/20 px-3 py-2 text-xs text-[#202B27]">
        <span>${escapeHtml(langPrefs.regionalErrorNote)}</span>
        <button
          type="button"
          id="retry-regional-catalog-btn"
          class="inline-flex items-center justify-center min-h-8 rounded-full bg-[#154D38] hover:bg-[#1D6147] px-3 py-1 text-xs font-bold text-[#FDF5E8] transition-colors cursor-pointer"
        >
          ${escapeHtml(langPrefs.regionalRetryLabel)}
        </button>
      </div>
    `;
  }

  return `
    <div id="how-it-works-language-preferences" class="pt-3 border-t border-[#174B3A]/10 space-y-3.5">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="flex flex-col gap-1.5">
          <label
            for="interface-language-select"
            class="text-xs font-extrabold uppercase tracking-wider text-[#174B3A]"
          >
            ${escapeHtml(langPrefs.interfaceLanguageLabel)}
          </label>
          <p id="interface-language-hint" class="text-xs text-[#32453F] leading-snug">
            ${escapeHtml(langPrefs.interfaceLanguageHint)}
          </p>
          <div class="relative mt-auto">
            <select
              id="interface-language-select"
              name="interfaceLocale"
              aria-describedby="interface-language-hint auto-save-preferences-note"
              class="w-full min-h-12 appearance-none rounded-xl bg-white border border-[#174B3A]/35 pl-3.5 pr-9 py-2.5 text-base sm:text-sm font-semibold text-[#202B27] shadow-2xs hover:border-[#174B3A] transition-colors cursor-pointer"
            >
              ${interfaceOptionsHtml}
            </select>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
              class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#174B3A]"
            >
              <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label
            for="common-name-language-select"
            class="text-xs font-extrabold uppercase tracking-wider text-[#174B3A]"
          >
            ${escapeHtml(langPrefs.commonNameLanguageLabel)}
          </label>
          <p id="common-name-language-hint" class="text-xs text-[#32453F] leading-snug">
            ${escapeHtml(langPrefs.commonNameLanguageHint)}
          </p>
          <div class="relative mt-auto">
            <select
              id="common-name-language-select"
              name="speciesNamePreference"
              aria-describedby="common-name-language-hint auto-save-preferences-note"
              class="w-full min-h-12 appearance-none rounded-xl bg-white border border-[#174B3A]/35 pl-3.5 pr-9 py-2.5 text-base sm:text-sm font-semibold text-[#202B27] shadow-2xs hover:border-[#174B3A] transition-colors cursor-pointer"
            >
              ${speciesOptionsHtml}
            </select>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
              class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#174B3A]"
            >
              <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      ${regionalStatusHtml}

      <p id="auto-save-preferences-note" class="text-xs text-[#32453F]/85 flex items-center gap-1.5">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
          class="w-3.5 h-3.5 shrink-0 text-[#438222]"
        >
          <path d="M3 8.5L6.2 11.5L13 4.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>${escapeHtml(langPrefs.autoSaveNote)}</span>
      </p>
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
    speciesNamePreference,
    regionalCatalogLoadState = 'idle',
    analyticsConsentState = 'pending',
    onGoHome,
    onResumeSession,
    onNavigatePage,
    onInterfaceLocaleChange,
    onSpeciesPreferenceChange,
    onRetryRegionalCatalog,
    onOpenAnalyticsPreferences,
    onGrantAnalyticsConsent,
    onDeclineAnalyticsConsent,
    onPortfolioLinkClick
  } = options;

  const currentPrefs = getUserPreferences();
  const activeLocale = locale ?? currentPrefs.interfaceLocale;
  const activeSpeciesPreference =
    speciesNamePreference ?? currentPrefs.speciesNamePreference;

  const messages = getMessages(activeLocale).infoPages;
  let pageTitle: string;
  let mainSectionHtml: string;

  if (page === 'about') {
    pageTitle = messages.about.title;
    mainSectionHtml = renderAboutSectionHtml(messages.about);
  } else if (page === 'how-it-works') {
    const pageContent = messages.howItWorks;
    const downloadLinkHtml = `<a href="${escapeHtml(messages.howItWorks.ebirdDownloadUrl)}" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors">${escapeHtml(messages.howItWorks.ebirdDownloadLabel)}</a>`;

    const sectionReplacements: Readonly<Record<string, string>> = {
      zipCode: '<code>.zip</code>',
      csvCode: '<code>.csv</code>',
      downloadLink: downloadLinkHtml
    };

    const sectionsHtml = pageContent.sections
      .map((section, idx) => {
        const languageControlsHtml =
          idx === 2
            ? renderHowItWorksLanguagePreferencesControls(
                pageContent.languagePreferences,
                activeLocale,
                activeSpeciesPreference,
                regionalCatalogLoadState
              )
            : '';
        return `
          <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-2.5">
            <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(section.title)}</h2>
            <p class="text-sm text-[#32453F] leading-relaxed">
              ${formatHtmlTemplate(section.bodyTemplate, sectionReplacements)}
            </p>
            ${languageControlsHtml}
          </div>
        `;
      })
      .join('');

    pageTitle = pageContent.title;
    mainSectionHtml = `
      <p class="text-sm sm:text-base leading-relaxed text-[#32453F]">
        ${escapeHtml(pageContent.intro)}
      </p>
      ${sectionsHtml}
    `;
  } else {
    const pageContent = messages.terms;
    const stickerLinkHtml = `<a href="${escapeHtml(messages.terms.stickerCollectionUrl)}" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors">${escapeHtml(messages.terms.stickerCollectionName)}</a>`;
    const backgroundsLinkHtml = `<a href="${escapeHtml(messages.terms.backgroundsCredit.linkUrl)}" target="_blank" rel="noopener noreferrer" class="underline font-semibold text-[#174B3A] hover:text-[#438222] transition-colors">${escapeHtml(messages.terms.backgroundsCredit.linkLabel)}</a>`;

    const sectionReplacements: Readonly<Record<string, string>> = {
      stickerLink: stickerLinkHtml,
      backgroundsLink: backgroundsLinkHtml
    };

    const renderSectionCard = (
      section?: LocaleMessages['infoPages']['terms']['sections'][number],
      extraContentHtml = ''
    ): string => {
      if (!section) return '';
      return `
        <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-2.5">
          <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(section.title)}</h2>
          <p class="text-sm text-[#32453F] leading-relaxed">
            ${formatHtmlTemplate(section.bodyTemplate, sectionReplacements)}
          </p>
          ${extraContentHtml}
        </div>
      `;
    };

    const backgroundsCreditHtml = `
      <p class="text-sm text-[#32453F] leading-relaxed">
        ${formatHtmlTemplate(pageContent.backgroundsCredit.bodyTemplate, sectionReplacements)}
      </p>
    `;

    const independentProjectHtml = renderSectionCard(pageContent.sections[0]);
    const clientSideAccuracyHtml = renderSectionCard(pageContent.sections[1]);
    const usageAnalyticsAndPrivacyHtml = renderTermsAnalyticsPreferenceCard(
      analyticsConsentState,
      activeLocale
    );
    const artworkCreditsHtml = renderSectionCard(
      pageContent.sections[2],
      backgroundsCreditHtml
    );

    const contactCardHtml = `
      <div class="rounded-2xl bg-[#FDF5E8] border border-[#174B3A]/15 p-5 space-y-2.5">
        <h2 class="text-base font-extrabold text-[#174B3A]">${escapeHtml(messages.terms.contact.title)}</h2>
        <p class="text-sm text-[#32453F] leading-relaxed">
          ${escapeHtml(messages.terms.contact.description)}
        </p>
        <nav aria-label="${escapeHtml(messages.terms.contact.title)}" class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
          ${renderLinksHtml(messages.about.links)}
        </nav>
      </div>
    `;

    pageTitle = pageContent.title;
    mainSectionHtml = `
      <p class="text-sm sm:text-base leading-relaxed text-[#32453F]">
        ${escapeHtml(pageContent.intro)}
      </p>
      ${independentProjectHtml}
      ${clientSideAccuracyHtml}
      ${usageAnalyticsAndPrivacyHtml}
      ${artworkCreditsHtml}
      ${contactCardHtml}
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

      ${renderGlobalFooter({ tone: 'ivory', locale: activeLocale })}
    </div>
  `;

  container
    .querySelector<HTMLButtonElement>('#info-home-btn')
    ?.addEventListener('click', onGoHome);

  container
    .querySelector<HTMLButtonElement>('#info-resume-btn')
    ?.addEventListener('click', onResumeSession);

  const interfaceSelect = container.querySelector<HTMLSelectElement>(
    '#interface-language-select'
  );
  interfaceSelect?.addEventListener('change', (ev) => {
    const rawValue =
      (ev.currentTarget as HTMLSelectElement | null)?.value ?? interfaceSelect.value;
    if (isSupportedLocale(rawValue)) {
      if (onInterfaceLocaleChange) {
        onInterfaceLocaleChange(rawValue);
      } else {
        setUserPreferences({ interfaceLocale: rawValue });
      }
    }
  });

  const speciesSelect = container.querySelector<HTMLSelectElement>(
    '#common-name-language-select'
  );
  speciesSelect?.addEventListener('change', (ev) => {
    const rawValue =
      (ev.currentTarget as HTMLSelectElement | null)?.value ?? speciesSelect.value;
    if (isSpeciesNamePreference(rawValue)) {
      if (onSpeciesPreferenceChange) {
        onSpeciesPreferenceChange(rawValue);
      } else {
        setUserPreferences({ speciesNamePreference: rawValue });
      }
    }
  });

  container
    .querySelector<HTMLButtonElement>('#retry-regional-catalog-btn')
    ?.addEventListener('click', () => {
      if (onRetryRegionalCatalog) {
        onRetryRegionalCatalog();
      } else {
        const current = getUserPreferences();
        setUserPreferences({ speciesNamePreference: current.speciesNamePreference });
      }
    });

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
