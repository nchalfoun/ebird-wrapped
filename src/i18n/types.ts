export type SupportedLocale = 'en' | 'es-419';

export interface AboutLinkItem {
  readonly label: string;
  readonly url: string;
}

export interface InfoSectionMessages {
  readonly title: string;
  readonly bodyTemplate: string;
}

export interface BirdingPersonalityArchetypeMessages {
  readonly title: string;
  readonly subtitle: string;
  readonly descriptionTemplate: string;
  readonly taglineTemplate: string;
}

export interface HorizonSeekerMessages extends BirdingPersonalityArchetypeMessages {
  readonly regionSingular: string;
  readonly regionPlural: string;
  readonly countrySingular: string;
  readonly countryPlural: string;
}

export interface LocalGuardianMessages extends BirdingPersonalityArchetypeMessages {
  readonly fallbackLocationName: string;
}

export interface BirdingPersonalitiesMessages {
  readonly cardEyebrow: string;
  readonly archetypes: {
    readonly horizon_seeker: HorizonSeekerMessages;
    readonly life_list_pioneer: BirdingPersonalityArchetypeMessages;
    readonly local_guardian: LocalGuardianMessages;
    readonly relentless_streaker: BirdingPersonalityArchetypeMessages;
    readonly dawn_dusk_sentinel: BirdingPersonalityArchetypeMessages;
    readonly mindful_naturalist: BirdingPersonalityArchetypeMessages;
  };
}

export interface HowItWorksLanguagePreferencesMessages {
  readonly interfaceLanguageLabel: string;
  readonly interfaceLanguageHint: string;
  readonly interfaceLanguageOptions: {
    readonly en: string;
    readonly 'es-419': string;
  };
  readonly commonNameLanguageLabel: string;
  readonly commonNameLanguageHint: string;
  readonly commonNameLanguageOptions: {
    readonly en: string;
    readonly 'es-419': string;
    readonly 'es-AR': string;
    readonly 'es-BO': string;
    readonly 'es-CL': string;
    readonly 'es-CR': string;
    readonly 'es-CU': string;
    readonly 'es-DO': string;
    readonly 'es-EC': string;
    readonly 'es-ES': string;
    readonly 'es-HN': string;
    readonly 'es-MX': string;
    readonly 'es-PA': string;
    readonly 'es-PY': string;
    readonly 'es-PE': string;
    readonly 'es-PR': string;
    readonly 'es-UY': string;
    readonly 'es-VE': string;
    readonly scientific: string;
  };
  readonly autoSaveNote: string;
  readonly regionalLoadingNote: string;
  readonly regionalErrorNote: string;
  readonly regionalRetryLabel: string;
}

export interface TermsUsageAnalyticsMessages {
  readonly title: string;
  readonly whatWeMeasure: string;
  readonly whatIsNeverTransmitted: string;
  readonly yourChoice: string;
}

export interface DemoBannerMessages {
  readonly ariaLabel: string;
  readonly badge: string;
  readonly message: string;
  readonly uploadOwnCta: string;
  readonly uploadOwnAriaLabel: string;
}

export interface PlayerChromeMessages {
  readonly viewportAriaLabel: string;
  readonly progressNavAriaLabel: string;
  readonly progressSegmentAriaTemplate: string;
  readonly livePositionTemplate: string;
  readonly homeAriaLabel: string;
  readonly homeTitle: string;
  readonly stageAriaLabel: string;
  readonly cardAriaLabel: string;
  readonly shareAriaLabel: string;
  readonly shareLabel: string;
  readonly shareSavingLabel: string;
  readonly shareSuccessToast: string;
  readonly shareErrorToast: string;
  readonly cardYearAriaTemplate: string;
  readonly formatSelectorAriaLabel?: string;
  readonly formatStoryLabel?: string;
  readonly formatPostLabel?: string;
}

export interface CardFooterMessages {
  readonly disclaimer: string;
  readonly websiteUrl: string;
}

