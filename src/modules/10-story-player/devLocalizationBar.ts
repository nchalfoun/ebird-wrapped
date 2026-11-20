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

const QA_BAR_MINIMIZED_KEY = 'ebird_qa_bar_minimized';
let inMemoryMinimized = false;

export function isDevToolbarMinimized(): boolean {
  try {
    const val = localStorage.getItem(QA_BAR_MINIMIZED_KEY);
    if (val !== null) {
      return val === 'true';
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return inMemoryMinimized;
}

export function setDevToolbarMinimized(minimized: boolean): void {
  inMemoryMinimized = minimized;
  try {
    localStorage.setItem(QA_BAR_MINIMIZED_KEY, minimized ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted contexts
  }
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
  const isMinimized = isDevToolbarMinimized();

  const bar = document.createElement('aside');
  bar.id = 'ebird-dev-qa-bar';
  bar.setAttribute('aria-label', 'Development QA Toolbar');

  if (isMinimized) {
    bar.className = 'fixed bottom-3 right-3 z-50 select-none';
    bar.innerHTML = `
      <button
        type="button"
        id="dev-btn-toggle-qa"
        class="group flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0D281F]/95 hover:bg-[#174B3A] border-2 border-[#E8B85B]/70 hover:border-[#E8B85B] text-[#E8B85B] font-extrabold text-[10px] tracking-wider uppercase shadow-2xl backdrop-blur-md cursor-pointer transition-all hover:scale-105 active:scale-95"
        title="${isEs ? 'Expandir barra QA' : 'Expand QA toolbar'}"
        aria-label="${isEs ? 'Expandir barra QA' : 'Expand QA toolbar'}"
        aria-expanded="false"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-[#E8B85B] group-hover:scale-125 transition-transform"></span>
        <span>QA DEV</span>
        <svg class="w-3.5 h-3.5 text-[#FDF5E8]/80 group-hover:text-white transition-transform group-hover:-translate-y-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>
    `;

    document.body.appendChild(bar);

    bar.querySelector('#dev-btn-toggle-qa')?.addEventListener('click', () => {
      setDevToolbarMinimized(false);
      renderDevLocalizationBar(options);
    });
    return;
  }

  bar.className =
    'fixed bottom-3 right-3 z-50 flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#0D281F]/95 border-2 border-[#E8B85B]/60 text-[#FDF5E8] shadow-2xl backdrop-blur-md text-[11px] font-sans select-none max-w-[calc(100vw-1.5rem)]';

  bar.innerHTML = `
    <!-- QA Badge (clickable to collapse) -->
    <button
      type="button"
      id="dev-badge-minimize"
      class="px-2 py-0.5 rounded-full bg-[#E8B85B] hover:bg-[#F2CD7E] text-[#174B3A] font-extrabold text-[10px] tracking-wider uppercase transition-colors cursor-pointer"
      title="${isEs ? 'Minimizar barra QA' : 'Minimize QA toolbar'}"
      aria-label="${isEs ? 'Minimizar barra QA' : 'Minimize QA toolbar'}"
    >
      QA DEV
    </button>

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

    <!-- Minimize Toggle Button -->
    <button
      type="button"
      id="dev-btn-toggle-qa"
      class="w-6 h-6 rounded-xl bg-[#174B3A] hover:bg-[#1D6147] border border-[#A9C86A]/25 text-[#FDF5E8]/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      title="${isEs ? 'Minimizar barra QA' : 'Minimize QA toolbar'}"
      aria-label="${isEs ? 'Minimizar barra QA' : 'Minimize QA toolbar'}"
      aria-expanded="true"
    >
      <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd" />
      </svg>
    </button>
  `;

  document.body.appendChild(bar);

  const handleMinimize = (): void => {
    setDevToolbarMinimized(true);
    renderDevLocalizationBar(options);
  };

  // Bind interactions
  bar.querySelector('#dev-btn-toggle-qa')?.addEventListener('click', handleMinimize);
  bar.querySelector('#dev-badge-minimize')?.addEventListener('click', handleMinimize);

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
