/**
 * Module 10 — Landing Page Component
 *
 * Implements the approved eBird Wrapped landing page with full responsive fidelity:
 * - Mobile / Tablet Portrait (<1024px): Master vertical composition (landing-sky + landing-ground)
 * - Tablet Landscape / Desktop (1024px+): Horizontally extended sky & ground environments
 * - Central Content: Localization-ready HTML typography, pill CTA, upload integration,
 *   and a single unified supporting text & footer block directly below the CTA
 * - Warm Ivory surface (#FDF5E8) framing clean artwork without text baked into images
 */

import {
  escapeHtml,
  formatHtmlTemplate,
  getMessages,
  type SupportedLocale
} from '../../i18n';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from './siteFooter';

export interface LandingPageOptions {
  isLoading: boolean;
  errorMessage: string | null;
  hasActiveSession?: boolean;
  activeSessionYear?: number | null;
  locale?: SupportedLocale;
  onFileSelected: (file: File) => void;
  onResumeSession?: () => void;
  onNavigateInfoPage?: (page: InfoPageId) => void;
  onOpenAnalyticsPreferences?: () => void;
}

function getLandingAssetUrl(filename: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}assets/landing/${filename}`;
}

export function renderLandingPage(
  container: HTMLElement,
  options: LandingPageOptions
): void {
  const {
    isLoading,
    errorMessage,
    hasActiveSession = false,
    activeSessionYear = null,
    locale,
    onFileSelected,
    onResumeSession,
    onNavigateInfoPage,
    onOpenAnalyticsPreferences
  } = options;

  const messages = getMessages(locale).landing;
  const skyMobileUrl = getLandingAssetUrl('landing-sky.png');
  const skyWideUrl = getLandingAssetUrl('landing-sky-wide.png');
  const groundMobileUrl = getLandingAssetUrl('landing-ground.png');
  const groundWideUrl = getLandingAssetUrl('landing-ground-wide.png');

  const resumeLabelHtml = activeSessionYear
    ? formatHtmlTemplate(messages.resumeSessionWithYearTemplate, {
        year: escapeHtml(String(activeSessionYear))
      })
    : escapeHtml(messages.resumeSessionTemplate);

  container.innerHTML = `
    <div
      id="landing-container"
      class="w-full overflow-x-hidden flex flex-col bg-[#FDF5E8] text-[#202B27] select-none"
      aria-label="${escapeHtml(messages.pageAriaLabel)}"
    >
      <main class="landing-shell relative min-h-dvh w-full flex flex-col justify-between">
      <!-- Upper Scene: Sky, Clouds, Flying Birds & Tropical Foliage -->
      <header class="landing-sky relative w-full shrink-0 z-0 pointer-events-none select-none overflow-hidden">
        <picture class="block w-full">
          <source media="(min-width: 1024px)" srcset="${escapeHtml(skyWideUrl)}" />
          <img
            src="${escapeHtml(skyMobileUrl)}"
            alt="${escapeHtml(messages.skyAlt)}"
            class="block w-full h-auto"
            loading="eager"
            decoding="async"
          />
        </picture>
      </header>

      <!-- Central Content Area -->
      <section
        id="landing-content"
        class="landing-content relative z-10 flex-1 flex flex-col items-center justify-center text-center px-5 my-auto max-w-xl mx-auto w-full"
      >
        <!-- Master Headline -->
        <h1 class="landing-title flex flex-col items-center tracking-tight text-center">
          <span class="landing-title-lead block text-[#174B3A] font-bold">${escapeHtml(messages.titleLines[0])}</span>
          <span class="landing-title-emphasis block text-[#397B58] font-black">${escapeHtml(messages.titleLines[1])}</span>
        </h1>

        <!-- Approved Subtitle -->
        <p class="landing-subtitle text-[#32453F] font-medium leading-snug">
          ${escapeHtml(messages.subtitle)}
        </p>

        <!-- Primary Pill CTA Button & Unified Supporting Block -->
        <div class="landing-cta-group flex flex-col items-center w-full">
          <button
            type="button"
            id="create-wrapped-cta"
            ${isLoading ? 'disabled aria-busy="true"' : ''}
            class="landing-cta-btn group inline-flex items-center justify-center gap-2.5 max-w-full rounded-full bg-[#154D38] hover:bg-[#1D6147] active:scale-[0.98] transition-all shadow-lg shadow-[#154D38]/20 text-white font-bold cursor-pointer focus-visible:outline-3 focus-visible:outline-[#E8B85B] focus-visible:outline-offset-3 disabled:opacity-75 disabled:cursor-wait"
            aria-label="${escapeHtml(messages.ctaAriaLabel)}"
          >
            ${
              isLoading
                ? `
              <svg class="animate-spin h-5 w-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
              </svg>
              <span>${escapeHtml(messages.ctaLoadingLabel)}</span>
            `
                : `
              <svg
                class="w-5 h-5 shrink-0 stroke-[2.5] text-white transition-transform group-hover:-translate-y-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke-linecap="round" stroke-linejoin="round"></path>
                <polyline points="17 8 12 3 7 8" stroke-linecap="round" stroke-linejoin="round"></polyline>
                <line x1="12" y1="3" x2="12" y2="15" stroke-linecap="round" stroke-linejoin="round"></line>
              </svg>
              <span>${escapeHtml(messages.ctaLabel)}</span>
            `
            }
          </button>

          <!-- Hidden Native File Input -->
          <input
            id="ebird-file-input"
            name="ebirdExportFile"
            type="file"
            accept=".zip,.csv,application/zip,text/csv"
            class="sr-only"
            tabindex="-1"
            aria-hidden="true"
          />

          <!-- Upload Status, Preserved Session Shortcut & Accessible Error Live Region -->
          <div
            id="upload-status"
            aria-live="polite"
            class="${errorMessage || hasActiveSession ? 'mt-2.5 ' : ''}max-w-sm w-full text-xs text-center space-y-2"
          >
            ${
              hasActiveSession && !isLoading
                ? `
              <div>
                <button
                  type="button"
                  id="resume-story-btn"
                  class="inline-flex items-center justify-center min-h-11 rounded-full bg-[#FDF5E8]/95 border border-[#174B3A]/30 px-4 py-1.5 text-xs font-bold text-[#174B3A] hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors shadow-xs cursor-pointer"
                >
                  ${resumeLabelHtml}
                </button>
              </div>
            `
                : ''
            }
            ${
              errorMessage
                ? `
              <div class="rounded-xl bg-[#202B27] border border-[#E8B85B]/60 text-[#E8B85B] p-3 text-xs font-medium shadow-md">
                ${escapeHtml(errorMessage)}
              </div>
            `
                : ''
            }
          </div>

          <!-- Unified Supporting Information, Trust Signals & Reusable Footer Block -->
          <div
            id="landing-supporting-block"
            class="landing-supporting-block w-full max-w-xl mx-auto text-center select-text"
            aria-label="${escapeHtml(messages.supportingBlockAriaLabel)}"
          >
            <p class="landing-note font-semibold text-[#174B3A] tracking-wide">
              ${escapeHtml(messages.trustSignals)}
            </p>
            <p class="landing-privacy text-[#32453F] font-medium leading-snug">
              ${escapeHtml(messages.privacyStatement)}
            </p>
            ${renderGlobalFooter({ tone: 'landing', locale })}
          </div>
        </div>
      </section>

      <!-- Lower Scene: Clean Ground Illustration (Walking Bird, Hummingbird, Flora) -->
      <div class="landing-ground relative w-full shrink-0 z-0 pointer-events-none select-none overflow-hidden">
        <picture class="block w-full">
          <source media="(min-width: 1024px)" srcset="${escapeHtml(groundWideUrl)}" />
          <img
            src="${escapeHtml(groundMobileUrl)}"
            alt="${escapeHtml(messages.groundAlt)}"
            class="block w-full h-auto"
            loading="eager"
            decoding="async"
          />
        </picture>
      </div>
      </main>
    </div>
  `;

  bindGlobalFooterLinks(
    container,
    onNavigateInfoPage,
    onOpenAnalyticsPreferences
  );

  if (hasActiveSession && onResumeSession && !isLoading) {
    container
      .querySelector<HTMLButtonElement>('#resume-story-btn')
      ?.addEventListener('click', () => {
        onResumeSession();
      });
  }

  // Bind interactive triggers
  const ctaButton = container.querySelector<HTMLButtonElement>('#create-wrapped-cta');
  const fileInput = container.querySelector<HTMLInputElement>('#ebird-file-input');
  const landingMain = container.querySelector<HTMLElement>('#landing-container');

  if (ctaButton && fileInput && !isLoading) {
    ctaButton.addEventListener('click', (e) => {
      e.preventDefault();
      fileInput.click();
    });

    fileInput.addEventListener('change', () => {
      const selected = fileInput.files?.[0];
      if (selected) {
        onFileSelected(selected);
      }
    });
  }

  // Drag and drop interaction on the landing surface
  if (landingMain && !isLoading) {
    const preventDefaults = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
      landingMain.addEventListener(eventName, preventDefaults as EventListener);
    });

    landingMain.addEventListener('dragover', () => {
      ctaButton?.classList.add('scale-[1.03]', 'ring-4', 'ring-[#438222]/40');
    });

    landingMain.addEventListener('dragleave', (e) => {
      if (!landingMain.contains((e as DragEvent).relatedTarget as Node)) {
        ctaButton?.classList.remove('scale-[1.03]', 'ring-4', 'ring-[#438222]/40');
      }
    });

    landingMain.addEventListener('drop', (e: DragEvent) => {
      ctaButton?.classList.remove('scale-[1.03]', 'ring-4', 'ring-[#438222]/40');
      const droppedFile = e.dataTransfer?.files?.[0];
      if (droppedFile) {
        onFileSelected(droppedFile);
      }
    });
  }
}
