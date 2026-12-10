import test from 'node:test';
import assert from 'node:assert/strict';
import { vurderNyre, NYREREGLER } from '../../app/js/regler/nyre.js';
import { lm, medCrcl, medEgfr, finn, ider } from './hjelp.js';
import { tomPasient } from '../../app/js/skjema.js';

const f1 = (p, legemiddel, id) => finn(vurderNyre(p, [legemiddel]).funn, id);

// [regel-ID, ATC, mål, verdi som utløser, forventet nivå, verdi som ikke utløser]
const TILFELLER = [
  ['NYRE-metformin', 'A10BA02', 'egfr', 25, 'hoy', 60],
  ['NYRE-nitrofurantoin', 'J01XE01', 'egfr', 44, 'hoy', 45],
  ['NYRE-alendronat', 'M05BA04', 'egfr', 34, 'vurder', 35],
  ['NYRE-sitagliptin', 'A10BH01', 'egfr', 40, 'vurder', 45],
  ['NYRE-dabigatran', 'B01AE07', 'crcl', 29, 'hoy', 52],
  ['NYRE-apiksaban', 'B01AF02', 'crcl', 14, 'vurder', 31],
  ['NYRE-rivaroksaban', 'B01AF01', 'crcl', 20, 'vurder', 50],
  ['NYRE-edoksaban', 'B01AF03', 'crcl', 40, 'vurder', 52],
  ['NYRE-memantin', 'N06DX01', 'crcl', 20, 'vurder', 51],
  ['NYRE-pregabalin', 'N02BF02', 'crcl', 45, 'vurder', 61],
  ['NYRE-gabapentin', 'N02BF01', 'crcl', 45, 'vurder', 81],
];

test('hver nyreregel har testtilfelle', () => {
  assert.deepEqual(TILFELLER.map((t) => t[0]).sort(), NYREREGLER.map((r) => r.id).sort());
});

for (const [id, atc, maal, pos, niva, neg] of TILFELLER) {
  const pasient = (v) => (maal === 'egfr' ? medEgfr(v) : medCrcl(v));
  test(`${id}: utløses ved ${maal} ${pos}`, () => {
    const f = f1(pasient(pos), lm(atc), id);
    assert.ok(f, 'forventet funn'); assert.equal(f.niva, niva);
    assert.ok(f.kilde.url.startsWith('https://'));
  });
  test(`${id}: utløses ikke ved ${maal} ${neg}`, () => {
    assert.equal(f1(pasient(neg), lm(atc), id), undefined);
  });
  test(`${id}: manglende nyrefunksjon gir synlig "ikke vurdert"`, () => {
    const f = f1(tomPasient(), lm(atc), `${id}-mangler`);
    assert.ok(f); assert.equal(f.niva, 'mangler');
  });
}

