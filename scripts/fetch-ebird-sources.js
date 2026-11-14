// scripts/fetch-ebird-sources.js
// Fetches official eBird Taxonomy v2026 in Spanish (es) and English (en)
// and saves them to data/sources/ as frozen, auditable source fixtures.

import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('data/sources');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function fetchTaxonomy(locale) {
  const url = `https://api.ebird.org/v2/ref/taxonomy/ebird?fmt=json&version=2026&locale=${locale}`;
  console.log(`Fetching eBird Taxonomy v2026 (${locale}) from ${url}...`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch taxonomy for locale ${locale}: HTTP ${res.status}`);
  }
  const data = await res.json();
  console.log(`Fetched ${data.length} taxa for locale=${locale}.`);
  return data;
}

async function main() {
  const esData = await fetchTaxonomy('es');
  const enData = await fetchTaxonomy('en');

  fs.writeFileSync(
    path.join(OUT_DIR, 'ebird-taxonomy-v2026-es.json'),
    JSON.stringify(esData, null, 2),
    'utf-8'
  );
  fs.writeFileSync(
    path.join(OUT_DIR, 'ebird-taxonomy-v2026-en.json'),
    JSON.stringify(enData, null, 2),
    'utf-8'
  );
  console.log('Successfully saved raw eBird v2026 taxonomy dumps in data/sources/.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
