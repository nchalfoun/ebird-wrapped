# Guide: Adding and Managing Themes in eBird Wrapped

eBird Wrapped features a modular, declarative theme architecture. You can customize the visual identity of the homepage (for example, introducing country- or regional-specific bird themes) without modifying the application's core functionality, data pipeline, or story player.

---

## 1. Overview of Theme Types

A theme can use either of two scene composition modes for its upper scene (`sky`) and lower scene (`ground`):

1. **`strip` Mode**: A pre-composed panoramic illustration with responsive variants (e.g. mobile vs. wide desktop), identical to the `original` theme.
2. **`elements` Mode**: A dynamic composition of individual transparent PNG bird illustrations (like `personal-collection`), positioned responsively via CSS variables.

---

## 2. Step-by-Step: Adding a New Theme

### Step 1: Add Image Assets
Place your transparent PNG illustrations in a dedicated subfolder under `public/assets/themes/<theme-id>/`:

```
public/assets/themes/costa-rica/
├── cr1-resplendent-quetzal.png
├── cr2-fiery-throated-hummingbird.png
├── cr3-keel-billed-toucan.png
├── cr-g1-sunbittern.png
└── cr-g2-great-curassow.png
```

### Step 2: Create the Theme Definition File
Create a new definition file under `src/themes/definitions/<themeId>.theme.ts`:

```typescript
import type { ThemeConfig } from '../types';

export const costaRicaTheme: ThemeConfig = {
  id: 'costa-rica',
  name: 'Costa Rica Rainforest',
  surfaceBgColor: '#FDF5E8', // Warm Ivory surface (or custom hex)
  sky: {
    mode: 'elements',
    containerClassName: 'landing-sky-elements',
    elements: [
      {
        id: 'cr1-resplendent-quetzal',
        src: 'assets/themes/costa-rica/cr1-resplendent-quetzal.png',
        alt: 'Resplendent Quetzal illustration',
        className: 'theme-bird bird-cr1'
      },
      // ... other upper birds
    ]
  },
  ground: {
    mode: 'elements',
    containerClassName: 'landing-ground-elements',
    elements: [
      {
        id: 'cr-g1-sunbittern',
        src: 'assets/themes/costa-rica/cr-g1-sunbittern.png',
        alt: 'Sunbittern illustration',
        className: 'theme-bird bird-cr-g1'
      }
    ]
  }
} as const;
```

### Step 3: Register the Theme
In `src/themes/registry.ts`, import your new definition and add it to `THEME_REGISTRY`:

```typescript
import { costaRicaTheme } from './definitions/costaRica.theme';

export const THEME_REGISTRY: Record<string, ThemeConfig> = {
  [originalTheme.id]: originalTheme,
  [personalCollectionTheme.id]: personalCollectionTheme,
  [costaRicaTheme.id]: costaRicaTheme,
};
```

Export it in `src/themes/index.ts`:
```typescript
export { costaRicaTheme } from './definitions/costaRica.theme';
```

---

## 3. Configuring Responsive Positioning

Create a CSS file for your theme in `src/styles/themes/<theme-id>.css`:

```css
/* All positions and dimensions are easily tuned via variables */
[data-theme="costa-rica"] {
  --cr1-top: 6%;
  --cr1-left: clamp(1rem, 5vw, 5rem);
  --cr1-width: clamp(80px, 16vw, 160px);
}

@media (min-width: 768px) {
  [data-theme="costa-rica"] {
    --cr1-left: clamp(2.5rem, 7vw, 8rem);
    --cr1-width: clamp(120px, 15vw, 180px);
  }
}

@media (min-width: 1024px) {
  [data-theme="costa-rica"] {
    --cr1-left: clamp(4rem, 8vw, 12rem);
    --cr1-width: clamp(140px, 12vw, 210px);
  }
}

[data-theme="costa-rica"] .bird-cr1 {
  top: var(--cr1-top);
  left: var(--cr1-left);
  width: var(--cr1-width);
}
```

Import it in `src/styles/main.css`:
```css
@import "./themes/costa-rica.css";
```

---

## 4. Development Preview (Safe & Isolated)

During local development (`npm run dev`), you can preview any registered theme instantly via URL query parameter without changing code:

- Original theme: `http://localhost:5173/?theme=original`
- Personal Collection: `http://localhost:5173/?theme=personal-collection`
- Custom theme: `http://localhost:5173/?theme=costa-rica`

> [!NOTE]
> The `?theme=` URL parameter is enabled **strictly in development mode** (`import.meta.env.DEV`). In production builds, this parameter is ignored to prevent unintended visual overrides.

---

## 5. Activating or Reverting Themes

To change the active theme in production or revert to the original:

Open `src/config/constants.ts` and set `activeThemeId`:

```typescript
export const APP_CONFIG = {
  // ...
  activeThemeId: 'original', // Set to 'personal-collection' or your custom theme id
  // ...
} as const;
```

### Reverting to Original
To reliably restore the original design:
1. Set `activeThemeId: 'original'` in `src/config/constants.ts`.
2. The application immediately renders the original high-fidelity layout. The original PNG assets in `public/assets/landing/` remain completely untouched.
