import taxonomyLookupJson from '../../../public/data/taxonomy-lookup.json';
import { normalizeScientificNameString } from '../04-data-normalizer/dataNormalizer';
import {
  getCachedTaxonomyFamiliesPayload,
  getCachedTaxonomySpeciesPayload
} from './taxonomyCatalogLoader';
import type {
  TaxonomyFamiliesCatalogPayload,
  TaxonomySpeciesCatalogPayload,
  TaxonomyTaxonEntry
} from './speciesNameResolver';
import type {
  NormalizedObservation,
  ResolvedTaxon,
  TaxonCategory,
  TaxonomyMetadata,
  TaxonResolutionConfidence,
  TaxonResolutionStatus
} from '../../types/data-spec';

export const TAXONOMY_METADATA: TaxonomyMetadata = {
  source: taxonomyLookupJson.metadata.source,
  version: taxonomyLookupJson.metadata.version
};

export const TAXONOMY_V2026_METADATA: TaxonomyMetadata = {
  source: 'eBird/Clements Checklist of Birds of the World',
  version: 'v2026'
};

export interface TaxonomyResolutionCatalogContext {
  readonly speciesPayload?: TaxonomySpeciesCatalogPayload | null;
  readonly familiesPayload?: TaxonomyFamiliesCatalogPayload | null;
}

function resolveActiveCatalogContext(
  catalogContext?: TaxonomyResolutionCatalogContext
): {
  speciesPayload: TaxonomySpeciesCatalogPayload | null;
  familiesPayload: TaxonomyFamiliesCatalogPayload | null;
} {
  const speciesPayload =
    catalogContext && 'speciesPayload' in catalogContext
      ? (catalogContext.speciesPayload ?? null)
      : getCachedTaxonomySpeciesPayload();
  const familiesPayload =
    catalogContext && 'familiesPayload' in catalogContext
      ? (catalogContext.familiesPayload ?? null)
      : getCachedTaxonomyFamiliesPayload();
  return { speciesPayload, familiesPayload };
}

function formatCanonicalFamily(
  familyInput: string | null,
  familiesPayload: TaxonomyFamiliesCatalogPayload | null
): string | null {
  if (!familyInput || !familyInput.trim()) return null;
  const trimmed = familyInput.trim();
  const sci = trimmed.split('(')[0]?.trim() ?? '';
  if (sci && familiesPayload?.families) {
    const entry = familiesPayload.families[sci];
    if (entry) {
      return entry.en
        ? `${entry.scientificName} (${entry.en})`
        : entry.scientificName;
    }
  }
  return trimmed;
}

function hasDomesticScientificQualifier(sci: string): boolean {
  return /\bdomestic\b/i.test(sci) || /\bdom[eé]stic[oa]\b/i.test(sci);
}

function hasDomesticCommonNameQualifier(commonLower: string): boolean {
  return (
    /\bdomestic\s+type\b/i.test(commonLower) ||
    /\bdomestic\b/i.test(commonLower) ||
    /\bdom[eé]stic/i.test(commonLower)
  );
}

function hasHybridScientificQualifier(sci: string): boolean {
  return (
    /\s[x×]\s/i.test(sci) ||
    /\bhybrid\b/i.test(sci) ||
    /\bh[ií]brid[oa]\b/i.test(sci)
  );
}

function hasHybridCommonNameQualifier(commonLower: string): boolean {
  return /\bhybrid\b/i.test(commonLower) || /\bh[ií]brid[oa]\b/i.test(commonLower);
}

function extractBinomialFromScientificName(sci: string): string | null {
  const withoutParens = sci.replace(/\([^)]*\)/g, '').trim();
  const words = withoutParens.split(/\s+/).filter(Boolean);
  if (
    words.length >= 2 &&
    words[0] &&
    /^[A-Z][a-zA-Z-]+$/.test(words[0]) &&
    words[1] &&
    /^[a-z][a-z-]+$/.test(words[1])
  ) {
    return `${words[0]} ${words[1]}`;
  }
  return null;
}

function extractFirstGenusToken(sci: string): string | null {
  return sci.replace(/[[\]()]/g, '').split(/[\s/]+/)[0] ?? null;
}

