/**
 * Script to generate public/demo_ebird_data.csv
 *
 * Simulates a realistic active birder based in Colombia with:
 * - Regular outings in Bogotá (Quebrada La Vieja [no hotspot ID], Humedal Córdoba, Chingaza, La Florida, El Tablazo)
 * - Escapes to Jardín (Antioquia)
 * - Intense 6-day Costa Rica trip in March (Monteverde, La Selva, Sarapiquí)
 * - Exact official eBird CSV headers, date (YYYY-MM-DD), time (HH:MM), and Clements taxonomic orders
 */

import fs from 'fs';

const taxSource = JSON.parse(
  fs.readFileSync('data/sources/ebird-taxonomy-v2026-en.json', 'utf8')
);

// Map of scientific name to { sciName, comName, taxonOrder }
const taxMap = new Map();
for (const t of taxSource) {
  if (t.category === 'species') {
    taxMap.set(t.sciName.toLowerCase(), {
      sciName: t.sciName,
      comName: t.comName,
      taxonOrder: t.taxonOrder
    });
  }
}

function getTax(sciName) {
  const hit = taxMap.get(sciName.toLowerCase());
  if (!hit) {
    throw new Error(`Species not found in taxonomy: ${sciName}`);
  }
  return hit;
}

const checklists = [];
let subIdCounter = 1001;

function addChecklist({
  date,
  time,
  locName,
  locId = '',
  state,
  county,
  lat,
  lon,
  protocol = 'eBird - Traveling Count',
  dur = 60,
  dist = 1.8,
  obsCount = 1,
  comments = '',
  speciesList
}) {
  const subId = `S${subIdCounter++}`;
  const rows = [];
  for (const item of speciesList) {
    const spName = typeof item === 'string' ? item : item.sp;
    const count = typeof item === 'object' && item.count !== undefined ? item.count : 2;
    const tax = getTax(spName);
    rows.push({
      subId,
      comName: tax.comName,
      sciName: tax.sciName,
      taxonOrder: tax.taxonOrder,
      count,
      state,
      county,
      locId,
      locName,
      lat,
      lon,
      date,
      time,
      protocol,
      dur,
      allObs: 1,
      dist: protocol.includes('Traveling') ? dist : '',
      area: '',
      obsCount,
      breeding: '',
      obsDetails: '',
      chkComments: comments,
      mlCatalog: ''
    });
  }
  checklists.push(rows);
}

// =============================================================
// BASELINE YEAR 2025 (6 checklists in Nov-Dec to establish baseline)
// =============================================================
addChecklist({
  date: '2025-11-03',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 75,
  dist: 2.1,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Myioborus ornatus', count: 3 },
    { sp: 'Elaenia frantzii', count: 2 },
    { sp: 'Mecocerculus leucophrys', count: 1 }
  ]
});

addChecklist({
  date: '2025-11-17',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 90,
  dist: 2.5,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 2 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Phimosus infuscatus', count: 3 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 }
  ]
});

addChecklist({
  date: '2025-11-24',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Penelope montagnii', count: 2 }
  ]
});

addChecklist({
  date: '2025-12-08',
  time: '07:15',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 80,
  dist: 2.2,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 },
    { sp: 'Atlapetes semirufus', count: 2 },
    { sp: 'Metallura tyrianthina', count: 3 }
  ]
});

addChecklist({
  date: '2025-12-15',
  time: '06:45',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 75,
  dist: 2.0,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Oxyura jamaicensis', count: 2 },
    { sp: 'Egretta caerulea', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 },
    { sp: 'Chrysomus icterocephalus', count: 2 }
  ]
});

addChecklist({
  date: '2025-12-28',
  time: '07:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.5,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Grallaria rufula', count: 1 }
  ]
});

// =============================================================
// TARGET YEAR 2026 (58 Checklists spread across Jan - Dec)
// =============================================================

// JANUARY 2026 (4 checklists in Bogotá)
addChecklist({
  date: '2026-01-05',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 70,
  dist: 2.0,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 },
    { sp: 'Eriocnemis cupreoventris', count: 1 },
    { sp: 'Lesbia victoriae', count: 2 },
    { sp: 'Scytalopus griseicollis', count: 1 },
    { sp: 'Conirostrum rufum', count: 2 },
    { sp: 'Thlypopsis superciliaris', count: 2 }
  ]
});

addChecklist({
  date: '2026-01-12',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 85,
  dist: 2.4,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 3 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Butorides striata', count: 2 },
    { sp: 'Nycticorax nycticorax', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 2 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 },
    { sp: 'Rallus semiplumbeus', count: 1 },
    { sp: 'Spatula discors', count: 2 },
    { sp: 'Chrysomus icterocephalus', count: 2 },
    { sp: 'Phimosus infuscatus', count: 3 }
  ]
});

addChecklist({
  date: '2026-01-19',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Atlapetes semirufus', count: 2 },
    { sp: 'Penelope montagnii', count: 3 },
    { sp: 'Dubusia taeniata', count: 2 },
    { sp: 'Buthraupis montana', count: 2 }
  ]
});

