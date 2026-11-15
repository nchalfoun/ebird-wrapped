# Recursos Visuales para Composición de Imagen Open Graph (1200 × 630 px)

Esta carpeta reúne los recursos visuales originales en su máxima calidad y resolución disponibles en el proyecto, destinados a la composición manual del banner Open Graph (`og-image`) de **eBird Wrapped**.

Todos los archivos aquí preservados corresponden a los originales sin compresión con pérdida (PNG lossless con canales alfa transparentes en las ilustraciones de aves), a diferencia de las versiones en producción (`.webp`) optimizadas para la web.

---

## Índice de Archivos y Elementos

| Archivo | Elemento Representado | Dimensiones | Formato | Canal Alfa | Ruta de Origen |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`landing-sky-wide.png`** | Fondo tropical superior (Escenario cielo panorámico / Desktop) | 2048 × 330 px | PNG | No (RGB) | `docs/design/theme-assets/personal-collection/source/landing-sky-wide.png` |
| **`landing-sky-mobile.png`** | Fondo tropical superior (Escenario cielo / Mobile) | 1050 × 365 px | PNG | No (RGB) | `docs/design/theme-assets/personal-collection/source/landing-sky-mobile.png` |
| **`landing-ground-wide.png`** | Fondo inferior con vegetación y flora (Panorámico / Desktop) | 2048 × 380 px | PNG | No (RGB) | `docs/design/theme-assets/personal-collection/source/landing-ground-wide.png` |
| **`landing-ground-mobile.png`** | Fondo inferior con vegetación y flora (Mobile) | 1050 × 498 px | PNG | No (RGB) | `docs/design/theme-assets/personal-collection/source/landing-ground-mobile.png` |
| **`S1_Andean_Motmot_original_transparent.png`** | Ilustración del Momoto Andino (*Andean Motmot* / S1) — Master transparente | 1338 × 1175 px | PNG | Sí (RGBA) | `docs/design/theme-assets/personal-collection/source/S1_Andean_Motmot_original_transparent.png` |
| **`s1-andean-motmot.png`** | Ilustración del Momoto Andino (*Andean Motmot* / S1) — Versión web recortada | 1347 × 1142 px | PNG | Sí (RGBA) | `docs/design/theme-assets/personal-collection/source/s1-andean-motmot.png` |
| **`s2-pink-headed-warbler.png`** | Ilustración de la Reinita Rosada (*Pink-headed Warbler* / S2) | 1443 × 1083 px | PNG | Sí (RGBA) | `docs/design/theme-assets/personal-collection/source/s2-pink-headed-warbler.png` |
| **`s3-collared-aracari.png`** | Ilustración del Tucancillo Collarejo (*Collared Aracari* / S3) | 1374 × 1024 px | PNG | Sí (RGBA) | `docs/design/theme-assets/personal-collection/source/s3-collared-aracari.png` |
| **`G1_Roseate_Spoonbill_transparent.png`** / **`g1-roseate-spoonbill.png`** | Ilustración de la Espátula Rosada (*Roseate Spoonbill* / G1) | 1367 × 1148 px | PNG | Sí (RGBA) | `docs/design/theme-assets/personal-collection/source/G1_Roseate_Spoonbill_transparent.png` |
| **`G2_Marvelous_Spatuletail.png`** / **`g2-marvelous-spatuletail.png`** | Ilustración del Colibrí Maravilloso (*Marvelous Spatuletail* / G2) | 1322 × 1107 px | PNG | Sí (RGBA) | `docs/design/theme-assets/personal-collection/source/G2_Marvelous_Spatuletail.png` |
| **`ebird-wrapped-og-concept-v10.png`** | Composición Open Graph vigente y aprobada (v10) | 1200 × 630 px | PNG | No (RGB) | Master definitivo aprobado (copiada en producción como `public/og-image.png`) |
| **`ebird-wrapped-og-concept-v9.png`** | Composición Open Graph histórica (v9 — antecedente) | 1200 × 630 px | PNG | No (RGB) | Versión previa de referencia histórica |

