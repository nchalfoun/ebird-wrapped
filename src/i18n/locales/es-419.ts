import type { LocaleMessages } from '../types';

export const es419Messages: LocaleMessages = {
  locale: 'es-419',
  document: {
    title: 'eBird Wrapped – Historia de tu año de pajareo y visualizador MyEBirdData',
    description:
      'Convertí tu archivo ZIP o CSV de eBird en una historia personalizada de tu año en aves. Explorá lifers, destacados AVONET e IUCN, arquetipos y tarjetas compartibles—100% privado en tu navegador.'
  },
  landing: {
    pageAriaLabel: 'Página de inicio de eBird Wrapped',
    skyAlt:
      'Cielo ilustrado con tucán, colibríes y aves volando entre follaje tropical y nubes',
    groundAlt:
      'Suelo tropical ilustrado con ave caminando por un sendero, vegetación tropical y colibrí junto a una flor',
    titleLines: ['Tu año. Tus aves.', 'Tu historia.'],
    subtitle: 'Tu año de pajareo transformado en una historia que vale la pena compartir.',
    ctaLabel: 'Crea tu eBird Wrapped',
    ctaLoadingLabel: 'Procesando tu archivo de eBird…',
    ctaAriaLabel:
      'Crea tu eBird Wrapped subiendo tu archivo ZIP o CSV exportado de eBird',
    demoCtaLabel: 'Ver Demo',
    demoCtaAriaLabel: 'Explora eBird Wrapped con datos de ejemplo',
    trustSignals: 'Gratis · No necesitás crear una cuenta',
    privacyStatement:
      'Tus datos de eBird se procesan directamente en tu navegador.',
    supportingBlockAriaLabel: 'Privacidad, créditos e información legal',
    resumeSessionTemplate: 'Continuar con tu historia →',
    resumeSessionWithYearTemplate: 'Continuar con tu historia de {year} →',
    uploadFallbackError:
      'No se pudo procesar el archivo seleccionado. Por favor sube una exportación oficial de eBird en formato .zip o .csv.'
  },
  footer: {
    navAriaLabel: 'Navegación al pie de página',
    copyrightTemplate: '{copyright} 2026 eBird Wrapped · por {author}',
    authorName: 'Noelia Chalfoun',
    authorUrl: '#/about',
    disclaimer:
      'eBird Wrapped es un proyecto independiente y no está afiliado, respaldado ni patrocinado por el Cornell Lab of Ornithology ni por eBird.',
    howItWorksLabel: 'Cómo Funciona',
    termsLabel: 'Términos y Condiciones',
    analyticsPreferencesLabel: 'Privacidad y Métricas',
    stickerAttributionTemplate: 'Stickers de aves: {link} por Huashu (CC BY 4.0).',
    stickerProjectName: 'huashu-bird-sticker',
    stickerProjectUrl: 'https://github.com/alchaincyf/huashu-bird-sticker'
  },
  notFound: {
    number: '404',
    title: '¡Parece que este pájaro levantó vuelo!',
    description: 'No encontramos la página que buscás. Puede que haya volado hacia otro lado.',
    button: 'Volver a eBird Wrapped',
    documentTitle: '404: Página no encontrada'
  },
  infoPages: {
    homeLabel: 'Inicio',
    homeAriaLabel: 'Volver al inicio',
    returnToStoryTemplate: 'Volver a la historia',
    returnToStoryWithYearTemplate: 'Volver a la historia de {year}',
    about: {
      title: 'Acerca de eBird Wrapped',
      paragraphs: [
        'eBird Wrapped fue creado como un proyecto personal, inspirado en dos cosas que me apasionan: observar aves y diseñar experiencias digitales.',
        'Al final de cada año, me gusta repasar los lugares que exploré, las especies con las que me encontré y los momentos que hicieron memorable cada salida de pajareo. Quería una forma divertida y visual de revivir esos recuerdos y compartir mi año de pajareo: algo parecido a un resumen de fin de año, pero pensado para observadores de aves.',
        'Así que decidí construirlo yo misma.',
        'Lo que comenzó como una manera de explorar mis propias estadísticas de eBird fue creciendo hasta convertirse en algo que quise compartir con toda la comunidad pajarera. Espero que otros observadores disfruten descubriendo su propio año de pajareo, celebrando sus logros y compartiendo sus descubrimientos y experiencias.',
        'eBird Wrapped es un proyecto independiente, creado con curiosidad, creatividad y mucho amor por las aves. Es completamente gratuito y espero que haga que el recuerdo de tu año sea un poco más especial.'
      ],
      moreAboutMeTitle: 'Más sobre mí',
      links: [
        {
          label: 'Portfolio',
          url: 'https://noeliachalfoun.com/'
        },
        {
          label: 'Instagram',
          url: 'https://www.instagram.com/noeliachalfoun'
        },
        {
          label: 'GitHub',
          url: 'https://github.com/nchalfoun'
        }
      ]
    },
    howItWorks: {
      title: 'Cómo Funciona',
      intro:
        'Transforma tus observaciones de eBird en un resumen visual de tu año de pajareo. Solo descarga tus datos, súbelos a eBird Wrapped y descubre tu año en aves.',
      sections: [
        {
          title: '1. Descarga tus datos de eBird',
          bodyTemplate:
            'Ingresa a {downloadLink}, haz clic en "Solicitar mis observaciones" y espera el correo de eBird. Cuando esté listo, descarga tu archivo ZIP.'
        },
        {
          title: '2. Sube tus datos',
          bodyTemplate:
            'Sube tu archivo oficial de eBird en formato {zipCode} o {csvCode}. eBird Wrapped procesa tus datos directamente en tu navegador: tus registros de observación, coordenadas y listas nunca salen de tu dispositivo.'
        },
        {
          title: '3. Elige tu idioma y nombres de aves',
          bodyTemplate:
            'Selecciona tu idioma preferido para la interfaz y los nombres regionales para las aves. Puedes cambiar estas preferencias en cualquier momento.'
        },
        {
          title: '4. Descubre tu año de pajareo',
          bodyTemplate:
            'Explora tus momentos destacados, desde días activos y rachas hasta hitos de especies, lifers, hotspots, diversidad regional y patrones estacionales.'
        },
        {
          title: '5. Comparte tu Wrapped',
          bodyTemplate:
            'Usa la opción de Compartir en cualquiera de las historias para descargar una imagen independiente en formato 9:16, lista para compartir en redes sociales o con amigos.'
        }
      ],
      ebirdDownloadUrl: 'https://ebird.org/downloadMyData',
      ebirdDownloadLabel: 'ebird.org/downloadMyData',
      languagePreferences: {
        interfaceLanguageLabel: 'Idioma de la interfaz',
        interfaceLanguageHint: 'Controla los menús, botones y textos de las historias.',
        interfaceLanguageOptions: {
          en: 'English',
          'es-419': 'Español'
        },
        commonNameLanguageLabel: 'Idioma de nombres comunes',
        commonNameLanguageHint: 'Controla los nombres comunes de las aves en tus historias.',
        commonNameLanguageOptions: {
          en: 'English',
          'es-419': 'Español (Global)',
          'es-AR': 'Español (Argentina)',
          'es-BO': 'Español (Bolivia)',
          'es-CL': 'Español (Chile)',
          'es-CR': 'Español (Costa Rica)',
          'es-CU': 'Español (Cuba)',
          'es-DO': 'Español (República Dominicana)',
          'es-EC': 'Español (Ecuador)',
          'es-ES': 'Español (España)',
          'es-HN': 'Español (Honduras)',
          'es-MX': 'Español (México)',
          'es-PA': 'Español (Panamá)',
          'es-PY': 'Español (Paraguay)',
          'es-PE': 'Español (Perú)',
          'es-PR': 'Español (Puerto Rico)',
          'es-UY': 'Español (Uruguay)',
          'es-VE': 'Español (Venezuela)',
          scientific: 'Científico (Latín)'
        },
        autoSaveNote: 'Tus preferencias se guardan automáticamente en este dispositivo.',
        regionalLoadingNote: 'Cargando nombres regionales de aves…',
        regionalErrorNote:
          'No se pudieron cargar los nombres regionales. Mostrando español global como respaldo.',
        regionalRetryLabel: 'Reintentar'
      }
    },
    terms: {
      title: 'Términos y Condiciones',
      intro: 'Al utilizar eBird Wrapped, aceptas los siguientes términos.',
      sections: [
        {
          title: 'Proyecto Independiente',
          bodyTemplate:
            'eBird Wrapped es un proyecto personal independiente creado por Noelia Chalfoun. No está afiliado, respaldado ni patrocinado por el Cornell Lab of Ornithology ni por eBird.'
        },
        {
          title: 'Procesamiento de Datos y Precisión de los Resultados',
          bodyTemplate:
            'Los archivos que subes se procesan localmente en tu dispositivo y nunca se transmiten a ningún servidor. Las estadísticas dependen de la integridad y precisión de los datos que provees en tu exportación de eBird y se presentan tal como están para disfrute personal.'
        },
        {
          title: 'Ilustraciones y Créditos',
          bodyTemplate:
            'Los stickers de aves con ilustraciones de especies provienen de la colección {stickerLink} de Huashu y se utilizan bajo la licencia Creative Commons Atribución 4.0 Internacional (CC BY 4.0).'
        }
      ],
      usageAnalyticsAndPrivacy: {
        title: 'Métricas de Uso y Privacidad',
        whatWeMeasure:
          'Con tu consentimiento, eBird Wrapped utiliza Google Analytics 4 para medir el uso general de la aplicación, como visitas a páginas, actividad de carga de archivos e interacciones con las historias. Google Signals y la personalización de anuncios están completamente desactivados.',
        whatIsNeverTransmitted:
          'Tus datos personales de eBird, incluyendo archivos subidos, nombres de archivo, especies, fechas, localidades, coordenadas, identificadores de listas y conteos de observaciones, nunca se transmiten a Google Analytics.',
        yourChoice:
          'Las métricas de uso opcionales ayudan a mejorar eBird Wrapped. Puedes decidir si deseas permitirlas y cambiar tu preferencia en cualquier momento.'
      },
      stickerCollectionName: 'huashu-bird-sticker',
      stickerCollectionUrl: 'https://github.com/alchaincyf/huashu-bird-sticker',
      backgroundsCredit: {
        bodyTemplate: 'Fondos creados con {backgroundsLink}.',
        linkLabel: 'Backgrounds Supply',
        linkUrl: 'https://backgrounds.supply/tools/spotify-wrapped-template'
      },
      contact: {
        title: 'Contacto y Enlaces',
        description:
          'eBird Wrapped es un proyecto independiente. Puedes conocer más sobre su desarrollo y conectar con su creadora a través de los siguientes enlaces:'
      }
    }
  },
  aboutDialog: {
    triggerLabel: 'Acerca de y Créditos',
    title: 'Acerca de y Créditos',
    closeAriaLabel: 'Cerrar Acerca de y Créditos'
  },
  analyticsConsent: {
    bannerAriaLabel: 'Consentimiento de métricas',
    bannerTitle: '¿Nos ayudas a mejorar eBird Wrapped?',
    bannerDescription:
      'Las métricas de uso opcionales (Google Analytics 4) ayudan a entender qué funciones se utilizan.',
    bannerPrivacyNote:
      'Tus datos personales de eBird, como archivos, especies, fechas, localidades o conteos, nunca se transmiten.',
    acceptLabel: 'Aceptar',
    declineLabel: 'Rechazar',
    settingsLinkLabel: 'Más información',
    statusLabelPrefix: 'Elección actual',
    statusPending: 'Aún sin decidir',
    statusGranted: 'Aceptado (métricas de uso habilitadas)',
    statusDeclined: 'Rechazado (métricas de uso deshabilitadas)',
    manageButtonLabel: 'Administrar preferencias de privacidad'
  },
  personalities: {
    cardEyebrow: 'TU SELLO PAJARERO',
    archetypes: {
      horizon_seeker: {
        title: 'El Explorador de Horizontes',
        subtitle: 'Siempre en Busca de Nuevos Destinos',
        descriptionTemplate:
          'La curiosidad te llevó a nuevos lugares en {year}. De un hábitat a otro, no dejaste pasar la oportunidad de explorar paisajes desconocidos y descubrir las aves que hacen único a cada lugar.',
        taglineTemplate:
          '{locations} lugares pajareros en {regionsCount} {regionsLabel} y {countriesCount} {countriesLabel}',
        regionSingular: 'región',
        regionPlural: 'regiones',
        countrySingular: 'país',
        countryPlural: 'países'
      },
      life_list_pioneer: {
        title: 'El Explorador de Nuevas Especies',
        subtitle: 'Siempre en Busca de Lifers',
        descriptionTemplate:
          'Cada nueva especie trajo un momento de emoción en {year}. Ya fuera explorando lugares conocidos o aventurándote en sitios nuevos, siempre buscaste sumar otro encuentro inolvidable a tu lista de vida.',
        taglineTemplate:
          '{newLifers} lifers ({liferSharePct}% de tus especies en {year})'
      },
      local_guardian: {
        title: 'El Guardián de su Territorio',
        subtitle: 'Fiel a sus Lugares de Siempre',
        descriptionTemplate:
          'Hay lugares a los que siempre dan ganas de volver. A lo largo de {year}, regresaste una y otra vez a tus sitios favoritos para observar aves, descubriendo los cambios estacionales, las especies conocidas y las sorpresas inesperadas que hacen que un lugar se sienta como propio.',
        taglineTemplate:
          '{topPatchSharePct}% de tus listas registradas en {locationName}',
        fallbackLocationName: 'tu sitio favorito'
      },
      relentless_streaker: {
        title: 'El Pajarero Imparable',
        subtitle: 'La Pasión de Observar Día Tras Día',
        descriptionTemplate:
          'El pajareo se convirtió en parte de tu rutina diaria en {year}. Día tras día, encontraste tiempo para salir, observar y conectar con la naturaleza, transformando un simple hábito en una muestra extraordinaria de constancia y pasión.',
        taglineTemplate:
          'Racha consecutiva de {longestStreak} días a lo largo de {activeDays} días activos'
      },
      dawn_dusk_sentinel: {
        title: 'El Guardián del Alba y el Ocaso',
        subtitle: 'Disfrutando las Primeras y Últimas Luces del Día',
        descriptionTemplate:
          'Tus jornadas de pajareo a menudo comenzaban antes del amanecer o se extendían hasta bien entrada la noche. En {year}, encontraste momentos especiales en las horas más tranquilas del día, cuando aparecen aves diferentes y se viven encuentros únicos.',
        taglineTemplate:
          'En el campo desde las {startTime} hasta las {endTime}'
      },
      mindful_naturalist: {
        title: 'El Observador Sensible',
        subtitle: 'Descubriendo Maravillas en Cada Observación',
        descriptionTemplate:
          'Encontraste alegría en las pequeñas cosas a lo largo de {year}. Desde las aves que te visitan habitualmente hasta las sorpresas estacionales, te tomaste el tiempo para observar, apreciar y disfrutar las aves que te rodean, haciendo de cada observación parte de una conexión más profunda con la naturaleza.',
        taglineTemplate:
          '{totalSpecies} especies observadas a lo largo de {activeDays} días activos'
      }
    }
  },
  demoBanner: {
    ariaLabel: 'Banner de modo demo',
    badge: 'Modo Demo',
    message: 'Explorando resumen con datos de ejemplo.',
    uploadOwnCta: 'Subir mi CSV',
    uploadOwnAriaLabel: 'Sube tu propio archivo CSV o ZIP de eBird'
  },
  player: {
    viewportAriaLabel: 'Reproductor de historias de eBird Wrapped',
    progressNavAriaLabel: 'Progreso de historias',
    progressSegmentAriaTemplate: 'Ir a la historia {idx} de {total}: {title}',
    livePositionTemplate: 'Historia {current} de {total}: {title}',
    homeAriaLabel: 'Volver al inicio',
    homeTitle: 'Volver al inicio',
    stageAriaLabel:
      'Área de navegación de historias. Toca el lado izquierdo para la historia anterior, el derecho para la siguiente o usa las flechas del teclado.',
    cardAriaLabel: 'Historia actual',
    shareAriaLabel: 'Compartir esta historia',
    shareLabel: 'Compartir',
    shareSavingLabel: 'Guardando…',
    shareSuccessToast: 'Historia guardada como imagen PNG',
    shareErrorToast: 'No se pudo exportar la imagen de la historia',
    cardYearAriaTemplate: 'Año de pajareo seleccionado: {year}',
    formatSelectorAriaLabel: 'Formato de exportación de la historia',
    formatStoryLabel: 'Story (9:16)',
    formatPostLabel: 'Post (4:5)'
  },
  cardFooter: {
    disclaimer: 'eBird Wrapped es un proyecto independiente, no afiliado con eBird.',
    websiteUrl: 'noeliachalfoun.com/ebirdwrapped'
  },
  temporal: {
    inProgressYearBadgeTemplate: '{year} Wrapped · Año en Curso',
    completedYearBadgeTemplate: '{year} eBird Wrapped',
    throughoutTheYear: 'A lo largo del año',
    duringTheYear: 'Durante el año',
    monthRangeTemplate: '{start} a {end}',
    dateRangeTemplate: '{start} – {end}',
    tiedLeader: 'Empate',
    tiedCountSuffixTemplate: ' · {count} empatadas',
    presenceOnlyChecklist: "Lista solo con presencia ('X')",
    zeroIndividuals: '0 individuos',
    presentX: 'Presente (X)',
    presenceRecord: 'registro de presencia',
    months: [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre'
    ]
  },
  errors: {
    pleaseSelectValidFile: 'Por favor selecciona un archivo de exportación de eBird válido (.zip o .csv).',
    fileEmptyTemplate: 'El archivo "{fileName}" está vacío (0 bytes).',
    fileTooLargeTemplate:
      'El archivo "{fileName}" ({sizeMb} MB) supera el límite máximo admitido en el navegador de 150 MB.',
    unsupportedFormatTemplate:
      'Formato de archivo no admitido para "{fileName}". Por favor sube tu exportación oficial de eBird en .zip o .csv.',
    zipCorrupted: 'El archivo ZIP subido está dañado o no se pudo descomprimir.',
    zipNoCsv: 'El archivo ZIP subido no contiene un archivo .csv de eBird válido.',
    zipReadErrorTemplate: 'No se pudo leer "{csvName}" dentro del archivo ZIP.',
    csvEmpty: 'El archivo CSV está vacío y no contiene registros de observación.',
    csvNoRows: 'El archivo CSV no contiene registros legibles de observación de eBird.',
    missingRequiredColumnsTemplate: 'Faltan columnas requeridas de la exportación de eBird: {cols}',
    noValidDates: 'El archivo no contiene observaciones con fechas válidas.',
    insufficientDataForStories: 'No hay suficiente actividad de observación para generar historias de Wrapped.'
  },
  storyCards: {
    your_year_in_feathers: {
      eyebrow: 'COLECCIÓN DE ESPECIES',
      title: 'Tu Año entre Plumas',
      unitLabel: 'Especies Distintas',
      firstSpeciesBadgeTemplate: 'PRIMERA ESPECIE DE {year}',
      mostObservedBadge: 'ESPECIE MÁS OBSERVADA',
      finalSpeciesBadgeTemplate: 'ÚLTIMA ESPECIE DE {year}',
      checklistsMetricLabel: 'listas',
      firstObservedDateTemplate: 'primera observación: {date}',
      recordedDateTemplate: 'registrada el {date}',
      firstSpeciesFallback: 'Primera especie',
      mostSeenSpeciesFallback: 'Especie más numerosa',
      lastSpeciesFallback: 'Última especie',
      activeDaysPillLabel: 'Días Activos',
      speciesPerActiveDayPillLabel: 'Especies / Día Activo',
      lifersPillLabel: 'Lifers',
      theBeginningBadge: 'El Comienzo',
      mostSeenBadge: 'Especie Más Numerosa',
      theFinalChapterBadge: 'El Capítulo Final',
      firstObservationMetricLabel: 'Primera observación',
      mostSeenIndividualsMetricLabel: 'Individuos contados',
      finalObservationMetricLabel: 'Observación final',
      individualsUnitLabel: 'individuos',
      noIndividualsCounted: 'Sin conteos de individuos'
    },
    time_well_spent: {
      eyebrow: 'DÍAS EN EL CAMPO',
      title: 'Tiempo al Aire Libre',
      narrativeTemplate:
        'Saliste a observar aves en {activeDays} de {totalDays} días del calendario ({pct}% de {year}), con actividad de {spanLabel}.',
      unitLabelTemplate: 'Días Activos de Pajareo ({pct}% del Año)',
      activeSpanPillTemplate: 'Actividad: {spanLabel}',
      checklistsPillLabel: 'Listas Enviadas',
      distinctSpeciesPillLabel: 'Especies Distintas',
      individualsCountedPillLabel: 'Individuos Contados',
      presenceExclusionNoteTemplate:
        "Individuos Contados excluye {count} registros solo con presencia ('X')."
    },
    every_bird_counted: {
      eyebrow: 'EL GRAN CONTEO Y ESPECIE MÁS OBSERVADA',
      title: 'Todas las Aves Cuentan',
      unitLabel: 'Individuos Contados',
      mostAbundantBadge: 'ESPECIE MÁS NUMEROSA',
      mostSeenByIndividualCountBadge: 'ESPECIE MÁS NUMEROSA',
      topSpeciesTiedBadgeTemplate: 'ESPECIES LÍDERES ({count} EMPATADAS)',
      individualsRecordedLabel: 'individuos contados',
      presenceRecordLabel: 'registro de presencia',
      activeDaysTemplate: '{count} {daysLabel}',
      daySingular: 'día',
      dayPlural: 'días',
      noIndividualsCounted: 'Sin conteos de individuos'
    },
    unbroken_momentum: {
      eyebrow: 'RACHA DE DEDICACIÓN',
      title: 'Racha Imparable',
      narrativeTemplate:
        'Tu racha continua de pajareo diario más larga alcanzó {streakDays} días calendario consecutivos ({streakDatesLabel}).',
      unitLabel: 'Racha Consecutiva Más Larga',
      heroValueTemplate: '{count} días'
    },
    top_three_frequent: {
      eyebrow: 'COMPAÑERAS MÁS FRECUENTES',
      title: 'Las 3 Especies Más Observadas',
      narrativeAllThreeSameTemplate:
        '{speciesList} compartieron el primer lugar, presentes en {count} de tus listas en {year} ({pct}% de tus listas).',
      narrativeTiedLeaderTemplate:
        'Empatadas como tus compañeras más frecuentes, presentes en {count} listas cada una.',
      narrativeSingleLeaderTemplate:
        'El ave que más fielmente te acompañó a lo largo de tus listas de {year}.',
      unitLabelTemplate: '{pct}% de Frecuencia en Listas',
      heroValueTemplate: '{count} listas',
      supportingTemplate: '{checklistsCount} listas registradas en {year}',
      supportingTiedTemplate: 'Compartido entre {count} especies líderes empatadas',
      supportingSingleLeaderTemplate: 'Liderado por {commonName} ({speciesBinomial})',
      percentOfListsTemplate: '{pct}% de tus listas',
      listAriaLabel: 'Las 3 especies observadas con mayor frecuencia',
      checklistsBadgeTemplate: '{count} {checklistsLabel}',
      checklistSingular: 'lista',
      checklistPlural: 'listas',
      tiedBadge: 'Empate'
    },
    hours_and_trails: {
      eyebrow: 'ESFUERZO EN EL CAMPO',
      title: 'Tu Dedicación y Esfuerzo',
      fieldHoursUnit: 'Horas de Campo',
      totalBirdingTimeUnit: 'Tiempo Total de Pajareo',
      checklistDurationUnit: 'Duración de Listas',
      totalDistanceUnit: 'Distancia Total Recorrida',
      hoursValueTemplate: '{count} h',
      longestSessionBadge: 'MÁS TIEMPO EN UNA SALIDA',
      farthestOutingBadge: 'MAYOR DISTANCIA EN UNA SALIDA',
      longestSessionMetricLabel: 'salida más larga',
      singleOutingMetricLabel: 'en una sola salida',
      minutesTemplate: '{count} min',
      coverageNoteTemplate:
        'Refleja listas con duración registrada ({durationPct}%) y distancia ({distancePct}%).',
      recordedLocationFallback: 'Localidad pajarera registrada'
    },
    biggest_flock: {
      eyebrow: 'Récord en una Sola Lista',
      title: 'La bandada más numerosa',
      unitLabelIndividuals: 'individuos',
      unitLabelLargestGathering: 'Mayor Concentración de una Sola Especie',
      tiedRecordIndicator: 'Récord Empatado'
    },
    family_diversity: {
      eyebrow: 'LINAJES DE AVES',
      title: 'Diversidad de Familias',
      unitLabel: 'Familias de Aves Registradas',
      listAriaLabel: 'Principales familias de aves observadas',
      familySingular: 'familia',
      familyPlural: 'familias',
      speciesBadgeTemplate: '{count} {speciesLabel}',
      checklistsBadgeTemplate: '{count} {checklistsLabel}',
      speciesSingular: 'especie',
      speciesPlural: 'especies',
      checklistSingular: 'lista',
      checklistPlural: 'listas',
      fallbackFamilyGroup: 'Familia de Aves'
    },
    ecological_insights: {
      eyebrow: 'DESTACADAS DEL ECOSISTEMA',
      title: 'Tus Destacadas',
      standoutSpeciesUnit: 'Especies Destacadas',
      standoutCategoriesUnit: 'Categorías Destacadas',
      standoutCategoriesUnitSingular: 'Especie Destacada',
      standoutCategoriesUnitPlural: 'Categorías Destacadas',
      tinyWonderCategory: 'Pequeña Maravilla',
      giantCategory: 'Gigante',
      travelerCategory: 'Viajera',
      conservationWatchCategory: 'Conservación',
      migratoryAttribute: 'Migratoria',
      partiallyMigratoryAttribute: 'Parcialmente migratoria',
      conservationLabels: {
        CR: 'En Peligro Crítico',
        EN: 'En Peligro',
        VU: 'Vulnerable',
        NT: 'Casi Amenazada'
      },
      inferredFootnote: '*Rasgo inferido (Huashu).'
    },
    peak_discovery_month: {
      eyebrow: 'PROGRESIÓN DE LIFERS',
      title: 'Tu Mes de Más Descubrimientos',
      unitLabelTemplate: '{count} {lifersLabel} Sumados',
      supportingTemplate: '{total} {lifersLabel} registrados en total',
      liferSingular: 'Lifer',
      liferPlural: 'Lifers',
      chartHeading: 'Lifers por Mes',
      chartTitle: 'Lifers Sumados por Mes (Enero–Diciembre)',
      tooltipTemplate: '{month}: +{count} lifers ({cumulative} acumulados)'
    },
    first_and_final_lifer: {
      eyebrow: 'TRAYECTORIA DE LIFERS',
      title: 'LIFERS',
      narrativeBaselineTemplate:
        'Tu primer año en eBird: cada especie en {year} sumó a tu lista de vida, desde tu primer avistamiento hasta el último.',
      narrativeEstablishedTemplate:
        'Desde tu primer lifer de {year} hasta el hito final, celebrando las aves que ampliaron tu lista de vida.',
      unitLabel: 'Nuevas Especies Registradas',
      firstLiferBadge: 'PRIMER LIFER DEL AÑO',
      finalLiferBadge: 'ÚLTIMO LIFER DEL AÑO',
      firstLiferBadgeTemplate: 'PRIMER LIFER DE {year}',
      finalLiferBadgeTemplate: 'ÚLTIMO LIFER DE {year}',
      singleLiferBadgeTemplate: 'LIFER DE {year}',
      observedOnTemplate: 'observado el {date}',
      inauguralYearBaselineTemplate:
        'Primera y última especie registradas en tu año inaugural exportado ({year}).'
    },
    where_you_looked_up: {
      eyebrow: 'HUELLA PAJARERA',
      title: 'Dónde Estuviste Pajareando',
      locationSingular: 'lugar',
      locationPlural: 'lugares',
      regionSingular: 'región',
      regionPlural: 'regiones',
      countrySingular: 'país',
      countryPlural: 'países',
      unitLabelTemplate: '{regionsCount} Regiones · {locationsCount} Lugares',
      unitLabelFullTemplate: '{regionsCount} {regionsLabel}. {countriesCount} {countriesLabel}.',
      unitLabelFallbackTemplate: 'Registrado en {year}',
      mapAriaLabel: 'Mapa mundial destacando los países visitados para observar aves',
      listAriaLabel: 'Principales países por especies observadas',
      legendOneCountry: '1 país',
      legendTwoCountries: '2 países',
      legendTopThree: 'Top 3',
      tooltipTopThree: ' — Top 3 en especies',
      tooltipRecorded: ' — Observaciones registradas',
      speciesBadgeTemplate: '{count} especies',
      checklistsBadgeTemplate: '{count} {checklistsLabel}',
      lifersBadgeTemplate: '{count} {lifersLabel}',
      checklistSingular: 'lista',
      checklistPlural: 'listas',
      liferSingular: 'lifer',
      liferPlural: 'lifers'
    },
    favorite_patch: {
      eyebrow: 'LUGAR MÁS VISITADO',
      title: 'Tu Lugar Más Visitado',
      unitLabelTemplate: '{count} {visitLabel} en {year}',
      visitSingular: 'Visita',
      visitPlural: 'Visitas',
      visitCountSingular: 'visita',
      visitCountPlural: 'visitas',
      primaryBadgeLabel: 'Visitas Totales',
      secondaryBadgeLabel: 'Listas',
      mostFrequentSpeciesBadge: 'ESPECIE MÁS REGISTRADA',
      patchLocationBadge: 'UBICACIÓN DEL SITIO',
      checklistsMetricLabel: 'listas',
      countryMetricLabel: 'País',
      fallbackPatchName: 'Sitio pajarero favorito',
      visitedDateRangeTemplate: '{dateRange}',
      checklistSingular: 'lista',
      checklistPlural: 'listas'
    },
    richest_hotspot: {
      eyebrow: 'HOTSPOT DE BIODIVERSIDAD',
      title: 'Hotspot Más Diverso',
      unitLabelTemplate: '{count} Especies Distintas Registradas',
      primaryBadgeLabel: 'Especies Distintas Registradas',
      secondaryBadgeLabel: 'Listas Registradas',
      mostAbundantSpeciesBadge: 'ESPECIE MÁS ABUNDANTE EN ESTE HOTSPOT',
      topSpeciesBadge: 'Especies Destacadas',
      topSpeciesRankBadgeTemplate: 'ESPECIE #{rank}',
      individualsMetricLabel: 'individuos',
      speciesBadgeTemplate: '{count} especies',
      visitedDateRangeTemplate: '{dateRange}',
      fallbackHotspotName: 'Hotspot más biodiverso'
    },
    most_active_month: {
      eyebrow: 'RITMO ESTACIONAL',
      title: 'Tu Mes de Mayor Actividad',
      unitLabelTemplate: '{count} Listas Enviadas',
      supportingTemplate: '{count} especies distintas registradas',
      chartHeading: 'Listas por Mes',
      chartTitle: 'Listas Mensuales (Enero–Diciembre)',
      tooltipTemplate: '{month}: {checklists} listas, {species} especies'
    },
    peak_species_day: {
      eyebrow: 'EL BIG DAY',
      title: 'Tu Día Récord de Especies',
      heroValueTemplate: '{count} especies',
      unitLabelTemplate: 'Registrado el {date}',
      supportingTemplate: '{checklists} listas en {locations} localidades',
      primaryBadgeLabel: 'Pico de Especies',
      secondaryBadgeLabel: 'Listas',
      mostAbundantBadge: 'ESPECIE MÁS NUMEROSA',
      mostAbundantDayBadge: 'ESPECIE MÁS NUMEROSA',
      mostAbundantDayTiedBadgeTemplate: 'ESPECIES MÁS NUMEROSAS ({count} EMPATADAS)',
      bigDayLifersBadge: 'LIFERS EN EL BIG DAY',
      lifersOnPeakDayBadge: 'LIFERS EN EL BIG DAY',
      newLiferSingular: 'Lifer',
      newLiferPlural: 'Lifers',
      firstEverLifeObsSubtitle: 'Nuevas adiciones a tu lista de vida',
      multipleHotspotsTemplate: '{count} localidades · {date}',
      checklistSingular: 'lista',
      checklistPlural: 'listas',
      presenceListsTemplate: '{count} listas',
      presenceRecordsMetricLabel: 'registros de presencia',
      individualsMetricLabel: 'individuos'
    },
    most_productive_day: {
      eyebrow: 'DÍA DE MAYOR CONTEO',
      title: 'Tu Día Más Productivo',
      heroValueTemplate: '{count} aves',
      unitLabelTemplate: 'Registrado el {date}',
      supportingTemplate:
        '{species} especies en {checklists} {checklistsLabel}',
      checklistSingular: 'lista',
      checklistPlural: 'listas',
      primaryBadgeLabel: 'Total del Día',
      secondaryBadgeLabel: 'Diversidad del Día',
      secondaryBadgeValueTemplate: '{species} especies · {checklists} {checklistsLabel}',
      largestFlockBadge: 'BANDADA MÁS GRANDE ESE DÍA',
      flockSizeMetricLabel: 'tamaño de bandada',
      mostProductiveHotspotBadge: 'HOTSPOT MÁS PRODUCTIVO',
      checklistsMetricLabel: 'Listas',
      fallbackLocationName: 'Localidad pajarera registrada'
    },
    early_birder: {
      eyebrow: 'PRIMERA LUZ EN EL CAMPO',
      title: 'A Primera Hora',
      unitLabelTemplate: 'Inicio de Lista Más Temprano · {date}',
      supportingTemplate: '{species} · {individualsLabel}',
      primaryBadgeLabel: 'Diversidad de la Lista',
      secondaryBadgeLabel: 'Abundancia de la Lista',
      speciesBadgeTemplate: '{count} especies',
      topSpeciesBadge: 'ESPECIE MÁS NUMEROSA',
      topSpeciesTiedBadgeTemplate: 'ESPECIES MÁS NUMEROSAS ({count} EMPATADAS)',
      firstLightLocationBadge: 'Lugar',
      dawnLocationBadge: 'Lugar',
      locationDateAtTimeTemplate: '{date} a las {time}',
      countryMetricLabel: 'País',
      fallbackLocationName: 'Sitio pajarero matutino'
    },
    night_owl: {
      eyebrow: 'EN EL CAMPO TRAS EL ANOCHECER',
      title: 'Pajareo Nocturno',
      unitLabelTemplate: 'Inicio de Lista Más Tardío · {date}',
      supportingTemplate: '{species} · {individualsLabel}',
      primaryBadgeLabel: 'Diversidad de la Lista',
      secondaryBadgeLabel: 'Abundancia de la Lista',
      speciesBadgeTemplate: '{count} especies',
      topSpeciesBadge: 'ESPECIE MÁS NUMEROSA',
      topSpeciesTiedBadgeTemplate: 'ESPECIES MÁS NUMEROSAS ({count} EMPATADAS)',
      nocturnalLocationBadge: 'Lugar',
      locationDateAtTimeTemplate: '{date} a las {time}',
      countryMetricLabel: 'País',
      fallbackLocationName: 'Sitio pajarero nocturno'
    }
  },
  wrappedCards: {
    intro: {
      headlineTemplate: '¡Tu eBird Wrapped {year} está listo!',
      subtitle: 'Explora tu año de pajareo'
    },
    total_lifers: {
      eyebrow: '¡BUEN TRABAJO!',
      label: 'nuevos lifers',
      baselineNote:
        'Según tu historial exportado de eBird (primer año registrado en este archivo).',
      yoyMoreTemplate: '{pct}% más que en {year}',
      yoyFewerTemplate: '{pct}% menos que en {year}',
      yoySameTemplate: 'Igual que en {year}'
    },
    total_species: {
      eyebrow: '¡QUÉ OJO!',
      label: 'especies diferentes registradas',
      avgConclusionTemplate:
        'Un promedio de {avg} especies por día activo de pajareo.'
    },
    total_birding_time: {
      eyebrow: '¡ESO ES DEDICACIÓN!',
      label: 'horas dedicadas al pajareo'
    },
    total_distance_traveled: {
      eyebrow: '¡QUÉ RECORRIDO!',
      label: 'kilómetros recorridos pajareando'
    },
    longest_session: {
      eyebrow: '¡ENFOQUE TOTAL!',
      label: 'minutos en tu sesión más larga de pajareo'
    },
    single_outing: {
      eyebrow: '¡IMPRESIONANTE!',
      label: 'kilómetros en tu salida de mayor distancia'
    },
    checklists_submitted: {
      eyebrow: '¡TODO BIEN REGISTRADO!',
      label: 'listas enviadas',
      individualsRecordedSingular: '1 individuo registrado',
      individualsRecordedPluralTemplate: '{count} individuos registrados'
    },
    unbroken_momentum: {
      eyebrow: '¡IMPARABLE!',
      label: 'días seguidos pajareando'
    },
    time_well_spent: {
      singleMonthSpanTemplate: 'En {month}',
      multiMonthSpanTemplate: 'De {startMonth} a {endMonth}',
      unitLabel: 'días activos de observación',
      pctConclusionTemplate: 'Estuviste pajareando el {pct} del año'
    },
    diurnal: {
      speciesSingular: '1 especie',
      speciesPlural: '{count} especies',
      individualsSingular: '1 individuo',
      individualsPlural: '{count} individuos',
      presenceOnlyLabel: 'Lista con registros de presencia',
      presenceRecordLabel: 'registro de presencia'
    },
    tiny_wonder: {
      title: 'Pequeña Maravilla',
      unitGrams: 'g'
    },
    the_giant: {
      title: 'El Gigante',
      unitKilograms: 'kg'
    },
    every_bird_counted: {
      title: '¡NUNCA PERDISTE LA CUENTA!',
      unitLabel: 'individuos contados'
    },
    top_three_frequent: {
      title: 'Especies Más Observadas'
    },
    first_lifer: {
      title: 'Primer Lifer'
    },
    last_lifer: {
      title: 'Último Lifer'
    },
    first_bird_of_year: {
      title: 'Primera Especie Registrada',
      individualSingular: 'individuo',
      individualPlural: 'individuos',
      presenceRecordLabel: 'registro de presencia'
    },
    last_bird_of_year: {
      title: 'Última Especie Registrada'
    },
    most_productive_day: {
      title: '¡PARA EL RECUERDO!'
    }
  }
};
