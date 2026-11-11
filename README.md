# eBird Wrapped

**eBird Wrapped** is a free, mobile-first, 100% client-side web application that transforms a user's personal eBird data export (`MyEBirdData.zip` or `.csv`) into a playful, visual, and shareable annual birding recap.

> **Independence Disclaimer**: eBird Wrapped is an independent project by Noelia Chalfoun (`noeliachalfoun.com/ebirdwrapped`) and is not affiliated with or endorsed by eBird or the Cornell Lab of Ornithology. It shares zero runtime dependencies with DataBirder.

---

## 1. Visual Direction & Unified Decorative Illustration System

### Design Vision
eBird Wrapped is designed to feel like a **contemporary editorial publication about birds and nature**—minimalist, elegant, fresh, playful, and effortless to use.
- **Core Principle**: *Visual simplicity, meaningful details.*
- **The Data is Always the Protagonist**: Numbers, bird stickers, regional pills/maps, and simple visual graphics communicate each story; text supports the visual message rather than dominating it.
- **Not a Dashboard**: One primary action per screen, generous negative space, minimal text, and zero analytics-dashboard clutter.

### Unified Illustration & Decorative Motif Library
All decorative elements belong to a single, cohesive library of minimalist natural motifs created with a consistent visual hand:
- **Illustration Style**: Minimalist line art and simple organic shapes with fine, clean, consistent strokes, flat colors, or subtle transparency. No 3D effects, no volumetric shadows, no realistic photographic textures, and no cartoon aesthetics.
- **Compositional Variety**: Every card shares the same visual foundation (background, typography, margins, hierarchy), while decorative motifs vary in scale, placement, and edge-cropping away from the primary metrics.

| Story Card | Thematic Motif (`NaturalMotifId`) | Visual Language |
| :--- | :--- | :--- |
| **01 — My Birding Year** | `botanical_seeds` | Small botanical elements, wildflowers, and seeds |
| **02 — A Year in Numbers** | `leaves_branch` | Leaves, branches, and organic patterns |
| **03 — Your Top Bird** | `feather_wing` | A subtle feather or wing silhouette motif |
| **04 — Your Birding World** | `topographic_lines` | Topographic lines and abstract geographic forms |
| **05 — Your Birding Rhythm** | `celestial_cycles` | Sun, moon, and natural circadian/seasonal cycles |
| **06 — New Discoveries** | `footprints_sprouts` | Bird footprints, tracks, and emerging botanical sprouts |

### Bird Sticker System & Honest Fallback Badges
- Resolves locally hosted assets from `public/assets/stickers/` via `public/data/sticker-manifest.json` (preferring Huashu Bird Sticker and Avicommons with full `source`, `artist`, `license`, and `attributionText` metadata) without making third-party network requests that could leak observed species.
- **Visual Match Distinction**: Explicitly distinguishes an exact species illustration (`matchLevel: 'species'`) from approximate `genus`, `family`, or `archetype_fallback` illustrations using honest visual badges so an approximate illustration is never presented as an exact portrait of the species.

---

## 2. Approved Color Palette & Shared Card Background

All story cards share the **same primary background color: Forest Green (`#174B3A`)**. Visual variation across stories comes from composition, typography, data visualization, and subtle decorative elements—never from switching card background colors.

| Color | Hex | Primary Use |
| :--- | :--- | :--- |
| **Forest Green** | `#174B3A` | Main background for the application and **all story cards** |
| **Birding Green** | `#397B58` | Secondary surfaces and overlays |
| **Canopy** | `#A9C86A` | Decorative accents and highlights |
| **Warm Ivory** | `#F3F2E9` | Primary text and light surfaces |
| **Charcoal** | `#202B27` | Dark text and contrast on light surfaces |
| **Golden Hour** | `#E8B85B` | Important highlights and hero accents |

### Typography
- **Primary Typeface**: Clean, contemporary sans-serif (`Inter` / `Manrope`) for large, legible metrics, short titles, and minimal supporting labels.
- **Selective Accent**: An editorial serif may be used selectively for a distinctive title or special emphasis without introducing visual complexity.

