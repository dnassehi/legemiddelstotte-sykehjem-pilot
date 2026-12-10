// Doseringsintervall: legemidler som ikke gis daglig, og sikkerhetsvarsler.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyser, MODULER } from '../../app/js/motor.js';
import { INTERVALLER, erDaglig, erIkkeDaglig, dognDose, intervallNavn } from '../../app/js/kjerne/intervall.js';
import { vurderDosering, DOSERINGSREGLER, KILDER_DOSERING } from '../../app/js/regler/dosering.js';
import { vurderTidspunkter } from '../../app/js/regler/tidspunkt.js';
import { vurderNyre } from '../../app/js/regler/nyre.js';
import { vurderStoppfrail } from '../../app/js/regler/stoppfrail.js';
import { vurderFallrisiko } from '../../app/js/regler/fallrisiko.js';
import { vurderAntikolinerg } from '../../app/js/regler/antikolinerg.js';
import { finnInteraksjoner } from '../../app/js/regler/interaksjoner.js';
import { byggSok, sok, lagAlternativer, finnVedNavn } from '../../app/js/katalog.js';
import { DEMOKASUS } from '../../app/js/demokasus.js';
import { NIVA_REKKEFOLGE } from '../../app/js/kjerne/felles.js';
import { tomPasient } from '../../app/js/skjema.js';
import { lm, skropelig, medCrcl, medEgfr, finn } from './hjelp.js';

const les = (navn) => JSON.parse(fs.readFileSync(new URL(`../../app/data/${navn}`, import.meta.url)));
const kat = les('legemidler.json');
const acb = les('acb.json');
const indeks = les('interaksjoner-indeks.json');
const data = { acb, indeks, tekster: {}, alternativer: lagAlternativer(kat) };
const fraFest = (navn, ekstra = {}) => {
  const f = finnVedNavn(kat, navn);
  assert.ok(f, `${navn} mangler i FEST`);
  return { ...f, id: `f-${navn}`, fast: true, intervall: 'daglig', mengde: '', intervallDetalj: '', tider: {}, dognMg: null, ...ekstra };
};
const dosfunn = (liste, regel) => liste.filter((f) => f.id.startsWith(`${regel}-`));

// ---------- Intervallmodellen ----------
test('intervaller: alle åtte valg finnes, i stigende rekkefølge', () => {
  assert.deepEqual(INTERVALLER.map((i) => i.id), ['daglig', 'dag3', 'uke', 'uke2', 'mnd', 'mnd3', 'mnd6', 'aar']);
  assert.deepEqual(INTERVALLER.map((i) => i.navn), ['Daglig', 'Hver 3. dag', 'Ukentlig', 'Hver 2. uke', 'Månedlig', 'Hver 3. måned', 'Hver 6. måned', 'Årlig']);
  for (let i = 1; i < INTERVALLER.length; i += 1) assert.ok(INTERVALLER[i].dager > INTERVALLER[i - 1].dager);
});
test('intervall: manglende eller ukjent verdi regnes som daglig (bakoverkompatibelt)', () => {
  assert.ok(erDaglig(lm('C10AA01')));
  assert.ok(erDaglig(lm('C10AA01', { intervall: 'tull' })));
  assert.ok(erIkkeDaglig(lm('M05BA04', { intervall: 'uke' })));
  assert.equal(intervallNavn(lm('M05BA04', { intervall: 'mnd6' })), 'Hver 6. måned');
});
test('intervall: legemiddel ved behov regnes aldri som ikke-daglig', () => {
  assert.ok(!erIkkeDaglig(lm('N02AA01', { fast: false, intervall: 'uke' })));
});
test('døgndose: en ukedose leses aldri som døgndose', () => {
  assert.equal(dognDose(lm('A10BA02', { dognMg: 2000 })), 2000);
  for (const i of INTERVALLER.filter((x) => x.id !== 'daglig')) {
    assert.equal(dognDose(lm('A10BA02', { dognMg: 2000, intervall: i.id })), null, i.id);
  }
});