addChecklist({
  date: '2026-01-26',
  time: '07:15',
  locName: 'Parque Ecológico La Florida, Funza',
  locId: 'L3120199',
  state: 'CO-CUN',
  county: 'Funza',
  lat: '4.7312',
  lon: '-74.1489',
  dur: 90,
  dist: 2.8,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Phimosus infuscatus', count: 3 },
    { sp: 'Oxyura jamaicensis', count: 2 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Jacana jacana', count: 4 },
    { sp: 'Ardea ibis', count: 15 },
    { sp: 'Cistothorus apolinari', count: 2 },
    { sp: 'Colaptes rivolii', count: 1 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Anas andium', count: 4 }
  ]
});

// FEBRUARY 2026 (4 checklists: Chingaza excursion + Quebrada La Vieja + Humedal Córdoba)
addChecklist({
  date: '2026-02-08',
  time: '06:15',
  locName: 'PNN Chingaza--Sector Monterredondo',
  locId: 'L3249015',
  state: 'CO-CUN',
  county: 'La Calera',
  lat: '4.6125',
  lon: '-73.7420',
  dur: 180,
  dist: 4.5,
  speciesList: [
    { sp: 'Oxypogon guerinii', count: 3 },
    { sp: 'Chalcostigma heteropogon', count: 2 },
    { sp: 'Cinclodes excelsior', count: 4 },
    { sp: 'Asthenes flammulata', count: 3 },
    { sp: 'Geranoaetus polyosoma', count: 2 },
    { sp: 'Eriocnemis cupreoventris', count: 3 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Diglossa humeralis', count: 4 },
    { sp: 'Geospizopsis unicolor', count: 2 },
    { sp: 'Ochthoeca fumicolor', count: 2 },
    { sp: 'Grallaria rufula', count: 2 },
    { sp: 'Buteo platypterus', count: 1 },
    { sp: 'Aglaeactis cupripennis', count: 2 },
    { sp: 'Catamenia inornata', count: 3 }
  ]
});

addChecklist({
  date: '2026-02-15',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 65,
  dist: 1.9,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 3 },
    { sp: 'Metallura tyrianthina', count: 2 },
    { sp: 'Conirostrum rufum', count: 2 },
    { sp: 'Chaetocercus mulsant', count: 1 }
  ]
});

addChecklist({
  date: '2026-02-22',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 75,
  dist: 2.1,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Egretta caerulea', count: 2 },
    { sp: 'Nycticorax nycticorax', count: 3 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 1 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Spatula discors', count: 2 },
    { sp: 'Coragyps atratus', count: 5 }
  ]
});

addChecklist({
  date: '2026-02-28',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.7,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Grallaria rufula', count: 1 },
    { sp: 'Lafresnaya lafresnayi', count: 1 }
  ]
});

// =============================================================
// MARCH 2026 — INTENSE 6-DAY COSTA RICA EXPEDITION (March 10-15)
// 12 Checklists in 6 Days: Monteverde, La Selva, and Sarapiquí
// Huge spike in species/hour (efficiency) and lifers!
// Plus 1 local outing before departure and 1 after return.
// =============================================================

addChecklist({
  date: '2026-03-02',
  time: '07:00',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 50,
  dist: 1.5,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 }
  ]
});

// Day 1: Costa Rica — Monteverde Cloud Forest Arrival & Trails
addChecklist({
  date: '2026-03-10',
  time: '06:30',
  locName: 'Reserva Biológica Bosque Nuboso Monteverde',
  locId: 'L1234501',
  state: 'CR-P',
  county: 'Puntarenas',
  lat: '10.3012',
  lon: '-84.7934',
  dur: 150,
  dist: 3.2,
  obsCount: 2,
  comments: 'Costa Rica Expedition Day 1. Monteverde cloud forest early morning trail.',
  speciesList: [
    { sp: 'Pharomachrus mocinno', count: 2 }, // LIFER! Resplendent Quetzal
    { sp: 'Phaethornis guy', count: 4 },
    { sp: 'Campylopterus hemileucurus', count: 3 },
    { sp: 'Lampornis calolaemus', count: 5 },
    { sp: 'Chlorophonia callophrys', count: 4 },
    { sp: 'Myadestes melanops', count: 3 },
    { sp: 'Trogon collaris', count: 2 },
    { sp: 'Momotus lessonii', count: 2 },
    { sp: 'Aulacorhynchus prasinus', count: 3 },
    { sp: 'Myioborus miniatus', count: 4 },
    { sp: 'Basileuterus tristriatus', count: 3 },
    { sp: 'Henicorhina leucophrys', count: 2 },
    { sp: 'Turdus plebejus', count: 4 },
    { sp: 'Tangara icterocephala', count: 6 },
    { sp: 'Tangara dowii', count: 3 }
  ]
});

addChecklist({
  date: '2026-03-10',
  time: '14:30',
  locName: 'Reserva Biológica Bosque Nuboso Monteverde',
  locId: 'L1234501',
  state: 'CR-P',
  county: 'Puntarenas',
  lat: '10.3012',
  lon: '-84.7934',
  dur: 110,
  dist: 2.0,
  obsCount: 2,
  speciesList: [
    { sp: 'Pharomachrus mocinno', count: 1 },
    { sp: 'Selasphorus scintilla', count: 2 },
    { sp: 'Archilochus colubris', count: 3 },
    { sp: 'Catharus frantzii', count: 2 },
    { sp: 'Arremon brunneinucha', count: 2 },
    { sp: 'Empidonax flavescens', count: 3 },
    { sp: 'Piranga leucoptera', count: 2 },
    { sp: 'Elanoides forficatus', count: 4 },
    { sp: 'Eupherusa eximia', count: 2 }
  ]
});

// Day 2: Monteverde Canopies & Hummingbird Gallery
addChecklist({
  date: '2026-03-11',
  time: '06:15',
  locName: 'Reserva Biológica Bosque Nuboso Monteverde',
  locId: 'L1234501',
  state: 'CR-P',
  county: 'Puntarenas',
  lat: '10.3012',
  lon: '-84.7934',
  dur: 160,
  dist: 3.5,
  obsCount: 2,
  speciesList: [
    { sp: 'Pharomachrus mocinno', count: 3 },
    { sp: 'Phaethornis guy', count: 5 },
    { sp: 'Campylopterus hemileucurus', count: 4 },
    { sp: 'Lampornis calolaemus', count: 6 },
    { sp: 'Selasphorus scintilla', count: 3 },
    { sp: 'Archilochus colubris', count: 2 },
    { sp: 'Spizaetus ornatus', count: 1 },
    { sp: 'Trogon collaris', count: 2 },
    { sp: 'Aulacorhynchus prasinus', count: 4 },
    { sp: 'Chlorophonia callophrys', count: 3 },
    { sp: 'Myadestes melanops', count: 4 },
    { sp: 'Tangara icterocephala', count: 5 },
    { sp: 'Tangara dowii', count: 2 },
    { sp: 'Myioborus miniatus', count: 3 },
    { sp: 'Cyanolyca cucullata', count: 2 },
    { sp: 'Pteroglossus frantzii', count: 2 }
  ]
});