export interface TemporalMessages {
  readonly inProgressYearBadgeTemplate: string;
  readonly completedYearBadgeTemplate: string;
  readonly throughoutTheYear: string;
  readonly duringTheYear: string;
  readonly monthRangeTemplate: string;
  readonly dateRangeTemplate: string;
  readonly tiedLeader: string;
  readonly tiedCountSuffixTemplate: string;
  readonly presenceOnlyChecklist: string;
  readonly zeroIndividuals: string;
  readonly presentX: string;
  readonly presenceRecord: string;
  readonly months: readonly [
    string, string, string, string, string, string,
    string, string, string, string, string, string
  ];
}

export interface IngestionErrorMessages {
  readonly pleaseSelectValidFile: string;
  readonly fileEmptyTemplate: string;
  readonly fileTooLargeTemplate: string;
  readonly unsupportedFormatTemplate: string;
  readonly zipCorrupted: string;
  readonly zipNoCsv: string;
  readonly zipReadErrorTemplate: string;
  readonly csvEmpty: string;
  readonly csvNoRows: string;
  readonly missingRequiredColumnsTemplate: string;
  readonly noValidDates: string;
  readonly insufficientDataForStories: string;
}

export interface StoryCardsMessages {
  readonly your_year_in_feathers: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabel: string;
    readonly firstSpeciesBadgeTemplate: string;
    readonly mostObservedBadge: string;
    readonly finalSpeciesBadgeTemplate: string;
    readonly checklistsMetricLabel: string;
    readonly firstObservedDateTemplate: string;
    readonly recordedDateTemplate: string;
    readonly firstSpeciesFallback: string;
    readonly mostSeenSpeciesFallback: string;
    readonly lastSpeciesFallback: string;
    readonly activeDaysPillLabel: string;
    readonly speciesPerActiveDayPillLabel: string;
    readonly lifersPillLabel: string;
    readonly theBeginningBadge: string;
    readonly mostSeenBadge: string;
    readonly theFinalChapterBadge: string;
    readonly firstObservationMetricLabel: string;
    readonly mostSeenIndividualsMetricLabel: string;
    readonly finalObservationMetricLabel: string;
    readonly individualsUnitLabel: string;
    readonly noIndividualsCounted: string;
  };
  readonly time_well_spent: {
    readonly eyebrow: string;
    readonly title: string;
    readonly narrativeTemplate: string;
    readonly unitLabelTemplate: string;
    readonly activeSpanPillTemplate: string;
    readonly checklistsPillLabel: string;
    readonly distinctSpeciesPillLabel: string;
    readonly individualsCountedPillLabel: string;
    readonly presenceExclusionNoteTemplate: string;
  };
  readonly every_bird_counted: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabel: string;
    readonly mostAbundantBadge: string;
    readonly mostSeenByIndividualCountBadge: string;
    readonly topSpeciesTiedBadgeTemplate: string;
    readonly individualsRecordedLabel: string;
    readonly presenceRecordLabel: string;
    readonly activeDaysTemplate: string;
    readonly daySingular: string;
    readonly dayPlural: string;
    readonly noIndividualsCounted: string;
  };
  readonly unbroken_momentum: {
    readonly eyebrow: string;
    readonly title: string;
    readonly narrativeTemplate: string;
    readonly unitLabel: string;
    readonly heroValueTemplate: string;
  };
  readonly top_three_frequent: {
    readonly eyebrow: string;
    readonly title: string;
    readonly narrativeAllThreeSameTemplate: string;
    readonly narrativeTiedLeaderTemplate: string;
    readonly narrativeSingleLeaderTemplate: string;
    readonly unitLabelTemplate: string;
    readonly heroValueTemplate: string;
    readonly supportingTemplate: string;
    readonly supportingTiedTemplate: string;
    readonly supportingSingleLeaderTemplate: string;
    readonly percentOfListsTemplate: string;
    readonly listAriaLabel: string;
    readonly checklistsBadgeTemplate: string;
    readonly checklistSingular: string;
    readonly checklistPlural: string;
    readonly tiedBadge: string;
  };
  readonly hours_and_trails: {
    readonly eyebrow: string;
    readonly title: string;
    readonly fieldHoursUnit: string;
    readonly totalBirdingTimeUnit: string;
    readonly checklistDurationUnit: string;
    readonly totalDistanceUnit: string;
    readonly hoursValueTemplate: string;
    readonly longestSessionBadge: string;
    readonly farthestOutingBadge: string;
    readonly longestSessionMetricLabel: string;
    readonly singleOutingMetricLabel: string;
    readonly minutesTemplate: string;
    readonly coverageNoteTemplate: string;
    readonly recordedLocationFallback: string;
  };
  readonly biggest_flock: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelIndividuals: string;
    readonly unitLabelLargestGathering: string;
    readonly tiedRecordIndicator: string;
  };
  readonly family_diversity: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabel: string;
    readonly listAriaLabel: string;
    readonly familySingular: string;
    readonly familyPlural: string;
    readonly speciesBadgeTemplate: string;
    readonly checklistsBadgeTemplate: string;
    readonly speciesSingular: string;
    readonly speciesPlural: string;
    readonly checklistSingular: string;
    readonly checklistPlural: string;
    readonly fallbackFamilyGroup: string;
  };
  readonly ecological_insights: {
    readonly eyebrow: string;
    readonly title: string;
    readonly standoutSpeciesUnit: string;
    readonly standoutCategoriesUnit: string;
    readonly standoutCategoriesUnitSingular: string;
    readonly standoutCategoriesUnitPlural: string;
    readonly tinyWonderCategory: string;
    readonly giantCategory: string;
    readonly travelerCategory: string;
    readonly conservationWatchCategory: string;
    readonly migratoryAttribute: string;
    readonly partiallyMigratoryAttribute: string;
    readonly conservationLabels: {
      readonly CR: string;
      readonly EN: string;
      readonly VU: string;
      readonly NT: string;
    };
    readonly inferredFootnote: string;
  };
  readonly peak_discovery_month: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelTemplate: string;
    readonly supportingTemplate: string;
    readonly liferSingular: string;
    readonly liferPlural: string;
    readonly chartHeading: string;
    readonly chartTitle: string;
    readonly tooltipTemplate: string;
  };
  readonly first_and_final_lifer: {
    readonly eyebrow: string;
    readonly title: string;
    readonly narrativeBaselineTemplate: string;
    readonly narrativeEstablishedTemplate: string;
    readonly unitLabel: string;
    readonly firstLiferBadge: string;
    readonly finalLiferBadge: string;
    readonly firstLiferBadgeTemplate: string;
    readonly finalLiferBadgeTemplate: string;
    readonly singleLiferBadgeTemplate: string;
    readonly observedOnTemplate: string;
    readonly inauguralYearBaselineTemplate: string;
  };
  readonly where_you_looked_up: {
    readonly eyebrow: string;
    readonly title: string;
    readonly locationSingular: string;
    readonly locationPlural: string;
    readonly regionSingular: string;
    readonly regionPlural: string;
    readonly countrySingular: string;
    readonly countryPlural: string;
    readonly unitLabelTemplate: string;
    readonly unitLabelFullTemplate: string;
    readonly unitLabelFallbackTemplate: string;
    readonly mapAriaLabel: string;
    readonly listAriaLabel: string;
    readonly legendOneCountry: string;
    readonly legendTwoCountries: string;
    readonly legendTopThree: string;
    readonly tooltipTopThree: string;
    readonly tooltipRecorded: string;
    readonly speciesBadgeTemplate: string;
    readonly checklistsBadgeTemplate: string;
    readonly lifersBadgeTemplate: string;
    readonly checklistSingular: string;
    readonly checklistPlural: string;
    readonly liferSingular: string;
    readonly liferPlural: string;
  };
  readonly favorite_patch: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelTemplate: string;
    readonly visitSingular: string;
    readonly visitPlural: string;
    readonly visitCountSingular: string;
    readonly visitCountPlural: string;
    readonly primaryBadgeLabel: string;
    readonly secondaryBadgeLabel: string;
    readonly mostFrequentSpeciesBadge: string;
    readonly patchLocationBadge: string;
    readonly checklistsMetricLabel: string;
    readonly countryMetricLabel: string;
    readonly fallbackPatchName: string;
    readonly visitedDateRangeTemplate: string;
    readonly checklistSingular: string;
    readonly checklistPlural: string;
  };
  readonly richest_hotspot: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelTemplate: string;
    readonly primaryBadgeLabel: string;
    readonly secondaryBadgeLabel: string;
    readonly mostAbundantSpeciesBadge: string;
    readonly topSpeciesBadge?: string;
    readonly topSpeciesRankBadgeTemplate: string;
    readonly individualsMetricLabel: string;
    readonly speciesBadgeTemplate: string;
    readonly visitedDateRangeTemplate: string;
    readonly fallbackHotspotName: string;
  };
  readonly most_active_month: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelTemplate: string;
    readonly supportingTemplate: string;
    readonly chartHeading: string;
    readonly chartTitle: string;
    readonly tooltipTemplate: string;
  };
  readonly peak_species_day: {
    readonly eyebrow: string;
    readonly title: string;
    readonly heroValueTemplate: string;
    readonly unitLabelTemplate: string;
    readonly supportingTemplate: string;
    readonly primaryBadgeLabel: string;
    readonly secondaryBadgeLabel: string;
    readonly mostAbundantBadge: string;
    readonly mostAbundantDayBadge: string;
    readonly mostAbundantDayTiedBadgeTemplate: string;
    readonly bigDayLifersBadge: string;
    readonly lifersOnPeakDayBadge: string;
    readonly newLiferSingular: string;
    readonly newLiferPlural: string;
    readonly firstEverLifeObsSubtitle: string;
    readonly multipleHotspotsTemplate: string;
    readonly checklistSingular: string;
    readonly checklistPlural: string;
    readonly presenceListsTemplate: string;
    readonly presenceRecordsMetricLabel: string;
    readonly individualsMetricLabel: string;
  };
  readonly most_productive_day: {
    readonly eyebrow: string;
    readonly title: string;
    readonly heroValueTemplate: string;
    readonly unitLabelTemplate: string;
    readonly supportingTemplate: string;
    readonly checklistSingular: string;
    readonly checklistPlural: string;
    readonly primaryBadgeLabel: string;
    readonly secondaryBadgeLabel: string;
    readonly secondaryBadgeValueTemplate: string;
    readonly largestFlockBadge: string;
    readonly flockSizeMetricLabel: string;
    readonly mostProductiveHotspotBadge: string;
    readonly checklistsMetricLabel: string;
    readonly fallbackLocationName: string;
  };
  readonly early_birder: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelTemplate: string;
    readonly supportingTemplate: string;
    readonly primaryBadgeLabel: string;
    readonly secondaryBadgeLabel: string;
    readonly speciesBadgeTemplate: string;
    readonly topSpeciesBadge: string;
    readonly topSpeciesTiedBadgeTemplate: string;
    readonly firstLightLocationBadge: string;
    readonly dawnLocationBadge: string;
    readonly locationDateAtTimeTemplate: string;
    readonly countryMetricLabel: string;
    readonly fallbackLocationName: string;
  };
  readonly night_owl: {
    readonly eyebrow: string;
    readonly title: string;
    readonly unitLabelTemplate: string;
    readonly supportingTemplate: string;
    readonly primaryBadgeLabel: string;
    readonly secondaryBadgeLabel: string;
    readonly speciesBadgeTemplate: string;
    readonly topSpeciesBadge: string;
    readonly topSpeciesTiedBadgeTemplate: string;
    readonly nocturnalLocationBadge: string;
    readonly locationDateAtTimeTemplate: string;
    readonly countryMetricLabel: string;
    readonly fallbackLocationName: string;
  };
}

