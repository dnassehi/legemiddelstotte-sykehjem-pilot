// Beregning av nyrefunksjon. Rene funksjoner uten sideeffekter.
import { tall } from './felles.js';

export const KILDE_CKD_EPI = {
  navn: 'Levey AS et al. A new equation to estimate glomerular filtration rate. Ann Intern Med 2009;150:604-612 (CKD-EPI 2009, uten etnisitetsfaktor)',
  url: 'https://doi.org/10.7326/0003-4819-150-9-200905050-00006',
};

export const KILDE_COCKCROFT_GAULT = {
  navn: 'Cockcroft-Gault-formelen slik den er gjengitt i preparatomtalen for Lixiana (edoksaban), pkt. 4.2',
  url: 'https://www.ema.europa.eu/no/documents/product-information/lixiana-epar-product-information_no.pdf',
};

const UMOL_PER_MGDL = 88.4;

/**
 * eGFR etter CKD-EPI 2009 (kreatinin), ml/min/1,73 m2. Etnisitetsfaktor brukes ikke.
 * Returnerer null ved manglende eller ugyldige verdier.
 */
export function ckdEpi2009(kreatininUmol, alder, kjonn) {
  const kr = tall(kreatininUmol);
  const al = tall(alder);
  if (kr === null || al === null || kr <= 0 || al < 18) return null;
  if (kjonn !== 'kvinne' && kjonn !== 'mann') return null;
  const scr = kr / UMOL_PER_MGDL;
  const kappa = kjonn === 'kvinne' ? 0.7 : 0.9;
  const alfa = kjonn === 'kvinne' ? -0.329 : -0.411;
  const forhold = scr / kappa;
  let egfr = 141 * Math.min(forhold, 1) ** alfa * Math.max(forhold, 1) ** -1.209 * 0.993 ** al;
  if (kjonn === 'kvinne') egfr *= 1.018;
  return egfr;
}

/**
 * Estimert kreatininclearance etter Cockcroft-Gault, ml/min (ikke normalisert).
 * 1,23 x (140 - alder) x vekt / serumkreatinin (mikromol/l), x 0,85 for kvinner.
 * Faktisk kroppsvekt brukes.
 */
export function cockcroftGault(kreatininUmol, alder, vektKg, kjonn) {
  const kr = tall(kreatininUmol);
  const al = tall(alder);
  const v = tall(vektKg);
  if (kr === null || al === null || v === null || kr <= 0 || v <= 0 || al < 18 || al >= 140) return null;
  if (kjonn !== 'kvinne' && kjonn !== 'mann') return null;
  let crcl = (1.23 * (140 - al) * v) / kr;
  if (kjonn === 'kvinne') crcl *= 0.85;
  return crcl;
}

/**
 * Samler nyrefunksjonsmål for en pasient.
 * egfr: laboratorieoppgitt verdi foretrekkes, ellers beregnes CKD-EPI 2009.
 * crcl: Cockcroft-Gault, krever kreatinin, alder, vekt og kjønn.
 */
export function nyrefunksjon(pasient) {
  const ut = { egfr: null, egfrKilde: null, egfrBeregnet: null, crcl: null, manglerEgfr: [], manglerCrcl: [] };
  const beregnet = ckdEpi2009(pasient.kreatinin, pasient.alder, pasient.kjonn);
  ut.egfrBeregnet = beregnet;
  const lab = tall(pasient.egfrLab);
  if (lab !== null && lab >= 0) {
    ut.egfr = lab;
    ut.egfrKilde = 'oppgitt';
  } else if (beregnet !== null) {
    ut.egfr = beregnet;
    ut.egfrKilde = 'beregnet';
  } else {
    if (tall(pasient.kreatinin) === null) ut.manglerEgfr.push('serumkreatinin eller eGFR');
    if (tall(pasient.alder) === null) ut.manglerEgfr.push('alder');
    if (!pasient.kjonn) ut.manglerEgfr.push('kjønn');
  }
  ut.crcl = cockcroftGault(pasient.kreatinin, pasient.alder, pasient.vekt, pasient.kjonn);
  if (ut.crcl === null) {
    if (tall(pasient.kreatinin) === null) ut.manglerCrcl.push('serumkreatinin');
    if (tall(pasient.alder) === null) ut.manglerCrcl.push('alder');
    if (tall(pasient.vekt) === null) ut.manglerCrcl.push('vekt');
    if (!pasient.kjonn) ut.manglerCrcl.push('kjønn');
  }
  return ut;
}
