// Doseringsintervall og sikkerhetsvarsler.
// Modulen gir oversikt over legemidler som ikke gis daglig, og noen få varsler der
// feil intervall eller seponering uten plan kan gi alvorlig skade. Hvert varsel er
// kontrollert mot en navngitt kilde. Modulen foreslår aldri dose eller intervall selv.
import { NIVA, funn, harAtc, kjente } from '../kjerne/felles.js';
import { INTERVALLER, intervallFor, erIkkeDaglig, intervallNavn } from '../kjerne/intervall.js';

const SPC = 'https://produktinformasjon.legemiddelsok.no/preparatomtaler/';

export const KILDE_PROLIA = {
  navn: 'Preparatomtale Prolia (denosumab), pkt. 4.2 og 4.4, avsnittet "Seponering av behandling"',
  url: 'https://www.ema.europa.eu/no/documents/product-information/prolia-epar-product-information_no.pdf',
};
export const KILDE_NLH_OSTEOPOROSE = {
  navn: 'Norsk legemiddelhåndbok, kapittel Osteoporose (revidert 01.10.2020)',
  url: 'https://www.legemiddelhandboka.no/muskel-og-skjelettsykdommer/osteoporose',
};
export const KILDE_METOTREKSAT = {
  navn: 'Preparatomtale Methotrexate Orion 2,5 mg tabletter, pkt. 4.2 og 4.9',
  url: `${SPC}15-10793.pdf`,
};
export const KILDE_ALENDRONAT_70 = {
  navn: 'Preparatomtale Alendronat Bluefish 70 mg, pkt. 4.2',
  url: `${SPC}08-5760.pdf`,
};
export const KILDE_FENTANYLPLASTER = {
  navn: 'Preparatomtale Fentanyl ratiopharm depotplaster, pkt. 4.2 og 5.2',
  url: `${SPC}06-3939.pdf`,
};
export const KILDE_BUPRENORFINPLASTER = {
  navn: 'Preparatomtale Bugnanto depotplaster (buprenorfin), pkt. 4.2. Samme intervall i preparatomtalen for Norspan',
  url: `${SPC}13-9923.pdf`,
};
const KILDE_INNLAGT = { navn: 'Innlagte opplysninger i kasuset og legemiddelform i FEST', url: '' };

export const KILDER_DOSERING = [
  KILDE_PROLIA, KILDE_NLH_OSTEOPOROSE, KILDE_METOTREKSAT, KILDE_ALENDRONAT_70, KILDE_FENTANYLPLASTER, KILDE_BUPRENORFINPLASTER,
];

const erPlaster = (lm) => /depotplaster/i.test(lm.form || '');
// Buprenorfinplaster med 5 til 30 mikrogram per time (sjudagersplaster). Sterkere plaster
// (for eksempel 35, 52,5 og 70 mikrogram per time) har annet intervall og er ikke dekket.
const erSjudagersBuprenorfin = (lm) => {
  const m = /(\d+(?:,\d+)?) mikrog\/time/.exec(lm.navn || '');
  return erPlaster(lm) && m !== null && Number(m[1].replace(',', '.')) <= 30;
};

/**
 * Regeldefinisjoner. Brukes både av motoren og av regelkatalogen.
 *  gjelder(lm): hvilke legemidler regelen ser på
 *  vurder(lm, kontekst): returnerer null (ingen funn) eller { niva, utlosere, tekst }
 */
