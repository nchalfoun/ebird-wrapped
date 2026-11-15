export const APP_CONFIG = {
  appName: 'eBird Wrapped',
  websiteUrl: 'noeliachalfoun.com/ebirdwrapped',
  author: 'Noelia Chalfoun',
  activeThemeId: 'personal-collection',
  disclaimer:
    'eBird Wrapped is an independent project and is not affiliated with, endorsed by, or sponsored by the Cornell Lab of Ornithology or eBird.',
  privacyGuarantee:
    '100% client-side processing. Your eBird observation export never leaves your browser.',
  maxRecommendedFileSizeBytes: 150 * 1024 * 1024, // 150 MB guardrail
  zipSecurity: {
    maxZipEntries: 100,
    maxUncompressedCsvSizeBytes: 250 * 1024 * 1024, // 250 MB max uncompressed CSV
    maxTotalUncompressedZipSizeBytes: 300 * 1024 * 1024, // 300 MB max total archive content
    maxCompressionRatio: 100,
    compressionRatioThresholdBytes: 5 * 1024 * 1024 // 5 MB threshold before ratio check
  },
  shareCardDimensions: {
    '9:16': { width: 1080, height: 1920 },
    '4:5': { width: 1080, height: 1350 }
  },
  designCriteria: {
    mobileValidationWidthsPx: [375, 390, 430] as const,
    minTouchTargetPx: 44,
    allowHorizontalScroll: false,
    allowStoryPlayerVerticalScroll: false,
    maxPrimaryActionsPerScreen: 1
  }
} as const;
