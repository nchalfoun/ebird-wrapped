# eBird Wrapped — Story Card Design Guidelines

> **Scope & Purpose:** This manual documents the visual design system used across the 20 eBird Wrapped story cards. It is written for designers creating new story cards that feel naturally integrated into the existing deck without needing to reverse-engineer the codebase.
>
> **How to read rules in this guide:** Every guideline is classified as one of three levels based on the actual implementation:
> - **Core rule:** Enforced consistently across the deck (including the canonical `360×640` shell and export pipeline).
> - **Flexible convention:** A standard pattern that adapts to a card's specific story, data shape, or density.
> - **Intentional exception:** A deliberate variation used by a specific card or small group of cards to serve a unique narrative need.

---

## 1. Design Philosophy

### Visual Identity & Personality
eBird Wrapped blends **editorial field-journal warmth** with **crisp, celebratory data storytelling**. Rather than feeling like a generic analytics dashboard or a neon-dark social template, the deck evokes a curated naturalist's annual monograph: deep botanical greens, warm cream paper, golden-hour accents, tactile die-cut bird stickers, and delicate botanical line art.

### Core Principles
1. **One story, one focal point:** Every card answers a single question about the user's year (e.g., total time outside, top species, geographic reach, diurnal extremes) and anchors the eye on one primary hero element—a large tabular number, a ranked list, a map, a chart, or a crest.
2. **Visual simplicity with meaningful detail:** Decorative elements (soft corner orbs, dot/stripe textures, and natural motifs) frame the content at low opacity without competing with data legibility.
3. **Structured variety across the deck:** All 20 cards share an identical outer frame, header, footer, typography family, and surface-tile grammar, while varying **surface tone** (6 palettes) and **internal composition** (11 layout archetypes) so consecutive cards never feel repetitive.
4. **Honest data representation:** Species illustrations are only shown for exact species matches (`StickerMatchLevel: 'species'`); generic silhouettes are never substituted when a sticker is unavailable. Ties, inferred ecological traits, and partial-year data are surfaced transparently.

### What Makes an eBird Wrapped Card Recognizable
- A `9:16` vertical frame anchored by the centered **`eBird Wrapped · <Year>`** header rule and a compact two-line attribution footer.
- **High-contrast editorial typography** pairing heavy, tightly tracked display numbers/titles (`800–900` weight) with small, wide-tracked uppercase labels (`8.5–11px`).
- **Tactile die-cut bird stickers** with a uniform white border and soft drop shadow floating beside rounded data tiles.
- **Botanical/natural line-art backdrops** and subtle dot or diagonal-stripe corner textures.

---

## 2. Canvas & Layout

### Dimensions & Aspect Ratio
- **Core rule — Logical Canvas:** All 20 story cards are designed on an immutable **`360×640 px`** logical canvas (exact `9:16` aspect ratio).
- **Core rule — Fixed Pixel Geometry:** Inside the card canvas, layouts use fixed `px` values—never responsive viewport breakpoints (`sm:`, `md:`, `lg:`) or container-query units (`cqi`). This guarantees identical geometry across desktop, tablet, mobile preview, and `1080×1920 px` (`3×`) PNG exports.

### Instagram Stories Safe Zones
Because cards are designed to be shared directly to Instagram Stories (and viewed inside an in-app player with a top progress bar and bottom Share button), all content sits inside calibrated safe-zone padding on the `360×640` canvas:

| Edge | Logical Canvas (`360×640`) | Exported PNG (`1080×1920`, `3×`) | Purpose |
| :--- | :--- | :--- | :--- |
| **Top** | `80px` | `240px` | Clears IG progress bar, avatar, `@username`, close button, and in-app player nav |
| **Bottom** | `106px` | `318px` | Clears IG reply bar, bottom controls, and in-app floating Share CTA |
| **Left / Right** | `22px` | `66px` | Clears lateral tap/swipe zones and provides breathing room |

- **Usable inner content area:** `316px` wide (`360 - 44`) × `454px` tall (`640 - 80 - 106`), divided among the fixed header, vertically centered body, optional micro-caveat, and fixed footer.

### Shell Anatomy: Header, Body, & Footer
Every card uses the same three-band vertical flex shell (`flex-col justify-between`):

1. **Header (`<header>` — Core rule):**
   - Centered, single-row baseline-aligned lockup: **`eBird Wrapped`** (`20px`, `font-extrabold`, `tracking-[-0.02em]`) + middot `·` (`16px`) + **`<Year>`** (`20px`, `font-extrabold`, `tabular-nums`, `tracking-[-0.01em]`).
   - Bottom padding `6px` with a `1px` bottom border (`theme.dividerClass`).
   - *Color rule:* On light themes (`cream`, `golden`), brand text is `#174B3A` and year is `#397B58`. On dark themes (`forest`, `canopy`, `ochre`, `twilight`), brand text is `#FDF5E8` and year is `#A9C86A`.