function classifyFromV2026Entry(
  normalizedScientificName: string,
  commonLower: string,
  entry: TaxonomyTaxonEntry,
  speciesPayload: TaxonomySpeciesCatalogPayload,
  familiesPayload: TaxonomyFamiliesCatalogPayload | null
): {
  normalizedScientificName: string;
  category: TaxonCategory;
  speciesBinomial: string | null;
  isCountableSpecies: boolean;
  genus: string | null;
  familyFromLookup: string | null;
  resolutionStatus: TaxonResolutionStatus;
  resolutionConfidence: TaxonResolutionConfidence;
  supportingEvidence: string[];
} | null {
  const genus = extractFirstGenusToken(entry.sci || normalizedScientificName);
  const parentEntry = entry.parent
    ? speciesPayload.taxa[entry.parent.toLowerCase().trim()]
    : undefined;
  const canonicalFamily = formatCanonicalFamily(
    entry.family ?? parentEntry?.family ?? null,
    familiesPayload
  );

  if (entry.cat === 'species') {
    if (hasDomesticCommonNameQualifier(commonLower)) {
      return {
        normalizedScientificName,
        category: 'domestic',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus,
        familyFromLookup: canonicalFamily,
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        supportingEvidence: ['ebird_v2026_exact_match', 'common_name_domestic_qualifier']
      };
    }
    return {
      normalizedScientificName,
      category: 'species',
      speciesBinomial: entry.sci || normalizedScientificName,
      isCountableSpecies: true,
      genus,
      familyFromLookup: canonicalFamily,
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: ['ebird_v2026_exact_match']
    };
  }

  if (entry.cat === 'issf' || entry.cat === 'intergrade') {
    if (hasDomesticCommonNameQualifier(commonLower)) {
      return {
        normalizedScientificName,
        category: 'domestic',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus,
        familyFromLookup: canonicalFamily,
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        supportingEvidence: ['ebird_v2026_exact_match', 'common_name_domestic_qualifier']
      };
    }
    const parentBinomial =
      parentEntry?.cat === 'species'
        ? parentEntry.sci
        : extractBinomialFromScientificName(entry.sci || normalizedScientificName);
    return {
      normalizedScientificName,
      category: 'subspecies',
      speciesBinomial: parentBinomial,
      isCountableSpecies: Boolean(parentBinomial),
      genus,
      familyFromLookup: canonicalFamily,
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: ['ebird_v2026_exact_match']
    };
  }

  if (entry.cat === 'form') {
    if (parentEntry?.cat === 'species') {
      if (hasDomesticCommonNameQualifier(commonLower)) {
        return {
          normalizedScientificName,
          category: 'domestic',
          speciesBinomial: null,
          isCountableSpecies: false,
          genus,
          familyFromLookup: canonicalFamily,
          resolutionStatus: 'resolved_lookup',
          resolutionConfidence: 'high',
          supportingEvidence: ['ebird_v2026_exact_match', 'common_name_domestic_qualifier']
        };
      }
      return {
        normalizedScientificName,
        category: 'subspecies',
        speciesBinomial: parentEntry.sci,
        isCountableSpecies: true,
        genus,
        familyFromLookup: canonicalFamily,
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        supportingEvidence: ['ebird_v2026_exact_match']
      };
    }
    return {
      normalizedScientificName,
      category: 'unverified',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus,
      familyFromLookup: canonicalFamily,
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: ['ebird_v2026_exact_match']
    };
  }

  if (
    entry.cat === 'domestic' ||
    entry.cat === 'hybrid' ||
    entry.cat === 'slash' ||
    entry.cat === 'spuh'
  ) {
    return {
      normalizedScientificName,
      category: entry.cat,
      speciesBinomial: null,
      isCountableSpecies: false,
      genus,
      familyFromLookup: canonicalFamily,
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: ['ebird_v2026_exact_match']
    };
  }

  return null;
}

interface LookupTaxonEntry {
  category: TaxonCategory;
  speciesBinomial: string | null;
  isCountableSpecies: boolean;
  family: string | null;
}

const CLEMENTS_LOOKUP_TABLE: Record<string, LookupTaxonEntry> =
  taxonomyLookupJson.taxa as Record<string, LookupTaxonEntry>;

/**
 * Curated Genus -> Taxonomic Family lookup dictionary (English).
 * Aligned with eBird/Clements Checklist v2024.
 */