test('metformin: grenser ved 30, 45 og 60', () => {
  const tekst = (v) => { const f = f1(medEgfr(v), lm('A10BA02'), 'NYRE-metformin'); return f ? f.tekst : null; };
  assert.match(tekst(29.9), /kontraindisert/);
  assert.match(tekst(30), /1000 mg/);
  assert.match(tekst(44.9), /1000 mg/);
  assert.match(tekst(45), /2000 mg/);
  assert.match(tekst(59.9), /2000 mg/);
  assert.equal(tekst(60), null);
});
test('metformin: døgndose over, innenfor og ikke oppgitt', () => {
  const med = (d) => f1(medEgfr(40), lm('A10BA02', { dognMg: d }), 'NYRE-metformin');
  assert.equal(med(2000).niva, 'vurder'); assert.match(med(2000).tekst, /høyere enn grensen/);
  assert.equal(med(1000).niva, 'info'); assert.match(med(1000).tekst, /innenfor grensen/);
  assert.equal(med(null).niva, 'vurder'); assert.match(med(null).tekst, /ikke oppgitt/);
});
test('sitagliptin: 25 mg under 30, 50 mg fra 30 til 44', () => {
  assert.match(f1(medEgfr(29), lm('A10BH01'), 'NYRE-sitagliptin').tekst, /25 mg/);
  assert.match(f1(medEgfr(30), lm('A10BH01'), 'NYRE-sitagliptin').tekst, /50 mg/);
});
test('dabigatran: kontraindisert under 30, vurder dosereduksjon 30 til og med 50, ikke over 50', () => {
  assert.equal(f1(medCrcl(29.5), lm('B01AE07'), 'NYRE-dabigatran').niva, 'hoy');
  assert.equal(f1(medCrcl(30.5), lm('B01AE07'), 'NYRE-dabigatran').niva, 'vurder');
  assert.equal(f1(medCrcl(50), lm('B01AE07'), 'NYRE-dabigatran').niva, 'vurder');
  assert.equal(f1(medCrcl(50.5), lm('B01AE07'), 'NYRE-dabigatran'), undefined);
});
test('edoksaban: 30 mg til og med 50, ingen nyrefunn over 50', () => {
  assert.ok(f1(medCrcl(50), lm('B01AF03'), 'NYRE-edoksaban'));
  assert.equal(f1(medCrcl(50.5), lm('B01AF03'), 'NYRE-edoksaban'), undefined);
  assert.ok(f1(medCrcl(15), lm('B01AF03'), 'NYRE-edoksaban').tekst.includes('30 mg'));
});
test('edoksaban: vekt 60 kg eller mindre gir egen merknad, 61 kg gir ingen, manglende vekt varsles', () => {
  const p60 = medCrcl(80, { vekt: 60 }); const p61 = medCrcl(80, { vekt: 61 });
  assert.equal(f1(p60, lm('B01AF03', { dognMg: 60 }), 'NYRE-edoksaban-vekt').niva, 'vurder');
  assert.equal(f1(p60, lm('B01AF03', { dognMg: 30 }), 'NYRE-edoksaban-vekt').niva, 'info');
  assert.equal(f1(p61, lm('B01AF03'), 'NYRE-edoksaban-vekt'), undefined);
  assert.equal(f1(tomPasient(), lm('B01AF03'), 'NYRE-edoksaban-vekt-mangler').niva, 'mangler');
});
test('rivaroksaban: 15 mg ved atrieflimmer fra 15 til 49, forsiktighet 15 til 29', () => {
  const a = f1(medCrcl(40), lm('B01AF01', { dognMg: 20 }), 'NYRE-rivaroksaban');
  assert.equal(a.niva, 'vurder'); assert.match(a.tekst, /15 mg én gang daglig/); assert.match(a.tekst, /høyere enn grensen/);
  assert.equal(f1(medCrcl(40), lm('B01AF01', { dognMg: 15 }), 'NYRE-rivaroksaban').niva, 'info');
  const b = f1(medCrcl(20), lm('B01AF01', { dognMg: 15 }), 'NYRE-rivaroksaban');
  assert.equal(b.niva, 'vurder'); assert.match(b.tekst, /forsiktighet/);
  assert.match(f1(medCrcl(10), lm('B01AF01'), 'NYRE-rivaroksaban').tekst, /anbefales ikke/);
});
test('kombinasjonspreparat med metformin og sitagliptin gir synlig "ikke vurdert"', () => {
  const l = lm('A10BD07', { atcNavn: 'Metformin og sitagliptin', navn: 'Janumet' });
  const r = vurderNyre(medEgfr(25), [l]);
  const f = finn(r.funn, 'NYRE-kombinasjon-A10BD07');
  assert.equal(f.niva, 'mangler'); assert.match(f.tekst, /metformin og sitagliptin/);
  assert.deepEqual(r.ikkeDekket, ['Janumet']);
});
test('legemiddel uten virkestoff fra nyrereglene gir ikke kombinasjonsvarsel', () => {
  const r = vurderNyre(medEgfr(25), [lm('N02BE01', { atcNavn: 'Paracetamol' })]);
  assert.equal(r.funn.length, 0);
});
test('eGFR-regler opplyser om normalisert eGFR i begrunnelsen', () => {
  assert.match(f1(medEgfr(25), lm('A10BA02'), 'NYRE-metformin').begrunnelse, /1,73 m²/);
});
test('dabigatran: alder 80 år eller mer gir egen merknad, 79 år gir ingen', () => {
  assert.ok(f1(medCrcl(70), lm('B01AE07'), 'NYRE-dabigatran-alder'));
  assert.equal(f1(medCrcl(70, { alder: 79 }), lm('B01AE07'), 'NYRE-dabigatran-alder'), undefined);
  assert.equal(f1(medCrcl(70), lm('B01AE07', { dognMg: 220 }), 'NYRE-dabigatran-alder').niva, 'info');
  assert.equal(f1(medCrcl(70), lm('B01AE07', { dognMg: 300 }), 'NYRE-dabigatran-alder').niva, 'vurder');
});
test('apiksaban: 15 til 29 gir grense 5 mg ved atrieflimmer, og nivået beholdes også ved lav dose', () => {
  const f = f1(medCrcl(20), lm('B01AF02', { dognMg: 10 }), 'NYRE-apiksaban');
  assert.equal(f.niva, 'vurder'); assert.match(f.tekst, /2,5 mg to ganger daglig/); assert.match(f.tekst, /høyere enn grensen/);
  const lav = f1(medCrcl(20), lm('B01AF02', { dognMg: 5 }), 'NYRE-apiksaban');
  assert.equal(lav.niva, 'vurder'); assert.match(lav.tekst, /forsiktighet/); assert.match(lav.tekst, /innenfor grensen/);
});
test('apiksaban dosekriterier: to av tre utløser, én av tre utløser ikke', () => {
  const p2 = Object.assign(tomPasient(), { alder: 82, kjonn: 'kvinne', vekt: 58, kreatinin: 90 });
  assert.equal(f1(p2, lm('B01AF02', { dognMg: 10 }), 'NYRE-apiksaban-dosekriterier').niva, 'vurder');
  assert.equal(f1(p2, lm('B01AF02', { dognMg: 5 }), 'NYRE-apiksaban-dosekriterier').niva, 'info');
  const p1 = Object.assign(tomPasient(), { alder: 82, kjonn: 'kvinne', vekt: 70, kreatinin: 90 });
  assert.equal(f1(p1, lm('B01AF02'), 'NYRE-apiksaban-dosekriterier'), undefined);
  const grense = Object.assign(tomPasient(), { alder: 80, kjonn: 'mann', vekt: 60, kreatinin: 132 });
  assert.ok(f1(grense, lm('B01AF02'), 'NYRE-apiksaban-dosekriterier'));
  const kr = Object.assign(tomPasient(), { alder: 79, kjonn: 'mann', vekt: 61, kreatinin: 133 });
  assert.equal(f1(kr, lm('B01AF02'), 'NYRE-apiksaban-dosekriterier'), undefined);
});
test('apiksaban dosekriterier: manglende opplysninger gir "ikke vurdert"', () => {
  const p = Object.assign(tomPasient(), { alder: 82, kjonn: 'kvinne' });
  assert.equal(f1(p, lm('B01AF02'), 'NYRE-apiksaban-dosekriterier-mangler').niva, 'mangler');
});
test('edoksaban: under 15 ikke anbefalt, 15 til 50 gir 30 mg', () => {
  assert.match(f1(medCrcl(14), lm('B01AF03'), 'NYRE-edoksaban').tekst, /anbefales ikke/);
  assert.match(f1(medCrcl(50), lm('B01AF03', { dognMg: 60 }), 'NYRE-edoksaban').tekst, /30 mg/);
});
test('memantin: 30 til 49 med 20 mg er innenfor ved god toleranse, 5 til 29 med 20 mg er over', () => {
  const a = f1(medCrcl(40), lm('N06DX01', { dognMg: 20 }), 'NYRE-memantin');
  assert.equal(a.niva, 'vurder'); assert.match(a.tekst, /god toleranse/);
  assert.equal(f1(medCrcl(40), lm('N06DX01', { dognMg: 10 }), 'NYRE-memantin').niva, 'info');
  assert.match(f1(medCrcl(20), lm('N06DX01', { dognMg: 20 }), 'NYRE-memantin').tekst, /høyere enn grensen/);
});
test('pregabalin og gabapentin: maksdose per trinn', () => {
  const pr = (c) => f1(medCrcl(c), lm('N02BF02'), 'NYRE-pregabalin').tekst;
  assert.match(pr(10), /75 mg/); assert.match(pr(20), /150 mg/); assert.match(pr(59), /300 mg/);
  const ga = (c) => f1(medCrcl(c), lm('N02BF01'), 'NYRE-gabapentin').tekst;
  assert.match(ga(10), /150 til 300/); assert.match(ga(20), /150 til 600/); assert.match(ga(40), /300 til 900/); assert.match(ga(70), /600 til 1800/);
});
test('eldre ATC-koder for pregabalin og gabapentin dekkes også', () => {
  assert.ok(f1(medCrcl(20), lm('N03AX16'), 'NYRE-pregabalin'));
  assert.ok(f1(medCrcl(20), lm('N03AX12'), 'NYRE-gabapentin'));
});
test('legemidler uten nyreregel rapporteres som ikke dekket', () => {
  const r = vurderNyre(medEgfr(20), [lm('N02BE01', { navn: 'Paracet' }), lm('A10BA02', { navn: 'Metformin' })]);
  assert.deepEqual(r.ikkeDekket, ['Paracet']); assert.deepEqual(r.dekket, ['Metformin']);
});
test('fritekstlegemiddel gir ingen nyrefunn', () => {
  assert.deepEqual(ider(vurderNyre(medEgfr(20), [lm('', { ukjent: true })]).funn), []);
});
