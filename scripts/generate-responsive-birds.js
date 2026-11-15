import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const BIRDS = [
  {
    id: 's1-andean-motmot',
    name: 'Andean Motmot (S1)',
    source: 'docs/design/theme-assets/personal-collection/source/s1-andean-motmot.png',
    etapaAWebp: 'public/assets/themes/personal-collection/s1-andean-motmot.webp',
    cssMobileWidth: 110, // clamp(86px, 23.65vw, 110px) -> max 110px
    cssDesktopWidth: 198, // clamp(143px, 11vw, 198px) -> max 198px
    mobileDpr: 3,
    desktopDpr: 2,
    aspectRatioCSS: '1338 / 1175',
    notes: 'CSS aspect-ratio differs from PNG original (1347x1142 vs 1338x1175). Uses object-fit: contain. Target dims maintain source aspect ratio.'
  },
  {
    id: 's2-pink-headed-warbler',
    name: 'Pink-headed Warbler (S2)',
    source: 'docs/design/theme-assets/personal-collection/source/s2-pink-headed-warbler.png',
    etapaAWebp: 'public/assets/themes/personal-collection/s2-pink-headed-warbler.webp',
    cssMobileWidth: 62, // clamp(48px, 13vw, 62px) -> max 62px
    cssDesktopWidth: 123, // clamp(94px, 6.8vw, 123px) -> max 123px
    mobileDpr: 3,
    desktopDpr: 2,
    aspectRatioCSS: '1443 / 1083',
    notes: 'Natural aspect ratio 4:3 matches original PNG (1443x1083).'
  },
  {
    id: 's3-collared-aracari',
    name: 'Collared Aracari (S3)',
    source: 'docs/design/theme-assets/personal-collection/source/s3-collared-aracari.png',
    etapaAWebp: 'public/assets/themes/personal-collection/s3-collared-aracari.webp',
    cssMobileWidth: 130, // clamp(103px, 27.6vw, 130px) -> max 130px
    cssDesktopWidth: 246, // clamp(174px, 13.2vw, 246px) -> max 246px
    mobileDpr: 3,
    desktopDpr: 2,
    aspectRatioCSS: '1374 / 1024',
    notes: 'Natural aspect ratio matches original PNG (1374x1024).'
  },
  {
    id: 'g1-roseate-spoonbill',
    name: 'Roseate Spoonbill (G1)',
    source: 'docs/design/theme-assets/personal-collection/source/g1-roseate-spoonbill.png',
    etapaAWebp: 'public/assets/themes/personal-collection/g1-roseate-spoonbill.webp',
    cssMobileWidth: 158, // clamp(126px, 33.6vw, 158px) -> max 158px
    cssDesktopWidth: 282, // clamp(198px, 14.4vw, 282px) -> max 282px
    mobileDpr: 3,
    desktopDpr: 2,
    aspectRatioCSS: '1367 / 1148',
    notes: 'Natural aspect ratio matches original PNG (1367x1148).'
  },
  {
    id: 'g2-marvelous-spatuletail',
    name: 'Marvelous Spatuletail (G2)',
    source: 'docs/design/theme-assets/personal-collection/source/g2-marvelous-spatuletail.png',
    etapaAWebp: 'public/assets/themes/personal-collection/g2-marvelous-spatuletail.webp',
    cssMobileWidth: 90, // clamp(70px, 19vw, 90px) -> max 90px
    cssDesktopWidth: 185, // clamp(135px, 9.5vw, 185px) -> max 185px
    mobileDpr: 3,
    desktopDpr: 2,
    aspectRatioCSS: '1322 / 1107',
    notes: 'Natural aspect ratio matches original PNG (1322x1107).'
  }
];

const OUTPUT_DIR = 'public/assets/themes/personal-collection/responsive';

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log(`Generating responsive variants in ${OUTPUT_DIR}...\n`);

  const results = [];

  for (const bird of BIRDS) {
    const srcStat = fs.statSync(bird.source);
    const srcMeta = await sharp(bird.source).metadata();

    const etapaAStat = fs.statSync(bird.etapaAWebp);
    const etapaAMeta = await sharp(bird.etapaAWebp).metadata();

    const mobileTargetW = bird.cssMobileWidth * bird.mobileDpr;
    const desktopTargetW = bird.cssDesktopWidth * bird.desktopDpr;

    // Mobile variant (3x)
    const mobileFile = `${bird.id}-mobile.webp`;
    const mobilePath = path.join(OUTPUT_DIR, mobileFile);
    await sharp(bird.source)
      .resize({ width: mobileTargetW, kernel: sharp.kernel.lanczos3 })
      .webp({ quality: 85, alphaQuality: 100, effort: 6 })
      .toFile(mobilePath);
    const mobileMeta = await sharp(mobilePath).metadata();
    const mobileStat = fs.statSync(mobilePath);

    // Desktop variant (2x)
    const desktopFile = `${bird.id}-desktop.webp`;
    const desktopPath = path.join(OUTPUT_DIR, desktopFile);
    await sharp(bird.source)
      .resize({ width: desktopTargetW, kernel: sharp.kernel.lanczos3 })
      .webp({ quality: 85, alphaQuality: 100, effort: 6 })
      .toFile(desktopPath);
    const desktopMeta = await sharp(desktopPath).metadata();
    const desktopStat = fs.statSync(desktopPath);

    // Also generate named aliases with explicit dpr in filename: -mobile-3x.webp and -desktop-2x.webp
    fs.copyFileSync(mobilePath, path.join(OUTPUT_DIR, `${bird.id}-mobile-3x.webp`));
    fs.copyFileSync(desktopPath, path.join(OUTPUT_DIR, `${bird.id}-desktop-2x.webp`));

    results.push({
      id: bird.id,
      name: bird.name,
      original: {
        dimensions: `${srcMeta.width}x${srcMeta.height}`,
        bytes: srcStat.size
      },
      etapaA: {
        dimensions: `${etapaAMeta.width}x${etapaAMeta.height}`,
        bytes: etapaAStat.size
      },
      mobileVariant: {
        file: mobileFile,
        cssMax: `${bird.cssMobileWidth}px`,
        dpr: `${bird.mobileDpr}x`,
        dimensions: `${mobileMeta.width}x${mobileMeta.height}`,
        bytes: mobileStat.size,
        reductionVsOriginal: ((1 - mobileStat.size / srcStat.size) * 100).toFixed(1) + '%',
        reductionVsEtapaA: ((1 - mobileStat.size / etapaAStat.size) * 100).toFixed(1) + '%'
      },
      desktopVariant: {
        file: desktopFile,
        cssMax: `${bird.cssDesktopWidth}px`,
        dpr: `${bird.desktopDpr}x`,
        dimensions: `${desktopMeta.width}x${desktopMeta.height}`,
        bytes: desktopStat.size,
        reductionVsOriginal: ((1 - desktopStat.size / srcStat.size) * 100).toFixed(1) + '%',
        reductionVsEtapaA: ((1 - desktopStat.size / etapaAStat.size) * 100).toFixed(1) + '%'
      }
    });
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch(console.error);