2. **Body (`flex-1 flex flex-col justify-center min-h-0` — Core rule):**
   - Occupies the middle flex area. Content is wrapped in a container with `my-auto` so it centers vertically within the safe area regardless of card density.
   - **Horizontal alignment (Flexible convention):** Left-aligned (`text-left`) across 18 of 20 cards.
   - **Intentional exceptions (Centered):** `birding_personality` (Card 20) is fully centered (`items-center text-center`); `ecological_insights` (Card 9) switches to centered alignment only when `ecologicalStandouts.length === 1`.
3. **Optional Micro-Caveat Line (Flexible convention):**
   - Used when a card needs a concise data note (e.g., `card.contextNote` on `time_well_spent`, `hours_and_trails`, `ecological_insights`). Rendered centered above the footer in `8.5px` / `11px` line-height, muted ink, `pt-[4px]`.
4. **Footer (`<footer>` — Core rule):**
   - Top margin `6px`, top padding `6px`, `1px` top border (`theme.dividerClass`), centered two-line stack (`gap-[2px]`):
     - Line 1: `eBird Wrapped is an independent project, not affiliated with eBird.` (`8.5px`, `leading-[11px]`, `font-medium`, `theme.inkMuted`)
     - Line 2: `noeliachalfoun.com/ebirdwrapped` (`9.5px`, `leading-[12px]`, `font-bold`, `tracking-[0.01em]`, `theme.inkSecondary`)

### Content Fitting & Overflow Constraints
- **Core rule — `overflow: clip`:** The card frame clips anything outside `360×640` (except intentionally bleeding background orbs/motifs inside the backdrop layer).
- **Core rule — No internal scrolling:** Story cards never scroll internally. Every text block must either fit comfortably or use line-clamping (`-webkit-line-clamp`) and deterministic font step-downs.

---

## 3. Typography

### Font Family
- **Core rule:** `Inter, Manrope, system-ui, -apple-system, BlinkMacSystemFont, sans-serif` (defined on `html, body` and `.story-card-frame.canonical-card-canvas` in `src/styles/main.css`, and enforced on the export wrapper in `storyExporter.ts`).
- **Intentional exception:** `early_birder` and `night_owl` apply `font-mono` (`tabular-nums`) to the hero clock time (`38px`) for crisp digital-time alignment.

### Type Scale & Hierarchy
All sizes below are measured in logical `px` on the `360×640` canvas:

| Role | Size (`px`) | Line Height | Weight | Tracking | Case / Style | Used In |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Mega Stat** | `48–56px` | `0.90–0.96` | `900` (`font-black`) | `-0.04em` | `tabular-nums` | `time_well_spent` (`52`), `unbroken_momentum` (`52`), `every_bird_counted` (`46–54`), `biggest_flock` (`46–56`), `family_diversity` (`48`), `peak_species_day` (`42–48`), `most_productive_day` (`44–52`) |
| **Hero Medium Stat** | `24–42px` | `0.90–1.02` | `900` (`font-black`) | `-0.04em` to `-0.025em` | `tabular-nums` | `richest_hotspot` (`42`), `first_and_final_lifer` (`38`), `early_birder`/`night_owl` (`38`), `peak_discovery_month`/`most_active_month` (`24/31/40`), `hours_and_trails` (`24` or `34`), `your_year_in_feathers` (`24–27`) |
| **Persona Display Title** | `28px` | `1.05` | `900` (`font-black`) | `-0.03em` | Title case, 2-line clamp | `birding_personality` (`card.title`) |
| **Card Title** | `20–22px` (steps down to `18px` if `>34–36` chars) | `1.12–1.13` | `900` (`font-black`) | `-0.025em` | Title case, 3-line clamp | All cards via `renderTitle()` (and `top_three_frequent`) |
| **Header Brand & Year** | `20px` | `22px` | `800` (`font-extrabold`) | `-0.02em` / `-0.01em` | `tabular-nums` on year | All 20 cards |
| **Location / Standout Name** | `15.5–18px` | `1.15–1.22` | `900` (`font-black`) | `-0.02em` | 2–3 line clamp | `favorite_patch` (`18`), `most_productive_day` (`17`), `richest_hotspot` (`15.5`), `ecological_insights` single (`18`) / 2-row (`16`) |
| **Species Common Name** | `12–15px` | `1.18` | `800–900` | Normal | 1–2 line clamp | `top_three_frequent` (`13.5` / `12`), `renderSpotlightCard` (`14` / `13`), `biggest_flock` (`15` / `13`), `richest_hotspot` (`12.5`), `ecological_insights` (`13–18`) |
| **Supporting Pill Value** | `13–16px` | `16–18px` | `900` (`font-black`) | Normal | `tabular-nums` | `time_well_spent` (`15`), `peak_species_day` (`16`), `most_productive_day` (`15`), `favorite_patch` (`14`) |
| **Body / Narrative** | `10–11.5px` | `13–16.5px` | `400–600` | Normal | Sentence case, 2–4 line clamp | `first_and_final_lifer` (`10`), `birding_personality` (`11.5`), `biggest_flock` (`11`) |
| **Species Scientific Name** | `9–11px` | `1.2` (`11–14px`) | `400` | Normal | **Italic**, 1–2 line clamp | `top_three_frequent` (`10` / `9.5`), `renderSpotlightCard` (`10`), `biggest_flock` (`10.5`), `richest_hotspot` (`10`), `ecological_insights` (`9–11`) |
| **Eyebrow / Category Label** | `8–11px` | `10–15px` | `700–800` | `+0.05em` to `+0.09em` | **Uppercase** | Unit labels, tile badges, geo lines, chart headings, map legend |
| **Metric Chip / Badge** | `9–12px` | `11–15px` | `700–900` | Normal | `tabular-nums`, `whitespace-nowrap` | Ranked list badges, spotlight metric pills |
| **Chart Value & Axis** | `8px` | `10px` | `500–800` | Normal | `tabular-nums`; vertical month labels | `peak_discovery_month`, `most_active_month` |
| **Footer & Caveat** | `8.5px` / `9.5px` | `11px` / `12px` | `500` / `700` | `0` / `+0.01em` | Sentence case | All 20 cards |

