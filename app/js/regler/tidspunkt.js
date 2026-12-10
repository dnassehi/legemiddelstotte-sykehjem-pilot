// Administrasjonstidspunkter: oversikt og forsiktige merknader.
// Modulen foreslår aldri doseendring. Forholdsregler ved inntak hentes fra FEST.
import { NIVA, funn } from '../kjerne/felles.js';
import { erDaglig, intervallNavn } from '../kjerne/intervall.js';

export const TIDSPUNKTER = [
  { id: 'morgen', navn: 'Morgen', ca: 'ca. kl. 08' },
  { id: 'formiddag', navn: 'Formiddag', ca: 'ca. kl. 12' },
  { id: 'ettermiddag', navn: 'Ettermiddag', ca: 'ca. kl. 16' },
  { id: 'kveld', navn: 'Kveld', ca: 'ca. kl. 20' },
  { id: 'natt', navn: 'Natt', ca: 'ca. kl. 22' },
];

export const KILDE_FEST_ADM = {
  navn: 'FEST, forholdsregler ved inntak (DMP, NLOD 2.0)',
  url: 'https://www.dmp.no/om-oss/distribusjon-av-legemiddeldata/fest',
};

// Forholdsregler i FEST som binder legemidlet til et tidspunkt, måltid eller til
// avstand fra andre legemidler. Slike legemidler tas aldri med i merknader om samling.
const SENGETID = ['Tas ved sengetid', 'Bør tas ved sengetid', '1/2-1 time før sengetid', '1-2 timer før sengetid', 'Innføres i endetarmen ved sengetid', 'Innføres i skjeden ved sengetid'];
const ADSKILT = [
  'Tas minst 30 min før frokost, andre medisiner og annen drikke',
  'Tas minst 1 time før frokost, andre medisiner og annen drikke',
  'Vent minst 30 min før du spiser, drikker eller tar andre orale legemidler',
];
const BUNDET_MONSTER = [/måltid/i, /frokost/i, /fastende/i, /tom mage/i, /sengetid/i, /kveldsmat/i, /hver 12\. time/i, /meieriprodukter/i, /fettholdig mat/i, /spise/i, /mat og drikke/i, /INR/i];

export function bundneForholdsregler(lm) {
  return (lm.forholdsregler || []).filter((f) => BUNDET_MONSTER.some((m) => m.test(f)));
}

function brukteTider(lm) {
  return TIDSPUNKTER.filter((t) => lm.tider && String(lm.tider[t.id] || '').trim() !== '').map((t) => t.id);
}

function spcLenke(lm) {
  return lm.spc ? [{ navn: `Preparatomtale ${lm.navn}`, url: lm.spc }] : [];
}

