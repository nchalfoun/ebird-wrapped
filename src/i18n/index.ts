import { enMessages } from './locales/en';
import { es419Messages } from './locales/es-419';
import type { LocaleMessages, SupportedLocale } from './types';

export { enMessages } from './locales/en';
export { es419Messages } from './locales/es-419';

export type {
  BirdingPersonalitiesMessages,
  BirdingPersonalityArchetypeMessages,
  CardFooterMessages,
  HorizonSeekerMessages,
  InfoSectionMessages,
  IngestionErrorMessages,
  LocaleMessages,
  LocalGuardianMessages,
  PlayerChromeMessages,
  StoryCardsMessages,
  SupportedLocale,
  TemporalMessages,
  TermsUsageAnalyticsMessages
} from './types';

export {
  DEFAULT_LOCALE,
  deepMerge,
  escapeHtml,
  formatCountryName,
  formatDateRange,
  formatHtmlTemplate,
  formatMonthName,
  formatMonthRange,
  formatNumber,
  formatPercent,
  formatPlural,
  formatTemplate,
  resolveIntlLocale
} from './formatters';

import { DEFAULT_LOCALE, deepMerge } from './formatters';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['en', 'es-419'] as const;

export function isSupportedLocale(locale: unknown): locale is SupportedLocale {
  return typeof locale === 'string' && (locale === 'en' || locale === 'es-419');
}

const LOCALE_REGISTRY: Readonly<Record<SupportedLocale, LocaleMessages>> = {
  en: enMessages,
  'es-419': es419Messages
};

/**
 * Returns the localized UI copy dictionary for the requested locale,
 * falling back cleanly to the default English locale.
 *
 * For non-default locales (such as 'es-419'), guarantees property-level
 * fallback against the canonical English dictionary without mutating either source.
 */
export function getMessages(
  locale?: string | null
): LocaleMessages {
  if (locale && isSupportedLocale(locale)) {
    const raw = LOCALE_REGISTRY[locale];
    if (locale === DEFAULT_LOCALE) {
      return raw;
    }
    return deepMerge(enMessages, raw as unknown as Record<string, unknown>);
  }
  return LOCALE_REGISTRY[DEFAULT_LOCALE];
}
