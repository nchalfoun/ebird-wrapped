import { beforeEach, describe, expect, it } from 'vitest';
import { processCsvDataset } from '../../src/modules/pipeline';
import { evaluateWrappedMetrics } from '../../src/modules/08-metrics-engine/metricsEngine';
import { buildWrappedStoryDeck } from '../../src/modules/09-story-selector/storySelector';
import { renderStoryCardBody } from '../../src/modules/10-story-player/storyPlayer';
import { prewarmStoryCardAssets } from '../../src/modules/11-story-exporter/storyExporter';
import { loadHuashuTraitsCatalog } from '../../src/modules/07-taxonomy-resolver/huashuTraits';
import { setAutoDiskSyncEnabledForTesting } from '../../src/modules/12-sticker-resolver/stickerResolver';
import { clearStickerAvailabilityCache } from '../../src/modules/12-sticker-resolver/stickerAvailability';

const DEMO_TEST_CSV = `Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers
S1001,Rufous Hornero,Furnarius rufus,14210,4,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2024-10-12,07:30 AM,eBird - Traveling Count,120,1,3.2,,2,,,Morning walk,612345678
S1002,Great Kiskadee,Pitangus sulphuratus,16400,2,AR-C,Comuna 14,L9002,Bosques de Palermo,-34.5711,-58.4173,2025-01-10,06:15 AM,eBird - Stationary Count,60,1,,,1,,,Early lake visit,
S1003,Rufous Hornero,Furnarius rufus,14210,5,AR-B,Tigre,L9003,Delta del Paraná,-34.426,-58.579,2025-02-14,08:00 AM,eBird - Traveling Count,90,1,2.5,,1,,,,
S1004,Chalk-browed Mockingbird,Mimus saturninus,27400,3,AR-B,Tigre,L9003,Delta del Paraná,-34.426,-58.579,2025-02-15,08:30 AM,eBird - Stationary Count,45,1,,,1,,,,
S1005,Plush-crested Jay,Cyanocorax chrysops,20500,6,AR-N,Iguazú,L9004,Parque Nacional Iguazú,-25.6953,-54.4367,2025-04-20,06:30 AM,eBird - Traveling Count,180,1,5.0,,2,FL,Family group,,698765432
S1006,Toco Toucan,Ramphastos toco,11200,2,AR-N,Iguazú,L9004,Parque Nacional Iguazú,-25.6953,-54.4367,2025-04-20,09:45 AM,eBird - Traveling Count,120,1,3.0,,2,,,Fruiting tree canopy,
S1007,Barn Owl,Tyto alba,7100,1,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2025-05-18,21:15,eBird - Stationary Count,30,1,,,1,,,Nocturnal calling,
S1008,Southern Lapwing,Vanellus chilensis,5400,14,AR-B,Tigre,L9003,Delta del Paraná,-34.426,-58.579,2025-06-22,10:00 AM,eBird - Traveling Count,75,1,1.8,,1,,,,
S1009,Glittering-bellied Emerald,Chlorostilbon lucidus,8900,2,AR-C,Comuna 14,L9002,Bosques de Palermo,-34.5711,-58.4173,2025-09-05,07:00 AM,eBird - Stationary Count,50,1,,,1,,,Hovering at flowers,
S1010,Rock Pigeon (Feral Pigeon),Columba livia,2100,25,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2025-10-18,16:30,eBird - Traveling Count,60,1,2.0,,1,,,Big flock by the path,
S1011,Rufous-bellied Thrush,Turdus rufiventris,28100,4,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2025-11-02,07:10 AM,eBird - Stationary Count,40,1,,,1,,,,
S1012,Guira Cuckoo,Guira guira,6700,7,AR-B,Tigre,L9003,Delta del Paraná,-34.426,-58.579,2025-12-14,08:45 AM,eBird - Traveling Count,90,1,3.0,,2,,,Sunbathing flock,
S1013,Chimney Swift,Chaetura pelagica,8500,3,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2025-11-20,17:15,eBird - Stationary Count,30,1,,,1,,,Overhead migratory flight,`;

