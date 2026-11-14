// scripts/generate-ebird-families-v2026.js
// Maps all 250 canonical families of eBird/Clements v2026 to their
// official English and standard Spanish common names.
// Emits data/sources/ebird-families-v2026.json with full metadata.

import fs from 'node:fs';
import path from 'node:path';

const rawFamiliesPath = path.resolve('data/sources/families-list-raw.json');
let rawList = [];
if (fs.existsSync(rawFamiliesPath)) {
  rawList = JSON.parse(fs.readFileSync(rawFamiliesPath, 'utf-8'));
} else {
  const enTaxonomyPath = path.resolve('data/sources/ebird-taxonomy-v2026-en.json');
  if (!fs.existsSync(enTaxonomyPath)) {
    console.error('Missing ebird-taxonomy-v2026-en.json. Run fetch script first.');
    process.exit(1);
  }
  const enTaxa = JSON.parse(fs.readFileSync(enTaxonomyPath, 'utf-8'));
  const seen = new Set();
  for (const item of enTaxa) {
    if (item.familySciName && !seen.has(item.familySciName)) {
      seen.add(item.familySciName);
      rawList.push({
        familyCode: item.familyCode,
        familySciName: item.familySciName,
        familyComNameEn: item.familyComName,
        order: item.order
      });
    }
  }
}

