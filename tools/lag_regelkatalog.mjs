// Lager docs/REGELKATALOG.md direkte fra regeldefinisjonene i koden, slik at
// dokumentasjonen ikke kan komme i utakt med reglene.
// Kjør: node tools/lag_regelkatalog.mjs
import fs from 'node:fs';
import { REGLER, IKKE_AUTOMATISKE, INNGANGSKRITERIER, KILDE_STOPPFRAIL } from '../app/js/regler/stoppfrail.js';
import { NYREREGLER, APIKSABAN_DOSEKRITERIER, DABIGATRAN_ALDER, EDOKSABAN_VEKT } from '../app/js/regler/nyre.js';
import { FALLKLASSER, FALL_ANTIKOLINERGE, KILDE_STOPPFALL } from '../app/js/regler/fallrisiko.js';
import { KILDE_ACB } from '../app/js/regler/antikolinerg.js';
import { KILDE_INTERAKSJON } from '../app/js/regler/interaksjoner.js';
import { KILDE_CKD_EPI, KILDE_COCKCROFT_GAULT } from '../app/js/kjerne/beregn.js';
import { IKKE_SJEKKET_FAST, VERSJON } from '../app/js/motor.js';
import { DOSERINGSREGLER } from '../app/js/regler/dosering.js';
import { INTERVALLER } from '../app/js/kjerne/intervall.js';

const les = (f) => JSON.parse(fs.readFileSync(new URL(`../app/data/${f}`, import.meta.url)));
const meta = les('fest-meta.json');
const acb = les('acb.json');
const L = [];
const p = (...x) => L.push(...x);
const lenke = (k) => (k.url ? `[${k.navn}](${k.url})` : k.navn);
const intervall = (t) => {
  if (t.tilMed !== undefined) return `fra ${t.fra} til og med ${t.tilMed}`;
  return t.fra === 0 ? `under ${t.til}` : `fra ${t.fra} til under ${t.til}`;
};

p('# Regelkatalog', '',
  `Pilotversjon ${VERSJON}. Filen er generert av \`tools/lag_regelkatalog.mjs\` fra regeldefinisjonene i \`app/js/regler/\`. Ikke rediger den for hånd.`, '',
  'Ingen av reglene er klinisk kvalitetssikret. Regeltekstene er laget med KI (Claude Fable 5.2) og kontrollert mot kildene av KI. De må gjennomgås av fagpersoner før eventuell videre bruk.', '',
  'Nivåer i appen: `advarsel` (sikkerhetsvarsel: feil doseringsintervall eller seponering uten plan kan gi alvorlig skade), `hoy` (kontraindikasjon i preparatomtale, eller interaksjon klassifisert som "bør unngås"), `vurder` (kriterium oppfylt), `betinget` (legemidlet er i målgruppen, men vilkår må avklares av lege), `mangler` (kunne ikke vurderes), `info` (opplysning).', '');

p('## 1. STOPPFrail versjon 2', '', `Kilde: ${lenke(KILDE_STOPPFRAIL)}. Artikkelen er opphavsrettslig beskyttet (Oxford University Press, alle rettigheter forbeholdt). Kriteriene er derfor gjengitt med egne ord på norsk, og originalteksten er ikke kopiert. Koblingen fra kriterium til ATC-koder er pilotens egen operasjonalisering.`, '',
  'Modulen kjøres bare når alle tre inngangskriteriene er bekreftet og alder er 65 år eller mer. Aldersgrensen er pilotens egen avgrensning. Artikkelen omtaler målgruppen som eldre uten å oppgi alder.', '');
