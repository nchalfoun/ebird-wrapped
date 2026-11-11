import {
  escapeHtml,
  getMessages,
  type SupportedLocale
} from '../../i18n';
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

/**
 * Renders the native `<dialog>` used to review or change analytics consent at any time.
 */
export function renderAnalyticsPreferencesDialogHtml(
  consentState: AnalyticsConsentState,
  locale?: SupportedLocale
): string {
  const copy = getMessages(locale).analyticsConsent;
  const statusText = getConsentStatusText(consentState, locale);
  const isGranted = consentState === 'granted';
  const isDeclined = consentState === 'declined';

  return `
    <dialog
      id="analytics-preferences-dialog"
      aria-labelledby="analytics-preferences-title"
      closedby="any"
      class="m-auto w-[min(92vw,26rem)] rounded-3xl bg-[#FDF5E8] text-[#202B27] border border-[#174B3A]/20 p-5 shadow-2xl"
    >
      <div class="flex items-center justify-between gap-3 pb-3 border-b border-[#174B3A]/15">
        <h2
          id="analytics-preferences-title"
          class="text-base font-extrabold text-[#174B3A]"
        >
          ${escapeHtml(copy.dialogTitle)}
        </h2>
        <button
          type="button"
          id="close-analytics-preferences-btn"
          aria-label="${escapeHtml(copy.dialogCloseAriaLabel)}"
          class="inline-flex items-center justify-center min-w-11 min-h-11 rounded-full border border-[#174B3A]/20 text-[#174B3A] hover:bg-[#174B3A] hover:text-[#F3F2E9] transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" stroke-linecap="round" />
            <line x1="6" y1="6" x2="18" y2="18" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <div class="pt-3.5 space-y-3 text-xs leading-relaxed text-[#32453F]">
        <div class="rounded-xl bg-[#F3F2E9] border border-[#174B3A]/15 px-3.5 py-2.5">
          <span class="font-bold text-[#174B3A]">${escapeHtml(copy.statusLabelPrefix)}:</span>
          <span id="analytics-preferences-status" class="ml-1 font-semibold text-[#202B27]">
            ${escapeHtml(statusText)}
          </span>
        </div>

        <p>${escapeHtml(copy.dialogDescription)}</p>

        <p class="font-semibold text-[#174B3A]">
          ${escapeHtml(copy.dialogPrivacyGuarantee)}
        </p>

        <div class="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            id="analytics-pref-decline-btn"
            aria-pressed="${isDeclined ? 'true' : 'false'}"
            class="flex-1 inline-flex items-center justify-center min-h-11 rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              isDeclined
                ? 'border-[#174B3A] bg-[#174B3A]/12 text-[#174B3A]'
                : 'border-[#174B3A]/35 bg-transparent text-[#174B3A] hover:bg-[#174B3A]/10'
            }"
          >
            ${escapeHtml(copy.declineLabel)}
          </button>
          <button
            type="button"
            id="analytics-pref-accept-btn"
            aria-pressed="${isGranted ? 'true' : 'false'}"
            class="flex-1 inline-flex items-center justify-center min-h-11 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              isGranted
                ? 'bg-[#154D38] text-[#FDF5E8] ring-2 ring-[#E8B85B]'
                : 'bg-[#154D38] hover:bg-[#1D6147] text-[#FDF5E8]'
            }"
          >
            ${escapeHtml(copy.acceptLabel)}
          </button>
        </div>
      </div>
    </dialog>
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

  const renderUi = (reopenDialog = false): void => {
    const consentState = analyticsService.getConsentState();
    host!.innerHTML = `
      ${renderConsentBannerHtml(consentState, locale)}
      ${renderAnalyticsPreferencesDialogHtml(consentState, locale)}
    `;

    host!
      .querySelector<HTMLButtonElement>('#analytics-consent-accept-btn')
      ?.addEventListener('click', () => {
        analyticsService.grantConsent();
        renderUi(false);
        onConsentUpdated?.();
      });

    host!
      .querySelector<HTMLButtonElement>('#analytics-consent-decline-btn')
      ?.addEventListener('click', () => {
        analyticsService.declineConsent();
        renderUi(false);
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

    const dialog = host!.querySelector<HTMLDialogElement>(
      '#analytics-preferences-dialog'
    );

    host!
      .querySelector<HTMLButtonElement>('#close-analytics-preferences-btn')
      ?.addEventListener('click', () => {
        dialog?.close();
      });

    host!
      .querySelector<HTMLButtonElement>('#analytics-pref-accept-btn')
      ?.addEventListener('click', () => {
        analyticsService.grantConsent();
        dialog?.close();
        renderUi(false);
        onConsentUpdated?.();
      });

    host!
      .querySelector<HTMLButtonElement>('#analytics-pref-decline-btn')
      ?.addEventListener('click', () => {
        analyticsService.declineConsent();
        dialog?.close();
        renderUi(false);
        onConsentUpdated?.();
      });

    if (dialog) {
      let pressedOutside = false;
      const isOutsideDialog = (ev: PointerEvent): boolean => {
        const rect = dialog.getBoundingClientRect();
        return (
          ev.clientX < rect.left ||
          ev.clientX > rect.right ||
          ev.clientY < rect.top ||
          ev.clientY > rect.bottom
        );
      };
      dialog.addEventListener('pointerdown', (ev) => {
        pressedOutside = isOutsideDialog(ev);
      });
      dialog.addEventListener('pointerup', (ev) => {
        if (pressedOutside && isOutsideDialog(ev)) {
          dialog.close();
        }
      });

      if (reopenDialog && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    }
  };

  renderUi(false);

  const maybeSubscribable = analyticsService as IAnalyticsService & {
    subscribeConsentChange?: (
      listener: (state: unknown) => void
    ) => () => void;
  };
  const unsubscribe =
    typeof maybeSubscribable.subscribeConsentChange === 'function'
      ? maybeSubscribable.subscribeConsentChange(() => {
          const existingDialog = host?.querySelector<HTMLDialogElement>(
            '#analytics-preferences-dialog'
          );
          if (!existingDialog?.open) {
            renderUi(false);
          }
        })
      : null;

  return {
    sync: () => {
      const existingDialog = host?.querySelector<HTMLDialogElement>(
        '#analytics-preferences-dialog'
      );
      if (existingDialog?.open) {
        return;
      }
      renderUi(false);
    },
    openPreferences: () => {
      renderUi(true);
      const dialog = host?.querySelector<HTMLDialogElement>(
        '#analytics-preferences-dialog'
      );
      if (dialog && !dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    },
    destroy: () => {
      unsubscribe?.();
      host?.remove();
    }
  };
}
