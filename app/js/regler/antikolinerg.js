// Antikolinerg belastning etter Kiesel et al. 2018 (CC BY 4.0).
// Skårene ligger i data/acb.json, bygget direkte fra artikkelens tabeller.
import { NIVA, funn, kjente } from '../kjerne/felles.js';

export const KILDE_ACB = {
  navn: 'Kiesel EK, Hopf YM, Drey M. An anticholinergic burden score for German prescribers: score development. BMC Geriatr 2018;18:239 (CC BY 4.0)',
  url: 'https://doi.org/10.1186/s12877-018-0929-6',
};

/** Slår opp skår for en ATC-kode. Returnerer posten eller null når legemidlet ikke står i skalaen. */
export function acbOppslag(atc, acb) {
  if (!atc) return null;
  return acb.poster.find((p) => p.atc === atc) || null;
}

/**
 * Summerer antikolinerg skår. Legemidler som ikke står i skalaen telles for seg
 * og er IKKE det samme som skår 0.
 */
export function vurderAntikolinerg(pasient, legemidler, acb) {
  const med = [];
  const utenfor = [];
  for (const lm of kjente(legemidler)) {
    const post = acbOppslag(lm.atc, acb);
    if (post) med.push({ lm, post });
    else utenfor.push(lm.navn);
  }
  // Samme ATC-kode ført flere ganger telles én gang.
  const sett = new Map();
  for (const m of med) if (!sett.has(m.lm.atc)) sett.set(m.lm.atc, m);
  const unike = [...sett.values()];
  const sum = unike.reduce((s, m) => s + m.post.skaar, 0);
  const bidrag = unike.filter((m) => m.post.skaar > 0);
  const harTre = bidrag.some((m) => m.post.skaar === 3);
  const ut = [];
  if (bidrag.length) {
    const hoy = sum >= 3 || harTre;
    const utl = bidrag
      .sort((a, b) => b.post.skaar - a.post.skaar)
      .map((m) => `${m.lm.navn} (ATC ${m.lm.atc}): skår ${m.post.skaar}${m.post.egetTillegg ? ' (ATC-kobling er pilotens tillegg)' : ''}`);
    utl.push(`Sum: ${sum}`);
    if (pasient.diagnoser && pasient.diagnoser.demens && pasient.diagnoser.demens !== 'nei') utl.push('Kognitiv svikt eller demens er oppgitt');
    if (utenfor.length) utl.push(`${utenfor.length} legemidler står ikke i skalaen og er ikke vurdert`);
    ut.push(funn({
      id: 'ACB-sum', modul: 'antikolinerg', niva: hoy ? NIVA.VURDER : NIVA.INFO,
      tittel: hoy ? `Antikolinerg belastning: sum ${sum}` : `Antikolinerg belastning: sum ${sum} (under terskel)`,
      utlosere: utl,
      tekst: hoy
        ? 'Summen er 3 eller høyere, eller ett legemiddel har skår 3. I artikkelen, som her bygger på Boustani og medarbeidere, er dette terskelen for å vurdere bytte til alternativer med lavere skår, dosereduksjon eller oppfølging av bivirkninger.'
        : 'Summen er under 3 og ingen enkeltlegemidler har skår 3. Legemidler som ikke står i skalaen er ikke vurdert, så summen er et minimumsanslag.',
      begrunnelse: 'Skalaen er utviklet for tyske forhold og dekker ikke alle legemidler på det norske markedet. Ulike antikolinerge skalaer gir ulik skår for enkelte legemidler. Skåren tar ikke hensyn til dose eller administrasjonsvei utover det som følger av ATC-koden. Kombinasjonspreparater er bare med der piloten har lagt til ATC-koden selv, og får da skåren til ett av virkestoffene.',
      kilde: KILDE_ACB, legemidler: bidrag.map((m) => m.lm.navn),
    }));
  }
  return { sum, bidrag: bidrag.map((m) => ({ navn: m.lm.navn, atc: m.lm.atc, skaar: m.post.skaar })), utenfor, funn: ut };
}
