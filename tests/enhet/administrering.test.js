import test from 'node:test';
import assert from 'node:assert/strict';
import { vurderTidspunkter, bundneForholdsregler } from '../../app/js/regler/tidspunkt.js';
import { vurderDysfagi } from '../../app/js/regler/dysfagi.js';
import { lm, skropelig, finn, ider } from './hjelp.js';

const p = () => skropelig();

test('tidspunkt: teller runder og lister legemidler per tidspunkt', () => {
  const r = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1', kveld: '1' } }), lm('B', { tider: { morgen: '2' } }), lm('C', { tider: { morgen: '1' } })]);
  assert.equal(r.antallRunder, 2);
  assert.equal(r.oversikt.find((o) => o.id === 'morgen').legemidler.length, 3);
  assert.match(finn(r.funn, 'TID-oversikt').tittel, /2 tidspunkter/);
});
test('tidspunkt: behovslegemidler holdes utenfor rundene', () => {
  const r = vurderTidspunkter(p(), [lm('A', { fast: false, navn: 'Behov', tider: { morgen: '1' } })]);
  assert.equal(r.antallRunder, 0); assert.deepEqual(r.vedBehov, ['Behov']);
});
test('tidspunkt: fast legemiddel uten tidspunkt gir synlig merknad', () => {
  const r = vurderTidspunkter(p(), [lm('A', { tider: {} })]);
  assert.ok(r.funn.some((f) => f.id.startsWith('TID-mangler-') && f.niva === 'mangler'));
});
test('tidspunkt: sengetid i FEST, ført om morgenen, gir merknad', () => {
  const l = lm('A', { forholdsregler: ['Tas ved sengetid'], tider: { morgen: '1' } });
  assert.ok(vurderTidspunkter(p(), [l]).funn.some((f) => f.id === `TID-sengetid-${l.id}`));
});
test('tidspunkt: sengetid i FEST, ført på kveld eller natt, gir ingen merknad', () => {
  for (const tid of ['kveld', 'natt']) {
    const l = lm('A', { forholdsregler: ['Tas ved sengetid'], tider: { [tid]: '1' } });
    assert.ok(!vurderTidspunkter(p(), [l]).funn.some((f) => f.id.startsWith('TID-sengetid-')));
  }
});
test('tidspunkt: "før frokost og andre medisiner" sammen med andre gir merknad', () => {
  const a = lm('M05BA04', { forholdsregler: ['Tas minst 30 min før frokost, andre medisiner og annen drikke'], tider: { morgen: '1' } });
  const r = vurderTidspunkter(p(), [a, lm('B', { tider: { morgen: '1' } })]);
  assert.ok(finn(r.funn, `TID-adskilt-${a.id}-morgen`));
});
test('tidspunkt: samme legemiddel alene på tidspunktet gir ingen adskilt-merknad', () => {
  const a = lm('M05BA04', { forholdsregler: ['Tas minst 30 min før frokost, andre medisiner og annen drikke'], tider: { morgen: '1' } });
  const r = vurderTidspunkter(p(), [a, lm('B', { tider: { kveld: '1' } })]);
  assert.ok(!r.funn.some((f) => f.id.startsWith('TID-adskilt-')));
});
test('tidspunkt: ett enkeltlegemiddel på eget tidspunkt gir betinget merknad om samling', () => {
  const r = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1' } }), lm('B', { tider: { morgen: '1' } }), lm('C', { tider: { morgen: '1' } }), lm('D', { tider: { formiddag: '1' } })]);
  const f = finn(r.funn, 'TID-samling-formiddag');
  assert.equal(f.niva, 'betinget'); assert.match(f.tekst, /ingen doseendring/);
  assert.equal(finn(r.funn, 'TID-samling-morgen'), undefined);
});
test('tidspunkt: ingen samlingsmerknad når legemidlet har tidsbundet forholdsregel i FEST', () => {
  const r = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1' } }), lm('B', { tider: { morgen: '1' } }), lm('C', { tider: { morgen: '1' } }), lm('D', { tider: { kveld: '1' }, forholdsregler: ['Tas til måltid'] })]);
  assert.equal(finn(r.funn, 'TID-samling-kveld'), undefined);
});
test('tidspunkt: ingen samlingsmerknad når legemidlet gis flere ganger daglig', () => {
  const r = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1', kveld: '1' } }), lm('B', { tider: { morgen: '1' } }), lm('C', { tider: { morgen: '1' } })]);
  assert.equal(finn(r.funn, 'TID-samling-kveld'), undefined);
});
test('tidspunkt: ingen samlingsmerknad for fritekstlegemiddel eller når det bare finnes én runde', () => {
  const r1 = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1' } }), lm('B', { tider: { morgen: '1' } }), lm('C', { tider: { morgen: '1' } }), lm('', { ukjent: true, tider: { kveld: '1' } })]);
  assert.equal(finn(r1.funn, 'TID-samling-kveld'), undefined);
  const r2 = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1' } })]);
  assert.ok(!r2.funn.some((f) => f.id.startsWith('TID-samling-')));
});
test('tidspunkt: ingen funn foreslår doseendring', () => {
  const r = vurderTidspunkter(p(), [lm('A', { tider: { morgen: '1' } }), lm('B', { tider: { natt: '1' } })]);
  for (const f of r.funn) assert.doesNotMatch(f.tekst, /øk dosen|reduser dosen|halver/i);
});
test('bundneForholdsregler kjenner igjen måltid, faste og sengetid', () => {
  assert.equal(bundneForholdsregler({ forholdsregler: ['Tas til måltid', 'Svelges hel', 'Tas fastende', 'Bør tas ved sengetid'] }).length, 3);
  assert.equal(bundneForholdsregler({ forholdsregler: ['Svelges hel', 'Tas til samme tid hver dag'] }).length, 0);
});

