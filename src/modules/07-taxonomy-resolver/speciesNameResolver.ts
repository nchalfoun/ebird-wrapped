import type {
  RegionalSpanishVariant,
  SpeciesNamePreference
} from '../../preferences/userPreferences';

export type SpeciesNameSource =
  | 'regional_spanish'
  | 'global_spanish'
  | 'english'
  | 'scientific';

export interface SpeciesNameResolutionInput {
  readonly speciesBinomial: string | null;
  readonly normalizedScientificName: string;
  readonly commonNameRaw: string;
  readonly ebirdCode?: string | null;
}

export interface SpeciesNameResolutionResult {
  readonly displayName: string;
  readonly resolvedScientificName: string;
  readonly source: SpeciesNameSource;
  readonly tier: 1 | 2 | 3 | 4;
}

export interface ISpeciesNameResolver {
  resolveSpeciesName(
    input: SpeciesNameResolutionInput,
    preference: SpeciesNamePreference
  ): SpeciesNameResolutionResult;
}

export interface IFamilyNameResolver {
  resolveFamilyName(
    familySciOrCode: string,
    locale: string
  ): string;
}

export interface TaxonomyTaxonEntry {
  readonly code: string;
  readonly sci: string;
  readonly cat: string;
  readonly order?: string | null;
  readonly family?: string | null;
  readonly parent?: string | null;
  readonly es?: string | null;
  readonly en?: string | null;
  readonly es_AR?: string | null;
  readonly directEs?: string | null;
  readonly directEn?: string | null;
  readonly source?: string | null;
}

export interface TaxonomySpeciesCatalogPayload {
  readonly metadata: unknown;
  readonly taxa: Readonly<Record<string, TaxonomyTaxonEntry>>;
}

export interface TaxonomyFamilyEntry {
  readonly familyCode: string;
  readonly scientificName: string;
  readonly order?: string;
  readonly en: string;
  readonly es: string;
}

export interface TaxonomyFamiliesCatalogPayload {
  readonly metadata: unknown;
  readonly families: Readonly<Record<string, TaxonomyFamilyEntry>>;
}

/**
 * Regional Spanish variants delivered as lazy-loaded deltas (public/data/taxonomy-regional/).
 * `es-AR` ships in the base catalog and `es-ES` is identical to global Spanish in v2026,
 * so neither needs a delta.
 */
export const REGIONAL_DELTA_PREFERENCES: readonly RegionalSpanishVariant[] = [
  'es-BO',
  'es-CL',
  'es-CR',
  'es-CU',
  'es-DO',
  'es-EC',
  'es-HN',
  'es-MX',
  'es-PA',
  'es-PY',
  'es-PE',
  'es-PR',
  'es-UY',
  'es-VE'
] as const;

/** True when the preference names a country-specific Spanish set (tier-1 lookup applies). */
export function isRegionalSpanishPreference(
  preference: SpeciesNamePreference
): preference is RegionalSpanishVariant {
  return (
    preference.startsWith('es-') && preference !== 'es-419' && preference !== 'es-ES'
  );
}

/** True when the preference needs a lazy delta that is not part of the base catalog. */
export function requiresRegionalDelta(preference: SpeciesNamePreference): boolean {
  return (REGIONAL_DELTA_PREFERENCES as readonly string[]).includes(preference);
}

const ARGENTINE_TITLE_CASE_MINOR_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'y',
  'e',
  'o',
  'u',
  'a',
  'en',
  'con',
  'por',
  'para',
  'sin'
]);

const TAXONOMIC_LOWERCASE_TOKENS = new Set(['sp.', 'spp.', 'x', '×']);

function capitalizeSpanishWord(word: string): string {
  if (!word) return word;
  return word.replace(/\p{L}/u, (ch) => ch.toLocaleUpperCase('es'));
}

/**
 * Formats a Spanish common name (species fallback or family name) into Argentine Title Case (`es-AR`).
 * - Capitalizes the first letter of each significant word while preserving Spanish accents and diacritics.
 * - Keeps internal prepositions, articles, and conjunctions lowercase unless they are the first word
 *   or immediately follow a major separator (`:`, `/`, `;`, `–`, `—`).
 * - Preserves taxonomic qualifiers inside `(...)` or `[...]` and tokens such as `sp.` or hybrid `x` verbatim.
 * - Capitalizes significant parts of hyphenated compound names (`Pájaro-paraguas` -> `Pájaro-Paraguas`).
 */