addChecklist({
  date: '2026-03-11',
  time: '15:00',
  locName: 'Reserva Biológica Bosque Nuboso Monteverde',
  locId: 'L1234501',
  state: 'CR-P',
  county: 'Puntarenas',
  lat: '10.3012',
  lon: '-84.7934',
  dur: 90,
  dist: 1.8,
  obsCount: 2,
  speciesList: [
    { sp: 'Catharus frantzii', count: 3 },
    { sp: 'Arremon brunneinucha', count: 4 },
    { sp: 'Empidonax flavescens', count: 2 },
    { sp: 'Henicorhina leucophrys', count: 2 },
    { sp: 'Momotus lessonii', count: 1 },
    { sp: 'Turdus plebejus', count: 3 },
    { sp: 'Piranga leucoptera', count: 3 },
    { sp: 'Euphonia anneae', count: 2 }
  ]
});

// Day 3: Travel to Caribbean Lowlands — La Selva Biological Station
addChecklist({
  date: '2026-03-12',
  time: '06:00',
  locName: 'Estación Biológica La Selva, Sarapiquí',
  locId: 'L1234502',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4284',
  lon: '-84.0042',
  dur: 180,
  dist: 4.2,
  obsCount: 2,
  comments: 'La Selva Biological Station — High biodiversity morning count.',
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 4 }, // Keel-billed Toucan
    { sp: 'Ramphastos ambiguus', count: 3 },
    { sp: 'Florisuga mellivora', count: 6 },
    { sp: 'Cyanerpes cyaneus', count: 5 },
    { sp: 'Tangara gyrola', count: 4 },
    { sp: 'Thraupis episcopus', count: 2 },
    { sp: 'Ramphocelus passerinii', count: 12 },
    { sp: 'Dacnis cayana', count: 4 },
    { sp: 'Euphonia gouldi', count: 3 },
    { sp: 'Pteroglossus torquatus', count: 5 },
    { sp: 'Celeus castaneus', count: 2 },
    { sp: 'Dryocopus lineatus', count: 2 },
    { sp: 'Amazona autumnalis', count: 8 },
    { sp: 'Ara ambiguus', count: 2 }, // Great Green Macaw!
    { sp: 'Trogon massena', count: 2 },
    { sp: 'Electron platyrhynchum', count: 2 },
    { sp: 'Monasa morphoeus', count: 3 },
    { sp: 'Thamnophilus atrinucha', count: 4 },
    { sp: 'Pitangus sulphuratus', count: 5 },
    { sp: 'Megarynchus pitangua', count: 3 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Psarocolius montezuma', count: 2 },
    { sp: 'Manacus candei', count: 3 },
    { sp: 'Thalurania colombica', count: 4 },
    { sp: 'Ceratopipra mentalis', count: 3 },
    { sp: 'Baryphthengus martii', count: 2 }
  ]
});

addChecklist({
  date: '2026-03-12',
  time: '15:15',
  locName: 'Estación Biológica La Selva, Sarapiquí',
  locId: 'L1234502',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4284',
  lon: '-84.0042',
  dur: 100,
  dist: 2.5,
  obsCount: 2,
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 2 },
    { sp: 'Florisuga mellivora', count: 4 },
    { sp: 'Cyanerpes cyaneus', count: 3 },
    { sp: 'Platyrinchus coronatus', count: 1 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Progne chalybea', count: 8 },
    { sp: 'Cantorchilus nigricapillus', count: 2 },
    { sp: 'Hylocichla mustelina', count: 2 },
    { sp: 'Parkesia motacilla', count: 1 },
    { sp: 'Setophaga ruticilla', count: 3 },
    { sp: 'Saltator maximus', count: 4 },
    { sp: 'Attila spadiceus', count: 2 }
  ]
});

// Day 4: La Selva — Peak Biodiversity Day (Big Day in Species!)
addChecklist({
  date: '2026-03-13',
  time: '05:45',
  locName: 'Estación Biológica La Selva, Sarapiquí',
  locId: 'L1234502',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4284',
  lon: '-84.0042',
  dur: 210,
  dist: 5.0,
  obsCount: 2,
  comments: 'Full morning trail loop across primary and secondary wet tropical forest.',
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 6 },
    { sp: 'Ramphastos ambiguus', count: 4 },
    { sp: 'Florisuga mellivora', count: 8 },
    { sp: 'Phaethornis superciliosus', count: 3 },
    { sp: 'Chalybura urochrysia', count: 2 },
    { sp: 'Thalurania colombica', count: 5 },
    { sp: 'Cyanerpes cyaneus', count: 6 },
    { sp: 'Cyanerpes lucidus', count: 2 },
    { sp: 'Chlorophanes spiza', count: 4 },
    { sp: 'Tangara gyrola', count: 5 },
    { sp: 'Thraupis episcopus', count: 2 },
    { sp: 'Ramphocelus passerinii', count: 16 },
    { sp: 'Dacnis cayana', count: 5 },
    { sp: 'Euphonia gouldi', count: 4 },
    { sp: 'Pteroglossus torquatus', count: 6 },
    { sp: 'Celeus castaneus', count: 3 },
    { sp: 'Dryocopus lineatus', count: 2 },
    { sp: 'Amazona autumnalis', count: 12 },
    { sp: 'Psittacara finschi', count: 8 },
    { sp: 'Ara ambiguus', count: 3 },
    { sp: 'Buteo platypterus', count: 2 },
    { sp: 'Harpagus bidentatus', count: 1 },
    { sp: 'Trogon massena', count: 3 },
    { sp: 'Trogon caligatus', count: 2 },
    { sp: 'Electron platyrhynchum', count: 2 },
    { sp: 'Monasa morphoeus', count: 4 },
    { sp: 'Thamnophilus atrinucha', count: 5 },
    { sp: 'Platyrinchus coronatus', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pitangus sulphuratus', count: 6 },
    { sp: 'Megarynchus pitangua', count: 4 },
    { sp: 'Myiozetetes granadensis', count: 4 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Progne chalybea', count: 12 },
    { sp: 'Cantorchilus nigricapillus', count: 3 },
    { sp: 'Ramphocaenus melanurus', count: 2 },
    { sp: 'Turdus grayi', count: 6 },
    { sp: 'Arremonops conirostris', count: 4 },
    { sp: 'Psarocolius montezuma', count: 2 },
    { sp: 'Amblycercus holosericeus', count: 3 },
    { sp: 'Caryothraustes poliogaster', count: 6 },
    { sp: 'Manacus candei', count: 4 },
    { sp: 'Ceratopipra mentalis', count: 3 },
    { sp: 'Phaenostictus mcleannani', count: 2 },
    { sp: 'Gymnopithys bicolor', count: 2 },
    { sp: 'Formicarius analis', count: 1 },
    { sp: 'Glyphorynchus spirurus', count: 2 }
  ]
});