### Typography Rules
- **Core rule — `tabular-nums`:** Every dynamic number (counts, ranks, years, dates with numerals, durations, distances) uses `tabular-nums` so digits align cleanly and never jitter.
- **Core rule — Species binomials:** Common names are `font-extrabold` or `font-black` (`inkPrimary`); scientific names are always `italic` (`inkMuted`), never bold.
- **Core rule — Minimum readable size:** Body/supporting copy stays at or above `10px`; only uppercase micro-labels, chart axis labels, and the legal footer drop to `8–9.5px`.

---

## 4. Color System

> **Note on codebase history:** `src/config/palette.ts` documents a legacy 6-color `PALETTE` and notes that all cards share Forest Green (`#174B3A`). In the current implementation (`CARD_THEMES` in `src/modules/10-story-player/storyPlayer.ts`), the deck uses **6 distinct card surface themes** built from an expanded palette in `src/styles/main.css`.

### Core Color Tokens (`src/styles/main.css` & `storyPlayer.ts`)

| Token / Name | Hex | Role in Card System |
| :--- | :--- | :--- |
| **Forest Green** (`--color-forest`) | `#174B3A` | Primary dark card background; primary ink & pill fill on light cards |
| **Forest Deep** (`--color-forest-deep`) | `#10392B` | Deep gradient/tile anchor (`#0F3528`, `#102E24`, `#0F3124`) |
| **Birding Green** (`--color-birding`) | `#397B58` | Secondary green surfaces, orbs, year text on light cards |
| **Leaf Green** (`--color-leaf`) | `#438222` | Accent ink on `cream` cards; rank `#2`/`#3` accent |
| **Canopy Green** (`--color-canopy`) | `#A9C86A` | Accent ink, year text, borders, and motif strokes on dark cards |
| **Warm Cream** (`--color-cream`) | `#FDF5E8` | `cream` card background; primary ink on dark cards; light tiles on `golden` |
| **Warm Ivory** (`--color-ivory`) | `#F3F2E9` | Secondary ink on dark cards; desktop story stage background |
| **Charcoal** (`--color-charcoal`) | `#202B27` | Dark text on golden/sun chips and light cards |
| **Golden Hour** (`--color-golden`) | `#E8B85B` | `golden` card mid-tone, motif strokes, map visited fill, `twilight` accents |
| **Sun Yellow** (`--color-sun`) | `#F5B718` | Hero stat ink on dark cards, `#1` highlight borders, peak chart bar (dark) |
| **Ochre** (`--color-ochre`) | `#C86A22` | `ochre` card family (`#D97426` → `#C55B1E` → `#9E4214`) |
| **Coral** (`--color-coral`) | `#E85A2A` | `#1` rank number accent, peak chart bar (light), `golden` metric chip, dawn sun icon |
| **Twilight** (`--color-twilight`) | `#162420` | `night_owl` card family (`#172823` → `#13221D` → `#0D1714`) |

### The 6 Card Surface Themes (`CARD_THEMES`)

