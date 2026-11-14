import type {
  DiurnalBlockSummary,
  EcologicalInsightsValue,
  MetricStatus,
  ShareSafeAnnualWrappedMetrics,
  YearTemporalContext
} from './metrics';
import type { TaxonResolutionConfidence } from './data-spec';
import type { SupportedLocale } from '../i18n';
import type { SpeciesNamePreference } from '../preferences';

/**
 * 20-Card Consolidated Story Catalog identifiers in canonical presentation order.
 */
export type StoryCardId =
  | 'your_year_in_feathers'
  | 'time_well_spent'
  | 'every_bird_counted'
  | 'unbroken_momentum'
  | 'top_three_frequent'
  | 'hours_and_trails'
  | 'biggest_flock'
  | 'family_diversity'
  | 'ecological_insights'
  | 'peak_discovery_month'
  | 'first_and_final_lifer'
  | 'where_you_looked_up'
  | 'favorite_patch'
  | 'most_active_month'
  | 'richest_hotspot'
  | 'most_productive_day'
  | 'peak_species_day'
  | 'early_birder'
  | 'night_owl'
  | 'birding_personality';

/**
 * Conceptual story groups:
 * - 'core': Broadly available narrative spine
 * - 'achievement': Milestones and records included when earned
 * - 'bonus': Specialized insights included when sufficient data exists
 */
export type StoryGroup = 'core' | 'achievement' | 'bonus';

/**
 * Distinct visual compositions tailored to each story card's central idea.
 */
export type StoryLayoutArchetype =
  | 'hero_stat'
  | 'illustrated_spotlight'
  | 'top_three_species_ranking'
  | 'ecological_insights'
  | 'location_protagonist'
  | 'lifer_bookends'
  | 'world_map_footprint'
  | 'bar_chart'
  | 'diurnal_extreme'
  | 'timeline_pair'
  | 'badge_persona';

/**
 * Unified Natural Motif Library identifiers.
 */
export type NaturalMotifId =
  | 'botanical_seeds'
  | 'leaves_branch'
  | 'feather_wing'
  | 'topographic_lines'
  | 'celestial_cycles'
  | 'footprints_sprouts';

/**
 * Match level for Huashu Bird Sticker illustrations.
 * Never substitutes generic family silhouettes for specific species.
 */
export type StickerMatchLevel = 'species' | 'unmatched';

export type StickerResolutionMethod =
  | 'scientific_name'
  | 'crosswalk_synonym'
  | 'ebird_code'
  | 'common_name'
  | 'unmatched';

export type DiurnalPeriod = DiurnalBlockSummary['blockId'];

export interface StickerResolution {
  readonly speciesBinomial: string;
  readonly resolvedScientificName: string;
  readonly huashuId: string | null;
  readonly ebirdCode: string | null;
  readonly avibaseId: string | null;
  readonly commonName: string;
  readonly matchLevel: StickerMatchLevel;
  readonly resolvedVia: StickerResolutionMethod;
  readonly isExactSpeciesMatch: boolean;
  readonly isBundledLocally: boolean;
  readonly badgeLabelEn: string;
  readonly assetPath: string;
  readonly imageUrl: string | null;
  readonly svgMarkup: string;
  readonly source: string;
  readonly sourceUrl: string;
  readonly artist: string;
  readonly license: string;
  readonly attributionText: string;
}

export interface StoryPillItem {
  readonly label: string;
  readonly value: string;
}

export interface StorySpotlightNode {
  readonly badge: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly locationLine?: string;
  readonly metricValue: string;
  readonly metricLabel: string;
  readonly sticker?: StickerResolution;
}

export interface StoryListEntry {
  readonly rank: number;
  readonly isTiedWithPrevious?: boolean;
  readonly primaryLabel: string;
  readonly secondaryLabel: string;
  readonly metricBadge: string;
  readonly subMetricBadge?: string;
  readonly flagEmoji?: string;
  readonly sticker?: StickerResolution;
  readonly confidence?: TaxonResolutionConfidence;
}