addChecklist({
  date: '2026-03-13',
  time: '15:30',
  locName: 'Estación Biológica La Selva, Sarapiquí',
  locId: 'L1234502',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4284',
  lon: '-84.0042',
  dur: 90,
  dist: 2.1,
  obsCount: 2,
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 3 },
    { sp: 'Pteroglossus torquatus', count: 4 },
    { sp: 'Florisuga mellivora', count: 5 },
    { sp: 'Cyanerpes cyaneus', count: 4 },
    { sp: 'Hylocichla mustelina', count: 1 },
    { sp: 'Setophaga ruticilla', count: 2 },
    { sp: 'Parkesia motacilla', count: 1 },
    { sp: 'Saltator maximus', count: 3 },
    { sp: 'Psarocolius montezuma', count: 2 },
    { sp: 'Campephilus guatemalensis', count: 1 }
  ]
});

addChecklist({
  date: '2026-03-13',
  time: '20:15', // Nocturnal count for night owl metric!
  locName: 'Estación Biológica La Selva, Sarapiquí',
  locId: 'L1234502',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4284',
  lon: '-84.0042',
  protocol: 'eBird - Stationary Count',
  dur: 45,
  dist: '',
  obsCount: 2,
  speciesList: [
    { sp: 'Nycticorax nycticorax', count: 2 },
    { sp: 'Electron platyrhynchum', count: 1 }
  ]
});

// Day 5: Sarapiquí — Selva Verde Lodge & River
addChecklist({
  date: '2026-03-14',
  time: '06:15',
  locName: 'Sarapiquí--Selva Verde Lodge & Reserve',
  locId: 'L1234503',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4533',
  lon: '-84.0589',
  dur: 150,
  dist: 3.0,
  obsCount: 2,
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 4 },
    { sp: 'Ramphastos ambiguus', count: 2 },
    { sp: 'Florisuga mellivora', count: 7 },
    { sp: 'Thalurania colombica', count: 3 },
    { sp: 'Cyanerpes cyaneus', count: 5 },
    { sp: 'Tangara gyrola', count: 3 },
    { sp: 'Thraupis episcopus', count: 2 },
    { sp: 'Ramphocelus passerinii', count: 10 },
    { sp: 'Dacnis cayana', count: 3 },
    { sp: 'Pteroglossus torquatus', count: 4 },
    { sp: 'Dryocopus lineatus', count: 1 },
    { sp: 'Amazona autumnalis', count: 6 },
    { sp: 'Trogon massena', count: 2 },
    { sp: 'Pitangus sulphuratus', count: 4 },
    { sp: 'Megarynchus pitangua', count: 3 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Turdus grayi', count: 4 },
    { sp: 'Psarocolius montezuma', count: 2 },
    { sp: 'Corapipo altera', count: 2 },
    { sp: 'Selenidera spectabilis', count: 2 }
  ]
});

addChecklist({
  date: '2026-03-14',
  time: '14:45',
  locName: 'Sarapiquí--Selva Verde Lodge & Reserve',
  locId: 'L1234503',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4533',
  lon: '-84.0589',
  dur: 85,
  dist: 1.8,
  obsCount: 2,
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 2 },
    { sp: 'Florisuga mellivora', count: 4 },
    { sp: 'Monasa morphoeus', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Cantorchilus nigricapillus', count: 2 },
    { sp: 'Saltator maximus', count: 3 },
    { sp: 'Rhynchocyclus brevirostris', count: 1 }
  ]
});

// Day 6: Final Costa Rica morning before departure
addChecklist({
  date: '2026-03-15',
  time: '06:00',
  locName: 'Sarapiquí--Selva Verde Lodge & Reserve',
  locId: 'L1234503',
  state: 'CR-H',
  county: 'Sarapiquí',
  lat: '10.4533',
  lon: '-84.0589',
  dur: 110,
  dist: 2.2,
  obsCount: 2,
  speciesList: [
    { sp: 'Ramphastos sulfuratus', count: 3 },
    { sp: 'Florisuga mellivora', count: 5 },
    { sp: 'Cyanerpes cyaneus', count: 4 },
    { sp: 'Chlorophanes spiza', count: 2 },
    { sp: 'Tangara gyrola', count: 4 },
    { sp: 'Thraupis episcopus', count: 2 },
    { sp: 'Ramphocelus passerinii', count: 8 },
    { sp: 'Ara ambiguus', count: 2 },
    { sp: 'Pitangus sulphuratus', count: 3 },
    { sp: 'Psarocolius montezuma', count: 2 },
    { sp: 'Euphonia minuta', count: 2 }
  ]
});

// Return to Bogotá (end of March)
addChecklist({
  date: '2026-03-23',
  time: '07:15',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 65,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 3 }
  ]
});

// APRIL 2026 (4 checklists: Quebrada La Vieja, Humedal Córdoba, La Florida)
addChecklist({
  date: '2026-04-06',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Atlapetes semirufus', count: 2 },
    { sp: 'Grallaria rufula', count: 1 },
    { sp: 'Diglossa albilatera', count: 2 }
  ]
});

addChecklist({
  date: '2026-04-13',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 80,
  dist: 2.2,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 2 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Nycticorax nycticorax', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 2 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 },
    { sp: 'Chloroceryle americana', count: 1 }
  ]
});

addChecklist({
  date: '2026-04-20',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 70,
  dist: 2.0,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Mecocerculus leucophrys', count: 2 },
    { sp: 'Ramphomicron microrhynchum', count: 1 }
  ]
});

