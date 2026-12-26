import {
  escapeHtml,
  getMessages,
  type SupportedLocale
} from '../../i18n';
import { getUserPreferences } from '../../preferences';
import type {
  AnalyticsConsentState,
  IAnalyticsService
} from '../../types/analytics';

export function getConsentStatusText(
  consentState: AnalyticsConsentState,
  locale?: SupportedLocale
): string {
  const copy = getMessages(locale).analyticsConsent;
  if (consentState === 'granted') {
    return copy.statusGranted;
  }
  if (consentState === 'declined') {
    return copy.statusDeclined;
  }
  return copy.statusPending;
}

/**
 * Renders the non-blocking consent banner when consent is `pending`.
 * Returns an empty string once the user has accepted or declined.
 */
export function renderConsentBannerHtml(
  consentState: AnalyticsConsentState,
  locale?: SupportedLocale
): string {
  if (consentState !== 'pending') {
    return '';
  }

  const copy = getMessages(locale).analyticsConsent;

  return `
    <aside
      id="analytics-consent-banner"
      aria-label="${escapeHtml(copy.bannerAriaLabel)}"
      aria-labelledby="analytics-consent-banner-title"
      class="fixed bottom-3 inset-x-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-full sm:max-w-sm z-40 rounded-2xl bg-[#FDF5E8]/98 text-[#202B27] border-2 border-[#174B3A]/25 p-4 shadow-2xl backdrop-blur-sm"
    >
      <div class="space-y-2.5">
        <div class="space-y-1">
          <h2
            id="analytics-consent-banner-title"
            class="text-sm font-extrabold tracking-tight text-[#174B3A]"
          >
            ${escapeHtml(copy.bannerTitle)}
          </h2>
          <p class="text-xs leading-relaxed text-[#32453F]">
            ${escapeHtml(copy.bannerDescription)}
          </p>
          <p class="text-[11px] leading-snug font-semibold text-[#174B3A]">
            ${escapeHtml(copy.bannerPrivacyNote)}
            <a
              href="#/terms"
              data-consent-learn-more="terms"
              class="underline font-bold text-[#174B3A] hover:text-[#438222] ml-1 transition-colors"
            >${escapeHtml(copy.settingsLinkLabel)}</a>
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-0.5">
          <button
            type="button"
            id="analytics-consent-decline-btn"
            class="flex-1 sm:flex-initial inline-flex items-center justify-center min-h-11 rounded-full border border-[#174B3A]/35 bg-transparent hover:bg-[#174B3A]/10 px-4 py-2 text-xs font-bold text-[#174B3A] transition-colors cursor-pointer"
          >
            ${escapeHtml(copy.declineLabel)}
          </button>
          <button
            type="button"
            id="analytics-consent-accept-btn"
            class="flex-1 sm:flex-initial inline-flex items-center justify-center min-h-11 rounded-full bg-[#154D38] hover:bg-[#1D6147] px-5 py-2 text-xs font-bold text-[#FDF5E8] shadow-sm transition-colors cursor-pointer"
          >
            ${escapeHtml(copy.acceptLabel)}
          </button>
        </div>
      </div>
    </aside>
  `;
}

export interface ConsentUiMountOptions {
  readonly mountParent: HTMLElement;
  readonly analyticsService: IAnalyticsService;
  readonly locale?: SupportedLocale;
  readonly onConsentUpdated?: () => void;
  readonly onLearnMore?: () => void;
}

export interface ConsentUiController {
  sync(): void;
  openPreferences(): void;
  destroy(): void;
}

export function mountConsentUi(
  options: ConsentUiMountOptions
): ConsentUiController {
  const {
    mountParent,
    analyticsService,
    locale,
    onConsentUpdated,
    onLearnMore
  } = options;

  const doc = mountParent.ownerDocument ?? document;
  let host = mountParent.querySelector<HTMLElement>('#analytics-consent-root');
  if (!host) {
    host = doc.createElement('div');
    host.id = 'analytics-consent-root';
    mountParent.appendChild(host);
  }

  const renderUi = (): void => {
    const consentState = analyticsService.getConsentState();
    const activeLocale = locale ?? getUserPreferences().interfaceLocale;
    host!.innerHTML = renderConsentBannerHtml(consentState, activeLocale);

    host!
      .querySelector<HTMLButtonElement>('#analytics-consent-accept-btn')
      ?.addEventListener('click', () => {
        analyticsService.grantConsent();
        renderUi();
        onConsentUpdated?.();
      });

    host!
      .querySelector<HTMLButtonElement>('#analytics-consent-decline-btn')
      ?.addEventListener('click', () => {
        analyticsService.declineConsent();
        renderUi();
        onConsentUpdated?.();
      });

    host!
      .querySelector<HTMLAnchorElement>('a[data-consent-learn-more="terms"]')
      ?.addEventListener('click', (ev) => {
        if (onLearnMore) {
          ev.preventDefault();
          onLearnMore();
        }
      });
  };

  renderUi();

  const maybeSubscribable = analyticsService as IAnalyticsService & {
    subscribeConsentChange?: (
      listener: (state: unknown) => void
    ) => () => void;
  };
  const unsubscribe =
    typeof maybeSubscribable.subscribeConsentChange === 'function'
      ? maybeSubscribable.subscribeConsentChange(() => {
          renderUi();
        })
      : null;

  return {
    sync: () => {
      renderUi();
    },
    openPreferences: () => {
      onLearnMore?.();
    },
    destroy: () => {
      unsubscribe?.();
      host?.remove();
    }
  };
}