// ---------- Katalogen: aktuelle preparater kan velges ----------
const SKAL_FINNES = [
  ['alendronat', 'Alendronat Sandoz tab 70 mg', 'M05BA04'],
  ['methotrexate', 'Methotrexate Orion tab 2,5 mg', 'L04AX03'],
  ['metotreksat', 'Metotreksat tab 2,5 mg', 'L04AX03'],
  ['metex', null, 'L04AX03'],
  ['vitamin b12', 'Vitamin B12 depot Orifarm inj, oppl 1 mg/ml', 'B03BA03'],
  ['betolvex', null, 'B03BA01'],
  ['prolia', 'Prolia inj, oppl 60 mg', 'M05BX04'],
  ['denosumab', null, 'M05BX04'],
  ['aclasta', 'Aclasta inf, oppl 5 mg/100 ml', 'M05BA08'],
  ['zoledronsyre', null, 'M05BA08'],
  ['xeplion', null, 'N05AX13'],
  ['trevicta', null, 'N05AX13'],
  ['abilify maintena', null, 'N05AX12'],
  ['risperdal consta', null, 'N05AX08'],
  ['zypadhera', null, 'N05AH03'],
  ['cisordinol depot', null, 'N05AF05'],
  ['fluanxol depot', null, 'N05AF01'],
  ['haldol depot', null, 'N05AD01'],
  ['ozempic', 'Ozempic inj, oppl 0,5 mg', 'A10BJ06'],
  ['trulicity', null, 'A10BJ05'],
  ['mounjaro', null, 'A10BX16'],
  ['durogesic', 'Durogesic depotplaster 25 mikrog/time', 'N02AB03'],
  ['fentanyl depotplaster', null, 'N02AB03'],
  ['norspan', 'Norspan depotplaster 10 mikrog/time', 'N02AE01'],
  ['buprenorfin depotplaster', null, 'N02AE01'],
  ['benferol 5600', 'Benferol kaps 5600 IU', 'A11CC05'],
  ['kolekalsiferol', null, 'A11CC05'],
];
const sokeindeks = byggSok(kat);
for (const [soketekst, navn, atc] of SKAL_FINNES) {
  test(`katalog: søk på "${soketekst}" gir valgbart treff med ATC ${atc}`, () => {
    const treff = sok(kat, sokeindeks, soketekst).map((i) => kat.rader[i]);
    assert.ok(treff.length > 0, `ingen treff på ${soketekst}`);
    assert.ok(treff.some((r) => r[3] === atc), `ingen treff med ATC ${atc}`);
    if (navn) assert.ok(treff.some((r) => r[1] === navn), `${navn} ikke blant treffene`);
  });
}
test('katalog: injeksjoner, infusjoner og depotplaster er med i uttrekket', () => {
  const former = new Set(kat.rader.map((r) => kat.former[r[5]]));
  for (const f of ['Injeksjonsvæske, oppløsning', 'Infusjonsvæske, oppløsning', 'Depotinjeksjonsvæske, suspensjon', 'Depotplaster']) assert.ok(former.has(f), f);
});

// ---------- Tidspunktmodulen ----------
test('tidspunkt: ukentlig legemiddel telles ikke i daglige administrasjonstidspunkter', () => {
  const a = lm('C07AB02', { tider: { morgen: '1' } });
  const uke = lm('M05BA04', { intervall: 'uke', tider: { kveld: '1' }, navn: 'Alendronat test' });
  const r = vurderTidspunkter(tomPasient(), [a, uke]);
  assert.equal(r.antallRunder, 1);
  assert.match(finn(r.funn, 'TID-oversikt').tittel, /1 tidspunkter per døgn/);
  assert.ok(!r.oversikt.some((o) => o.legemidler.some((x) => x.navn === 'Alendronat test')));
  assert.ok(finn(r.funn, 'TID-oversikt').utlosere.some((u) => u.includes('Alendronat test (ukentlig)')));
});
test('tidspunkt: ikke-daglig legemiddel uten klokkeslett gir ikke "tidspunkt mangler"', () => {
  for (const i of INTERVALLER.filter((x) => x.id !== 'daglig')) {
    const l = lm('B03BA03', { intervall: i.id, tider: {} });
    assert.ok(!vurderTidspunkter(tomPasient(), [l]).funn.some((f) => f.id.startsWith('TID-mangler-')), i.id);
  }
  const d = lm('B03BA03', { tider: {} });
  assert.ok(vurderTidspunkter(tomPasient(), [d]).funn.some((f) => f.id.startsWith('TID-mangler-')));
});
test('tidspunkt: ikke-daglig legemiddel utløser ikke samling og påvirker ikke samling for andre', () => {
  const a = lm('C07AB02', { tider: { morgen: '1' } });
  const b = lm('C09AA05', { tider: { morgen: '1' } });
  const c = lm('C10AA01', { tider: { morgen: '1' } });
  const uke = lm('A11CC05', { intervall: 'uke', tider: { kveld: '1' } });
  const r = vurderTidspunkter(tomPasient(), [a, b, c, uke]);
  assert.ok(!r.funn.some((f) => f.id.startsWith('TID-samling-')));
});
test('tidspunkt: ukentlig alendronat gir påminnelse om adskilt inntak den dagen det gis', () => {
  const al = fraFest('Alendronat Sandoz tab 70 mg', { intervall: 'uke' });
  const r = vurderTidspunkter(tomPasient(), [al, lm('C07AB02')]);
  const f = finn(r.funn, `TID-adskilt-ikkedaglig-${al.id}`);
  assert.ok(f);
  assert.equal(f.niva, 'vurder');
  assert.ok(!r.funn.some((x) => x.id.startsWith(`TID-adskilt-${al.id}-`)));
});

