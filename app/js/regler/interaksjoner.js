// Interaksjoner fra FEST (DMPs interaksjonsdata). Tekstene vises uendret.
// Indeksen har ATC-koder per substansgruppe. En gruppekode kan være på et høyere
// ATC-nivå, derfor sammenlignes det med prefiks.
import { NIVA, funn, kjente, ukjente } from '../kjerne/felles.js';

export const KILDE_INTERAKSJON = {
  navn: 'DMPs interaksjonsdata, distribuert i FEST (NLOD 2.0)',
  url: 'https://www.dmp.no/bivirkninger-og-sikkerhet/interaksjonsdata-fra-dmp',
};

const RELEVANS_NIVA = { 1: NIVA.HOY, 2: NIVA.VURDER, 3: NIVA.INFO };
const RELEVANS_TEKST = { 1: 'Bør unngås', 2: 'Forholdsregler bør tas', 3: 'Ingen tiltak nødvendig' };

function treffer(atc, gruppe) {
  return gruppe.some((g) => atc.startsWith(g));
}

/**
 * Finner interaksjoner mellom alle par av legemidler med ulik ATC-kode.
 * indeks.rader: [nr, relevans, atcGruppe1, atcGruppe2, navn1, navn2]
 * Returnerer [{ nr, relevans, a, b, navn1, navn2 }].
 */
export function finnInteraksjoner(legemidler, indeks) {
  const lm = kjente(legemidler);
  const ut = [];
  const sett = new Set();
  for (const rad of indeks.rader) {
    const [nr, relevans, g1, g2, navn1, navn2] = rad;
    const i1 = lm.filter((l) => treffer(l.atc, g1));
    if (!i1.length) continue;
    const i2 = lm.filter((l) => treffer(l.atc, g2));
    if (!i2.length) continue;
    for (const a of i1) {
      for (const b of i2) {
        if (a === b || a.atc === b.atc) continue;
        const nokkel = `${nr}|${[a.atc, b.atc].sort().join('|')}`;
        if (sett.has(nokkel)) continue;
        sett.add(nokkel);
        ut.push({ nr, relevans: String(relevans), a, b, navn1, navn2 });
      }
    }
  }
  return ut;
}

/** ATC-koder DMP oppgir at ikke er vurdert for interaksjoner. */
export function ikkeVurderteForInteraksjon(legemidler, indeks) {
  const liste = indeks.ikkeVurdert || [];
  // Eksakt treff: FEST fører opp selve ATC-koden, ikke hele undergruppen.
  return kjente(legemidler).filter((l) => liste.some(([atc]) => l.atc === atc));
}

/**
 * Lager funn. tekster er et oppslag fra interaksjonsnummer til tekstpost
 * (festId, konsekvens, handtering, situasjon, kildegrunnlag).
 */
export function vurderInteraksjoner(legemidler, indeks, tekster) {
  const treff = finnInteraksjoner(legemidler, indeks);
  const ut = [];
  for (const t of treff) {
    const tx = tekster[t.nr];
    if (!tx) {
      ut.push(funn({
        id: `INT-${t.nr}-mangler`, modul: 'interaksjoner', niva: NIVA.MANGLER,
        tittel: `Interaksjon funnet, men teksten kunne ikke lastes: ${t.a.navn} og ${t.b.navn}`,
        utlosere: [`${t.a.navn} (ATC ${t.a.atc})`, `${t.b.navn} (ATC ${t.b.atc})`],
        tekst: `FEST klassifiserer interaksjonen som "${RELEVANS_TEKST[t.relevans] || 'ukjent'}". Slå opp i DMPs interaksjonssøk på legemiddelsok.no.`,
        begrunnelse: 'Tekstfilen for interaksjonen ble ikke lastet.',
        kilde: KILDE_INTERAKSJON, legemidler: [t.a.navn, t.b.navn],
      }));
      continue;
    }
    const deler = [];
    if (tx.konsekvens) deler.push(`Klinisk konsekvens: ${tx.konsekvens}`);
    if (tx.situasjon) deler.push(`Gjelder: ${tx.situasjon}`);
    if (tx.handtering) deler.push(`Håndtering: ${tx.handtering}`);
    ut.push(funn({
      id: `INT-${tx.festId.replace('ID_', '').slice(0, 8)}`, modul: 'interaksjoner',
      niva: RELEVANS_NIVA[t.relevans] || NIVA.VURDER,
      tittel: `${RELEVANS_TEKST[t.relevans] || tx.relevansTekst}: ${t.a.navn} og ${t.b.navn}`,
      utlosere: [
        `${t.a.navn} (ATC ${t.a.atc}), FEST-gruppe: ${t.navn1}`,
        `${t.b.navn} (ATC ${t.b.atc}), FEST-gruppe: ${t.navn2}`,
      ],
      tekst: deler.join('\n'),
      begrunnelse: `Tekst og klassifisering er hentet uendret fra FEST (interaksjon ${tx.festId}). Kildegrunnlag: ${tx.kildegrunnlag || 'ikke oppgitt'}. Koblingen skjer på ATC-kode og tar ikke hensyn til administrasjonsvei eller dose.`,
      kilde: KILDE_INTERAKSJON, legemidler: [t.a.navn, t.b.navn],
    }));
  }
  const ikke = ikkeVurderteForInteraksjon(legemidler, indeks);
  for (const l of ikke) {
    ut.push(funn({
      id: `INT-ikke-vurdert-${l.atc}`, modul: 'interaksjoner', niva: NIVA.MANGLER,
      tittel: `Interaksjoner er ikke vurdert av DMP for ${l.navn}`,
      utlosere: [`${l.navn} (ATC ${l.atc})`],
      tekst: 'FEST oppgir at dette legemidlet ikke er vurdert for interaksjoner. Fravær av treff betyr derfor ikke at legemidlet er uten interaksjoner.',
      begrunnelse: 'Opplysningen kommer fra FEST (InteraksjonIkkeVurdert).',
      kilde: KILDE_INTERAKSJON, legemidler: [l.navn],
    }));
  }
  for (const l of ukjente(legemidler)) {
    ut.push(funn({
      id: `INT-ukjent-${l.id}`, modul: 'interaksjoner', niva: NIVA.MANGLER,
      tittel: `Ikke sjekket: ${l.navn}`,
      utlosere: [`${l.navn} er lagt inn som fritekst og har ingen ATC-kode`],
      tekst: 'Legemidlet er ikke gjenkjent i FEST. Det er ikke sjekket for interaksjoner eller mot noen av de andre reglene.',
      begrunnelse: 'Alle regler bygger på ATC-kode.',
      kilde: KILDE_INTERAKSJON, legemidler: [l.navn],
    }));
  }
  return { antallPar: treff.length, funn: ut };
}

/** Hvilke tekstbolker som trengs for et sett interaksjonsnumre. */
export function bolkerFor(numre, bolkstorrelse) {
  return [...new Set(numre.map((n) => Math.floor(n / bolkstorrelse)))].sort((a, b) => a - b);
}