export const DOSERINGSREGLER = [
  {
    id: 'DOS-denosumab-seponering', tittel: 'Denosumab: økt bruddrisiko ved seponering uten oppfølgende behandling',
    atc: ['M05BX04'], atcForklaring: 'Denosumab, alle styrker',
    beskrivelse: 'Vises alltid når denosumab står i legemiddellisten. Nivå `advarsel`.',
    kilde: KILDE_PROLIA, lenker: [KILDE_NLH_OSTEOPOROSE],
    begrunnelse: 'Preparatomtalen for Prolia, pkt. 4.4: etter seponering av denosumab forventes reduksjon i beinmineraltetthet, noe som medfører økt risiko for frakturer. Det anbefales å overvåke beinmineraltettheten, og alternativ behandling bør vurderes i henhold til kliniske retningslinjer. Norsk legemiddelhåndbok: denosumab bør enten brukes livet ut, eller en bør behandle med et bisfosfonat rett etter avsluttet denosumab-behandling.',
    gjelder: () => true,
    vurder: (lm, kontekst) => {
      const g3 = kontekst.stoppfrailG3;
      return {
        niva: NIVA.ADVARSEL,
        utlosere: [
          lm.fast ? `Ført med intervall: ${intervallNavn(lm).toLowerCase()}` : 'Ført som ved behov',
          g3 ? 'STOPPFrail-G3 (legemidler mot osteoporose) er utløst for dette kasuset' : null,
        ].filter(Boolean),
        tekst: `Denosumab skal ikke seponeres, og neste dose skal ikke utelates, uten en plan for oppfølgende behandling. Etter seponering forventes fall i beinmineraltetthet, og bruddrisikoen øker. Dette omtales ofte som rebound.${g3 ? ' STOPPFrail-G3 fører opp legemidler mot osteoporose som mulig uhensiktsmessige. For denosumab må dette veies mot bruddrisikoen ved seponering.' : ''} Kontroller når siste dose ble gitt, og avklar med lege om behandlingen skal fortsette eller erstattes. Varselet bygger på preparatomtalen for Prolia 60 mg (osteoporose). For denosumab 120 mg ved skjelettmetastaser gjelder egen preparatomtale.`,
      };
    },
  },
  {
    id: 'DOS-denosumab-intervall', tittel: 'Denosumab 60 mg: intervallet avviker fra preparatomtalen',
    atc: ['M05BX04'], atcForklaring: 'Denosumab der navnet i FEST inneholder 60 mg',
    beskrivelse: 'Fast denosumab 60 mg ført med annet intervall enn hver 6. måned. Nivå `vurder`.',
    kilde: KILDE_PROLIA,
    begrunnelse: 'Preparatomtalen for Prolia, pkt. 4.2: anbefalt dose er 60 mg som én subkutan injeksjon én gang hver 6. måned.',
    gjelder: (lm) => /\b60 mg/.test(lm.navn || ''),
    vurder: (lm) => (lm.fast && intervallFor(lm).id !== 'mnd6' ? {
      niva: NIVA.VURDER,
      utlosere: [`Ført med intervall: ${intervallNavn(lm).toLowerCase()}`],
      tekst: 'Preparatomtalen angir 60 mg én gang hver 6. måned. Kontroller at intervallet er riktig lagt inn.',
    } : null),
  },
  {
    id: 'DOS-teriparatid-seponering', tittel: 'Teriparatid: bør etterfølges av annen behandling',
    atc: ['H05AA02'], atcForklaring: 'Teriparatid',
    beskrivelse: 'Vises alltid når teriparatid står i legemiddellisten. Nivå `vurder`.',
    kilde: KILDE_NLH_OSTEOPOROSE,
    begrunnelse: 'Norsk legemiddelhåndbok: beinmassen faller raskt etter avsluttet behandling med teriparatid, og teriparatidbehandling bør etterfølges av behandling med resorpsjonshemmer.',
    gjelder: () => true,
    vurder: () => ({
      niva: NIVA.VURDER, utlosere: [],
      tekst: 'Dersom teriparatid avsluttes, bør legen ta stilling til oppfølgende behandling. Beinmassen faller raskt etter avsluttet behandling.',
    }),
  },
  {
    id: 'DOS-metotreksat-daglig', tittel: 'Metotreksat er ikke ført som ukentlig dosering',
    atc: ['L04AX03'], atcForklaring: 'Metotreksat som immunsuppressivt middel (tabletter, mikstur og injeksjon). Metotreksat i kreftbehandling (L01BA01) er ikke dekket',
    beskrivelse: 'Fast metotreksat ført daglig eller hver 3. dag gir nivå `advarsel`. Metotreksat ført som ved behov gir nivå `vurder`.',
    kilde: KILDE_METOTREKSAT,
    begrunnelse: 'Preparatomtalen, pkt. 4.2: ved revmatiske lidelser, psoriasis og psoriasisartritt skal metotreksat kun brukes én gang i uken. Feildosering kan føre til alvorlige bivirkninger, inkludert dødsfall. Pkt. 4.9: det er rapportert overdoser, noen ganger fatale, på grunn av feilaktig daglig inntak i stedet for ukentlig inntak.',
    gjelder: () => true,
    vurder: (lm) => {
      if (!lm.fast) {
        return {
          niva: NIVA.VURDER, utlosere: ['Ført som ved behov'],
          tekst: 'Metotreksat er ført som ved behov. Preparatomtalen angir fast dosering én gang i uken ved revmatiske lidelser og psoriasis. Kontroller forskrivningen.',
        };
      }
      if (intervallFor(lm).dager >= 7) return null;
      return {
        niva: NIVA.ADVARSEL,
        utlosere: [`Ført med intervall: ${intervallNavn(lm).toLowerCase()}`],
        tekst: 'Metotreksat er ført med hyppigere dosering enn én gang i uken. Ved revmatiske lidelser, psoriasis og psoriasisartritt skal metotreksat kun gis én gang i uken. Daglig inntak ved en feil har ført til alvorlige forgiftninger og dødsfall. Kontroller forskrivningen før neste dose gis, og rett intervallet dersom det er lagt inn feil. Forskriver skal angi hvilken ukedag legemidlet skal tas.',
      };
    },
  },
  {
    id: 'DOS-alendronat70-daglig', tittel: 'Alendronat 70 mg er ikke ført som ukentlig dosering',
    atc: ['M05BA04'], atcForklaring: 'Alendronat der navnet i FEST inneholder 70 mg',
    beskrivelse: 'Fast alendronat 70 mg ført daglig eller hver 3. dag. Nivå `advarsel`.',
    kilde: KILDE_ALENDRONAT_70,
    begrunnelse: 'Preparatomtalen, pkt. 4.2: anbefalt dosering er én 70 mg tablett én gang i uken.',
    gjelder: (lm) => /\b70 mg/.test(lm.navn || ''),
    vurder: (lm) => (lm.fast && intervallFor(lm).dager < 7 ? {
      niva: NIVA.ADVARSEL,
      utlosere: [`Ført med intervall: ${intervallNavn(lm).toLowerCase()}`],
      tekst: 'Alendronat 70 mg er en ukedose. Legemidlet er ført med hyppigere dosering enn én gang i uken. Kontroller forskrivningen, og rett intervallet dersom det er lagt inn feil.',
    } : null),
  },
  {
    id: 'DOS-fentanylplaster-intervall', tittel: 'Fentanyl depotplaster: intervallet avviker fra preparatomtalen',
    atc: ['N02AB03'], atcForklaring: 'Fentanyl med legemiddelform depotplaster',
    beskrivelse: 'Fast fentanylplaster ført med annet intervall enn hver 3. dag. Nivå `vurder`.',
    kilde: KILDE_FENTANYLPLASTER,
    begrunnelse: 'Preparatomtalen, pkt. 4.2: plasteret bør skiftes hver 72. time. Pkt. 5.2: en farmakokinetisk modell tyder på at serumkonsentrasjonen av fentanyl kan øke dersom nytt plaster settes på etter 24 timer i stedet for etter 72 timer.',
    gjelder: (lm) => erPlaster(lm),
    vurder: (lm) => (lm.fast && intervallFor(lm).id !== 'dag3' ? {
      niva: NIVA.VURDER,
      utlosere: [`Ført med intervall: ${intervallNavn(lm).toLowerCase()}`],
      tekst: 'Preparatomtalen angir at fentanylplaster bør skiftes hver 72. time. Plasteret er ført med et annet intervall. Kontroller forskrivningen, og rett intervallet dersom det er lagt inn feil.',
    } : null),
  },
  {
    id: 'DOS-buprenorfinplaster-intervall', tittel: 'Buprenorfin depotplaster: intervallet avviker fra preparatomtalen',
    atc: ['N02AE01'], atcForklaring: 'Buprenorfin depotplaster med 5 til 30 mikrogram per time. Sterkere plaster har annet intervall og er ikke dekket',
    beskrivelse: 'Fast buprenorfinplaster (5 til 30 mikrogram per time) ført med annet intervall enn ukentlig. Nivå `vurder`.',
    kilde: KILDE_BUPRENORFINPLASTER,
    begrunnelse: 'Preparatomtalen, pkt. 4.2: plasteret bør administreres hver 7. dag og skal sitte på kontinuerlig i 7 dager.',
    gjelder: (lm) => erSjudagersBuprenorfin(lm),
    vurder: (lm) => (lm.fast && intervallFor(lm).id !== 'uke' ? {
      niva: NIVA.VURDER,
      utlosere: [`Ført med intervall: ${intervallNavn(lm).toLowerCase()}`],
      tekst: 'Preparatomtalen angir at plasteret skiftes hver 7. dag. Plasteret er ført med et annet intervall. Kontroller forskrivningen, og rett intervallet dersom det er lagt inn feil.',
    } : null),
  },
];

