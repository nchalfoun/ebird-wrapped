/**
 * Module 10 — 404 Not Found Page Component
 *
 * Reuses the existing eBird Wrapped landing page as its visual template:
 * - Upper Scene: Sky, clouds, flying birds & tropical foliage (landing-sky)
 * - Lower Scene: Walking bird, hummingbird & ground flora (landing-ground)
 * - Container & Background: Warm Ivory (#FDF5E8), exact shell, responsive clamps
 * - Central Content: Replaces the main landing block with the approved 404
 *   number, title, description, and return CTA, followed by the landing footer.
 */

import {
  escapeHtml,
  getMessages,
  type SupportedLocale
} from '../../i18n';
import {
  getActiveTheme,
  resolveAssetUrl,
  type ThemeId
} from '../../themes';
import { renderSceneHtml } from './landingPage';
import {
  bindGlobalFooterLinks,
  renderGlobalFooter,
  type InfoPageId
} from './siteFooter';

export interface NotFoundPageOptions {
  readonly locale?: SupportedLocale;
  readonly themeId?: ThemeId | string;
  readonly onGoHome: () => void;
  readonly onNavigatePage?: (page: InfoPageId) => void;
  readonly onOpenAnalyticsPreferences?: () => void;
}

export function renderNotFoundPage(
  container: HTMLElement,
  options: NotFoundPageOptions
): void {
  const {
    locale,
    themeId,
    onGoHome,
    onNavigatePage,
    onOpenAnalyticsPreferences
  } = options;

  const theme = getActiveTheme(themeId);

  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-theme', theme.id);
    document.body.setAttribute('data-theme', theme.id);
  }

  const isOriginalTheme =
    theme.id === 'original' &&
    theme.sky.mode === 'strip' &&
    theme.ground.mode === 'strip';

  const landingMessages = getMessages(locale).landing;
  const messages = getMessages(locale).notFound;

  const skyMobileUrl = isOriginalTheme
    ? resolveAssetUrl(theme.sky.mobileSrc)
    : '';
  const skyWideUrl = isOriginalTheme
    ? resolveAssetUrl(theme.sky.desktopWideSrc)
    : '';
  const groundMobileUrl = isOriginalTheme
    ? resolveAssetUrl(theme.ground.mobileSrc)
    : '';
  const groundWideUrl = isOriginalTheme
    ? resolveAssetUrl(theme.ground.desktopWideSrc)
    : '';

  const skySceneHtml = isOriginalTheme
    ? `
        <picture class="block w-full">
          <source media="(min-width: 1024px)" srcset="${escapeHtml(skyWideUrl)}" width="2200" height="355" />
          <img
            src="${escapeHtml(skyMobileUrl)}"
            alt="${escapeHtml(landingMessages.skyAlt)}"
            class="block w-full h-auto" width="1050" height="365"
            loading="eager"
            fetchpriority="high"
            decoding="async"
          />
        </picture>
      `
    : renderSceneHtml(theme.sky, landingMessages.skyAlt, true);

  const groundSceneHtml = isOriginalTheme
    ? `
        <picture class="block w-full">
          <source media="(min-width: 1024px)" srcset="${escapeHtml(groundWideUrl)}" width="2640" height="490" />
          <img
            src="${escapeHtml(groundMobileUrl)}"
            alt="${escapeHtml(landingMessages.groundAlt)}"
            class="block w-full h-auto" width="1050" height="498"
            loading="eager"
            fetchpriority="auto"
            decoding="async"
          />
        </picture>
      `
    : renderSceneHtml(theme.ground, landingMessages.groundAlt, false);

  container.innerHTML = `
    <div
      id="landing-container"
      data-theme="${escapeHtml(theme.id)}"
      class="w-full overflow-x-hidden flex flex-col bg-[#FDF5E8] text-[#202B27] select-none"
      aria-label="404 - ${escapeHtml(messages.title)}"
    >
      <main class="landing-shell relative min-h-dvh w-full flex flex-col justify-between">
        <!-- Upper Scene: Sky, Clouds, Flying Birds & Tropical Foliage -->
        <header class="landing-sky relative w-full shrink-0 z-0 pointer-events-none select-none overflow-hidden ${escapeHtml(theme.sky.containerClassName ?? '')}">
          ${skySceneHtml}
        </header>

        <!-- Central Content Area (Replaces headline through privacy statement with 404 content) -->
        <section
          id="landing-content"
          class="landing-content relative z-10 flex-1 flex flex-col items-center justify-center text-center px-5 my-auto max-w-xl mx-auto w-full"
        >
          <!-- 404 Master Headline -->
          <h1 class="landing-title flex flex-col items-center tracking-tight text-center">
            <span class="landing-title-emphasis block text-[#174B3A] font-black">${escapeHtml(messages.number)}</span>
            <span class="landing-title-lead block text-[#397B58] font-bold mt-1 sm:mt-1.5 max-w-md">${escapeHtml(messages.title)}</span>
          </h1>

          <!-- 404 Description -->
          <p class="landing-subtitle text-[#32453F] font-medium leading-snug">
            ${escapeHtml(messages.description)}
          </p>

          <!-- 404 Action Button & Reusable Landing Footer -->
          <div class="landing-cta-group flex flex-col items-center w-full">
            <button
              type="button"
              id="not-found-back-btn"
              class="landing-cta-btn group inline-flex items-center justify-center gap-2.5 max-w-full rounded-full bg-[#154D38] hover:bg-[#1D6147] active:scale-[0.98] transition-all shadow-lg shadow-[#154D38]/20 text-white font-bold cursor-pointer focus-visible:outline-3 focus-visible:outline-[#E8B85B] focus-visible:outline-offset-3"
            >
              <span>${escapeHtml(messages.button)}</span>
            </button>

            <!-- Unified Footer Block -->
            <div
              id="landing-supporting-block"
              class="landing-supporting-block w-full max-w-xl mx-auto text-center select-text"
            >
              ${renderGlobalFooter({ tone: 'landing', locale })}
            </div>
          </div>
        </section>

        <!-- Lower Scene: Clean Ground Illustration (Walking Bird, Hummingbird, Flora) -->
        <div class="landing-ground relative w-full shrink-0 z-0 pointer-events-none select-none overflow-hidden ${escapeHtml(theme.ground.containerClassName ?? '')}">
          ${groundSceneHtml}
        </div>
      </main>
    </div>
  `;

  container
    .querySelector<HTMLButtonElement>('#not-found-back-btn')
    ?.addEventListener('click', onGoHome);

  bindGlobalFooterLinks(
    container,
    onNavigatePage,
    onOpenAnalyticsPreferences
  );
}