export function toArgentineTitleCase(name: string): string {
  if (!name || !name.trim()) return name;

  const segments = name.split(/(\([^)]*\)|\[[^\]]*\])/g);
  let isFirstWordOverall = true;
  let afterMajorSeparator = false;

  return segments
    .map((segment) => {
      if (!segment) return segment;
      if (
        (segment.startsWith('(') && segment.endsWith(')')) ||
        (segment.startsWith('[') && segment.endsWith(']'))
      ) {
        isFirstWordOverall = false;
        afterMajorSeparator = false;
        return segment;
      }

      const tokens = segment.split(/(\s+|[/:;–—]+)/g);
      return tokens
        .map((token) => {
          if (!token) return token;
          if (/^\s+$/.test(token)) {
            return token;
          }
          if (/^[/:;–—]+$/.test(token)) {
            afterMajorSeparator = true;
            return token;
          }

          const match = token.match(/^(.+?)([,]+)?$/);
          const wordCore = match ? match[1]! : token;
          const trailingPunct = match?.[2] ?? '';
          const lowerCore = wordCore.toLocaleLowerCase('es');

          if (TAXONOMIC_LOWERCASE_TOKENS.has(lowerCore)) {
            isFirstWordOverall = false;
            afterMajorSeparator = false;
            return `${lowerCore}${trailingPunct}`;
          }

          const forceCap = isFirstWordOverall || afterMajorSeparator;
          isFirstWordOverall = false;
          afterMajorSeparator = false;

          if (wordCore.includes('-')) {
            const formattedCompound = wordCore
              .split('-')
              .map((part, partIdx) => {
                if (!part) return part;
                const lowerPart = part.toLocaleLowerCase('es');
                if (partIdx === 0 && forceCap) {
                  return capitalizeSpanishWord(part);
                }
                if (ARGENTINE_TITLE_CASE_MINOR_WORDS.has(lowerPart)) {
                  return lowerPart;
                }
                return capitalizeSpanishWord(part);
              })
              .join('-');
            return `${formattedCompound}${trailingPunct}`;
          }

          if (!forceCap && ARGENTINE_TITLE_CASE_MINOR_WORDS.has(lowerCore)) {
            return `${lowerCore}${trailingPunct}`;
          }

          return `${capitalizeSpanishWord(wordCore)}${trailingPunct}`;
        })
        .join('');
    })
    .join('');
}

/** Per-speciesCode record used for direct, identifier-based lookups. */
export interface SpeciesCodeRecord {
  readonly sci: string;
  readonly es?: string | null;
  readonly es_AR?: string | null;
  readonly en?: string | null;
  /** speciesCode of the parent species (issf/forms). */
  readonly parentCode?: string | null;
  /** True when `es` is the parent species' name because the taxon has no own Spanish name. */
  readonly inheritsParentName?: boolean;
}

export interface RegionalDeltaPayload {
  readonly metadata: unknown;
  /** speciesCode -> native-capitalization regional Spanish name */
  readonly names: Readonly<Record<string, string>>;
}

/**
 * Species common-name resolver.
 *
 * Resolution priority:
 *   Tier 1: Requested regional Spanish variant (es-AR, es-BO, es-CL, ... es-VE)
 *   Tier 2: Global Spanish common name (`es`; also used for es-419 and es-ES)
 *   Tier 3: English common name (en)
 *   Tier 4: Scientific name (speciesBinomial or normalizedScientificName)
 *
 * Subspecies/forms without an own regional name inherit the parent species'
 * regional name when the taxon also lacks an own global Spanish name (i.e. its
 * global Spanish name is itself the parent-species fallback).
 */
export class CentralizedSpeciesNameResolver implements ISpeciesNameResolver {
  private readonly regionalCatalogs: ReadonlyMap<string, ReadonlyMap<string, string>>;
  private readonly regionalByCode = new Map<string, ReadonlyMap<string, string>>();
  private readonly globalSpanishCatalog: ReadonlyMap<string, string>;
  private readonly englishCatalog: ReadonlyMap<string, string>;
  private readonly byCodeMap?: ReadonlyMap<string, SpeciesCodeRecord>;
  private readonly sciToCodeMap?: ReadonlyMap<string, string>;

  constructor(options?: {
    /** Legacy/test hook: regional names keyed by normalized scientific name. */
    readonly regionalCatalogs?: ReadonlyMap<string, ReadonlyMap<string, string>>;
    readonly globalSpanishCatalog?: ReadonlyMap<string, string>;
    readonly englishCatalog?: ReadonlyMap<string, string>;
    readonly byCodeMap?: ReadonlyMap<string, SpeciesCodeRecord>;
    readonly sciToCodeMap?: ReadonlyMap<string, string>;
  }) {
    this.regionalCatalogs = options?.regionalCatalogs ?? new Map();
    this.globalSpanishCatalog = options?.globalSpanishCatalog ?? new Map();
    this.englishCatalog = options?.englishCatalog ?? new Map();
    this.byCodeMap = options?.byCodeMap;
    this.sciToCodeMap = options?.sciToCodeMap;
  }

