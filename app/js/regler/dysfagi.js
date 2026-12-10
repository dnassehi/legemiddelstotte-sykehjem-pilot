// Administrering ved svelgevansker eller sonde. Bare opplysninger som finnes i FEST
// vises. For alt annet henvises det til Knuse-/delelisten (OUS) og preparatomtalen.
import { NIVA, funn, kjente, erOral } from '../kjerne/felles.js';

export const KILDE_FEST_KNUSING = {
  navn: 'FEST, opplysninger om knusing, åpning, deling og forholdsregler ved inntak (DMP, NLOD 2.0)',
  url: 'https://www.dmp.no/om-oss/distribusjon-av-legemiddeldata/fest',
};
export const LENKE_KNUSELISTE = {
  navn: 'Tabletter og kapsler: deling, åpning og knusing, med Knuse-/delelisten (Oslo universitetssykehus, eHåndbok)',
  url: 'https://ehandboken.ous-hf.no/document/10301',
};
export const LENKE_RELIS_DYSFAGI = {
  navn: 'RELIS: Administrering av legemidler til pasienter med svelgevansker',
  url: 'https://relis.no/artikler/42886/',
};

const MODIFISERT = /depot|entero|modifisert frisetting/i;
const FAST_FORM = /tablett|kapsel|pastill/i;
// Faste former som ikke er ment å svelges hele (løses opp, tygges, smeltes eller suges).
const IKKE_SVELGES_HEL = /bruse|smelte|dispergerbar|oppløselig|tygge|suge|sublingval|pastill/i;
const SVELGES_HEL = ['Svelges hel', 'Svelges hel med 1 glass vann', 'Må ikke knuses eller tygges', 'Skal ikke tas hvis knust, eller ødelagt på annen måte', 'Skal ikke tygges eller svelges uoppløst'];
const TEKST = { ja: 'ja', nei: 'nei', ukjent: 'ukjent i FEST', motstridende: 'motstridende opplysninger i FEST', null: 'ikke oppgitt i FEST' };
const DELING = { ikke_delbar: 'ikke delbar', delbar_2: 'delbar i 2', delbar_4: 'delbar i 4', ikke_spesifisert: 'ikke spesifisert i FEST', motstridende: 'motstridende opplysninger i FEST', null: 'ikke oppgitt i FEST' };

/**
 * alternativer(atc, form): funksjon som returnerer andre legemiddelformer i FEST
 * med samme ATC-kode, som liste av tekster.
 */
export function vurderDysfagi(pasient, legemidler, alternativer = () => []) {
  if (!pasient.dysfagi && !pasient.sonde) return { aktuell: false, funn: [], ikkeOrale: [] };
  const ut = [];
  const ikkeOrale = [];
  const grunn = [pasient.dysfagi ? 'Svelgevansker: krysset av' : null, pasient.sonde ? 'Sonde: krysset av' : null].filter(Boolean);
  for (const l of kjente(legemidler)) {
    if (!erOral(l)) { ikkeOrale.push(l.navn); continue; }
    const fast = FAST_FORM.test(l.form || '');
    const modifisert = MODIFISERT.test(l.form || '');
    const hel = (l.forholdsregler || []).filter((f) => SVELGES_HEL.includes(f));
    const utl = [...grunn, `${l.navn}: legemiddelform ${l.form || 'ukjent'}`];
    if (fast) {
      utl.push(`Kan knuses (FEST): ${TEKST[l.knuses]}`);
      if (l.apnes !== null && l.apnes !== undefined) utl.push(`Kan åpnes (FEST): ${TEKST[l.apnes]}`);
      utl.push(`Deling (FEST): ${DELING[l.deling]}`);
    }
    if (hel.length) utl.push(`Forholdsregel i FEST: ${hel.join(', ')}`);
    if (modifisert) utl.push('Formen har modifisert frisetting (depot eller entero) ifølge FEST');
    const alt = alternativer(l.atc, l.form);
    if (alt.length) utl.push(`Andre legemiddelformer i FEST med samme ATC-kode: ${alt.join('; ')}`);

    let niva; let tittel; let tekst;
    const begrenset = l.knuses === 'nei' || hel.length > 0 || modifisert;
    const spesial = fast && IKKE_SVELGES_HEL.test(l.form || '') && !begrenset;
    if (begrenset) {
      niva = NIVA.VURDER;
      tittel = `Skal ikke knuses eller må svelges hel ifølge FEST: ${l.navn}`;
      tekst = 'FEST angir at legemidlet ikke kan knuses, skal svelges helt eller har modifisert frisetting. Vurder annen legemiddelform eller annet legemiddel. Slå opp i Knuse-/delelisten og preparatomtalen.';
    } else if (spesial) {
      niva = NIVA.INFO;
      tittel = `Form som ikke svelges hel: ${l.navn}`;
      tekst = `Legemiddelformen er ifølge FEST ${String(l.form).toLowerCase()}. Se preparatomtalen for hvordan den skal tas, og vurder om formen passer for pasienten.`;
    } else if (!fast) {
      niva = NIVA.INFO;
      tittel = `Ikke tablett eller kapsel: ${l.navn}`;
      tekst = 'Legemiddelformen er ikke en tablett eller kapsel. FEST har ingen opplysninger om egnethet ved svelgevansker for denne formen.';
    } else if (l.knuses === 'ja') {
      niva = NIVA.INFO;
      tittel = `Kan knuses ifølge FEST: ${l.navn}`;
      tekst = 'FEST angir at legemidlet kan knuses. Kontroller likevel Knuse-/delelisten for praktisk fremgangsmåte og forholdsregler.';
    } else {
      niva = NIVA.MANGLER;
      tittel = `FEST mangler opplysning om knusing: ${l.navn}`;
      tekst = 'FEST har ingen sikker opplysning om legemidlet kan knuses. Det er ikke vurdert her. Slå opp i Knuse-/delelisten og preparatomtalen, eller spør farmasøyt.';
    }
    if (alt.length) tekst += ' Bytte av legemiddelform krever vurdering av lege, og dosen er ikke nødvendigvis den samme.';
    ut.push(funn({
      id: `DYS-${l.id}`, modul: 'dysfagi', niva, tittel, utlosere: utl, tekst,
      begrunnelse: 'Opplysningene om knusing, åpning, deling og forholdsregler er hentet uendret fra FEST. Inndelingen etter legemiddelform (depot, entero, brusetablett og lignende) er utledet av formnavnet i FEST.',
      kilde: KILDE_FEST_KNUSING, legemidler: [l.navn],
      lenker: [LENKE_KNUSELISTE, ...(l.spc ? [{ navn: `Preparatomtale ${l.navn}`, url: l.spc }] : [])],
    }));
  }
  if (pasient.sonde) {
    ut.push(funn({
      id: 'DYS-sonde', modul: 'dysfagi', niva: NIVA.MANGLER,
      tittel: 'Administrering i sonde er ikke vurdert',
      utlosere: ['Sonde: krysset av'],
      tekst: 'FEST inneholder ikke opplysninger om administrering i ernæringssonde. Piloten har derfor ikke vurdert om legemidlene kan gis i sonde, om de tetter sonden eller om de påvirkes av sondeernæring. Bruk Knuse-/delelisten og kontakt farmasøyt.',
      begrunnelse: 'Åpne, lisensklare data for sondeadministrering finnes ikke i FEST.',
      kilde: KILDE_FEST_KNUSING, lenker: [LENKE_KNUSELISTE, LENKE_RELIS_DYSFAGI],
    }));
  }
  return { aktuell: true, funn: ut, ikkeOrale };
}
