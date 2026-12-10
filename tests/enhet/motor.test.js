import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyser, MODULER, IKKE_SJEKKET_FAST } from '../../app/js/motor.js';
import { pakkUt, byggSok, sok, lagAlternativer, finnVedNavn, normaliser } from '../../app/js/katalog.js';
import { DEMOKASUS } from '../../app/js/demokasus.js';
import { tomPasient } from '../../app/js/skjema.js';
import { lm, skropelig } from './hjelp.js';

const les = (navn) => JSON.parse(fs.readFileSync(new URL(`../../app/data/${navn}`, import.meta.url)));
const kat = les('legemidler.json');
const data = { acb: les('acb.json'), indeks: les('interaksjoner-indeks.json'), tekster: {}, alternativer: lagAlternativer(kat) };

test('tom legemiddelliste gir tydelig varsel og aldri et "alt i orden"', () => {
  const r = analyser(tomPasient(), [], data);
  assert.ok(r.varsler.some((v) => v.includes('Ingen legemidler er lagt inn')));
  assert.ok(r.varsler.some((v) => v.includes('STOPPFrail er ikke vurdert')));
  assert.ok(r.varsler.some((v) => v.includes('eGFR mangler')));
  assert.ok(r.varsler.some((v) => v.includes('Kreatininclearance kan ikke beregnes')));
  assert.equal(r.ikkeSjekket, IKKE_SJEKKET_FAST);
  assert.ok(r.ikkeSjekket.length >= 8);
});
test('fritekstlegemiddel gir varsel og funn "ikke sjekket"', () => {
  const r = analyser(skropelig(), [lm('', { ukjent: true, navn: 'Ukjent urt' })], data);
  assert.ok(r.varsler.some((v) => v.includes('Ukjent urt') && v.includes('IKKE sjekket')));
  assert.ok(r.funn.some((f) => f.niva === 'mangler' && f.tittel.includes('Ukjent urt')));
  assert.equal(r.antall.ukjente, 1);
});
test('legemiddel fra FEST uten ATC-kode behandles som ikke sjekket', () => {
  const r = analyser(skropelig(), [lm('', { navn: 'Nycoplus multi tab' })], data);
  assert.equal(r.antall.ukjente, 1);
  assert.ok(r.varsler.some((v) => v.includes('Nycoplus multi tab')));
});
test('alle funn har regel-ID, modul, nivå, tittel og kilde', () => {
  for (const demo of DEMOKASUS) {
    const liste = demo.legemidler.map((d, i) => {
      const f = d.fritekst ? null : finnVedNavn(kat, d.navn);
      return { ...(f || lm('', { ukjent: true, navn: d.navn })), id: `d${i}`, fast: d.fast, intervall: d.intervall || 'daglig', mengde: d.mengde || '', intervallDetalj: d.intervallDetalj || '', tider: d.tider, dognMg: d.dognMg };
    });
    const r = analyser(demo.pasient, liste, data);
    assert.ok(r.funn.length > 0);
    for (const f of r.funn) {
      assert.ok(f.id && f.tittel && f.kilde && f.kilde.navn, `ufullstendig funn ${f.id}`);
      assert.ok(MODULER.some((m) => m.id === f.modul));
      assert.ok(f.utlosere.length > 0 || f.id === 'DYS-sonde' || f.modul === 'stoppfrail', `uten utløser: ${f.id}`);
    }
    const sum = Object.values(r.perModul).reduce((s, x) => s + x.length, 0);
    assert.equal(sum, r.funn.length);
  }
});
test('demokasus: alle legemidler unntatt uttrykkelig fritekst finnes i FEST', () => {
  for (const demo of DEMOKASUS) for (const d of demo.legemidler) {
    if (!d.fritekst) assert.ok(finnVedNavn(kat, d.navn), `${d.navn} mangler i FEST`);
  }
});
test('demokasus B: forventede nøkkelfunn', () => {
  const demo = DEMOKASUS.find((d) => d.id === 'demo-b');
  const liste = demo.legemidler.map((d, i) => ({ ...finnVedNavn(kat, d.navn), id: `d${i}`, fast: d.fast, intervall: d.intervall || 'daglig', mengde: d.mengde || '', intervallDetalj: d.intervallDetalj || '', tider: d.tider, dognMg: d.dognMg }));
  const r = analyser(demo.pasient, liste, data);
  const id = r.funn.map((f) => f.id);
  // mann 84 år, 58 kg, kreatinin 160: CrCl = 1,23 x 56 x 58 / 160 = 25; eGFR ca. 34
  for (const forventet of ['NYRE-metformin', 'NYRE-sitagliptin', 'NYRE-apiksaban', 'NYRE-apiksaban-dosekriterier', 'NYRE-pregabalin', 'STOPPFrail-H1', 'STOPPFrail-I1', 'STOPPFrail-J2', 'STOPPFrail-F2', 'FALL-oversikt']) {
    assert.ok(id.includes(forventet), `mangler ${forventet}`);
  }
  assert.ok(Math.abs(r.nyre.nyrefunksjon.crcl - 24.97) < 0.1);
  assert.ok(r.dysfagi.aktuell);
  assert.equal(r.funn.find((f) => f.id === 'STOPPFrail-H1').niva, 'vurder');
  assert.equal(r.funn.find((f) => f.id === 'STOPPFrail-I1').niva, 'vurder'); // diabetes krysset av, HbA1c 48
});
test('demokasus C: STOPPFrail ikke vurdert, fritekst og sonde varsles', () => {
  const demo = DEMOKASUS.find((d) => d.id === 'demo-c');
  const liste = demo.legemidler.map((d, i) => {
    const f = d.fritekst ? null : finnVedNavn(kat, d.navn);
    return { ...(f || lm('', { ukjent: true, navn: d.navn })), id: `d${i}`, fast: d.fast, intervall: d.intervall || 'daglig', mengde: d.mengde || '', intervallDetalj: d.intervallDetalj || '', tider: d.tider, dognMg: d.dognMg };
  });
  const r = analyser(demo.pasient, liste, data);
  assert.equal(r.stoppfrail.vurdert, false);
  assert.ok(!r.funn.some((f) => /^STOPPFrail-[A-J]\d/.test(f.id)));
  const id = r.funn.map((f) => f.id);
  assert.ok(id.includes('DYS-sonde') && id.includes('NYRE-nitrofurantoin-mangler'));
  assert.ok(id.some((x) => x.startsWith('INT-ukjent-')));
});

