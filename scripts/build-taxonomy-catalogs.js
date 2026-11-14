// scripts/build-taxonomy-catalogs.js
// Compiles frozen sources in data/sources/ into optimized public runtime catalogs:
// 1. public/data/taxonomy-families.json
// 2. public/data/taxonomy-species.json            (base: en + global es + es_AR)
// 3. public/data/taxonomy-regional/<locale>.json  (lazy deltas: 14 regional Spanish variants)
// 4. public/data/taxonomy-catalog-report.json
//
// Sources (all frozen in data/sources/, see scripts/fetch-ebird-*.js):
//   - ebird-taxonomy-v2026-es.json / -en.json  eBird API dumps (taxon metadata, category, family, English)
//   - ebird-spanish-names-v2026-fleshed.json   Spanish columns of the official v2026 names workbook
//                                              (Fleshed sheet), extracted by fetch-ebird-spanish-names.js
//   - ebird-families-v2026.json                Approved family catalog
//
// Capitalization: names are copied verbatim from the official workbook. No case
// normalization is applied (each regional committee keeps its native convention).

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

const SOURCES_DIR = path.resolve('data/sources');
const DEST_DIR = path.resolve('public/data');
const REGIONAL_DIR = path.join(DEST_DIR, 'taxonomy-regional');

/**
 * Regional variants shipped as lazy-loaded deltas (workbook locale -> app preference).
 * es_AR lives in the base catalog; es_ES is byte-identical to global `es` in v2026 and
 * is therefore not duplicated (the app resolves 'es-ES' through the global catalog).
 */
export const REGIONAL_DELTA_LOCALES = [
  'es_BO',
  'es_CL',
  'es_CR',
  'es_CU',
  'es_DO',
  'es_EC',
  'es_HN',
  'es_MX',
  'es_PA',
  'es_PY',
  'es_PE',
  'es_PR',
  'es_UY',
  'es_VE'
];

function normalizeSciName(raw) {
  if (!raw) return '';
  return raw.toString().trim().toLowerCase().replace(/\s+/g, ' ');
}

function sameText(a, b) {
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
}

