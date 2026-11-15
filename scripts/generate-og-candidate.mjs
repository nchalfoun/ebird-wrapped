import sharp from 'sharp';
import fs from 'fs';

/**
 * Generates the corrected Open Graph concept image (v10 candidate)
 * based on approved v9, shifting the Roseate Spoonbill and its supporting
 * dirt mound jointly to the right by deltaX = 45 px.
 */
async function generateOgCandidate() {
  const deltaX = 45;
  const newLeft = 33 + deltaX; // 78 px
  const newTop = 384;          // 384 px

  const v9Path = 'design/og-image-assets/ebird-wrapped-og-concept-v9.png';
  const groundPath = 'design/og-image-assets/landing-ground-wide.png';
  const spoonbillPath = 'design/og-image-assets/G1_Roseate_Spoonbill_transparent.png';
  const outputPath = 'design/og-image-assets/ebird-wrapped-og-concept-v10-preview.png';

  const v9 = await sharp(v9Path).raw().toBuffer({ resolveWithObject: true });
  const gRaw = await sharp(groundPath).resize({ width: 1200 }).raw().toBuffer({ resolveWithObject: true });
  const s = await sharp(spoonbillPath).resize({ width: 282 }).raw().toBuffer({ resolveWithObject: true });

  // 1. Normalize cream sky in ground source to exact canvas cream rgb(253, 245, 232)
  const gClean = Buffer.alloc(1200 * 223 * 3);
  for (let gy = 0; gy < 223; gy++) {
    for (let x = 0; x < 1200; x++) {
      const idx = (gy * 1200 + x) * 3;
      const r = gRaw.data[idx], gr = gRaw.data[idx+1], b = gRaw.data[idx+2];
      const dCream = Math.max(0, 254 - r) + Math.max(0, 247 - gr) + Math.max(0, 237 - b);
      if (dCream <= 5) {
        gClean[idx] = 253;
        gClean[idx+1] = 245;
        gClean[idx+2] = 232;
      } else if (dCream < 30) {
        const a = (dCream - 5) / 25;
        gClean[idx] = Math.round(253 * (1 - a) + r * a);
        gClean[idx+1] = Math.round(245 * (1 - a) + gr * a);
        gClean[idx+2] = Math.round(232 * (1 - a) + b * a);
      } else {
        gClean[idx] = r;
        gClean[idx+1] = gr;
        gClean[idx+2] = b;
      }
    }
  }

  // 2. Clone v9 canvas (1200 x 630)
  const output = Buffer.from(v9.data);

  // 3. Cleanly erase the region where the old spoonbill stood in v9 (x: 33..320, y: 384..625)
  // Restores original background sky and ground foliage behind the old bird
  for (let y = 384; y < 625; y++) {
    for (let x = 33; x < 320; x++) {
      const oIdx = (y * 1200 + x) * 3;
      if (y < 407) {
        output[oIdx] = 253;
        output[oIdx+1] = 245;
        output[oIdx+2] = 232;
      } else {
        const gy = y - 407;
        const gIdx = (gy * 1200 + x) * 3;
        output[oIdx] = gClean[gIdx];
        output[oIdx+1] = gClean[gIdx+1];
        output[oIdx+2] = gClean[gIdx+2];
      }
    }
  }

  // 4. Co-adjust the dirt mound and pebble under the feet:
  // Smoothly ramps shift from 0 (at x=40) to deltaX (at x=110),
  // holds deltaX rigid across x: 110..245 (moving the mound, pebble, and slope as one unit),
  // and smoothly blends the descending slope into the grass at x: 245..285.
  for (let gy = 178; gy < 223; gy++) { // y >= 585
    const y = 407 + gy;
    for (let x = 40; x < 285; x++) {
      let offset = 0;
      if (x < 40) {
        offset = 0;
      } else if (x < 110) {
        const t = (x - 40) / 70.0;
        offset = t * t * (3 - 2 * t) * deltaX;
      } else if (x <= 245) {
        offset = deltaX;
      } else if (x < 285) {
        const t = (285 - x) / 40.0;
        offset = t * t * (3 - 2 * t) * deltaX;
      } else {
        offset = 0;
      }

      if (offset <= 0) continue;

      const srcX = x - offset;
      const x0 = Math.floor(srcX);
      const x1 = Math.min(1199, x0 + 1);
      const fx = srcX - x0;

      const idx0 = (gy * 1200 + x0) * 3;
      const idx1 = (gy * 1200 + x1) * 3;

      const sr = (1 - fx) * gClean[idx0] + fx * gClean[idx1];
      const sg = (1 - fx) * gClean[idx0+1] + fx * gClean[idx1+1];
      const sb = (1 - fx) * gClean[idx0+2] + fx * gClean[idx1+2];

      const isSrcDirt = (sr > 150 && sr > sg + 10 && sg > sb);
      const isSrcPebble = (sr > 130 && sr < 220 && sg > 110 && sg < 180 && (sr - sg) < 60 && (sg - sb) < 55);

      if (isSrcDirt || isSrcPebble) {
        const oIdx = (y * 1200 + x) * 3;
        let alpha = 1.0;
        if (x > 255) {
          const t = (285 - x) / 30.0;
          alpha = t * t * (3 - 2 * t);
        }
        output[oIdx] = Math.round(alpha * sr + (1 - alpha) * output[oIdx]);
        output[oIdx+1] = Math.round(alpha * sg + (1 - alpha) * output[oIdx+1]);
        output[oIdx+2] = Math.round(alpha * sb + (1 - alpha) * output[oIdx+2]);
      }
    }
  }

  // 5. Composite the un-deformed, full-resolution spoonbill at new position (78, 384)
  for (let sy = 0; sy < s.info.height; sy++) {
    const y = newTop + sy;
    if (y < 0 || y >= 630) continue;
    for (let sx = 0; sx < s.info.width; sx++) {
      const x = newLeft + sx;
      if (x < 0 || x >= 1200) continue;

      const sIdx = (sy * s.info.width + sx) * 4;
      const alpha = s.data[sIdx+3] / 255.0;
      if (alpha <= 0) continue;

      const oIdx = (y * 1200 + x) * 3;
      if (alpha >= 1.0) {
        output[oIdx] = s.data[sIdx];
        output[oIdx+1] = s.data[sIdx+1];
        output[oIdx+2] = s.data[sIdx+2];
      } else {
        output[oIdx] = Math.round(s.data[sIdx] * alpha + output[oIdx] * (1 - alpha));
        output[oIdx+1] = Math.round(s.data[sIdx+1] * alpha + output[oIdx+1] * (1 - alpha));
        output[oIdx+2] = Math.round(s.data[sIdx+2] * alpha + output[oIdx+2] * (1 - alpha));
      }
    }
  }

  await sharp(output, { raw: { width: 1200, height: 630, channels: 3 } })
    .png()
    .toFile(outputPath);

  console.log(`Generated ${outputPath} (1200x630 px)`);
}

generateOgCandidate().catch(console.error);
