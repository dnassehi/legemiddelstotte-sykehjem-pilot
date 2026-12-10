import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { finnInteraksjoner, vurderInteraksjoner, ikkeVurderteForInteraksjon, bolkerFor } from '../../app/js/regler/interaksjoner.js';
import { lm, ider } from './hjelp.js';

const INDEKS = {
  ikkeVurdert: [['N05CM11', 'Bromider'], ['C', 'Hjerte og kretsløp']],
  rader: [
    [0, '1', ['B01AA03'], ['M01A'], 'Warfarin', 'NSAID'],
    [1, '2', ['N06AB'], ['M01AE01', 'M01AB05'], 'SSRI', 'Ibuprofen, diklofenak'],
    [2, '3', ['A02BC'], ['B01AC04'], 'PPI', 'Klopidogrel'],
    [3, '2', ['N02A'], ['N02A', 'N05BA'], 'Opioider', 'Opioider og benzodiazepiner'],
  ],
};
const TEKST = {
  0: { festId: 'ID_AAAAAAAA-1', relevansTekst: 'Bør unngås', konsekvens: 'Økt blødningsrisiko.', handtering: 'Unngå.', situasjon: '', kildegrunnlag: 'Interaksjonsstudier' },
  1: { festId: 'ID_BBBBBBBB-1', relevansTekst: 'Forholdsregler bør tas', konsekvens: 'K', handtering: 'H', situasjon: 'S', kildegrunnlag: '' },
  2: { festId: 'ID_CCCCCCCC-1', relevansTekst: 'Ingen tiltak nødvendig', konsekvens: 'K', handtering: '', situasjon: '', kildegrunnlag: '' },
};

test('treff på eksakt ATC og på gruppe med kortere ATC-prefiks', () => {
  const t = finnInteraksjoner([lm('B01AA03'), lm('M01AE01')], INDEKS);
  assert.deepEqual(t.map((x) => x.nr), [0]);
});
test('rekkefølgen på legemidlene spiller ingen rolle', () => {
  assert.equal(finnInteraksjoner([lm('M01AE01'), lm('B01AA03')], INDEKS).length, 1);
});
test('ingen treff når bare den ene gruppen er til stede', () => {
  assert.equal(finnInteraksjoner([lm('B01AA03'), lm('N02BE01')], INDEKS).length, 0);
});
test('et legemiddel interagerer ikke med seg selv eller med samme ATC-kode', () => {
  assert.equal(finnInteraksjoner([lm('N02AA05')], INDEKS).length, 0);
  assert.equal(finnInteraksjoner([lm('N02AA05'), lm('N02AA05')], INDEKS).length, 0);
});
test('to ulike legemidler i samme gruppe gir ett treff, ikke to', () => {
  assert.equal(finnInteraksjoner([lm('N02AA05'), lm('N02AA01')], INDEKS).length, 1);
});
test('flere interaksjoner for samme liste', () => {
  const t = finnInteraksjoner([lm('B01AA03'), lm('M01AE01'), lm('N06AB04')], INDEKS);
  assert.deepEqual(t.map((x) => x.nr).sort(), [0, 1]);
});
test('fritekstlegemiddel gir aldri interaksjonstreff, men gir synlig "ikke sjekket"', () => {
  const liste = [lm('B01AA03'), lm('', { ukjent: true, navn: 'Johannesurt' })];
  assert.equal(finnInteraksjoner(liste, INDEKS).length, 0);
  const r = vurderInteraksjoner(liste, INDEKS, TEKST);
  const f = r.funn.find((x) => x.id.startsWith('INT-ukjent-'));
  assert.equal(f.niva, 'mangler'); assert.match(f.tittel, /Johannesurt/);
});
test('relevans 1, 2 og 3 gir nivå hoy, vurder og info, og FEST-teksten gjengis uendret', () => {
  const r = vurderInteraksjoner([lm('B01AA03'), lm('M01AE01'), lm('N06AB04'), lm('A02BC02'), lm('B01AC04')], INDEKS, TEKST);
  const niva = Object.fromEntries(r.funn.map((f) => [f.id, f.niva]));
  assert.equal(niva['INT-AAAAAAAA'], 'hoy'); assert.equal(niva['INT-BBBBBBBB'], 'vurder'); assert.equal(niva['INT-CCCCCCCC'], 'info');
  const f = r.funn.find((x) => x.id === 'INT-AAAAAAAA');
  assert.match(f.tekst, /Klinisk konsekvens: Økt blødningsrisiko\./); assert.match(f.tekst, /Håndtering: Unngå\./);
  assert.match(f.begrunnelse, /ID_AAAAAAAA-1/);
});
test('manglende tekst gir synlig funn, ikke stillhet', () => {
  const r = vurderInteraksjoner([lm('B01AA03'), lm('M01AE01')], INDEKS, {});
  assert.deepEqual(ider(r.funn), ['INT-0-mangler']); assert.equal(r.funn[0].niva, 'mangler');
});
test('InteraksjonIkkeVurdert: eksakt ATC-kode treffer, undergrupper treffer ikke', () => {
  assert.equal(ikkeVurderteForInteraksjon([lm('N05CM11')], INDEKS).length, 1);
  assert.equal(ikkeVurderteForInteraksjon([lm('C07AB02')], INDEKS).length, 0);
  const r = vurderInteraksjoner([lm('N05CM11')], INDEKS, {});
  assert.deepEqual(ider(r.funn), ['INT-ikke-vurdert-N05CM11']);
});
test('bolkerFor gir riktige filnumre', () => {
  assert.deepEqual(bolkerFor([0, 399, 400, 1250], 400), [0, 1, 3]);
  assert.deepEqual(bolkerFor([], 400), []);
});

// Mot ekte FEST-data (krever at tools/fest_import.py er kjørt)
const dataSti = new URL('../../app/data/', import.meta.url);
const harData = fs.existsSync(new URL('interaksjoner-indeks.json', dataSti));
test('ekte FEST: warfarin og ibuprofen gir interaksjon med tekst i riktig bolk', { skip: !harData }, () => {
  const indeks = JSON.parse(fs.readFileSync(new URL('interaksjoner-indeks.json', dataSti)));
  const meta = JSON.parse(fs.readFileSync(new URL('fest-meta.json', dataSti)));
  const t = finnInteraksjoner([lm('B01AA03'), lm('M01AE01')], indeks);
  assert.ok(t.length >= 1);
  for (const x of t) {
    const bolk = JSON.parse(fs.readFileSync(new URL(`interaksjoner-tekst-${String(Math.floor(x.nr / meta.bolkstorrelse)).padStart(2, '0')}.json`, dataSti)));
    const post = bolk[x.nr % meta.bolkstorrelse];
    assert.ok(post.festId.startsWith('ID_')); assert.ok(post.konsekvens.length > 0);
  }
});
test('ekte FEST: paracetamol og kolekalsiferol gir ingen interaksjon', { skip: !harData }, () => {
  const indeks = JSON.parse(fs.readFileSync(new URL('interaksjoner-indeks.json', dataSti)));
  assert.equal(finnInteraksjoner([lm('N02BE01'), lm('A11CC05')], indeks).length, 0);
});