const dys = (endring = {}) => skropelig({ dysfagi: true, ...endring });
const nivaDys = (l, pas = dys()) => finn(vurderDysfagi(pas, [l]).funn, `DYS-${l.id}`);

test('dysfagi: ikke aktuell når verken svelgevansker eller sonde er krysset av', () => {
  const r = vurderDysfagi(skropelig(), [lm('A', { knuses: 'nei' })]);
  assert.equal(r.aktuell, false); assert.equal(r.funn.length, 0);
});
test('dysfagi: FEST "kan ikke knuses" gir "bør vurderes" med lenke til Knuse-/delelisten', () => {
  const f = nivaDys(lm('A', { knuses: 'nei' }));
  assert.equal(f.niva, 'vurder'); assert.ok(f.lenker.some((l) => l.url.includes('ehandboken.ous-hf.no')));
});
test('dysfagi: depotform gir "bør vurderes" selv om knusing er ukjent', () => {
  assert.equal(nivaDys(lm('A', { form: 'Depottablett', knuses: null })).niva, 'vurder');
  assert.equal(nivaDys(lm('A', { form: 'Enterotablett', knuses: 'ukjent' })).niva, 'vurder');
});
test('dysfagi: forholdsregel "Svelges hel" gir "bør vurderes"', () => {
  assert.equal(nivaDys(lm('A', { knuses: 'ukjent', forholdsregler: ['Svelges hel'] })).niva, 'vurder');
});
test('dysfagi: FEST "kan knuses" gir opplysning', () => {
  assert.equal(nivaDys(lm('A', { knuses: 'ja' })).niva, 'info');
});
test('dysfagi: ukjent, manglende eller motstridende opplysning gir "ikke vurdert"', () => {
  for (const v of ['ukjent', null, 'motstridende']) assert.equal(nivaDys(lm('A', { knuses: v })).niva, 'mangler');
});
test('dysfagi: mikstur og brusetablett gir opplysning, ikke "mangler knusing"', () => {
  assert.equal(nivaDys(lm('A', { form: 'Mikstur, oppløsning' })).niva, 'info');
  assert.equal(nivaDys(lm('A', { form: 'Brusetablett' })).niva, 'info');
});
test('dysfagi: depot- og enteroformer som ikke er tablett eller kapsel gir også "bør vurderes"', () => {
  assert.equal(nivaDys(lm('A', { form: 'Depotgranulat' })).niva, 'vurder');
  assert.equal(nivaDys(lm('A', { form: 'Enterogranulat' })).niva, 'vurder');
  assert.equal(nivaDys(lm('A', { form: 'Granulat', forholdsregler: ['Må ikke knuses eller tygges'] })).niva, 'vurder');
  assert.equal(nivaDys(lm('A', { form: 'Brusetablett', knuses: 'nei' })).niva, 'vurder');
});
test('dysfagi: ikke-orale legemidler vurderes ikke', () => {
  const r = vurderDysfagi(dys(), [lm('A', { navn: 'Plaster', veier: ['Transdermal bruk'], form: 'Depotplaster' })]);
  assert.deepEqual(r.ikkeOrale, ['Plaster']); assert.equal(r.funn.length, 0);
});
test('dysfagi: andre legemiddelformer fra FEST listes med forbehold', () => {
  const l = lm('N02BE01', { knuses: 'ukjent' });
  const f = finn(vurderDysfagi(dys(), [l], () => ['Mikstur, oppløsning', 'Stikkpille']).funn, `DYS-${l.id}`);
  assert.ok(f.utlosere.some((u) => u.includes('Mikstur, oppløsning; Stikkpille')));
  assert.match(f.tekst, /krever vurdering av lege/);
});
test('dysfagi: sonde gir alltid synlig "ikke vurdert"', () => {
  const r = vurderDysfagi(skropelig({ sonde: true }), [lm('A', { knuses: 'ja' })]);
  assert.equal(finn(r.funn, 'DYS-sonde').niva, 'mangler');
});
test('dysfagi: fritekstlegemiddel gir ingen dysfagifunn', () => {
  assert.deepEqual(ider(vurderDysfagi(dys(), [lm('', { ukjent: true })]).funn), []);
});
