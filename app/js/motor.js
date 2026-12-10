// Setter sammen alle regelmoduler til én analyse. Ingen DOM-avhengigheter.
import { NIVA, funn, kjente, ukjente, sorterFunn } from './kjerne/felles.js';
import { vurderStoppfrail, IKKE_AUTOMATISKE, REGLER as STOPPFRAIL_REGLER } from './regler/stoppfrail.js';
import { vurderNyre, NYREREGLER } from './regler/nyre.js';
import { vurderAntikolinerg } from './regler/antikolinerg.js';
import { vurderFallrisiko } from './regler/fallrisiko.js';
import { vurderInteraksjoner } from './regler/interaksjoner.js';
import { vurderTidspunkter } from './regler/tidspunkt.js';
import { vurderDysfagi } from './regler/dysfagi.js';
import { vurderDosering } from './regler/dosering.js';

export const VERSJON = '0.2.0-pilot';

export const MODULER = [
  { id: 'dosering', navn: 'Doseringsintervall og sikkerhetsvarsler', del: 1 },
  { id: 'stoppfrail', navn: 'STOPPFrail versjon 2', del: 1 },
  { id: 'interaksjoner', navn: 'Interaksjoner (FEST)', del: 1 },
  { id: 'nyre', navn: 'Nyrefunksjon og dosering', del: 1 },
  { id: 'antikolinerg', navn: 'Antikolinerg belastning', del: 1 },
  { id: 'fallrisiko', navn: 'Fallrisiko', del: 1 },
  { id: 'tidspunkt', navn: 'Administrasjonstidspunkter', del: 2 },
  { id: 'dysfagi', navn: 'Administrering ved svelgevansker', del: 3 },
];

// Fast liste over hva piloten ikke gjør. Vises alltid, uansett resultat.
export const IKKE_SJEKKET_FAST = [
  'Indikasjon for hvert enkelt legemiddel, og om behandlingen fortsatt er ønsket av pasienten.',
  'Underbehandling og manglende legemidler (for eksempel START-kriteriene).',
  'Om doseringsintervallet er riktig, utover de få kontrollene i regelkatalogen. Doser som gis per uke, måned eller sjeldnere, sammenlignes ikke med noen grense, og piloten holder ikke rede på når neste dose skal gis.',
  'Dosering utover de få nyrefunksjonsreglene som er listet i regelkatalogen. Vanlig dosering, maksimaldoser og doser tilpasset alder eller leverfunksjon er ikke sjekket.',
  'Leverfunksjon, elektrolytter, QT-tid, blodtrykk, puls, blodsukker og andre målinger, utover feltene i skjemaet.',
  'Allergier, tidligere bivirkninger og legemidler pasienten ikke har tålt.',
  'Varighet av behandling. Kriterier som avhenger av varighet vises derfor som betinget.',
  'Naturmidler, kosttilskudd og næringsdrikker som ikke er valgt fra FEST-listen.',
  'Interaksjoner med mat, alkohol og tobakk, og interaksjoner for virkestoff uten ATC-kode i FEST (for eksempel prikkperikum).',
  'Kombinasjonspreparater er bare dekket av regler som uttrykkelig nevner ATC-koden for kombinasjonen.',
  'Praktisk gjennomføring av knusing, deling og sondeadministrering.',
];

/**
 * Kjører hele analysen.
 * data: { acb, indeks, tekster, alternativer }
 *   tekster: oppslag fra interaksjonsnummer til tekstpost (bare numrene som trengs)
 */