| Theme | Light/Dark | Card Background | Primary Ink | Hero Stat Ink | Accent Ink | Surface Tile | Metric Chip | Pill Chip |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`forest`** | Dark | Gradient `#174B3A` → `#154535` → `#0F3528` | `#FDF5E8` | `#F5B718` | `#A9C86A` | `#102E24` (78%) + `#A9C86A`/28% border | `#397B58`/60% + `#E8B85B`/45% border, text `#F5B718` | `#102E24`/85% + `#A9C86A`/35% border, text `#FDF5E8` |
| **`cream`** | Light | Solid `#FDF5E8` | `#174B3A` | `#174B3A` | `#438222` | `#174B3A` (6.5%) + `#174B3A`/15% border | `#174B3A`, text `#F5B718` | `#174B3A`, text `#FDF5E8` |
| **`canopy`** | Dark | Gradient `#2B6E47` → `#1F593B` → `#16452E` | `#FDF5E8` | `#F5B718` | `#FDF5E8`/90% | `#103526` (68%) + `#FDF5E8`/22% border | `#F5B718`, text `#202B27` | `#103526`/80% + `#FDF5E8`/25% border, text `#FDF5E8` |
| **`golden`** | Light | Gradient `#F3C55E` → `#E8B85B` → `#DEA141` | `#174B3A` | `#174B3A` | `#154D38` | `#FDF5E8` (88%) + `#174B3A`/15% border | `#E85A2A`, text `#FDF5E8` | `#174B3A`, text `#FDF5E8` |
| **`ochre`** | Dark | Gradient `#D97426` → `#C55B1E` → `#9E4214` | `#FDF5E8` | `#FDF5E8` | `#F5B718` | `#174B3A` (90%) + `#FDF5E8`/20% border | `#F5B718`, text `#202B27` | `#174B3A`, text `#FDF5E8` |
| **`twilight`** | Dark | Gradient `#172823` → `#13221D` → `#0D1714` | `#FDF5E8` | `#F5B718` | `#A9C86A` | `#1E352D` (78%) + `#E8B85B`/25% border | `#E8B85B`, text `#172823` | `#1E352D` + `#A9C86A`/35% border, text `#FDF5E8` |

### Palette Assignment & Rhythm Rules
- **Core rule — No consecutive identical or same-green backgrounds:** Across the 20-card canonical order, no two adjacent cards share the same theme, and `forest` and `canopy` never appear back-to-back (enforced by unit test in `tests/unit/canonicalDeckRefinement.test.ts`).
- **Core rule — Card 1 is `cream`:** `your_year_in_feathers` opens the deck on `cream` (`#FDF5E8`).
- **Core rule — Dark chart containers on light/bright themes:** Both `peak_discovery_month` (`golden`) and `most_active_month` (`canopy`) place their 12-month bar chart inside a deep forest container (`#102E24`/92% or `#0F3124`/92%) so `#A9C86A` and `#F5B718` bars maintain crisp contrast.
- **Intentional exception — `twilight`:** Reserved exclusively for `night_owl` (Card 19) to evoke nocturnal birding.

---

## 5. Graphic Language

### Standard Backdrop Layer (`renderCanonicalBackdrop`)
Every card renders a `pointer-events-none absolute inset-0 overflow-clip` (`aria-hidden="true"`) backdrop beneath the content (`z-0` vs `z-10` content):
1. **Two Corner Orbs:**
   - Top-right: `240×240px` circle at `top: -48px, right: -48px` (`theme.orbBgClass`).
   - Bottom-left: `208×208px` circle at `bottom: -64px, left: -48px` (`theme.orbBgClass`, `opacity-75`).
2. **Top-Right Texture (`176×176px`, `opacity-75`):**
   - `story-pattern-dots` (`1.25px` radial dots on a `16×16px` grid) on `forest`, `cream`, `ochre`, and `twilight`.
   - `story-pattern-stripes` (`-45deg` diagonal `2px` stripes every `14px`) on `canopy` and `golden`.
3. **Full-Canvas Natural Motif SVG (`viewBox="0 0 360 640"`):**
   - Thin, low-opacity (`0.10–0.28`) vector line art keyed by `card.motifId` (`botanical_seeds`, `leaves_branch`, `feather_wing`, `topographic_lines`, `celestial_cycles`, `footprints_sprouts`), using `theme.graphicPrimaryHex` and `theme.graphicSecondaryHex`.
   - *Note:* `canonicalTopThreePrototype.ts` (`top_three_frequent`) uses the `feather_wing` SVG directly rather than switching on `card.motifId`.

### Card-Specific Graphic Treatments (Intentional Exceptions)
- **`your_year_in_feathers` (Card 1):** Adds an extra organic backdrop layer (`renderFeathersOrganicLayer`, `viewBox="0 0 360 370"`) with 6 soft overlapping organic pebble/petal washes (`#A9C86A` 17–21%, `#E8B85B` 13–20%, `#397B58` 10%, `#C86A22` 8.5%) and delicate contour arcs that cradle the asymmetrical data milestones without rectangular card borders.
- **`where_you_looked_up` (Card 12):** Embeds a custom static `680×340` SVG world map (`renderWorldMapSvg`) inside a `rounded-2xl bg-[#102E24]/90 border border-[#A9C86A]/35` frame with `0.75px` dashed graticule lines, `#2A473C` unvisited landmasses, `#E8B85B` at `0.42` opacity for visited countries, and `#E8B85B` at `0.96` opacity + `#F3F2E9` stroke + pin markers for the Top 3 countries.
- **`peak_discovery_month` & `most_active_month` (Cards 10 & 14):** 12-column CSS bar chart (`h-[116px]`, `gap-[3px]`, `rounded-t-[3px]`) with a subtle glow on the peak bar (`#E85A2A` on light `golden`, `#F5B718` on dark `canopy`).
- **`early_birder` & `night_owl` (Cards 17 & 18):** Pair the card title with a `30×30px` inline SVG sky icon (rising sun in `#E85A2A`/`#F5B718` for dawn; crescent moon + stars in `#F5B718`/`#E85A2A` for night).
- **`birding_personality` (Card 20):** Features a `96×96px` concentric ringed crest (outer dashed `#F5B718`/45% ring, inner `#A9C86A`/35% ring, `68×68px` `#102E24` badge with `2px` `#F5B718` border and subtle golden glow) housing a `40×40px` persona vector icon.

