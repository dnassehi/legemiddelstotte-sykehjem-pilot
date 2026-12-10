// Nyrefunksjon og dosering. Bare regler som er kontrollert mot en navngitt,
// offentlig preparatomtale (SPC) er tatt med. Hver grense viser til kilden.
//
// "maal" angir hvilket nyrefunksjonsmål preparatomtalen bruker:
//   egfr: GFR/eGFR (ml/min). Piloten bruker oppgitt eGFR, ellers CKD-EPI 2009.
//   crcl: kreatininclearance etter Cockcroft-Gault (ml/min).
// Intervaller er halvåpne: fra og med "fra", til (ikke med) "til". Der preparatomtalen
// oppgir en øvre grense som er med i intervallet ("15 til 50"), brukes "tilMed".
import { NIVA, funn, harAtc, kjente, tall, formaterTall } from '../kjerne/felles.js';
import { nyrefunksjon } from '../kjerne/beregn.js';
import { dognDose, erIkkeDaglig, intervallNavn } from '../kjerne/intervall.js';

const SPC = 'https://produktinformasjon.legemiddelsok.no/preparatomtaler/';
const EMA = (navn) => `https://www.ema.europa.eu/no/documents/product-information/${navn}-epar-product-information_no.pdf`;

export const NYREREGLER = [
  {
    id: 'NYRE-metformin', sokeord: 'metformin', virkestoff: 'Metformin', atc: ['A10BA02'], maal: 'egfr',
    kilde: { navn: 'Preparatomtale Glucophage (metformin), pkt. 4.2 og 4.3', url: `${SPC}2001-01628.pdf` },
    trinn: [
      { fra: 0, til: 30, niva: NIVA.HOY, tekst: 'Metformin er kontraindisert ved GFR under 30 ml/min.' },
      { fra: 30, til: 45, niva: NIVA.VURDER, maksDognMg: 1000, tekst: 'Ved GFR 30 til 44 ml/min er maksimal døgndose 1000 mg, fordelt på 2 til 3 doser.' },
      { fra: 45, til: 60, niva: NIVA.VURDER, maksDognMg: 2000, tekst: 'Ved GFR 45 til 59 ml/min er maksimal døgndose 2000 mg, fordelt på 2 til 3 doser.' },
    ],
  },
  {
    id: 'NYRE-nitrofurantoin', sokeord: 'nitrofurantoin', virkestoff: 'Nitrofurantoin', atc: ['J01XE01'], maal: 'egfr',
    kilde: { navn: 'Preparatomtale Furadantin (nitrofurantoin), pkt. 4.3', url: `${SPC}0000-03741.pdf` },
    trinn: [
      { fra: 0, til: 45, niva: NIVA.HOY, tekst: 'Nitrofurantoin er kontraindisert ved eGFR under 45 ml/min. Preparatomtalen åpner for forsiktig korttidsbruk ved eGFR 30 til 44 ml/min i enkelte tilfeller av ukomplisert nedre urinveisinfeksjon med resistente bakterier, når fordelene oppveier risikoen.' },
    ],
  },
  {
    id: 'NYRE-alendronat', sokeord: 'alendron', virkestoff: 'Alendronat', atc: ['M05BA04'], maal: 'egfr',
    kilde: { navn: 'Preparatomtale Alendronat Bluefish 70 mg, pkt. 4.2 og 4.4', url: `${SPC}08-5760.pdf` },
    trinn: [
      { fra: 0, til: 35, niva: NIVA.VURDER, tekst: 'Alendronat anbefales ikke ved GFR under 35 ml/min, på grunn av manglende erfaring.' },
    ],
  },
  {
    id: 'NYRE-sitagliptin', sokeord: 'sitagliptin', virkestoff: 'Sitagliptin', atc: ['A10BH01'], maal: 'egfr',
    kilde: { navn: 'Preparatomtale Sitagliptin Glenmark, pkt. 4.2', url: `${SPC}20-13482.pdf` },
    trinn: [
      { fra: 0, til: 30, niva: NIVA.VURDER, maksDognMg: 25, tekst: 'Ved GFR under 30 ml/min er dosen 25 mg én gang daglig.' },
      { fra: 30, til: 45, niva: NIVA.VURDER, maksDognMg: 50, tekst: 'Ved GFR 30 til 44 ml/min er dosen 50 mg én gang daglig.' },
    ],
  },
  {
    id: 'NYRE-dabigatran', sokeord: 'dabigatran', virkestoff: 'Dabigatran', atc: ['B01AE07'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Dabigatran etexilate Medical Valley 110 mg, pkt. 4.2 og 4.3', url: `${SPC}21-14404.pdf` },
    trinn: [
      { fra: 0, til: 30, niva: NIVA.HOY, tekst: 'Dabigatran er kontraindisert ved kreatininclearance under 30 ml/min.' },
      { fra: 30, tilMed: 50, niva: NIVA.VURDER, tekst: 'Ved kreatininclearance 30 til 50 ml/min bør dosereduksjon vurderes ut fra individuell risiko for tromboembolisme og blødning (indikasjonene atrieflimmer og DVT/LE).' },
    ],
  },
  {
    id: 'NYRE-apiksaban', sokeord: 'apiksaban', virkestoff: 'Apiksaban', atc: ['B01AF02'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Apixaban Medical Valley 2,5 mg, pkt. 4.2 og 4.4', url: `${SPC}23-15363.pdf` },
    trinn: [
      { fra: 0, til: 15, niva: NIVA.VURDER, tekst: 'Apiksaban anbefales ikke ved kreatininclearance under 15 ml/min eller hos pasienter i dialyse, fordi klinisk erfaring mangler.' },
      { fra: 15, til: 30, niva: NIVA.VURDER, maksDognMg: 5, maksGjelder: 'ved ikke-valvulær atrieflimmer', beholdNiva: true, tekst: 'Ved kreatininclearance 15 til 29 ml/min skal pasienter med ikke-valvulær atrieflimmer ha 2,5 mg to ganger daglig. Ved andre indikasjoner skal apiksaban brukes med forsiktighet.' },
    ],
  },
  {
    id: 'NYRE-rivaroksaban', sokeord: 'rivaroksaban', virkestoff: 'Rivaroksaban', atc: ['B01AF01'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Rivaroxaban Sandoz 20 mg, pkt. 4.2 og 4.4', url: `${SPC}16-11361.pdf` },
    trinn: [
      { fra: 0, til: 15, niva: NIVA.VURDER, tekst: 'Rivaroksaban anbefales ikke ved kreatininclearance under 15 ml/min.' },
      { fra: 15, til: 30, niva: NIVA.VURDER, maksDognMg: 15, maksGjelder: 'ved ikke-klaffeassosiert atrieflimmer', beholdNiva: true, tekst: 'Ved kreatininclearance 15 til 29 ml/min skal rivaroksaban brukes med forsiktighet, fordi plasmakonsentrasjonen kan være betydelig økt. Ved ikke-klaffeassosiert atrieflimmer er anbefalt dose 15 mg én gang daglig. Ved andre indikasjoner og styrker gjelder egne råd. Se preparatomtalen for den aktuelle styrken.' },
      { fra: 30, til: 50, niva: NIVA.VURDER, maksDognMg: 15, maksGjelder: 'ved ikke-klaffeassosiert atrieflimmer', tekst: 'Ved kreatininclearance 30 til 49 ml/min er anbefalt dose ved ikke-klaffeassosiert atrieflimmer 15 mg én gang daglig. Ved behandling og forebygging av DVT og LE gjelder egne råd, og for 10 mg og 2,5 mg er dosejustering ikke nødvendig. Se preparatomtalen for den aktuelle styrken.' },
    ],
  },
  {
    id: 'NYRE-edoksaban', sokeord: 'edoksaban', virkestoff: 'Edoksaban', atc: ['B01AF03'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Lixiana (edoksaban), pkt. 4.2', url: EMA('lixiana') },
    trinn: [
      { fra: 0, til: 15, niva: NIVA.VURDER, tekst: 'Edoksaban anbefales ikke ved kreatininclearance under 15 ml/min eller i dialyse.' },
      { fra: 15, tilMed: 50, niva: NIVA.VURDER, maksDognMg: 30, tekst: 'Ved kreatininclearance 15 til 50 ml/min er anbefalt dose 30 mg én gang daglig (atrieflimmer og venøs tromboembolisme).' },
    ],
  },
  {
    id: 'NYRE-memantin', sokeord: 'memantin', virkestoff: 'Memantin', atc: ['N06DX01'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Ebixa (memantin), pkt. 4.2', url: EMA('ebixa') },
    trinn: [
      { fra: 0, til: 5, niva: NIVA.MANGLER, tekst: 'Preparatomtalen gir doseråd for kreatininclearance 5 til 29 ml/min. Lavere verdier er ikke omtalt i doseringsrådet.' },
      { fra: 5, til: 30, niva: NIVA.VURDER, maksDognMg: 10, tekst: 'Ved kreatininclearance 5 til 29 ml/min bør døgndosen være 10 mg.' },
      { fra: 30, til: 50, niva: NIVA.VURDER, maksDognMg: 20, anbefaltDognMg: 10, tekst: 'Ved kreatininclearance 30 til 49 ml/min bør døgndosen være 10 mg. Dersom dette tolereres godt i minst 7 dager, kan dosen økes til 20 mg per dag etter vanlig opptrappingsplan.' },
    ],
  },
  {
    id: 'NYRE-pregabalin', sokeord: 'pregabalin', virkestoff: 'Pregabalin', atc: ['N02BF02', 'N03AX16'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Lyrica (pregabalin), pkt. 4.2, tabell 1', url: EMA('lyrica') },
    trinn: [
      { fra: 0, til: 15, niva: NIVA.VURDER, maksDognMg: 75, tekst: 'Ved kreatininclearance under 15 ml/min er maksimal døgndose 75 mg, gitt én gang daglig.' },
      { fra: 15, til: 30, niva: NIVA.VURDER, maksDognMg: 150, tekst: 'Ved kreatininclearance 15 til 29 ml/min er maksimal døgndose 150 mg, gitt én eller to ganger daglig.' },
      { fra: 30, til: 60, niva: NIVA.VURDER, maksDognMg: 300, tekst: 'Ved kreatininclearance 30 til 59 ml/min er maksimal døgndose 300 mg, fordelt på to eller tre doser.' },
    ],
  },
  {
    id: 'NYRE-gabapentin', sokeord: 'gabapentin', virkestoff: 'Gabapentin', atc: ['N02BF01', 'N03AX12'], maal: 'crcl',
    kilde: { navn: 'Preparatomtale Neurontin (gabapentin), pkt. 4.2, tabell 2', url: `${SPC}2000-02995.pdf` },
    trinn: [
      { fra: 0, til: 15, niva: NIVA.VURDER, maksDognMg: 300, tekst: 'Ved kreatininclearance under 15 ml/min er døgndosen 150 til 300 mg, og dosen bør reduseres i forhold til clearance.' },
      { fra: 15, til: 30, niva: NIVA.VURDER, maksDognMg: 600, tekst: 'Ved kreatininclearance 15 til 29 ml/min er døgndosen 150 til 600 mg.' },
      { fra: 30, til: 50, niva: NIVA.VURDER, maksDognMg: 900, tekst: 'Ved kreatininclearance 30 til 49 ml/min er døgndosen 300 til 900 mg.' },
      { fra: 50, til: 80, niva: NIVA.VURDER, maksDognMg: 1800, tekst: 'Ved kreatininclearance 50 til 79 ml/min er døgndosen 600 til 1800 mg.' },
    ],
  },
];

// Tilleggsregel for apiksaban som bygger på alder, vekt og kreatinin (ikke clearance).
export const APIKSABAN_DOSEKRITERIER = {
  id: 'NYRE-apiksaban-dosekriterier',
  kilde: NYREREGLER.find((r) => r.id === 'NYRE-apiksaban').kilde,
  tekst: 'Ved ikke-valvulær atrieflimmer er anbefalt dose 2,5 mg to ganger daglig når minst to av disse er oppfylt: alder 80 år eller mer, kroppsvekt 60 kg eller mindre, serumkreatinin 133 mikromol/l eller mer.',
};

// Tilleggsregel for edoksaban som bygger på kroppsvekt.
export const EDOKSABAN_VEKT = {
  id: 'NYRE-edoksaban-vekt',
  kilde: NYREREGLER.find((r) => r.id === 'NYRE-edoksaban').kilde,
  tekst: 'Ved atrieflimmer og venøs tromboembolisme er anbefalt dose 30 mg én gang daglig hos pasienter med kroppsvekt 60 kg eller mindre. Det samme gjelder ved samtidig bruk av P-gp-hemmerne ciklosporin, dronedaron, erytromycin eller ketokonazol, som piloten ikke sjekker.',
};

// Tilleggsregel for dabigatran som bygger på alder.
export const DABIGATRAN_ALDER = {
  id: 'NYRE-dabigatran-alder',
  kilde: NYREREGLER.find((r) => r.id === 'NYRE-dabigatran').kilde,
  tekst: 'Hos pasienter på 80 år eller mer anbefaler preparatomtalen redusert dose, 110 mg to ganger daglig (indikasjonene atrieflimmer og DVT/LE). Det samme gjelder ved samtidig bruk av verapamil, og dosereduksjon bør vurderes i alderen 75 til 80 år. Disse to forholdene sjekker piloten ikke.',
};

function beskrivMaal(maal, nf) {
  if (maal === 'egfr') {
    const k = nf.egfrKilde === 'oppgitt' ? 'oppgitt av bruker' : 'beregnet med CKD-EPI 2009';
    return `eGFR ${formaterTall(nf.egfr)} ml/min/1,73 m² (${k})`;
  }
  return `Kreatininclearance ${formaterTall(nf.crcl)} ml/min (Cockcroft-Gault)`;
}

/** Vurderer nyreregler. Returnerer { nyrefunksjon, funn, dekket, ikkeDekket }. */
export function vurderNyre(pasient, legemidler) {
  const nf = nyrefunksjon(pasient);
  const ut = [];
  const dekket = [];
  const ikkeDekket = [];
  for (const lm of kjente(legemidler)) {
    const regel = NYREREGLER.find((r) => harAtc(lm.atc, r.atc));
    if (!regel) {
      ikkeDekket.push(lm.navn);
      const navn = String(lm.atcNavn || '').toLowerCase();
      const inneholder = NYREREGLER.filter((r) => navn.includes(r.sokeord));
      if (inneholder.length) {
        ut.push(funn({
          id: `NYRE-kombinasjon-${lm.atc}`, modul: 'nyre', niva: NIVA.MANGLER,
          tittel: `Kombinasjonspreparat er ikke vurdert mot nyrefunksjon: ${lm.navn}`,
          utlosere: [`${lm.navn} (ATC ${lm.atc}, ${lm.atcNavn})`],
          tekst: `Preparatet inneholder ${inneholder.map((r) => r.virkestoff.toLowerCase()).join(' og ')}. Piloten har nyreregler for enkeltpreparatet, men har ikke kontrollert preparatomtalen for kombinasjonen. Nyrefunksjon er derfor ikke vurdert for dette legemidlet. Slå opp i preparatomtalen.`,
          begrunnelse: 'Grensene for enkeltpreparatet kan ikke uten videre overføres til kombinasjonspreparater.',
          kilde: inneholder[0].kilde, legemidler: [lm.navn],
        }));
      }
      continue;
    }
    dekket.push(lm.navn);
    const verdi = regel.maal === 'egfr' ? nf.egfr : nf.crcl;
    if (verdi === null) {
      const mangler = regel.maal === 'egfr' ? nf.manglerEgfr : nf.manglerCrcl;
      ut.push(funn({
        id: `${regel.id}-mangler`, modul: 'nyre', niva: NIVA.MANGLER,
        tittel: `${regel.virkestoff}: nyrefunksjon kan ikke vurderes`,
        utlosere: [`${lm.navn} (ATC ${lm.atc})`, `Mangler: ${mangler.join(', ')}`],
        tekst: `Preparatomtalen har grenser basert på ${regel.maal === 'egfr' ? 'GFR' : 'kreatininclearance (Cockcroft-Gault)'}. Regelen er ikke vurdert fordi opplysninger mangler.`,
        begrunnelse: 'Uten nyrefunksjonsmål kan grensene ikke sjekkes.',
        kilde: regel.kilde, legemidler: [lm.navn],
      }));
    } else {
      const trinn = regel.trinn.find((t) => verdi >= t.fra && (t.tilMed !== undefined ? verdi <= t.tilMed : verdi < t.til));
      if (trinn) {
        const utl = [`${lm.navn} (ATC ${lm.atc})`, beskrivMaal(regel.maal, nf)];
        let niva = trinn.niva;
        let tillegg = '';
        const dose = dognDose(lm);
        if (trinn.maksDognMg !== undefined) {
          const gjelder = trinn.maksGjelder ? ` ${trinn.maksGjelder}` : '';
          if (erIkkeDaglig(lm)) {
            utl.push(`Ført med intervall: ${intervallNavn(lm).toLowerCase()}. Dosen er ikke en døgndose`);
            tillegg = ` Legemidlet er ikke ført med daglig dosering. Dosen er derfor ikke sammenlignet med grensen på ${formaterTall(trinn.maksDognMg, trinn.maksDognMg % 1 ? 1 : 0)} mg per døgn${gjelder}. Kontroller at intervallet er riktig lagt inn.`;
          } else if (dose === null) {
            utl.push('Døgndose i mg: ikke oppgitt');
            tillegg = ` Døgndosen er ikke oppgitt og må kontrolleres mot grensen på ${formaterTall(trinn.maksDognMg, trinn.maksDognMg % 1 ? 1 : 0)} mg${gjelder}.`;
          } else if (dose > trinn.maksDognMg) {
            utl.push(`Oppgitt døgndose ${formaterTall(dose, dose % 1 ? 1 : 0)} mg er over ${formaterTall(trinn.maksDognMg)} mg`);
            tillegg = ` Oppgitt døgndose er høyere enn grensen${gjelder}.`;
          } else {
            utl.push(`Oppgitt døgndose ${formaterTall(dose, dose % 1 ? 1 : 0)} mg er ikke over ${formaterTall(trinn.maksDognMg)} mg`);
            if (trinn.anbefaltDognMg !== undefined && dose > trinn.anbefaltDognMg) {
              tillegg = ' Oppgitt døgndose er over startnivået i preparatomtalen, men innenfor det som kan gis ved god toleranse.';
            } else if (trinn.beholdNiva) {
              tillegg = ` Oppgitt døgndose er innenfor grensen${gjelder}.`;
            } else {
              niva = NIVA.INFO;
              tillegg = ' Oppgitt døgndose er innenfor grensen.';
            }
          }
        }
        ut.push(funn({
          id: regel.id, modul: 'nyre', niva,
          tittel: `${regel.virkestoff} og nedsatt nyrefunksjon`,
          utlosere: utl, tekst: trinn.tekst + tillegg,
          begrunnelse: regel.maal === 'egfr'
            ? 'Grensen er hentet fra preparatomtalen, som oppgir GFR i ml/min. Piloten bruker eGFR normalisert til 1,73 m² uten omregning, noe som kan overvurdere nyrefunksjonen hos små pasienter. Doseendring skal alltid vurderes av lege.'
            : 'Grensen er hentet fra preparatomtalen. Doseendring skal alltid vurderes av lege.',
          kilde: regel.kilde, legemidler: [lm.navn],
        }));
      }
    }
    if (regel.id === 'NYRE-apiksaban') {
      const kr = [];
      const al = tall(pasient.alder), v = tall(pasient.vekt), k = tall(pasient.kreatinin);
      if (al !== null && al >= 80) kr.push(`Alder ${al} år`);
      if (v !== null && v <= 60) kr.push(`Vekt ${formaterTall(v, v % 1 ? 1 : 0)} kg`);
      if (k !== null && k >= 133) kr.push(`Serumkreatinin ${formaterTall(k)} mikromol/l`);
      const ukjent = [al === null ? 'alder' : null, v === null ? 'vekt' : null, k === null ? 'serumkreatinin' : null].filter(Boolean);
      if (kr.length >= 2) {
        const dose = dognDose(lm);
        const hoy = dose !== null && dose > 5;
        ut.push(funn({
          id: APIKSABAN_DOSEKRITERIER.id, modul: 'nyre',
          niva: dose !== null && !hoy ? NIVA.INFO : NIVA.VURDER,
          tittel: 'Apiksaban: kriterier for redusert dose ved atrieflimmer',
          utlosere: [`${lm.navn} (ATC ${lm.atc})`, ...kr,
            dose === null ? 'Døgndose i mg: ikke oppgitt' : `Oppgitt døgndose ${formaterTall(dose, dose % 1 ? 1 : 0)} mg`,
            pasient.diagnoser.atrieflimmer ? 'Atrieflimmer: krysset av' : 'Atrieflimmer: ikke krysset av'],
          tekst: APIKSABAN_DOSEKRITERIER.tekst + (hoy ? ' Oppgitt døgndose er høyere enn 5 mg.' : '') + (pasient.diagnoser.atrieflimmer ? '' : ' Gjelder bare når indikasjonen er ikke-valvulær atrieflimmer.'),
          begrunnelse: 'Kriteriene er hentet fra preparatomtalen.',
          kilde: APIKSABAN_DOSEKRITERIER.kilde, legemidler: [lm.navn],
        }));
      } else if (kr.length + ukjent.length >= 2) {
        ut.push(funn({
          id: `${APIKSABAN_DOSEKRITERIER.id}-mangler`, modul: 'nyre', niva: NIVA.MANGLER,
          tittel: 'Apiksaban: dosekriterier kan ikke vurderes fullt ut',
          utlosere: [`${lm.navn} (ATC ${lm.atc})`, `Mangler: ${ukjent.join(', ')}`, ...kr],
          tekst: APIKSABAN_DOSEKRITERIER.tekst,
          begrunnelse: 'Uten alle tre opplysningene kan kriteriene ikke sjekkes.',
          kilde: APIKSABAN_DOSEKRITERIER.kilde, legemidler: [lm.navn],
        }));
      }
    }
    if (regel.id === 'NYRE-edoksaban') {
      const v = tall(pasient.vekt);
      const dose = dognDose(lm);
      if (v === null) {
        ut.push(funn({
          id: `${EDOKSABAN_VEKT.id}-mangler`, modul: 'nyre', niva: NIVA.MANGLER,
          tittel: 'Edoksaban: vektkriteriet kan ikke vurderes',
          utlosere: [`${lm.navn} (ATC ${lm.atc})`, 'Mangler: vekt'],
          tekst: EDOKSABAN_VEKT.tekst, begrunnelse: 'Uten vekt kan kriteriet ikke sjekkes.',
          kilde: EDOKSABAN_VEKT.kilde, legemidler: [lm.navn],
        }));
      } else if (v <= 60) {
        ut.push(funn({
          id: EDOKSABAN_VEKT.id, modul: 'nyre', niva: dose !== null && dose <= 30 ? NIVA.INFO : NIVA.VURDER,
          tittel: 'Edoksaban: redusert dose ved lav kroppsvekt',
          utlosere: [`${lm.navn} (ATC ${lm.atc})`, `Vekt ${formaterTall(v, v % 1 ? 1 : 0)} kg`,
            dose === null ? 'Døgndose i mg: ikke oppgitt' : `Oppgitt døgndose ${formaterTall(dose)} mg`],
          tekst: EDOKSABAN_VEKT.tekst, begrunnelse: 'Kriteriet er hentet fra preparatomtalen.',
          kilde: EDOKSABAN_VEKT.kilde, legemidler: [lm.navn],
        }));
      }
    }
    if (regel.id === 'NYRE-dabigatran') {
      const al = tall(pasient.alder);
      if (al !== null && al >= 80) {
        const dose = dognDose(lm);
        ut.push(funn({
          id: DABIGATRAN_ALDER.id, modul: 'nyre',
          niva: dose !== null && dose <= 220 ? NIVA.INFO : NIVA.VURDER,
          tittel: 'Dabigatran: redusert dose fra 80 år',
          utlosere: [`${lm.navn} (ATC ${lm.atc})`, `Alder ${al} år`,
            dose === null ? 'Døgndose i mg: ikke oppgitt' : `Oppgitt døgndose ${formaterTall(dose)} mg`],
          tekst: DABIGATRAN_ALDER.tekst,
          begrunnelse: 'Anbefalingen er hentet fra doseringstabellen i preparatomtalen.',
          kilde: DABIGATRAN_ALDER.kilde, legemidler: [lm.navn],
        }));
      }
    }
  }
  return { nyrefunksjon: nf, funn: ut, dekket, ikkeDekket };
}