---

## 3. Mobile-First Design Requirements

- **Mobile-First Ergonomics**: Designed starting from a **`375px`** viewport and validated across **`375px`**, **`390px`**, and **`430px`** widths before adapting to desktop.
- **Zero Horizontal Scrolling**: Strict viewport containment (`overflow-x: hidden`).
- **Comfortable Touch Targets**: All interactive buttons and tap zones meet or exceed **`44×44px`**.
- **Full-Screen Story Experience**: The Story player fits cleanly within the available mobile screen (`100dvh`) without requiring vertical scrolling.
- **Single Primary Action**: Each screen focuses on one clear action without unnecessary menus or configuration steps.

---

## 4. Data Pipeline Boundaries, Taxonomy Preservation & Language Support

### Strict Data Pipeline Separation
- **Raw vs. Normalized Boundary**: Raw imported CSV records (`RawParseResult`) are kept strictly separate from normalized domain records (`NormalizedObservation`) and reconstructed checklists (`Checklist`). Raw records are never exposed to the UI or analytics layers.
- **Coordinate & Comment Stripping**: Exact coordinates (`Latitude`, `Longitude`) and personal free-text notes (`Checklist Comments`, `Observation Details`) are stripped during normalization (`Module 04`) while preserving all structured fields required by downstream metrics in Milestone 2.

### Taxonomy Preservation & Confidence Tracking
- **Never Overwrite Original Identifications**: The exact original strings from the user's export (`scientificNameRaw`, `commonNameRaw`) are always preserved alongside the separate normalized taxonomic identity (`normalizedScientificName`, `speciesBinomial`).
- **Source & Version Tracking**: Every resolved taxon records `taxonomySource` (`eBird/Clements Checklist of Birds of the World`) and `taxonomyVersion` (`v2024 (October 2024)`).
- **Resolution Status & Confidence**: Every taxonomic resolution records explicit `resolutionStatus` (`'resolved_lookup' | 'resolved_rule' | 'unresolved'`) and `resolutionConfidence` (`'high' | 'medium' | 'low'`), preventing silent reinterpretation of ambiguous or unverified entries.

### Bilingual (EN/ES) Export Support
- Supports both English and Spanish eBird CSV exports across historical and current export versions without assuming one-to-one header or protocol string translations.
- Validated against dedicated English (`synthetic-export-en.csv`) and Spanish (`synthetic-export-es.csv`) test fixtures.

---

## 5. Google Analytics 4 Architecture & Consent Flow

### Environment Configuration
- Configured via `VITE_GA_MEASUREMENT_ID`:
  - Local `.env` (git-ignored): `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX`
  - Template `.env.example` (committed): `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX`
- The Measurement ID is never hardcoded in application source files (`src/`).
- If `VITE_GA_MEASUREMENT_ID` is missing, empty, or left as the placeholder `G-XXXXXXXXXX`, `PrivacyAnalyticsManager` safely falls back to `NoOpAnalyticsAdapter` with zero network requests.

### Consent & Privacy-First Behavior
- **Opt-In Before Script Load**: On a first visit (`pending` consent), a non-blocking consent banner appears with explicit **Accept** and **Decline** actions (never preselected) while allowing immediate use of the application.
- **Persistence & Re-Choice**: Decisions are persisted in `localStorage` under `ebird_wrapped_analytics_consent` (`ANALYTICS_CONSENT_STORAGE_KEY`) and honored on subsequent visits. Users can review or change their choice at any time via the **Privacy & Analytics** button in the global footer or on the **Terms & Conditions** page (`#/terms`).
- **Zero Requests When Declined or Pending**: `GA4AnalyticsAdapter` dynamically injects `gtag.js` only after explicit consent (`granted`). Declining consent produces zero GA4 script loads or network hits, and revoking consent in-session sets `window['ga-disable-<measurementId>'] = true` and blocks all further event dispatch.
- **Privacy Configuration & Allowlist**:
  - Configures GA4 with `send_page_view: false`, `allow_google_signals: false`, `allow_ad_personalization_signals: false`, `anonymize_ip: true`, and canonical static page metadata.
  - All events (`page_view`, `upload_started`, `upload_completed`, `upload_failed`, `wrapped_generated`, `story_viewed`, `story_completed`, `card_downloaded`, `share_clicked`, `portfolio_clicked`) pass through `sanitizeAnalyticsPayload()` and the strict `AnalyticsEventMap` allowlist.
  - Never transmits uploaded files or filenames, bird species names, observation dates or times, locations or coordinates, checklist/submission IDs, observation counts, User-IDs, or Google Signals.

