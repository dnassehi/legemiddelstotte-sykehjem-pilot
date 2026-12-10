// Definisjon av skjemafelt som deles mellom grensesnitt, rapport og tester.
import { INNGANGSKRITERIER } from './regler/stoppfrail.js';

export { INNGANGSKRITERIER };

export const DIAGNOSER = [
  { id: 'atrieflimmer', navn: 'Atrieflimmer' },
  { id: 'koronarsykdom', navn: 'Påvist koronarsykdom (hjerteinfarkt, PCI, bypass eller objektivt påvist iskemi)' },
  { id: 'hjerneslagTia', navn: 'Tidligere hjerneslag eller TIA' },
  { id: 'periferKarsykdom', navn: 'Perifer karsykdom' },
  { id: 'hjertesvikt', navn: 'Hjertesvikt' },
  { id: 'hypertensjon', navn: 'Hypertensjon' },
  { id: 'diabetes', navn: 'Diabetes' },
  { id: 'kols', navn: 'KOLS' },
  { id: 'astma', navn: 'Astma' },
  { id: 'osteoporose', navn: 'Osteoporose' },
];

export const KLINISKE = [
  { id: 'sbtUnder130', navn: 'Systolisk blodtrykk vedvarende under 130 mmHg' },
  { id: 'anginaSiste12mnd', navn: 'Anginasymptomer siste 12 måneder' },
  { id: 'apsdNaa', navn: 'Aktuelle atferdsmessige og psykologiske symptomer ved demens (APSD)' },
  { id: 'kateter', navn: 'Permanent blærekateter' },
  { id: 'vedvarendeInkontinens', navn: 'Vedvarende, irreversibel urininkontinens' },
];

export const TRIVALG = [
  { verdi: 'ukjent', navn: 'Ikke oppgitt' },
  { verdi: 'ja', navn: 'Ja' },
  { verdi: 'nei', navn: 'Nei' },
];

export const DEMENSVALG = {
  nei: 'Nei eller ikke oppgitt', kognitiv_svikt: 'Kognitiv svikt uten demensdiagnose',
  mild: 'Demens, mild', moderat_alvorlig: 'Demens, moderat til alvorlig',
};

export function tomPasient() {
  const diagnoser = { demens: 'nei' };
  for (const d of DIAGNOSER) diagnoser[d.id] = false;
  const klinisk = {};
  for (const k of KLINISKE) klinisk[k.id] = 'ukjent';
  return {
    alder: null, kjonn: null, vekt: null, kreatinin: null, egfrLab: null, hba1c: null,
    inngang: { funksjon: false, skropelighet: false, prognose: false },
    diagnoser, klinisk, dysfagi: false, sonde: false,
  };
}
