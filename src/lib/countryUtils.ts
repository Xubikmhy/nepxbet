// ─── Country Code → Flag Emoji ──────────────────────────────────────────────────

export function countryCodeToFlag(code: string): string {
  if (code.length !== 2) return '🌐';
  const offset = 127397;
  return String.fromCodePoint(
    ...code.toUpperCase().split('').map((c) => c.charCodeAt(0) + offset),
  );
}

// ─── Country Code → Country Name ───────────────────────────────────────────────

const COUNTRIES: Record<string, string> = {
  GB: 'England', ES: 'Spain', IT: 'Italy', DE: 'Germany', FR: 'France',
  PT: 'Portugal', NL: 'Netherlands', BR: 'Brazil', AR: 'Argentina',
  IN: 'India', AU: 'Australia', US: 'USA', HR: 'Croatia', GR: 'Greece',
  NP: 'Nepal', PK: 'Pakistan', BD: 'Bangladesh', LK: 'Sri Lanka',
  TR: 'Turkey', RS: 'Serbia', RU: 'Russia', MX: 'Mexico',
  JP: 'Japan', KR: 'South Korea', CN: 'China', SA: 'Saudi Arabia',
  NZ: 'New Zealand', ZA: 'South Africa',
  NG: 'Nigeria', EG: 'Egypt', KE: 'Kenya', GH: 'Ghana',
  CM: 'Cameroon', CI: 'Ivory Coast', SN: 'Senegal', TN: 'Tunisia',
  MA: 'Morocco', DZ: 'Algeria', IQ: 'Iraq', IR: 'Iran',
  CO: 'Colombia', CL: 'Chile', PE: 'Peru', UY: 'Uruguay',
  PA: 'Paraguay', EC: 'Ecuador', VE: 'Venezuela', CU: 'Cuba',
  DO: 'Dominican Rep.', JM: 'Jamaica', CR: 'Costa Rica', HN: 'Honduras',
};

export function countryCodeToName(code: string): string {
  return COUNTRIES[code.toUpperCase()] || code.toUpperCase();
}
