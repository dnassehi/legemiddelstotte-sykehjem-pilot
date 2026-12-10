// STOPPFrail versjon 2. Kriteriene er gjengitt med egne ord på norsk.
// Kilde: Curtin D, Gallagher P, O'Mahony D. Deprescribing in older people approaching
// end-of-life: development and validation of STOPPFrail version 2.
// Age Ageing 2021;50(2):465-471. doi:10.1093/ageing/afaa159
//
// Koblingen fra kriterium til ATC-koder er pilotens egen operasjonalisering og er
// ikke en del av originalartikkelen.
import { NIVA, funn, harAtc, kjente, erPeroral, tall } from '../kjerne/felles.js';

export const KILDE_STOPPFRAIL = {
  navn: 'Curtin D, Gallagher P, O\'Mahony D. STOPPFrail version 2. Age Ageing 2021;50(2):465-471',
  url: 'https://doi.org/10.1093/ageing/afaa159',
};

export const INNGANGSKRITERIER = [
  { id: 'funksjon', tekst: 'Avhengig av hjelp til daglige gjøremål (påkledning, vask, forflytning, gange) og/eller alvorlig kronisk sykdom og/eller terminal sykdom' },
  { id: 'skropelighet', tekst: 'Alvorlig, irreversibel skrøpelighet, det vil si høy risiko for akutte medisinske komplikasjoner og klinisk forverring' },
  { id: 'prognose', tekst: 'Ansvarlig lege ville ikke bli overrasket om pasienten døde i løpet av de neste 12 månedene' },
];

// Kriterier som ikke kan knyttes til legemiddelkoder og derfor aldri vurderes automatisk.
export const IKKE_AUTOMATISKE = [
  { id: 'STOPPFrail-A1', tekst: 'Legemidler som pasienten over tid ikke klarer å ta eller ikke tåler, selv etter god informasjon og vurdering av alle egnede formuleringer.' },
  { id: 'STOPPFrail-A2', tekst: 'Legemidler uten klar klinisk indikasjon.' },
  { id: 'STOPPFrail-A3', tekst: 'Legemidler mot symptomer som nå har gått over, for eksempel smerte, kvalme, svimmelhet eller kløe.' },
  { id: 'STOPPFrail-J3', tekst: 'Næringstilskudd som gis forebyggende uten at det behandles underernæring.' },
];

const SEKUNDARFOREBYGGING = ['koronarsykdom', 'hjerneslagTia', 'periferKarsykdom'];
const DIAGNOSENAVN = {
  koronarsykdom: 'koronarsykdom', hjerneslagTia: 'hjerneslag/TIA', periferKarsykdom: 'perifer karsykdom',
  atrieflimmer: 'atrieflimmer', hjertesvikt: 'hjertesvikt', astma: 'astma',
};

function oppfylt(utlosere = [], merknad = '') { return { status: 'oppfylt', utlosere, merknad }; }
function betinget(utlosere = [], merknad = '') { return { status: 'betinget', utlosere, merknad }; }
function ikke() { return { status: 'ikke', utlosere: [], merknad: '' }; }

const VARIGHET_2_MND = 'Brukt i 2 måneder eller mer: må kontrolleres (varighet registreres ikke i piloten)';

// G4 og G5 gjelder regelmessig bruk. Legemidler ført som ved behov tas også med,
// fordi piloten ikke vet hvor ofte de faktisk gis.
function bruksmonster(treff) {
  const ut = [];
  if (treff.some((l) => l.fast)) ut.push('Legemidlet er ført som fast peroral behandling');
  const behov = treff.filter((l) => !l.fast);
  if (behov.length) ut.push(`Ført som ved behov: ${behov.map((l) => l.navn).join(', ')}. Kriteriet gjelder regelmessig bruk. Kontroller hvor ofte legemidlet faktisk gis`);
  return ut;
}

/**
 * Hver regel:
 *  atc: ATC-prefikser som utløser regelen
 *  filter(lm): valgfri tilleggstest per legemiddel
 *  vilkar(p, treff, alle): vurderer pasientvilkår, returnerer oppfylt/betinget/ikke
 */