export function analyser(pasient, legemidler, data) {
  const stoppfrail = vurderStoppfrail(pasient, legemidler);
  const nyre = vurderNyre(pasient, legemidler);
  const antikolinerg = vurderAntikolinerg(pasient, legemidler, data.acb);
  const fallrisiko = vurderFallrisiko(pasient, legemidler, data.acb);
  const interaksjoner = vurderInteraksjoner(legemidler, data.indeks, data.tekster || {});
  const tidspunkt = vurderTidspunkter(pasient, legemidler);
  const dysfagi = vurderDysfagi(pasient, legemidler, data.alternativer);
  const dosering = vurderDosering(pasient, legemidler, { stoppfrailFunn: stoppfrail.funn });

  const alle = [
    ...dosering.funn,
    ...stoppfrail.funn, ...interaksjoner.funn, ...nyre.funn,
    ...antikolinerg.funn, ...fallrisiko.funn, ...tidspunkt.funn, ...dysfagi.funn,
  ];

  const varsler = [];
  for (const f of dosering.funn.filter((x) => x.niva === NIVA.ADVARSEL)) {
    varsler.push(`Sikkerhetsvarsel: ${f.tittel}. Se funnet under Doseringsintervall og sikkerhetsvarsler.`);
  }
  const ukj = ukjente(legemidler);
  if (legemidler.length === 0) {
    varsler.push('Ingen legemidler er lagt inn. Ingen regler er kjørt på legemidler.');
  }
  if (ukj.length) {
    varsler.push(`${ukj.length} legemidler er lagt inn som fritekst og er IKKE sjekket mot noen regel: ${ukj.map((l) => l.navn).join(', ')}.`);
  }
  if (!stoppfrail.vurdert) {
    varsler.push(`STOPPFrail er ikke vurdert: ${stoppfrail.arsakIkkeVurdert.join(', ')}.`);
  }
  if (nyre.nyrefunksjon.egfr === null) {
    varsler.push(`eGFR mangler (${nyre.nyrefunksjon.manglerEgfr.join(', ')}). Regler som bygger på GFR er ikke vurdert.`);
  }
  if (nyre.nyrefunksjon.crcl === null) {
    varsler.push(`Kreatininclearance kan ikke beregnes (mangler ${nyre.nyrefunksjon.manglerCrcl.join(', ')}). Regler som bygger på Cockcroft-Gault er ikke vurdert.`);
  }
  if (antikolinerg.utenfor.length) {
    varsler.push(`${antikolinerg.utenfor.length} av ${kjente(legemidler).length} gjenkjente legemidler står ikke i den antikolinerge skalaen og er ikke vurdert der.`);
  }
  if (nyre.ikkeDekket.length) {
    varsler.push(`${nyre.ikkeDekket.length} av ${kjente(legemidler).length} gjenkjente legemidler er ikke dekket av nyrereglene. Piloten har bare nyreregler for: ${NYREREGLER.map((r) => r.virkestoff.toLowerCase()).join(', ')}.`);
  }
  if (!pasient.dysfagi && !pasient.sonde) {
    varsler.push('Svelgevansker eller sonde er ikke krysset av. Administrering ved svelgevansker er ikke vurdert.');
  }

  const perModul = {};
  for (const m of MODULER) perModul[m.id] = sorterFunn(alle.filter((f) => f.modul === m.id));

  return {
    versjon: VERSJON,
    funn: sorterFunn(alle),
    perModul,
    varsler,
    stoppfrail: { vurdert: stoppfrail.vurdert, arsakIkkeVurdert: stoppfrail.arsakIkkeVurdert, ikkeAutomatiske: IKKE_AUTOMATISKE, antallRegler: STOPPFRAIL_REGLER.length },
    nyre: { nyrefunksjon: nyre.nyrefunksjon, dekket: nyre.dekket, ikkeDekket: nyre.ikkeDekket },
    antikolinerg: { sum: antikolinerg.sum, bidrag: antikolinerg.bidrag, utenfor: antikolinerg.utenfor },
    fallrisiko: { grupper: fallrisiko.grupper },
    interaksjoner: { antallPar: interaksjoner.antallPar },
    dosering: { ikkeDaglige: dosering.ikkeDaglige },
    tidspunkt: { oversikt: tidspunkt.oversikt, vedBehov: tidspunkt.vedBehov, antallRunder: tidspunkt.antallRunder },
    dysfagi: { aktuell: dysfagi.aktuell, ikkeOrale: dysfagi.ikkeOrale },
    ikkeSjekket: IKKE_SJEKKET_FAST,
    antall: {
      legemidler: legemidler.length, kjente: kjente(legemidler).length, ukjente: ukj.length,
    },
  };
}

export { NIVA, funn };
