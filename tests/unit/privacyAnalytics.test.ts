import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  containsSensitivePattern,
  NoOpAnalyticsAdapter,
  PrivacyAnalyticsManager,
  sanitizeAnalyticsPayload,
  sanitizePagePath
} from '../../src/modules/13-privacy-analytics/privacyAnalytics';
import type { IAnalyticsAdapter } from '../../src/types/analytics';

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
});