### Rules for Adding New Graphic Elements
- **Core rule:** All decorative graphics must be `aria-hidden="true"` and `pointer-events-none`.
- **Core rule:** Keep backdrop strokes between `1.2px–3px` and opacity between `0.10–0.34` so foreground text always remains the visual priority.
- **Flexible convention:** Use `rounded-[12px]` to `rounded-[20px]` for internal containers and `rounded-full` for pills/chips; outer card radius is `rounded-[24px]` in the viewer (and `0px` on export/mobile).

---

## 6. Stickers & Illustrations

### Asset Source & Resolution Rules
- **Source:** Bird illustrations come from the `huashu-bird-sticker` catalog (`public/data/sticker-manifest.json`, bundled WebP assets under `public/stickers/<Order>/<Family>/...` with GitHub raw CDN fallback).
- **Core rule — Exact species only:** Stickers are resolved strictly at the species level (`StickerMatchLevel: 'species'`). If a species has no match in the manifest, **never** substitute a generic family silhouette—omit the sticker slot cleanly so the text tile expands to fill the row.

### Die-Cut Visual Treatment (`src/modules/12-sticker-resolver/dieCutSticker.ts`)
- **Core rule — Baked white die-cut cutout:** Every `<img data-die-cut="true">` is processed client-side on an offscreen `<canvas>` using an exact Euclidean distance transform:
  - Artwork scaled to `maxArtworkSide: 320px` with `padPx: 22px`.
  - Uniform **`11px` white outline** (`#FFFFFF`, anti-aliased `0.75px` edge).
  - Subtle drop shadow: `rgba(16, 40, 31, 0.22)`, `shadowBlur: 7`, `shadowOffsetY: 4`.
  - Before baking completes (or for inline SVG fallbacks), CSS applies `.story-sticker-float` (`drop-shadow(0 12px 18px rgba(16, 40, 31, 0.34))`). Once baked (`data-die-cut-baked="true"`), the CSS filter is removed so shadows never double up.

### Sizing, Placement, & Layering
Sticker sizes scale proportionally with how many rows/elements share the card:

| Context | Sticker Container Size | Placement & Overlap | Cards |
| :--- | :--- | :--- | :--- |
| **Hero / Single Spotlight** | `104×104px` to `138×138px` | Right side of row (`-mr-[6px]`), `shrink-0` | `biggest_flock` (`138`), `every_bird_counted` (`128–132`), `early_birder`/`night_owl` (`104–108`), `ecological_insights` 1-row (`132`) |
| **Medium Spotlight / 2–3 Rows** | `76×76px` to `98×98px` | Right side of tile (`-mr-[6px]`) | `top_three_frequent` (`88`), `peak_species_day` (`88–96`), `favorite_patch` (`84`), `first_and_final_lifer` (`76`), `ecological_insights` 2–3 rows (`86–98`) |
| **Compact / Multi-Row (4–5+)** | `48×48px` to `74×74px` | Right-aligned; negative vertical margin (`-my-[4px]`/`-my-[6px]`) to keep row compact | `ecological_insights` 4 rows (`74`), 5 rows (`62`), `richest_hotspot` 3 species (`50`), `your_year_in_feathers` (`52` endpoints, `66` center) |
| **Tied Species Cluster** | `48×48px` to `72×72px` | Up to 3 stickers overlapped horizontally with `-ml-[10px]` | `ecological_insights` tied categories |

- **Core rule — Never overlap text:** Stickers sit in `shrink-0` flex siblings beside `flex-1 min-w-0` text containers. They may bleed slightly toward the right margin (`-mr-[6px]`) or overlap each other in a tie (`-ml-[10px]`), but must never obscure text or numbers.

---

## 7. Data Presentation

### Numbers, Dates, & Rankings
- **Numbers:** Always formatted with `tabular-nums`. Large counts use locale separators (e.g., `1,240`).
- **Rankings:** Displayed as `#1`, `#2`, `#3` (`font-black`, `tabular-nums`). `#1` uses `#E85A2A` (Coral) on `top_three_frequent`, `family_diversity`, and `where_you_looked_up`; `#2` and `#3` use `#438222` (`top_three_frequent`) or `theme.heroInk`.
- **Ties:**
  - `top_three_frequent` renders an inline uppercase `Tied` label (`8.5px`, `#D6882B`) next to the rank when `entry.isTiedWithPrevious` is true.
  - `ecological_insights` appends `· N tied` to the category badge and joins up to 2 common names (`+N tied` for additional species).
- **Monthly Charts:** Always render all 12 months (`January` through `December`, full English month names rotated vertically with `writing-mode: vertical-rl; transform: rotate(180deg)`). Zero-value months show a subtle placeholder bar (`bg-[#FDF5E8]/14`) with a transparent value label so the 12-column grid stays intact.