test('katalog: pakkUt gir fullt objekt med SPC-lenke', () => {
  const m = finnVedNavn(kat, 'Marevan tab 2,5 mg');
  assert.equal(m.atc, 'B01AA03'); assert.equal(m.knuses, 'ja'); assert.equal(m.deling, 'delbar_2');
  assert.deepEqual(m.veier, ['Oral bruk']);
  assert.ok(m.spc.startsWith('https://produktinformasjon.legemiddelsok.no/preparatomtaler/'));
});
test('katalog: søk på handelsnavn, virkestoff og ATC, uavhengig av store bokstaver og æøå', () => {
  const si = byggSok(kat);
  const navn = (q) => sok(kat, si, q).map((i) => kat.rader[i][1]);
  assert.ok(navn('marev')[0].startsWith('Marevan'));
  assert.ok(navn('WARFARIN').includes('Marevan tab 2,5 mg'));
  assert.ok(navn('B01AA03').includes('Marevan tab 2,5 mg'));
  assert.ok(navn('selo-zok 50').includes('Selo-Zok depottab 50 mg'));
  assert.deepEqual(navn('x'), []);
  assert.deepEqual(navn('finnesikkeifest'), []);
  assert.equal(normaliser('Blåbær ØL Æ'), 'blabaer ol ae');
});
test('katalog: alternativer lister andre former for samme ATC-kode', () => {
  const alt = lagAlternativer(kat)('N02BE01', 'Tablett');
  assert.ok(alt.includes('Stikkpille') || alt.some((a) => a.startsWith('Mikstur')));
  assert.ok(!alt.includes('Tablett'));
  assert.deepEqual(lagAlternativer(kat)('X99XX99', 'Tablett'), []);
});
