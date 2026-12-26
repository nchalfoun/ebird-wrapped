// scripts/fetch-ebird-spanish-names.js
//
// Extracts the 17 official Spanish name columns (global `es` + 16 regional variants)
// from the *Fleshed* sheet of the official eBird/Clements v2026 common-names workbook
// and freezes them as a compact, auditable JSON source fixture:
//
//   data/sources/ebird-spanish-names-v2026-fleshed.json
//
// The 45 MB XLSX itself is NOT stored in the repository. It is downloaded to the OS
// temp directory (or read from --file) and discarded after extraction.
//
// Usage:
//   node scripts/fetch-ebird-spanish-names.js                 # download + extract
//   node scripts/fetch-ebird-spanish-names.js --file ./x.xlsx # extract from a local copy
//
// Official source (eBird help center, "Bird Names in eBird" > Download Common Names):
//   https://support.ebird.org/en/support/solutions/articles/48000804865-bird-names-in-ebird
//   https://cornell.box.com/shared/static/fjp112mh25nlvbyr1p28r9ya7nriblls.xlsx
//
// Fleshed = names exactly as shown in eBird, including eBird's own regional inheritance
// chains (e.g. es_CR <- es_PA <- es_MX, es_MX/es_PY <- es_ES) and English where no
// Spanish name exists. Downstream, build-taxonomy-catalogs.js discards English values.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';

export const XLSX_URL =
  'https://cornell.box.com/shared/static/fjp112mh25nlvbyr1p28r9ya7nriblls.xlsx';
export const XLSX_NAME = 'eBird_Taxonomy_v2026_5-tab_27Oct2026.xlsx';
const OUT_PATH = path.resolve('data/sources/ebird-spanish-names-v2026-fleshed.json');

/** Header text in the workbook -> eBird locale code. */
export const SPANISH_COLUMNS = [
  ['Spanish', 'es'],
  ['Spanish, Argentina', 'es_AR'],
  ['Spanish, Bolivia', 'es_BO'],
  ['Spanish, Chile', 'es_CL'],
  ['Spanish, Costa Rica', 'es_CR'],
  ['Spanish, Cuba', 'es_CU'],
  ['Spanish, Dominican Republic', 'es_DO'],
  ['Spanish, Ecuador', 'es_EC'],
  ['Spanish, Honduras', 'es_HN'],
  ['Spanish, Mexico', 'es_MX'],
  ['Spanish, Panama', 'es_PA'],
  ['Spanish, Paraguay', 'es_PY'],
  ['Spanish, Peru', 'es_PE'],
  ['Spanish, Puerto Rico', 'es_PR'],
  ['Spanish, Spain', 'es_ES'],
  ['Spanish, Uruguay', 'es_UY'],
  ['Spanish, Venezuela', 'es_VE']
];

const XML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeXml(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return String.fromCodePoint(code);
    }
    return XML_ENTITIES[e];
  });
}

function parseSharedStrings(xml) {
  const strings = [];
  const siRe = /<si>([\s\S]*?)<\/si>|<si\/>/g;
  let m;
  while ((m = siRe.exec(xml)) !== null) {
    const body = m[1] || '';
    // Concatenate <t> nodes, ignoring phonetic runs (<rPh>).
    const noPhonetic = body.replace(/<rPh[\s\S]*?<\/rPh>/g, '');
    let text = '';
    const tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let t;
    while ((t = tRe.exec(noPhonetic)) !== null) text += t[1];
    strings.push(decodeXml(text));
  }
  return strings;
}

function colLetters(ref) {
  const m = /^[A-Z]+/.exec(ref);
  return m ? m[0] : '';
}

/** Parses one worksheet into an array of rows, each a Map(columnLetters -> string). */
function* iterateRows(sheetXml, sharedStrings) {
  const rowRe = /<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g;
  const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let rowMatch;
  while ((rowMatch = rowRe.exec(sheetXml)) !== null) {
    const cells = new Map();
    let cellMatch;
    cellRe.lastIndex = 0;
    const rowBody = rowMatch[1] || '';
    while ((cellMatch = cellRe.exec(rowBody)) !== null) {
      const attrs = cellMatch[1];
      const inner = cellMatch[2];
      if (inner === undefined) continue;
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      if (!ref) continue;
      const type = /\bt="([^"]+)"/.exec(attrs)?.[1] || '';
      let value = '';
      if (type === 'inlineStr') {
        const t = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/.exec(inner);
        value = t ? decodeXml(t[1]) : '';
      } else {
        const v = /<v>([\s\S]*?)<\/v>/.exec(inner);
        if (!v) continue;
        value = type === 's' ? sharedStrings[Number(v[1])] ?? '' : decodeXml(v[1]);
      }
      cells.set(colLetters(ref), value);
    }
    yield cells;
  }
}