addChecklist({
  date: '2026-04-27',
  time: '07:30',
  locName: 'Parque Ecológico La Florida, Funza',
  locId: 'L3120199',
  state: 'CO-CUN',
  county: 'Funza',
  lat: '4.7312',
  lon: '-74.1489',
  dur: 90,
  dist: 2.6,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Phimosus infuscatus', count: 3 },
    { sp: 'Oxyura jamaicensis', count: 2 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Jacana jacana', count: 3 },
    { sp: 'Chrysomus icterocephalus', count: 2 },
    { sp: 'Elanus leucurus', count: 1 }
  ]
});

// MAY 2026 — JARDÍN (ANTIOQUIA) TRIP (May 16-18) + Quebrada La Vieja
addChecklist({
  date: '2026-05-04',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 }
  ]
});

addChecklist({
  date: '2026-05-16',
  time: '06:30',
  locName: 'Jardín--Reserva Natural Cueva de los Guácharos y Gallito de Roca',
  locId: 'L2890123',
  state: 'CO-ANT',
  county: 'Jardín',
  lat: '5.5982',
  lon: '-75.8193',
  dur: 150,
  dist: 3.2,
  obsCount: 2,
  comments: 'Andean Cock-of-the-rock lek observation. Incredible display!',
  speciesList: [
    { sp: 'Rupicola peruvianus', count: 2 }, // Andean Cock-of-the-rock lek!
    { sp: 'Momotus aequatorialis', count: 2 },
    { sp: 'Tangara arthus', count: 2 },
    { sp: 'Tangara gyrola', count: 3 },
    { sp: 'Thraupis episcopus', count: 2 },
    { sp: 'Ramphocelus dimidiatus', count: 4 },
    { sp: 'Chlorostilbon mellisugus', count: 3 },
    { sp: 'Melanerpes rubricapillus', count: 2 },
    { sp: 'Pitangus sulphuratus', count: 4 },
    { sp: 'Ramphastos ambiguus', count: 2 },
    { sp: 'Aulacorhynchus prasinus', count: 3 },
    { sp: 'Boissonneaua flavescens', count: 4 },
    { sp: 'Heliodoxa rubinoides', count: 3 },
    { sp: 'Ocreatus underwoodii', count: 2 },
    { sp: 'Pipreola riefferii', count: 2 },
    { sp: 'Pyrrhomyias cinnamomeus', count: 2 }
  ]
});

addChecklist({
  date: '2026-05-17',
  time: '06:15',
  locName: 'Jardín--Reserva Natural Cueva de los Guácharos y Gallito de Roca',
  locId: 'L2890123',
  state: 'CO-ANT',
  county: 'Jardín',
  lat: '5.5982',
  lon: '-75.8193',
  dur: 180,
  dist: 4.0,
  obsCount: 2,
  speciesList: [
    { sp: 'Rupicola peruvianus', count: 2 },
    { sp: 'Semnornis ramphastinus', count: 2 },
    { sp: 'Andigena nigrirostris', count: 2 },
    { sp: 'Pyroderus scutatus', count: 2 },
    { sp: 'Chlorochrysa nitidissima', count: 3 }, // Multicolored Tanager!
    { sp: 'Tangara labradorides', count: 4 },
    { sp: 'Tangara arthus', count: 2 },
    { sp: 'Euphonia laniirostris', count: 4 },
    { sp: 'Chlorophanes spiza', count: 3 },
    { sp: 'Coeligena torquata', count: 2 },
    { sp: 'Bangsia melanochlamys', count: 2 },
    { sp: 'Driophlox cristata', count: 3 },
    { sp: 'Adelomyia melanogenys', count: 2 },
    { sp: 'Momotus aequatorialis', count: 2 },
    { sp: 'Ampelion rubrocristatus', count: 2 },
    { sp: 'Pachyramphus versicolor', count: 1 },
    { sp: 'Zimmerius chrysops', count: 2 }
  ]
});

addChecklist({
  date: '2026-05-18',
  time: '07:00',
  locName: 'Jardín--Reserva Natural Cueva de los Guácharos y Gallito de Roca',
  locId: 'L2890123',
  state: 'CO-ANT',
  county: 'Jardín',
  lat: '5.5982',
  lon: '-75.8193',
  dur: 110,
  dist: 2.5,
  obsCount: 2,
  speciesList: [
    { sp: 'Rupicola peruvianus', count: 2 },
    { sp: 'Tangara arthus', count: 2 },
    { sp: 'Ramphocelus dimidiatus', count: 5 },
    { sp: 'Chlorostilbon mellisugus', count: 2 },
    { sp: 'Pitangus sulphuratus', count: 3 },
    { sp: 'Melanerpes rubricapillus', count: 3 },
    { sp: 'Boissonneaua flavescens', count: 2 },
    { sp: 'Tityra semifasciata', count: 2 },
    { sp: 'Mionectes oleagineus', count: 1 }
  ]
});

addChecklist({
  date: '2026-05-25',
  time: '07:15',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 65,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 },
    { sp: 'Pygochelidon cyanoleuca', count: 6 }
  ]
});

// JUNE 2026 (4 checklists: Quebrada La Vieja, Humedal Córdoba, Subachoque El Tablazo)
addChecklist({
  date: '2026-06-08',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Penelope montagnii', count: 2 }
  ]
});

addChecklist({
  date: '2026-06-15',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 80,
  dist: 2.2,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Butorides striata', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 },
    { sp: 'Vanellus chilensis', count: 2 }
  ]
});

addChecklist({
  date: '2026-06-22',
  time: '06:45',
  locName: 'Subachoque--Sendero El Tablazo',
  locId: 'L3456789',
  state: 'CO-CUN',
  county: 'Subachoque',
  lat: '4.9521',
  lon: '-74.1982',
  dur: 130,
  dist: 3.4,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Lesbia victoriae', count: 3 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Diglossa sittoides', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 3 },
    { sp: 'Atlapetes pallidinucha', count: 2 },
    { sp: 'Falco sparverius', count: 1 },
    { sp: 'Cinnycerthia unirufa', count: 2 }
  ]
});

