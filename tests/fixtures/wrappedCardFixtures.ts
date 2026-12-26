import {
  buildHuashuTraitsCatalog,
  getCachedHuashuTraitsCatalog,
  type HuashuTraitsCatalog
} from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { processCsvDataset } from '../../src/modules/pipeline';
import type { AnnualWrappedMetrics } from '../../src/types/metrics';

const CSV_HEADER =
  'Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location,Location ID,Date,Time,Protocol,Duration (Min),Distance Traveled (km)';

/**
 * Minimal coherent multi-year synthetic eBird CSV (2024 baseline + 2025 target year)
 * that satisfies visibility rules for all 30 editorial Wrapped cards simultaneously.
 */
const WRAPPED_30_CARDS_BASE_CSV = [
  CSV_HEADER,
  // Prior year (2024) so 2025 is an established history year (isBaselineFirstYearInExport: false)
  'S97900,Rufous Hornero,Furnarius rufus,12050,2,AR-B,La Plata,Parque Pereyra,L12,2024-06-15,08:00 AM,Stationary,30,',
  // Target year (2025): 3-day streak (Feb 10–12), 4 lifers, 3 countries (AR, CR, US),
  // Tiny Wonder (2.2 g), The Giant (3.4 kg), early 06:10 AM, late 09:30 PM, duration & distance
  'S98001,Scintillant Hummingbird,Selasphorus scintilla,1800,1,CR-P,Puntarenas,Monteverde Cloud Forest,L10,2025-02-10,06:10 AM,Traveling,60,2.5',
  'S98002,Brown Pelican,Pelecanus occidentalis,4200,4,CR-P,Puntarenas,Tárcoles Estuary,L11,2025-02-11,07:20 AM,Stationary,45,',
  'S98003,Rufous Hornero,Furnarius rufus,12050,15,AR-B,La Plata,Parque Pereyra,L12,2025-02-12,08:00 AM,Traveling,90,4.0',
  'S98004,Rufous Hornero,Furnarius rufus,12050,20,AR-B,La Plata,Parque Pereyra,L12,2025-05-03,09:00 AM,Stationary,30,',
  'S98004,Great Kiskadee,Pitangus sulphuratus,15600,6,AR-B,La Plata,Parque Pereyra,L12,2025-05-03,09:00 AM,Stationary,30,',
  'S98005,Rufous Hornero,Furnarius rufus,12050,13,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S98005,Great Kiskadee,Pitangus sulphuratus,15600,5,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S98005,House Sparrow,Passer domesticus,31000,7,AR-B,La Plata,Parque Pereyra,L12,2025-08-19,09:30 PM,Stationary,40,',
  'S98006,House Sparrow,Passer domesticus,31000,3,US-CA,San Francisco,Golden Gate Park,L13,2025-11-04,04:15 PM,Traveling,50,1.5'
].join('\n');

const MINIMAL_HUASHU_TRAITS_CATALOG = buildHuashuTraitsCatalog({
  metadata: {
    sourceRepository: 'https://github.com/alchaincyf/huashu-bird-sticker',
    sourceFile: 'data/species.json',
    sourceVersion: '2.3.2',
    taxonomy: 'AviList v2026',
    dataLicense: 'MIT',
    speciesCount: 2,
    aliasesCount: 0
  },
  species: [
    {
      e: 'scihum1',
      s: 'Selasphorus scintilla',
      tc: 'same',
      m: 2.2,
      inf: false
    },
    {
      e: 'brnpel',
      s: 'Pelecanus occidentalis',
      tc: 'same',
      m: 3400,
      inf: false
    }
  ],
  aliases: {}
});

export function buildWrappedProductionTestMetrics(
  fileName = 'wrapped-30-cards-fixture.csv'
): AnnualWrappedMetrics {
  const catalog: HuashuTraitsCatalog =
    getCachedHuashuTraitsCatalog() ?? MINIMAL_HUASHU_TRAITS_CATALOG;
  const dataset = processCsvDataset(WRAPPED_30_CARDS_BASE_CSV, fileName);
  return evaluateWrappedMetrics(dataset, 2025, 2026, {
    huashuCatalog: catalog
  });
}
