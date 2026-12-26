import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  deepMerge,
  enMessages,
  es419Messages,
  formatCountryName,
  formatDateRange,
  formatHtmlTemplate,
  formatMonthName,
  formatMonthRange,
  formatNumber,
  formatPercent,
  formatPlural,
  formatTemplate,
  getMessages,
  isSupportedLocale,
  SUPPORTED_LOCALES
} from '../../src/i18n';

describe('i18n Architecture & Formatting Helpers (Stage 1)', () => {
  describe('Locale Registry and Fallback', () => {
    it('registers both canonical "en" and "es-419" as supported locales', () => {
      expect(SUPPORTED_LOCALES).toContain('en');
      expect(SUPPORTED_LOCALES).toContain('es-419');
      expect(isSupportedLocale('en')).toBe(true);
      expect(isSupportedLocale('es-419')).toBe(true);
      expect(isSupportedLocale('fr')).toBe(false);
      expect(isSupportedLocale(null)).toBe(false);
      expect(DEFAULT_LOCALE).toBe('en');
    });

    it('returns the English dictionary when requested explicitly', () => {
      const messages = getMessages('en');
      expect(messages.locale).toBe('en');
      expect(messages.document.title).toBe(
        'eBird Wrapped – Year in Birding Story & MyEBirdData Visualizer'
      );
      expect(messages.document.description).toBe(
        'Turn your eBird ZIP or CSV export into a personalized year-in-birding story. Explore lifers, AVONET & IUCN standouts, birder archetypes, and shareable cards—100% private in-browser.'
      );
      expect(messages.landing.ctaLabel).toBe('Create your eBird Wrapped');
      expect(messages.cardFooter.disclaimer).toContain('independent project');
      expect(messages.player.shareLabel).toBe('Share');
    });

    it('returns the es-419 dictionary when requested', () => {
      const messages = getMessages('es-419');
      expect(messages.locale).toBe('es-419');
      expect(messages.document.title).toBe(
        'eBird Wrapped – Historia de tu año de pajareo y visualizador MyEBirdData'
      );
      expect(messages.document.description).toBe(
        'Convertí tu archivo ZIP o CSV de eBird en una historia personalizada de tu año en aves. Explorá lifers, destacados AVONET e IUCN, arquetipos y tarjetas compartibles—100% privado en tu navegador.'
      );
      expect(messages.landing.ctaLabel).toBeDefined();
      expect(messages.storyCards.time_well_spent.title).toBeDefined();
    });

    it('falls back cleanly to English when an unsupported or undefined locale is passed', () => {
      const fallbackFromInvalid = getMessages('de-DE');
      expect(fallbackFromInvalid.locale).toBe('en');

      const fallbackFromNull = getMessages(null);
      expect(fallbackFromNull.locale).toBe('en');

      const fallbackFromUndefined = getMessages(undefined);
      expect(fallbackFromUndefined.locale).toBe('en');
    });

    it('contains complete message schemas for all 20 story cards', () => {
      const messages = getMessages('en');
      const cards = messages.storyCards;

      expect(cards.your_year_in_feathers.title).toBe('Your Year in Feathers');
      expect(cards.your_year_in_feathers.noIndividualsCounted).toBe('No individuals counted');
      expect(cards.time_well_spent.title).toBe('Time Well Spent Outside');
      expect(cards.every_bird_counted.title).toBe('Every Bird Counted');
      expect(cards.unbroken_momentum.title).toBe('Unbroken Momentum');
      expect(cards.top_three_frequent.title).toBe('Top 3 Most Frequently Encountered');
      expect(cards.hours_and_trails.title).toBe('Your Dedication and Effort');
      expect(cards.biggest_flock.title).toBe('Biggest Flock');
      expect(cards.family_diversity.title).toBe('Family Diversity');
      expect(cards.ecological_insights.title).toBe('The Standouts');
      expect(cards.peak_discovery_month.title).toBe('Peak Discovery Month');
      expect(cards.first_and_final_lifer.title).toBe('LIFERS');
      expect(cards.where_you_looked_up.title).toBe('Where You Looked Up');
      expect(cards.favorite_patch.title).toBe('Favorite Patch');
      expect(cards.richest_hotspot.title).toBe('Richest Hotspot');
      expect(cards.most_active_month.title).toBe('Most Active Month');
      expect(cards.peak_species_day.title).toBe('Peak Species Day');
      expect(cards.most_productive_day.title).toBe('Most Productive Day');
      expect(cards.early_birder.title).toBe('Early Birder');
      expect(cards.night_owl.title).toBe('Night Owl');
      expect(messages.personalities.cardEyebrow).toBe('YOUR BIRDING SIGNATURE');
    });

    it('contains complete message schemas for player chrome and ingestion errors', () => {
      const messages = getMessages('en');

      expect(messages.player.viewportAriaLabel).toBe('eBird Wrapped Story Player');
      expect(messages.player.shareSuccessToast).toBe('Story card saved as PNG');
      expect(messages.player.shareErrorToast).toBe('Could not export story card image');
      expect(messages.cardFooter.disclaimer).toContain('independent project');

      expect(messages.errors.pleaseSelectValidFile).toContain('valid eBird export file');
      expect(messages.errors.zipCorrupted).toContain('corrupted');
      expect(messages.errors.missingRequiredColumnsTemplate).toContain('{cols}');
      expect(messages.errors.noValidDates).toBeTruthy();
      expect(messages.errors.insufficientDataForStories).toBeTruthy();

      const esMessages = getMessages('es-419');
      expect(esMessages.errors.noValidDates).toContain('fechas válidas');
      expect(esMessages.errors.insufficientDataForStories).toContain('suficiente actividad');
    });
  });

  describe('Lightweight Formatting Helpers', () => {
    it('formats numbers with locale calibration without heavy dependencies', () => {
      expect(formatNumber(1250, 'en')).toBe('1,250');
      // es-419 formats thousands separator cleanly
      const esFormatted = formatNumber(1250, 'es-419');
      expect(esFormatted).toMatch(/1[.,\s\u00A0\u202F]250/);

      expect(formatNumber(NaN)).toBe('0');
      expect(formatNumber(Infinity)).toBe('0');
    });

    it('formats percentages with locale calibration', () => {
      expect(formatPercent(42.567, 'en', 1)).toBe('42.6%');
      const esPercent = formatPercent(42.567, 'es-419', 1);
      expect(esPercent).toMatch(/42[.,]6%/);
      expect(formatPercent(NaN)).toBe('0%');
    });

    it('formats localized month names from month index 1..12', () => {
      expect(formatMonthName(1, 'en')).toBe('January');
      expect(formatMonthName(10, 'en')).toBe('October');
      expect(formatMonthName(12, 'en')).toBe('December');

      // es-419 capitalized standalone month names
      expect(formatMonthName(1, 'es-419')).toBe('Enero');
      expect(formatMonthName(5, 'es-419')).toBe('Mayo');
      expect(formatMonthName(10, 'es-419')).toBe('Octubre');

      expect(formatMonthName(0)).toBe('');
      expect(formatMonthName(13)).toBe('');
    });

    it('localizes ISO 3166-1 alpha-2 country names according to active locale', () => {
      expect(formatCountryName('US', 'United States', 'es-419')).toBe('Estados Unidos');
      expect(formatCountryName('US', 'United States', 'en')).toBe('United States');

      expect(formatCountryName('DO', 'Dominican Republic', 'es-419')).toBe('República Dominicana');
      expect(formatCountryName('DO', 'Dominican Republic', 'en')).toBe('Dominican Republic');

      expect(formatCountryName('BR', 'Brazil', 'es-419')).toBe('Brasil');
      expect(formatCountryName('BR', 'Brazil', 'en')).toBe('Brazil');

      // Handles lowercase codes and clean fallbacks
      expect(formatCountryName('br', 'Brazil', 'es-419')).toBe('Brasil');
      expect(formatCountryName(null, 'Custom Region', 'es-419')).toBe('Custom Region');
      expect(formatCountryName('INVALID', 'Fallback Country', 'es-419')).toBe('Fallback Country');
      expect(formatCountryName(null, null, 'es-419')).toBeNull();
    });

    it('formats month ranges according to locale', () => {
      expect(formatMonthRange(3, 10, 'en')).toBe('March to October');
      expect(formatMonthRange(5, 5, 'en')).toBe('May');
      expect(formatMonthRange(null, null, 'en')).toBe('Throughout the year');

      expect(formatMonthRange(3, 10, 'es-419')).toBe('Marzo a Octubre');
      expect(formatMonthRange(5, 5, 'es-419')).toBe('Mayo');
      expect(formatMonthRange(null, null, 'es-419')).toBe('A lo largo del año');
    });

    it('formats date ranges according to locale', () => {
      expect(formatDateRange(10, 14, 10, 14, 'en')).toBe('October 14');
      expect(formatDateRange(5, 1, 5, 20, 'en')).toBe('May 1 – May 20');
      expect(formatDateRange(null, null, null, null, 'en')).toBe('Throughout the year');

      expect(formatDateRange(10, 14, 10, 14, 'es-419')).toBe('14 de octubre');
      expect(formatDateRange(5, 1, 5, 20, 'es-419')).toBe('1 de mayo – 20 de mayo');
      expect(formatDateRange(null, null, null, null, 'es-419')).toBe('A lo largo del año');
    });

    it('handles grammatical plural counting without dependencies', () => {
      expect(formatPlural(1, 'lifer', 'lifers')).toBe('lifer');
      expect(formatPlural(0, 'lifer', 'lifers')).toBe('lifers');
      expect(formatPlural(5, 'lifer', 'lifers')).toBe('lifers');

      expect(formatPlural(1, 'especie', 'especies')).toBe('especie');
      expect(formatPlural(3, 'especie', 'especies')).toBe('especies');
    });

    it('interpolates plain text tokens accurately with formatTemplate', () => {
      const template = '{count} lifers added across {regions} regions in {year}';
      const output = formatTemplate(template, {
        count: 14,
        regions: 3,
        year: 2024
      });
      expect(output).toBe('14 lifers added across 3 regions in 2024');
    });

    it('escapes HTML safely and interpolates safe tokens with formatHtmlTemplate', () => {
      const template = 'Download from {link} & process {file}';
      const output = formatHtmlTemplate(template, {
        link: '<a href="https://ebird.org">eBird</a>',
        file: '<code>MyData.csv</code>'
      });
      // The template text "&" should be escaped to "&amp;", but token replacements stay unescaped
      expect(output).toContain('&amp;');
      expect(output).toContain('<a href="https://ebird.org">eBird</a>');
      expect(output).toContain('<code>MyData.csv</code>');
    });
  });

  describe('Deep Fallback for es-419 & Partial Locales', () => {
    it('merges nested dictionaries recursively without mutating either source', () => {
      const baseObj = {
        outer: 'base-outer',
        nested: {
          keepMe: 'base-nested-val',
          overrideMe: 'base-will-change',
          deeper: {
            leafA: 'base-leaf-a',
            leafB: 'base-leaf-b'
          }
        },
        list: ['base-item-1', 'base-item-2']
      };

      const overrideObj = {
        nested: {
          overrideMe: 'spanish-changed',
          deeper: {
            leafB: 'spanish-leaf-b'
          }
        },
        list: ['spanish-item-1']
      };

      const baseSnapshot = JSON.stringify(baseObj);
      const overrideSnapshot = JSON.stringify(overrideObj);

      const merged = deepMerge(baseObj, overrideObj);

      // Explicit overrides take precedence
      expect(merged.outer).toBe('base-outer');
      expect(merged.nested.keepMe).toBe('base-nested-val');
      expect(merged.nested.overrideMe).toBe('spanish-changed');
      expect(merged.nested.deeper.leafA).toBe('base-leaf-a');
      expect(merged.nested.deeper.leafB).toBe('spanish-leaf-b');

      // Arrays are replaced as whole units (not index-merged)
      expect(merged.list).toEqual(['spanish-item-1']);

      // Source objects are NOT mutated
      expect(JSON.stringify(baseObj)).toBe(baseSnapshot);
      expect(JSON.stringify(overrideObj)).toBe(overrideSnapshot);
    });

    it('handles undefined or null overrides safely', () => {
      const base = { a: 'hello', b: { c: 'world' } };
      expect(deepMerge(base, undefined)).toBe(base);
    });

    it('guarantees property-level fallback to English for es-419 without mutating enMessages or es419Messages', () => {
      const enTitleBefore = enMessages.document.title;
      const esTitleBefore = es419Messages.document.title;

      const resolved = getMessages('es-419');

      expect(resolved.locale).toBe('es-419');
      // Every top-level namespace is defined
      expect(resolved.document).toBeDefined();
      expect(resolved.landing).toBeDefined();
      expect(resolved.player).toBeDefined();
      expect(resolved.storyCards).toBeDefined();
      expect(resolved.personalities).toBeDefined();
      expect(resolved.infoPages).toBeDefined();

      // Explicitly defined values match
      expect(resolved.cardFooter.disclaimer).toBe(es419Messages.cardFooter.disclaimer);

      // Verify canonical English and raw Spanish dictionaries are untouched
      expect(enMessages.document.title).toBe(enTitleBefore);
      expect(es419Messages.document.title).toBe(esTitleBefore);
    });

    it('falls back to English when a nested property is missing in a partial dictionary', () => {
      // Create a mock partial dictionary with an override on title, omitting unitLabelIndividuals
      const partialDictionary = {
        locale: 'es-419',
        storyCards: {
          biggest_flock: {
            title: 'Bandada Más Grande'
            // unitLabelIndividuals, unitLabelLargestGathering, etc. are omitted
          }
        }
      };

      const result = deepMerge(enMessages, partialDictionary as unknown as Record<string, unknown>);

      // Translated property took precedence
      expect(result.storyCards.biggest_flock.title).toBe('Bandada Más Grande');
      // Untranslated / missing properties safely retained English fallback
      expect(result.storyCards.biggest_flock.eyebrow).toBe(enMessages.storyCards.biggest_flock.eyebrow);
      expect(result.storyCards.biggest_flock.unitLabelIndividuals).toBe(enMessages.storyCards.biggest_flock.unitLabelIndividuals);
      expect(result.storyCards.time_well_spent.title).toBe(enMessages.storyCards.time_well_spent.title);
    });
  });

  describe('Stage 2: Spanish (Latin America) Translation Quality & Editorial Verification', () => {
    it('provides complete translated coverage for all 19 quantitative story cards in es-419', () => {
      const esCards = es419Messages.storyCards;

      expect(esCards.your_year_in_feathers.title).toBe('Tu Año entre Plumas');
      expect(esCards.your_year_in_feathers.noIndividualsCounted).toBe('Sin conteos de individuos');
      expect(esCards.your_year_in_feathers.eyebrow).toBe('COLECCIÓN DE ESPECIES');
      expect(esCards.your_year_in_feathers.unitLabel).toBe('Especies Distintas');

      expect(esCards.time_well_spent.title).toBe('Tiempo al Aire Libre');
      expect(esCards.time_well_spent.eyebrow).toBe('DÍAS EN EL CAMPO');
      expect(esCards.time_well_spent.checklistsPillLabel).toBe('Listas Enviadas');

      expect(esCards.every_bird_counted.title).toBe('Todas las Aves Cuentan');
      expect(esCards.every_bird_counted.eyebrow).toBe('EL GRAN CONTEO Y ESPECIE MÁS OBSERVADA');

      expect(esCards.unbroken_momentum.title).toBe('Racha Imparable');
      expect(esCards.unbroken_momentum.eyebrow).toBe('RACHA DE DEDICACIÓN');

      expect(esCards.top_three_frequent.title).toBe('Las 3 Especies Más Observadas');
      expect(esCards.top_three_frequent.eyebrow).toBe('COMPAÑERAS MÁS FRECUENTES');

      expect(esCards.hours_and_trails.title).toBe('Tu Dedicación y Esfuerzo');
      expect(esCards.hours_and_trails.eyebrow).toBe('ESFUERZO EN EL CAMPO');

      expect(esCards.biggest_flock.title).toBe('La bandada más numerosa');
      expect(esCards.biggest_flock.eyebrow).toBe('Récord en una Sola Lista');

      expect(esCards.family_diversity.title).toBe('Diversidad de Familias');
      expect(esCards.family_diversity.eyebrow).toBe('LINAJES DE AVES');

      expect(esCards.ecological_insights.title).toBe('Tus Destacadas');
      expect(esCards.ecological_insights.eyebrow).toBe('DESTACADAS DEL ECOSISTEMA');

      expect(esCards.peak_discovery_month.title).toBe('Tu Mes de Más Descubrimientos');
      expect(esCards.peak_discovery_month.eyebrow).toBe('PROGRESIÓN DE LIFERS');

      expect(esCards.first_and_final_lifer.title).toBe('LIFERS');
      expect(esCards.first_and_final_lifer.eyebrow).toBe('TRAYECTORIA DE LIFERS');

      expect(esCards.where_you_looked_up.title).toBe('Dónde Estuviste Pajareando');
      expect(esCards.where_you_looked_up.eyebrow).toBe('HUELLA PAJARERA');

      expect(esCards.favorite_patch.title).toBe('Tu Lugar Más Visitado');
      expect(esCards.favorite_patch.eyebrow).toBe('LUGAR MÁS VISITADO');

      expect(esCards.richest_hotspot.title).toBe('Hotspot Más Diverso');
      expect(esCards.richest_hotspot.eyebrow).toBe('HOTSPOT DE BIODIVERSIDAD');

      expect(esCards.most_active_month.title).toBe('Tu Mes de Mayor Actividad');
      expect(esCards.most_active_month.eyebrow).toBe('RITMO ESTACIONAL');

      expect(esCards.peak_species_day.title).toBe('Tu Día Récord de Especies');
      expect(esCards.peak_species_day.eyebrow).toBe('EL BIG DAY');

      expect(esCards.most_productive_day.title).toBe('Tu Día Más Productivo');
      expect(esCards.most_productive_day.eyebrow).toBe('DÍA DE MAYOR CONTEO');

      expect(esCards.early_birder.title).toBe('A Primera Hora');
      expect(esCards.early_birder.eyebrow).toBe('PRIMERA LUZ EN EL CAMPO');

      expect(esCards.night_owl.title).toBe('Pajareo Nocturno');
      expect(esCards.night_owl.eyebrow).toBe('EN EL CAMPO TRAS EL ANOCHECER');
    });

    it('translates all six Birding Personality archetypes and Card 20 eyebrow in es-419', () => {
      const p = es419Messages.personalities;
      expect(p.cardEyebrow).toBe('TU SELLO PAJARERO');

      // 2.1 The Horizon Seeker
      expect(p.archetypes.horizon_seeker.title).toBe('El Explorador de Horizontes');
      expect(p.archetypes.horizon_seeker.subtitle).toBe('Siempre en Busca de Nuevos Destinos');
      expect(p.archetypes.horizon_seeker.descriptionTemplate).toBe(
        'La curiosidad te llevó a nuevos lugares en {year}. De un hábitat a otro, no dejaste pasar la oportunidad de explorar paisajes desconocidos y descubrir las aves que hacen único a cada lugar.'
      );

      // 2.2 The Life-List Pioneer
      expect(p.archetypes.life_list_pioneer.title).toBe('El Explorador de Nuevas Especies');
      expect(p.archetypes.life_list_pioneer.subtitle).toBe('Siempre en Busca de Lifers');
      expect(p.archetypes.life_list_pioneer.descriptionTemplate).toBe(
        'Cada nueva especie trajo un momento de emoción en {year}. Ya fuera explorando lugares conocidos o aventurándote en sitios nuevos, siempre buscaste sumar otro encuentro inolvidable a tu lista de vida.'
      );

      // 2.3 The Local Guardian
      expect(p.archetypes.local_guardian.title).toBe('El Guardián de su Territorio');
      expect(p.archetypes.local_guardian.subtitle).toBe('Fiel a sus Lugares de Siempre');
      expect(p.archetypes.local_guardian.descriptionTemplate).toBe(
        'Hay lugares a los que siempre dan ganas de volver. A lo largo de {year}, regresaste una y otra vez a tus sitios favoritos para observar aves, descubriendo los cambios estacionales, las especies conocidas y las sorpresas inesperadas que hacen que un lugar se sienta como propio.'
      );

      // 2.4 The Relentless Streaker
      expect(p.archetypes.relentless_streaker.title).toBe('El Pajarero Imparable');
      expect(p.archetypes.relentless_streaker.subtitle).toBe('La Pasión de Observar Día Tras Día');
      expect(p.archetypes.relentless_streaker.descriptionTemplate).toBe(
        'El pajareo se convirtió en parte de tu rutina diaria en {year}. Día tras día, encontraste tiempo para salir, observar y conectar con la naturaleza, transformando un simple hábito en una muestra extraordinaria de constancia y pasión.'
      );

      // 2.5 The Dawn & Dusk Sentinel
      expect(p.archetypes.dawn_dusk_sentinel.title).toBe('El Guardián del Alba y el Ocaso');
      expect(p.archetypes.dawn_dusk_sentinel.subtitle).toBe(
        'Disfrutando las Primeras y Últimas Luces del Día'
      );
      expect(p.archetypes.dawn_dusk_sentinel.descriptionTemplate).toBe(
        'Tus jornadas de pajareo a menudo comenzaban antes del amanecer o se extendían hasta bien entrada la noche. En {year}, encontraste momentos especiales en las horas más tranquilas del día, cuando aparecen aves diferentes y se viven encuentros únicos.'
      );

      // 2.6 The Mindful Naturalist
      expect(p.archetypes.mindful_naturalist.title).toBe('El Observador Sensible');
      expect(p.archetypes.mindful_naturalist.subtitle).toBe(
        'Descubriendo Maravillas en Cada Observación'
      );
      expect(p.archetypes.mindful_naturalist.descriptionTemplate).toBe(
        'Encontraste alegría en las pequeñas cosas a lo largo de {year}. Desde las aves que te visitan habitualmente hasta las sorpresas estacionales, te tomaste el tiempo para observar, apreciar y disfrutar las aves que te rodean, haciendo de cada observación parte de una conexión más profunda con la naturaleza.'
      );
    });

    it('verifies the 19 card titles in exact canonical player order', () => {
      const titles = [
        es419Messages.storyCards.your_year_in_feathers.title,
        es419Messages.storyCards.time_well_spent.title,
        es419Messages.storyCards.every_bird_counted.title,
        es419Messages.storyCards.unbroken_momentum.title,
        es419Messages.storyCards.top_three_frequent.title,
        es419Messages.storyCards.hours_and_trails.title,
        es419Messages.storyCards.biggest_flock.title,
        es419Messages.storyCards.family_diversity.title,
        es419Messages.storyCards.ecological_insights.title,
        es419Messages.storyCards.peak_discovery_month.title,
        es419Messages.storyCards.first_and_final_lifer.title,
        es419Messages.storyCards.where_you_looked_up.title,
        es419Messages.storyCards.favorite_patch.title,
        es419Messages.storyCards.most_active_month.title,
        es419Messages.storyCards.richest_hotspot.title,
        es419Messages.storyCards.most_productive_day.title,
        es419Messages.storyCards.peak_species_day.title,
        es419Messages.storyCards.early_birder.title,
        es419Messages.storyCards.night_owl.title
      ];

      expect(titles).toEqual([
        'Tu Año entre Plumas',
        'Tiempo al Aire Libre',
        'Todas las Aves Cuentan',
        'Racha Imparable',
        'Las 3 Especies Más Observadas',
        'Tu Dedicación y Esfuerzo',
        'La bandada más numerosa',
        'Diversidad de Familias',
        'Tus Destacadas',
        'Tu Mes de Más Descubrimientos',
        'LIFERS',
        'Dónde Estuviste Pajareando',
        'Tu Lugar Más Visitado',
        'Tu Mes de Mayor Actividad',
        'Hotspot Más Diverso',
        'Tu Día Más Productivo',
        'Tu Día Récord de Especies',
        'A Primera Hora',
        'Pajareo Nocturno'
      ]);
    });

    it('substitutes {year} correctly across all six personality narratives in es-419', () => {
      const year = 2024;
      const p = es419Messages.personalities.archetypes;
      const archetypes = [
        { key: 'horizon_seeker', data: p.horizon_seeker },
        { key: 'life_list_pioneer', data: p.life_list_pioneer },
        { key: 'local_guardian', data: p.local_guardian },
        { key: 'relentless_streaker', data: p.relentless_streaker },
        { key: 'dawn_dusk_sentinel', data: p.dawn_dusk_sentinel },
        { key: 'mindful_naturalist', data: p.mindful_naturalist }
      ];

      for (const { key, data } of archetypes) {
        const rendered = formatTemplate(data.descriptionTemplate, { year });
        expect(rendered, `Missing substituted year in ${key}`).toContain('2024');
        expect(rendered, `Unresolved {year} token in ${key}`).not.toContain('{year}');
      }
    });

    it('translates all four approved editorial sections with fidelity', () => {
      const info = es419Messages.infoPages;

      // About
      expect(info.about.title).toBe('Acerca de eBird Wrapped');
      expect(info.about.paragraphs.length).toBeGreaterThanOrEqual(3);
      expect(info.about.paragraphs[0]).toContain('eBird Wrapped fue creado como un proyecto personal');

      // How It Works
      expect(info.howItWorks.title).toBe('Cómo Funciona');
      expect(info.howItWorks.sections.length).toBeGreaterThanOrEqual(5);
      expect(info.howItWorks.sections[0]!.title).toContain('1. Descarga tus datos de eBird');

      // Terms & Conditions including Usage Analytics & Privacy
      expect(info.terms.title).toBe('Términos y Condiciones');
      expect(info.terms.usageAnalyticsAndPrivacy.title).toBe('Métricas de Uso y Privacidad');
      expect(info.terms.usageAnalyticsAndPrivacy.whatIsNeverTransmitted).toContain('nunca se transmiten');
    });

    it('contains approved bilingual 404 notFound copy in English and Spanish', () => {
      const en = enMessages.notFound;
      expect(en.number).toBe('404');
      expect(en.title).toBe('Looks like this bird flew the coop!');
      expect(en.description).toBe(
        "We couldn't find the page you're looking for. It may have flown somewhere else."
      );
      expect(en.button).toBe('Back to eBird Wrapped');
      expect(en.documentTitle).toBe('404: Page Not Found');

      const es = es419Messages.notFound;
      expect(es.number).toBe('404');
      expect(es.title).toBe('¡Parece que este pájaro levantó vuelo!');
      expect(es.description).toBe(
        'No encontramos la página que buscás. Puede que haya volado hacia otro lado.'
      );
      expect(es.button).toBe('Volver a eBird Wrapped');
      expect(es.documentTitle).toBe('404: Página no encontrada');
    });

    it('ensures template tokens in es-419 match English canonical templates exactly', () => {
      function extractTokens(str: string): string[] {
        const matches = str.match(/\{([a-zA-Z0-9_]+)\}/g);
        if (!matches) return [];
        return matches.map((m) => m.replace(/[{}]/g, '')).sort();
      }

      function compareTemplates(enVal: unknown, esVal: unknown, path: string) {
        if (typeof enVal === 'string' && typeof esVal === 'string') {
          if (enVal.includes('{')) {
            const enTokens = extractTokens(enVal);
            const esTokens = extractTokens(esVal);
            // Every token in English must exist in Spanish
            for (const token of enTokens) {
              expect(
                esTokens,
                `Missing token "{${token}}" at path "${path}" in es-419 template: "${esVal}" (expected from English: "${enVal}")`
              ).toContain(token);
            }
          }
        } else if (
          typeof enVal === 'object' &&
          enVal !== null &&
          typeof esVal === 'object' &&
          esVal !== null
        ) {
          for (const key of Object.keys(enVal)) {
            if (key in (esVal as Record<string, unknown>)) {
              compareTemplates(
                (enVal as Record<string, unknown>)[key],
                (esVal as Record<string, unknown>)[key],
                `${path}.${key}`
              );
            }
          }
        }
      }

      compareTemplates(enMessages.storyCards, es419Messages.storyCards, 'storyCards');
      compareTemplates(enMessages.personalities, es419Messages.personalities, 'personalities');
      compareTemplates(enMessages.temporal, es419Messages.temporal, 'temporal');
      compareTemplates(enMessages.landing, es419Messages.landing, 'landing');
    });
  });
});