function deriveParentBinomial(sciName, category) {
  const norm = normalizeSciName(sciName);
  if (!norm) return null;
  if (category === 'species') return null;

  // Strip parentheticals like "(Domestic type)"
  const clean = norm.replace(/\([^)]*\)/g, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]} ${words[1]}`;
  }
  return null;
}

function writeJson(filePath, value, pretty = false) {
  fs.writeFileSync(filePath, pretty ? JSON.stringify(value, null, 2) : JSON.stringify(value), 'utf-8');
}

async function main() {
  console.log('--- Compiling eBird v2026 Taxonomy Catalogs ---');
  fs.mkdirSync(DEST_DIR, { recursive: true });
  fs.mkdirSync(REGIONAL_DIR, { recursive: true });

  // 1. Load Families Source
  const familiesSourcePath = path.join(SOURCES_DIR, 'ebird-families-v2026.json');
  if (!fs.existsSync(familiesSourcePath)) {
    throw new Error(`Missing ${familiesSourcePath}. Run generate-ebird-families-v2026.js first.`);
  }
  const familiesSource = JSON.parse(fs.readFileSync(familiesSourcePath, 'utf-8'));
  const rawFamilies = familiesSource.families;

  const publicFamilies = {};
  for (const [sci, data] of Object.entries(rawFamilies)) {
    publicFamilies[sci] = {
      familyCode: data.familyCode,
      scientificName: data.scientificName,
      order: data.order,
      en: data.commonNameEn,
      es: data.commonNameEs
    };
  }

  const familiesOutput = {
    metadata: {
      version: 'v2026',
      taxonomySource: 'eBird/Clements Checklist of Birds of the World (Cornell Lab of Ornithology)',
      generatedAt: new Date().toISOString(),
      totalFamiliesCount: Object.keys(publicFamilies).length
    },
    families: publicFamilies
  };

  writeJson(path.join(DEST_DIR, 'taxonomy-families.json'), familiesOutput, true);
  console.log(`✓ Generated public/data/taxonomy-families.json (${Object.keys(publicFamilies).length} families).`);

  // 2. Load Species Sources
  const esDumpPath = path.join(SOURCES_DIR, 'ebird-taxonomy-v2026-es.json');
  const enDumpPath = path.join(SOURCES_DIR, 'ebird-taxonomy-v2026-en.json');
  const namesPath = path.join(SOURCES_DIR, 'ebird-spanish-names-v2026-fleshed.json');
  if (!fs.existsSync(esDumpPath) || !fs.existsSync(enDumpPath)) {
    throw new Error('Missing eBird v2026 raw dumps in data/sources/. Run fetch-ebird-sources.js first.');
  }
  if (!fs.existsSync(namesPath)) {
    throw new Error(
      `Missing ${namesPath}. Run "node scripts/fetch-ebird-spanish-names.js" to extract it from the official workbook.`
    );
  }

  const esList = JSON.parse(fs.readFileSync(esDumpPath, 'utf-8'));
  const enList = JSON.parse(fs.readFileSync(enDumpPath, 'utf-8'));
  const namesSource = JSON.parse(fs.readFileSync(namesPath, 'utf-8'));

  const columns = namesSource.metadata.columns;
  const colIdx = Object.fromEntries(columns.map((c, i) => [c, i]));
  for (const needed of ['es', 'es_AR', 'es_ES', ...REGIONAL_DELTA_LOCALES]) {
    if (!(needed in colIdx)) throw new Error(`Frozen names source lacks column ${needed}`);
  }
  const enByCode = new Map(enList.map((item) => [item.speciesCode, item]));

  // ---- Identity validation (speciesCode is the only join key) ----
  const dumpCodes = new Set();
  let duplicateDumpCodes = 0;
  for (const item of esList) {
    if (dumpCodes.has(item.speciesCode)) duplicateDumpCodes += 1;
    dumpCodes.add(item.speciesCode);
  }
  const workbookCodes = new Set(Object.keys(namesSource.taxa));
  const missingInWorkbook = [...dumpCodes].filter((c) => !workbookCodes.has(c));
  const missingInDump = [...workbookCodes].filter((c) => !dumpCodes.has(c));
  let sciMismatches = 0;
  let categoryMismatches = 0;
  let englishMismatches = 0;
  for (const item of esList) {
    const w = namesSource.taxa[item.speciesCode];
    if (!w) continue;
    if (normalizeSciName(w.sci) !== normalizeSciName(item.sciName)) sciMismatches += 1;
    if (w.cat !== item.category) categoryMismatches += 1;
    const enItem = enByCode.get(item.speciesCode);
    if ((enItem?.comName || '').trim() !== (w.en || '').trim()) englishMismatches += 1;
  }
  const identityProblems =
    duplicateDumpCodes + missingInWorkbook.length + missingInDump.length + sciMismatches + categoryMismatches;
  if (identityProblems > 0) {
    throw new Error(
      `speciesCode validation failed: duplicates=${duplicateDumpCodes}, missingInWorkbook=${missingInWorkbook.length}, ` +
        `missingInDump=${missingInDump.length}, sciMismatches=${sciMismatches}, categoryMismatches=${categoryMismatches}`
    );
  }
  console.log(
    `✓ speciesCode validation: ${dumpCodes.size} codes match the official workbook (0 duplicates, 0 missing, 0 sci/category mismatches; ${englishMismatches} English-name wording differences).`
  );

  /** Verbatim value from the workbook (Fleshed), '' when blank. */
  const nameOf = (code, locale) => namesSource.taxa[code].v[colIdx[locale]] || '';

  // Parent species global Spanish names (for issf/forms without an own Spanish name)
  const speciesGlobalEsByBinomial = new Map();
  const speciesEnByBinomial = new Map();
  for (const item of esList) {
    if (item.category !== 'species') continue;
    const norm = normalizeSciName(item.sciName);
    const enName = (enByCode.get(item.speciesCode)?.comName || '').trim();
    const globalEs = nameOf(item.speciesCode, 'es').trim();
    if (globalEs && !sameText(globalEs, enName)) {
      speciesGlobalEsByBinomial.set(norm, nameOf(item.speciesCode, 'es'));
    }
    if (enName) speciesEnByBinomial.set(norm, enName);
  }

  const taxaIndex = {};
  const codeIndex = {};
  const regionalDeltas = Object.fromEntries(REGIONAL_DELTA_LOCALES.map((l) => [l, {}]));

  // Metrics tracking for the audit report
  const categoryStats = {};
  let emptyNameCount = 0;
  let codeCollisionCount = 0;
  let sourceArCount = 0;
  let sourceEsCount = 0;
  let sourceParentCount = 0;
  let sourceEnFallbackCount = 0;
  let esEqualsEsEsMismatches = 0;
  let nonTrimmedNames = 0;

  for (const esItem of esList) {
    const code = esItem.speciesCode;
    const cat = esItem.category;
    const sciName = esItem.sciName;
    const normSci = normalizeSciName(sciName);
    const enItem = enByCode.get(code);

    if (!categoryStats[cat]) {
      categoryStats[cat] = {
        total: 0,
        hasDirectAr: 0,
        hasDirectEs: 0,
        hasOwnSpanishName: 0,
        requiresParentFallbackEs: 0,
        hasDirectEn: 0,
        missingBothEsAndParent: 0,
        sameNameAsEn: 0
      };
    }
    categoryStats[cat].total += 1;

    const directEn = enItem ? (enItem.comName || '').trim() : '';
    const directEs = nameOf(code, 'es');
    const directAr = nameOf(code, 'es_AR');

    // Fleshed fills untranslated cells with the English name: those are not Spanish names.
    const hasOwnEs = Boolean(directEs.trim() && directEn && !sameText(directEs, directEn));
    const hasOwnAr = Boolean(directAr.trim() && directEn && !sameText(directAr, directEn));

    if (nameOf(code, 'es_ES') !== directEs) esEqualsEsEsMismatches += 1;
    if (!directEs.trim() && !directAr.trim()) emptyNameCount += 1;
    if (hasOwnAr) categoryStats[cat].hasDirectAr += 1;
    if (hasOwnEs) categoryStats[cat].hasDirectEs += 1;
    if (directEn) categoryStats[cat].hasDirectEn += 1;
    for (const l of ['es', 'es_AR', ...REGIONAL_DELTA_LOCALES]) {
      const v = nameOf(code, l);
      if (v && v !== v.trim()) nonTrimmedNames += 1;
    }

    const parentBinomial = deriveParentBinomial(sciName, cat);
    const parentEs = parentBinomial ? speciesGlobalEsByBinomial.get(parentBinomial) || null : null;
    const parentEn = parentBinomial ? speciesEnByBinomial.get(parentBinomial) || null : null;

    // Global Spanish (`es`): official global name; subspecies/forms without one inherit the parent species'
    // global Spanish name; otherwise English (never an Argentine name).
    let finalEs = null;
    let esSource = null;

    if (hasOwnEs) {
      finalEs = directEs;
      esSource = 'es';
      sourceEsCount += 1;
      categoryStats[cat].hasOwnSpanishName += 1;
    } else if (parentEs) {
      finalEs = parentEs;
      esSource = 'parent_species';
      sourceParentCount += 1;
      categoryStats[cat].requiresParentFallbackEs += 1;
    } else if (directEn) {
      finalEs = directEn;
      esSource = 'en';
      sourceEnFallbackCount += 1;
      categoryStats[cat].missingBothEsAndParent += 1;
      categoryStats[cat].sameNameAsEn += 1;
    } else {
      finalEs = sciName;
      esSource = 'scientific';
      categoryStats[cat].missingBothEsAndParent += 1;
    }
    if (hasOwnAr) sourceArCount += 1;

    const finalEn = directEn || parentEn || sciName;

    const entry = {
      code,
      sci: sciName,
      cat,
      order: esItem.order || null,
      family: esItem.familySciName || null,
      parent: parentBinomial,
      es: finalEs,
      en: finalEn,
      es_AR: hasOwnAr ? directAr : null,
      directEs: hasOwnEs ? directEs : null,
      directEn: directEn || null,
      source: esSource
    };

    taxaIndex[normSci] = entry;

    // Regional deltas: Spanish names that differ from the global Spanish name; English values excluded.
    for (const locale of REGIONAL_DELTA_LOCALES) {
      const v = nameOf(code, locale);
      if (!v.trim()) continue;
      if (directEn && sameText(v, directEn)) continue;
      if (v === directEs) continue;
      regionalDeltas[locale][code] = v;
    }

    if (codeIndex[code] && codeIndex[code].sci !== sciName) {
      console.warn(`Code collision detected for ${code}: ${codeIndex[code].sci} vs ${sciName}`);
      codeCollisionCount += 1;
    } else {
      codeIndex[code] = entry;
    }
  }

  const speciesOutput = {
    metadata: {
      version: 'v2026',
      taxonomySource: 'eBird/Clements Checklist of Birds of the World (Cornell Lab of Ornithology)',
      namesSource: `${namesSource.metadata.sourceWorkbook} (Fleshed sheet)`,
      generatedAt: new Date().toISOString(),
      totalTaxaCount: Object.keys(taxaIndex).length,
      totalSpeciesCount: categoryStats['species']?.total || 0,
      spanishHierarchy: 'regional (es_AR in base, others lazy deltas) -> es (global) -> parent_species (issf) -> en -> scientific',
      caseConvention: 'native_ebird',
      regionalDeltaLocales: REGIONAL_DELTA_LOCALES
    },
    taxa: taxaIndex
  };

  const speciesOutPath = path.join(DEST_DIR, 'taxonomy-species.json');
  writeJson(speciesOutPath, speciesOutput);
  const speciesSizeBytes = fs.statSync(speciesOutPath).size;
  console.log(`✓ Generated public/data/taxonomy-species.json (${Object.keys(taxaIndex).length} taxa, ${(speciesSizeBytes / (1024 * 1024)).toFixed(2)} MB uncompressed).`);

  // 3. Regional delta files
  fs.rmSync(REGIONAL_DIR, { recursive: true, force: true });
  fs.mkdirSync(REGIONAL_DIR, { recursive: true });
  const deltaStats = {};
  for (const locale of REGIONAL_DELTA_LOCALES) {
    const names = regionalDeltas[locale];
    const appLocale = locale.replace('_', '-');
    const payload = {
      metadata: {
        locale: appLocale,
        ebirdLocale: locale,
        label: namesSource.metadata.columnLabels[locale],
        version: 'v2026',
        count: Object.keys(names).length,
        rule: 'Fleshed names in Spanish that differ from global es; English values excluded; keyed by speciesCode',
        caseConvention: 'native_ebird'
      },
      names
    };
    const file = path.join(REGIONAL_DIR, `${appLocale}.json`);
    const json = JSON.stringify(payload);
    fs.writeFileSync(file, json, 'utf-8');
    deltaStats[appLocale] = {
      entries: payload.metadata.count,
      rawBytes: Buffer.byteLength(json),
      gzipBytes: zlib.gzipSync(json, { level: 9 }).length
    };
  }
  const totalRaw = Object.values(deltaStats).reduce((s, d) => s + d.rawBytes, 0);
  const totalGz = Object.values(deltaStats).reduce((s, d) => s + d.gzipBytes, 0);
  console.log(
    `✓ Generated ${REGIONAL_DELTA_LOCALES.length} regional deltas in public/data/taxonomy-regional/ (${(totalRaw / 1024).toFixed(1)} KB raw, ${(totalGz / 1024).toFixed(1)} KB gzip).`
  );

  // 4. Compile Audit & Quality Report
  const speciesCat = categoryStats['species'];
  const issfCat = categoryStats['issf'];

  const report = {
    reportGeneratedAt: new Date().toISOString(),
    taxonomyVersion: 'v2026',
    sources: {
      familiesSource: 'data/sources/ebird-families-v2026.json',
      ebirdTaxonomyEs: 'data/sources/ebird-taxonomy-v2026-es.json',
      ebirdTaxonomyEn: 'data/sources/ebird-taxonomy-v2026-en.json',
      ebirdSpanishNamesFleshed: 'data/sources/ebird-spanish-names-v2026-fleshed.json',
      officialWorkbook: namesSource.metadata.sourceWorkbook,
      officialWorkbookUrl: namesSource.metadata.sourceUrl,
      officialWorkbookSha256: namesSource.metadata.sourceSha256
    },
    hierarchyResolutionStats: {
      sourceAr: sourceArCount,
      sourceEs: sourceEsCount,
      sourceParent: sourceParentCount,
      sourceEnFallback: sourceEnFallbackCount
    },
    verificationSummary: {
      familiesTotal: Object.keys(publicFamilies).length,
      familiesWithSpanish: Object.values(publicFamilies).filter((f) => f.es && f.es.trim()).length,
      familiesWithEnglish: Object.values(publicFamilies).filter((f) => f.en && f.en.trim()).length,
      taxaTotal: Object.keys(taxaIndex).length,
      speciesTotal: speciesCat?.total || 0,
      codeCollisions: codeCollisionCount,
      emptyNamesInRawDumps: emptyNameCount,
      speciesCodeValidation: {
        workbookTaxa: workbookCodes.size,
        catalogTaxa: dumpCodes.size,
        duplicateCodes: duplicateDumpCodes,
        missingInWorkbook: missingInWorkbook.length,
        missingInCatalog: missingInDump.length,
        scientificNameMismatches: sciMismatches,
        categoryMismatches: categoryMismatches,
        englishNameWordingDifferences: englishMismatches,
        globalEsDiffersFromEsEs: esEqualsEsEsMismatches,
        namesWithSurroundingWhitespace: nonTrimmedNames
      }
    },
    coverageByCategory: categoryStats,
    regionalDeltas: deltaStats,
    qualityInvariants: {
      zeroEmptyFamilyTranslations: Object.values(publicFamilies).every((f) => f.es && f.en),
      speciesSpanishCoveragePct: Number(((speciesCat.hasOwnSpanishName / speciesCat.total) * 100).toFixed(2)),
      speciesEnglishCoveragePct: Number(((speciesCat.hasDirectEn / speciesCat.total) * 100).toFixed(2)),
      issfParentFallbackCoveragePct: Number((((issfCat.hasOwnSpanishName + issfCat.requiresParentFallbackEs) / issfCat.total) * 100).toFixed(2))
    }
  };

  writeJson(path.join(DEST_DIR, 'taxonomy-catalog-report.json'), report, true);
  console.log(`✓ Generated public/data/taxonomy-catalog-report.json.`);

  console.log('--- Summary Table ---');
  console.table(categoryStats);
  console.log('Hierarchy Stats:', report.hierarchyResolutionStats);
  console.log('Regional deltas:', deltaStats);
  console.log('Quality Invariants:', report.qualityInvariants);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((err) => {
    console.error('Build catalogs failed:', err);
    process.exit(1);
  });
}