INNGANGSKRITERIER.forEach((k, i) => p(`${i + 1}. ${k.tekst}.`));
p('', '### Kriterier som vurderes automatisk', '');
for (const r of REGLER) {
  p(`#### ${r.id}: ${r.tittel}`, '',
    `- Kriterium (egne ord): ${r.kriterium}`,
    `- Begrunnelse: ${r.begrunnelse}`,
    `- Utløses av ATC: ${r.atc.map((a) => `\`${a}\``).join(', ')}${r.atcUnntak ? `, unntatt ${r.atcUnntak.map((a) => `\`${a}\``).join(', ')}` : ''} (${r.atcForklaring})`,
    r.filter ? '- Tilleggsvilkår per legemiddel: peroral administrasjonsvei og ført som fast behandling' : null,
    '');
}
p('Pasientvilkårene for hver regel (for eksempel blodtrykk, diagnoser og kateter) står i funksjonen `vilkar` i `app/js/regler/stoppfrail.js` og er dekket av enhetstester i `tests/enhet/stoppfrail.test.js`.', '',
  '### Kriterier som aldri vurderes automatisk', '', 'Disse vises alltid som en påminnelse til legen:', '');
for (const k of IKKE_AUTOMATISKE) p(`- ${k.id}: ${k.tekst}`);

p('', '## 2. Interaksjoner', '', `Kilde: ${lenke(KILDE_INTERAKSJON)}. FEST-uttrekk datert ${meta.hentetDato.slice(0, 10)} med ${meta.antallInteraksjoner} interaksjoner.`, '',
  '- Regel-ID: `INT-<første åtte tegn i FEST-ID>`.',
  '- Alle par av legemidler med ulik ATC-kode sjekkes. En substansgruppe i FEST kan være angitt på et høyere ATC-nivå, derfor sammenlignes det med prefiks.',
  '- Relevans "Bør unngås" gir nivå `hoy`, "Forholdsregler bør tas" gir `vurder`, "Ingen tiltak nødvendig" gir `info`.',
  '- Klinisk konsekvens, situasjonskriterium og håndtering vises uendret fra FEST.',
  `- ${meta.antallAtcIkkeVurdertForInteraksjoner} ATC-koder er merket "interaksjon ikke vurdert" i FEST. Legemidler med nøyaktig en slik kode får et eget varsel.`,
  `- ${meta.antallInteraksjonsgrupperUtenAtc} substansgrupper i FEST mangler ATC-kode (for eksempel prikkperikum) og kan ikke treffes.`, '');

p('## 3. Nyrefunksjon og dosering', '',
  'Bare grenser som er kontrollert mot en navngitt, offentlig preparatomtale er tatt med. Verdiene sammenlignes uten avrunding. Intervallet står i hver rad. Der preparatomtalen skriver for eksempel "15 til 50 ml/min" og omtaler verdier over 50 for seg, er 50 med i intervallet og 50,1 utenfor.', '',
  'Preparatomtalene som oppgir GFR, bruker ml/min. Piloten bruker eGFR normalisert til 1,73 m² uten omregning.', '',
  `- eGFR: oppgitt laboratorieverdi brukes hvis den finnes. Ellers beregnes ${lenke(KILDE_CKD_EPI)}.`,
  `- Kreatininclearance: ${lenke(KILDE_COCKCROFT_GAULT)}. Faktisk kroppsvekt brukes.`, '',
  '| Regel-ID | Virkestoff (ATC) | Mål | Intervall (ml/min) | Nivå | Regeltekst | Kilde |', '|---|---|---|---|---|---|---|');
