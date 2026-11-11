/**
 * eBird Wrapped — Privacy-Preserving Analytics Types (Module 13)
 *
 * PRIVACY MANDATE:
 * Never transmit:
 * - Uploaded files or filenames
 * - Bird species names (common or scientific)
 * - Observation dates or times
 * - Locations, coordinates, or geographic details
 * - Checklist IDs (Submission IDs)
 * - Observation counts or individual bird counts
 * - Any raw eBird data or personal birding activity
 * - User-ID or Google Signals
 */

export type AnalyticsConsentState = 'pending' | 'granted' | 'declined';

export type StoryCardType =
  | 'cover'
  | 'numbers'
  | 'top_bird'
  | 'world'
  | 'rhythm'
  | 'discoveries';

export type ShareCardAspectRatio = '9:16' | '4:5';

export type UploadFileFormatCategory = 'zip' | 'csv' | 'demo';

export type UploadErrorCategory =
  | 'empty_file'
  | 'file_too_large'
  | 'unsupported_format'
  | 'invalid_zip'
  | 'missing_columns'
  | 'parse_error';

/**
 * Strictly allowlisted product events and their non-identifying parameters.
 */
export interface AnalyticsEventMap {
  page_view: {
    page_path?: '/ebirdwrapped' | '/ebirdwrapped/stories' | '/ebirdwrapped/share';
    page_title?: string;
  };
  upload_started: {
    file_format: UploadFileFormatCategory;
  };
  upload_completed: {
    file_format: UploadFileFormatCategory;
  };
  upload_failed: {
    error_category: UploadErrorCategory;
  };
  wrapped_generated: {
    is_partial_year: boolean;
    is_demo: boolean;
  };
  story_viewed: {
    story_type: StoryCardType;
    story_index: number;
  };
  story_completed: {
    total_stories: number;
  };
  card_downloaded: {
    story_type: StoryCardType;
    card_format: ShareCardAspectRatio;
  };
  share_clicked: {
    story_type: StoryCardType;
    card_format: ShareCardAspectRatio;
    share_method: 'web_share' | 'download_fallback';
  };
  portfolio_clicked: {
    destination: 'author_site' | 'credits';
  };
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

export type SafeEventParams = Record<string, string | number | boolean>;

export interface IAnalyticsAdapter {
  readonly name: 'ga4' | 'noop';
  initialize(): void;
  disable?(): void;
  trackEvent<K extends AnalyticsEventName>(
    eventName: K,
    params: SafeEventParams
  ): void;
}

export interface IAnalyticsService {
  getConsentState(): AnalyticsConsentState;
  getActiveAdapterName(): 'ga4' | 'noop';
  grantConsent(): void;
  declineConsent(): void;
  trackEvent<K extends AnalyticsEventName>(
    eventName: K,
    params?: AnalyticsEventMap[K]
  ): void;
}