### Handling Long Species Names & Dynamic Content
- **Core rule — Clamp + step-down, never single-line ellipsis on species names (where space allows):**
  - `top_three_frequent` (`getTopThreeContentGuardrails`): Title `20px` → `18px` (`>36` chars, 3-line clamp); species common name `13.5px` → `12px` (`>22` chars, or `>18` chars if tied, 2-line clamp); scientific name `10px` → `9.5px` (`>26` chars, 2-line clamp).
  - `renderTitle()`: Default `fontPx` (typically `20–22px`) steps down by `2px` (floor `18px`) when `title.length > 34`, 3-line clamp.
  - `renderSpotlightCard()`: Common name `14px` → `13px` when `node.title.length > 26`, 2-line clamp.
  - `biggest_flock`: Hero count `56px` → `46px` when `>5` chars; common name `15px` → `13px` when `>26` chars, 3-line clamp.
  - `renderMonthlyBarChartCard()`: Hero month value `40px` → `31px` (`>10` chars) → `24px` (`>16` chars) to accommodate multi-month ties.
  - `renderEcologicalInsights()`: Dynamically scales padding (`py-[13px]` down to `py-[7px]`), stack gap (`11px` down to `6px`), common name size (`16px` down to `13px`), and sticker size (`98px` down to `62px`) based on row count (`2` to `5+`).

---

## 8. Composition Principles

1. **Clear focal hierarchy:** Each card has one unmistakable primary anchor (a `48–56px` hero number, a `116px`-tall chart, a `680:340` world map, a `96px` crest, or a `3`-item ranked podium) supported by `1–3` secondary tiles or pills.
2. **Consistent surface-tile rhythm:** Secondary data groups sit inside rounded containers (`theme.surfaceTileClass`, `rounded-[12px]` to `rounded-[20px]`) with `1px` low-opacity borders, creating clean separation from the backdrop artwork.
3. **Intentional exception — Open-canvas composition:** `your_year_in_feathers` (Card 1) intentionally omits rectangular surface tiles, instead floating 6 milestones across asymmetrical horizontal bands over soft organic SVG washes. This creates an inviting, airy cover-summary feel.
4. **Information density ceiling:** Cards hold at most 3–5 discrete data blocks (e.g., 1 hero stat + 2 spotlight cards, or 1 title + 5 compact ecological standout rows). If a card has 5 rows (`ecological_insights`), narrative prose is omitted to preserve breathing room.
5. **Visual variety without new tokens:** To make a new card feel fresh, vary the *arrangement* (e.g., split 2-column hero tiles like `hours_and_trails`, paired bookend spotlights like `first_and_final_lifer`, or icon-prefixed header like `early_birder`) rather than inventing new fonts, radii, or colors.

---

## 9. Responsive Design & Export

### On-Screen Rendering (`storyPlayer.ts` & `src/styles/main.css`)
- **Desktop & Tablet (`>= 640px`):**
  - The `360×640` card is wrapped in `.canonical-card-viewport-box` and scaled uniformly via CSS `transform: scale(var(--canonical-card-scale))` (`computeCanonicalCardScale`), clamped between **`0.3` and `1.55`**.
  - The card displays `rounded-[24px]` corners, a `1px` border (`theme.cardBorderClass`), and `shadow-2xl` against the `#F3F2E9` (Warm Ivory) stage.
- **Mobile (`< 640px`):**
  - Enters a full-viewport (`100dvh`) Instagram Stories-style immersive mode.
  - `.story-card-frame.canonical-card-canvas` switches to `width: 100%; height: 100%; border-radius: 0; border-width: 0; box-shadow: none; transform: none;`.
  - Top padding adapts dynamically using `--mobile-story-header-height` (`env(safe-area-inset-top) + header`) and bottom padding clears `env(safe-area-inset-bottom) + 4.5rem` for the floating Share CTA.
  - On very narrow screens (`< 360px`), horizontal padding narrows from `22px` to `14px`.

### PNG Export Behavior (`storyExporter.ts`)
- **Core rule — `1080×1920 px` (`3×` scale):** Exporting clones the standalone `<article class="canonical-card-canvas">` (excluding all player chrome: progress bar, counter, Home button, Share button, and toast), scales all CSS `px`/`rem` declarations and inline `style` attributes by `3×`, and rasterizes via an SVG `<foreignObject>` onto a `1080×1920` HTML5 `<canvas>` as `image/png`. *(Note: `APP_CONFIG.shareCardDimensions` also lists a `'4:5'` `1080×1350` preset, but only `'9:16'` is currently implemented in `storyExporter.ts`.)*
- **Key differences between on-screen and exported PNG:**
  1. **Full-bleed square corners:** Export forces `borderRadius: 0px` and `borderWidth: 0px` for clean Instagram Stories full-bleed upload.
  2. **Baked assets:** All `<img>` stickers are pre-baked with their white die-cut outline and converted to inline `data:` URLs before SVG serialization.
  3. **No interactive controls:** Buttons like `#story-about-credits-btn` on Card 20 are part of the card DOM if rendered, so interactive-only affordances should remain unobtrusive.