export interface MonthlyBarItem {
  readonly month: number;
  /** Always the full English month name (Rule 1.2: January .. December) */
  readonly monthFullName: string;
  readonly primaryValue: number;
  readonly secondaryValue: number;
  readonly tooltipText: string;
  readonly heightPct: number;
  readonly isPeak: boolean;
}

export interface StoryMonthlyChart {
  readonly chartHeading?: string;
  readonly chartTitle: string;
  readonly bars: readonly MonthlyBarItem[];
}

export interface StoryLocationShowcase {
  readonly hotspotName: string;
  readonly countyName: string | null;
  readonly regionDisplay: string | null;
  readonly countryCode: string | null;
  readonly countryName: string | null;
  readonly flagEmoji: string;
  readonly dateRangeOrDateLabel: string | null;
  readonly primaryBadgeLabel: string;
  readonly primaryBadgeValue: string;
  readonly secondaryBadgeLabel?: string;
  readonly secondaryBadgeValue?: string;
}

export type BirdingPersonalityId =
  | 'horizon_seeker'
  | 'life_list_pioneer'
  | 'local_guardian'
  | 'relentless_streaker'
  | 'dawn_dusk_sentinel'
  | 'mindful_naturalist';

export type EcologicalStandoutCategoryId =
  | 'tiny_wonder'
  | 'giant'
  | 'traveler'
  | 'predator'
  | 'conservation_watch';

export interface EcologicalStandoutSpecies {
  readonly commonName: string;
  readonly resolvedScientificName: string;
  readonly isInferred: boolean;
  readonly sticker?: StickerResolution;
}

export interface EcologicalStandoutItem {
  readonly categoryId: EcologicalStandoutCategoryId;
  readonly categoryLabel: string;
  readonly attributeLabel: string;
  readonly isTied: boolean;
  readonly hasInferredData: boolean;
  readonly species: readonly EcologicalStandoutSpecies[];
}

export interface WrappedStoryCard {
  readonly cardId: StoryCardId;
  readonly targetYear: number;
  readonly group: StoryGroup;
  readonly layoutArchetype: StoryLayoutArchetype;
  readonly stepNumber: number;
  readonly totalSteps: number;
  readonly eyebrow: string;
  readonly title: string;
  readonly narrative: string;
  readonly locale?: SupportedLocale;
  /** Shared background across all story cards: Forest Green (#174B3A) */
  readonly backgroundHex: '#174B3A';
  readonly motifId: NaturalMotifId;
  readonly motifSvgMarkup: string;
  readonly status: MetricStatus;
  readonly isTiedLeader: boolean;
  readonly heroStat: {
    readonly value: string;
    readonly unitLabel: string;
    readonly supportingLine: string;
  };
  readonly secondaryHeroStat?: {
    readonly value: string;
    readonly unitLabel: string;
  };
  readonly supportingPills: readonly StoryPillItem[];
  readonly spotlightPair?: readonly StorySpotlightNode[];
  readonly rankedList?: readonly StoryListEntry[];
  readonly monthlyChart?: StoryMonthlyChart;
  readonly sticker?: StickerResolution;
  readonly locationShowcase?: StoryLocationShowcase;
  readonly visitedCountryCodes?: readonly string[];
  readonly topCountryCodes?: readonly string[];
  readonly diurnalTheme?: 'dawn' | 'night';
  readonly personalityId?: BirdingPersonalityId;
  readonly ecologicalInsights?: EcologicalInsightsValue;
  readonly ecologicalStandouts?: readonly EcologicalStandoutItem[];
  /** Optional concise single-line context or attribution note when genuinely needed */
  readonly contextNote: string | null;
}

export interface WrappedStoryDeck {
  readonly targetYear: number;
  readonly availableYearsDesc: readonly number[];
  readonly temporalContext: YearTemporalContext;
  readonly temporalContextBadge: string;
  readonly includeLocationNames: boolean;
  readonly locale?: SupportedLocale;
  readonly speciesNamePreference?: SpeciesNamePreference;
  readonly cards: readonly WrappedStoryCard[];
  readonly shareSafeMetrics: ShareSafeAnnualWrappedMetrics;
}