  /**
   * Registers (or replaces) the names of a regional variant keyed by speciesCode.
   * Used by the lazy loader once a regional delta has been fetched.
   */
  public registerRegionalCatalogByCode(
    preference: SpeciesNamePreference,
    names: ReadonlyMap<string, string> | Readonly<Record<string, string>>
  ): void {
    const map = new Map<string, string>();
    const entries = names instanceof Map ? names.entries() : Object.entries(names);
    for (const [code, name] of entries) {
      map.set(code.toLowerCase().trim(), name);
    }
    this.regionalByCode.set(preference, map);
  }

  /**
   * Whether regional names are available right now for the preference
   * (always true for non-regional preferences and for es-AR, which is in the base catalog).
   */
  public hasRegionalCatalog(preference: SpeciesNamePreference): boolean {
    if (!requiresRegionalDelta(preference)) return true;
    return this.regionalByCode.has(preference);
  }

  private lookupRegionalOwn(
    preference: SpeciesNamePreference,
    record: SpeciesCodeRecord | undefined,
    codeKey: string | null,
    sciKey: string
  ): string | null {
    if (record && preference === 'es-AR' && record.es_AR && record.es_AR.trim()) {
      return record.es_AR.trim();
    }
    if (codeKey) {
      const byCode = this.regionalByCode.get(preference)?.get(codeKey);
      if (byCode && byCode.trim()) return byCode.trim();
    }
    if (sciKey) {
      const bySci = this.regionalCatalogs.get(preference)?.get(sciKey);
      if (bySci && bySci.trim()) return bySci.trim();
    }
    return null;
  }

  public resolveSpeciesName(
    input: SpeciesNameResolutionInput,
    preference: SpeciesNamePreference
  ): SpeciesNameResolutionResult {
    const scientificFallback =
      input.speciesBinomial || input.normalizedScientificName || 'Unnamed Taxon';

    // If preference is explicitly 'scientific', bypass common names immediately
    if (preference === 'scientific') {
      return {
        displayName: scientificFallback,
        resolvedScientificName: scientificFallback,
        source: 'scientific',
        tier: 4
      };
    }

    const sciCandidates = [
      input.normalizedScientificName,
      input.speciesBinomial
    ]
      .map((s) => (s || '').toLowerCase().trim())
      .filter(Boolean);
    const key = sciCandidates[0] ?? '';
    let resolvedCode = input.ebirdCode ? input.ebirdCode.toLowerCase().trim() : '';
    if (!resolvedCode && this.sciToCodeMap) {
      for (const candidate of sciCandidates) {
        const mapped = this.sciToCodeMap.get(candidate);
        if (mapped) {
          resolvedCode = mapped;
          break;
        }
      }
    }
    const codeKey = resolvedCode || null;
    const record = codeKey && this.byCodeMap ? this.byCodeMap.get(codeKey) : undefined;

    const done = (
      displayName: string,
      source: SpeciesNameSource,
      tier: 1 | 2 | 3 | 4
    ): SpeciesNameResolutionResult => ({
      displayName,
      resolvedScientificName: scientificFallback,
      source,
      tier
    });

    // Tier 1: requested regional Spanish variant
    if (isRegionalSpanishPreference(preference)) {
      let regional = this.lookupRegionalOwn(preference, record, codeKey, key);
      if (
        !regional &&
        record?.inheritsParentName &&
        record.parentCode &&
        this.byCodeMap
      ) {
        const parentCode = record.parentCode.toLowerCase().trim();
        regional = this.lookupRegionalOwn(
          preference,
          this.byCodeMap.get(parentCode),
          parentCode,
          ''
        );
      }
      if (regional) return done(regional, 'regional_spanish', 1);
    }

    // Tier 2: global Spanish (also the destination for es-419, es-ES and missing regional names)
    if (preference !== 'en') {
      const globalName =
        (record?.es && record.es.trim()) ||
        (key ? this.globalSpanishCatalog.get(key)?.trim() : '') ||
        '';
      if (globalName) {
        const formattedGlobal =
          preference === 'es-AR' ? toArgentineTitleCase(globalName) : globalName;
        return done(formattedGlobal, 'global_spanish', 2);
      }
    }

    // Tier 3: English
    const englishName =
      (record?.en && record.en.trim()) ||
      (key ? this.englishCatalog.get(key)?.trim() : '') ||
      '';
    if (englishName) return done(englishName, 'english', 3);

    // CSV common name is an English fallback as well
    if (input.commonNameRaw && input.commonNameRaw.trim() && input.commonNameRaw !== 'Unnamed Taxon') {
      return done(input.commonNameRaw.trim(), 'english', 3);
    }

    // Tier 4: Scientific name fallback
    return done(scientificFallback, 'scientific', 4);
  }
}