export interface WrappedCardsMessages {
  readonly intro: {
    readonly headlineTemplate: string;
    readonly subtitle: string;
  };
  readonly total_lifers: {
    readonly eyebrow: string;
    readonly label: string;
    readonly baselineNote: string;
    readonly yoyMoreTemplate: string;
    readonly yoyFewerTemplate: string;
    readonly yoySameTemplate: string;
  };
  readonly total_species: {
    readonly eyebrow: string;
    readonly label: string;
    readonly avgConclusionTemplate: string;
  };
  readonly total_birding_time: {
    readonly eyebrow: string;
    readonly label: string;
  };
  readonly total_distance_traveled: {
    readonly eyebrow: string;
    readonly label: string;
  };
  readonly longest_session: {
    readonly eyebrow: string;
    readonly label: string;
  };
  readonly single_outing: {
    readonly eyebrow: string;
    readonly label: string;
  };
  readonly checklists_submitted: {
    readonly eyebrow: string;
    readonly label: string;
    readonly individualsRecordedSingular: string;
    readonly individualsRecordedPluralTemplate: string;
  };
  readonly unbroken_momentum: {
    readonly eyebrow: string;
    readonly label: string;
  };
  readonly time_well_spent: {
    readonly singleMonthSpanTemplate: string;
    readonly multiMonthSpanTemplate: string;
    readonly unitLabel: string;
    readonly pctConclusionTemplate: string;
  };
  readonly diurnal: {
    readonly speciesSingular: string;
    readonly speciesPlural: string;
    readonly individualsSingular: string;
    readonly individualsPlural: string;
    readonly presenceOnlyLabel: string;
    readonly presenceRecordLabel: string;
  };
  readonly tiny_wonder: {
    readonly title: string;
    readonly unitGrams: string;
  };
  readonly the_giant: {
    readonly title: string;
    readonly unitKilograms: string;
  };
  readonly every_bird_counted: {
    readonly title: string;
    readonly unitLabel: string;
  };
  readonly top_three_frequent: {
    readonly title: string;
  };
  readonly first_lifer: {
    readonly title: string;
  };
  readonly last_lifer: {
    readonly title: string;
  };
  readonly first_bird_of_year: {
    readonly title: string;
    readonly individualSingular: string;
    readonly individualPlural: string;
    readonly presenceRecordLabel: string;
  };
  readonly last_bird_of_year: {
    readonly title: string;
  };
  readonly most_productive_day: {
    readonly title: string;
  };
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
    readonly demoCtaLabel: string;
    readonly demoCtaAriaLabel: string;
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
  readonly notFound: {
    readonly number: string;
    readonly title: string;
    readonly description: string;
    readonly button: string;
    readonly documentTitle: string;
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
      readonly ebirdDownloadUrl: string;
      readonly ebirdDownloadLabel: string;
      readonly languagePreferences: HowItWorksLanguagePreferencesMessages;
    };
    readonly terms: {
      readonly title: string;
      readonly intro: string;
      readonly sections: readonly InfoSectionMessages[];
      readonly usageAnalyticsAndPrivacy: TermsUsageAnalyticsMessages;
      readonly stickerCollectionName: string;
      readonly stickerCollectionUrl: string;
      readonly backgroundsCredit: {
        readonly bodyTemplate: string;
        readonly linkLabel: string;
        readonly linkUrl: string;
      };
      readonly contact: {
        readonly title: string;
        readonly description: string;
      };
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
    readonly statusLabelPrefix: string;
    readonly statusPending: string;
    readonly statusGranted: string;
    readonly statusDeclined: string;
    readonly manageButtonLabel: string;
  };
  readonly personalities: BirdingPersonalitiesMessages;
  readonly demoBanner: DemoBannerMessages;
  readonly player: PlayerChromeMessages;
  readonly cardFooter: CardFooterMessages;
  readonly temporal: TemporalMessages;
  readonly storyCards: StoryCardsMessages;
  readonly wrappedCards: WrappedCardsMessages;
  readonly errors: IngestionErrorMessages;
}