---

## 10. Do's and Don'ts

| Do | Don't |
| :--- | :--- |
| **Do** design strictly for the `360×640` canvas with `80px` top, `106px` bottom, and `22px` side safe zones. | **Don't** use `sm:`, `md:`, `lg:` breakpoints or `cqi` units inside a story card. |
| **Do** reuse one of the 6 `CARD_THEMES` and check that it does not match—or share a green tone with—adjacent cards. | **Don't** invent one-off background hexes or place `forest` and `canopy` cards back-to-back. |
| **Do** pair `font-black`/`font-extrabold` common names with `italic` scientific names and `tabular-nums` metrics. | **Don't** use single-line `truncate` on long species names when a 2-line clamp + font step-down can keep them readable. |
| **Do** omit the sticker slot gracefully if a species has no exact match in `sticker-manifest.json`. | **Don't** substitute a generic bird silhouette for an unmatched species. |
| **Do** keep backdrop motifs at `0.10–0.28` opacity behind `z-10` content tiles. | **Don't** place high-contrast illustrations or text inside the `80px` top or `106px` bottom safe zones. |

---

## 11. Designing a New Story Card

Follow this 9-step workflow to design a new card that fits seamlessly into the deck:

1. **Clarify the story & data:** Identify the single primary insight (`heroStat`, ranking, map, chart, or spotlight) and at most 2–3 supporting data points. Verify what happens when data is tied, missing, or partial-year.
2. **Establish the information hierarchy:** Decide what the viewer reads in the first 1 second (hero number/visual), 2–3 seconds (title + primary entity), and 4+ seconds (supporting pills, dates, or scientific name).
3. **Select a theme & motif:** Pick one of the 6 `CARD_THEMES` (`forest`, `cream`, `canopy`, `golden`, `ochre`, `twilight`) that fits the card's mood and avoids matching—or pairing `forest` + `canopy` with—neighboring cards in the deck. Assign one of the 6 `NaturalMotifId` backdrops.
4. **Choose a composition:** Reuse or adapt an existing `StoryLayoutArchetype` (`hero_stat`, `illustrated_spotlight`, `top_three_species_ranking`, `ecological_insights`, `location_protagonist`, `lifer_bookends`, `world_map_footprint`, `bar_chart`, `diurnal_extreme`, `timeline_pair`, `badge_persona`). Keep the shell header and footer untouched.
5. **Apply typography & spacing:** Use `Inter` / `Manrope`, `tabular-nums` for all numbers, `renderTitle()` (`20–22px` with `>34` char step-down), and `12–16px` vertical stack gaps.
6. **Integrate stickers & graphics:** Size stickers according to row density (`48–138px`), align them to the right of `min-w-0` text tiles, and ensure the layout still looks balanced if `sticker` is undefined.
7. **Validate at `360×640` with stress-test data:** Test with long species names (e.g., *Yellow-throated Vireo*, >26 chars), long hotspot names, 3-way ties, and zero/single-item states to confirm no text clips awkwardly or overflows.
8. **Check deck consistency:** Place the card in sequence next to its neighbors to verify color rhythm, density variation, and visual balance.
9. **Validate `1080×1920` export & mobile view:** Confirm nothing relies on `border-radius` clipping near the corners, all stickers render with clean die-cut borders, and mobile `<640px` safe-area padding does not crowd the body.

### Pre-Ship Designer Checklist
- [ ] Canvas is `360×640 px` (`9:16`) with `80px` top, `106px` bottom, and `22px` horizontal safe zones respected.
- [ ] Standard `eBird Wrapped · <Year>` header and 2-line footer are intact and uncropped.
- [ ] Theme is one of the 6 `CARD_THEMES` and avoids consecutive identical or same-green (`forest`/`canopy`) neighbors.
- [ ] All numbers use `tabular-nums`; scientific names are `italic`; labels are `8.5–11px` uppercase.
- [ ] Long titles, species names, and locations have explicit line-clamps (`-webkit-line-clamp`) and/or font step-downs.
- [ ] Stickers use exact species matches only (`StickerMatchLevel: 'species'`), with graceful fallback when absent.
- [ ] No viewport breakpoints (`sm:`, `md:`, `lg:`) or `cqi` units are used inside the card.
- [ ] Verified in both desktop/mobile player and `1080×1920` exported PNG.

---

## Appendix: 20-Card Audit Matrix & Technical References

### All 20 Story Cards in Canonical Order