// ---------- Oversikt over ikke-daglige ----------
test('dosering: egen oversikt grupperer legemidlene per intervall med mengde og detalj', () => {
  const r = vurderDosering(tomPasient(), [
    lm('M05BA04', { intervall: 'uke', mengde: '1 tab', intervallDetalj: 'mandag', navn: 'A' }),
    lm('A11CC05', { intervall: 'uke', navn: 'B' }),
    lm('M05BX04', { intervall: 'mnd6', navn: 'C' }),
    lm('C07AB02', { navn: 'D' }),
    lm('N02AA01', { fast: false, intervall: 'uke', navn: 'E' }),
  ]);
  assert.deepEqual(r.ikkeDaglige.map((g) => g.id), ['uke', 'mnd6']);
  assert.deepEqual(r.ikkeDaglige[0].legemidler.map((l) => l.navn), ['A', 'B']);
  assert.equal(r.ikkeDaglige[0].legemidler[0].mengde, '1 tab');
  assert.equal(r.ikkeDaglige[0].legemidler[0].detalj, 'mandag');
  const o = finn(r.funn, 'DOS-oversikt');
  assert.equal(o.niva, 'info');
  assert.match(o.tittel, /^3 faste legemidler gis ikke daglig/);
});
test('dosering: bare daglige legemidler gir ingen oversikt og ingen funn', () => {
  const r = vurderDosering(tomPasient(), [lm('C07AB02'), lm('C10AA01')]);
  assert.deepEqual(r.ikkeDaglige, []);
  assert.deepEqual(r.funn, []);
});

