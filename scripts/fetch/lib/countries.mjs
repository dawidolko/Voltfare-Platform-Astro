/*
 * The EU member states the site covers, keyed by the two-letter codes the
 * Weekly Oil Bulletin uses. Eurostat writes Greece as EL, so it is mapped to GR
 * here and every snapshot uses one set of codes. The currency is the one prices
 * are shown in when the visitor picks that country.
 */

export const COUNTRIES = {
  AT: 'EUR',
  BE: 'EUR',
  BG: 'EUR',
  CY: 'EUR',
  CZ: 'CZK',
  DE: 'EUR',
  DK: 'DKK',
  EE: 'EUR',
  ES: 'EUR',
  FI: 'EUR',
  FR: 'EUR',
  GR: 'EUR',
  HR: 'EUR',
  HU: 'HUF',
  IE: 'EUR',
  IT: 'EUR',
  LT: 'EUR',
  LU: 'EUR',
  LV: 'EUR',
  MT: 'EUR',
  NL: 'EUR',
  PL: 'PLN',
  PT: 'EUR',
  RO: 'RON',
  SE: 'SEK',
  SI: 'EUR',
  SK: 'EUR',
};

export const EUROSTAT_TO_WOB = { EL: 'GR' };
