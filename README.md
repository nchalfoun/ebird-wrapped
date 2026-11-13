# eBird Wrapped

**eBird Wrapped** is a free, privacy-first, 100% client-side web application that transforms personal eBird data exports (`MyEBirdData.zip` or `.csv`) into a visual, shareable annual birding recap inspired by editorial field journals.

> **Independence Disclaimer**: eBird Wrapped is an independent project created by [Noelia Chalfoun](https://noeliachalfoun.com) (`noeliachalfoun.com/ebirdwrapped`). It is not affiliated with, endorsed by, or sponsored by eBird or the Cornell Lab of Ornithology.

---

## 1. About eBird Wrapped

Every year, birders record millions of observations across trails, wetlands, backyards, and remote expeditions. While eBird provides detailed scientific archiving and regional birding tools, birders often want a personal, visual, and celebratory narrative of their birding year.

eBird Wrapped bridges this gap by turning raw observation rows into an engaging, mobile-first story experience. The application parses and analyzes birding history directly in the user's browser—ensuring complete data privacy—and generates a curated sequence of story cards highlighting key milestones, field habits, geographic footprints, ecological standouts, and an assigned Birder Archetype.

---

## 2. Key Features

- **100% Client-Side Processing**: All parsing, taxonomic resolution, metrics computation, and graphics rendering happen in browser memory. Personal data, coordinates, and checklists never leave the device.
- **20-Card Narrative Story Deck**: A structured, 20-card canonical catalog covering time in the field, species totals, lifer bookends, nocturnal birding, flock records, and taxonomic diversity.
- **The Standouts (Ecological Insights)**: Identifies avian extremes across body mass, migration strategies, apex predators, and IUCN Red List conservation status using morphological and trait databases.
- **Birder Archetypes (Birding Personalities)**: A 6-personality normalized affinity scoring engine that assigns a tailored birder persona with a custom emblem and narrative summary.
- **Modular Theme Architecture**: Declarative landing themes with dynamic illustrated birds, featuring `personal-collection` as the default theme and `original` available via URL parameter.
- **Die-Cut Bird Sticker System**: High-fidelity species illustrations with client-side Canvas-generated white die-cut borders, resolving species against a 700+ species catalog with exact species match enforcement.
- **Mobile-First & Touch-Optimized**: Designed for vertical phone viewports (`375px`–`430px`) with safe zones for Instagram Stories, touch swipe/tap navigation, and smooth desktop scaling.
- **High-Resolution Share Card Export**: Client-side PNG compositor generating full-bleed `1080×1920 px` (`9:16`) cards with native Web Share API integration and automatic download fallback.
- **Bilingual & Resilient Data Ingestion**: Seamlessly ingests official English and Spanish eBird exports across various date formats, automatically handling non-countable entries, unquantified flocks (`X`), and protocol differences.
- **Privacy-Preserving Analytics**: Strict opt-in Google Analytics 4 (GA4) with zero tracking on declined or pending consent, static page paths, and automated scrubbing of all birding data.

---

## 3. The Story Experience

The story player delivers an immersive, Instagram Stories-style experience built around a canonical 20-card narrative structure.

```
Upload eBird Export (.zip / .csv)
               │
               ▼
   In-Browser Pipeline (M01–M07)
               │
               ▼
    Metrics Engine (M08)
               │
               ▼
 Story Selection & Assembly (M09)
               │
               ▼
   Story Player & Viewer (M10) ────► 1080×1920 PNG Exporter (M11)
```

### The 20-Card Canonical Registry

Every story card answers a single narrative question and is organized into three conceptual groups:
- **Core**: Essential milestones and summaries available for nearly all birders.
- **Achievement**: Special records, peaks, and milestones surfaced when earned.
- **Bonus**: Deep-dive diurnal extremes and specialized ecological traits.

| # | Story Card ID | Group | Card Palette | Layout Archetype | Motif Backdrop | Narrative Focus |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `your_year_in_feathers` | Core | `cream` | `hero_stat` | `botanical_seeds` | Annual cover summary featuring 6 key milestones over organic backdrop washes |
| **2** | `time_well_spent` | Core | `forest` | `hero_stat` | `celestial_cycles` | Total active calendar days, active seasonal span, and field time consistency |
| **3** | `every_bird_counted` | Core | `ochre` | `illustrated_spotlight` | `feather_wing` | Total individual birds quantified and the single most abundant species |
| **4** | `unbroken_momentum` | Core | `canopy` | `hero_stat` | `leaves_branch` | Longest consecutive streak of daily birding checklists |
| **5** | `top_three_frequent` | Core | `cream` | `top_three_species_ranking` | `feather_wing` | Top 3 most frequently recorded species with tie-handling and illustrated stickers |
| **6** | `hours_and_trails` | Core | `golden` | `timeline_pair` | `leaves_branch` | Total duration spent in the field (hours) and total distance traveled (kilometers) |
| **7** | `biggest_flock` | Achievement | `forest` | `illustrated_spotlight` | `feather_wing` | Single largest flock or gathering observed in a single checklist |
| **8** | `family_diversity` | Core | `cream` | `hero_stat` | `botanical_seeds` | Avian family richness across the taxonomic tree and top observed families |
| **9** | `ecological_insights` | Bonus | `ochre` | `ecological_insights` | `feather_wing` | **The Standouts**: Body mass extremes, migratory travelers, predators, and conservation watch |
| **10** | `peak_discovery_month` | Achievement | `golden` | `bar_chart` | `footprints_sprouts` | 12-month bar chart highlighting the month with the highest new lifer discoveries |
| **11** | `first_and_final_lifer` | Achievement | `cream` | `lifer_bookends` | `footprints_sprouts` | Earliest and latest life list additions of the year with date and location context |
| **12** | `where_you_looked_up` | Core | `forest` | `world_map_footprint` | `topographic_lines` | Geographic reach, interactive SVG world map with visited countries and podium |
| **13** | `favorite_patch` | Core | `golden` | `location_protagonist` | `topographic_lines` | Most frequented birding hotspot or local patch with checklist volume and top species |
| **14** | `most_active_month` | Core | `canopy` | `bar_chart` | `celestial_cycles` | 12-month bar chart showing checklist submission distribution across the calendar |
| **15** | `richest_hotspot` | Achievement | `cream` | `location_protagonist` | `topographic_lines` | Single birding hotspot where the highest number of distinct species was logged |
| **16** | `most_productive_day` | Achievement | `forest` | `location_protagonist` | `leaves_branch` | Single calendar day with the highest checklist volume |
| **17** | `peak_species_day` | Achievement | `golden` | `illustrated_spotlight` | `botanical_seeds` | "Big Day" milestone: Date with the maximum distinct species recorded in 24 hours |
| **18** | `early_birder` | Bonus | `cream` | `diurnal_extreme` | `celestial_cycles` | Earliest checklist logged at the crack of dawn, complete with rising sun insignia |
| **19** | `night_owl` | Bonus | `twilight` | `diurnal_extreme` | `celestial_cycles` | Latest nocturnal checklist recorded under the stars, complete with crescent moon insignia |
| **20** | `birding_personality` | Core | `forest` | `badge_persona` | *Dynamic* | Grand finale unveiling the user's assigned Birder Archetype and custom illustrated crest |

### Navigation & Interaction

- **Segmented Progress Bar**: Visual indicator showing current card position and total cards.
- **Position Counter**: Subtle `X / Y` counter in the header for fast spatial awareness.
- **Multi-Modal Controls**: Tap left/right edges, swipe horizontally on touch devices, or use keyboard arrow keys (`Left` / `Right` / `Space`) to advance or retreat.
- **Adaptive Safe Zones**: Layouts strictly respect top (`80px`) and bottom (`106px`) safe margins on a `360×640` logical canvas, guaranteeing zero overlap with browser UI, status bars, and floating action buttons.

---

## 4. Metrics & Birding Insights

eBird Wrapped implements a formal metrics specification ensuring every calculated value is deterministic, reproducible, and guarded by explicit data coverage thresholds.

### The Standouts (`ecological_insights`)

Story Card 9 reconciles observed species against AVONET morphological trait data and IUCN Red List conservation assessments:

1. **Tiny Wonder**: The smallest species by body mass ($\le 10\text{ g}$).
2. **Giant**: The largest species by body mass ($> 1,000\text{ g} / > 1\text{ kg}$).
3. **Traveler**: Migratory or partially migratory species with significant flight ranges.
4. **Predator**: Obligate carnivores and vertivores (raptors, owls, falcons, and fish-eating specialists).
5. **Conservation Watch**: Species categorized under IUCN Red List threatened or near-threatened statuses (**CR** - Critically Endangered, **EN** - Endangered, **VU** - Vulnerable, **NT** - Near Threatened).

**Deterministic Tie-Breaking**: When multiple species qualify for a standout category, ties are broken first by observation frequency (descending checklist count), and second by alphabetical order of scientific name (ascending).

### Birding Personalities (Birder Archetypes)

Card 20 evaluates user activity across six normalized 0–100 affinity dimensions:

| Archetype | Identifier | Core Affinity Trigger |
| :--- | :--- | :--- |
| **The Horizon Seeker** | `horizon_seeker` | High geographic dispersion across multiple countries, states/provinces, and distinct locations. |
| **The Life-List Pioneer** | `life_list_pioneer` | High volume and high proportion of brand-new lifers added during the target year. |
| **The Local Guardian** | `local_guardian` | Deep patch fidelity, with $\ge 30\%$ of total checklists logged at a single favorite hotspot. |
| **The Relentless Streaker** | `relentless_streaker` | Unbroken consistency, marked by multi-day consecutive streaks and high active-day percentages. |
| **The Dawn & Dusk Sentinel** | `dawn_dusk_sentinel` | Circadian extremes, logging checklists before dawn ($< 06\text{:}15$) or after dark ($> 21\text{:}00$). |
| **The Mindful Naturalist** | `mindful_naturalist` | Steady, balanced seasonal observation across the year (serves as the default archetype). |

Users can explore all six archetypes, their descriptions, and illustrated badges directly via the in-app personality preview gallery (`#/personalities`).

### Rigorous Data Safeguards

- **No Fabricated Data**: Metrics with insufficient data evaluate to `null` with explicit status indicators (`'insufficient_data'`, `'unavailable'`) rather than guessing.
- **Golden Window Duration Ceiling**: Checklists exceeding 480 minutes (8 hours) are excluded from average duration metrics to prevent stationary or forgotten checklists from distorting time calculations.
- **Partial-Year Awareness**: If an export represents a partial year (e.g. current calendar year), year-over-year comparisons are flagged with context notes.

---

## 5. Visual Design & Theme System

eBird Wrapped pairs editorial field-journal aesthetics with crisp, modern mobile typography.

For complete design specifications and rules for authoring new cards, see the [Story Card Design Guidelines](docs/design/card-design-guidelines.md).

### The 6 Card Surface Themes

Instead of a single static background, the 20-card deck alternates across six distinct surface palettes to maintain visual rhythm:

| Theme | Tone | Card Background | Primary Ink | Hero Stat Ink | Surface Tiles |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`forest`** | Dark | Gradient `#174B3A` $\rightarrow$ `#0F3528` | `#FDF5E8` | `#F5B718` | `#102E24` (78%) + `#A9C86A` border |
| **`cream`** | Light | Solid Warm Cream `#FDF5E8` | `#174B3A` | `#174B3A` | `#174B3A` (6.5%) + `#174B3A` border |
| **`canopy`** | Dark | Gradient `#2B6E47` $\rightarrow$ `#16452E` | `#FDF5E8` | `#F5B718` | `#103526` (68%) + `#FDF5E8` border |
| **`golden`** | Light | Gradient `#F3C55E` $\rightarrow$ `#DEA141` | `#174B3A` | `#174B3A` | `#FDF5E8` (88%) + `#174B3A` border |
| **`ochre`** | Dark | Gradient `#D97426` $\rightarrow$ `#9E4214` | `#FDF5E8` | `#FDF5E8` | `#174B3A` (90%) + `#FDF5E8` border |
| **`twilight`** | Dark | Gradient `#172823` $\rightarrow$ `#0D1714` | `#FDF5E8` | `#F5B718` | `#1E352D` (78%) + `#E8B85B` border |

**Deck Rhythm Rules**:
- No two consecutive cards share the same theme.
- Green themes (`forest` and `canopy`) never appear back-to-back.
- Card 1 (`your_year_in_feathers`) always opens on `cream`.
- `twilight` is reserved exclusively for Card 19 (`night_owl`).

### Modular Landing Page Theme Architecture

The landing page features a modular, declarative theme system documented in [Theme Architecture Guide](docs/themes.md). Themes support two composition modes:
1. **`elements` Mode**: Dynamic individual bird illustrations positioned via responsive CSS variables.
2. **`strip` Mode**: Pre-composed panoramic nature strips with mobile and desktop-wide variants.

#### Registered Themes
- **`personal-collection` (Default Active Theme)**: Features five transparent illustrated bird protagonists—Andean Motmot, Pink-headed Warbler, Collared Aracari, Roseate Spoonbill, and Marvelous Spatuletail—set against botanical backdrops.
- **`original` (Storybook Classic)**: The original panoramic landscape illustration strip.

#### URL-Based Theme Selection
You can preview or activate any registered theme directly via query parameter:
- Personal Collection: `?theme=personal-collection`
- Original Theme: `?theme=original`

---

## 6. Bird Sticker & Illustration System

eBird Wrapped integrates bird stickers derived from the open-source [Huashu Bird Sticker](https://github.com/alchaincyf/huashu-bird-sticker) library.

### Resolution Hierarchy

Stickers are resolved client-side via `src/modules/12-sticker-resolver/stickerResolver.ts` using `public/data/sticker-manifest.json`:

1. **Exact Scientific Binomial**: Matches species against the AviList v2026 taxonomy.
2. **Nomenclature Crosswalk**: Maps historical and Clements / IOC 15.2 synonyms to modern AviList binomials.
3. **Taxonomic eBird Code**: Matches by official eBird species code (e.g. `yetvir` for Yellow-throated Vireo).
4. **Normalized Common Name**: Secondary fallback matching English common names (stripping parenthetical subspecies).

### Exact Species Match Guarantee

eBird Wrapped strictly enforces `matchLevel: 'species' | 'unmatched'`. **Generic family silhouettes or approximate genus stand-ins are never substituted for specific species.** If a species has no matching illustration, the sticker slot is omitted gracefully, allowing text layout tiles to expand naturally.

### Client-Side Canvas Die-Cut Outlines

To achieve a tactile physical sticker feel:
- Bird illustrations are processed on an offscreen HTML5 `<canvas>` using a fast Euclidean distance transform (`computeEuclideanDistanceSquaredMask`).
- Generates an exact **`11px` white die-cut border** and soft dimensional drop shadow (`rgba(16, 40, 31, 0.22)`).
- Once baked, the image replaces the raw asset as an in-memory data URL, preventing visual distortion during export.
- Bundled local WebP stickers are served from `public/stickers/` with automatic fallback to GitHub raw CDN assets.

---

## 7. Data Pipeline & Privacy

Data processing follows a strict seven-module ingestion boundary before reaching downstream metrics and visualization:

```
[Raw ZIP / CSV] ──► Module 01: File Importer (Validation & Format Check)
                         │
                         ▼
                    Module 02: ZIP / CSV Parser (In-Memory JSZip / PapaParse)
                         │
                         ▼
                    Module 03: Data Validator (Header & Language Detection)
                         │
                         ▼
                    Module 04: Data Normalizer (Coordinate & Comment Stripping)
                         │
                         ▼
                    Module 05: Checklist Engine (Checklist Reconstruction)
                         │
                         ▼
                    Module 06: Observation Engine (Annual & Multi-Year Slicing)
                         │
                         ▼
                    Module 07: Taxonomy Resolver (Clements v2024 Reconciliation)
```

### Privacy-by-Design Safeguards

1. **Zero Server Uploads**: Processing runs 100% locally inside browser memory. Files are never transmitted over the network.
2. **Coordinate Stripping**: Precise GPS coordinates (`Latitude`, `Longitude`) are discarded during normalization (`Module 04`).
3. **Comment & Note Stripping**: Free-text personal notes (`Checklist Comments`, `Observation Details`) are removed during normalization to prevent accidental leakage of private text.
4. **Taxonomic Fidelity**: Original exported identification strings (`scientificNameRaw`, `commonNameRaw`) are preserved alongside normalized taxonomic entities, tracking `taxonomySource`, `taxonomyVersion`, `resolutionStatus`, and `resolutionConfidence`.
5. **Bilingual Support**: Transparently parses English and Spanish eBird exports (`synthetic-export-en.csv`, `synthetic-export-es.csv`).

---

## 8. Analytics & Consent

Analytics are governed by a privacy-first consent model implemented in `src/modules/13-privacy-analytics/privacyAnalytics.ts`.

### Consent Flow & GA4 Configuration

- **Default State**: Consent is `pending` upon first visit. No analytics scripts are loaded, and zero network calls are made.
- **Opt-In Banner**: Users can explicitly **Accept** or **Decline** analytics via a non-blocking banner.
- **Persistence**: User decisions are stored in `localStorage` under `ebird_wrapped_analytics_consent`. Consent can be changed at any time via the footer modal or the Privacy page (`#/privacy`).
- **Zero Tracking on Decline**: Declining consent or operating in offline/test environments binds `NoOpAnalyticsAdapter`. If consent is revoked in-session, `window['ga-disable-<ID>'] = true` is immediately set.

### Strict Parameter Allowlist

All dispatched events pass through `sanitizeAnalyticsPayload()`. **Under no circumstances are bird species names, observation dates, locations, coordinates, checklist IDs, individual counts, or filenames transmitted.**

Only 10 high-level operational events are supported:
- `page_view` (static routes only: `/ebirdwrapped`, `/ebirdwrapped/stories`, `/ebirdwrapped/share`)
- `upload_started`, `upload_completed`, `upload_failed`
- `wrapped_generated`
- `story_viewed`, `story_completed`
- `card_downloaded`, `share_clicked`
- `portfolio_clicked`

---

## 9. Technical Architecture

| Layer | Technologies & Dependencies | Purpose |
| :--- | :--- | :--- |
| **Build & Bundler** | [Vite 6](https://vite.dev), [TypeScript 5.6](https://www.typescriptlang.org) (Strict) | Fast HMR dev server and optimized production bundling |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) (`@tailwindcss/vite`) | Utility-first styling with custom design tokens and theme variables |
| **Parsing & Archive** | [JSZip](https://stuk.github.io/jszip/), [PapaParse](https://www.papaparse.com) | In-memory ZIP extraction and RFC 4180 CSV streaming |
| **Icons & Motifs** | [Lucide Icons](https://lucide.dev), Custom SVG Motifs | Lightweight UI icons and vector natural motifs |
| **Testing** | [Vitest 2.1](https://vitest.dev) | High-speed unit, integration, and regression test suites |
| **Export Compositor** | HTML5 Canvas 2D, SVG `<foreignObject>` | Client-side 3× PNG rasterizer (`1080×1920 px`) |

### Responsive Stage Architecture

- **Desktop & Tablet ($\ge 640\text{ px}$)**: The canonical `360×640 px` card is housed inside a centered stage, scaled dynamically using CSS transforms (`transform: scale(var(--canonical-card-scale))`) clamped between `0.3` and `1.55`.
- **Mobile ($< 640\text{ px}$)**: Enters full-viewport (`100dvh`) mode. The card frame expands to fill the screen with zero radius and zero outer border, respecting `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.

---

## 10. Development & Testing

### Prerequisites

- Node.js `18.x` or higher (Node.js `20+` recommended)
- npm `9.x` or higher

### Setup & Commands

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run TypeScript typecheck without emitting files
npm run typecheck

# Run test suite with Vitest
npm test

# Run tests in watch mode
npm run test:watch

# Build production bundle for deployment
npm run build

# Preview production build locally
npm run preview
```

### Test Suite Structure

The codebase maintains 97 automated tests across 10 test suites:

- `tests/unit/pipeline.test.ts`: Validates data ingestion, header validation, normalization, and checklist reconstruction.
- `tests/unit/metricsEngine.test.ts`: Verifies core and conditional metrics calculations, duration ceilings, and partial-year logic.
- `tests/unit/ecologicalInsights.test.ts`: Tests trait reconciliation, mass extremes, migratory status, and IUCN conservation severity ranking.
- `tests/unit/storySelection.test.ts`: Validates 20-card canonical selection, narrative assembly, and motif assignments.
- `tests/unit/canonicalDeckRefinement.test.ts`: Enforces deck design rules, safe zones, no consecutive theme repeats, and personality badge assets.
- `tests/unit/canonicalCardPrototype.test.ts`: Validates Card 5 (`top_three_frequent`) layout, ties, and sticker hydration.
- `tests/unit/storyPlayer.test.ts`: Validates player navigation, progress calculation, and keyboard/touch events.
- `tests/unit/themeSystem.test.ts`: Tests modular theme registration, element modes, and URL query parameter overrides.
- `tests/unit/privacyAnalytics.test.ts`: Enforces payload sanitization, forbidden parameter scrubbing, and consent state management.
- `tests/regression/personalExport.test.ts`: Validates private local fixtures (`tests/fixtures/.PrivateFixtures/`), verifying git-ignore rules and skipping gracefully in clean CI environments.

### Documentation Maintenance Policy

To keep the documentation continuously aligned with the actual state of eBird Wrapped:

1. **Pre-Commit Review**: Review the root `README.md` as part of the pre-commit workflow for any change.
2. **Impact Assessment**: Determine whether the changes affect any capabilities, metrics, visual styles, architecture, or requirements documented in the README.
3. **Continuous Alignment**: Update the README whenever necessary to maintain accuracy.
4. **No-Op Preservation**: If no documentation changes are warranted, leave the README untouched.
5. **High-Level Scope**: Never document temporary bugs, debugging notes, or individual development tasks in the README. It must remain a high-level, accurate description of the product, its features, architecture, and technical implementation.

---

## 11. Deployment & Configuration

### Environment Variables

Configuration is handled via standard Vite environment variables:

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `VITE_GA_MEASUREMENT_ID` | Google Analytics 4 Measurement ID | `G-XXXXXXXXXX` (Template in `.env.example`) |

> If `VITE_GA_MEASUREMENT_ID` is omitted, left empty, or set to the placeholder `G-XXXXXXXXXX`, the application operates purely with `NoOpAnalyticsAdapter`, executing zero external network requests.

### Production Build & Hosting

eBird Wrapped is packaged as a pure static site (HTML, JS, CSS, WebP, SVG, PNG):

```bash
npm run build
```

The resulting `dist/` folder can be hosted on any static web host, CDN, or object storage (e.g., Cloudflare Pages, GitHub Pages, Netlify, Vercel, or AWS S3).

---

## 12. Known Issues & Limitations

- **Export Resolution Preset**: While `APP_CONFIG.shareCardDimensions` defines presets for both `'9:16'` (`1080×1920`) and `'4:5'` (`1080×1350`), only the `'9:16'` story export pipeline is currently implemented in `storyExporter.ts`.
- **Large Dataset Memory Limits**: eBird Wrapped sets a recommended upper limit of 150 MB for raw export archives. While most multi-year exports are under 20 MB, extremely large life-list exports may cause temporary memory spikes during in-memory ZIP decompression on low-memory mobile devices.

---

## 13. Credits & Attribution

### Author & Concept
Created by **[Noelia Chalfoun](https://noeliachalfoun.com)** as an independent naturalist data visualization project.

### Data & Taxonomy
- **eBird & Clements Checklist**: Taxonomic data structure conforms to the *eBird/Clements Checklist of Birds of the World* (v2024 / October 2024), Cornell Lab of Ornithology.
- **AVONET**: Morphological and life-history trait metrics referenced from *AVONET: morphological, ecological and geographical data for all birds* (Tobias et al., 2022).
- **IUCN Red List**: Conservation categories sourced from BirdLife International / The IUCN Red List of Threatened Species.

### Visual Assets & Illustrations
- **Huashu Bird Stickers**: Bird illustrations adapted from [huashu-bird-sticker](https://github.com/alchaincyf/huashu-bird-sticker) by **Huashu**, licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
- **UI Icons**: Vector iconography provided by [Lucide](https://lucide.dev) under the ISC License.
- **Natural Motifs**: Custom minimalist botanical, celestial, and topographic line art designed specifically for the eBird Wrapped story deck.
