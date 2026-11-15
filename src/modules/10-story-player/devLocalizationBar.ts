/**
 * Development-Only QA Localization Toolbar
 *
 * Exclusively active during local development (`import.meta.env.DEV`).
 * Provides instant switching between English and Spanish (`es-419`),
 * direct navigation to the Card 20 Birding Personalities gallery,
 * and 1-click loading of synthetic demo birding data.
 *
 * Has ZERO impact on production bundles and production DOM.
 */

import { getUserPreferences, setUserPreferences } from '../../preferences';
import type { AppView } from './storyPlayer';

export interface DevToolbarOptions {
  readonly activeView: AppView;
  readonly hasActiveDeck: boolean;
  readonly onNavigateView: (view: AppView) => void;
  readonly onLoadDemoFile: (file: File) => void;
}

const DEMO_CSV_CONTENT = `Submission ID,Common Name,Scientific Name,Taxonomic Order,Count,State/Province,County,Location ID,Location,Latitude,Longitude,Date,Time,Protocol,Duration (Min),All Obs Reported,Distance Traveled (km),Area Covered (ha),Number of Observers,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers
S1001,Rufous Hornero,Furnarius rufus,14210,4,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2024-10-12,07:30 AM,eBird - Traveling Count,120,1,3.2,,2,,,Morning walk,612345678
S1001,Rufous-collared Sparrow,Zonotrichia capensis,31200,8,AR-C,Comuna 1,L9001,Reserva Ecológica Costanera Sur,-34.6083,-58.3516,2024-10-12,07:30 AM,eBird - Traveling Count,120,1,3.2,,2,,,Morning walk,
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

export function renderDevLocalizationBar(
  options: DevToolbarOptions
): void {
  if (!import.meta.env.DEV) {
    return;
  }

  if (
    typeof document === 'undefined' ||
    typeof document.getElementById !== 'function' ||
    typeof document.createElement !== 'function' ||
    !document.body ||
    typeof document.body.appendChild !== 'function'
  ) {
    return;
  }

  const existing = document.getElementById('ebird-dev-qa-bar');
  if (existing) {
    existing.remove();
  }

  const currentPrefs = getUserPreferences();
  const currentLocale = currentPrefs.interfaceLocale;
  const isEs = currentLocale === 'es-419';

  const bar = document.createElement('aside');
  bar.id = 'ebird-dev-qa-bar';
  bar.setAttribute('aria-label', 'Development QA Toolbar');
  bar.className =
    'fixed bottom-3 right-3 z-50 flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#0D281F]/95 border-2 border-[#E8B85B]/60 text-[#FDF5E8] shadow-2xl backdrop-blur-md text-[11px] font-sans select-none';

  bar.innerHTML = `
    <!-- QA Badge -->
    <span class="px-2 py-0.5 rounded-full bg-[#E8B85B] text-[#174B3A] font-extrabold text-[10px] tracking-wider uppercase">
      QA DEV
    </span>

    <!-- Language Selector Pill -->
    <div class="inline-flex items-center rounded-xl bg-[#174B3A] p-0.5 border border-[#A9C86A]/20" role="group" aria-label="Language Selector">
      <button
        type="button"
        id="dev-btn-lang-en"
        class="px-2.5 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
          !isEs
            ? 'bg-[#E8B85B] text-[#174B3A] shadow-xs'
            : 'text-[#FDF5E8]/80 hover:text-white'
        }"
        aria-pressed="${!isEs ? 'true' : 'false'}"
        title="Switch interface language to English"
      >
        EN
      </button>
      <button
        type="button"
        id="dev-btn-lang-es"
        class="px-2.5 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
          isEs
            ? 'bg-[#E8B85B] text-[#174B3A] shadow-xs'
            : 'text-[#FDF5E8]/80 hover:text-white'
        }"
        aria-pressed="${isEs ? 'true' : 'false'}"
        title="Cambiar idioma de la interfaz a Español"
      >
        ES
      </button>
    </div>

    <!-- Quick Navigation: Card 20 Preview -->
    <button
      type="button"
      id="dev-btn-preview-personalities"
      class="px-2.5 py-1 rounded-xl bg-[#174B3A] hover:bg-[#1D6147] border border-[#A9C86A]/25 text-[#FDF5E8] font-bold text-xs transition-colors cursor-pointer ${
        options.activeView === 'preview-personalities' ? 'ring-2 ring-[#E8B85B]' : ''
      }"
      title="${isEs ? 'Previsualizar las 6 Birding Personalities' : 'Preview all 6 Birding Personalities'}"
    >
      ${isEs ? 'Personalidades (Card 20)' : 'Personalities (Card 20)'}
    </button>

    <!-- Quick Data: Load Demo Dataset -->
    <button
      type="button"
      id="dev-btn-load-demo"
      class="px-2.5 py-1 rounded-xl bg-[#174B3A] hover:bg-[#1D6147] border border-[#A9C86A]/25 text-[#FDF5E8] font-bold text-xs transition-colors cursor-pointer"
      title="${isEs ? 'Cargar dataset sintético para recorrer las cards' : 'Load synthetic dataset to explore story cards'}"
    >
      ${isEs ? 'Cargar Demo' : 'Load Demo'}
    </button>

    <!-- Navigation Home / Stories -->
    ${
      options.activeView !== 'landing'
        ? `
      <button
        type="button"
        id="dev-btn-go-home"
        class="px-2 py-1 rounded-xl bg-[#FDF5E8]/10 hover:bg-[#FDF5E8]/20 border border-[#FDF5E8]/25 text-[#FDF5E8] font-semibold text-xs transition-colors cursor-pointer"
        title="${isEs ? 'Volver al Inicio' : 'Return to Home'}"
      >
        ${isEs ? 'Inicio' : 'Home'}
      </button>
    `
        : options.hasActiveDeck
          ? `
      <button
        type="button"
        id="dev-btn-go-stories"
        class="px-2 py-1 rounded-xl bg-[#FDF5E8]/10 hover:bg-[#FDF5E8]/20 border border-[#FDF5E8]/25 text-[#FDF5E8] font-semibold text-xs transition-colors cursor-pointer"
        title="${isEs ? 'Ver Historias' : 'View Stories'}"
      >
        ${isEs ? 'Historias' : 'Stories'}
      </button>
    `
          : ''
    }
  `;

  document.body.appendChild(bar);

  // Bind interactions
  bar.querySelector('#dev-btn-lang-en')?.addEventListener('click', () => {
    setUserPreferences({ interfaceLocale: 'en' });
  });

  bar.querySelector('#dev-btn-lang-es')?.addEventListener('click', () => {
    setUserPreferences({ interfaceLocale: 'es-419' });
  });

  bar.querySelector('#dev-btn-preview-personalities')?.addEventListener('click', () => {
    options.onNavigateView('preview-personalities');
  });

  bar.querySelector('#dev-btn-load-demo')?.addEventListener('click', () => {
    const blob = new Blob([DEMO_CSV_CONTENT], { type: 'text/csv' });
    const file = new File([blob], 'demo-ebird-export.csv', { type: 'text/csv' });
    options.onLoadDemoFile(file);
  });

  bar.querySelector('#dev-btn-go-home')?.addEventListener('click', () => {
    options.onNavigateView('landing');
  });

  bar.querySelector('#dev-btn-go-stories')?.addEventListener('click', () => {
    options.onNavigateView('story');
  });
}