---

## 6. Private Local Regression Fixture (`tests/fixtures/.PrivateFixtures/`)

- **Location**: `tests/fixtures/.PrivateFixtures/personal-ebird-export.zip`
- **Git Exclusion**: Explicitly excluded in `.gitignore` (`.PrivateFixtures/`, `tests/fixtures/.PrivateFixtures/`, `**/personal-ebird-export.zip`, `*.zip`, `MyEBirdData*.csv`).
- **Automated Verification (`tests/regression/personalExport.test.ts`)**:
  - Always verifies via `git check-ignore` and `git ls-files` that the fixture is ignored and untracked by Git.
  - Automatically runs pipeline verification when `personal-ebird-export.zip` is present locally and skips gracefully (`describe.skipIf`) in clean CI environments.
  - Never logs or snapshots any species names, locations, checklist IDs, or personal observation data.

---

## 7. Five Development Milestones & Boundaries

| Milestone | Scope | Acceptance Criteria |
| :--- | :--- | :--- |
| **M1 — Foundation & Data Pipeline** | Project foundation, Modules 01–07, Analytics interfaces/No-op only, EN & ES fixtures, pipeline & `.PrivateFixtures` tests | Clean Vite + strict TS setup; in-memory ZIP/CSV import; EN & ES CSV header/protocol validation with dedicated fixtures; raw data separated from normalized data; coordinates & comments stripped during normalization; original scientific name preserved alongside normalized taxonomic identity, source/version, resolution status, and confidence; checklist reconstruction by `Submission ID`; analytics interfaces & `NoOpAnalyticsAdapter` only (no GA4 script loading); full M1 unit & `.PrivateFixtures` pipeline tests passing. *(Full metrics engine is deferred to M2.)* |
| **M2 — Metrics Engine & Regression Suite** | Module 08 + Full Metrics Regression | All Data Spec v1.0 metrics with coverage calculations and limitation envelopes; unavailable metrics return `null` (never fabricated); Experimental Golden Window (`<= 480 min` threshold & rationale); year-over-year comparisons with partial-year safeguards; full metrics regression suite against synthetic and `.PrivateFixtures` exports. |
| **M3 — Story Selection, Natural Motif System & Sticker Resolver** | Modules 09 & 12 + Motif Library | Story selection driven by coverage, reliability, and storytelling value; unified Forest Green (`#174B3A`) card composition specs with the 6 minimalist natural motifs; local sticker resolver with honest match-level badges (`species` vs. `genus`/`family`/`archetype_fallback`) and license attribution. |
| **M4 — Mobile-First Story Experience** | Module 10 + Minimalist UI | `375px`-first minimalist landing & upload flow with clear progress feedback; default most-recent active year with non-blocking year switcher and partial-year badge; interactive 9:16 Story player fitting `100dvh` with zero horizontal/vertical scrolling and `>= 44px` touch targets, validated at `375px`, `390px`, and `430px`. |
| **M5 — Share Card Generator & Launch Prep** | Modules 11 & 13 (GA4 Live Consent Integration) + Deployment | Deterministic HTML5 Canvas 2D compositor (`1080×1920` for `9:16` and `1080×1350` for `4:5`) sharing composition & motif definitions with preview; custom font & WebP sticker rendering verification; end-to-end consent-aware GA4 script loading and event integration; production build for `noeliachalfoun.com/ebirdwrapped`. |

---

## Development Commands

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```