for (const r of NYREREGLER) for (const t of r.trinn) {
  p(`| ${r.id} | ${r.virkestoff} (${r.atc.join(', ')}) | ${r.maal === 'egfr' ? 'eGFR' : 'CrCl'} | ${intervall(t)} | ${t.niva} | ${t.tekst}${t.maksDognMg !== undefined ? ` Døgndose sammenlignes med ${t.maksDognMg} mg${t.maksGjelder ? ` (${t.maksGjelder})` : ''}.` : ''} | ${lenke(r.kilde)} |`);
}
p(`| ${APIKSABAN_DOSEKRITERIER.id} | Apiksaban | alder, vekt, kreatinin | | vurder | ${APIKSABAN_DOSEKRITERIER.tekst} | ${lenke(APIKSABAN_DOSEKRITERIER.kilde)} |`);
p(`| ${DABIGATRAN_ALDER.id} | Dabigatran | alder | | vurder | ${DABIGATRAN_ALDER.tekst} | ${lenke(DABIGATRAN_ALDER.kilde)} |`);
p(`| ${EDOKSABAN_VEKT.id} | Edoksaban | vekt | | vurder | ${EDOKSABAN_VEKT.tekst} | ${lenke(EDOKSABAN_VEKT.kilde)} |`, '',
  'Kombinasjonspreparater der ATC-navnet i FEST inneholder ett av virkestoffene over (for eksempel metformin og sitagliptin), får funnet `NYRE-kombinasjon-<ATC>` på nivå `mangler`. Grensene for enkeltpreparatet brukes ikke på kombinasjoner.', '',
  'Når oppgitt døgndose er innenfor grensen, vises funnet som `info`. Unntak er apiksaban og rivaroksaban ved kreatininclearance 15 til 29 ml/min, der nivået `vurder` beholdes fordi preparatomtalen ber om forsiktighet uansett dose.', '');

p('## 4. Antikolinerg belastning', '', `Kilde: ${lenke(KILDE_ACB)}. Skårene er lest maskinelt fra artikkelens tabell 1 til 3 (\`tools/bygg_acb.py\`) og kontrollert mot tabell 4.`, '',
  `- Antall legemidler i skalaen: skår 1: ${acb.antallPerSkaar[1]}, skår 2: ${acb.antallPerSkaar[2]}, skår 3: ${acb.antallPerSkaar[3]}, vurdert til skår 0: ${acb.antallPerSkaar[0]}.`,
  '- Regel-ID `ACB-sum`: nivå `vurder` når summen er 3 eller høyere, eller ett legemiddel har skår 3. Ellers `info`.',
  '- Legemidler som ikke står i skalaen telles for seg og vises som ikke vurdert. Det er ikke det samme som skår 0.',
  '- Egne tillegg (andre ATC-koder for samme virkestoff, skåren arves uendret):', '');
for (const a of acb.poster.filter((x) => x.egetTillegg)) p(`  - \`${a.atc}\` regnes som ${a.navn} (skår ${a.skaar}). ${a.begrunnelse}`);

p('', '## 5. Fallrisiko', '', `Kilde: ${lenke(KILDE_STOPPFALL)} (CC BY-NC-ND 4.0). Klassene er gjengitt med egne ord. ATC-koblingen er pilotens egen. STOPPFall er laget for eldre med høy fallrisiko. Piloten registrerer ikke fallhistorikk og viser funnet for alle.`, '',
  '| Regel-ID | Klasse | ATC-prefikser | Unntak |', '|---|---|---|---|');
for (const k of FALLKLASSER) p(`| ${k.id} | ${k.navn} | ${k.atc.join(', ')} | ${(k.unntak || []).join(', ')} |`);
p(`| ${FALL_ANTIKOLINERGE.id} | ${FALL_ANTIKOLINERGE.navn} | fra antikolinerg skala | |`, '', 'Alle treff samles i ett funn, `FALL-oversikt`, med nivå `vurder`.', '');

p('## 6. Administrasjonstidspunkter', '', 'Kilde: forholdsregler ved inntak i FEST. Modulen foreslår aldri doseendring.', '',
  '- `TID-oversikt` (`info`): antall tidspunkter per døgn med faste legemidler som gis daglig. Legemidler med lengre intervall telles ikke med, men nevnes i funnet.',
  '- `TID-adskilt-ikkedaglig-*` (`vurder`): legemiddel som ikke gis daglig, der FEST angir at det skal tas adskilt fra andre legemidler.',
  '- `TID-mangler-*` (`mangler`): fast daglig legemiddel uten tidspunkt.',
  '- `TID-sengetid-*` (`vurder`): FEST angir sengetid, men legemidlet er bare ført på morgen, formiddag eller ettermiddag.',
  '- `TID-adskilt-*` (`vurder`): FEST angir at legemidlet skal tas adskilt fra andre legemidler, og det er ført på samme tidspunkt som andre.',
  '- `TID-samling-*` (`betinget`): et tidspunkt har bare ett eller to faste legemidler, som bare gis på dette tidspunktet, og FEST angir ingen forholdsregel knyttet til tidspunkt eller måltid. Legen kan vurdere samling med en annen runde.', '');