async function downloadToTemp() {
  const target = path.join(os.tmpdir(), XLSX_NAME);
  console.log(`Downloading ${XLSX_URL} -> ${target}`);
  const res = await fetch(XLSX_URL, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  return target;
}

async function main() {
  const fileArgIdx = process.argv.indexOf('--file');
  const xlsxPath =
    fileArgIdx !== -1 ? path.resolve(process.argv[fileArgIdx + 1]) : await downloadToTemp();

  const buffer = fs.readFileSync(xlsxPath);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const zip = await JSZip.loadAsync(buffer);

  const workbookXml = await zip.file('xl/workbook.xml').async('string');
  const relsXml = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const sheetEntry = /<sheet\b[^>]*name="Fleshed"[^>]*r:id="([^"]+)"/.exec(workbookXml);
  if (!sheetEntry) throw new Error('Sheet "Fleshed" not found in workbook.xml');
  const target = new RegExp(`<Relationship\\b[^>]*Id="${sheetEntry[1]}"[^>]*Target="([^"]+)"`).exec(
    relsXml
  ) || new RegExp(`<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="${sheetEntry[1]}"`).exec(relsXml);
  if (!target) throw new Error('Could not resolve Fleshed sheet part');
  const sheetPart = `xl/${target[1].replace(/^\/?(xl\/)?/, '')}`;

  const coreXml = (await zip.file('docProps/core.xml')?.async('string')) || '';
  const modified = /<dcterms:modified[^>]*>([^<]+)</.exec(coreXml)?.[1] || null;

  console.log('Parsing shared strings...');
  const sharedStrings = parseSharedStrings(await zip.file('xl/sharedStrings.xml').async('string'));
  console.log(`Parsing ${sheetPart} (Fleshed)...`);
  const sheetXml = await zip.file(sheetPart).async('string');

  let header = null;
  let colIndex = null;
  const taxa = {};
  let rowCount = 0;
  let duplicateCodes = 0;
  const columns = SPANISH_COLUMNS.map(([, code]) => code);

  for (const cells of iterateRows(sheetXml, sharedStrings)) {
    if (!header) {
      header = new Map();
      for (const [col, text] of cells) header.set(text, col);
      const need = ['species_code', 'primary_com_name', 'sci_name', 'category'];
      for (const n of need) if (!header.has(n)) throw new Error(`Missing column "${n}"`);
      colIndex = SPANISH_COLUMNS.map(([label]) => {
        const col = header.get(label);
        if (!col) throw new Error(`Missing Spanish column "${label}" in Fleshed header`);
        return col;
      });
      continue;
    }
    const code = cells.get(header.get('species_code'));
    if (!code) continue;
    rowCount += 1;
    if (taxa[code]) {
      duplicateCodes += 1;
      continue;
    }
    taxa[code] = {
      sci: cells.get(header.get('sci_name')) ?? '',
      cat: cells.get(header.get('category')) ?? '',
      en: cells.get(header.get('primary_com_name')) ?? '',
      v: colIndex.map((col) => cells.get(col) ?? '')
    };
  }

  if (duplicateCodes > 0) {
    throw new Error(`Found ${duplicateCodes} duplicated species_code rows in Fleshed sheet`);
  }

  const output = {
    metadata: {
      description:
        'Spanish common-name columns from the Fleshed sheet of the official eBird/Clements v2026 common-names workbook. Values are verbatim (native capitalization preserved).',
      taxonomyVersion: 'v2026',
      sourceWorkbook: XLSX_NAME,
      sourceUrl: XLSX_URL,
      sourcePage:
        'https://support.ebird.org/en/support/solutions/articles/48000804865-bird-names-in-ebird',
      sourceSheet: 'Fleshed',
      sourceSha256: sha256,
      sourceModified: modified,
      extractedAt: new Date().toISOString(),
      taxaCount: rowCount,
      columns,
      columnLabels: Object.fromEntries(SPANISH_COLUMNS.map(([label, code]) => [code, label])),
      rowFormat: 'taxa[speciesCode] = { sci, cat, en, v: [one value per column, same order as columns] }'
    },
    taxa
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output), 'utf-8');
  const mb = (fs.statSync(OUT_PATH).size / (1024 * 1024)).toFixed(2);
  console.log(`✓ Wrote ${path.relative(process.cwd(), OUT_PATH)} (${rowCount} taxa, ${mb} MB).`);
  console.log(`  workbook sha256=${sha256} modified=${modified}`);
}

main().catch((err) => {
  console.error('Extraction failed:', err);
  process.exit(1);
});