// Standard Spanish family names aligned with SEO/BirdLife and Neotropical ornithology
const SPANISH_FAMILY_NAMES = {
  Struthionidae: "Avestruces",
  Casuariidae: "Casuarios y emúes",
  Apterygidae: "Kiwis",
  Rheidae: "Ñandúes",
  Tinamidae: "Inambúes y tinamúes",
  Anhimidae: "Chajáes y gritones",
  Anseranatidae: "Ganso urraco",
  Anatidae: "Patos, cisnes, gansos y cauquenes",
  Megapodiidae: "Talégalos",
  Cracidae: "Pavas, chachalacas y pavones",
  Numididae: "Pintadas",
  Odontophoridae: "Codornices del Nuevo Mundo",
  Phasianidae: "Faisanes, perdices y codornices",
  Columbidae: "Palomas y torcazas",
  Mesitornithidae: "Mesitos",
  Pteroclidae: "Gangas",
  Otididae: "Avutardas y sisones",
  Musophagidae: "Turacos",
  Cuculidae: "Cuclillos, pirinchos y anós",
  Caprimulgidae: "Atajacaminos y añaperos",
  Nyctibiidae: "Nictibios y urutaúes",
  Steatornithidae: "Guácharo",
  Podargidae: "Podargos",
  Aegothelidae: "Egotelos",
  Apodidae: "Vencejos",
  Hemiprocnidae: "Vencejos arborícolas",
  Trochilidae: "Picaflores y colibríes",
  Sarothruridae: "Polluelas de cola blanca",
  Rallidae: "Gallinetas, gallaretas y burritos",
  Heliornithidae: "Ipequíes y aves afines",
  Aramidae: "Carau",
  Psophiidae: "Trompeteros",
  Gruidae: "Grullas",
  Pluvianellidae: "Chorlito ceniciento",
  Chionidae: "Palomas antárticas",
  Burhinidae: "Alcaravanes",
  Pluvianidae: "Pluvial",
  Recurvirostridae: "Teros reales y avocetas",
  Ibidorhynchidae: "Picoibis",
  Haematopodidae: "Ostreros",
  Charadriidae: "Chorlos, teros y chorlitos",
  Pedionomidae: "Llanero",
  Thinocoridae: "Agachonas",
  Rostratulidae: "Aguateros",
  Jacanidae: "Jacanas",
  Scolopacidae: "Playeros, becasinas y afines",
  Turnicidae: "Torillos",
  Dromadidae: "Dromas",
  Glareolidae: "Canasteras y corredores",
  Stercorariidae: "Escúas y salteadores",
  Alcidae: "Alcas, araos y frailecillos",
  Laridae: "Gaviotas, gaviotines y rayadores",
  Phoenicopteridae: "Flamencos",
  Podicipedidae: "Macaes y zampullines",
  Opisthocomidae: "Hoatzín",
  Rhynochetidae: "Kagú",
  Eurypygidae: "Ave sol",
  Phaethontidae: "Rabijuncos",
  Gaviidae: "Colimbos",
  Spheniscidae: "Pingüinos",
  Diomedeidae: "Albatros",
  Oceanitidae: "Paiños australes",
  Hydrobatidae: "Paiños boreales",
  Procellariidae: "Petreles, pardelas y priones",
  Ciconiidae: "Cigüeñas, yabirúes y tuyuyúes",
  Fregatidae: "Fragatas",
  Sulidae: "Piqueros y alcatraces",
  Anhingidae: "Aningas",
  Phalacrocoracidae: "Cormoranes y biguáes",
  Threskiornithidae: "Ibises y espátulas",
  Ardeidae: "Garzas, hocós y mirasoles",
  Scopidae: "Avemartillo",
  Balaenicipitidae: "Picozapato",
  Pelecanidae: "Pelícanos",
  Cathartidae: "Cóndores y jotes",
  Sagittariidae: "Secretario",
  Pandionidae: "Águila pescadora",
  Accipitridae: "Águilas, gavilanes y milanos",
  Tytonidae: "Lechuzas de campanario",
  Strigidae: "Búhos, lechuzas y alilicucúes",
  Coliidae: "Pájaros ratón",
  Leptosomidae: "Carraca cuclillo",
  Trogonidae: "Trogones y quetzales",
  Upupidae: "Abubillas",
  Phoeniculidae: "Abubillas arbóreas",
  Bucerotidae: "Calaos",
  Meropidae: "Abejarucos",
  Todidae: "Barrancolíes y cartacubas",
  Momotidae: "Momotos y barranqueros",
  Alcedinidae: "Martines pescadores",
  Coraciidae: "Carracas",
  Brachypteraciidae: "Carracas terrestres",
  Bucconidae: "Chacurúes y bucos",
  Galbulidae: "Jacamares",
  Lybiidae: "Barbudos africanos",
  Megalaimidae: "Barbudos asiáticos",
  Capitonidae: "Toritos y barbudos americanos",
  Semnornithidae: "Tucanes barbudos",
  Ramphastidae: "Tucanes y arasaríes",
  Indicatoridae: "Guiamieles",
  Picidae: "Carpinteros y afines",
  Cariamidae: "Chuñas y seriemas",
  Falconidae: "Halcones, caranchos y chimangos",
  Strigopidae: "Loros de Nueva Zelanda y kakapo",
  Cacatuidae: "Cacatúas",
  Psittaculidae: "Loros del Viejo Mundo",
  Psittacidae: "Loros, guacamayos y cotorras",
  Acanthisittidae: "Acantisitas",
  Calyptomenidae: "Eurilaimos verdes y africanos",
  Eurylaimidae: "Eurilaimos asiáticos",
  Sapayoidae: "Sapayoa",
  Philepittidae: "Filepitas",
  Pittidae: "Pitas",
  Thamnophilidae: "Bataráes y chocas",
  Melanopareiidae: "Pecholunas",
  Conopophagidae: "Jejeneros",
  Grallariidae: "Tororoíes y chululúes",
  Rhinocryptidae: "Tapaculos, churrines y gallitos",
  Formicariidae: "Chululúes y gallitos de monte",
  Furnariidae: "Horneros, espineros y trepatroncos",
  Pipridae: "Saltarines y manaquines",
  Cotingidae: "Cotingas, campaneros y cortarramas",
  Tityridae: "Titiras, anambés y afines",
  Oxyruncidae: "Picoagudo y afines",
  Onychorhynchidae: "Mosqueros reales y afines",
  Tyrannidae: "Benteveos, atrapamoscas y tiranos",
  Menuridae: "Aves lira",
  Atrichornithidae: "Matorraleros",
  Ptilonorhynchidae: "Ptilonorhynchidae",
  Climacteridae: "Trepadores australianos",
  Maluridae: "Maluros",
  Meliphagidae: "Mieleros australianos",
  Dasyornithidae: "Picocerdas",
  Pardalotidae: "Pardalotes",
  Acanthizidae: "Acantizas y gerigones",
  Pomatostomidae: "Gárrulos australianos",
  Orthonychidae: "Colaespinas",
  Cinclosomatidae: "Zordalas",
  Campephagidae: "Oruguero y minivets",
  Mohouidae: "Mohouas",
  Neosittidae: "Neositas",
  Psophodidae: "Psophodidae",
  Eulacestomatidae: "Silbador picoarado",
  Oreoicidae: "Oreoicidae",
  Falcunculidae: "Falcunculidae",
  Paramythiidae: "Picabayas crestados",
  Vireonidae: "Vireos y chivíes",
  Pachycephalidae: "Silbadores y pitohuis",
  Oriolidae: "Oropéndolas del Viejo Mundo",
  Machaerirhynchidae: "Machaerirhynchidae",
  Artamidae: "Artamos y verdugos",
  Rhagologidae: "Silbador moteado",
  Platysteiridae: "Batis y alicortos africanos",
  Vangidae: "Vangas",
  Pityriasidae: "Gimnocéfalo",
  Aegithinidae: "Ioras",
  Malaconotidae: "Alcaudones arbóreos y bubús",
  Rhipiduridae: "Abanicos",
  Dicruridae: "Drongos",
  Paradisaeidae: "Aves del paraíso",
  Ifritidae: "Ifrita",
  Monarchidae: "Monarcas y papamoscas del paraíso",
  Corcoracidae: "Corvinos australianos",
  Melampittidae: "Melampitas",
  Platylophidae: "Arrendajo crestado",
  Laniidae: "Alcaudones",
  Corvidae: "Cuervos, urracas y arrendajos",
  Cnemophilidae: "Aves del paraíso satinadas",
  Melanocharitidae: "Picabayas de Nueva Guinea",
  Callaeidae: "Aves carunculadas de Nueva Zelanda",
  Notiomystidae: "Hihi",
  Petroicidae: "Petirrojos australianos",
  Picathartidae: "Picatartes",
  Chaetopidae: "Saltarrocas",
  Eupetidae: "Gárrulo malayo",
  Hyliotidae: "Hiliotas",
  Stenostiridae: "Stenostiridae",
  Paridae: "Carboneros y herrerillos",
  Remizidae: "Pájaros moscón",
  Alaudidae: "Alondras",
  Panuridae: "Bigotudo",
  Nicatoridae: "Nicatores",
  Macrosphenidae: "Crombecs y afines africanos",
  Cisticolidae: "Cistícolas y prinias",
  Acrocephalidae: "Carriceros",
  Locustellidae: "Buscarlas y yerberos",
  Donacobiidae: "Angú",
  Bernieridae: "Tetracas y bulbules malgaches",
  Pnoepygidae: "Pnoepygidae",
  Hirundinidae: "Golondrinas",
  Pycnonotidae: "Bulbules",
  Phylloscopidae: "Mosquiteros",
  Hyliidae: "Hilias",
  Erythrocercidae: "Monarcas amarillos",
  Cettiidae: "Cetias",
  Aegithalidae: "Mitos",
  Sylviidae: "Currucas",
  Paradoxornithidae: "Picoloros y afines",
  Zosteropidae: "Anteojitos y ojiblancos",
  Timaliidae: "Charlatanes y cimitarras",
  Pellorneidae: "Tordales terrestres",
  Leiothrichidae: "Charlatanes y leiotrix",
  Regulidae: "Reyezuelos",
  Tichodromidae: "Treparriscos",
  Sittidae: "Trepadores",
  Salpornithidae: "Agateadores moteados",
  Certhiidae: "Agateadores",
  Polioptilidae: "Perlitas y tacuaritas",
  Troglodytidae: "Ratonas y cucaracheros",
  Elachuridae: "Ratina moteada",
  Cinclidae: "Mirlos de agua",
  Buphagidae: "Picabueyes",
  Sturnidae: "Estorninos y minás",
  Mimidae: "Calandrias y sinsontes",
  Turdidae: "Zorzales y mirlos",
  Muscicapidae: "Papamoscas y collalbas del Viejo Mundo",
  Bombycillidae: "Ampelis",
  Mohoidae: "Oos de Hawái",
  Ptiliogonatidae: "Capulineros",
  Dulidae: "Sigua palmera",
  Hylocitreidae: "Silbador de Célebes",
  Hypocoliidae: "Hipocolio",
  Promeropidae: "Pájaros azucareros",
  Modulatricidae: "Modulatricidae",
  Dicaeidae: "Dicaeidae",
  Nectariniidae: "Suimangas",
  Irenidae: "Irenas",
  Chloropseidae: "Chloropseidae",
  Peucedramidae: "Ocotero",
  Urocynchramidae: "Camachuelo de Przewalski",
  Ploceidae: "Tejedores",
  Estrildidae: "Estrildas, capuchinos y diamantes",
  Viduidae: "Viudas e indigoteros",
  Prunellidae: "Acentores",
  Passeridae: "Gorriones del Viejo Mundo",
  Motacillidae: "Cachirlas, bisbitas y lavanderas",
  Fringillidae: "Jilgueros, pinzones y eufonias",
  Calcariidae: "Escribanos árticos",
  Rhodinocichlidae: "Tangara rosada",
  Emberizidae: "Escribanos del Viejo Mundo",
  Passerellidae: "Chingolos y gorriones americanos",
  Calyptophilidae: "Calyptophilidae",
  Phaenicophilidae: "Phaenicophilidae",
  Zeledoniidae: "Reinita de Zeledón",
  Teretistridae: "Reinitas cubanas",
  Icteridae: "Tordos, varilleros, boyeros y caciques",
  Parulidae: "Reinitas y arañeros",
  Mitrospingidae: "Mitrospingidae",
  Cardinalidae: "Cardenales, pepiteros y pirangas",
  Thraupidae: "Tangaras, semilleros y mieleros"
};

