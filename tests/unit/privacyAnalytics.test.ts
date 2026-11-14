import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  containsSensitivePattern,
  GA4AnalyticsAdapter,
  NoOpAnalyticsAdapter,
  PrivacyAnalyticsManager,
  sanitizeAnalyticsPayload,
  sanitizePagePath,
  type GA4WindowLike
} from '../../src/modules/13-privacy-analytics/privacyAnalytics';
import {
  mountConsentUi,
  renderConsentBannerHtml
} from '../../src/modules/10-story-player/consentUi';
import { renderInfoPage } from '../../src/modules/10-story-player/infoPages';
import { renderGlobalFooter } from '../../src/modules/10-story-player/siteFooter';
import { getStoryCardAnalyticsType } from '../../src/modules/10-story-player/storyPlayer';
import type { IAnalyticsAdapter } from '../../src/types/analytics';
import type { StoryCardId } from '../../src/types/story';

const REPO_ROOT = resolve(__dirname, '../..');

function collectAllFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...collectAllFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe('Module 13 — Privacy & Analytics Interfaces (Milestone 1 Boundary)', () => {
  let mockStorageMap: Map<string, string>;
  let mockStorage: Pick<Storage, 'getItem' | 'setItem'>;

  beforeEach(() => {
    mockStorageMap = new Map<string, string>();
    mockStorage = {
      getItem: (k: string) => mockStorageMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mockStorageMap.set(k, v);
      }
    };
  });

  describe('Environment & Git Ignore Verification', () => {
    it('keeps .env ignored by Git, provides .env.example placeholder, and never hardcodes the production Measurement ID in src/', () => {
      const ignoredEnv = execSync('git check-ignore ".env"', {
        cwd: REPO_ROOT,
        encoding: 'utf-8'
      }).trim();
      expect(ignoredEnv).toBe('.env');

      const trackedEnv = execSync('git ls-files ".env"', {
        cwd: REPO_ROOT,
        encoding: 'utf-8'
      }).trim();
      expect(trackedEnv).toBe('');

      const envExamplePath = resolve(REPO_ROOT, '.env.example');
      expect(existsSync(envExamplePath)).toBe(true);
      const envExampleContent = readFileSync(envExamplePath, 'utf-8');
      expect(envExampleContent).toContain('VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX');

      // Verify no file in src/ hardcodes the real Measurement ID
      const envPath = resolve(REPO_ROOT, '.env');
      if (existsSync(envPath)) {
        const envText = readFileSync(envPath, 'utf-8');
        const idMatch = envText.match(/VITE_GA_MEASUREMENT_ID=(G-[A-Z0-9]+)/);
        const configuredId = idMatch?.[1];
        expect(configuredId).toBeTruthy();

        const srcFiles = collectAllFiles(resolve(REPO_ROOT, 'src'));
        for (const file of srcFiles) {
          const code = readFileSync(file, 'utf-8');
          expect(code).not.toContain(configuredId!);
        }
      }

      // Ensure Vite can statically inline VITE_GA_MEASUREMENT_ID during `vite build`
      const analyticsSource = readFileSync(
        resolve(REPO_ROOT, 'src/modules/13-privacy-analytics/privacyAnalytics.ts'),
        'utf-8'
      );
      expect(analyticsSource).toContain('import.meta.env.VITE_GA_MEASUREMENT_ID');
      expect(analyticsSource).not.toContain('import.meta?.env');
    });
  });

  describe('Milestone 1 No-Op Default & Consent Gate', () => {
    it('defaults to NoOpAnalyticsAdapter in Milestone 1 with zero network or script loading', () => {
      const manager = new PrivacyAnalyticsManager({
        storage: mockStorage
      });

      expect(manager.getConsentState()).toBe('pending');
      expect(manager.getActiveAdapterName()).toBe('noop');

      const noOp = new NoOpAnalyticsAdapter();
      expect(noOp.name).toBe('noop');
      expect(() => noOp.initialize()).not.toThrow();
      expect(() =>
        noOp.trackEvent('page_view', { page_path: '/ebirdwrapped' })
      ).not.toThrow();
    });

    it('blocks all event dispatch when consent is pending or declined, and routes sanitized payloads when consent is granted', () => {
      const initializeSpy = vi.fn();
      const trackEventSpy = vi.fn();
      const mockAdapter: IAnalyticsAdapter = {
        name: 'ga4',
        initialize: initializeSpy,
        trackEvent: trackEventSpy
      };

      const manager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter: mockAdapter
      });

      expect(manager.getConsentState()).toBe('pending');
      expect(manager.getActiveAdapterName()).toBe('noop');
      manager.trackEvent('upload_started', { file_format: 'zip' });
      expect(trackEventSpy).not.toHaveBeenCalled();

      manager.declineConsent();
      expect(manager.getConsentState()).toBe('declined');
      manager.trackEvent('upload_completed', { file_format: 'zip' });
      expect(trackEventSpy).not.toHaveBeenCalled();

      manager.grantConsent();
      expect(manager.getConsentState()).toBe('granted');
      expect(initializeSpy).toHaveBeenCalledTimes(1);

      manager.trackEvent('page_view', {
        page_path: '/ebirdwrapped',
        page_title: 'eBird Wrapped'
      });
      manager.trackEvent('upload_started', { file_format: 'zip' });
      manager.trackEvent('upload_completed', { file_format: 'zip' });
      manager.trackEvent('upload_failed', { error_category: 'invalid_zip' });
      manager.trackEvent('wrapped_generated', {
        is_partial_year: false,
        is_demo: false
      });
      manager.trackEvent('story_viewed', {
        story_type: 'top_bird',
        story_index: 2
      });
      manager.trackEvent('story_completed', { total_stories: 6 });
      manager.trackEvent('card_downloaded', {
        story_type: 'top_bird',
        card_format: '9:16'
      });
      manager.trackEvent('share_clicked', {
        story_type: 'discoveries',
        card_format: '4:5',
        share_method: 'web_share'
      });
      manager.trackEvent('portfolio_clicked', { destination: 'author_site' });

      expect(trackEventSpy).toHaveBeenCalledTimes(10);
      expect(trackEventSpy).toHaveBeenNthCalledWith(1, 'page_view', {
        page_path: '/ebirdwrapped',
        page_title: 'eBird Wrapped',
        page_location: 'https://noeliachalfoun.com/ebirdwrapped'
      });
    });
  });

  describe('Zero-PII Sanitizer & Forbidden Field Stripping', () => {
    it('strips forbidden eBird fields, filenames, species, coordinates, dates, checklist IDs, and URL query strings', () => {
      expect(containsSensitivePattern('MyEBirdData.zip')).toBe(true);
      expect(containsSensitivePattern('observations.csv')).toBe(true);
      expect(containsSensitivePattern('2025-04-20')).toBe(true);
      expect(containsSensitivePattern('S19283746')).toBe(true);
      expect(containsSensitivePattern('-34.6083')).toBe(true);
      expect(containsSensitivePattern('top_bird')).toBe(false);

      // URL query parameters and hashes must never leak through page_view
      expect(
        sanitizePagePath(
          'https://noeliachalfoun.com/ebirdwrapped/stories?species=Furnarius+rufus&lat=-34.6083#S123456'
        )
      ).toBe('/ebirdwrapped/stories');

      // Attempt to inject forbidden keys into an event payload at runtime
      const dirtyPayload = {
        file_format: 'zip',
        fileName: 'MyEBirdData.zip',
        scientificName: 'Furnarius rufus',
        commonName: 'Rufous Hornero',
        submissionId: 'S12345678',
        latitude: -34.6083,
        longitude: -58.3516,
        date: '2025-04-20',
        count: 42,
        user_id: 'birder123'
      };

      const cleaned = sanitizeAnalyticsPayload('upload_completed', dirtyPayload);
      expect(cleaned).toEqual({ file_format: 'zip' });
      expect(cleaned).not.toHaveProperty('fileName');
      expect(cleaned).not.toHaveProperty('scientificName');
      expect(cleaned).not.toHaveProperty('commonName');
      expect(cleaned).not.toHaveProperty('submissionId');
      expect(cleaned).not.toHaveProperty('latitude');
      expect(cleaned).not.toHaveProperty('longitude');
      expect(cleaned).not.toHaveProperty('date');
      expect(cleaned).not.toHaveProperty('count');
      expect(cleaned).not.toHaveProperty('user_id');
    });
  });

  describe('GA4AnalyticsAdapter & End-to-End Consent Lifecycle', () => {
    function createMockBrowserEnv() {
      const appendedScripts: Array<{
        async: boolean;
        src: string;
        attributes: Record<string, string>;
      }> = [];

      const mockDocument = {
        head: {
          appendChild: (node: {
            async: boolean;
            src: string;
            attributes: Record<string, string>;
          }) => {
            appendedScripts.push(node);
            return node;
          }
        },
        querySelector: (selector: string) => {
          return (
            appendedScripts.find(
              (script) =>
                selector.includes(script.src) ||
                (script.attributes['data-ga4-measurement-id'] &&
                  selector.includes(script.attributes['data-ga4-measurement-id']))
            ) ?? null
          );
        },
        createElement: (_tag: string) => {
          const attributes: Record<string, string> = {};
          return {
            async: false,
            src: '',
            attributes,
            setAttribute(k: string, v: string) {
              attributes[k] = v;
            }
          };
        }
      } as unknown as Document;

      const gtagCalls: unknown[][] = [];
      const mockWindow: GA4WindowLike = {
        dataLayer: [],
        gtag: (...args: unknown[]) => {
          gtagCalls.push(args);
        }
      };

      return { appendedScripts, gtagCalls, mockDocument, mockWindow };
    }

    it('does not load gtag.js or send events while consent is pending', () => {
      const { appendedScripts, gtagCalls, mockDocument, mockWindow } =
        createMockBrowserEnv();

      const adapter = new GA4AnalyticsAdapter('G-TEST1234', {
        documentRef: mockDocument,
        windowRef: mockWindow
      });
      const manager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter
      });

      expect(manager.getConsentState()).toBe('pending');
      expect(manager.getActiveAdapterName()).toBe('noop');
      expect(appendedScripts).toHaveLength(0);
      expect(gtagCalls).toHaveLength(0);

      manager.trackEvent('page_view', { page_path: '/ebirdwrapped' });
      manager.trackEvent('upload_started', { file_format: 'zip' });
      expect(appendedScripts).toHaveLength(0);
      expect(gtagCalls).toHaveLength(0);
    });

    it('declining consent persists the choice and results in zero GA4 script loads or requests', () => {
      const { appendedScripts, gtagCalls, mockDocument, mockWindow } =
        createMockBrowserEnv();

      const adapter = new GA4AnalyticsAdapter('G-TEST1234', {
        documentRef: mockDocument,
        windowRef: mockWindow
      });
      const manager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter
      });

      manager.declineConsent();
      expect(manager.getConsentState()).toBe('declined');
      expect(manager.getActiveAdapterName()).toBe('noop');
      expect(mockStorageMap.get(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('declined');

      manager.trackEvent('page_view', { page_path: '/ebirdwrapped' });
      manager.trackEvent('wrapped_generated', {
        is_partial_year: false,
        is_demo: false
      });

      expect(appendedScripts).toHaveLength(0);
      expect(gtagCalls).toHaveLength(0);
    });

    it('accepting consent initializes GA4 exactly once with privacy settings and dispatches sanitized events', () => {
      const { appendedScripts, gtagCalls, mockDocument, mockWindow } =
        createMockBrowserEnv();

      const adapter = new GA4AnalyticsAdapter('G-TEST1234', {
        documentRef: mockDocument,
        windowRef: mockWindow
      });
      const manager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter
      });

      manager.grantConsent();
      manager.grantConsent();

      expect(manager.getConsentState()).toBe('granted');
      expect(manager.getActiveAdapterName()).toBe('ga4');
      expect(mockStorageMap.get(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('granted');
      expect(appendedScripts).toHaveLength(1);
      expect(appendedScripts[0]?.async).toBe(true);
      expect(appendedScripts[0]?.src).toBe(
        'https://www.googletagmanager.com/gtag/js?id=G-TEST1234'
      );

      // Should call gtag('js', Date) and gtag('config', ...) once
      const jsCalls = gtagCalls.filter((c) => c[0] === 'js');
      const configCalls = gtagCalls.filter((c) => c[0] === 'config');
      expect(jsCalls).toHaveLength(1);
      expect(configCalls).toHaveLength(1);
      expect(configCalls[0]?.[1]).toBe('G-TEST1234');
      expect(configCalls[0]?.[2]).toMatchObject({
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });

      manager.trackEvent('story_viewed', {
        story_type: 'top_bird',
        story_index: 5
      });

      const eventCalls = gtagCalls.filter((c) => c[0] === 'event');
      expect(eventCalls).toHaveLength(1);
      expect(eventCalls[0]).toEqual([
        'event',
        'story_viewed',
        { story_type: 'top_bird', story_index: 5 }
      ]);
    });

    it('respects previously stored consent decisions on subsequent visits and supports changing decision later', () => {
      // Subsequent visit after declining
      mockStorageMap.set(ANALYTICS_CONSENT_STORAGE_KEY, 'declined');
      const declinedEnv = createMockBrowserEnv();
      const declinedManager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter: new GA4AnalyticsAdapter('G-TEST1234', {
          documentRef: declinedEnv.mockDocument,
          windowRef: declinedEnv.mockWindow
        })
      });
      expect(declinedManager.getConsentState()).toBe('declined');
      expect(declinedManager.getActiveAdapterName()).toBe('noop');
      expect(declinedEnv.appendedScripts).toHaveLength(0);
      declinedManager.trackEvent('page_view', { page_path: '/ebirdwrapped' });
      expect(declinedEnv.gtagCalls).toHaveLength(0);

      // Subsequent visit after accepting
      mockStorageMap.set(ANALYTICS_CONSENT_STORAGE_KEY, 'granted');
      const grantedEnv = createMockBrowserEnv();
      const grantedManager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter: new GA4AnalyticsAdapter('G-TEST1234', {
          documentRef: grantedEnv.mockDocument,
          windowRef: grantedEnv.mockWindow
        })
      });
      expect(grantedManager.getConsentState()).toBe('granted');
      expect(grantedManager.getActiveAdapterName()).toBe('ga4');
      expect(grantedEnv.appendedScripts).toHaveLength(1);

      // Revoking consent later disables further event tracking
      grantedManager.declineConsent();
      expect(grantedManager.getConsentState()).toBe('declined');
      expect(grantedManager.getActiveAdapterName()).toBe('noop');
      expect(grantedEnv.mockWindow['ga-disable-G-TEST1234']).toBe(true);

      const callsBeforeRevokedTrack = grantedEnv.gtagCalls.length;
      grantedManager.trackEvent('share_clicked', {
        story_type: 'cover',
        card_format: '9:16',
        share_method: 'web_share'
      });
      expect(grantedEnv.gtagCalls.length).toBe(callsBeforeRevokedTrack);

      // Changing consent from declined back to granted restores tracking without duplicating scripts
      grantedManager.grantConsent();
      expect(grantedManager.getConsentState()).toBe('granted');
      expect(grantedManager.getActiveAdapterName()).toBe('ga4');
      expect(grantedEnv.mockWindow['ga-disable-G-TEST1234']).toBe(false);
      expect(grantedEnv.appendedScripts).toHaveLength(1);
      grantedManager.trackEvent('page_view', { page_path: '/ebirdwrapped' });
      expect(
        grantedEnv.gtagCalls.filter((c) => c[0] === 'event' && c[1] === 'page_view')
      ).toHaveLength(1);

      // Changing from previously persisted declined -> granted initializes GA4 for the first time
      declinedManager.grantConsent();
      expect(declinedManager.getConsentState()).toBe('granted');
      expect(declinedManager.getActiveAdapterName()).toBe('ga4');
      expect(declinedEnv.appendedScripts).toHaveLength(1);
      declinedManager.trackEvent('page_view', { page_path: '/ebirdwrapped' });
      expect(
        declinedEnv.gtagCalls.filter((c) => c[0] === 'event' && c[1] === 'page_view')
      ).toHaveLength(1);
    });

    it('falls back safely to NoOp when Measurement ID is missing, empty, or placeholder', () => {
      for (const badId of [undefined, null, '', '   ', 'G-XXXXXXXXXX', 'invalid']) {
        const manager = new PrivacyAnalyticsManager({
          storage: mockStorage,
          measurementId: badId
        });
        manager.grantConsent();
        expect(manager.getConsentState()).toBe('granted');
        expect(manager.getActiveAdapterName()).toBe('noop');
        expect(() =>
          manager.trackEvent('page_view', { page_path: '/ebirdwrapped' })
        ).not.toThrow();
      }
    });
  });

  describe('Consent UI & Story Card Type Mapping', () => {
    it('renders a non-blocking consent banner only while pending without preselecting acceptance', () => {
      const pendingHtml = renderConsentBannerHtml('pending');
      expect(pendingHtml).toContain('id="analytics-consent-banner"');
      expect(pendingHtml).toContain('usage analytics');
      expect(pendingHtml).not.toContain('anonymous usage analytics');
      expect(pendingHtml).toContain('never transmitted');
      expect(pendingHtml).toContain('id="analytics-consent-accept-btn"');
      expect(pendingHtml).toContain('id="analytics-consent-decline-btn"');
      expect(pendingHtml).not.toContain('checked');

      expect(renderConsentBannerHtml('granted')).toBe('');
      expect(renderConsentBannerHtml('declined')).toBe('');
    });

    it('renders privacy preferences controls exclusively in Terms & Conditions without standalone footer button or duplicate dialog', () => {
      const footerHtml = renderGlobalFooter({ tone: 'landing' });
      expect(footerHtml).not.toContain('data-analytics-preferences="true"');
      expect(footerHtml).not.toContain('Privacy &amp; Analytics');
      expect(footerHtml).not.toContain('Bird stickers');

      const infoContainer = {
        innerHTML: '',
        querySelector: () => null,
        querySelectorAll: () => []
      } as unknown as HTMLElement;

      // Pending state
      renderInfoPage(infoContainer, {
        page: 'terms',
        hasActiveSession: false,
        analyticsConsentState: 'pending',
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });
      expect(infoContainer.innerHTML).toContain('Not yet decided');

      // Granted state
      renderInfoPage(infoContainer, {
        page: 'terms',
        hasActiveSession: false,
        analyticsConsentState: 'granted',
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });
      expect(infoContainer.innerHTML).toContain('Usage Analytics &amp; Privacy');
      expect(infoContainer.innerHTML).not.toContain('Your Analytics Preference');
      expect(infoContainer.innerHTML).toContain(
        'With your consent, eBird Wrapped uses Google Analytics 4'
      );
      expect(infoContainer.innerHTML).toContain(
        'never transmitted to Google Analytics'
      );
      expect(infoContainer.innerHTML).toContain(
        'Optional usage analytics help improve eBird Wrapped'
      );
      expect(infoContainer.innerHTML).toContain('Contact &amp; Links');
      expect(infoContainer.innerHTML).toContain('Accepted (usage analytics enabled)');
      expect(infoContainer.innerHTML).not.toContain('anonymous');
      expect(infoContainer.innerHTML).toContain('id="info-analytics-decline-btn"');
      expect(infoContainer.innerHTML).toContain('id="info-analytics-accept-btn"');

      // Declined state
      renderInfoPage(infoContainer, {
        page: 'terms',
        hasActiveSession: false,
        analyticsConsentState: 'declined',
        onGoHome: () => {},
        onResumeSession: () => {},
        onNavigatePage: () => {}
      });
      expect(infoContainer.innerHTML).toContain('Declined (usage analytics disabled)');
    });

    it('maps every StoryCardId to an allowlisted StoryCardType', () => {
      const allCardIds: StoryCardId[] = [
        'time_well_spent',
        'unbroken_momentum',
        'hours_and_trails',
        'your_year_in_feathers',
        'every_bird_counted',
        'top_three_frequent',
        'biggest_flock',
        'family_diversity',
        'ecological_insights',
        'first_and_final_lifer',
        'peak_discovery_month',
        'where_you_looked_up',
        'favorite_patch',
        'richest_hotspot',
        'most_active_month',
        'peak_species_day',
        'most_productive_day',
        'early_birder',
        'night_owl',
        'birding_personality'
      ];
      const allowed = new Set([
        'cover',
        'numbers',
        'top_bird',
        'world',
        'rhythm',
        'discoveries'
      ]);
      for (const cardId of allCardIds) {
        expect(allowed.has(getStoryCardAnalyticsType(cardId))).toBe(true);
      }
    });

    it('wires mountConsentUi accept and decline actions directly to PrivacyAnalyticsManager', () => {
      const clickHandlers = new Map<string, Array<(ev?: unknown) => void>>();
      const makeButton = (id: string) => ({
        addEventListener: (_type: string, fn: (ev?: unknown) => void) => {
          const list = clickHandlers.get(id) ?? [];
          list.push(fn);
          clickHandlers.set(id, list);
        }
      });

      const dialogStub = {
        open: false,
        showModal: vi.fn(() => {
          dialogStub.open = true;
        }),
        close: vi.fn(() => {
          dialogStub.open = false;
        }),
        addEventListener: vi.fn(),
        getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 100 })
      };

      let hostHtml = '';
      const hostElement = {
        id: 'analytics-consent-root',
        get innerHTML() {
          return hostHtml;
        },
        set innerHTML(val: string) {
          hostHtml = val;
          clickHandlers.clear();
        },
        querySelector: (sel: string) => {
          if (sel === '#analytics-preferences-dialog') return dialogStub;
          if (sel.startsWith('#') || sel.includes('data-consent-learn-more')) return makeButton(sel);
          return null;
        },
        remove: vi.fn()
      };

      const mountParent = {
        ownerDocument: {
          createElement: () => hostElement
        },
        querySelector: (sel: string) =>
          sel === '#analytics-consent-root' ? null : null,
        appendChild: vi.fn()
      } as unknown as HTMLElement;

      const trackEventSpy = vi.fn();
      const initializeSpy = vi.fn();
      const disableSpy = vi.fn();
      const manager = new PrivacyAnalyticsManager({
        storage: mockStorage,
        adapter: {
          name: 'ga4',
          initialize: initializeSpy,
          disable: disableSpy,
          trackEvent: trackEventSpy
        }
      });

      const onConsentUpdated = vi.fn();
      const onLearnMore = vi.fn();
      const controller = mountConsentUi({
        mountParent,
        analyticsService: manager,
        onConsentUpdated,
        onLearnMore
      });

      expect(hostHtml).toContain('id="analytics-consent-banner"');
      expect(initializeSpy).not.toHaveBeenCalled();

      // Click Learn More on banner delegates to onLearnMore
      clickHandlers
        .get('a[data-consent-learn-more="terms"]')
        ?.forEach((fn) => fn({ preventDefault: () => {} }));
      expect(onLearnMore).toHaveBeenCalledTimes(1);

      // Click Accept on banner
      clickHandlers.get('#analytics-consent-accept-btn')?.forEach((fn) => fn());
      expect(manager.getConsentState()).toBe('granted');
      expect(initializeSpy).toHaveBeenCalledTimes(1);
      expect(onConsentUpdated).toHaveBeenCalledTimes(1);
      expect(hostHtml).not.toContain('id="analytics-consent-banner"');

      // Calling openPreferences redirects to Terms (onLearnMore)
      controller.openPreferences();
      expect(onLearnMore).toHaveBeenCalledTimes(2);

      // Later user declines via manager / Terms controls
      manager.declineConsent();
      expect(manager.getConsentState()).toBe('declined');
      expect(disableSpy).toHaveBeenCalledTimes(1);
      controller.sync();
      expect(hostHtml).not.toContain('id="analytics-consent-banner"');

      controller.destroy();
    });
  });
});