addChecklist({
  date: '2026-06-29',
  time: '07:15',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 55,
  dist: 1.6,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Atlapetes semirufus', count: 2 }
  ]
});

// JULY 2026 (4 checklists: Chingaza + Quebrada La Vieja + Humedal Córdoba + La Florida)
addChecklist({
  date: '2026-07-06',
  time: '06:15',
  locName: 'PNN Chingaza--Sector Monterredondo',
  locId: 'L3249015',
  state: 'CO-CUN',
  county: 'La Calera',
  lat: '4.6125',
  lon: '-73.7420',
  dur: 160,
  dist: 4.0,
  speciesList: [
    { sp: 'Oxypogon guerinii', count: 4 },
    { sp: 'Chalcostigma heteropogon', count: 3 },
    { sp: 'Cinclodes excelsior', count: 3 },
    { sp: 'Asthenes flammulata', count: 2 },
    { sp: 'Geranoaetus polyosoma', count: 1 },
    { sp: 'Eriocnemis cupreoventris', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Diglossa humeralis', count: 3 },
    { sp: 'Geospizopsis unicolor', count: 2 },
    { sp: 'Ochthoeca fumicolor', count: 2 },
    { sp: 'Coeligena helianthea', count: 1 }
  ]
});

addChecklist({
  date: '2026-07-13',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 }
  ]
});

addChecklist({
  date: '2026-07-20',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 75,
  dist: 2.0,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 2 },
    { sp: 'Egretta caerulea', count: 1 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 2 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 }
  ]
});

addChecklist({
  date: '2026-07-27',
  time: '07:30',
  locName: 'Parque Ecológico La Florida, Funza',
  locId: 'L3120199',
  state: 'CO-CUN',
  county: 'Funza',
  lat: '4.7312',
  lon: '-74.1489',
  dur: 85,
  dist: 2.5,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Phimosus infuscatus', count: 3 },
    { sp: 'Oxyura jamaicensis', count: 2 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Jacana jacana', count: 3 }
  ]
});

// AUGUST 2026 — GALÁPAGOS ISLANDS (ECUADOR) EXPEDITION + BOGOTÁ
addChecklist({
  date: '2026-08-02',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 65,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 1 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 1 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Atlapetes semirufus', count: 1 },
    { sp: 'Troglodytes aedon', count: 1 }
  ]
});

// =============================================================
// GALÁPAGOS ISLANDS, ECUADOR (August 14-17, 2026)
// 4 Checklists across Santa Cruz & San Cristóbal
// Endemic and signature Galápagos avifauna
// =============================================================

// Day 1: Santa Cruz — Charles Darwin Research Station, Puerto Ayora
addChecklist({
  date: '2026-08-14',
  time: '07:30',
  locName: 'Puerto Ayora - Estación Científica Charles Darwin, Santa Cruz',
  locId: 'L1082531',
  state: 'EC-W',
  county: 'Santa Cruz',
  lat: '-0.7428',
  lon: '-90.3040',
  dur: 90,
  dist: 2.2,
  speciesList: [
    { sp: 'Geospiza fuliginosa', count: 3 },
    { sp: 'Geospiza fortis', count: 2 },
    { sp: 'Geospiza scandens', count: 2 },
    { sp: 'Zenaida galapagoensis', count: 2 },
    { sp: 'Mimus parvulus', count: 2 },
    { sp: 'Myiarchus magnirostris', count: 1 },
    { sp: 'Pelecanus occidentalis', count: 3 }
  ]
});

// Day 2: Santa Cruz — Bahía Tortuga coastal trail & cove
addChecklist({
  date: '2026-08-15',
  time: '07:00',
  locName: 'Bahía Tortuga, Santa Cruz',
  locId: 'L2547183',
  state: 'EC-W',
  county: 'Santa Cruz',
  lat: '-0.7583',
  lon: '-90.3347',
  dur: 110,
  dist: 3.5,
  speciesList: [
    { sp: 'Sula nebouxii', count: 4 },
    { sp: 'Fregata magnificens', count: 4 },
    { sp: 'Creagrus furcatus', count: 2 },
    { sp: 'Haematopus palliatus', count: 2 },
    { sp: 'Pelecanus occidentalis', count: 3 },
    { sp: 'Geospiza fuliginosa', count: 2 }
  ]
});

// Day 3: Santa Cruz Highlands — Los Gemelos & Giant Tortoise Reserve
addChecklist({
  date: '2026-08-16',
  time: '06:45',
  locName: 'Tierras Altas de Santa Cruz - Los Gemelos / Reserva El Chato',
  locId: 'L2391044',
  state: 'EC-W',
  county: 'Santa Cruz',
  lat: '-0.6272',
  lon: '-90.3855',
  dur: 120,
  dist: 3.0,
  speciesList: [
    { sp: 'Camarhynchus parvulus', count: 2 },
    { sp: 'Geospiza fortis', count: 2 },
    { sp: 'Buteo galapagoensis', count: 1 },
    { sp: 'Myiarchus magnirostris', count: 1 },
    { sp: 'Zenaida galapagoensis', count: 2 }
  ]
});

// Day 4: San Cristóbal — La Galapaguera & El Junco crater lake
addChecklist({
  date: '2026-08-17',
  time: '07:15',
  locName: 'San Cristóbal - La Galapaguera & El Junco',
  locId: 'L2764192',
  state: 'EC-W',
  county: 'San Cristóbal',
  lat: '-0.9021',
  lon: '-89.4795',
  dur: 130,
  dist: 3.2,
  speciesList: [
    { sp: 'Spheniscus mendiculus', count: 2 },
    { sp: 'Sula nebouxii', count: 3 },
    { sp: 'Fregata magnificens', count: 5 },
    { sp: 'Creagrus furcatus', count: 2 },
    { sp: 'Mimus parvulus', count: 2 },
    { sp: 'Geospiza fuliginosa', count: 2 }
  ]
});

addChecklist({
  date: '2026-08-23',
  time: '07:15',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 75,
  dist: 2.0,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Egretta thula', count: 1 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 1 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 },
    { sp: 'Chrysomus icterocephalus', count: 2 }
  ]
});

