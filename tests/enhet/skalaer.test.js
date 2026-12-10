import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { vurderAntikolinerg, acbOppslag } from '../../app/js/regler/antikolinerg.js';
import { vurderFallrisiko, FALLKLASSER } from '../../app/js/regler/fallrisiko.js';
import { lm, skropelig, finn } from './hjelp.js';

const acb = JSON.parse(fs.readFileSync(new URL('../../app/data/acb.json', import.meta.url)));

test('ACB-data: antall per skår stemmer med Kiesel 2018 tabell 4', () => {
  assert.deepEqual(acb.antallPerSkaar, { 0: 22, 1: 104, 2: 18, 3: 29 });
});
test('ACB-data: stikkprøver mot artikkelens tabeller', () => {
  const s = (atc) => acbOppslag(atc, acb).skaar;
  assert.equal(s('N06AA09'), 3); // amitriptylin
  assert.equal(s('G04BD08'), 3); // solifenacin
  assert.equal(s('N05AH04'), 2); // kvetiapin
  assert.equal(s('N02AX02'), 2); // tramadol
  assert.equal(s('C03CA01'), 1); // furosemid
  assert.equal(s('R06AD02'), 1); // prometazin (skår 1 i denne skalaen)
  assert.equal(s('B01AF02'), 0); // apiksaban
  assert.equal(acbOppslag('N02BE01', acb), null); // paracetamol står ikke i skalaen
});
test('ACB-data: egne tillegg er merket og arver skår', () => {
  const egne = acb.poster.filter((p) => p.egetTillegg);
  assert.equal(egne.length, 11);
  assert.equal(acbOppslag('R06AA11', acb).skaar, 3); // dimenhydrinat, WHO-kode
  for (const e of egne) {
    const original = acb.poster.find((p) => p.navn === e.navn && !p.egetTillegg);
    assert.equal(e.skaar, original.skaar); assert.ok(e.begrunnelse);
  }
});
test('ACB: sum 3 eller høyere gir "bør vurderes"', () => {
  const r = vurderAntikolinerg(skropelig(), [lm('B01AA03'), lm('C07AB02'), lm('N05BA04')], acb);
  assert.equal(r.sum, 3); assert.equal(finn(r.funn, 'ACB-sum').niva, 'vurder');
});
test('ACB: ett legemiddel med skår 3 gir "bør vurderes"', () => {
  const r = vurderAntikolinerg(skropelig(), [lm('N06AA09')], acb);
  assert.equal(finn(r.funn, 'ACB-sum').niva, 'vurder');
});
test('ACB: sum under 3 gir opplysning, og sier at summen er et minimumsanslag', () => {
  const r = vurderAntikolinerg(skropelig(), [lm('C03CA01'), lm('N02BE01', { navn: 'Paracet' })], acb);
  assert.equal(r.sum, 1); const f = finn(r.funn, 'ACB-sum');
  assert.equal(f.niva, 'info'); assert.match(f.tekst, /minimumsanslag/);
  assert.deepEqual(r.utenfor, ['Paracet']);
});
test('ACB: ingen legemidler i skalaen gir ingen funn, men teller de som ikke er vurdert', () => {
  const r = vurderAntikolinerg(skropelig(), [lm('N02BE01'), lm('', { ukjent: true })], acb);
  assert.equal(r.funn.length, 0); assert.equal(r.utenfor.length, 1);
});
test('ACB: skår 0 i skalaen regnes som vurdert og bidrar ikke', () => {
  const r = vurderAntikolinerg(skropelig(), [lm('B01AF02')], acb);
  assert.equal(r.sum, 0); assert.equal(r.utenfor.length, 0); assert.equal(r.funn.length, 0);
});
test('ACB: samme ATC-kode ført to ganger telles én gang', () => {
  assert.equal(vurderAntikolinerg(skropelig(), [lm('N02AX02'), lm('N02AX02')], acb).sum, 2);
});

const FALL = [
  ['FALL-benzodiazepiner', 'N05BA04', 'N05BB01x'], ['FALL-z-hypnotika', 'N05CF01', 'N05CH01'],
  ['FALL-antipsykotika', 'N05AH04', 'N05AN01'], ['FALL-opioider', 'R05DA04', 'R05DA09'],
  ['FALL-antidepressiva', 'N06AB04', 'N06DA02'], ['FALL-antiepileptika', 'N03AF01', 'N04BA02'],
  ['FALL-diuretika', 'C09DX01', 'C03XA01'], ['FALL-alfablokker-bt', 'C02CA04', 'C02DB02'],
  ['FALL-alfablokker-prostata', 'G04CA02', 'G04CB01'], ['FALL-sentralt-virkende', 'C02AC05', 'C02AC02'],
  ['FALL-antihistaminer', 'R06AX02', 'R06AE07'], ['FALL-vasodilatorer', 'C01DA14', 'C01AA05'],
  ['FALL-blaere', 'G04BD12', 'G04BE03'],
];
test('hver fallklasse har testtilfelle', () => {
  assert.deepEqual(FALL.map((f) => f[0]).sort(), FALLKLASSER.map((k) => k.id).sort());
});
for (const [id, pos, neg] of FALL) {
  test(`${id}: treffer ${pos}`, () => {
    assert.ok(vurderFallrisiko(skropelig(), [lm(pos)], acb).grupper.some((g) => g.id === id));
  });
  test(`${id}: treffer ikke ${neg}`, () => {
    assert.ok(!vurderFallrisiko(skropelig(), [lm(neg)], acb).grupper.some((g) => g.id === id));
  });
}
test('fall: klonazepam regnes som benzodiazepin, ikke som antiepileptikum', () => {
  const g = vurderFallrisiko(skropelig(), [lm('N03AE01')], acb).grupper.map((x) => x.id);
  assert.deepEqual(g, ['FALL-benzodiazepiner']);
});
test('fall: antikolinerg klasse utløses av skår 3, ikke av skår 2', () => {
  const tre = vurderFallrisiko(skropelig(), [lm('M03BX02')], acb).grupper.map((x) => x.id);
  assert.deepEqual(tre, ['FALL-antikolinerge']);
  assert.equal(vurderFallrisiko(skropelig(), [lm('A07DA03')], acb).grupper.length, 0);
});
test('fall: vanlige representanter treffer fortsatt', () => {
  const g = (atc) => vurderFallrisiko(skropelig(), [lm(atc)], acb).grupper.map((x) => x.id);
  assert.deepEqual(g('C03CA01'), ['FALL-diuretika']); assert.deepEqual(g('N02AA05'), ['FALL-opioider']);
  assert.deepEqual(g('R06AD01'), ['FALL-antihistaminer']); assert.deepEqual(g('C09AA05'), []);
});
test('fall: ingen treff gir ingen funn', () => {
  assert.equal(vurderFallrisiko(skropelig(), [lm('N02BE01'), lm('', { ukjent: true })], acb).funn.length, 0);
});
test('fall: funn viser til STOPPFall', () => {
  const f = vurderFallrisiko(skropelig(), [lm('N05CF01')], acb).funn[0];
  assert.equal(f.id, 'FALL-oversikt'); assert.equal(f.kilde.url, 'https://doi.org/10.1093/ageing/afaa249');
  assert.match(f.begrunnelse, /høy fallrisiko/);
});
