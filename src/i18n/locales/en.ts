import type { LocaleMessages } from '../types';

export const enMessages: LocaleMessages = {
  locale: 'en',
  document: {
    title: 'eBird Wrapped – Year in Birding Story & MyEBirdData Visualizer',
    description:
      'Turn your eBird ZIP or CSV export into a personalized year-in-birding story. Explore lifers, AVONET & IUCN standouts, birder archetypes, and shareable cards—100% private in-browser.'
  },
  landing: {
    pageAriaLabel: 'eBird Wrapped Landing Page',
    skyAlt:
      'Illustrated sky with toucan, hummingbirds and flying birds among tropical foliage and clouds',
    groundAlt:
      'Illustrated tropical ground with walking bird on path, tropical foliage, and hummingbird near flower',
    titleLines: ['Your year. Your birds.', 'Your story.'],
    subtitle: 'Your birding year transformed into a story worth sharing.',
    ctaLabel: 'Create your eBird Wrapped',
    ctaLoadingLabel: 'Processing your eBird export…',
    ctaAriaLabel:
      'Create your eBird Wrapped by uploading your eBird ZIP or CSV export',
    demoCtaLabel: 'Explore Demo',
    demoCtaAriaLabel: 'Explore eBird Wrapped with sample demo data',
    trustSignals: 'Free · No account required',
    privacyStatement:
      'Your eBird data is processed directly in your browser.',
    supportingBlockAriaLabel: 'Privacy, credits, and legal information',
    resumeSessionTemplate: 'Continue your story →',
    resumeSessionWithYearTemplate: 'Continue your {year} story →',
    uploadFallbackError:
      'Could not process the selected file. Please upload a valid eBird .zip or .csv export.'
  },
  footer: {
    navAriaLabel: 'Footer navigation',
    copyrightTemplate: '{copyright} 2026 eBird Wrapped · by {author}',
    authorName: 'Noelia Chalfoun',
    authorUrl: '#/about',
    disclaimer:
      'eBird Wrapped is an independent project and is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird.',
    howItWorksLabel: 'How It Works',
    termsLabel: 'Terms & Conditions',
    analyticsPreferencesLabel: 'Privacy & Analytics',
    stickerAttributionTemplate: 'Bird stickers: {link} by Huashu (CC BY 4.0).',
    stickerProjectName: 'huashu-bird-sticker',
    stickerProjectUrl: 'https://github.com/alchaincyf/huashu-bird-sticker'
  },
  notFound: {
    number: '404',
    title: 'Looks like this bird flew the coop!',
    description: "We couldn't find the page you're looking for. It may have flown somewhere else.",
    button: 'Back to eBird Wrapped',
    documentTitle: '404: Page Not Found'
  },
  infoPages: {
    homeLabel: 'Home',
    homeAriaLabel: 'Return to Home',
    returnToStoryTemplate: 'Return to Story',
    returnToStoryWithYearTemplate: 'Return to {year} Story',
    about: {
      title: 'About eBird Wrapped',
      paragraphs: [
        'eBird Wrapped was created as a personal project, inspired by two things I love: observing birds and building digital experiences.',
        "At the end of each year, I enjoy looking back at the places I've explored, the species I've encountered, and the moments that made each birding adventure memorable. I wanted a fun, visual way to revisit those memories and share my year of birding: something like a year-end recap, but for birders.",
        'So I built it myself.',
        'What started as a way to explore my own eBird statistics gradually grew into something I wanted to share with the birding community. I hope other birders enjoy discovering their own year of birding, celebrating their milestones, and sharing their discoveries and experiences.',
        "eBird Wrapped is an independent project, built with curiosity, creativity, and a lot of love for birds. It's free to use, and I hope it makes looking back on your year a little more special."
      ],
      moreAboutMeTitle: 'More about me',
      links: [
        {
          label: 'Portfolio',
          url: 'https://noeliachalfoun.com/'
        },
        {
          label: 'Instagram',
          url: 'https://www.instagram.com/noeliachalfoun'
        },
        {
          label: 'GitHub',
          url: 'https://github.com/nchalfoun'
        }
      ]
    },
    howItWorks: {
      title: 'How It Works',
      intro:
        'Turn your eBird observations into a visual recap of your birding year. Just download your data, upload it to eBird Wrapped, and discover your year of birding.',
      sections: [
        {
          title: '1. Download Your eBird Data',
          bodyTemplate:
            'Go to {downloadLink}, click "Request my observations", and wait for the email from eBird. Once it\'s ready, download your ZIP file.'
        },
        {
          title: '2. Upload Your Data',
          bodyTemplate:
            'Upload your official eBird {zipCode} or {csvCode} export. eBird Wrapped processes your data directly in your browser: your observation records, coordinates, and checklists never leave your device.'
        },
        {
          title: '3. Choose Your Language & Species Names',
          bodyTemplate:
            'Select your preferred interface language and regional bird names. You can change these preferences at any time.'
        },
        {
          title: '4. Discover Your Year of Birding',
          bodyTemplate:
            'Explore your birding highlights, from active days and streaks to species milestones, lifers, hotspots, regional diversity, and seasonal patterns.'
        },
        {
          title: '5. Share Your Wrapped',
          bodyTemplate:
            'Use the Share control on any story card to download a standalone 9:16 image, ready to share on social media or with friends.'
        }
      ],
      ebirdDownloadUrl: 'https://ebird.org/downloadMyData',
      ebirdDownloadLabel: 'ebird.org/downloadMyData',
      languagePreferences: {
        interfaceLanguageLabel: 'Interface Language',
        interfaceLanguageHint: 'Controls menus, buttons, and story text.',
        interfaceLanguageOptions: {
          en: 'English',
          'es-419': 'Español'
        },
        commonNameLanguageLabel: 'Common Name Language',
        commonNameLanguageHint: 'Controls the common names of birds across your story cards.',
        commonNameLanguageOptions: {
          en: 'English',
          'es-419': 'Spanish (Global)',
          'es-AR': 'Spanish (Argentina)',
          'es-BO': 'Spanish (Bolivia)',
          'es-CL': 'Spanish (Chile)',
          'es-CR': 'Spanish (Costa Rica)',
          'es-CU': 'Spanish (Cuba)',
          'es-DO': 'Spanish (Dominican Republic)',
          'es-EC': 'Spanish (Ecuador)',
          'es-ES': 'Spanish (Spain)',
          'es-HN': 'Spanish (Honduras)',
          'es-MX': 'Spanish (Mexico)',
          'es-PA': 'Spanish (Panama)',
          'es-PY': 'Spanish (Paraguay)',
          'es-PE': 'Spanish (Peru)',
          'es-PR': 'Spanish (Puerto Rico)',
          'es-UY': 'Spanish (Uruguay)',
          'es-VE': 'Spanish (Venezuela)',
          scientific: 'Scientific (Latin)'
        },
        autoSaveNote: 'Your preferences are saved automatically on this device.',
        regionalLoadingNote: 'Loading regional bird names…',
        regionalErrorNote:
          'Could not load regional bird names. Showing global Spanish names as fallback.',
        regionalRetryLabel: 'Retry'
      }
    },
    terms: {
      title: 'Terms & Conditions',
      intro: 'By using eBird Wrapped, you agree to the following terms.',
      sections: [
        {
          title: 'Independent Project',
          bodyTemplate:
            'eBird Wrapped is an independent personal project created by Noelia Chalfoun. It is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird.'
        },
        {
          title: 'Data Processing and Results Accuracy',
          bodyTemplate:
            'Your uploaded eBird files are processed locally on your device and are never transmitted to a server. Summary statistics depend on the completeness and accuracy of the eBird data you provide and are presented as-is for personal enjoyment.'
        },
        {
          title: 'Artwork & Credits',
          bodyTemplate:
            'Bird stickers featuring species illustrations come from the {stickerLink} collection by Huashu and are used in accordance with the Creative Commons Attribution 4.0 International (CC BY 4.0) license.'
        }
      ],
      usageAnalyticsAndPrivacy: {
        title: 'Usage Analytics & Privacy',
        whatWeMeasure:
          'With your consent, eBird Wrapped uses Google Analytics 4 to measure general app usage, such as page views, upload activity, and story card interactions. Google Signals and advertising personalization are disabled.',
        whatIsNeverTransmitted:
          'Your personal eBird data, including uploaded files, filenames, bird species, dates, locations, coordinates, checklist IDs, and observation counts, is never transmitted to Google Analytics.',
        yourChoice:
          'Optional usage analytics help improve eBird Wrapped. You can choose whether to allow them and change your preference at any time.'
      },
      stickerCollectionName: 'huashu-bird-sticker',
      stickerCollectionUrl: 'https://github.com/alchaincyf/huashu-bird-sticker',
      backgroundsCredit: {
        bodyTemplate: 'Background gradients created with {backgroundsLink}.',
        linkLabel: 'Backgrounds Supply',
        linkUrl: 'https://backgrounds.supply/tools/spotify-wrapped-template'
      },
      contact: {
        title: 'Contact & Links',
        description:
          'eBird Wrapped is an independent project. You can explore its development and connect with its creator through the following links:'
      }
    }
  },
  aboutDialog: {
    triggerLabel: 'About & Credits',
    title: 'About & Credits',
    closeAriaLabel: 'Close About and Credits'
  },
  analyticsConsent: {
    bannerAriaLabel: 'Analytics consent',
    bannerTitle: 'Help improve eBird Wrapped?',
    bannerDescription:
      'Optional usage analytics (Google Analytics 4) help understand which features are used.',
    bannerPrivacyNote:
      'Personal eBird data, such as files, species, dates, locations, or counts, is never transmitted.',
    acceptLabel: 'Accept',
    declineLabel: 'Decline',
    settingsLinkLabel: 'Learn more',
    statusLabelPrefix: 'Current choice',
    statusPending: 'Not yet decided',
    statusGranted: 'Accepted (usage analytics enabled)',
    statusDeclined: 'Declined (usage analytics disabled)',
    manageButtonLabel: 'Manage analytics preference'
  },
  personalities: {
    cardEyebrow: 'YOUR BIRDING SIGNATURE',
    archetypes: {
      horizon_seeker: {
        title: 'The Horizon Seeker',
        subtitle: 'Curious Explorer of New Places',
        descriptionTemplate:
          'Curiosity kept calling you to new places in {year}. From one habitat to another, you embraced every opportunity to explore unfamiliar landscapes and discover the birds that make each place unique.',
        taglineTemplate:
          '{locations} birding locations across {regionsCount} {regionsLabel} and {countriesCount} {countriesLabel}',
        regionSingular: 'region',
        regionPlural: 'regions',
        countrySingular: 'country',
        countryPlural: 'countries'
      },
      life_list_pioneer: {
        title: 'The Life-List Pioneer',
        subtitle: 'Always in Search of Lifers',
        descriptionTemplate:
          'Every new species brought a moment of excitement in {year}. Whether exploring familiar places or venturing somewhere new, you were always eager to add another unforgettable encounter to your life list.',
        taglineTemplate:
          '{newLifers} lifers ({liferSharePct}% of your {year} species)'
      },
      local_guardian: {
        title: 'The Local Guardian',
        subtitle: 'Guardian of Your Favorite Birding Spot',
        descriptionTemplate:
          'Some places are worth returning to. Throughout {year}, you kept coming back to your favorite birding spots, discovering the seasonal changes, familiar faces, and unexpected surprises that make a place feel like your own.',
        taglineTemplate:
          '{topPatchSharePct}% of your checklists logged at {locationName}',
        fallbackLocationName: 'your favorite patch'
      },
      relentless_streaker: {
        title: 'The Relentless Streaker',
        subtitle: 'The Joy of Showing Up Every Day',
        descriptionTemplate:
          'Birding became part of your everyday rhythm in {year}. Day after day, you made time to step outside, observe, and connect with nature, turning a simple habit into an impressive streak of dedication.',
        taglineTemplate:
          '{longestStreak}-day consecutive streak across {activeDays} active days'
      },
      dawn_dusk_sentinel: {
        title: 'The Dawn & Dusk Sentinel',
        subtitle: 'At Home in the Early and Late Hours',
        descriptionTemplate:
          'Your birding days often began before sunrise or stretched well into the evening. In {year}, you found special moments in the quieter hours of the day, when a different cast of birds takes the stage.',
        taglineTemplate:
          'Out in the field from {startTime} to {endTime}'
      },
      mindful_naturalist: {
        title: 'The Mindful Naturalist',
        subtitle: 'Finding Wonder in Every Observation',
        descriptionTemplate:
          'You found joy in the little things throughout {year}. From familiar backyard visitors to seasonal surprises, you took the time to notice, appreciate, and enjoy the birds around you, making every observation part of a bigger connection with nature.',
        taglineTemplate:
          '{totalSpecies} species observed across {activeDays} active days'
      }
    }
  },
  demoBanner: {
    ariaLabel: 'Demo mode banner',
    badge: 'Demo Mode',
    message: 'Exploring sample eBird Wrapped recap.',
    uploadOwnCta: 'Upload my CSV',
    uploadOwnAriaLabel: 'Upload your own eBird CSV or ZIP export'
  },
  player: {
    viewportAriaLabel: 'eBird Wrapped Story Player',
    progressNavAriaLabel: 'Story progress',
    progressSegmentAriaTemplate: 'Go to story {idx} of {total}: {title}',
    livePositionTemplate: 'Story {current} of {total}: {title}',
    homeAriaLabel: 'Return to Home',
    homeTitle: 'Return to Home',
    stageAriaLabel:
      'Story navigation area. Tap left side for previous story, right side for next story, or use Left and Right arrow keys.',
    cardAriaLabel: 'Current story card',
    shareAriaLabel: 'Share current story card',
    shareLabel: 'Share',
    shareSavingLabel: 'Saving…',
    shareSuccessToast: 'Story card saved as PNG',
    shareErrorToast: 'Could not export story card image',
    cardYearAriaTemplate: 'Selected birding year {year}',
    formatSelectorAriaLabel: 'Card export format',
    formatStoryLabel: 'Story (9:16)',
    formatPostLabel: 'Post (4:5)'
  },
  cardFooter: {
    disclaimer: 'eBird Wrapped is an independent project, not affiliated with eBird.',
    websiteUrl: 'noeliachalfoun.com/ebirdwrapped'
  },
  temporal: {
    inProgressYearBadgeTemplate: '{year} Wrapped · Year in Progress',
    completedYearBadgeTemplate: '{year} eBird Wrapped',
    throughoutTheYear: 'Throughout the year',
    duringTheYear: 'During the year',
    monthRangeTemplate: '{start} to {end}',
    dateRangeTemplate: '{start} – {end}',
    tiedLeader: 'Tied',
    tiedCountSuffixTemplate: ' · {count} tied',
    presenceOnlyChecklist: "Presence-only ('X') checklist",
    zeroIndividuals: '0 individuals',
    presentX: 'Present (X)',
    presenceRecord: 'presence record',
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December'
    ]
  },
  errors: {
    pleaseSelectValidFile: 'Please select a valid eBird export file (.zip or .csv).',
    fileEmptyTemplate: 'The file "{fileName}" is empty (0 bytes).',
    fileTooLargeTemplate:
      'The file "{fileName}" ({sizeMb} MB) exceeds the maximum supported in-browser limit of 150 MB.',
    unsupportedFormatTemplate:
      'Unsupported file format for "{fileName}". Please upload your official eBird .zip or .csv export.',
    zipCorrupted: 'The uploaded ZIP archive is corrupted or could not be unpacked.',
    zipNoCsv: 'The uploaded ZIP archive does not contain a valid eBird .csv file.',
    zipReadErrorTemplate: 'Could not read "{csvName}" from the ZIP archive.',
    csvEmpty: 'The CSV file is empty and contains no observation records.',
    csvNoRows: 'The CSV file contains no readable eBird observation records.',
    missingRequiredColumnsTemplate: 'Missing required eBird export columns: {cols}',
    noValidDates: 'The file contains no observations with valid dates.',
    insufficientDataForStories: 'Not enough observation activity to generate a Wrapped story deck.'
  },
  storyCards: {
    your_year_in_feathers: {
      eyebrow: 'SPECIES COLLECTOR',
      title: 'Your Year in Feathers',
      unitLabel: 'Distinct Species',
      firstSpeciesBadgeTemplate: 'FIRST SPECIES OF {year}',
      mostObservedBadge: 'MOST OBSERVED SPECIES',
      finalSpeciesBadgeTemplate: 'FINAL SPECIES OF {year}',
      checklistsMetricLabel: 'checklists',
      firstObservedDateTemplate: 'first observed {date}',
      recordedDateTemplate: 'recorded {date}',
      firstSpeciesFallback: 'First Species',
      mostSeenSpeciesFallback: 'Most Numerous Species',
      lastSpeciesFallback: 'Last Species',
      activeDaysPillLabel: 'Active Days',
      speciesPerActiveDayPillLabel: 'Species / Active Day',
      lifersPillLabel: 'Lifers',
      theBeginningBadge: 'The Beginning',
      mostSeenBadge: 'Most Numerous Species',
      theFinalChapterBadge: 'The Final Chapter',
      firstObservationMetricLabel: 'First Observation',
      mostSeenIndividualsMetricLabel: 'Individuals Recorded',
      finalObservationMetricLabel: 'Final Observation',
      individualsUnitLabel: 'individuals',
      noIndividualsCounted: 'No individuals counted'
    },
    time_well_spent: {
      eyebrow: 'DAYS IN THE FIELD',
      title: 'Time Well Spent Outside',
      narrativeTemplate:
        'You stepped out to look and listen on {activeDays} of {totalDays} calendar days ({pct}% of {year}), active from {spanLabel}.',
      unitLabelTemplate: 'Active Birding Days ({pct}% of Year)',
      activeSpanPillTemplate: 'Active {spanLabel}',
      checklistsPillLabel: 'Checklists Submitted',
      distinctSpeciesPillLabel: 'Distinct Species',
      individualsCountedPillLabel: 'Individuals Counted',
      presenceExclusionNoteTemplate:
        "Individuals Counted excludes {count} presence-only ('X') records."
    },
    every_bird_counted: {
      eyebrow: 'THE BIG COUNT & MOST OBSERVED SPECIES',
      title: 'Every Bird Counted',
      unitLabel: 'Individuals Counted',
      mostAbundantBadge: 'MOST NUMEROUS SPECIES',
      mostSeenByIndividualCountBadge: 'MOST NUMEROUS SPECIES',
      topSpeciesTiedBadgeTemplate: 'TOP SPECIES ({count} TIED)',
      individualsRecordedLabel: 'individuals counted',
      presenceRecordLabel: 'presence record',
      activeDaysTemplate: '{count} {daysLabel}',
      daySingular: 'day',
      dayPlural: 'days',
      noIndividualsCounted: 'No individuals counted'
    },
    unbroken_momentum: {
      eyebrow: 'DEDICATION STREAK',
      title: 'Unbroken Momentum',
      narrativeTemplate:
        'Your longest continuous run of daily birding reached {streakDays} consecutive calendar days ({streakDatesLabel}).',
      unitLabel: 'Longest Consecutive Birding Streak',
      heroValueTemplate: '{count} days'
    },
    top_three_frequent: {
      eyebrow: 'MOST FREQUENT COMPANIONS',
      title: 'Top 3 Most Frequently Encountered',
      narrativeAllThreeSameTemplate:
        '{speciesList} shared the top spot — each appearing on {count} checklists ({pct}% of your {year} lists).',
      narrativeTiedLeaderTemplate:
        'Tied for your most frequently encountered companion, each appearing on {count} checklists.',
      narrativeSingleLeaderTemplate:
        'The species that greeted you most reliably across your {year} checklists.',
      unitLabelTemplate: '{pct}% Checklist Frequency',
      heroValueTemplate: '{count} checklists',
      supportingTemplate: '{checklistsCount} checklists logged in {year}',
      supportingTiedTemplate: 'Shared across {count} tied leading species',
      supportingSingleLeaderTemplate: 'Led by {commonName} ({speciesBinomial})',
      percentOfListsTemplate: '{pct}% of lists',
      listAriaLabel: 'Top 3 most frequently encountered species',
      checklistsBadgeTemplate: '{count} {checklistsLabel}',
      checklistSingular: 'checklist',
      checklistPlural: 'checklists',
      tiedBadge: 'Tied'
    },
    hours_and_trails: {
      eyebrow: 'FIELD EFFORT',
      title: 'Your Dedication and Effort',
      fieldHoursUnit: 'Field Hours Logged',
      totalBirdingTimeUnit: 'Total Birding Time',
      checklistDurationUnit: 'Checklist Duration',
      totalDistanceUnit: 'Total Distance Traveled',
      hoursValueTemplate: '{count} hrs',
      longestSessionBadge: 'MOST TIME IN ONE OUTING',
      farthestOutingBadge: 'FARTHEST DISTANCE IN ONE OUTING',
      longestSessionMetricLabel: 'longest session',
      singleOutingMetricLabel: 'single outing',
      minutesTemplate: '{count} min',
      coverageNoteTemplate:
        'Reflects checklists with recorded duration ({durationPct}%) and distance ({distancePct}%).',
      recordedLocationFallback: 'Recorded Birding Location'
    },
    biggest_flock: {
      eyebrow: 'Single-Checklist Record',
      title: 'Biggest Flock',
      unitLabelIndividuals: 'individuals',
      unitLabelLargestGathering: 'Largest Single-Species Gathering',
      tiedRecordIndicator: 'Tied Record'
    },
    family_diversity: {
      eyebrow: 'AVIAN LINEAGES',
      title: 'Family Diversity',
      unitLabel: 'Bird Families Recorded',
      listAriaLabel: 'Top bird families observed',
      familySingular: 'family',
      familyPlural: 'families',
      speciesBadgeTemplate: '{count} {speciesLabel}',
      checklistsBadgeTemplate: '{count} {checklistsLabel}',
      speciesSingular: 'species',
      speciesPlural: 'species',
      checklistSingular: 'checklist',
      checklistPlural: 'checklists',
      fallbackFamilyGroup: 'Avian Family'
    },
    ecological_insights: {
      eyebrow: 'ECOLOGICAL HIGHLIGHTS',
      title: 'The Standouts',
      standoutSpeciesUnit: 'Standout Species',
      standoutCategoriesUnit: 'Standout Categories',
      standoutCategoriesUnitSingular: 'Standout Species',
      standoutCategoriesUnitPlural: 'Standout Categories',
      tinyWonderCategory: 'Tiny Wonder',
      giantCategory: 'Giant',
      travelerCategory: 'Traveler',
      conservationWatchCategory: 'Conservation',
      migratoryAttribute: 'Migratory',
      partiallyMigratoryAttribute: 'Partially Migratory',
      conservationLabels: {
        CR: 'Critically Endangered',
        EN: 'Endangered',
        VU: 'Vulnerable',
        NT: 'Near Threatened'
      },
      inferredFootnote: '*Inferred trait (Huashu).'
    },
    peak_discovery_month: {
      eyebrow: 'LIFER PROGRESSION',
      title: 'Peak Discovery Month',
      unitLabelTemplate: '{count} {lifersLabel} Added',
      supportingTemplate: '{total} total {lifersLabel} recorded',
      liferSingular: 'Lifer',
      liferPlural: 'Lifers',
      chartHeading: 'Lifers by Month',
      chartTitle: 'Monthly Lifers Added (January–December)',
      tooltipTemplate: '{month}: +{count} lifers ({cumulative} cumulative)'
    },
    first_and_final_lifer: {
      eyebrow: 'LIFER JOURNEY',
      title: 'LIFERS',
      narrativeBaselineTemplate:
        'Your first year on eBird: every species in {year} became a foundational life bird, from your first sighting to your last.',
      narrativeEstablishedTemplate:
        'From your first lifer of {year} to your year-end milestone, celebrating the birds that expanded your life list.',
      unitLabel: 'New Species Recorded',
      firstLiferBadge: 'FIRST LIFER OF THE YEAR',
      finalLiferBadge: 'LAST LIFER OF THE YEAR',
      firstLiferBadgeTemplate: 'FIRST LIFER OF {year}',
      finalLiferBadgeTemplate: 'FINAL LIFER OF {year}',
      singleLiferBadgeTemplate: 'LIFER OF {year}',
      observedOnTemplate: 'observed on {date}',
      inauguralYearBaselineTemplate:
        'Earliest and latest species recorded in your inaugural exported year ({year}).'
    },
    where_you_looked_up: {
      eyebrow: 'BIRDING FOOTPRINT',
      title: 'Where You Looked Up',
      locationSingular: 'location',
      locationPlural: 'locations',
      regionSingular: 'region',
      regionPlural: 'regions',
      countrySingular: 'country',
      countryPlural: 'countries',
      unitLabelTemplate: '{regionsCount} Regions · {locationsCount} Locations',
      unitLabelFullTemplate: '{regionsCount} {regionsLabel}. {countriesCount} {countriesLabel}.',
      unitLabelFallbackTemplate: 'Recorded in {year}',
      mapAriaLabel: 'World map highlighting visited birding countries',
      listAriaLabel: 'Top countries by species observed',
      legendOneCountry: '1 country',
      legendTwoCountries: '2 countries',
      legendTopThree: 'Top 3',
      tooltipTopThree: ' — Top 3 by species',
      tooltipRecorded: ' — Sightings recorded',
      speciesBadgeTemplate: '{count} species',
      checklistsBadgeTemplate: '{count} {checklistsLabel}',
      lifersBadgeTemplate: '{count} {lifersLabel}',
      checklistSingular: 'checklist',
      checklistPlural: 'checklists',
      liferSingular: 'lifer',
      liferPlural: 'lifers'
    },
    favorite_patch: {
      eyebrow: 'MOST VISITED LOCATION',
      title: 'Favorite Patch',
      unitLabelTemplate: '{count} {visitLabel} in {year}',
      visitSingular: 'Visit',
      visitPlural: 'Visits',
      visitCountSingular: 'visit',
      visitCountPlural: 'visits',
      primaryBadgeLabel: 'Total Visits',
      secondaryBadgeLabel: 'Checklists',
      mostFrequentSpeciesBadge: 'MOST RECORDED SPECIES',
      patchLocationBadge: 'PATCH LOCATION',
      checklistsMetricLabel: 'checklists',
      countryMetricLabel: 'Country',
      fallbackPatchName: 'Favorite Birding Patch',
      visitedDateRangeTemplate: '{dateRange}',
      checklistSingular: 'checklist',
      checklistPlural: 'checklists'
    },
    richest_hotspot: {
      eyebrow: 'BIODIVERSITY HOTSPOT',
      title: 'Richest Hotspot',
      unitLabelTemplate: '{count} Distinct Species Recorded',
      primaryBadgeLabel: 'Distinct Species Recorded',
      secondaryBadgeLabel: 'Checklists Logged',
      mostAbundantSpeciesBadge: 'MOST ABUNDANT SPECIES AT THIS HOTSPOT',
      topSpeciesBadge: 'Top Species',
      topSpeciesRankBadgeTemplate: 'TOP SPECIES #{rank}',
      individualsMetricLabel: 'individuals',
      speciesBadgeTemplate: '{count} species',
      visitedDateRangeTemplate: '{dateRange}',
      fallbackHotspotName: 'Richest Hotspot'
    },
    most_active_month: {
      eyebrow: 'SEASONAL RHYTHM',
      title: 'Most Active Month',
      unitLabelTemplate: '{count} Checklists Submitted',
      supportingTemplate: '{count} distinct species recorded',
      chartHeading: 'Checklists by Month',
      chartTitle: 'Monthly Checklists (January–December)',
      tooltipTemplate: '{month}: {checklists} checklists, {species} species'
    },
    peak_species_day: {
      eyebrow: 'THE BIG DAY',
      title: 'Peak Species Day',
      heroValueTemplate: '{count} species',
      unitLabelTemplate: 'Recorded on {date}',
      supportingTemplate: '{checklists} checklists across {locations} locations',
      primaryBadgeLabel: 'Peak Species',
      secondaryBadgeLabel: 'Checklists',
      mostAbundantBadge: 'MOST NUMEROUS SPECIES',
      mostAbundantDayBadge: 'MOST NUMEROUS SPECIES',
      mostAbundantDayTiedBadgeTemplate: 'MOST NUMEROUS SPECIES ({count} TIED)',
      bigDayLifersBadge: 'BIG DAY LIFERS',
      lifersOnPeakDayBadge: 'LIFERS ON PEAK DAY',
      newLiferSingular: 'Lifer',
      newLiferPlural: 'Lifers',
      firstEverLifeObsSubtitle: 'First-ever life-list observations',
      multipleHotspotsTemplate: '{count} hotspots · {date}',
      checklistSingular: 'checklist',
      checklistPlural: 'checklists',
      presenceListsTemplate: '{count} lists',
      presenceRecordsMetricLabel: 'presence records',
      individualsMetricLabel: 'individuals'
    },
    most_productive_day: {
      eyebrow: 'HIGH-COUNT DAY',
      title: 'Most Productive Day',
      heroValueTemplate: '{count} birds',
      unitLabelTemplate: 'Tallied on {date}',
      supportingTemplate:
        '{species} species across {checklists} {checklistsLabel}',
      checklistSingular: 'checklist',
      checklistPlural: 'checklists',
      primaryBadgeLabel: 'Daily Total',
      secondaryBadgeLabel: 'Diversity That Day',
      secondaryBadgeValueTemplate: '{species} species · {checklists} {checklistsLabel}',
      largestFlockBadge: 'LARGEST SINGLE FLOCK THAT DAY',
      flockSizeMetricLabel: 'flock size',
      mostProductiveHotspotBadge: 'MOST PRODUCTIVE HOTSPOT',
      checklistsMetricLabel: 'Checklists',
      fallbackLocationName: 'Recorded Birding Location'
    },
    early_birder: {
      eyebrow: 'FIRST LIGHT IN THE FIELD',
      title: 'Early Birder',
      unitLabelTemplate: 'Earliest Checklist Start · {date}',
      supportingTemplate: '{species} · {individualsLabel}',
      primaryBadgeLabel: 'Checklist Diversity',
      secondaryBadgeLabel: 'Checklist Abundance',
      speciesBadgeTemplate: '{count} species',
      topSpeciesBadge: 'MOST NUMEROUS SPECIES',
      topSpeciesTiedBadgeTemplate: 'MOST NUMEROUS SPECIES ({count} TIED)',
      firstLightLocationBadge: 'Location',
      dawnLocationBadge: 'Location',
      locationDateAtTimeTemplate: '{date} at {time}',
      countryMetricLabel: 'Country',
      fallbackLocationName: 'Morning Birding Site'
    },
    night_owl: {
      eyebrow: 'AFTER DARK IN THE FIELD',
      title: 'Night Owl',
      unitLabelTemplate: 'Latest Checklist Start · {date}',
      supportingTemplate: '{species} · {individualsLabel}',
      primaryBadgeLabel: 'Checklist Diversity',
      secondaryBadgeLabel: 'Checklist Abundance',
      speciesBadgeTemplate: '{count} species',
      topSpeciesBadge: 'MOST NUMEROUS SPECIES',
      topSpeciesTiedBadgeTemplate: 'MOST NUMEROUS SPECIES ({count} TIED)',
      nocturnalLocationBadge: 'Location',
      locationDateAtTimeTemplate: '{date} at {time}',
      countryMetricLabel: 'Country',
      fallbackLocationName: 'Nocturnal Birding Site'
    }
  },
  wrappedCards: {
    intro: {
      headlineTemplate: 'Your {year} eBird Wrapped is ready!',
      subtitle: 'Dive into your year of birding'
    },
    total_lifers: {
      eyebrow: 'GOOD JOB!',
      label: 'new lifers',
      baselineNote:
        'Based on your exported eBird history (first recorded year in this file).',
      yoyMoreTemplate: '{pct}% more than {year}',
      yoyFewerTemplate: '{pct}% fewer than {year}',
      yoySameTemplate: 'Same as {year}'
    },
    total_species: {
      eyebrow: 'SHARP EYES!',
      label: 'different species recorded',
      avgConclusionTemplate:
        'An average of {avg} species per active birding day.'
    },
    total_birding_time: {
      eyebrow: "THAT'S DEDICATION!",
      label: 'hours spent birding'
    },
    total_distance_traveled: {
      eyebrow: 'WHAT A JOURNEY!',
      label: 'kilometers traveled while birding'
    },
    longest_session: {
      eyebrow: 'DEEP FOCUS!',
      label: 'minutes in your longest birding session'
    },
    single_outing: {
      eyebrow: 'IMPRESSIVE!',
      label: 'kilometers in your farthest single outing'
    },
    checklists_submitted: {
      eyebrow: 'WELL DOCUMENTED!',
      label: 'checklists submitted',
      individualsRecordedSingular: '1 individual recorded',
      individualsRecordedPluralTemplate: '{count} individuals recorded'
    },
    unbroken_momentum: {
      eyebrow: 'UNSTOPPABLE!',
      label: 'consecutive days of birding'
    },
    time_well_spent: {
      singleMonthSpanTemplate: 'In {month}',
      multiMonthSpanTemplate: 'From {startMonth} to {endMonth}',
      unitLabel: 'active birding days',
      pctConclusionTemplate: "That's {pct} of your year spent birding"
    },
    diurnal: {
      speciesSingular: '1 species',
      speciesPlural: '{count} species',
      individualsSingular: '1 individual',
      individualsPlural: '{count} individuals',
      presenceOnlyLabel: 'Checklist with presence-only records',
      presenceRecordLabel: 'presence record'
    },
    tiny_wonder: {
      title: 'Tiny Wonder',
      unitGrams: 'g'
    },
    the_giant: {
      title: 'The Giant',
      unitKilograms: 'kg'
    },
    every_bird_counted: {
      title: 'YOU NEVER LOST COUNT!',
      unitLabel: 'individuals counted'
    },
    top_three_frequent: {
      title: 'Most Frequently Encountered'
    },
    first_lifer: {
      title: 'First Lifer'
    },
    last_lifer: {
      title: 'Last Lifer'
    },
    first_bird_of_year: {
      title: 'First Species Recorded',
      individualSingular: 'individual',
      individualPlural: 'individuals',
      presenceRecordLabel: 'presence record'
    },
    last_bird_of_year: {
      title: 'Last Species Recorded'
    },
    most_productive_day: {
      title: 'ONE FOR THE BOOKS!'
    }
  }
};