addChecklist({
  date: '2026-08-30',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.7,
  speciesList: [
    { sp: 'Colibri coruscans', count: 1 },
    { sp: 'Coeligena bonapartei', count: 1 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Myioborus ornatus', count: 1 }
  ]
});

// SEPTEMBER 2026 (4 checklists: Chingaza + Quebrada La Vieja + El Tablazo + Humedal Córdoba)
addChecklist({
  date: '2026-09-07',
  time: '06:15',
  locName: 'PNN Chingaza--Sector Monterredondo',
  locId: 'L3249015',
  state: 'CO-CUN',
  county: 'La Calera',
  lat: '4.6125',
  lon: '-73.7420',
  dur: 170,
  dist: 4.2,
  speciesList: [
    { sp: 'Oxypogon guerinii', count: 3 },
    { sp: 'Chalcostigma heteropogon', count: 2 },
    { sp: 'Cinclodes excelsior', count: 4 },
    { sp: 'Asthenes flammulata', count: 3 },
    { sp: 'Buteo platypterus', count: 2 },
    { sp: 'Eriocnemis cupreoventris', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Diglossa humeralis', count: 3 },
    { sp: 'Geospizopsis unicolor', count: 2 },
    { sp: 'Conirostrum sitticolor', count: 2 }
  ]
});

addChecklist({
  date: '2026-09-14',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 65,
  dist: 1.9,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Scytalopus griseicollis', count: 1 }
  ]
});

addChecklist({
  date: '2026-09-21',
  time: '07:00',
  locName: 'Subachoque--Sendero El Tablazo',
  locId: 'L3456789',
  state: 'CO-CUN',
  county: 'Subachoque',
  lat: '4.9521',
  lon: '-74.1982',
  dur: 110,
  dist: 2.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Lesbia victoriae', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Falco sparverius', count: 1 }
  ]
});

addChecklist({
  date: '2026-09-28',
  time: '07:15',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 75,
  dist: 2.0,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 2 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 1 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 }
  ]
});

// OCTOBER 2026 — JARDÍN (ANTIOQUIA) ESCAPE (Oct 11-13) + Quebrada La Vieja + La Florida
addChecklist({
  date: '2026-10-05',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 }
  ]
});

addChecklist({
  date: '2026-10-11',
  time: '06:30',
  locName: 'Jardín--Reserva Natural Cueva de los Guácharos y Gallito de Roca',
  locId: 'L2890123',
  state: 'CO-ANT',
  county: 'Jardín',
  lat: '5.5982',
  lon: '-75.8193',
  dur: 160,
  dist: 3.5,
  obsCount: 2,
  speciesList: [
    { sp: 'Rupicola peruvianus', count: 2 },
    { sp: 'Momotus aequatorialis', count: 2 },
    { sp: 'Tangara arthus', count: 2 },
    { sp: 'Tangara gyrola', count: 3 },
    { sp: 'Thraupis episcopus', count: 2 },
    { sp: 'Ramphocelus dimidiatus', count: 4 },
    { sp: 'Chlorostilbon mellisugus', count: 2 },
    { sp: 'Melanerpes rubricapillus', count: 3 },
    { sp: 'Pitangus sulphuratus', count: 4 },
    { sp: 'Ramphastos ambiguus', count: 2 },
    { sp: 'Aulacorhynchus prasinus', count: 3 },
    { sp: 'Boissonneaua flavescens', count: 3 },
    { sp: 'Heliodoxa rubinoides', count: 2 },
    { sp: 'Icterus chrysater', count: 2 },
    { sp: 'Piranga rubra', count: 2 }
  ]
});

addChecklist({
  date: '2026-10-12',
  time: '06:15',
  locName: 'Jardín--Reserva Natural Cueva de los Guácharos y Gallito de Roca',
  locId: 'L2890123',
  state: 'CO-ANT',
  county: 'Jardín',
  lat: '5.5982',
  lon: '-75.8193',
  dur: 150,
  dist: 3.2,
  obsCount: 2,
  speciesList: [
    { sp: 'Rupicola peruvianus', count: 2 },
    { sp: 'Semnornis ramphastinus', count: 2 },
    { sp: 'Chlorochrysa nitidissima', count: 2 },
    { sp: 'Tangara labradorides', count: 3 },
    { sp: 'Tangara arthus', count: 2 },
    { sp: 'Euphonia laniirostris', count: 3 },
    { sp: 'Bangsia melanochlamys', count: 2 },
    { sp: 'Driophlox cristata', count: 2 },
    { sp: 'Momotus aequatorialis', count: 1 },
    { sp: 'Catharus aurantiirostris', count: 2 },
    { sp: 'Turdus serranus', count: 2 }
  ]
});

addChecklist({
  date: '2026-10-19',
  time: '07:15',
  locName: 'Parque Ecológico La Florida, Funza',
  locId: 'L3120199',
  state: 'CO-CUN',
  county: 'Funza',
  lat: '4.7312',
  lon: '-74.1489',
  dur: 85,
  dist: 2.4,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Phimosus infuscatus', count: 3 },
    { sp: 'Oxyura jamaicensis', count: 2 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Jacana jacana', count: 3 },
    { sp: 'Chrysomus icterocephalus', count: 2 },
    { sp: 'Rupornis magnirostris', count: 1 }
  ]
});

addChecklist({
  date: '2026-10-26',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Penelope montagnii', count: 2 }
  ]
});

// NOVEMBER 2026 (4 checklists: Quebrada La Vieja, Humedal Córdoba, El Tablazo, La Florida)
addChecklist({
  date: '2026-11-02',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 65,
  dist: 1.9,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 }
  ]
});

addChecklist({
  date: '2026-11-09',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 80,
  dist: 2.2,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 2 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 2 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 }
  ]
});

addChecklist({
  date: '2026-11-16',
  time: '06:45',
  locName: 'Subachoque--Sendero El Tablazo',
  locId: 'L3456789',
  state: 'CO-CUN',
  county: 'Subachoque',
  lat: '4.9521',
  lon: '-74.1982',
  dur: 110,
  dist: 2.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Lesbia victoriae', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Atlapetes pallidinucha', count: 2 },
    { sp: 'Basileuterus culicivorus', count: 2 }
  ]
});

