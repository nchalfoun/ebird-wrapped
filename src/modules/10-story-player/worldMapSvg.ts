/**
 * Static Local World Map SVG & Geographic Formatting Helpers (Cards 10, 12, 13, 14, 17, 18, 19)
 *
 * Renders an illustrated static world map heatmap highlighting countries with sightings
 * in a soft base tone and Top 3 countries by species richness in a stronger intensity
 * of the same color family against a neutral world backdrop, plus ISO 3166-2 subdivision
 * names and country flags. Never fabricates unconfirmed localities or cities.
 */

import { formatCountryName, type SupportedLocale } from '../../i18n';

export const ISO_SUBDIVISION_NAMES: Readonly<Record<string, string>> = {
  // Argentina
  'AR-B': 'Buenos Aires',
  'AR-C': 'Ciudad Autónoma de Buenos Aires',
  'AR-D': 'San Luis',
  'AR-E': 'Entre Ríos',
  'AR-M': 'Mendoza',
  'AR-N': 'Misiones',
  'AR-Q': 'Neuquén',
  'AR-R': 'Río Negro',
  'AR-S': 'Santa Fe',
  'AR-T': 'Tucumán',
  'AR-U': 'Chubut',
  'AR-V': 'Tierra del Fuego',
  'AR-X': 'Córdoba',
  'AR-Y': 'Jujuy',
  'AR-Z': 'Santa Cruz',
  // Bolivia
  'BO-B': 'El Beni',
  'BO-C': 'Cochabamba',
  'BO-L': 'La Paz',
  'BO-O': 'Oruro',
  'BO-P': 'Potosí',
  'BO-S': 'Santa Cruz',
  // Brazil
  'BR-MG': 'Minas Gerais',
  'BR-RJ': 'Rio de Janeiro',
  'BR-SP': 'São Paulo',
  // Belize
  'BZ-BZ': 'Belize',
  'BZ-CY': 'Cayo',
  'BZ-TOL': 'Toledo',
  // Canada
  'CA-AB': 'Alberta',
  'CA-BC': 'British Columbia',
  'CA-NL': 'Newfoundland and Labrador',
  'CA-ON': 'Ontario',
  'CA-QC': 'Quebec',
  'CA-YT': 'Yukon',
  // Colombia
  'CO-ANT': 'Antioquia',
  'CO-BOL': 'Bolívar',
  'CO-BOY': 'Boyacá',
  'CO-CAL': 'Caldas',
  'CO-CUN': 'Cundinamarca',
  'CO-DC': 'Distrito Capital',
  'CO-MAG': 'Magdalena',
  'CO-MET': 'Meta',
  'CO-QUI': 'Quindío',
  'CO-RIS': 'Risaralda',
  'CO-TOL': 'Tolima',
  'CO-VAC': 'Valle del Cauca',
  // Costa Rica
  'CR-A': 'Alajuela',
  'CR-C': 'Cartago',
  'CR-G': 'Guanacaste',
  'CR-H': 'Heredia',
  'CR-L': 'Limón',
  'CR-P': 'Puntarenas',
  'CR-SJ': 'San José',
  // Dominican Republic
  'DO-01': 'Distrito Nacional',
  'DO-10': 'Independencia',
  'DO-11': 'La Altagracia',
  'DO-12': 'La Romana',
  'DO-16': 'Pedernales',
  'DO-32': 'Santo Domingo',
  // France
  'FR-PAC': "Provence-Alpes-Côte d'Azur",
  // Ecuador
  'EC-A': 'Azuay',
  'EC-I': 'Imbabura',
  'EC-M': 'Manabí',
  'EC-N': 'Napo',
  'EC-P': 'Pichincha',
  'EC-W': 'Galápagos',
  // Guatemala
  'GT-BV': 'Baja Verapaz',
  'GT-GU': 'Guatemala',
  'GT-IZ': 'Izabal',
  'GT-PE': 'Petén',
  'GT-QZ': 'Quetzaltenango',
  'GT-SA': 'Sacatepéquez',
  'GT-SO': 'Sololá',
  'GT-SU': 'Suchitepéquez',
  // Honduras
  'HN-AT': 'Atlántida',
  'HN-CP': 'Copán',
  'HN-CR': 'Cortés',
  // Mexico
  'MX-BCN': 'Baja California',
  'MX-BCS': 'Baja California Sur',
  'MX-CHP': 'Chiapas',
  'MX-CMX': 'Ciudad de México',
  'MX-JAL': 'Jalisco',
  'MX-OAX': 'Oaxaca',
  'MX-PUE': 'Puebla',
  'MX-ROO': 'Quintana Roo',
  'MX-YUC': 'Yucatán',
  // Nicaragua
  'NI-GR': 'Granada',
  'NI-MN': 'Managua',
  'NI-RI': 'Rivas',
  // Panama
  'PA-2': 'Coclé',
  'PA-4': 'Chiriquí',
  'PA-8': 'Panamá',
  // Peru
  'PE-AMA': 'Amazonas',
  'PE-ARE': 'Arequipa',
  'PE-CUS': 'Cusco',
  'PE-LIM': 'Lima',
  'PE-LOR': 'Loreto',
  'PE-MDD': 'Madre de Dios',
  // Puerto Rico
  'PR-RG': 'Río Grande',
  'PR-SJ': 'San Juan',
  // El Salvador
  'SV-LI': 'La Libertad',
  'SV-SA': 'Santa Ana',
  'SV-SS': 'San Salvador',
  // United States
  'US-AK': 'Alaska',
  'US-AZ': 'Arizona',
  'US-CA': 'California',
  'US-CO': 'Colorado',
  'US-FL': 'Florida',
  'US-HI': 'Hawaii',
  'US-IL': 'Illinois',
  'US-NV': 'Nevada',
  'US-NY': 'New York',
  'US-OR': 'Oregon',
  'US-TN': 'Tennessee',
  'US-TX': 'Texas',
  'US-UT': 'Utah',
  'US-WA': 'Washington',
  'US-WY': 'Wyoming',
  // Venezuela
  'VE-A': 'Distrito Capital',
  'VE-B': 'Anzoátegui',
  'VE-C': 'Apure',
  'VE-D': 'Aragua',
  'VE-E': 'Barinas',
  'VE-F': 'Bolívar',
  'VE-G': 'Carabobo',
  'VE-I': 'Falcón',
  'VE-L': 'Mérida',
  'VE-M': 'Miranda',
  'VE-O': 'Nueva Esparta',
  'VE-T': 'Trujillo',
  'VE-V': 'Zulia',
  'VE-X': 'La Guaira',
  'VE-Y': 'Delta Amacuro'
};