export function vurderTidspunkter(pasient, legemidler) {
  // Bare faste legemidler som gis daglig telles i døgnoversikten. Legemidler med lengre
  // intervall vises i egen oversikt (modulen for doseringsintervall).
  const faste = legemidler.filter((l) => l.fast && erDaglig(l));
  const ikkeDaglige = legemidler.filter((l) => l.fast && !erDaglig(l));
  const behov = legemidler.filter((l) => !l.fast);
  const oversikt = TIDSPUNKTER.map((t) => ({
    ...t,
    legemidler: faste
      .filter((l) => String((l.tider || {})[t.id] || '').trim() !== '')
      .map((l) => ({ navn: l.navn, mengde: String(l.tider[t.id]).trim(), forholdsregler: l.forholdsregler || [] })),
  }));
  const utenTid = faste.filter((l) => brukteTider(l).length === 0);
  const runder = oversikt.filter((o) => o.legemidler.length > 0);
  const ut = [];

  if (faste.length || ikkeDaglige.length) {
    ut.push(funn({
      id: 'TID-oversikt', modul: 'tidspunkt', niva: NIVA.INFO,
      tittel: `Faste daglige legemidler gis på ${runder.length} tidspunkter per døgn`,
      utlosere: [
        ...runder.map((o) => `${o.navn} (${o.ca}): ${o.legemidler.length} legemidler`),
        ...(ikkeDaglige.length ? [`Ikke talt med, fordi de ikke gis daglig: ${ikkeDaglige.map((l) => `${l.navn} (${intervallNavn(l).toLowerCase()})`).join(', ')}`] : []),
      ],
      tekst: `Oversikten bygger bare på tidspunktene som er lagt inn. Den sier ikke noe om hvorvidt tidspunktene er riktige.${ikkeDaglige.length ? ' Legemidler som gis sjeldnere enn daglig, kommer i tillegg på de dagene de gis. Se egen oversikt.' : ''}`,
      begrunnelse: 'Ren opptelling av innlagte tidspunkter.',
      kilde: { navn: 'Innlagte opplysninger i kasuset', url: '' },
      legemidler: [...faste, ...ikkeDaglige].map((l) => l.navn),
    }));
  }
  for (const l of utenTid) {
    ut.push(funn({
      id: `TID-mangler-${l.id}`, modul: 'tidspunkt', niva: NIVA.MANGLER,
      tittel: `Tidspunkt mangler: ${l.navn}`,
      utlosere: [`${l.navn} er ført som fast, men uten tidspunkt`],
      tekst: 'Legemidlet er ikke med i tidspunktoversikten.',
      begrunnelse: 'Uten tidspunkt kan legemidlet ikke vurderes i denne modulen.',
      kilde: { navn: 'Innlagte opplysninger i kasuset', url: '' }, legemidler: [l.navn],
    }));
  }

  // T-sengetid: FEST sier sengetid, men legemidlet er bare ført på dagtid.
  for (const l of faste) {
    const tider = brukteTider(l);
    if (!tider.length) continue;
    const s = (l.forholdsregler || []).filter((f) => SENGETID.includes(f));
    if (s.length && !tider.includes('kveld') && !tider.includes('natt')) {
      ut.push(funn({
        id: `TID-sengetid-${l.id}`, modul: 'tidspunkt', niva: NIVA.VURDER,
        tittel: `Tidspunkt avviker fra forholdsregel i FEST: ${l.navn}`,
        utlosere: [`${l.navn}: FEST angir "${s.join('", "')}"`, `Ført på: ${tider.map((id) => TIDSPUNKTER.find((t) => t.id === id).navn).join(', ')}`],
        tekst: 'Kontroller om tidspunktet er valgt bevisst. Forholdsregelen i FEST er generell og kan avvike fra det som er avtalt for pasienten.',
        begrunnelse: 'Sammenligning av innlagt tidspunkt med forholdsregel ved inntak i FEST.',
        kilde: KILDE_FEST_ADM, legemidler: [l.navn], lenker: spcLenke(l),
      }));
    }
    const a = (l.forholdsregler || []).filter((f) => ADSKILT.includes(f));
    if (a.length) {
      for (const id of tider) {
        const samtidig = oversikt.find((o) => o.id === id).legemidler.filter((x) => x.navn !== l.navn);
        if (samtidig.length) {
          const navn = TIDSPUNKTER.find((t) => t.id === id).navn;
          ut.push(funn({
            id: `TID-adskilt-${l.id}-${id}`, modul: 'tidspunkt', niva: NIVA.VURDER,
            tittel: `Skal tas adskilt fra andre legemidler: ${l.navn}`,
            utlosere: [`${l.navn}: FEST angir "${a.join('", "')}"`, `Ført på ${navn} sammen med ${samtidig.length} andre legemidler`],
            tekst: 'Legemidlet er ført på samme tidspunkt som andre legemidler. Kontroller at det i praksis gis adskilt, slik forholdsregelen beskriver.',
            begrunnelse: 'Sammenligning av innlagt tidspunkt med forholdsregel ved inntak i FEST.',
            kilde: KILDE_FEST_ADM, legemidler: [l.navn], lenker: spcLenke(l),
          }));
        }
      }
    }
  }

  // Legemidler som ikke gis daglig, men som FEST sier skal tas adskilt fra andre legemidler.
  for (const l of ikkeDaglige) {
    const a = (l.forholdsregler || []).filter((f) => ADSKILT.includes(f));
    if (!a.length) continue;
    ut.push(funn({
      id: `TID-adskilt-ikkedaglig-${l.id}`, modul: 'tidspunkt', niva: NIVA.VURDER,
      tittel: `Skal tas adskilt fra andre legemidler den dagen det gis: ${l.navn}`,
      utlosere: [`${l.navn}: FEST angir "${a.join('", "')}"`, `Ført med intervall: ${intervallNavn(l).toLowerCase()}`],
      tekst: 'Legemidlet gis ikke daglig og står derfor ikke i døgnoversikten. Den dagen det gis, må det gis adskilt fra de øvrige legemidlene, slik forholdsregelen beskriver.',
      begrunnelse: 'Forholdsregel ved inntak i FEST.',
      kilde: KILDE_FEST_ADM, legemidler: [l.navn], lenker: spcLenke(l),
    }));
  }

  // T-samling: tidspunkter med ett eller to legemidler som bare gis på dette tidspunktet.
  if (runder.length >= 2) {
    for (const o of runder) {
      if (o.legemidler.length > 2) continue;
      const kandidater = faste.filter((l) => {
        const tider = brukteTider(l);
        return tider.length === 1 && tider[0] === o.id;
      });
      if (kandidater.length !== o.legemidler.length) continue; // noen gis flere ganger daglig
      if (kandidater.some((l) => l.ukjent || !l.atc)) continue;
      const bundne = kandidater.filter((l) => bundneForholdsregler(l).length > 0);
      if (bundne.length) continue;
      ut.push(funn({
        id: `TID-samling-${o.id}`, modul: 'tidspunkt', niva: NIVA.BETINGET,
        tittel: `${o.navn} har bare ${kandidater.length === 1 ? 'ett fast legemiddel' : 'to faste legemidler'}`,
        utlosere: kandidater.map((l) => `${l.navn}: gis bare ${o.navn.toLowerCase()}, én gang daglig. FEST angir ingen forholdsregel om tidspunkt eller måltid.`),
        tekst: 'Dersom tidspunktet ikke er klinisk begrunnet, kan legen vurdere om dosen kan gis sammen med en annen runde. Mange legemidler har tidspunkt som er valgt av kliniske grunner, for eksempel sovemidler, diuretika, smertestillende og parkinsonmidler. Kontroller preparatomtalen før tidspunktet endres. Piloten foreslår ingen doseendring.',
        begrunnelse: 'Merknaden bygger bare på opptelling av tidspunkter og fravær av tidsbundne forholdsregler i FEST. At FEST ikke angir en forholdsregel, betyr ikke at tidspunktet er likegyldig.',
        kilde: KILDE_FEST_ADM, legemidler: kandidater.map((l) => l.navn),
        lenker: kandidater.flatMap(spcLenke),
      }));
    }
  }
  return { oversikt, vedBehov: behov.map((l) => l.navn), antallRunder: runder.length, funn: ut };
}