---

## Análisis de Resoluciones y Alternativas

### 1. Fondo Superior Tropical (Cielo)
* **Versión Web en Producción (`mobile`):** `public/assets/themes/personal-collection/landing-sky-mobile.webp` (1050 × 365 px, WebP comprimido a 11 KB).
* **Versión de Mayor Resolución Encontrada:** `landing-sky-wide.png` (2048 × 330 px, PNG sin pérdida, 398 KB).
  * **Ventaja para OG (1200 × 630 px):** Con 2048 px de ancho, cubre holgadamente los 1200 px horizontales requeridos sin necesidad de interpolación ni escalado hacia arriba (upscaling).
  * **Variante móvil preservada:** Se incluye también `landing-sky-mobile.png` (1050 × 365 px) debido a que ofrece 35 px adicionales de cobertura vertical si la composición final requiere un encuadre superior más alto.

### 2. Fondo Inferior Tropical (Suelo, Flores y Follaje)
* **Versión Web en Producción (`mobile`):** `public/assets/themes/personal-collection/landing-ground-mobile.webp` (1050 × 498 px, WebP comprimido a 43 KB).
* **Versión de Mayor Resolución Encontrada:** `landing-ground-wide.png` (2048 × 380 px, PNG sin pérdida, 695 KB).
  * **Ventaja para OG (1200 × 630 px):** Los 2048 px de ancho permiten un recorte horizontal libre y nítido para el ancho de 1200 px.
  * **Variante móvil preservada:** Se incluye también `landing-ground-mobile.png` (1050 × 498 px), la cual posee mayor altura vertical (498 px vs. 380 px) para composiciones donde la vegetación de base deba elevarse más en el lienzo.

### 3. Ilustración del Andean Motmot (Momoto Andino — S1)
* **Versiones Web en Producción:**
  * `public/assets/themes/personal-collection/responsive/s1-andean-motmot-desktop.webp` (396 × 336 px)
  * `public/assets/themes/personal-collection/responsive/s1-andean-motmot-mobile.webp` (330 × 280 px)
  * `public/assets/themes/personal-collection/s1-andean-motmot.webp` (1347 × 1142 px, WebP, 107 KB)
* **Versiones de Mayor Calidad Encontradas:**
  * `S1_Andean_Motmot_original_transparent.png` (1338 × 1175 px, 1.41 MB): Es el archivo master original de máxima fidelidad y sin pérdida de píxeles en bordes de plumas.
  * `s1-andean-motmot.png` (1347 × 1142 px, 813 KB): Versión con padding ajustado utilizada para la rasterización de componentes web.

### 4. Ilustración del Pink-headed Warbler (Reinita Rosada — S2)
* **Versiones Web en Producción:**
  * `public/assets/themes/personal-collection/responsive/s2-pink-headed-warbler-desktop.webp` (246 × 185 px)
  * `public/assets/themes/personal-collection/responsive/s2-pink-headed-warbler-mobile.webp` (186 × 140 px)
  * `public/assets/themes/personal-collection/s2-pink-headed-warbler.webp` (1443 × 1083 px, WebP, 182 KB)
* **Versión de Mayor Resolución Encontrada:**
  * `s2-pink-headed-warbler.png` (1443 × 1083 px, PNG con transparencia, 1.46 MB). Es idéntica byte a byte a `S2_Pink_headed_Warbler_transparent.png`.

### 5. Ilustración del Collared Aracari (Tucancillo Collarejo — S3)
* **Versiones Web en Producción:**
  * `public/assets/themes/personal-collection/responsive/s3-collared-aracari-desktop.webp` (492 × 367 px)
  * `public/assets/themes/personal-collection/responsive/s3-collared-aracari-mobile.webp` (390 × 291 px)
  * `public/assets/themes/personal-collection/s3-collared-aracari.webp` (1374 × 1024 px, WebP, 183 KB)