| # | `cardId` | Group | Theme | `layoutArchetype` | `motifId` | Key Visual Components |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `your_year_in_feathers` | `core` | `cream` | `hero_stat` | `botanical_seeds` | Open-canvas organic SVG washes, 3 endpoint/focal stickers (`52px`, `66px`), 6 milestones |
| 2 | `time_well_spent` | `core` | `forest` | `hero_stat` | `celestial_cycles` | Active span pill, `52px` days / `22px` total denominator, 3-column stat grid |
| 3 | `every_bird_counted` | `core` | `ochre` | `illustrated_spotlight` | `feather_wing` | `46–54px` hero count + 1 spotlight tile with `128px` sticker |
| 4 | `unbroken_momentum` | `core` | `canopy` | `hero_stat` | `leaves_branch` | Single large rounded tile (`20px` radius) with `52px` streak stat + date range chip |
| 5 | `top_three_frequent` | `core` | `cream` | `top_three_species_ranking` | `feather_wing` | Rendered by `canonicalTopThreePrototype.ts`; 3 ranked species tiles + `88px` stickers + tie badge |
| 6 | `hours_and_trails` | `core` | `golden` | `timeline_pair` | `leaves_branch` | Dual Forest/Cream `24px` hero tiles (hours & km) + 2 compact full-width spotlight cards |
| 7 | `biggest_flock` | `achievement` | `forest` | `illustrated_spotlight` | `feather_wing` | Eyebrow label, `46–56px` count beside `138px` sticker, supporting checklist tile |
| 8 | `family_diversity` | `core` | `cream` | `hero_stat` | `botanical_seeds` | `48px` family count + 3 ranked family tiles with dual right-aligned `92px` pill badges |
| 9 | `ecological_insights` | `bonus` | `ochre` | `ecological_insights` | `feather_wing` | Adaptive 1-card centered showcase or 2–5+ stacked standout rows with single/tied stickers (`48–132px`) |
| 10 | `peak_discovery_month` | `achievement` | `golden` | `bar_chart` | `footprints_sprouts` | `24–40px` peak month title + dark `#102E24` 12-bar chart (`#E85A2A` peak bar) |
| 11 | `first_and_final_lifer` | `achievement` | `cream` | `lifer_bookends` | `footprints_sprouts` | `38px` lifer count + 2-line narrative + 2 compact spotlight cards (`76px` stickers) |
| 12 | `where_you_looked_up` | `core` | `forest` | `world_map_footprint` | `topographic_lines` | `680:340` world map SVG + 3-item legend + 3 country podium rows with flag emojis |
| 13 | `favorite_patch` | `core` | `golden` | `location_protagonist` | `topographic_lines` | Location showcase tile (flag, geo, `18px` hotspot, 2-col badges) + `84px` top-species spotlight |
| 14 | `most_active_month` | `core` | `canopy` | `bar_chart` | `celestial_cycles` | `24–40px` peak month title + dark `#0F3124` 12-bar chart (`#F5B718` peak bar) |
| 15 | `richest_hotspot` | `achievement` | `cream` | `location_protagonist` | `topographic_lines` | `42px` species count + hotspot tile + up to 3 compact top-species rows (`50px` stickers) |
| 16 | `most_productive_day` | `achievement` | `forest` | `location_protagonist` | `leaves_branch` | `44–52px` date hero + location tile with 2-column checklist/species pills |
| 17 | `peak_species_day` | `achievement` | `golden` | `illustrated_spotlight` | `botanical_seeds` | `42–48px` species count + spotlight (`88px` sticker) + 2-col pills + location strip |
| 18 | `early_birder` | `bonus` | `cream` | `diurnal_extreme` | `celestial_cycles` | Sun SVG (`30px`) + `38px` mono time tile + spotlight (`104px` sticker) + location strip |
| 19 | `night_owl` | `bonus` | `twilight` | `diurnal_extreme` | `celestial_cycles` | Moon SVG (`30px`) + `38px` mono time tile + spotlight (`104px` sticker) + location strip |
| 20 | `birding_personality` | `core` | `forest` | `badge_persona` | *Dynamic per persona* | Centered `96px` ringed crest (`40px` SVG) + `28px` title + pill + 4-line narrative + About link |

### Key Source Files
- **Card renderers:** `src/modules/10-story-player/canonicalDeckCards.ts` (19 cards) and `src/modules/10-story-player/canonicalTopThreePrototype.ts` (`top_three_frequent` + shared constants `CANONICAL_CARD_WIDTH_PX`, `CANONICAL_CARD_HEIGHT_PX`, `INSTAGRAM_STORIES_SAFE_ZONE_PX`, `CANONICAL_STORY_FOOTER`).
- **Themes & player shell:** `src/modules/10-story-player/storyPlayer.ts` (`CARD_THEMES`, `getCardTheme()`, `renderStoryCardBody()`).
- **Styles & CSS variables:** `src/styles/main.css` (`:root` color variables, `.canonical-card-canvas`, `.canonical-line-clamp`, `.story-pattern-dots`, `.story-pattern-stripes`, `.story-sticker-float`).
- **Card data assembly & motif mapping:** `src/modules/09-story-selector/storySelector.ts` and `src/types/story.ts`.
- **Stickers & die-cut processing:** `src/modules/12-sticker-resolver/stickerResolver.ts`, `src/modules/12-sticker-resolver/dieCutSticker.ts`, `public/data/sticker-manifest.json`, and `public/stickers/`.
- **World map & export:** `src/modules/10-story-player/worldMapSvg.ts`, `src/modules/11-story-exporter/storyExporter.ts`, and `src/config/constants.ts`.
