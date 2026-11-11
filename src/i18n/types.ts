export type SupportedLocale = 'en';

export interface AboutLinkItem {
  readonly label: string;
  readonly url: string;
}

export interface InfoSectionMessages {
  readonly title: string;
  readonly bodyTemplate: string;
}

export interface LocaleMessages {
  readonly locale: SupportedLocale;
  readonly document: {
    readonly title: string;
    readonly description: string;
  };
  readonly landing: {
    readonly pageAriaLabel: string;
    readonly skyAlt: string;
    readonly groundAlt: string;
    readonly titleLines: readonly [string, string];
    readonly subtitle: string;
    readonly ctaLabel: string;
    readonly ctaLoadingLabel: string;
    readonly ctaAriaLabel: string;
    readonly trustSignals: string;
    readonly privacyStatement: string;
    readonly supportingBlockAriaLabel: string;
    readonly resumeSessionTemplate: string;
    readonly resumeSessionWithYearTemplate: string;
    readonly uploadFallbackError: string;
  };
  readonly footer: {
    readonly navAriaLabel: string;
    readonly copyrightTemplate: string;
    readonly authorName: string;
    readonly authorUrl: string;
    readonly disclaimer: string;
    readonly howItWorksLabel: string;
    readonly termsLabel: string;
    readonly analyticsPreferencesLabel: string;
    readonly stickerAttributionTemplate: string;
    readonly stickerProjectName: string;
    readonly stickerProjectUrl: string;
  };
  readonly infoPages: {
    readonly homeLabel: string;
    readonly homeAriaLabel: string;
    readonly returnToStoryTemplate: string;
    readonly returnToStoryWithYearTemplate: string;
    readonly about: {
      readonly title: string;
      readonly paragraphs: readonly string[];
      readonly moreAboutMeTitle: string;
      readonly links: readonly AboutLinkItem[];
    };
    readonly howItWorks: {
      readonly title: string;
      readonly intro: string;
      readonly sections: readonly InfoSectionMessages[];
    };
    readonly terms: {
      readonly title: string;
      readonly intro: string;
      readonly sections: readonly InfoSectionMessages[];
      readonly stickerCollectionName: string;
      readonly stickerCollectionUrl: string;
    };
  };
  readonly aboutDialog: {
    readonly triggerLabel: string;
    readonly title: string;
    readonly closeAriaLabel: string;
  };
  readonly analyticsConsent: {
    readonly bannerAriaLabel: string;
    readonly bannerTitle: string;
    readonly bannerDescription: string;
    readonly bannerPrivacyNote: string;
    readonly acceptLabel: string;
    readonly declineLabel: string;
    readonly settingsLinkLabel: string;
    readonly dialogTitle: string;
    readonly dialogCloseAriaLabel: string;
    readonly dialogDescription: string;
    readonly dialogPrivacyGuarantee: string;
    readonly statusLabelPrefix: string;
    readonly statusPending: string;
    readonly statusGranted: string;
    readonly statusDeclined: string;
    readonly infoCardTitle: string;
    readonly manageButtonLabel: string;
  };
}