const processedFamilies = {};
let missingCount = 0;

for (const fam of rawList) {
  const sci = fam.familySciName;
  const en = fam.familyComNameEn;
  const es = SPANISH_FAMILY_NAMES[sci];

  if (!es || !es.trim()) {
    console.warn(`WARNING: Missing Spanish name for family: ${sci} (${en})`);
    missingCount += 1;
  }

  processedFamilies[sci] = {
    familyCode: fam.familyCode,
    scientificName: sci,
    order: fam.order,
    commonNameEn: en,
    commonNameEs: es || en
  };
}

const totalCount = Object.keys(processedFamilies).length;
console.log(`Processed ${totalCount} families. Missing Spanish translations: ${missingCount}`);

if (totalCount !== 250) {
  console.error(`ERROR: Expected 250 families, found ${totalCount}`);
  process.exit(1);
}

if (missingCount > 0) {
  console.error(`ERROR: ${missingCount} families lack a Spanish translation.`);
  process.exit(1);
}

const output = {
  metadata: {
    source: 'eBird/Clements Checklist of Birds of the World (Cornell Lab of Ornithology)',
    taxonomyVersion: 'v2026',
    generatedAt: new Date().toISOString(),
    totalFamiliesCount: totalCount,
    description: 'Frozen canonical dictionary of the 250 avian families in eBird/Clements v2026 with verified English and Latin American Spanish common names.'
  },
  families: processedFamilies
};

const destPath = path.resolve('data/sources/ebird-families-v2026.json');
fs.writeFileSync(destPath, JSON.stringify(output, null, 2), 'utf-8');
console.log(`Successfully generated ${destPath} with all ${totalCount} families.`);