/**
 * Resolver for taxonomic family common names (Spanish, English, Scientific).
 * Aligned with the 250 canonical families of eBird/Clements v2026.
 */
export class CentralizedFamilyNameResolver implements IFamilyNameResolver {
  private readonly bySciName = new Map<string, TaxonomyFamilyEntry>();
  private readonly byFamilyCode = new Map<string, TaxonomyFamilyEntry>();

  constructor(catalog?: TaxonomyFamiliesCatalogPayload | Readonly<Record<string, TaxonomyFamilyEntry>>) {
    if (catalog) {
      const families = 'families' in catalog ? catalog.families : catalog;
      for (const [sci, entry] of Object.entries(families)) {
        const sciKey = sci.toLowerCase().trim();
        const codeKey = (entry.familyCode || '').toLowerCase().trim();
        this.bySciName.set(sciKey, entry);
        if (codeKey) {
          this.byFamilyCode.set(codeKey, entry);
        }
      }
    }
  }

  public resolveFamilyName(
    familySciOrCode: string,
    locale: string = 'es'
  ): string {
    const raw = (familySciOrCode || '').trim();
    if (!raw) return raw;

    const lower = raw.toLowerCase();
    const entry = this.bySciName.get(lower) || this.byFamilyCode.get(lower);

    if (!entry) {
      return raw;
    }

    const isSpanish = locale.startsWith('es');
    if (isSpanish) {
      if (entry.es) {
        return locale === 'es-AR' ? toArgentineTitleCase(entry.es) : entry.es;
      }
      return entry.en || entry.scientificName;
    }
    if (locale === 'scientific') {
      return entry.scientificName;
    }
    return entry.en || entry.scientificName;
  }
}

/**
 * Factory that constructs a fully populated CentralizedSpeciesNameResolver from
 * the v2026 base catalog payload (English, global Spanish and Argentine Spanish).
 * Other regional variants are attached later through `registerRegionalCatalogByCode`.
 */
export function buildSpeciesNameResolverFromTaxonomy(
  speciesPayload: TaxonomySpeciesCatalogPayload
): CentralizedSpeciesNameResolver {
  const esArMap = new Map<string, string>();
  const globalSpanishMap = new Map<string, string>();
  const englishMap = new Map<string, string>();
  const byCodeMap = new Map<string, SpeciesCodeRecord>();
  const sciToCodeMap = new Map<string, string>();

  for (const [normSci, taxon] of Object.entries(speciesPayload.taxa)) {
    const key = normSci.toLowerCase().trim();
    if (taxon.es_AR) {
      esArMap.set(key, taxon.es_AR);
    }
    if (taxon.es) {
      globalSpanishMap.set(key, taxon.es);
    }
    if (taxon.en) {
      englishMap.set(key, taxon.en);
    }

    if (taxon.code) {
      const codeLower = taxon.code.toLowerCase().trim();
      if (key) {
        sciToCodeMap.set(key, codeLower);
      }
      if (taxon.sci) {
        sciToCodeMap.set(taxon.sci.toLowerCase().trim(), codeLower);
      }
      const parentCode = taxon.parent
        ? speciesPayload.taxa[taxon.parent]?.code?.toLowerCase().trim() ?? null
        : null;
      byCodeMap.set(codeLower, {
        es_AR: taxon.es_AR || null,
        es: taxon.es || null,
        en: taxon.en || null,
        sci: taxon.sci,
        parentCode,
        inheritsParentName: taxon.source === 'parent_species'
      });
    }
  }

  const regionalCatalogs = new Map<string, ReadonlyMap<string, string>>([
    ['es-AR', esArMap]
  ]);

  return new CentralizedSpeciesNameResolver({
    regionalCatalogs,
    globalSpanishCatalog: globalSpanishMap,
    englishCatalog: englishMap,
    byCodeMap,
    sciToCodeMap
  });
}

export const defaultSpeciesNameResolver: ISpeciesNameResolver =
  new CentralizedSpeciesNameResolver();

export const defaultFamilyNameResolver: IFamilyNameResolver =
  new CentralizedFamilyNameResolver();
