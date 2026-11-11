import type { LocaleMessages } from '../types';

export const enMessages: LocaleMessages = {
  locale: 'en',
  document: {
    title: 'eBird Wrapped — Your Year in Birding',
    description:
      'Transform your personal eBird export into a playful, visual, and shareable annual birding recap. 100% client-side and privacy-first.'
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
    trustSignals: 'Free · No account required',
    privacyStatement:
      '100% client-side processing. Your eBird observation export never leaves your browser.',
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
    howItWorksLabel: 'How to Share Your Wrapped',
    termsLabel: 'Terms & Conditions',
    analyticsPreferencesLabel: 'Privacy & Analytics',
    stickerAttributionTemplate: 'Bird stickers: {link} by Huashu (CC BY 4.0).',
    stickerProjectName: 'huashu-bird-sticker',
    stickerProjectUrl: 'https://github.com/alchaincyf/huashu-bird-sticker'
  },
  infoPages: {
    homeLabel: 'Home',
    homeAriaLabel: 'Return to Home',
    returnToStoryTemplate: 'Return to Story',
    returnToStoryWithYearTemplate: 'Return to {year} Story',
    about: {
      title: 'About eBird Wrapped',
      paragraphs: [
        "Hi! I'm Noelia.",
        'I created eBird Wrapped as a personal project, inspired by two things I enjoy: observing birds and building digital experiences.',
        "As the year comes to an end, I love looking back at the places I've explored, the species I've encountered, and all the little moments that made each birding adventure special. I wanted a fun and visual way to revisit those memories and share my year in birding — something like a year-end recap, but for birdwatchers.",
        'So I decided to build it myself.',
        'What started as a tool to explore my own eBird statistics gradually became something I wanted to share with the birding community. My hope is that other birders will enjoy discovering their own year in birding, celebrating their milestones, and sharing a little piece of their adventures.',
        "eBird Wrapped is an independent project, built with curiosity, creativity, and a lot of love for birds. It's free to use, and I hope it brings a little extra joy to looking back at your year."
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
      title: 'How to Share Your Wrapped',
      intro:
        'eBird Wrapped transforms your personal eBird observation export into an annual story recap right inside your browser.',
      sections: [
        {
          title: '1. 100% Local Processing',
          bodyTemplate:
            'When you upload your official eBird {zipCode} or {csvCode} download, all parsing, checklist deduplication, taxonomy resolution, and metric calculations happen locally in browser memory. Your observation records, coordinates, and checklists never leave your device.'
        },
        {
          title: '2. Your Year in Birding',
          bodyTemplate:
            'The player inspects your observations for the target year—highlighting active birding days, streaks, distance and hours on trails, species milestones, taxonomic families, lifers, regional diversity, hotspots, and seasonal activity charts.'
        },
        {
          title: '3. Clean Card Sharing',
          bodyTemplate:
            'Use the Share control on any story card to export a standalone 9:16 image ready for sharing, without browser navigation chrome or overlays.'
        }
      ]
    },
    terms: {
      title: 'Terms & Conditions',
      intro:
        'By using eBird Wrapped, you agree to the following simple, transparent terms.',
      sections: [
        {
          title: 'Independent Project',
          bodyTemplate:
            'eBird Wrapped is an independent community project created by Noelia Chalfoun and is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird.'
        },
        {
          title: 'Client-Side Data & Accuracy',
          bodyTemplate:
            'Your uploaded eBird files remain exclusively on your own device and are never transmitted to any server. Summary statistics depend on the completeness of the exported CSV file you supply and are provided as-is for personal enjoyment.'
        },
        {
          title: 'Anonymous Usage Analytics',
          bodyTemplate:
            'With your explicit consent, eBird Wrapped uses Google Analytics 4 (with Google Signals and ad personalization disabled) solely to count anonymous app events such as page views and story card exports. Your personal eBird data—including filenames, species, dates, locations, coordinates, and counts—is never transmitted.'
        },
        {
          title: 'Artwork & Credits',
          bodyTemplate:
            'Species bird stickers belong to the {stickerLink} collection by Huashu and are used in accordance with Creative Commons Attribution 4.0 (CC BY 4.0).'
        }
      ],
      stickerCollectionName: 'huashu-bird-sticker',
      stickerCollectionUrl: 'https://github.com/alchaincyf/huashu-bird-sticker'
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
      'Optional anonymous usage analytics (Google Analytics 4) help understand which features are used.',
    bannerPrivacyNote:
      'Personal eBird data—files, species, dates, locations, or counts—is never transmitted.',
    acceptLabel: 'Accept',
    declineLabel: 'Decline',
    settingsLinkLabel: 'Learn more',
    dialogTitle: 'Privacy & Analytics Preferences',
    dialogCloseAriaLabel: 'Close Privacy and Analytics Preferences',
    dialogDescription:
      'Optional anonymous usage analytics help improve eBird Wrapped by counting general interactions (such as page views, upload format, and card shares) with Google Signals and ad personalization disabled.',
    dialogPrivacyGuarantee:
      'Your personal eBird data—uploaded files, filenames, bird species, dates, locations, coordinates, checklist IDs, and counts—is never transmitted to Google Analytics.',
    statusLabelPrefix: 'Current choice',
    statusPending: 'Not yet decided (analytics disabled)',
    statusGranted: 'Accepted (anonymous analytics enabled)',
    statusDeclined: 'Declined (analytics disabled)',
    infoCardTitle: 'Your Analytics Preference',
    manageButtonLabel: 'Manage analytics preference'
  }
};
