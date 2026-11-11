import { enMessages } from './locales/en';
import type { LocaleMessages, SupportedLocale } from './types';

export type { InfoSectionMessages, LocaleMessages, SupportedLocale } from './types';

export const DEFAULT_LOCALE: SupportedLocale = 'en';

const LOCALE_REGISTRY: Readonly<Record<SupportedLocale, LocaleMessages>> = {
  en: enMessages
};

/**
 * Returns the localized UI copy dictionary for the requested locale,
 * falling back cleanly to the default English locale.
 */
export function getMessages(
  locale: SupportedLocale = DEFAULT_LOCALE
): LocaleMessages {
  return LOCALE_REGISTRY[locale] ?? LOCALE_REGISTRY[DEFAULT_LOCALE];
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes a localized template string first, then substitutes pre-escaped or
 * trusted HTML token replacements (such as links or inline <code> tags).
 */
export function formatHtmlTemplate(
  template: string,
  replacements: Readonly<Record<string, string>>
): string {
  let result = escapeHtml(template);
  for (const [token, htmlValue] of Object.entries(replacements)) {
    result = result.split(`{${token}}`).join(htmlValue);
  }
  return result;
}
