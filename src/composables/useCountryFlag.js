// Country name -> ISO 3166-1 alpha-2 code (lowercase for flag-icons)
const COUNTRY_CODES = {
  'China': 'cn',
  'United States of America': 'us',
  'United Kingdom': 'gb',
  'France': 'fr',
  'Germany': 'de',
  'Japan': 'jp',
  'South Korea': 'kr',
  'India': 'in',
  'Canada': 'ca',
  'Australia': 'au',
  'Russia': 'ru',
  'Israel': 'il',
  'Singapore': 'sg',
  'Switzerland': 'ch',
  'Italy': 'it',
  'Spain': 'es',
  'Finland': 'fi',
  'Austria': 'at',
  'Portugal': 'pt',
  'Turkey': 'tr',
  'Bulgaria': 'bg',
  'Czech Republic': 'cz',
  'Latvia': 'lv',
  'Lithuania': 'lt',
  'Sri Lanka': 'lk',
  'Hong Kong': 'hk',
  'United Arab Emirates': 'ae',
  'European Union': 'eu',
}

export function countryCode(name) {
  return COUNTRY_CODES[name] || ''
}

export function countryCodeUpper(name) {
  const code = COUNTRY_CODES[name]
  return code ? code.toUpperCase() : name || ''
}