* **Versión de Mayor Resolución Encontrada:**
  * `s3-collared-aracari.png` (1374 × 1024 px, PNG con transparencia, 1.96 MB). Es idéntica byte a byte a `S3_Collared_Aracari_transparent.png`.

### 6. Ilustración del Roseate Spoonbill (Espátula Rosada — G1)
* **Versiones Web en Producción:**
  * `public/assets/themes/personal-collection/responsive/g1-roseate-spoonbill-desktop.webp` (564 × 474 px)
  * `public/assets/themes/personal-collection/responsive/g1-roseate-spoonbill-mobile.webp` (474 × 398 px)
  * `public/assets/themes/personal-collection/g1-roseate-spoonbill.webp` (1367 × 1148 px, WebP, 165 KB)
* **Versión de Mayor Resolución Encontrada:**
  * `G1_Roseate_Spoonbill_transparent.png` / `g1-roseate-spoonbill.png` (1367 × 1148 px, PNG RGBA transparente, 1.13 MB). Ambas son copias idénticas del master original sin compresión con pérdida.

### 7. Ilustración del Marvelous Spatuletail (Colibrí Maravilloso — G2)
* **Versiones Web en Producción:**
  * `public/assets/themes/personal-collection/responsive/g2-marvelous-spatuletail-desktop.webp` (370 × 310 px)
  * `public/assets/themes/personal-collection/responsive/g2-marvelous-spatuletail-mobile.webp` (270 × 226 px)
  * `public/assets/themes/personal-collection/g2-marvelous-spatuletail.webp` (1322 × 1107 px, WebP, 96 KB)
* **Versión de Mayor Resolución Encontrada:**
  * `G2_Marvelous_Spatuletail.png` / `g2-marvelous-spatuletail.png` (1322 × 1107 px, PNG RGBA transparente, 761 KB). Ambas son copias idénticas del master original sin compresión con pérdida.

---

## 8. Versiones de Composición Open Graph

### Concepto v9 (`ebird-wrapped-og-concept-v9.png`)
* **Estado:** Versión histórica de referencia.
* **Características:** Primera composición aprobada con las cinco especies de aves, tipografía canónica "eBird Wrapped" y encuadre tropical.
* **Observación en producción:** En pruebas de publicación real en plataformas sociales (Facebook link preview), el contenedor recortaba parcialmente las plumas de la cola de la Roseate Spoonbill debido a un margen izquierdo reducido (`x = 43.3 px`).

### Concepto v10 (`ebird-wrapped-og-concept-v10.png` — Vigente en Producción)
* **Estado:** Versión oficial aprobada y activa (`public/og-image.png`).
* **Corrección aplicada (Ajuste conjunto ave + paisaje):**
  * **Roseate Spoonbill:** Se desplazó horizontalmente $\Delta x = +45\text{ px}$ (`left = 78 px`), ampliando el margen de la cola a **88.3 px** respecto del borde izquierdo (+45 px de resguardo seguro) sin comprometer la separación con el título.
  * **Montículo de tierra y piedra central:** Para mantener el contacto natural del ave con el suelo, la superficie del montículo de tierra, la piedra central de apoyo y la pendiente descendente se desplazaron conjuntamente los mismos $+45\text{ px}$. La pata izquierda apoya en la meseta de tierra limpia (`x = 170`), la piedra descansa entre ambas patas (`x = 187`) y la pata derecha se sostiene firmemente sobre la pendiente (`x = 233`).
  * **Vegetación y continuidad:** El follaje revelado tras el desplazamiento del ave fue restaurado fielmente desde `landing-ground-wide.png`. La pendiente de tierra desciende y se funde de manera orgánica con el pasto entre `x = 245` y `x = 285` sin cortes ni artefactos.
  * **Preservación total:** Las otras 4 aves, sus tamaños, posiciones, el título "eBird Wrapped", la tipografía, los colores y las dimensiones canónicas de 1200 × 630 px se conservan 100% idénticos a la v9.