export const GENUS_FAMILY_MAP_EN: Record<string, string> = {
  // Raptors & Vultures
  Harpia: 'Accipitridae (Hawks, Eagles, and Kites)',
  Haliaeetus: 'Accipitridae (Hawks, Eagles, and Kites)',
  Aquila: 'Accipitridae (Hawks, Eagles, and Kites)',
  Buteo: 'Accipitridae (Hawks, Eagles, and Kites)',
  Accipiter: 'Accipitridae (Hawks, Eagles, and Kites)',
  Rupornis: 'Accipitridae (Hawks, Eagles, and Kites)',
  Geranoaetus: 'Accipitridae (Hawks, Eagles, and Kites)',
  Elanus: 'Accipitridae (Hawks, Eagles, and Kites)',
  Rostrhamus: 'Accipitridae (Hawks, Eagles, and Kites)',
  Circus: 'Accipitridae (Hawks, Eagles, and Kites)',
  Pandion: 'Pandionidae (Osprey)',
  Falco: 'Falconidae (Falcons and Caracaras)',
  Caracara: 'Falconidae (Falcons and Caracaras)',
  Milvago: 'Falconidae (Falcons and Caracaras)',
  Spiziapteryx: 'Falconidae (Falcons and Caracaras)',
  Vultur: 'Cathartidae (New World Vultures)',
  Coragyps: 'Cathartidae (New World Vultures)',
  Cathartes: 'Cathartidae (New World Vultures)',

  // Hummingbirds
  Amazilia: 'Trochilidae (Hummingbirds)',
  Chlorostilbon: 'Trochilidae (Hummingbirds)',
  Hylocharis: 'Trochilidae (Hummingbirds)',
  Sappho: 'Trochilidae (Hummingbirds)',
  Sephanoides: 'Trochilidae (Hummingbirds)',
  Heliomaster: 'Trochilidae (Hummingbirds)',
  Leucochloris: 'Trochilidae (Hummingbirds)',
  Phaethornis: 'Trochilidae (Hummingbirds)',
  Archilochus: 'Trochilidae (Hummingbirds)',
  Calypte: 'Trochilidae (Hummingbirds)',
  Ensifera: 'Trochilidae (Hummingbirds)',
  Oxypogon: 'Trochilidae (Hummingbirds)',

  // Trogons, Toucans, Kingfishers
  Pharomachrus: 'Trogonidae (Trogons)',
  Trogon: 'Trogonidae (Trogons)',
  Ramphastos: 'Ramphastidae (Toucans)',
  Pteroglossus: 'Ramphastidae (Toucans)',
  Aulacorhynchus: 'Ramphastidae (Toucans)',
  Megaceryle: 'Alcedinidae (Kingfishers)',
  Chloroceryle: 'Alcedinidae (Kingfishers)',

  // Parrots
  Anodorhynchus: 'Psittacidae (New World and African Parrots)',
  Ara: 'Psittacidae (New World and African Parrots)',
  Enicognathus: 'Psittacidae (New World and African Parrots)',
  Aratinga: 'Psittacidae (New World and African Parrots)',
  Amazona: 'Psittacidae (New World and African Parrots)',
  Psittacara: 'Psittacidae (New World and African Parrots)',
  Myiopsitta: 'Psittacidae (New World and African Parrots)',
  Pionus: 'Psittacidae (New World and African Parrots)',
  Pyrrhura: 'Psittacidae (New World and African Parrots)',

  // Woodpeckers
  Campephilus: 'Picidae (Woodpeckers)',
  Colaptes: 'Picidae (Woodpeckers)',
  Dryocopus: 'Picidae (Woodpeckers)',
  Melanerpes: 'Picidae (Woodpeckers)',
  Veniliornis: 'Picidae (Woodpeckers)',
  Picumnus: 'Picidae (Woodpeckers)',

  // Passerines
  Furnarius: 'Furnariidae (Ovenbirds and Woodcreepers)',
  Cinclodes: 'Furnariidae (Ovenbirds and Woodcreepers)',
  Synallaxis: 'Furnariidae (Ovenbirds and Woodcreepers)',
  Cranioleuca: 'Furnariidae (Ovenbirds and Woodcreepers)',
  Anumbius: 'Furnariidae (Ovenbirds and Woodcreepers)',
  Lepidocolaptes: 'Furnariidae (Ovenbirds and Woodcreepers)',
  Pitangus: 'Tyrannidae (Tyrant Flycatchers)',
  Tyrannus: 'Tyrannidae (Tyrant Flycatchers)',
  Pyrocephalus: 'Tyrannidae (Tyrant Flycatchers)',
  Tachuris: 'Tyrannidae (Tyrant Flycatchers)',
  Machetornis: 'Tyrannidae (Tyrant Flycatchers)',
  Satrapa: 'Tyrannidae (Tyrant Flycatchers)',
  Serpophaga: 'Tyrannidae (Tyrant Flycatchers)',
  Elaenia: 'Tyrannidae (Tyrant Flycatchers)',
  Xolmis: 'Tyrannidae (Tyrant Flycatchers)',
  Knipolegus: 'Tyrannidae (Tyrant Flycatchers)',
  Hymenops: 'Tyrannidae (Tyrant Flycatchers)',
  Empidonax: 'Tyrannidae (Tyrant Flycatchers)',
  Turdus: 'Turdidae (Thrushes)',
  Sialia: 'Turdidae (Thrushes)',
  Catharus: 'Turdidae (Thrushes)',
  Mimus: 'Mimidae (Mockingbirds and Thrashers)',
  Troglodytes: 'Troglodytidae (Wrens)',
  Polioptila: 'Polioptilidae (Gnatcatchers)',
  Progne: 'Hirundinidae (Swallows)',
  Tachycineta: 'Hirundinidae (Swallows)',
  Hirundo: 'Hirundinidae (Swallows)',
  Pygochelidon: 'Hirundinidae (Swallows)',
  Zonotrichia: 'Passerellidae (New World Sparrows)',
  Spizella: 'Passerellidae (New World Sparrows)',
  Melospiza: 'Passerellidae (New World Sparrows)',
  Ammodramus: 'Passerellidae (New World Sparrows)',
  Setophaga: 'Parulidae (New World Warblers)',
  Geothlypis: 'Parulidae (New World Warblers)',
  Myiothlypis: 'Parulidae (New World Warblers)',
  Basileuterus: 'Parulidae (New World Warblers)',
  Piranga: 'Cardinalidae (Cardinals and Allies)',
  Cardinalis: 'Cardinalidae (Cardinals and Allies)',
  Cyanoloxia: 'Cardinalidae (Cardinals and Allies)',
  Thraupis: 'Thraupidae (Tanagers and Allies)',
  Tangara: 'Thraupidae (Tanagers and Allies)',
  Pipraeidea: 'Thraupidae (Tanagers and Allies)',
  Paroaria: 'Thraupidae (Tanagers and Allies)',
  Sicalis: 'Thraupidae (Tanagers and Allies)',
  Sporophila: 'Thraupidae (Tanagers and Allies)',
  Embernagra: 'Thraupidae (Tanagers and Allies)',
  Saltator: 'Thraupidae (Tanagers and Allies)',
  Poospiza: 'Thraupidae (Tanagers and Allies)',
  Diglossa: 'Thraupidae (Tanagers and Allies)',
  Icterus: 'Icteridae (Troupials and Allies)',
  Molothrus: 'Icteridae (Troupials and Allies)',
  Agelaioides: 'Icteridae (Troupials and Allies)',
  Chrysomus: 'Icteridae (Troupials and Allies)',
  Pseudoleistes: 'Icteridae (Troupials and Allies)',
  Amblyramphus: 'Icteridae (Troupials and Allies)',
  Sturnella: 'Icteridae (Troupials and Allies)',
  Cacicus: 'Icteridae (Troupials and Allies)',
  Quiscalus: 'Icteridae (Troupials and Allies)',
  Spinus: 'Fringillidae (Finches, Euphonias, and Allies)',
  Chloris: 'Fringillidae (Finches, Euphonias, and Allies)',
  Passer: 'Passeridae (Old World Sparrows)',
  Sturnus: 'Sturnidae (Starlings)',
  Cyanocitta: 'Corvidae (Crows, Jays, and Magpies)',
  Corvus: 'Corvidae (Crows, Jays, and Magpies)',
  Cyanocorax: 'Corvidae (Crows, Jays, and Magpies)',

  // Waterbirds, Shorebirds & Seabirds
  Phoenicopterus: 'Phoenicopteridae (Flamingos)',
  Phoenicoparrus: 'Phoenicopteridae (Flamingos)',
  Platalea: 'Threskiornithidae (Ibises and Spoonbills)',
  Plegadis: 'Threskiornithidae (Ibises and Spoonbills)',
  Phimosus: 'Threskiornithidae (Ibises and Spoonbills)',
  Theristicus: 'Threskiornithidae (Ibises and Spoonbills)',
  Anas: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Mareca: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Spatula: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Dendrocygna: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Coscoroba: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Cygnus: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Callonetta: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Amazonetta: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Netta: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Oxyura: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Chloephaga: 'Anatidae (Ducks, Geese, and Waterfowl)',
  Chauna: 'Anhimidae (Screamers)',
  Anhinga: 'Anhingidae (Anhingas)',
  Nannopterum: 'Phalacrocoracidae (Cormorants and Shags)',
  Phalacrocorax: 'Phalacrocoracidae (Cormorants and Shags)',
  Podiceps: 'Podicipedidae (Grebes)',
  Rollandia: 'Podicipedidae (Grebes)',
  Podilymbus: 'Podicipedidae (Grebes)',
  Mycteria: 'Ciconiidae (Storks)',
  Ciconia: 'Ciconiidae (Storks)',
  Jabiru: 'Ciconiidae (Storks)',
  Ardea: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Egretta: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Bubulcus: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Nycticorax: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Butorides: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Syrigma: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Tigrisoma: 'Ardeidae (Herons, Egrets, and Bitterns)',
  Pelecanus: 'Pelecanidae (Pelicans)',
  Fulica: 'Rallidae (Rails, Gallinules, and Coots)',
  Gallinula: 'Rallidae (Rails, Gallinules, and Coots)',
  Porphyrio: 'Rallidae (Rails, Gallinules, and Coots)',
  Aramides: 'Rallidae (Rails, Gallinules, and Coots)',
  Pardirallus: 'Rallidae (Rails, Gallinules, and Coots)',
  Aramus: 'Aramidae (Limpkin)',
  Vanellus: 'Charadriidae (Plovers and Lapwings)',
  Charadrius: 'Charadriidae (Plovers and Lapwings)',
  Pluvialis: 'Charadriidae (Plovers and Lapwings)',
  Himantopus: 'Recurvirostridae (Stilts and Avocets)',
  Jacana: 'Jacanidae (Jacanas)',
  Tringa: 'Scolopacidae (Sandpipers and Allies)',
  Calidris: 'Scolopacidae (Sandpipers and Allies)',
  Gallinago: 'Scolopacidae (Sandpipers and Allies)',
  Larus: 'Laridae (Gulls, Terns, and Skimmers)',
  Chroicocephalus: 'Laridae (Gulls, Terns, and Skimmers)',
  Sterna: 'Laridae (Gulls, Terns, and Skimmers)',
  Thalasseus: 'Laridae (Gulls, Terns, and Skimmers)',
  Rynchops: 'Laridae (Gulls, Terns, and Skimmers)',

  // Pigeons, Cuckoos, Owls, Nightjars
  Columba: 'Columbidae (Pigeons and Doves)',
  Patagioenas: 'Columbidae (Pigeons and Doves)',
  Zenaida: 'Columbidae (Pigeons and Doves)',
  Columbina: 'Columbidae (Pigeons and Doves)',
  Leptotila: 'Columbidae (Pigeons and Doves)',
  Guira: 'Cuculidae (Cuckoos)',
  Crotophaga: 'Cuculidae (Cuckoos)',
  Piaya: 'Cuculidae (Cuckoos)',
  Coccyzus: 'Cuculidae (Cuckoos)',
  Bubo: 'Strigidae (Owls)',
  Athene: 'Strigidae (Owls)',
  Glaucidium: 'Strigidae (Owls)',
  Megascops: 'Strigidae (Owls)',
  Asio: 'Strigidae (Owls)',
  Tyto: 'Tytonidae (Barn-Owls)',

  // Tinamous & Rheas
  Rhea: 'Rheidae (Rheas)',
  Nothura: 'Tinamidae (Tinamous)',
  Rhynchotus: 'Tinamidae (Tinamous)',
  Crypturellus: 'Tinamidae (Tinamous)'
};