// ---------- Øvrige moduler slår fortsatt ut ----------
test('STOPPFrail slår ut for ikke-daglige legemidler', () => {
  const liste = [
    lm('M05BA04', { intervall: 'uke' }), lm('M05BX04', { intervall: 'mnd6' }), lm('M05BA08', { intervall: 'aar' }),
    lm('A11CC05', { intervall: 'mnd' }), lm('N05AX13', { intervall: 'mnd' }), lm('A10BJ06', { intervall: 'uke' }),
  ];
  const id = vurderStoppfrail(skropelig({ diagnoser: { osteoporose: true, diabetes: true, demens: 'mild' } }), liste).funn.map((f) => f.id);
  for (const forventet of ['STOPPFrail-G3', 'STOPPFrail-G2', 'STOPPFrail-D1', 'STOPPFrail-I1']) assert.ok(id.includes(forventet), forventet);
});
test('STOPPFrail-G3 med denosumab viser til sikkerhetsvarselet, uten denosumab ikke', () => {
  const p = skropelig({ diagnoser: { osteoporose: true } });
  const med = finn(vurderStoppfrail(p, [lm('M05BX04', { intervall: 'mnd6' })]).funn, 'STOPPFrail-G3');
  assert.match(med.tekst, /skal ikke seponeres uten plan/);
  assert.match(med.tekst, /DOS-denosumab-seponering/);
  const uten = finn(vurderStoppfrail(p, [lm('M05BA04', { intervall: 'uke' })]).funn, 'STOPPFrail-G3');
  assert.doesNotMatch(uten.tekst, /denosumab skal ikke/i);
});
test('fallrisiko og antikolinerg belastning slår ut for ikke-daglige legemidler', () => {
  const liste = [lm('N05AX13', { intervall: 'mnd' }), lm('N02AB03', { intervall: 'dag3' }), lm('N02AE01', { intervall: 'uke' })];
  const fall = vurderFallrisiko(tomPasient(), liste, acb);
  assert.ok(finn(fall.funn, 'FALL-oversikt'));
  assert.equal(finn(fall.funn, 'FALL-oversikt').legemidler.length, 3);
  const daglig = vurderAntikolinerg(tomPasient(), [lm('N05AH03')], acb);
  const depot = vurderAntikolinerg(tomPasient(), [lm('N05AH03', { intervall: 'uke2' })], acb);
  assert.equal(depot.sum, daglig.sum);
  assert.ok(depot.sum > 0);
});
test('interaksjoner finnes uavhengig av intervall', () => {
  const daglig = finnInteraksjoner([lm('L04AX03'), lm('J01EE01')], indeks);
  const ukentlig = finnInteraksjoner([lm('L04AX03', { intervall: 'uke' }), lm('J01EE01')], indeks);
  assert.ok(daglig.length > 0, 'metotreksat og trimetoprim-sulfa skal gi interaksjon i FEST');
  assert.equal(ukentlig.length, daglig.length);
});
test('nyre: ukentlig alendronat vurderes fortsatt mot nyrefunksjon', () => {
  const r = vurderNyre(medEgfr(28), [lm('M05BA04', { intervall: 'uke' })]);
  assert.equal(finn(r.funn, 'NYRE-alendronat').niva, 'vurder');
});
test('nyre: dose på ikke-daglig legemiddel sammenlignes ikke med døgngrense', () => {
  // Pregabalin 300 mg ved clearance 20: daglig er over grensen (150 mg).
  const daglig = finn(vurderNyre(medCrcl(20), [lm('N02BF02', { dognMg: 300 })]).funn, 'NYRE-pregabalin');
  assert.match(daglig.tekst, /høyere enn grensen/);
  // Samme tall ført ukentlig skal verken gi "over grensen" eller "innenfor grensen".
  for (const mg of [300, 50]) {
    const f = finn(vurderNyre(medCrcl(20), [lm('N02BF02', { dognMg: mg, intervall: 'uke' })]).funn, 'NYRE-pregabalin');
    assert.equal(f.niva, 'vurder', 'nivået skal ikke senkes til info på grunnlag av en ukedose');
    assert.doesNotMatch(f.tekst, /høyere enn grensen|innenfor grensen/);
    assert.match(f.tekst, /ikke sammenlignet med grensen/);
    assert.ok(f.utlosere.some((u) => u.includes('ukentlig')));
  }
});
test('nyre: tilleggsreglene for apiksaban, edoksaban og dabigatran leser ikke ukedose som døgndose', () => {
  const p = medCrcl(40, { alder: 85, vekt: 55 });
  const ap = vurderNyre(p, [lm('B01AF02', { dognMg: 5, intervall: 'uke' })]).funn.find((f) => f.id === 'NYRE-apiksaban-dosekriterier');
  assert.equal(ap.niva, 'vurder');
  const ed = vurderNyre(p, [lm('B01AF03', { dognMg: 30, intervall: 'uke' })]).funn.find((f) => f.id === 'NYRE-edoksaban-vekt');
  assert.equal(ed.niva, 'vurder');
  const da = vurderNyre(p, [lm('B01AE07', { dognMg: 220, intervall: 'uke' })]).funn.find((f) => f.id === 'NYRE-dabigatran-alder');
  assert.equal(da.niva, 'vurder');
});