describe('Global Huashu Story Cards Integration (Cards 5, 9, 15 & Exporter)', () => {
  beforeEach(async () => {
    setAutoDiskSyncEnabledForTesting(true);
    clearStickerAvailabilityCache();
    await loadHuashuTraitsCatalog();
  });

  it('renders Card 5 (Top Three Frequent) with all 3 stickers present including Guira guira', () => {
    const dataset = processCsvDataset(DEMO_TEST_CSV, 'demo.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025);
    const deck = buildWrappedStoryDeck(metrics, { locale: 'es-419' });
    const card5 = deck.cards.find((c) => c.cardId === 'top_three_frequent');

    expect(card5).toBeDefined();
    expect(card5?.rankedList).toHaveLength(3);

    // Rank 3 is Guira guira
    const rank3 = card5!.rankedList![2];
    expect(rank3).toBeDefined();
    expect(rank3!.sticker).toBeDefined();
    expect(rank3!.sticker?.speciesBinomial).toBe('Guira guira');
    expect(rank3!.sticker?.matchLevel).toBe('species');
    expect(rank3!.sticker?.assetPath).toBe('stickers/Cuculiformes/Cuculidae/Guira_guira.webp');
    expect(rank3!.sticker?.imageUrl).toContain('Guira_guira.webp');

    // Renders HTML without missing stickers
    const html = renderStoryCardBody(card5!);
    expect(html).toContain('Guira_guira.webp');
    expect(html).toContain('data-mirror-src');
  });

  it('renders Card 9 (Ecological Insights) with Tiny Wonder and Conservation Watch stickers', () => {
    const dataset = processCsvDataset(DEMO_TEST_CSV, 'demo.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025);
    const deck = buildWrappedStoryDeck(metrics, { locale: 'es-419' });
    const card9 = deck.cards.find((c) => c.cardId === 'ecological_insights');

    expect(card9).toBeDefined();
    expect(card9?.ecologicalStandouts).toBeDefined();

    // Find Tiny Wonder category (Chlorostilbon lucidus)
    const tinyWonder = card9!.ecologicalStandouts?.find((s) => s.categoryId === 'tiny_wonder');
    expect(tinyWonder).toBeDefined();
    expect(tinyWonder?.species?.[0]?.resolvedScientificName).toBe('Chlorostilbon lucidus');
    expect(tinyWonder?.species?.[0]?.sticker?.matchLevel).toBe('species');
    expect(tinyWonder?.species?.[0]?.sticker?.assetPath).toBe('stickers/Apodiformes/Trochilidae/Chlorostilbon_lucidus.webp');

    // Find Conservation Watch category (Chaetura pelagica)
    const conservation = card9!.ecologicalStandouts?.find((s) => s.categoryId === 'conservation_watch');
    expect(conservation).toBeDefined();
    expect(conservation?.species?.[0]?.resolvedScientificName).toBe('Chaetura pelagica');
    expect(conservation?.species?.[0]?.sticker?.matchLevel).toBe('species');
    expect(conservation?.species?.[0]?.sticker?.assetPath).toBe('stickers/Apodiformes/Apodidae/Chaetura_pelagica.webp');

    // HTML contains both stickers with die-cut and CDN URLs
    const html = renderStoryCardBody(card9!);
    expect(html).toContain('Chlorostilbon_lucidus.webp');
    expect(html).toContain('Chaetura_pelagica.webp');
  });

  it('renders Card 15 (Richest Hotspot) top species with resolved stickers', () => {
    const dataset = processCsvDataset(DEMO_TEST_CSV, 'demo.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025);
    const deck = buildWrappedStoryDeck(metrics, { locale: 'es-419' });
    const card15 = deck.cards.find((c) => c.cardId === 'richest_hotspot');

    expect(card15).toBeDefined();
    expect(card15?.spotlightPair).toBeDefined();

    // Check that top hotspot species have stickers resolved
    const speciesWithStickers = card15!.spotlightPair?.filter((node) => node.sticker?.matchLevel === 'species');
    expect(speciesWithStickers?.length).toBeGreaterThanOrEqual(1);

    const html = renderStoryCardBody(card15!);
    expect(html).toContain('data-die-cut="true"');
    expect(html).toContain('data-mirror-src');
  });

  it('prewarms story card assets without throwing for global Huashu stickers', async () => {
    const dataset = processCsvDataset(DEMO_TEST_CSV, 'demo.csv');
    const metrics = evaluateWrappedMetrics(dataset, 2025);
    const deck = buildWrappedStoryDeck(metrics, { locale: 'es-419' });
    const card9 = deck.cards.find((c) => c.cardId === 'ecological_insights')!;

    // Should complete cleanly without throwing
    await expect(prewarmStoryCardAssets(card9)).resolves.not.toThrow();
  });
});