p('## 7. Administrering ved svelgevansker', '', 'Kilde: feltene KanKnuses, KanApnes, Deling, ForhandsregelInntak og legemiddelform i FEST. Piloten har ingen egne vurderinger av knusing. Knuse-/delelisten (Oslo universitetssykehus) er ikke kopiert, det lenkes til den.', '',
  '- `DYS-*` per peroralt legemiddel: `vurder` når FEST sier at legemidlet ikke kan knuses, skal svelges helt, eller formen er depot eller entero. `info` når FEST sier at det kan knuses. `mangler` når FEST ikke har sikker opplysning.',
  '- `DYS-sonde` (`mangler`): vises alltid når sonde er krysset av, fordi FEST ikke har opplysninger om sondeadministrering.', '');

p('## 8. Dette sjekkes ikke', '', 'Listen vises i alle rapporter:', '');
for (const t of IKKE_SJEKKET_FAST) p(`- ${t}`);
p('', '## 9. Doseringsintervall og sikkerhetsvarsler', '',
  `Hvert faste legemiddel har et doseringsintervall: ${INTERVALLER.map((i) => i.navn.toLowerCase()).join(', ')}. Standardvalget er daglig. Legemidler ved behov har ikke intervall.`, '',
  '- Legemidler som ikke gis daglig, telles ikke i de daglige administrasjonstidspunktene. De vises i egen oversikt (`DOS-oversikt`, nivå `info`), gruppert per intervall.',
  '- STOPPFrail, interaksjoner, nyrefunksjon, antikolinerg belastning og fallrisiko vurderes uavhengig av intervall.',
  '- Døgndosefeltet gjelder bare daglige legemidler. For legemidler med lengre intervall sammenlignes dosen aldri med en grense per døgn, og nyrefunnet sier uttrykkelig at sammenligningen ikke er gjort.',
  '- Piloten kjenner ikke riktig intervall for legemidler flest. Bare reglene under er kontrollert mot en navngitt kilde.', '',
  '| Regel-ID | Legemidler (ATC) | Når | Begrunnelse | Kilde |', '|---|---|---|---|---|');
for (const r of DOSERINGSREGLER) {
  p(`| ${r.id}-* | ${r.atcForklaring} (${r.atc.join(', ')}) | ${r.beskrivelse} | ${r.begrunnelse} | ${[r.kilde, ...(r.lenker || [])].map(lenke).join('. ')} |`);
}
p('', '- `DOS-depotform-daglig-*` (`betinget`): depotinjeksjon, implantat eller depotplaster ført med daglig dosering. Dette er en rimelighetskontroll som bare bygger på legemiddelform og preparatnavn i FEST, ikke på preparatomtalen.',
  '- STOPPFrail-G3 viser til `DOS-denosumab-seponering` når denosumab er blant legemidlene som utløser kriteriet.',
  '- Preparatomtalen for Prolia som er brukt (hentet desember 2026) omtaler økt risiko for frakturer etter seponering, men nevner ikke multiple vertebrale frakturer uttrykkelig. Varselteksten går ikke lenger enn kildene.', '');
fs.writeFileSync(new URL('../docs/REGELKATALOG.md', import.meta.url), L.filter((x) => x !== null).join('\n'));
console.log('Skrev docs/REGELKATALOG.md');