export const REGLER = [
  {
    id: 'STOPPFrail-B1', tittel: 'Lipidsenkende legemidler',
    atc: ['C10AA', 'C10AB', 'C10AC', 'C10AD', 'C10AX09', 'C10AX12', 'C10B'],
    atcForklaring: 'Statiner, fibrater, gallesyrebindere, nikotinsyre/acipimox, ezetimib, lomitapid og kombinasjoner. Nyere lipidsenkende midler som ikke er navngitt i kriteriet (PCSK9-hemmere, bempedoinsyre, inklisiran) og omega-3 er ikke tatt med',
    kriterium: 'Lipidsenkende behandling (statiner, ezetimib, gallesyrebindere, fibrater, nikotinsyre, lomitapid og acipimox) er oppført som mulig uhensiktsmessig i denne pasientgruppen.',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen. Artikkelen omtaler generelt legemidler som kan være uhensiktsmessige eller gi ubetydelig nytte når forventet levetid er redusert.',
    vilkar: () => oppfylt(),
  },
  {
    id: 'STOPPFrail-B2', tittel: 'Blodtrykkssenkende legemidler ved lavt systolisk blodtrykk',
    atc: ['C02', 'C03', 'C07', 'C08', 'C09'],
    atcUnntak: ['C02KX', 'C02KB', 'C03XA', 'C09XX', 'C08CA06', 'C02AC02'],
    atcForklaring: 'Antihypertensiva, diuretika, betablokkere, kalsiumantagonister og midler med virkning på renin-angiotensinsystemet. Unntatt er midler med annen hovedindikasjon: midler mot pulmonal hypertensjon, metirosin, vasopressinantagonister, sparsentan, nimodipin og guanfacin',
    kriterium: 'Reduser forsiktig eller seponer blodtrykkssenkende legemidler ved vedvarende systolisk blodtrykk under 130 mmHg. Et passende mål for systolisk blodtrykk hos skrøpelige eldre er 130 til 160 mmHg. Vurder først om legemidlet også behandler andre tilstander, for eksempel betablokker for frekvenskontroll ved atrieflimmer eller diuretika ved symptomatisk hjertesvikt.',
    begrunnelse: 'Nytt kriterium i versjon 2. Artikkelen viser til europeiske og kanadiske anbefalinger og til studier som antyder dårligere utfall ved intensiv blodtrykkskontroll hos skrøpelige eldre.',
    vilkar: (p) => {
      const sbt = p.klinisk.sbtUnder130;
      if (sbt === 'nei') return ikke();
      const andre = ['atrieflimmer', 'hjertesvikt'].filter((d) => p.diagnoser[d]);
      const merknad = andre.length
        ? `Pasienten har ${andre.map((d) => DIAGNOSENAVN[d]).join(' og ')}. Legemidlet kan ha annen indikasjon enn blodtrykk.`
        : '';
      if (sbt === 'ja') return oppfylt(['Systolisk blodtrykk vedvarende under 130 mmHg: ja'], merknad);
      return betinget(['Systolisk blodtrykk vedvarende under 130 mmHg: ikke oppgitt'], merknad);
    },
  },
  {
    id: 'STOPPFrail-B3', tittel: 'Antianginøse legemidler',
    atc: ['C01DA', 'C01DX16', 'C01EB18'],
    atcForklaring: 'Nitrater, nikorandil og ranolazin',
    kriterium: 'Ingen av disse legemidlene (nitrater, nikorandil, ranolazin) er vist å redusere kardiovaskulær død eller hjerteinfarkt. Forsøk forsiktig nedtrapping og seponering hos pasienter som ikke har hatt anginasymptomer de siste 12 månedene OG som ikke har påvist eller objektivt dokumentert koronarsykdom.',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => {
      if (p.diagnoser.koronarsykdom) return ikke();
      const a = p.klinisk.anginaSiste12mnd;
      if (a === 'ja') return ikke();
      const u = ['Påvist koronarsykdom: ikke krysset av'];
      const merknad = 'At koronarsykdom ikke er krysset av, betyr ikke at den er utelukket. Kontroller dette før kriteriet brukes.';
      if (a === 'nei') return betinget([...u, 'Anginasymptomer siste 12 måneder: nei'], merknad);
      return betinget([...u, 'Anginasymptomer siste 12 måneder: ikke oppgitt'], merknad);
    },
  },
  {
    id: 'STOPPFrail-C1', tittel: 'Platehemmere som primærforebygging',
    atc: ['B01AC04', 'B01AC05', 'B01AC06', 'B01AC07', 'B01AC22', 'B01AC24', 'B01AC30', 'B01AC56'],
    atcForklaring: 'Klopidogrel, tiklopidin, acetylsalisylsyre, dipyridamol, prasugrel, tikagrelor og kombinasjoner',
    kriterium: 'Platehemmere har ingen dokumentert nytte som primærforebygging av hjerte- og karsykdom (til forskjell fra sekundærforebygging).',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => {
      if (SEKUNDARFOREBYGGING.some((d) => p.diagnoser[d])) return ikke();
      return betinget(
        ['Koronarsykdom, hjerneslag/TIA og perifer karsykdom: ingen krysset av'],
        'Gjelder bare dersom platehemmeren gis som primærforebygging. Kontroller indikasjonen, for eksempel stent eller annen karsykdom som ikke er registrert her.',
      );
    },
  },
  {
    id: 'STOPPFrail-C2', tittel: 'Acetylsalisylsyre som slagforebygging ved atrieflimmer',
    atc: ['B01AC06', 'B01AC30', 'B01AC56'],
    atcForklaring: 'Acetylsalisylsyre og kombinasjoner med acetylsalisylsyre',
    kriterium: 'Acetylsalisylsyre har liten eller ingen plass som slagforebygging hos skrøpelige eldre med atrieflimmer som ikke er kandidater for antikoagulasjon, og kan gi betydelig økt blødningsrisiko.',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => {
      if (!p.diagnoser.atrieflimmer) return ikke();
      const u = ['Atrieflimmer: krysset av'];
      const annen = SEKUNDARFOREBYGGING.filter((d) => p.diagnoser[d]);
      if (annen.length) {
        return betinget(u, `Pasienten har også ${annen.map((d) => DIAGNOSENAVN[d]).join(', ')}, som kan være indikasjonen. Kriteriet gjelder bare når acetylsalisylsyre gis for å forebygge slag ved atrieflimmer.`);
      }
      return betinget(u, 'Gjelder dersom acetylsalisylsyre gis for å forebygge slag ved atrieflimmer. Kontroller indikasjonen.');
    },
  },
  {
    id: 'STOPPFrail-D1', tittel: 'Antipsykotika ved demens',
    atc: ['N05A'], atcUnntak: ['N05AN'],
    atcForklaring: 'Antipsykotika (N05A) unntatt litium',
    kriterium: 'Forsøk dosereduksjon og seponering av antipsykotika hos pasienter med demens når legemidlet er brukt i mer enn 12 uker og pasienten ikke har aktuelle atferdsmessige og psykologiske symptomer ved demens (APSD).',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen.',
    vilkar: (p) => {
      if (!['mild', 'moderat_alvorlig'].includes(p.diagnoser.demens)) return ikke();
      const u = ['Demens: krysset av'];
      const b = p.klinisk.apsdNaa;
      if (b === 'ja') return ikke();
      const varighet = 'Brukt i mer enn 12 uker: må kontrolleres (varighet registreres ikke i piloten)';
      const merknad = 'Legemidlet kan ha annen indikasjon enn APSD, for eksempel psykoselidelse, kvalme eller lindrende behandling. Kontroller indikasjonen.';
      if (b === 'nei') return betinget([...u, 'Aktuelle APSD-symptomer: nei', varighet], merknad);
      return betinget([...u, 'Aktuelle APSD-symptomer: ikke oppgitt', varighet], merknad);
    },
  },
  {
    id: 'STOPPFrail-D2', tittel: 'Memantin ved moderat til alvorlig demens',
    atc: ['N06DX01', 'N06DA52'],
    atcForklaring: 'Memantin, og donepezil og memantin i kombinasjon',
    kriterium: 'Seponer memantin og observer hos pasienter med moderat til alvorlig demens, med mindre memantin tydelig har bedret atferdsmessige og psykologiske symptomer ved demens (APSD).',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen.',
    vilkar: (p) => {
      if (p.diagnoser.demens !== 'moderat_alvorlig') return ikke();
      return betinget(['Demens, moderat til alvorlig: krysset av'], 'Gjelder ikke dersom memantin tydelig har bedret APSD. Dette må vurderes klinisk.');
    },
  },
  {
    id: 'STOPPFrail-E1', tittel: 'Protonpumpehemmere i full dose over tid',
    atc: ['A02BC'],
    atcForklaring: 'Protonpumpehemmere',
    kriterium: 'Reduser dosen av protonpumpehemmer når full terapeutisk dose er brukt i 8 uker eller mer, med mindre pasienten har vedvarende dyspeptiske plager på lavere vedlikeholdsdose.',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen.',
    vilkar: () => betinget(['Dosenivå og varighet: må kontrolleres (piloten vurderer ikke om dosen er full terapeutisk dose eller hvor lenge den er brukt)']),
  },
  {
    id: 'STOPPFrail-E2', tittel: 'H2-blokkere i full dose over tid',
    atc: ['A02BA'],
    atcForklaring: 'H2-reseptorantagonister',
    kriterium: 'Reduser dosen av H2-blokker når full terapeutisk dose er brukt i 8 uker eller mer, med mindre pasienten har vedvarende dyspeptiske plager på lavere vedlikeholdsdose.',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen.',
    vilkar: () => betinget(['Dosenivå og varighet: må kontrolleres (piloten vurderer ikke om dosen er full terapeutisk dose eller hvor lenge den er brukt)']),
  },
  {
    id: 'STOPPFrail-F1', tittel: 'Teofyllin og aminofyllin',
    atc: ['R03DA04', 'R03DA05'],
    atcForklaring: 'Teofyllin og aminofyllin',
    kriterium: 'Teofyllin og aminofyllin er oppført som mulig uhensiktsmessige.',
    begrunnelse: 'Smalt terapeutisk vindu, tvilsom nytte, behov for serumkonsentrasjonsmålinger og interaksjoner med mange vanlige legemidler, noe som øker risikoen for bivirkninger.',
    vilkar: () => oppfylt(),
  },
  {
    id: 'STOPPFrail-F2', tittel: 'Leukotrienantagonister uten astma',
    atc: ['R03DC01', 'R03DC03'],
    atcForklaring: 'Zafirlukast og montelukast',
    kriterium: 'Leukotrienantagonister (montelukast, zafirlukast) har ingen dokumentert plass ved kronisk obstruktiv lungesykdom. Indikasjonen er kun astma.',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => (p.diagnoser.astma ? ikke() : betinget(['Astma: ikke krysset av'], 'Gjelder dersom pasienten ikke har astma.')),
  },
  {
    id: 'STOPPFrail-G1', tittel: 'Kalsiumtilskudd',
    atc: ['A12AA', 'A12AX'],
    atcForklaring: 'Kalsium, og kalsium i kombinasjon med vitamin D eller andre midler',
    kriterium: 'Kalsiumtilskudd gir neppe nytte på kort sikt, med mindre det foreligger påvist symptomatisk hypokalsemi.',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: () => betinget([], 'Gjelder ikke ved påvist symptomatisk hypokalsemi. Kalsium kan også være gitt av andre grunner, for eksempel som fosfatbinder. Kontroller indikasjonen.'),
  },
  {
    id: 'STOPPFrail-G2', tittel: 'Vitamin D',
    atc: ['A11CC01', 'A11CC05', 'A12AX'],
    atcForklaring: 'Ergokalsiferol, kolekalsiferol, og kalsium i kombinasjon med vitamin D',
    kriterium: 'Vitamin D (ergokalsiferol og kolekalsiferol) er oppført som mulig uhensiktsmessig.',
    begrunnelse: 'Det mangler klar dokumentasjon for at vitamin D forebygger fall, brudd, hjerte- og karhendelser eller kreft. Nytt kriterium i versjon 2.',
    vilkar: (p, treff) => (treff.every((l) => l.atc.startsWith('A12AX'))
      ? betinget([], 'ATC-gruppen A12AX omfatter kalsium i kombinasjon med vitamin D og/eller andre midler. Kontroller at preparatet inneholder vitamin D.')
      : oppfylt()),
  },
  {
    id: 'STOPPFrail-G3', tittel: 'Legemidler mot osteoporose',
    atc: ['M05BA', 'M05BB', 'M05BX03', 'M05BX53', 'M05BX04', 'M05BX06', 'H05AA02'],
    atcForklaring: 'Bisfosfonater og kombinasjoner, strontiumranelat, denosumab og teriparatid. Romosozumab er pilotens utvidelse (beinoppbyggende middel som ikke er navngitt i kriteriet)',
    kriterium: 'Antiresorptive og beinoppbyggende legemidler mot osteoporose (bisfosfonater, strontium, teriparatid, denosumab) er oppført som mulig uhensiktsmessige.',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen.',
    vilkar: (p, treff) => {
      const denosumab = treff.some((l) => harAtc(l.atc, ['M05BX04']));
      const forbehold = 'Kriteriet gjelder når indikasjonen er osteoporose. Flere av legemidlene brukes også ved skjelettmetastaser og hyperkalsemi.'
        + (denosumab ? ' VIKTIG: Denosumab skal ikke seponeres uten plan for oppfølgende behandling, fordi bruddrisikoen øker etter seponering. Se sikkerhetsvarselet DOS-denosumab-seponering.' : '');
      if (p.diagnoser.osteoporose) return oppfylt(['Osteoporose: krysset av'], forbehold);
      return betinget(['Osteoporose: ikke krysset av'], forbehold);
    },
  },
  {
    id: 'STOPPFrail-G4', tittel: 'Perorale NSAID over tid',
    atc: ['M01AA', 'M01AB', 'M01AC', 'M01AE', 'M01AG', 'M01AH'],
    atcForklaring: 'Perorale NSAID (butylpyrazolidiner, eddiksyrederivater, oksikamer, propionsyrederivater, fenamater og koksiber), både faste og ved behov',
    filter: (lm) => erPeroral(lm),
    kriterium: 'Langvarig bruk av perorale NSAID er oppført som mulig uhensiktsmessig.',
    begrunnelse: 'Økt risiko for bivirkninger (magesår, blødning, forverret hjertesvikt) ved regelmessig bruk i 2 måneder eller mer.',
    vilkar: (p, treff) => betinget([...bruksmonster(treff), VARIGHET_2_MND]),
  },
  {
    id: 'STOPPFrail-G5', tittel: 'Perorale kortikosteroider over tid',
    atc: ['H02AB'],
    atcForklaring: 'Glukokortikoider til systemisk bruk i peroral form, inkludert munnsmeltende film, både faste og ved behov',
    filter: (lm) => erPeroral(lm),
    kriterium: 'Langvarig bruk av perorale kortikosteroider er oppført som mulig uhensiktsmessig. Vurder forsiktig dosereduksjon og seponering.',
    begrunnelse: 'Økt risiko for alvorlige bivirkninger (lavenergibrudd, proksimal myopati, magesår) ved regelmessig bruk i 2 måneder eller mer.',
    vilkar: (p, treff) => betinget(
      [...bruksmonster(treff), VARIGHET_2_MND],
      'Piloten kan ikke skille substitusjonsbehandling, for eksempel ved binyrebarksvikt, fra annen bruk. Kontroller indikasjonen.',
    ),
  },
  {
    id: 'STOPPFrail-H1', tittel: 'Prostatamidler hos menn med permanent kateter',
    atc: ['G04CA', 'G04CB', 'C02CA04'],
    atcForklaring: 'Alfablokkere og 5-alfa-reduktasehemmere ved benign prostatahyperplasi. Doksazosin (C02CA04) er tatt med fordi det også brukes ved prostataplager',
    kriterium: 'Legemidler mot benign prostatahyperplasi (5-alfa-reduktasehemmere og alfablokkere) gir ingen nytte hos menn med langvarig blærekateter.',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => {
      if (p.kjonn !== 'mann') return ikke();
      const k = p.klinisk.kateter;
      if (k === 'nei') return ikke();
      if (k === 'ja') return oppfylt(['Kjønn: mann', 'Permanent blærekateter: ja']);
      return betinget(['Kjønn: mann', 'Permanent blærekateter: ikke oppgitt']);
    },
  },
  {
    id: 'STOPPFrail-H2', tittel: 'Midler mot overaktiv blære ved vedvarende inkontinens',
    atc: ['G04BD02', 'G04BD04', 'G04BD06', 'G04BD07', 'G04BD08', 'G04BD09', 'G04BD10', 'G04BD11', 'G04BD12', 'G04BD15', 'G04CA53'],
    atcForklaring: 'Muskarinantagonister (flavoksat, oksybutynin, propiverin, tolterodin, solifenacin, trospium, darifenacin, fesoterodin), mirabegron, og tamsulosin i kombinasjon med solifenacin. Vibegron er pilotens utvidelse (samme legemiddelklasse som mirabegron, ikke navngitt i kriteriet)',
    kriterium: 'Legemidler mot overaktiv blære (muskarinantagonister og mirabegron) gir ingen nytte ved vedvarende, irreversibel urininkontinens, med mindre det er klar sykehistorie med smertefull detrusoroveraktivitet.',
    begrunnelse: 'Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => {
      const i = p.klinisk.vedvarendeInkontinens;
      if (i === 'nei') return ikke();
      const forbehold = 'Gjelder ikke ved klar sykehistorie med smertefull detrusoroveraktivitet.';
      if (i === 'ja') return oppfylt(['Vedvarende, irreversibel urininkontinens: ja'], forbehold);
      return betinget(['Vedvarende, irreversibel urininkontinens: ikke oppgitt'], forbehold);
    },
  },
  {
    id: 'STOPPFrail-I1', tittel: 'Antidiabetika',
    atc: ['A10'],
    atcForklaring: 'Alle antidiabetika, inkludert insulin',
    kriterium: 'Reduser intensiteten i diabetesbehandlingen. Unngå HbA1c-mål. HbA1c under 7,5 % (58 mmol/mol) er forbundet med netto skade i denne pasientgruppen. Målet er å begrense symptomer på hyperglykemi, som uttalt tørste og polyuri.',
    begrunnelse: 'Nytt kriterium i versjon 2. Begrunnelsen er gitt i kriteriet.',
    vilkar: (p) => {
      const h = tall(p.hba1c);
      if (!p.diagnoser.diabetes) {
        return betinget(['Diabetes: ikke krysset av'], 'Kriteriet gjelder diabetesbehandling. Flere av legemidlene i gruppen brukes også på annen indikasjon. Kontroller indikasjonen.');
      }
      const u = ['Diabetes: krysset av'];
      if (h === null) return betinget([...u, 'HbA1c: ikke oppgitt'], 'Vurder behandlingsintensiteten mot symptomer og HbA1c.');
      if (h < 58) return oppfylt([...u, `HbA1c ${h} mmol/mol, under 58 mmol/mol`]);
      return betinget([...u, `HbA1c ${h} mmol/mol, ikke under 58 mmol/mol`], 'Vurder om behandlingen er mer intensiv enn symptomene krever.');
    },
  },
  {
    id: 'STOPPFrail-J1', tittel: 'Multivitaminpreparater',
    atc: ['A11A', 'A11B', 'A11J'],
    atcForklaring: 'Multivitaminer med og uten mineraler, og andre vitaminkombinasjoner. Rene B-vitaminkombinasjoner (A11E) er ikke tatt med',
    kriterium: 'Seponer multivitaminpreparater som gis forebyggende uten at det behandles vitaminmangel.',
    begrunnelse: 'Kriteriet står uten egen begrunnelse i tabellen.',
    vilkar: () => betinget([], 'Gjelder ikke når preparatet behandler vitaminmangel.'),
  },
  {
    id: 'STOPPFrail-J2', tittel: 'Folsyre etter fullført kur',
    atc: ['B03BB'],
    atcForklaring: 'Folsyre og derivater',
    kriterium: 'Seponer folsyre når behandlingskuren er fullført. Vanlig varighet er 1 til 4 måneder, med mindre det foreligger malabsorpsjon, underernæring eller samtidig bruk av metotreksat.',
    begrunnelse: 'Nytt kriterium i versjon 2. Begrunnelsen er gitt i kriteriet.',
    vilkar: (p, treff, alle) => {
      const mtx = alle.filter((l) => harAtc(l.atc, ['L01BA01', 'L04AX03']));
      if (mtx.length) return ikke();
      return betinget(['Metotreksat: ikke i legemiddellisten', 'Varighet: må kontrolleres (registreres ikke i piloten)'], 'Gjelder ikke ved malabsorpsjon eller underernæring.');
    },
  },
];