addChecklist({
  date: '2026-11-23',
  time: '07:30',
  locName: 'Parque Ecológico La Florida, Funza',
  locId: 'L3120199',
  state: 'CO-CUN',
  county: 'Funza',
  lat: '4.7312',
  lon: '-74.1489',
  dur: 80,
  dist: 2.3,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Phimosus infuscatus', count: 3 },
    { sp: 'Oxyura jamaicensis', count: 2 },
    { sp: 'Vanellus chilensis', count: 2 },
    { sp: 'Jacana jacana', count: 2 }
  ]
});

// DECEMBER 2026 (4 checklists: Chingaza, Quebrada La Vieja, Humedal Córdoba, Year-End Quebrada La Vieja)
addChecklist({
  date: '2026-12-07',
  time: '06:15',
  locName: 'PNN Chingaza--Sector Monterredondo',
  locId: 'L3249015',
  state: 'CO-CUN',
  county: 'La Calera',
  lat: '4.6125',
  lon: '-73.7420',
  dur: 180,
  dist: 4.5,
  speciesList: [
    { sp: 'Oxypogon guerinii', count: 3 },
    { sp: 'Chalcostigma heteropogon', count: 2 },
    { sp: 'Cinclodes excelsior', count: 4 },
    { sp: 'Asthenes flammulata', count: 3 },
    { sp: 'Geranoaetus polyosoma', count: 2 },
    { sp: 'Eriocnemis cupreoventris', count: 3 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Diglossa humeralis', count: 3 },
    { sp: 'Geospizopsis unicolor', count: 2 },
    { sp: 'Buteo platypterus', count: 1 }
  ]
});

addChecklist({
  date: '2026-12-14',
  time: '06:45',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.8,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Ensifera ensifera', count: 1 },
    { sp: 'Coeligena bonapartei', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Anisognathus igniventris', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 }
  ]
});

addChecklist({
  date: '2026-12-21',
  time: '07:00',
  locName: 'Parque Ecológico Distrital de Humedal Córdoba',
  locId: 'L3759141',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.7011',
  lon: '-74.0722',
  dur: 75,
  dist: 2.0,
  speciesList: [
    { sp: 'Gallinula galeata', count: 3 },
    { sp: 'Porphyrio martinica', count: 2 },
    { sp: 'Egretta thula', count: 2 },
    { sp: 'Todirostrum cinereum', count: 1 },
    { sp: 'Pyrocephalus rubinus', count: 1 },
    { sp: 'Tyrannus melancholicus', count: 2 },
    { sp: 'Crotophaga ani', count: 2 }
  ]
});

addChecklist({
  date: '2026-12-28',
  time: '06:30',
  locName: 'Sendero Quebrada La Vieja - Mirador Alto, Bogotá',
  locId: '',
  state: 'CO-DC',
  county: 'Bogotá',
  lat: '4.6534',
  lon: '-74.0512',
  dur: 60,
  dist: 1.7,
  speciesList: [
    { sp: 'Colibri coruscans', count: 2 },
    { sp: 'Diglossa cyanea', count: 2 },
    { sp: 'Turdus fuscater', count: 2 },
    { sp: 'Zonotrichia capensis', count: 2 },
    { sp: 'Myioborus ornatus', count: 2 },
    { sp: 'Atlapetes semirufus', count: 2 }
  ]
});

// CSV header
const headers = [
  'Submission ID',
  'Common Name',
  'Scientific Name',
  'Taxonomic Order',
  'Count',
  'State/Province',
  'County',
  'Location ID',
  'Location',
  'Latitude',
  'Longitude',
  'Date',
  'Time',
  'Protocol',
  'Duration (Min)',
  'All Obs Reported',
  'Distance Traveled (km)',
  'Area Covered (ha)',
  'Number of Observers',
  'Breeding Code',
  'Observation Details',
  'Checklist Comments',
  'ML Catalog Numbers'
];

function escapeCsvField(val) {
  if (val === undefined || val === null) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const csvLines = [headers.join(',')];
let totalObservationRows = 0;
const uniqueSpeciesInOutput = new Set();
const checklistsByLoc = new Map();
const checklistsByYear = new Map();

for (const chk of checklists) {
  for (const row of chk) {
    totalObservationRows++;
    uniqueSpeciesInOutput.add(row.sciName);
    const yr = row.date.slice(0, 4);
    checklistsByYear.set(yr, (checklistsByYear.get(yr) || 0) + 1);
    checklistsByLoc.set(row.locName, (checklistsByLoc.get(row.locName) || new Set()).add(row.subId));

    const line = [
      row.subId,
      row.comName,
      row.sciName,
      row.taxonOrder,
      row.count,
      row.state,
      row.county,
      row.locId,
      row.locName,
      row.lat,
      row.lon,
      row.date,
      row.time,
      row.protocol,
      row.dur,
      row.allObs,
      row.dist,
      row.area,
      row.obsCount,
      row.breeding,
      row.obsDetails,
      row.chkComments,
      row.mlCatalog
    ].map(escapeCsvField).join(',');
    csvLines.push(line);
  }
}

const finalCsvContent = csvLines.join('\n') + '\n';
fs.writeFileSync('public/demo_ebird_data.csv', finalCsvContent, 'utf8');

console.log('Successfully generated public/demo_ebird_data.csv:');
console.log(`- Total Checklists: ${checklists.length}`);
console.log(`- Total Observation Rows: ${totalObservationRows}`);
console.log(`- Unique Species: ${uniqueSpeciesInOutput.size}`);
console.log('- Checklists by Year:');
const yrSet = new Set(checklists.map(c => c[0].date.slice(0, 4)));
for (const yr of yrSet) {
  console.log(`  * ${yr}: ${checklists.filter(c => c[0].date.startsWith(yr)).length} checklists`);
}
console.log('- Checklists by Location:');
for (const [loc, set] of checklistsByLoc) {
  console.log(`  * ${loc}: ${set.size} checklists`);
}
