// Legemiddelklasser som kan øke fallrisiko, etter STOPPFall.
// Kilde: Seppala LJ et al. STOPPFall (Screening Tool of Older Persons Prescriptions
// in older adults with high fall risk): a Delphi study by the EuGMS Task and Finish
// Group on Fall-Risk-Increasing Drugs. Age Ageing 2021;50(4):1189-1199.
// doi:10.1093/ageing/afaa249
//
// Klassene er gjengitt med egne ord. Koblingen fra klasse til ATC-koder er pilotens
// egen operasjonalisering og er ikke en del av artikkelen.
import { NIVA, funn, harAtc, kjente } from '../kjerne/felles.js';
import { acbOppslag } from './antikolinerg.js';

export const KILDE_STOPPFALL = {
  navn: 'Seppala LJ et al. STOPPFall. Age Ageing 2021;50(4):1189-1199',
  url: 'https://doi.org/10.1093/ageing/afaa249',
};

export const FALLKLASSER = [
  { id: 'FALL-benzodiazepiner', navn: 'Benzodiazepiner', atc: ['N05BA', 'N05CD', 'N03AE'] },
  { id: 'FALL-z-hypnotika', navn: 'Benzodiazepinlignende legemidler', atc: ['N05CF'] },
  { id: 'FALL-antipsykotika', navn: 'Antipsykotika', atc: ['N05A'], unntak: ['N05AN'] },
  { id: 'FALL-opioider', navn: 'Opioider', atc: ['N02A', 'N07BC', 'R05DA01', 'R05DA03', 'R05DA04'] },
  { id: 'FALL-antidepressiva', navn: 'Antidepressiva', atc: ['N06A', 'N06CA'] },
  { id: 'FALL-antiepileptika', navn: 'Antiepileptika', atc: ['N03A', 'N02BF'], unntak: ['N03AE'] },
  { id: 'FALL-diuretika', navn: 'Diuretika', atc: ['C03', 'C07B', 'C07C', 'C08G', 'C09BA', 'C09BX01', 'C09DA', 'C09DX01', 'C09DX03', 'C09XA52'], unntak: ['C03XA'] },
  { id: 'FALL-alfablokker-bt', navn: 'Alfablokkere brukt som blodtrykksmiddel', atc: ['C02CA'] },
  { id: 'FALL-alfablokker-prostata', navn: 'Alfablokkere ved prostatahyperplasi', atc: ['G04CA'] },
  { id: 'FALL-sentralt-virkende', navn: 'Sentralt virkende antihypertensiva', atc: ['C02A'], unntak: ['C02AC02'] },
  { id: 'FALL-antihistaminer', navn: 'Sederende antihistaminer', atc: ['R06AA', 'R06AB', 'R06AD', 'R06AE03', 'R06AE05', 'R06AX02', 'N05BB01'] },
  { id: 'FALL-vasodilatorer', navn: 'Vasodilatorer ved hjertesykdom', atc: ['C01D'] },
  { id: 'FALL-blaere', navn: 'Legemidler mot overaktiv blære og urgeinkontinens', atc: ['G04BD'] },
];

// Den fjortende klassen i STOPPFall er antikolinerge legemidler. Piloten bruker
// skår 3 i Kiesel 2018 som operasjonalisering.
export const FALL_ANTIKOLINERGE = { id: 'FALL-antikolinerge', navn: 'Antikolinerge legemidler (skår 3 i Kiesel 2018)' };

export function vurderFallrisiko(pasient, legemidler, acb) {
  const grupper = [];
  for (const k of FALLKLASSER) {
    const treff = kjente(legemidler).filter((l) => harAtc(l.atc, k.atc) && !(k.unntak && harAtc(l.atc, k.unntak)));
    if (treff.length) grupper.push({ klasse: k, treff });
  }
  const antikol = kjente(legemidler).filter((l) => { const p = acbOppslag(l.atc, acb); return p && p.skaar === 3; });
  if (antikol.length) grupper.push({ klasse: FALL_ANTIKOLINERGE, treff: antikol });
  const ut = [];
  if (grupper.length) {
    const navn = [...new Set(grupper.flatMap((g) => g.treff.map((l) => l.navn)))];
    ut.push(funn({
      id: 'FALL-oversikt', modul: 'fallrisiko', niva: NIVA.VURDER,
      tittel: `Legemidler i klasser som kan øke fallrisiko: ${navn.length}`,
      utlosere: grupper.map((g) => `${g.klasse.navn}: ${g.treff.map((l) => `${l.navn} (ATC ${l.atc})`).join(', ')}`),
      tekst: 'Legemidlene tilhører klasser som et europeisk ekspertpanel har ført opp som fallrisikoøkende hos eldre. STOPPFall anbefaler å vurdere seponering når indikasjon mangler eller et tryggere alternativ finnes, og ellers ved symptomer som svimmelhet, ortostatisk hypotensjon eller sedasjon. Flere av klassene bør trappes ned gradvis.',
      begrunnelse: 'STOPPFall er et konsensusverktøy (Delphi) laget for eldre med høy fallrisiko, og er ment som del av en samlet vurdering. Listen sier ikke noe om hvor stor risikoen er for den enkelte pasient. Piloten registrerer ikke fallhistorikk.',
      kilde: KILDE_STOPPFALL, legemidler: navn,
    }));
  }
  return { grupper: grupper.map((g) => ({ id: g.klasse.id, navn: g.klasse.navn, legemidler: g.treff.map((l) => l.navn) })), funn: ut };
}