export function inngangOppfylt(pasient) {
  const alder = tall(pasient.alder);
  const kriterier = INNGANGSKRITERIER.every((k) => pasient.inngang && pasient.inngang[k.id] === true);
  return { alderOk: alder !== null && alder >= 65, alderOppgitt: alder !== null, kriterier, ok: alder !== null && alder >= 65 && kriterier };
}

function treffForRegel(regel, legemidler) {
  return kjente(legemidler).filter((l) =>
    harAtc(l.atc, regel.atc) &&
    !(regel.atcUnntak && harAtc(l.atc, regel.atcUnntak)) &&
    (!regel.filter || regel.filter(l)));
}

/** Vurderer alle STOPPFrail-regler. Returnerer { vurdert, funn, arsakIkkeVurdert }. */
export function vurderStoppfrail(pasient, legemidler) {
  const inn = inngangOppfylt(pasient);
  if (!inn.ok) {
    const arsak = [];
    if (!inn.alderOppgitt) arsak.push('alder er ikke oppgitt');
    else if (!inn.alderOk) arsak.push('pasienten er under 65 år');
    if (!inn.kriterier) arsak.push('ikke alle tre inngangskriteriene er bekreftet');
    return {
      vurdert: false,
      arsakIkkeVurdert: arsak,
      funn: [funn({
        id: 'STOPPFrail-inngang', modul: 'stoppfrail', niva: NIVA.MANGLER,
        tittel: 'STOPPFrail er ikke vurdert',
        utlosere: arsak.map((a) => a.charAt(0).toUpperCase() + a.slice(1)),
        tekst: 'STOPPFrail er laget for eldre som oppfyller alle tre inngangskriteriene. Piloten krever i tillegg alder 65 år eller mer. Ingen STOPPFrail-kriterier er sjekket for dette kasuset.',
        begrunnelse: 'Kriteriene skal ikke brukes på pasienter utenfor målgruppen. Aldersgrensen på 65 år er pilotens egen avgrensning. Artikkelen omtaler målgruppen som eldre uten å oppgi alder.',
        kilde: KILDE_STOPPFRAIL,
      })],
    };
  }
  const ut = [];
  for (const regel of REGLER) {
    const treff = treffForRegel(regel, legemidler);
    if (!treff.length) continue;
    const v = regel.vilkar(pasient, treff, kjente(legemidler));
    if (v.status === 'ikke') continue;
    const navn = treff.map((l) => l.navn);
    ut.push(funn({
      id: regel.id, modul: 'stoppfrail',
      niva: v.status === 'oppfylt' ? NIVA.VURDER : NIVA.BETINGET,
      tittel: regel.tittel,
      utlosere: [
        ...treff.map((l) => `${l.navn} (ATC ${l.atc})`),
        ...v.utlosere,
      ],
      tekst: regel.kriterium + (v.merknad ? ` ${v.merknad}` : ''),
      begrunnelse: regel.begrunnelse,
      kilde: KILDE_STOPPFRAIL,
      legemidler: navn,
    }));
  }
  return { vurdert: true, arsakIkkeVurdert: [], funn: ut };
}