// ---------- Sikkerhetsvarsler ----------
test('denosumab: sikkerhetsvarsel vises alltid, på nivå advarsel, med begge kilder', () => {
  for (const intervall of ['mnd6', 'daglig', 'aar']) {
    const d = fraFest('Prolia inj, oppl 60 mg', { intervall });
    const f = dosfunn(vurderDosering(tomPasient(), [d]).funn, 'DOS-denosumab-seponering')[0];
    assert.ok(f, intervall);
    assert.equal(f.niva, 'advarsel');
    assert.match(f.tekst, /skal ikke seponeres/);
    assert.match(f.tekst, /rebound/);
    assert.match(f.begrunnelse, /pkt\. 4\.4/);
    assert.match(f.begrunnelse, /bisfosfonat rett etter avsluttet/);
    assert.match(f.kilde.url, /ema\.europa\.eu.*prolia/);
    assert.ok(f.lenker.some((l) => l.url.includes('legemiddelhandboka.no')));
  }
});
test('denosumab: varselet gjelder også ved behov og for andre denosumabpreparater', () => {
  const r = vurderDosering(tomPasient(), [lm('M05BX04', { fast: false }), lm('M05BX04', { intervall: 'mnd', navn: 'Xgeva inj 120 mg' })]);
  assert.equal(dosfunn(r.funn, 'DOS-denosumab-seponering').length, 2);
});
test('denosumab og STOPPFrail-G3: varselet nevner seponeringsfunnet og løftes til toppvarslene', () => {
  const p = skropelig({ diagnoser: { osteoporose: true } });
  const r = analyser(p, [fraFest('Prolia inj, oppl 60 mg', { intervall: 'mnd6' })], data);
  assert.ok(r.funn.some((f) => f.id === 'STOPPFrail-G3'));
  const f = r.funn.find((x) => x.id.startsWith('DOS-denosumab-seponering-'));
  assert.match(f.tekst, /STOPPFrail-G3/);
  assert.ok(f.utlosere.some((u) => u.includes('STOPPFrail-G3')));
  assert.ok(r.varsler.some((v) => v.startsWith('Sikkerhetsvarsel: Denosumab')));
  assert.equal(r.funn[0].niva, 'advarsel', 'sikkerhetsvarsler sorteres først');
  // Uten STOPPFrail (utenfor målgruppen) vises varselet likevel.
  const r2 = analyser(tomPasient(), [fraFest('Prolia inj, oppl 60 mg', { intervall: 'mnd6' })], data);
  const f2 = r2.funn.find((x) => x.id.startsWith('DOS-denosumab-seponering-'));
  assert.ok(f2);
  assert.doesNotMatch(f2.tekst, /STOPPFrail-G3/);
});
test('denosumab 60 mg: annet intervall enn hver 6. måned gir eget funn', () => {
  const feil = vurderDosering(tomPasient(), [fraFest('Prolia inj, oppl 60 mg', { intervall: 'mnd' })]).funn;
  assert.equal(dosfunn(feil, 'DOS-denosumab-intervall')[0].niva, 'vurder');
  const riktig = vurderDosering(tomPasient(), [fraFest('Prolia inj, oppl 60 mg', { intervall: 'mnd6' })]).funn;
  assert.equal(dosfunn(riktig, 'DOS-denosumab-intervall').length, 0);
});
test('metotreksat ført daglig gir tydelig sikkerhetsvarsel', () => {
  const m = fraFest('Methotrexate Orion tab 2,5 mg', { tider: { morgen: '1 tab' }, dognMg: 2.5 });
  const r = analyser(tomPasient(), [m], data);
  const f = r.funn.find((x) => x.id.startsWith('DOS-metotreksat-daglig-'));
  assert.equal(f.niva, 'advarsel');
  assert.match(f.tittel, /Metotreksat er ikke ført som ukentlig/);
  assert.match(f.tekst, /kun gis én gang i uken/);
  assert.match(f.tekst, /dødsfall/);
  assert.match(f.kilde.navn, /Methotrexate Orion.*4\.2 og 4\.9/);
  assert.ok(r.varsler.some((v) => v.startsWith('Sikkerhetsvarsel: Metotreksat')));
  assert.equal(r.funn[0].id, f.id);
});
test('metotreksat: hver 3. dag varsles, ukentlig og sjeldnere varsles ikke', () => {
  const med = (intervall) => dosfunn(vurderDosering(tomPasient(), [lm('L04AX03', { intervall })]).funn, 'DOS-metotreksat-daglig');
  assert.equal(med('dag3')[0].niva, 'advarsel');
  for (const i of ['uke', 'uke2', 'mnd']) assert.equal(med(i).length, 0, i);
});
test('metotreksat: gjelder også injeksjon, og ved behov gir egen merknad', () => {
  const inj = lm('L04AX03', { form: 'Injeksjonsvæske, oppløsning', veier: ['Subkutan bruk'] });
  assert.equal(dosfunn(vurderDosering(tomPasient(), [inj]).funn, 'DOS-metotreksat-daglig')[0].niva, 'advarsel');
  const behov = dosfunn(vurderDosering(tomPasient(), [lm('L04AX03', { fast: false })]).funn, 'DOS-metotreksat-daglig')[0];
  assert.equal(behov.niva, 'vurder');
  assert.match(behov.tekst, /ved behov/);
});
test('metotreksat i kreftbehandling (L01BA01) er ikke dekket av varselet', () => {
  assert.equal(vurderDosering(tomPasient(), [lm('L01BA01')]).funn.length, 0);
});
test('alendronat 70 mg ført daglig gir sikkerhetsvarsel, ukentlig gir ikke', () => {
  const daglig = fraFest('Alendronat Sandoz tab 70 mg', { tider: { morgen: '1 tab' } });
  const f = dosfunn(vurderDosering(tomPasient(), [daglig]).funn, 'DOS-alendronat70-daglig')[0];
  assert.equal(f.niva, 'advarsel');
  assert.match(f.begrunnelse, /én gang i uken/);
  const uke = fraFest('Alendronat Sandoz tab 70 mg', { intervall: 'uke' });
  assert.equal(dosfunn(vurderDosering(tomPasient(), [uke]).funn, 'DOS-alendronat70-daglig').length, 0);
  // 10 mg daglig er en godkjent dosering og skal ikke varsles.
  assert.equal(vurderDosering(tomPasient(), [lm('M05BA04', { navn: 'Alendronat tab 10 mg' })]).funn.length, 0);
});
test('fentanylplaster: bare hver 3. dag er uten merknad', () => {
  const med = (intervall) => dosfunn(vurderDosering(tomPasient(), [fraFest('Durogesic depotplaster 25 mikrog/time', { intervall })]).funn, 'DOS-fentanylplaster-intervall');
  assert.equal(med('dag3').length, 0);
  assert.equal(med('daglig')[0].niva, 'vurder');
  assert.equal(med('uke')[0].niva, 'vurder');
  assert.match(med('daglig')[0].tekst, /72\. time/);
  // Andre fentanylformer (for eksempel sublingvaltablett) er ikke omfattet.
  assert.equal(vurderDosering(tomPasient(), [lm('N02AB03', { form: 'Sublingvaltablett' })]).funn.length, 0);
});
test('buprenorfinplaster 5 til 30 mikrogram per time: bare ukentlig er uten merknad', () => {
  const med = (intervall) => dosfunn(vurderDosering(tomPasient(), [fraFest('Norspan depotplaster 10 mikrog/time', { intervall })]).funn, 'DOS-buprenorfinplaster-intervall');
  assert.equal(med('uke').length, 0);
  assert.equal(med('daglig')[0].niva, 'vurder');
  assert.equal(med('dag3')[0].niva, 'vurder');
  // Sterkere plaster har annet intervall og dekkes ikke av regelen.
  const sterk = lm('N02AE01', { form: 'Depotplaster', navn: 'Buprenorphine stada depotplaster 70 mikrog/time', intervall: 'dag3' });
  assert.equal(dosfunn(vurderDosering(tomPasient(), [sterk]).funn, 'DOS-buprenorfinplaster-intervall').length, 0);
});
test('teriparatid gir merknad om oppfølgende behandling', () => {
  const f = dosfunn(vurderDosering(tomPasient(), [lm('H05AA02')]).funn, 'DOS-teriparatid-seponering')[0];
  assert.equal(f.niva, 'vurder');
  assert.match(f.kilde.navn, /Norsk legemiddelhåndbok/);
});
test('depotform ført daglig gir rimelighetskontroll, ikke når intervallet er satt', () => {
  const depot = lm('N05AX13', { form: 'Depotinjeksjonsvæske, suspensjon', veier: ['Intramuskulær bruk'] });
  const f = dosfunn(vurderDosering(tomPasient(), [depot]).funn, 'DOS-depotform-daglig')[0];
  assert.equal(f.niva, 'betinget');
  assert.match(f.begrunnelse, /Rimelighetskontroll/);
  assert.equal(dosfunn(vurderDosering(tomPasient(), [{ ...depot, intervall: 'mnd' }]).funn, 'DOS-depotform-daglig').length, 0);
  const navn = lm('N05AF05', { form: 'Injeksjonsvæske, oppløsning', navn: 'Cisordinol Depot inj, oppl 200 mg/ml' });
  assert.equal(dosfunn(vurderDosering(tomPasient(), [navn]).funn, 'DOS-depotform-daglig').length, 1);
  // Depottablett er en daglig form og skal ikke varsles.
  assert.equal(vurderDosering(tomPasient(), [lm('C07AB02', { form: 'Depottablett' })]).funn.length, 0);
  // Plaster med egen intervallregel får ikke dobbelt funn.
  const fent = fraFest('Durogesic depotplaster 25 mikrog/time');
  assert.equal(dosfunn(vurderDosering(tomPasient(), [fent]).funn, 'DOS-depotform-daglig').length, 0);
});
test('fritekstlegemiddel får ingen doseringsvarsler, men står i oversikten', () => {
  const fri = lm('', { ukjent: true, navn: 'Metotreksat fritekst', intervall: 'uke' });
  const r = vurderDosering(tomPasient(), [fri]);
  assert.deepEqual(r.funn.map((f) => f.id), ['DOS-oversikt']);
  assert.equal(r.ikkeDaglige[0].legemidler[0].navn, 'Metotreksat fritekst');
});

