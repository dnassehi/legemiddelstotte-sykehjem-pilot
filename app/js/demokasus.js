// Konstruerte demokasus. Ingen av dem bygger på virkelige personer.
// Legemidler angis med nøyaktig navn fra FEST (navn, form og styrke). Hvis et navn
// ikke lenger finnes i FEST, legges det inn som fritekst og blir synlig som ikke sjekket.

const INGEN_DIAGNOSER = {
  atrieflimmer: false, koronarsykdom: false, hjerneslagTia: false, periferKarsykdom: false,
  hjertesvikt: false, hypertensjon: false, diabetes: false, kols: false, astma: false, osteoporose: false,
};
const UKJENT_KLINISK = { sbtUnder130: 'ukjent', anginaSiste12mnd: 'ukjent', apsdNaa: 'ukjent', kateter: 'ukjent', vedvarendeInkontinens: 'ukjent' };

export const DEMOKASUS = [
  {
    id: 'demo-a',
    navn: 'Demokasus A: kvinne 89 år, demens, lang legemiddelliste',
    pasient: {
      alder: 89, kjonn: 'kvinne', vekt: 51, kreatinin: 105, egfrLab: null, hba1c: null,
      inngang: { funksjon: true, skropelighet: true, prognose: true },
      diagnoser: { ...INGEN_DIAGNOSER, demens: 'moderat_alvorlig', hypertensjon: true, osteoporose: true },
      klinisk: { ...UKJENT_KLINISK, sbtUnder130: 'ja', apsdNaa: 'nei', vedvarendeInkontinens: 'ja' },
      dysfagi: false, sonde: false,
    },
    legemidler: [
      { navn: 'Albyl-E enterotab 75 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 75 },
      { navn: 'Simvastatin Bluefish tab 20 mg', fast: true, tider: { kveld: '1 tab' }, dognMg: 20 },
      { navn: 'Selo-Zok depottab 50 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 50 },
      { navn: 'Furix tab 40 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 40 },
      { navn: 'Haldol tab 1 mg', fast: true, tider: { kveld: '1 tab' }, dognMg: 1 },
      { navn: 'Ebixa tab 20 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 20 },
      { navn: 'Somac enterotab 40 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 40 },
      { navn: 'Calcigran Forte tyggetab 500 mg/400 IE', fast: true, tider: { morgen: '1 tab', kveld: '1 tab' }, dognMg: null },
      { navn: 'Alendronat Sandoz tab 70 mg', fast: true, intervall: 'uke', mengde: '1 tab', intervallDetalj: 'mandag morgen', tider: {}, dognMg: null },
      { navn: 'Detrusitol SR depotkaps, hard 4 mg', fast: true, tider: { morgen: '1 kaps' }, dognMg: 4 },
      { navn: 'Sobril tab 10 mg', fast: true, tider: { natt: '1 tab' }, dognMg: 10 },
      { navn: 'Paracet tab 1 g', fast: true, tider: { morgen: '1 tab', ettermiddag: '1 tab', natt: '1 tab' }, dognMg: 3000 },
    ],
  },
  {
    id: 'demo-b',
    navn: 'Demokasus B: mann 84 år, atrieflimmer, diabetes, kateter og svelgevansker',
    pasient: {
      alder: 84, kjonn: 'mann', vekt: 58, kreatinin: 160, egfrLab: null, hba1c: 48,
      inngang: { funksjon: true, skropelighet: true, prognose: true },
      diagnoser: { ...INGEN_DIAGNOSER, demens: 'nei', atrieflimmer: true, diabetes: true, kols: true },
      klinisk: { ...UKJENT_KLINISK, kateter: 'ja' },
      dysfagi: true, sonde: false,
    },
    legemidler: [
      { navn: 'Eliquis tab 5 mg', fast: true, tider: { morgen: '1 tab', kveld: '1 tab' }, dognMg: 10 },
      { navn: 'Metformin Orifarm tab 1000 mg', fast: true, tider: { morgen: '1 tab', kveld: '1 tab' }, dognMg: 2000 },
      { navn: 'Januvia tab 100 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 100 },
      { navn: 'Tamsulosin Viatris kaps modif frisett 0,4 mg', fast: true, tider: { morgen: '1 kaps' }, dognMg: 0.4 },
      { navn: 'Finasterid Actavis tab 5 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 5 },
      { navn: 'OxyContin depottab 10 mg', fast: true, tider: { morgen: '1 tab', kveld: '1 tab' }, dognMg: 20 },
      { navn: 'Lyrica kaps 150 mg', fast: true, tider: { morgen: '1 kaps', kveld: '1 kaps' }, dognMg: 300 },
      { navn: 'Imovane tab 7,5 mg', fast: true, tider: { natt: '1 tab' }, dognMg: 7.5 },
      { navn: 'Folsyre Orifarm tab 1 mg', fast: true, tider: { formiddag: '1 tab' }, dognMg: 1 },
      { navn: 'Montelukast Teva tab 10 mg', fast: true, tider: { kveld: '1 tab' }, dognMg: 10 },
    ],
  },
  {
    id: 'demo-c',
    navn: 'Demokasus C: kvinne 78 år, utenfor STOPPFrail, ufullstendige opplysninger',
    pasient: {
      alder: 78, kjonn: 'kvinne', vekt: null, kreatinin: null, egfrLab: null, hba1c: null,
      inngang: { funksjon: true, skropelighet: false, prognose: false },
      diagnoser: { ...INGEN_DIAGNOSER, demens: 'nei', atrieflimmer: true },
      klinisk: { ...UKJENT_KLINISK },
      dysfagi: false, sonde: true,
    },
    legemidler: [
      { navn: 'Marevan tab 2,5 mg', fast: true, tider: { ettermiddag: 'etter INR' }, dognMg: null },
      { navn: 'Ibux tab 400 mg', fast: true, tider: { morgen: '1 tab', ettermiddag: '1 tab', kveld: '1 tab' }, dognMg: 1200 },
      { navn: 'Cipramil tab 20 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 20 },
      { navn: 'Furadantin tab 50 mg', fast: true, tider: { kveld: '1 tab' }, dognMg: 50 },
      { navn: 'Johannesurt (naturmiddel)', fritekst: true, fast: true, tider: { morgen: '1 kaps' }, dognMg: null },
    ],
  },
  {
    id: 'demo-d',
    navn: 'Demokasus D: kvinne 86 år, legemidler som ikke gis daglig',
    pasient: {
      alder: 86, kjonn: 'kvinne', vekt: 62, kreatinin: 88, egfrLab: null, hba1c: 50,
      inngang: { funksjon: true, skropelighet: true, prognose: true },
      diagnoser: { ...INGEN_DIAGNOSER, demens: 'mild', diabetes: true, osteoporose: true },
      klinisk: { ...UKJENT_KLINISK },
      dysfagi: false, sonde: false,
    },
    legemidler: [
      { navn: 'Prolia inj, oppl 60 mg', fast: true, intervall: 'mnd6', mengde: '60 mg subkutant', intervallDetalj: 'sist gitt i september', tider: {}, dognMg: null },
      { navn: 'Methotrexate Orion tab 2,5 mg', fast: true, intervall: 'uke', mengde: '4 tab (10 mg)', intervallDetalj: 'onsdag', tider: {}, dognMg: null },
      { navn: 'Folsyre Orifarm tab 1 mg', fast: true, tider: { morgen: '1 tab' }, dognMg: 1 },
      { navn: 'Vitamin B12 depot Orifarm inj, oppl 1 mg/ml', fast: true, intervall: 'mnd3', mengde: '1 ml intramuskulært', intervallDetalj: '', tider: {}, dognMg: null },
      { navn: 'Norspan depotplaster 10 mikrog/time', fast: true, intervall: 'uke', mengde: '1 plaster', intervallDetalj: 'fredag', tider: {}, dognMg: null },
      { navn: 'Ozempic inj, oppl 0,5 mg', fast: true, intervall: 'uke', mengde: '0,5 mg subkutant', intervallDetalj: 'søndag', tider: {}, dognMg: null },
      { navn: 'Benferol kaps 5600 IU', fast: true, intervall: 'uke', mengde: '1 kaps', intervallDetalj: 'mandag', tider: {}, dognMg: null },
      { navn: 'Paracet tab 1 g', fast: true, tider: { morgen: '1 tab', ettermiddag: '1 tab', natt: '1 tab' }, dognMg: 3000 },
    ],
  },
];