/**
 * Classifies an eBird Scientific Name string according to Data Specification v1.0.
 *
 * Strict taxonomy rules:
 * 1. Consults the static eBird/Clements v2024 lookup table (`resolved_lookup`).
 * 2. Applies multi-signal taxonomic rules (`resolved_rule`) combining scientific name structure,
 *    common name qualifiers, recognized avian genus, and positive taxonomic order.
 * 3. Never assigns medium confidence automatically to every binomial: confidence reflects actual
 *    supporting evidence (`supportingEvidence`). If a species-level candidate has neither a lookup match,
 *    nor a recognized avian genus, nor a positive taxonomicOrder, it is marked `unresolved` / `unverified`
 *    and `isCountableSpecies: false` rather than forcing a match.
 */
export function classifyScientificName(
  scientificNameInput: string,
  commonName = '',
  taxonomicOrder: number | null = null,
  catalogContext?: TaxonomyResolutionCatalogContext
): {
  normalizedScientificName: string;
  category: TaxonCategory;
  speciesBinomial: string | null;
  isCountableSpecies: boolean;
  genus: string | null;
  familyFromLookup: string | null;
  resolutionStatus: TaxonResolutionStatus;
  resolutionConfidence: TaxonResolutionConfidence;
  supportingEvidence: string[];
} {
  const normalizedScientificName = normalizeScientificNameString(scientificNameInput);
  const c = (commonName ?? '').trim().toLowerCase();

  if (!normalizedScientificName) {
    return {
      normalizedScientificName: '',
      category: 'unverified',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus: null,
      familyFromLookup: null,
      resolutionStatus: 'unresolved',
      resolutionConfidence: 'low',
      supportingEvidence: []
    };
  }

  const { speciesPayload, familiesPayload } = resolveActiveCatalogContext(catalogContext);
  const lower = normalizedScientificName.toLowerCase();

  // Stage 0: Canonical eBird/Clements v2026 Taxonomy Catalog (when loaded)
  if (speciesPayload?.taxa) {
    const v2026Hit = speciesPayload.taxa[lower];
    if (v2026Hit) {
      const resolvedFromV2026 = classifyFromV2026Entry(
        normalizedScientificName,
        c,
        v2026Hit,
        speciesPayload,
        familiesPayload
      );
      if (resolvedFromV2026) {
        return resolvedFromV2026;
      }
    }
  }

  // Stage 1: Fallback static eBird/Clements v2024 Lookup Table
  const lookupHit = CLEMENTS_LOOKUP_TABLE[normalizedScientificName];
  if (lookupHit) {
    // Even if the scientific name is a pure binomial (e.g. "Columba livia"),
    // if the common name explicitly marks it as "(Domestic type)" or "(hybrid)", honor that qualifier.
    if (hasDomesticCommonNameQualifier(c)) {
      const firstWord = normalizedScientificName.split(/\s+/)[0] ?? null;
      return {
        normalizedScientificName,
        category: 'domestic',
        speciesBinomial: null,
        isCountableSpecies: false,
        genus: firstWord,
        familyFromLookup: formatCanonicalFamily(lookupHit.family, familiesPayload),
        resolutionStatus: 'resolved_lookup',
        resolutionConfidence: 'high',
        supportingEvidence: ['clements_v2024_exact_match', 'common_name_domestic_qualifier']
      };
    }

    const firstWord = normalizedScientificName.split(/\s+/)[0] ?? null;
    return {
      normalizedScientificName,
      category: lookupHit.category,
      speciesBinomial: lookupHit.speciesBinomial,
      isCountableSpecies: lookupHit.isCountableSpecies,
      genus: firstWord,
      familyFromLookup: formatCanonicalFamily(lookupHit.family, familiesPayload),
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: ['clements_v2024_exact_match']
    };
  }

  // Stage 2: Explicit Non-Species Taxonomic Qualifiers

  // 2a. Domestic forms (e.g., "Columba livia (Domestic type)", "Anser anser (Domestic type)", or common name "(Domestic type)")
  // Uses word-boundary matching so valid species epithets like "Passer domesticus" are not falsely excluded.
  if (
    hasDomesticScientificQualifier(normalizedScientificName) ||
    hasDomesticCommonNameQualifier(c)
  ) {
    const firstWord = normalizedScientificName.split(/\s+/)[0] ?? null;
    return {
      normalizedScientificName,
      category: 'domestic',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus: firstWord,
      familyFromLookup: null,
      resolutionStatus: 'resolved_rule',
      resolutionConfidence: 'high',
      supportingEvidence: ['explicit_domestic_marker']
    };
  }

  // 2b. Hybrids (e.g., "Anas platyrhynchos x rubripes" or " × " or "(hybrid)")
  // Uses word-boundary matching so valid species epithets like "Chloephaga hybrida" and "Chlidonias hybrida" are not falsely excluded.
  if (
    hasHybridScientificQualifier(normalizedScientificName) ||
    hasHybridCommonNameQualifier(c)
  ) {
    const firstWord = normalizedScientificName.split(/\s+/)[0] ?? null;
    return {
      normalizedScientificName,
      category: 'hybrid',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus: firstWord,
      familyFromLookup: null,
      resolutionStatus: 'resolved_rule',
      resolutionConfidence: 'high',
      supportingEvidence: ['explicit_hybrid_marker']
    };
  }

  // 2c. Slash taxa (e.g., "Empidonax alnorum/traillii" or "Larus argentatus/fuscus")
  if (normalizedScientificName.includes('/')) {
    const firstWord = normalizedScientificName.split(/[\s/]+/)[0] ?? null;
    return {
      normalizedScientificName,
      category: 'slash',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus: firstWord,
      familyFromLookup: null,
      resolutionStatus: 'resolved_rule',
      resolutionConfidence: 'high',
      supportingEvidence: ['explicit_slash_delimiter']
    };
  }

  // 2d. Spuhs (unidentified genus/family, e.g., "Larus sp.", "Anatidae sp.", "[Trochilidae sp.]")
  if (
    /\bsp\.?$/i.test(normalizedScientificName) ||
    lower.includes(' sp.') ||
    lower.includes(' sp ') ||
    normalizedScientificName.startsWith('[') ||
    /\bsp\.?$/i.test(c)
  ) {
    const cleanGenus =
      normalizedScientificName.replace(/[[\]()]/g, '').split(/\s+/)[0] ?? null;
    return {
      normalizedScientificName,
      category: 'spuh',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus: cleanGenus,
      familyFromLookup: null,
      resolutionStatus: 'resolved_rule',
      resolutionConfidence: 'high',
      supportingEvidence: ['explicit_spuh_marker']
    };
  }

  // Strip parenthetical group notes like "Setophaga coronata (Myrtle)" -> "Setophaga coronata"
  const withoutParens = normalizedScientificName.replace(/\([^)]*\)/g, '').trim();
  const words = withoutParens.split(/\s+/).filter(Boolean);

  if (words.length === 1) {
    const singleWord = words[0] ?? null;
    const isKnownAvianHigherTaxon = Boolean(
      singleWord &&
        (GENUS_FAMILY_MAP_EN[singleWord] !== undefined ||
          /idae$/i.test(singleWord) ||
          /iformes$/i.test(singleWord))
    );
    return {
      normalizedScientificName,
      category: 'higher_taxon',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus: singleWord,
      familyFromLookup: null,
      resolutionStatus: isKnownAvianHigherTaxon ? 'resolved_rule' : 'unresolved',
      resolutionConfidence: isKnownAvianHigherTaxon ? 'high' : 'low',
      supportingEvidence: isKnownAvianHigherTaxon ? ['single_token_higher_taxon'] : []
    };
  }

  const genus = words[0] ?? null;
  const specificEpithet = words[1] ?? null;

  const isValidBinomialStructure =
    Boolean(genus && /^[A-Z][a-zA-Z-]+$/.test(genus)) &&
    Boolean(specificEpithet && /^[a-z][a-z-]+$/.test(specificEpithet));

  if (!isValidBinomialStructure) {
    return {
      normalizedScientificName,
      category: 'unverified',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus,
      familyFromLookup: null,
      resolutionStatus: 'unresolved',
      resolutionConfidence: 'low',
      supportingEvidence: []
    };
  }

  const candidateSpeciesBinomial = `${genus} ${specificEpithet}`;
  const candidateCategory: TaxonCategory =
    words.length === 2 && normalizedScientificName === withoutParens
      ? 'species'
      : 'subspecies';

  // Stage 3: Evaluate Supporting Evidence for Species / Subspecies Candidate
  const hasKnownAvianGenus = Boolean(genus && GENUS_FAMILY_MAP_EN[genus] !== undefined);
  const hasPositiveTaxonomicOrder =
    taxonomicOrder !== null && Number.isFinite(taxonomicOrder) && taxonomicOrder > 0;

  // Stage 3a: Check parent species binomial in canonical v2026 catalog (e.g., unlisted trinomial/subspecies)
  const v2026ParentHit = speciesPayload?.taxa?.[candidateSpeciesBinomial.toLowerCase()];
  if (v2026ParentHit && v2026ParentHit.cat === 'species') {
    const evidence = ['ebird_v2026_parent_species_match'];
    if (hasKnownAvianGenus) evidence.push('avian_genus_reference_match');
    if (hasPositiveTaxonomicOrder) evidence.push('positive_taxonomic_order');

    return {
      normalizedScientificName,
      category: candidateCategory,
      speciesBinomial: v2026ParentHit.sci || candidateSpeciesBinomial,
      isCountableSpecies: true,
      genus,
      familyFromLookup: formatCanonicalFamily(v2026ParentHit.family ?? null, familiesPayload),
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: evidence
    };
  }

  // Stage 3b: Fallback static v2024 parent species lookup
  const parentLookup = CLEMENTS_LOOKUP_TABLE[candidateSpeciesBinomial];
  if (parentLookup) {
    const evidence = ['clements_v2024_parent_species_match'];
    if (hasKnownAvianGenus) evidence.push('avian_genus_reference_match');
    if (hasPositiveTaxonomicOrder) evidence.push('positive_taxonomic_order');

    return {
      normalizedScientificName,
      category: candidateCategory,
      speciesBinomial: candidateSpeciesBinomial,
      isCountableSpecies: true,
      genus,
      familyFromLookup: formatCanonicalFamily(parentLookup.family, familiesPayload),
      resolutionStatus: 'resolved_lookup',
      resolutionConfidence: 'high',
      supportingEvidence: evidence
    };
  }

  const evidence: string[] = [];
  if (hasKnownAvianGenus) {
    evidence.push('avian_genus_reference_match');
  }
  if (hasPositiveTaxonomicOrder) {
    evidence.push('positive_taxonomic_order');
  }

  // Require actual supporting evidence before resolving a non-lookup binomial as a countable species
  if (evidence.length === 0) {
    return {
      normalizedScientificName,
      category: 'unverified',
      speciesBinomial: null,
      isCountableSpecies: false,
      genus,
      familyFromLookup: null,
      resolutionStatus: 'unresolved',
      resolutionConfidence: 'low',
      supportingEvidence: []
    };
  }

  const resolutionConfidence: TaxonResolutionConfidence =
    hasKnownAvianGenus && hasPositiveTaxonomicOrder ? 'high' : 'medium';

  return {
    normalizedScientificName,
    category: candidateCategory,
    speciesBinomial: candidateSpeciesBinomial,
    isCountableSpecies: true,
    genus,
    familyFromLookup: null,
    resolutionStatus: 'resolved_rule',
    resolutionConfidence,
    supportingEvidence: evidence
  };
}

