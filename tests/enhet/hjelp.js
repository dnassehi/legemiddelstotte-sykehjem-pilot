// Felles testhjelpere.
import { tomPasient } from '../../app/js/skjema.js';

let teller = 0;
export function lm(atc, ekstra = {}) {
  teller += 1;
  return {
    id: `t${teller}`, type: 'M', navn: ekstra.navn || `Test ${atc || 'fritekst'} ${teller}`, varenavn: '', atc, atcNavn: '',
    form: 'Tablett', veier: ['Oral bruk'], knuses: null, apnes: null, deling: null, forholdsregler: [],
    spc: '', virkestoff: [], ukjent: false, fast: true, tider: { morgen: '1' }, dognMg: null, ...ekstra,
  };
}

/** Pasient som oppfyller inngangskriteriene for STOPPFrail. */
export function skropelig(endringer = {}) {
  const p = tomPasient();
  p.alder = 88; p.kjonn = 'kvinne';
  p.inngang = { funksjon: true, skropelighet: true, prognose: true };
  return flett(p, endringer);
}

export function flett(p, e) {
  for (const [k, v] of Object.entries(e)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && p[k] && typeof p[k] === 'object') Object.assign(p[k], v);
    else p[k] = v;
  }
  return p;
}

/** Mann 80 år, 70 kg, med kreatinin valgt slik at Cockcroft-Gault gir ønsket clearance. */
export function medCrcl(maal, endringer = {}) {
  const p = tomPasient();
  p.alder = 80; p.kjonn = 'mann'; p.vekt = 70;
  p.kreatinin = (1.23 * 60 * 70) / maal;
  return flett(p, endringer);
}

export function medEgfr(verdi, endringer = {}) {
  const p = tomPasient();
  p.alder = 85; p.kjonn = 'kvinne'; p.egfrLab = verdi;
  return flett(p, endringer);
}

export const ider = (funnliste) => funnliste.map((f) => f.id);
export const finn = (funnliste, id) => funnliste.find((f) => f.id === id);