/**
 * Converts a 2-letter ISO 3166-1 alpha-2 country code into its Unicode flag emoji.
 */
export function getCountryFlagEmoji(
  countryCode: string | null | undefined
): string {
  if (!countryCode || !/^[A-Za-z]{2}$/.test(countryCode.trim())) {
    return '🌐';
  }
  const upper = countryCode.trim().toUpperCase();
  const first = 0x1f1e6 + (upper.charCodeAt(0) - 65);
  const second = 0x1f1e6 + (upper.charCodeAt(1) - 65);
  return String.fromCodePoint(first, second);
}

/**
 * Resolves an ISO 3166-2 state/province code to a readable label without inventing
 * unconfirmed cities or counties.
 */
export function formatIsoRegionDisplay(
  stateProvinceCode: string | null | undefined
): string | null {
  if (!stateProvinceCode) return null;
  const clean = stateProvinceCode.trim().toUpperCase();
  if (!clean) return null;
  const knownName = ISO_SUBDIVISION_NAMES[clean];
  return knownName ? `${knownName} (${clean})` : clean;
}

/**
 * Formats confirmed geographic context from a checklist or observation without
 * fabricating localities when county is absent.
 */
export function formatFullGeographicContext(opts: {
  locationName?: string | null;
  county?: string | null;
  stateProvince?: string | null;
  stateProvinceCode?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  locale?: SupportedLocale;
}): string {
  const parts: string[] = [];
  if (opts.locationName && opts.locationName.trim().length > 0) {
    parts.push(opts.locationName.trim());
  }
  if (opts.county && opts.county.trim().length > 0) {
    parts.push(opts.county.trim());
  }
  const regionLabel = formatIsoRegionDisplay(
    opts.stateProvince ?? opts.stateProvinceCode
  );
  if (regionLabel) {
    parts.push(regionLabel);
  }
  const localizedCountryName = formatCountryName(
    opts.countryCode,
    opts.countryName,
    opts.locale
  );
  if (localizedCountryName) {
    const flag = getCountryFlagEmoji(opts.countryCode);
    const prefix = opts.countryCode ? `${flag} ` : '';
    parts.push(`${prefix}${localizedCountryName}`);
  } else if (opts.countryCode && opts.countryCode.trim().length > 0) {
    const flag = getCountryFlagEmoji(opts.countryCode);
    parts.push(`${flag} ${opts.countryCode.trim().toUpperCase()}`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Field Location';
}

interface CountryShapeDef {
  readonly code: string;
  readonly name: string;
  readonly path: string;
  readonly cx: number;
  readonly cy: number;
  readonly isBackdropCovered?: boolean;
}

const COUNTRY_SHAPES: readonly CountryShapeDef[] = [
  {
    code: 'CA',
    name: 'Canada',
    path: 'M72 42 L198 34 L224 66 L192 88 L104 86 L68 64 Z',
    cx: 146,
    cy: 64
  },
  {
    code: 'US',
    name: 'United States',
    path: 'M42 38 L66 36 L68 56 L42 54 Z M88 86 L194 88 L184 128 L138 134 L94 122 Z',
    cx: 142,
    cy: 108
  },
  {
    code: 'MX',
    name: 'Mexico',
    path: 'M102 124 L142 132 L156 154 L134 160 L108 144 Z',
    cx: 130,
    cy: 146
  },
  {
    code: 'BZ',
    name: 'Belize',
    path: 'M154 152 L160 152 L160 159 L154 159 Z',
    cx: 157,
    cy: 155
  },
  {
    code: 'GT',
    name: 'Guatemala',
    path: 'M146 156 L156 156 L156 164 L146 164 Z',
    cx: 151,
    cy: 160
  },
  {
    code: 'SV',
    name: 'El Salvador',
    path: 'M150 164 L158 164 L158 169 L150 169 Z',
    cx: 154,
    cy: 166
  },
  {
    code: 'HN',
    name: 'Honduras',
    path: 'M156 158 L168 158 L168 165 L156 165 Z',
    cx: 162,
    cy: 161
  },
  {
    code: 'NI',
    name: 'Nicaragua',
    path: 'M159 165 L170 165 L170 173 L159 173 Z',
    cx: 165,
    cy: 169
  },
  {
    code: 'CR',
    name: 'Costa Rica',
    path: 'M162 173 L172 173 L172 180 L162 180 Z',
    cx: 167,
    cy: 176
  },
  {
    code: 'PA',
    name: 'Panama',
    path: 'M172 176 L184 176 L184 183 L172 183 Z',
    cx: 178,
    cy: 179
  },
  {
    code: 'DO',
    name: 'Dominican Republic',
    path: 'M196 146 L208 146 L208 154 L196 154 Z',
    cx: 202,
    cy: 150
  },
  {
    code: 'PR',
    name: 'Puerto Rico',
    path: 'M211 148 L220 148 L220 155 L211 155 Z',
    cx: 215,
    cy: 151
  },
  {
    code: 'CO',
    name: 'Colombia',
    path: 'M180 176 L200 174 L204 198 L182 200 Z',
    cx: 192,
    cy: 188
  },
  {
    code: 'VE',
    name: 'Venezuela',
    path: 'M198 172 L226 174 L224 194 L202 194 Z',
    cx: 212,
    cy: 183
  },
  {
    code: 'EC',
    name: 'Ecuador',
    path: 'M174 198 L188 198 L188 212 L174 212 Z',
    cx: 181,
    cy: 205
  },
  {
    code: 'PE',
    name: 'Peru',
    path: 'M176 210 L198 210 L204 242 L182 242 Z',
    cx: 190,
    cy: 226
  },
  {
    code: 'BO',
    name: 'Bolivia',
    path: 'M202 226 L224 226 L224 252 L202 252 Z',
    cx: 213,
    cy: 239
  },
  {
    code: 'BR',
    name: 'Brazil',
    path: 'M202 194 L264 202 L258 258 L224 262 L204 226 Z',
    cx: 236,
    cy: 226
  },
  {
    code: 'CL',
    name: 'Chile',
    path: 'M192 244 L202 244 L204 316 L194 316 Z',
    cx: 198,
    cy: 280
  },
  {
    code: 'AR',
    name: 'Argentina',
    path: 'M202 252 L228 254 L216 318 L202 316 Z',
    cx: 213,
    cy: 284
  },
  {
    code: 'PY',
    name: 'Paraguay',
    path: 'M218 248 L232 248 L232 264 L218 264 Z',
    cx: 225,
    cy: 256
  },
  {
    code: 'UY',
    name: 'Uruguay',
    path: 'M226 268 L236 268 L236 278 L226 278 Z',
    cx: 231,
    cy: 273
  },
  {
    code: 'FK',
    name: 'Falkland Islands',
    path: 'M224 312 L234 312 L234 319 L224 319 Z',
    cx: 229,
    cy: 315
  },
  // Caribbean & Northern South America additions
  {
    code: 'CU',
    name: 'Cuba',
    path: 'M162 140 L188 142 L188 150 L162 148 Z',
    cx: 175,
    cy: 145
  },
  {
    code: 'JM',
    name: 'Jamaica',
    path: 'M176 153 L185 153 L185 158 L176 158 Z',
    cx: 180,
    cy: 155
  },
  {
    code: 'TT',
    name: 'Trinidad and Tobago',
    path: 'M226 172 L232 172 L232 178 L226 178 Z',
    cx: 229,
    cy: 175
  },
  {
    code: 'GY',
    name: 'Guyana',
    path: 'M222 178 L232 178 L232 196 L222 196 Z',
    cx: 227,
    cy: 187
  },
  {
    code: 'SR',
    name: 'Suriname',
    path: 'M232 180 L242 180 L242 196 L232 196 Z',
    cx: 237,
    cy: 188
  },
  // Europe
  {
    code: 'GB',
    name: 'United Kingdom',
    path: 'M314 58 L326 58 L326 76 L314 76 Z',
    cx: 320,
    cy: 67,
    isBackdropCovered: true
  },
  {
    code: 'IE',
    name: 'Ireland',
    path: 'M304 62 L313 62 L313 73 L304 73 Z',
    cx: 308,
    cy: 67,
    isBackdropCovered: true
  },
  {
    code: 'PT',
    name: 'Portugal',
    path: 'M312 86 L319 86 L319 102 L312 102 Z',
    cx: 315,
    cy: 94,
    isBackdropCovered: true
  },
  {
    code: 'ES',
    name: 'Spain',
    path: 'M319 84 L340 84 L338 103 L319 103 Z',
    cx: 329,
    cy: 93,
    isBackdropCovered: true
  },
  {
    code: 'FR',
    name: 'France',
    path: 'M326 68 L348 68 L346 88 L324 86 Z',
    cx: 336,
    cy: 78,
    isBackdropCovered: true
  },
  {
    code: 'DE',
    name: 'Germany',
    path: 'M348 62 L366 62 L366 80 L348 80 Z',
    cx: 357,
    cy: 71,
    isBackdropCovered: true
  },
  {
    code: 'IT',
    name: 'Italy',
    path: 'M352 84 L366 84 L372 104 L360 104 L352 90 Z',
    cx: 361,
    cy: 94,
    isBackdropCovered: true
  },
  {
    code: 'NL',
    name: 'Netherlands',
    path: 'M340 60 L348 60 L348 68 L340 68 Z',
    cx: 344,
    cy: 64,
    isBackdropCovered: true
  },
  {
    code: 'BE',
    name: 'Belgium',
    path: 'M338 68 L346 68 L346 74 L338 74 Z',
    cx: 342,
    cy: 71,
    isBackdropCovered: true
  },
  {
    code: 'CH',
    name: 'Switzerland',
    path: 'M346 78 L356 78 L356 85 L346 85 Z',
    cx: 351,
    cy: 81,
    isBackdropCovered: true
  },
  {
    code: 'NO',
    name: 'Norway',
    path: 'M342 38 L356 38 L352 60 L340 58 Z',
    cx: 348,
    cy: 49,
    isBackdropCovered: true
  },
  {
    code: 'SE',
    name: 'Sweden',
    path: 'M356 38 L370 38 L366 62 L354 62 Z',
    cx: 362,
    cy: 50,
    isBackdropCovered: true
  },
  {
    code: 'FI',
    name: 'Finland',
    path: 'M370 38 L384 38 L382 60 L368 60 Z',
    cx: 376,
    cy: 49,
    isBackdropCovered: true
  },
  {
    code: 'PL',
    name: 'Poland',
    path: 'M366 62 L386 62 L386 78 L366 78 Z',
    cx: 376,
    cy: 70,
    isBackdropCovered: true
  },
  {
    code: 'GR',
    name: 'Greece',
    path: 'M376 90 L390 90 L388 105 L376 105 Z',
    cx: 383,
    cy: 97,
    isBackdropCovered: true
  },
  // Africa & Middle East
  {
    code: 'MA',
    name: 'Morocco',
    path: 'M310 112 L332 112 L328 130 L308 130 Z',
    cx: 320,
    cy: 121,
    isBackdropCovered: true
  },
  {
    code: 'EG',
    name: 'Egypt',
    path: 'M372 114 L394 114 L394 136 L372 136 Z',
    cx: 383,
    cy: 125,
    isBackdropCovered: true
  },
  {
    code: 'KE',
    name: 'Kenya',
    path: 'M386 168 L404 168 L404 188 L386 188 Z',
    cx: 395,
    cy: 178,
    isBackdropCovered: true
  },
  {
    code: 'TZ',
    name: 'Tanzania',
    path: 'M380 188 L402 188 L400 208 L380 208 Z',
    cx: 391,
    cy: 198,
    isBackdropCovered: true
  },
  {
    code: 'ZA',
    name: 'South Africa',
    path: 'M352 238 L386 238 L382 266 L354 266 Z',
    cx: 369,
    cy: 252,
    isBackdropCovered: true
  },
  // Asia & Oceania
  {
    code: 'TR',
    name: 'Türkiye',
    path: 'M386 92 L416 92 L416 106 L386 106 Z',
    cx: 401,
    cy: 99,
    isBackdropCovered: true
  },
  {
    code: 'IN',
    name: 'India',
    path: 'M468 122 L502 122 L494 168 L472 166 Z',
    cx: 484,
    cy: 144,
    isBackdropCovered: true
  },
  {
    code: 'CN',
    name: 'China',
    path: 'M486 84 L568 84 L574 136 L502 136 L486 116 Z',
    cx: 530,
    cy: 110,
    isBackdropCovered: true
  },
  {
    code: 'TH',
    name: 'Thailand',
    path: 'M516 146 L534 146 L534 172 L516 172 Z',
    cx: 525,
    cy: 159,
    isBackdropCovered: true
  },
  {
    code: 'JP',
    name: 'Japan',
    path: 'M592 92 L610 92 L606 126 L590 126 Z',
    cx: 600,
    cy: 109,
    isBackdropCovered: true
  },
  {
    code: 'ID',
    name: 'Indonesia',
    path: 'M526 194 L584 194 L584 214 L526 214 Z',
    cx: 555,
    cy: 204,
    isBackdropCovered: true
  },
  {
    code: 'AU',
    name: 'Australia',
    path: 'M538 236 L608 234 L614 284 L546 288 Z',
    cx: 576,
    cy: 260,
    isBackdropCovered: true
  },
  {
    code: 'NZ',
    name: 'New Zealand',
    path: 'M626 286 L640 298 L632 306 L620 294 Z',
    cx: 630,
    cy: 296,
    isBackdropCovered: true
  }
];

/**
 * Renders a static SVG world map heatmap:
 * - Unvisited countries keep the calm neutral forest-slate tone.
 * - Countries with sightings (`visitedCountryCodes`) appear colored in a soft base amber.
 * - Top 3 countries by species richness (`topCountryCodes`) stand out with stronger
 *   intensity in the same color family.
 */
export function renderWorldMapSvg(
  visitedCountryCodes: readonly string[],
  topCountryCodes: readonly string[] = []
): string {
  const topSet = new Set(topCountryCodes.map((c) => c.trim().toUpperCase()));
  const visitedSet = new Set([
    ...visitedCountryCodes.map((c) => c.trim().toUpperCase()),
    ...topSet
  ]);

  const countryPathsHtml = COUNTRY_SHAPES.map((shape) => {
    const isTop = topSet.has(shape.code);
    const isVisited = visitedSet.has(shape.code);
    const fill = isVisited
      ? '#E8B85B'
      : shape.isBackdropCovered
        ? 'transparent'
        : '#2A473C';
    const fillOpacity = isTop
      ? '0.96'
      : isVisited
        ? '0.42'
        : shape.isBackdropCovered
          ? '0'
          : '0.65';
    const stroke = isTop
      ? '#F3F2E9'
      : isVisited
        ? '#E8B85B'
        : shape.isBackdropCovered
          ? 'none'
          : '#A9C86A';
    const strokeOpacity = isTop ? '0.95' : isVisited ? '0.72' : '0.28';
    const strokeWidth = isTop ? '1.7' : isVisited ? '1.2' : '0.9';
    const statusTitle = isTop
      ? ' — Top 3 by species'
      : isVisited
        ? ' — Sightings recorded'
        : '';

    return `
      <path
        d="${shape.path}"
        data-country-code="${shape.code}"
        data-visited="${isVisited ? 'true' : 'false'}"
        data-top-country="${isTop ? 'true' : 'false'}"
        fill="${fill}"
        fill-opacity="${fillOpacity}"
        stroke="${stroke}"
        stroke-opacity="${strokeOpacity}"
        stroke-width="${strokeWidth}"
        stroke-linejoin="round"
      >
        <title>${shape.name} (${shape.code})${statusTitle}</title>
      </path>
    `;
  }).join('');

  const visitedMarkersHtml = COUNTRY_SHAPES.filter((s) =>
    visitedSet.has(s.code)
  )
    .map((shape) => {
      const isTop = topSet.has(shape.code);
      if (isTop) {
        return `
      <g data-visited-pin="${shape.code}" data-top-pin="true">
        <circle cx="${shape.cx}" cy="${shape.cy}" r="5.5" fill="#E8B85B" fill-opacity="0.38" />
        <circle cx="${shape.cx}" cy="${shape.cy}" r="2.7" fill="#F3F2E9" stroke="#202B27" stroke-width="1" />
      </g>
    `;
      }
      return `
      <g data-visited-pin="${shape.code}" data-top-pin="false">
        <circle cx="${shape.cx}" cy="${shape.cy}" r="2" fill="#E8B85B" fill-opacity="0.85" stroke="#202B27" stroke-width="0.7" />
      </g>
    `;
    })
    .join('');

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 680 340"
      class="w-full h-auto rounded-2xl bg-[#102E24]/90 border border-[#A9C86A]/35 shadow-inner"
      role="img"
      aria-label="World map highlighting visited birding countries"
    >
      <!-- Subtle graticule lines -->
      <g stroke="#A9C86A" stroke-opacity="0.12" stroke-width="0.75" stroke-dasharray="3 3">
        <line x1="0" y1="90" x2="680" y2="90" />
        <line x1="0" y1="170" x2="680" y2="170" />
        <line x1="0" y1="250" x2="680" y2="250" />
        <line x1="170" y1="0" x2="170" y2="340" />
        <line x1="340" y1="0" x2="340" y2="340" />
        <line x1="510" y1="0" x2="510" y2="340" />
      </g>

      <!-- Neutral rest-of-world landmasses (Greenland, Europe, Africa, Asia, Oceania) -->
      <g fill="#2A473C" fill-opacity="0.55" stroke="#A9C86A" stroke-opacity="0.22" stroke-width="0.9" stroke-linejoin="round">
        <!-- Greenland -->
        <path d="M236 22 L288 18 L278 54 L242 52 Z" />
        <!-- Europe -->
        <path d="M318 46 L396 38 L414 82 L386 106 L322 104 L312 76 Z" />
        <!-- Africa -->
        <path d="M312 114 L388 114 L416 168 L392 262 L354 268 L334 198 L306 158 Z" />
        <!-- Asia -->
        <path d="M402 42 L612 46 L628 118 L576 174 L506 182 L448 152 L412 106 Z" />
        <!-- Southeast Asia & Islands -->
        <path d="M524 186 L582 192 L588 218 L532 216 Z" />
        <!-- Australia & New Zealand -->
        <path d="M538 236 L608 234 L614 284 L546 288 Z M626 286 L640 298 L632 306 L620 294 Z" />
      </g>

      <!-- Country polygons in the Americas & Caribbean -->
      <g>
        ${countryPathsHtml}
      </g>

      <!-- Highlighted markers on visited countries -->
      <g>
        ${visitedMarkersHtml}
      </g>
    </svg>
  `;
}