/**
 * Resolves family name from raw CSV column, Clements lookup, or genus fallback.
 */
export function resolveTaxonFamily(
  rawFamily: string | null,
  familyFromLookup: string | null,
  genus: string | null,
  familiesPayload: TaxonomyFamiliesCatalogPayload | null = null
): string | null {
  if (rawFamily && rawFamily.trim()) {
    return formatCanonicalFamily(rawFamily.trim(), familiesPayload);
  }
  if (familyFromLookup) {
    return formatCanonicalFamily(familyFromLookup, familiesPayload);
  }
  if (genus && GENUS_FAMILY_MAP_EN[genus]) {
    return formatCanonicalFamily(GENUS_FAMILY_MAP_EN[genus] ?? null, familiesPayload);
  }
  return null;
}

/**
 * Resolves a single observation's taxonomic profile, preserving both
 * scientificNameRaw and commonNameRaw alongside normalizedScientificName.
 */
export function resolveObservationTaxon(
  obs: NormalizedObservation,
  catalogContext?: TaxonomyResolutionCatalogContext
): ResolvedTaxon {
  const activeContext = resolveActiveCatalogContext(catalogContext);
  const {
    normalizedScientificName,
    category,
    speciesBinomial,
    isCountableSpecies,
    genus,
    familyFromLookup,
    resolutionStatus,
    resolutionConfidence,
    supportingEvidence
  } = classifyScientificName(
    obs.scientificNameRaw,
    obs.commonName,
    obs.taxonomicOrder,
    activeContext
  );

  const family = resolveTaxonFamily(
    obs.familyRaw,
    familyFromLookup,
    genus,
    activeContext.familiesPayload
  );

  const usedV2026 = supportingEvidence.some((e) => e.startsWith('ebird_v2026_'));
  const activeMetadata = usedV2026 ? TAXONOMY_V2026_METADATA : TAXONOMY_METADATA;

  return {
    scientificNameRaw: obs.scientificNameRaw,
    commonNameRaw: obs.commonNameRaw,
    normalizedScientificName,
    speciesBinomial,
    commonName: obs.commonName,
    category,
    isCountableSpecies,
    genus,
    family,
    taxonomicOrder: obs.taxonomicOrder,
    resolutionStatus,
    resolutionConfidence,
    supportingEvidence,
    taxonomySource: activeMetadata.source,
    taxonomyVersion: activeMetadata.version
  };
}

/**
 * Builds a complete map of normalized scientific names to their ResolvedTaxon metadata.
 */
export function buildTaxonCatalog(
  observations: NormalizedObservation[],
  catalogContext?: TaxonomyResolutionCatalogContext
): Map<string, ResolvedTaxon> {
  const activeContext = resolveActiveCatalogContext(catalogContext);
  const catalog = new Map<string, ResolvedTaxon>();

  for (const obs of observations) {
    if (!obs.normalizedScientificName) continue;
    if (!catalog.has(obs.normalizedScientificName)) {
      catalog.set(
        obs.normalizedScientificName,
        resolveObservationTaxon(obs, activeContext)
      );
    }
  }

  return catalog;
}
