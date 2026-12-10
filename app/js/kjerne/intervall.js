// Doseringsintervall per legemiddel. Ingen DOM-avhengigheter.
// Et legemiddel uten feltet "intervall" regnes som daglig (slik piloten virket før).

export const INTERVALLER = [
  { id: 'daglig', navn: 'Daglig', dager: 1 },
  { id: 'dag3', navn: 'Hver 3. dag', dager: 3 },
  { id: 'uke', navn: 'Ukentlig', dager: 7 },
  { id: 'uke2', navn: 'Hver 2. uke', dager: 14 },
  { id: 'mnd', navn: 'Månedlig', dager: 30 },
  { id: 'mnd3', navn: 'Hver 3. måned', dager: 90 },
  { id: 'mnd6', navn: 'Hver 6. måned', dager: 180 },
  { id: 'aar', navn: 'Årlig', dager: 365 },
];

export function intervallFor(lm) {
  return INTERVALLER.find((i) => i.id === (lm && lm.intervall)) || INTERVALLER[0];
}

/** Sann når legemidlet gis daglig. Legemidler ved behov har ikke intervall og regnes som daglige. */
export function erDaglig(lm) {
  return !lm.fast || intervallFor(lm).id === 'daglig';
}

/** Fast legemiddel med lengre intervall enn daglig. */
export function erIkkeDaglig(lm) {
  return !erDaglig(lm);
}

export function intervallNavn(lm) {
  return intervallFor(lm).navn;
}

/**
 * Døgndose i mg til sammenligning med grenser per døgn. Returnerer null for legemidler
 * som ikke gis daglig, slik at en dose per uke eller måned aldri leses som døgndose.
 */
export function dognDose(lm) {
  if (erIkkeDaglig(lm)) return null;
  return typeof lm.dognMg === 'number' && Number.isFinite(lm.dognMg) ? lm.dognMg : null;
}
