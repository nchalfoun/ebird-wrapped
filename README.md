# eBird Wrapped

**eBird Wrapped** is a free, privacy-first, 100% client-side web application that transforms personal eBird data exports (`MyEBirdData.zip` or `.csv`) into a visual, shareable 30-card annual birding recap.

> **Independence Disclaimer**: eBird Wrapped is an independent project created by [Noelia Chalfoun](https://noeliachalfoun.com) (`noeliachalfoun.com/ebirdwrapped`). It is not affiliated with, endorsed by, or sponsored by eBird or the Cornell Lab of Ornithology.

---

## 1. About eBird Wrapped

Every year, birders log observations across backyards, wetlands, trails, and trips. eBird Wrapped turns an official eBird personal export into a mobile-first, interactive story experience directly in the browser—without uploading personal files, coordinates, or checklists to any server.

Users can explore their year across up to **30 curated story cards** covering lifers, species totals, field activity, diurnal habits, geographic reach, hotspots, taxonomic diversity, ecological extremes, and a final **Birding Personality** archetype, and export individual cards in **9:16 Story** (`1080×1920 px`) or **4:5 Post** (`1080×1350 px`) formats.

---

## 2. Key Features

- **100% Client-Side Processing**: All ZIP/CSV parsing, taxonomic reconciliation, metric calculation, sticker rendering, and PNG export run locally in browser memory.
- **30-Card Curated Story Deck**: A fixed editorial sequence of 30 cards with deterministic visibility rules, stable visual assignments, and four consecutive narrative pairs.
- **Dual-Format Share Card Export**: Client-side PNG compositor generating `1080×1920 px` (`9:16` Story) and `1080×1350 px` (`4:5` Post) share cards with embedded typography (`Archivo Variable`), Web Share API support, and automatic download fallback.
- **Bilingual UI & Regional Spanish Species Names**: Full English (`en`) and Latin American Spanish (`es-419`) interface, bilingual English/Spanish eBird CSV ingestion, and deferred regional Spanish common-name catalogs (`es-BO`, `es-CL`, `es-CR`, `es-CU`, `es-DO`, `es-EC`, `es-HN`, `es-MX`, `es-PA`, `es-PE`, `es-PR`, `es-PY`, `es-UY`, `es-VE`).
- **Die-Cut Bird Sticker System**: Exact species-level bird illustrations with client-side Canvas-generated white die-cut borders (`public/stickers/` + `public/data/sticker-manifest.json`), with no generic family stand-ins when a species is unmatched.
- **Birding Personalities**: A 6-archetype normalized affinity engine assigning a tailored birder persona (`horizon_seeker`, `life_list_pioneer`, `local_guardian`, `relentless_streaker`, `dawn_dusk_sentinel`, `mindful_naturalist`) with illustrated WebP emblems.
- **Modular Landing Page Themes**: Declarative landing themes (`personal-collection` default and `original` via `?theme=original`), documented in [`docs/themes.md`](docs/themes.md).
- **Demo Mode**: Built-in synthetic dataset (`public/demo_ebird_data.csv`) so visitors can explore the full experience before uploading their own export.
- **Opt-In Privacy-Preserving Analytics**: Optional Google Analytics 4 (GA4) with explicit consent, zero tracking when declined or unconfigured, static route paths, and strict payload sanitization that strips all personal birding data.

---

## 3. How It Works

```text
Upload eBird Export (.zip / .csv)
               │
               ▼
   In-Browser Ingestion Pipeline (Modules 01–07)
   File validation → ZIP/CSV parsing → Header & language detection
   → Coordinate & comment stripping → Checklist & observation slicing
   → Taxonomy & trait resolution
               │
               ▼
   Metrics & Ecological Insights Engine (Module 08)
               │
               ▼
   30-Card Wrapped Story Selector (Module 09)
               │
               ▼
   Story Player & Viewer (Module 10) ────► 9:16 & 4:5 PNG Exporter (Module 11)
```

### Privacy-by-Design Safeguards

- **Zero Server Uploads**: Exported files are parsed in memory and never leave the user's device.
- **Coordinate & Comment Stripping**: GPS coordinates (`Latitude`, `Longitude`) and free-text notes (`Checklist Comments`, `Observation Details`) are discarded during normalization.
- **Archive Guardrails**: Built-in ZIP size, entry-count, and compression-ratio guardrails (`150 MB` recommended file limit; `250 MB` uncompressed CSV ceiling).
- **Deterministic Metric Guardrails**: Metrics with insufficient data return explicit unavailable/insufficient states rather than fabricated numbers; checklists over 480 minutes (8 hours) are excluded from average duration calculations.

---

## 4. The 30-Card Editorial Sequence

Cards appear in a fixed editorial order defined in `src/config/editorialOrder.ts`. Cards `#1` (`intro`) and `#30` (`birding_personality`) are fixed bookends; four narrative pairs (`first_lifer`/`last_lifer`, `tiny_wonder`/`the_giant`, `early_birder`/`night_owl`, `first_bird_of_year`/`last_bird_of_year`) remain consecutive.

| # | Card ID | Focus |
| :-: | :--- | :--- |
| **1** | `intro` | Annual Wrapped opening cover |
| **2** | `total_lifers` | Total new life-list species added in the year |
| **3** | `first_lifer` | First new lifer of the year |
| **4** | `last_lifer` | Last new lifer of the year |
| **5** | `total_species` | Total distinct species observed in the year |
| **6** | `biggest_flock` | Largest single-species flock counted in one checklist |
| **7** | `tiny_wonder` | Smallest species observed by body mass |
| **8** | `the_giant` | Largest species observed by body mass |
| **9** | `total_birding_time` | Total time spent birding |
| **10** | `most_active_month` | Monthly checklist distribution and peak activity month |
| **11** | `total_distance_traveled` | Total distance covered on traveling checklists |
| **12** | `peak_discovery_month` | Monthly lifer discoveries and peak discovery month |
| **13** | `longest_session` | Longest single birding session |
| **14** | `every_bird_counted` | Total individual birds counted |
| **15** | `single_outing` | Highest species count in a single outing |
| **16** | `early_birder` | Earliest dawn checklist |
| **17** | `night_owl` | Latest nocturnal checklist |
| **18** | `unbroken_momentum` | Longest consecutive daily birding streak |
| **19** | `top_three_frequent` | Top 3 most frequently recorded species |
| **20** | `time_well_spent` | Active birding days and seasonal span |
| **21** | `favorite_patch` | Most frequently visited birding location |
| **22** | `where_you_looked_up` | Geographic footprint and world map of visited countries |
| **23** | `richest_hotspot` | Hotspot with the highest species richness |
| **24** | `checklists_submitted` | Total checklists submitted |
| **25** | `first_bird_of_year` | First species recorded in the year |
| **26** | `last_bird_of_year` | Last species recorded in the year |
| **27** | `family_diversity` | Avian family diversity across the year |
| **28** | `peak_species_day` | Big Day — most distinct species recorded in a single calendar day |
| **29** | `most_productive_day` | Single calendar day with the most checklists |
| **30** | `birding_personality` | Assigned Birder Archetype and illustrated badge |

### Visual System

- **Typography**: Self-hosted `Archivo Variable` (`public/fonts/Archivo-Variable-latin.woff2` and `Archivo-Variable-latin-ext.woff2`).
- **Card Backgrounds & Accents**: Configured in `src/config/wrappedVisuals.ts` using optimized WebP gradients in `public/assets/wrapped-backgrounds/{9x16,4x5}/` (`16-violet-green-top-arcs.webp` with Lavender `#A1A1F7` for bookends `#1` and `#30`; `17-violet-green-bottom-waves.webp` with Lime `#CCEC74` for cards `#2–#29`).

---

## 5. Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Build & Language** | [Vite 6](https://vite.dev), [TypeScript 5.6](https://www.typescriptlang.org) (strict mode) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) (`@tailwindcss/vite`) |
| **Data Parsing** | [JSZip](https://stuk.github.io/jszip/), [PapaParse](https://www.papaparse.com) |
| **Icons** | [Lucide](https://lucide.dev) |
| **Testing** | [Vitest 4](https://vitest.dev) |
| **Export Rendering** | HTML5 Canvas 2D & SVG `<foreignObject>` |

---

## 6. Getting Started

### Prerequisites

- Node.js `18+` (Node.js `20+` recommended)
- npm `9+`

### Installation & Local Development

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev
```

### Verification, Tests & Production Build

```bash
# Type-check with TypeScript (no emit)
npm run typecheck

# Run the full Vitest suite
npm test

# Run tests in watch mode
npm run test:watch

# Build the static production bundle (runs typecheck + Vite build)
npm run build

# Preview the production build locally
npm run preview
```

### Environment Variables (Optional)

Copy `.env.example` to `.env` if you want to enable optional opt-in GA4 analytics:

```bash
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

When `VITE_GA_MEASUREMENT_ID` is omitted, empty, or set to the placeholder `G-XXXXXXXXXX`, the app uses `NoOpAnalyticsAdapter` and makes no analytics network requests.

### Optional Maintenance Scripts

- **Taxonomy Catalogs**: `scripts/build-taxonomy-catalogs.js` rebuilds runtime JSON catalogs in `public/data/` from the eBird v2026 taxonomy dumps stored in `data/sources/`.
- **Demo Dataset**: `scripts/generate-demo-data.js` regenerates `public/demo_ebird_data.csv`.

---

## 7. Project Structure

```text
.
├── data/sources/              # eBird v2026 taxonomy source dumps for catalog builds
├── docs/
│   └── themes.md              # Modular landing page theme guide
├── public/
│   ├── assets/
│   │   ├── birding-personalities/  # 6 Birder Archetype WebP emblems
│   │   ├── landing/                # Original landing theme assets
│   │   ├── themes/                 # Personal Collection theme responsive WebP assets
│   │   └── wrapped-backgrounds/    # Active 9:16 and 4:5 WebP card backgrounds
│   ├── data/                  # Runtime taxonomy, regional Spanish, trait & sticker catalogs
│   ├── fonts/                 # Self-hosted Archivo Variable WOFF2 fonts
│   ├── stickers/              # Bundled WebP bird stickers
│   └── demo_ebird_data.csv    # Synthetic demo dataset
├── scripts/                   # Taxonomy and demo data build scripts
├── src/
│   ├── config/                # App constants, editorial order (30 cards), visual slots
│   ├── i18n/                  # EN / ES-419 translations and locale formatters
│   ├── modules/               # Pipeline (01–07), metrics (08), selector (09), player (10),
│   │                          # exporter (11), stickers (12), privacy analytics (13)
│   ├── preferences/           # Persisted user language/unit preferences
│   ├── styles/                # Main stylesheet, Wrapped card styles, theme styles
│   ├── themes/                # Landing theme registry and definitions
│   └── types/                 # Shared TypeScript interfaces
└── tests/
    ├── fixtures/              # Synthetic EN/ES eBird CSV fixtures
    ├── regression/            # Taxonomic invariance and optional private-fixture tests
    └── unit/                  # Unit and integration tests
```

---

## 8. Credits & Attribution

### Author
Created by **[Noelia Chalfoun](https://noeliachalfoun.com)** as an independent project.

### Data & Taxonomy
- **eBird & Clements Checklist**: Bird taxonomy and multilingual common names reference the *eBird/Clements Checklist of Birds of the World* (Cornell Lab of Ornithology).
- **AVONET**: Avian morphological trait data referenced from *AVONET: morphological, ecological and geographical data for all birds* (Tobias et al., 2022).
- **IUCN Red List**: Conservation status categories sourced from BirdLife International / The IUCN Red List of Threatened Species.

### Visual Assets & Typography
- **Backgrounds (EN)**: Backgrounds — Background gradients created with [Backgrounds Supply](https://backgrounds.supply/tools/spotify-wrapped-template).
- **Fondos (ES)**: Fondos — Degradados de fondo creados con [Backgrounds Supply](https://backgrounds.supply/tools/spotify-wrapped-template).
- **Bird Stickers**: Adapted from [huashu-bird-sticker](https://github.com/alchaincyf/huashu-bird-sticker) by **Huashu**, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Icons**: [Lucide](https://lucide.dev) (ISC License).
- **Typography**: [Archivo](https://github.com/Omnibus-Type/Archivo) by Omnibus-Type (SIL Open Font License 1.1).

---

## 9. License

This project is licensed under the [MIT License](LICENSE).
