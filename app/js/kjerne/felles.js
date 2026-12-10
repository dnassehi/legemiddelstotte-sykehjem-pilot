// Felles hjelpefunksjoner for regelmodulene. Ingen DOM-avhengigheter.

export const NIVA = Object.freeze({
  ADVARSEL: 'advarsel', // sikkerhetsvarsel: feil intervall eller seponering uten plan kan gi alvorlig skade
  HOY: 'hoy',           // kontraindikasjon i preparatomtale, eller interaksjon "bør unngås"
  VURDER: 'vurder',     // kriterium oppfylt, bør vurderes av lege
  BETINGET: 'betinget', // legemidlet er i målgruppen, men vilkår må avklares av lege
  INFO: 'info',         // opplysning uten anbefaling
  MANGLER: 'mangler',   // kunne ikke vurderes fordi opplysninger mangler
});

export const NIVA_REKKEFOLGE = ['advarsel', 'hoy', 'vurder', 'betinget', 'mangler', 'info'];

/** Sann hvis atc starter med ett av prefiksene. Tom eller manglende atc gir usann. */
export function harAtc(atc, prefikser) {
  if (!atc) return false;
  return prefikser.some((p) => atc.startsWith(p));
}

/** Legemidler som er gjenkjent i FEST og har ATC-kode. */
export function kjente(legemidler) {
  return legemidler.filter((l) => !l.ukjent && l.atc);
}

/** Legemidler uten ATC-kode eller lagt inn som fritekst. */
export function ukjente(legemidler) {
  return legemidler.filter((l) => l.ukjent || !l.atc);
}

export function erOral(lm) {
  return Array.isArray(lm.veier) && lm.veier.includes('Oral bruk');
}

/**
 * Systemisk inntak gjennom munnen. Omfatter i tillegg til "Oral bruk" former som
 * legges i munnen og svelges etter oppløsning, og som FEST fører med
 * administrasjonsveien "Bruk i munnhulen" (for eksempel deksametason munnsmeltende film).
 */
export function erPeroral(lm) {
  if (erOral(lm)) return true;
  return Array.isArray(lm.veier) && lm.veier.includes('Bruk i munnhulen')
    && /munnsmeltende|smeltetablett|lyofilisattablett/i.test(lm.form || '');
}

/** Lager et funn med faste felt. Kaster feil hvis obligatoriske felt mangler. */
export function funn({ id, modul, niva, tittel, utlosere, tekst, begrunnelse, kilde, legemidler, lenker }) {
  if (!id || !modul || !niva || !tittel || !kilde || !kilde.navn) {
    throw new Error(`Ufullstendig funn: ${id || tittel}`);
  }
  if (!NIVA_REKKEFOLGE.includes(niva)) throw new Error(`Ukjent nivå: ${niva}`);
  return {
    id, modul, niva, tittel,
    utlosere: utlosere || [],
    tekst: tekst || '',
    begrunnelse: begrunnelse || '',
    kilde,
    legemidler: legemidler || [],
    lenker: lenker || [],
  };
}

export function sorterFunn(liste) {
  return [...liste].sort((a, b) => {
    const d = NIVA_REKKEFOLGE.indexOf(a.niva) - NIVA_REKKEFOLGE.indexOf(b.niva);
    return d !== 0 ? d : a.id.localeCompare(b.id, 'nb');
  });
}

export function tall(verdi) {
  return typeof verdi === 'number' && Number.isFinite(verdi) ? verdi : null;
}

export function formaterTall(verdi, desimaler = 0) {
  return verdi.toLocaleString('nb-NO', { minimumFractionDigits: desimaler, maximumFractionDigits: desimaler });
}