// ---------- Helhet ----------
test('alle doseringsregler har kilde med lenke og begrunnelse', () => {
  for (const r of DOSERINGSREGLER) {
    assert.ok(r.kilde.navn && r.kilde.url.startsWith('https://'), r.id);
    assert.ok(r.begrunnelse.length > 20 && r.beskrivelse && r.atcForklaring, r.id);
  }
  for (const k of KILDER_DOSERING) assert.ok(k.url.startsWith('https://'));
});
test('nivået advarsel er først i rekkefølgen, og modulen dosering er registrert', () => {
  assert.equal(NIVA_REKKEFOLGE[0], 'advarsel');
  assert.equal(MODULER[0].id, 'dosering');
});
test('demokasus D: ikke-daglige legemidler gir forventede funn', () => {
  const demo = DEMOKASUS.find((d) => d.id === 'demo-d');
  const liste = demo.legemidler.map((d, i) => ({ ...finnVedNavn(kat, d.navn), id: `d${i}`, fast: d.fast, intervall: d.intervall || 'daglig', mengde: d.mengde || '', intervallDetalj: d.intervallDetalj || '', tider: d.tider, dognMg: d.dognMg }));
  const r = analyser(demo.pasient, liste, data);
  const id = r.funn.map((f) => f.id);
  assert.match(r.funn.find((f) => f.id === 'TID-oversikt').tittel, /3 tidspunkter per døgn/);
  assert.deepEqual(r.dosering.ikkeDaglige.map((g) => [g.id, g.legemidler.length]), [['uke', 4], ['mnd3', 1], ['mnd6', 1]]);
  for (const forventet of ['DOS-oversikt', 'STOPPFrail-G3', 'STOPPFrail-G2', 'STOPPFrail-I1', 'FALL-oversikt']) assert.ok(id.includes(forventet), forventet);
  assert.ok(id.some((x) => x.startsWith('DOS-denosumab-seponering-')));
  assert.ok(!id.includes('STOPPFrail-J2'), 'folsyre sammen med metotreksat skal ikke utløse J2');
  assert.ok(!id.some((x) => x.startsWith('DOS-metotreksat') || x.startsWith('DOS-buprenorfin') || x.startsWith('DOS-denosumab-intervall') || x.startsWith('TID-mangler')));
  assert.equal(r.funn.filter((f) => f.niva === 'advarsel').length, 1);
});
test('demokasus A: alendronat er ført ukentlig og gir verken manglende tidspunkt eller varsel', () => {
  const demo = DEMOKASUS.find((d) => d.id === 'demo-a');
  const al = demo.legemidler.find((d) => d.navn.startsWith('Alendronat'));
  assert.equal(al.intervall, 'uke');
  const liste = demo.legemidler.map((d, i) => ({ ...finnVedNavn(kat, d.navn), id: `d${i}`, fast: d.fast, intervall: d.intervall || 'daglig', tider: d.tider, dognMg: d.dognMg }));
  const id = analyser(demo.pasient, liste, data).funn.map((f) => f.id);
  assert.ok(!id.some((x) => x.startsWith('DOS-alendronat') || x.startsWith('TID-mangler')));
  assert.ok(id.includes('STOPPFrail-G3'));
  assert.ok(id.includes('DOS-oversikt'));
});