const DEPOTFORM = /depotinjeksjon|implantat|depotplaster/i;
const DEPOTNAVN = /\bdepot\b.*\binj\b|\bdepotinj\b/i;
// Depotform ut fra legemiddelform i FEST, eller navn som "Cisordinol Depot inj".
export const erDepotform = (lm) => DEPOTFORM.test(lm.form || '') || DEPOTNAVN.test(lm.navn || '');

/**
 * kontekst: { stoppfrailFunn } (funn fra STOPPFrail-modulen, for å koble G3 til denosumab)
 * Returnerer { funn, ikkeDaglige } der ikkeDaglige er gruppert per intervall.
 */
export function vurderDosering(pasient, legemidler, kontekst = {}) {
  const ut = [];
  const stoppfrailG3 = (kontekst.stoppfrailFunn || []).some((f) => f.id === 'STOPPFrail-G3');
  const ikkeDagligeLm = legemidler.filter((l) => l.fast && erIkkeDaglig(l));
  const ikkeDaglige = INTERVALLER.filter((i) => i.id !== 'daglig').map((i) => ({
    ...i,
    legemidler: ikkeDagligeLm.filter((l) => intervallFor(l).id === i.id).map((l) => ({
      navn: l.navn, mengde: String(l.mengde || '').trim(), detalj: String(l.intervallDetalj || '').trim(),
      forholdsregler: l.forholdsregler || [],
    })),
  })).filter((g) => g.legemidler.length > 0);

  if (ikkeDagligeLm.length) {
    ut.push(funn({
      id: 'DOS-oversikt', modul: 'dosering', niva: NIVA.INFO,
      tittel: `${ikkeDagligeLm.length} ${ikkeDagligeLm.length === 1 ? 'fast legemiddel gis' : 'faste legemidler gis'} ikke daglig`,
      utlosere: ikkeDaglige.map((g) => `${g.navn}: ${g.legemidler.map((l) => l.navn).join(', ')}`),
      tekst: 'Disse legemidlene er ikke med i opptellingen av daglige administrasjonstidspunkter. De er fortsatt vurdert mot STOPPFrail, interaksjoner, nyrefunksjon, antikolinerg belastning og fallrisiko. Doser som gis per uke eller måned, sammenlignes ikke med grenser per døgn. Piloten holder ikke rede på når neste dose skal gis.',
      begrunnelse: 'Ren opplisting av innlagte intervaller.',
      kilde: KILDE_INNLAGT, legemidler: ikkeDagligeLm.map((l) => l.navn),
    }));
  }

  for (const lm of kjente(legemidler)) {
    for (const regel of DOSERINGSREGLER) {
      if (!harAtc(lm.atc, regel.atc) || !regel.gjelder(lm)) continue;
      const v = regel.vurder(lm, { stoppfrailG3 });
      if (!v) continue;
      ut.push(funn({
        id: `${regel.id}-${lm.id}`, modul: 'dosering', niva: v.niva,
        tittel: `${regel.tittel}: ${lm.navn}`,
        utlosere: [`${lm.navn} (ATC ${lm.atc})`, ...v.utlosere],
        tekst: v.tekst, begrunnelse: regel.begrunnelse,
        kilde: regel.kilde, legemidler: [lm.navn],
        lenker: [...(regel.lenker || []), ...(lm.spc ? [{ navn: `Preparatomtale ${lm.navn}`, url: lm.spc }] : [])],
      }));
    }
    // Rimelighetskontroll av innlagte opplysninger: depotform ført med daglig dosering.
    const harEgenRegel = ut.some((f) => f.legemidler[0] === lm.navn && f.id.endsWith(`-${lm.id}`) && f.id.includes('-intervall-'));
    if (lm.fast && intervallFor(lm).id === 'daglig' && erDepotform(lm) && !harEgenRegel) {
      ut.push(funn({
        id: `DOS-depotform-daglig-${lm.id}`, modul: 'dosering', niva: NIVA.BETINGET,
        tittel: `Depotform er ført med daglig dosering: ${lm.navn}`,
        utlosere: [`${lm.navn}: legemiddelform ${lm.form}`, 'Ført med intervall: daglig'],
        tekst: 'Legemiddelformen tyder på at legemidlet gis med lengre intervall enn daglig. Kontroller at doseringsintervallet er riktig lagt inn. Piloten kjenner ikke riktig intervall for dette legemidlet. Se preparatomtalen.',
        begrunnelse: 'Rimelighetskontroll som bare bygger på legemiddelform og preparatnavn i FEST. Den er ikke hentet fra preparatomtalen for det enkelte legemidlet.',
        kilde: KILDE_INNLAGT, legemidler: [lm.navn],
        lenker: lm.spc ? [{ navn: `Preparatomtale ${lm.navn}`, url: lm.spc }] : [],
      }));
    }
  }
  return { funn: ut, ikkeDaglige };
}
