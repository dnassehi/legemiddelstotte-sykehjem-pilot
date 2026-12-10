import test from 'node:test';
import assert from 'node:assert/strict';
import { vurderStoppfrail, REGLER, IKKE_AUTOMATISKE, INNGANGSKRITERIER } from '../../app/js/regler/stoppfrail.js';
import { lm, skropelig, ider, finn } from './hjelp.js';

const kjor = (p, liste) => vurderStoppfrail(p, liste);
const niva = (p, liste, id) => { const f = finn(kjor(p, liste).funn, id); return f ? f.niva : null; };
const inj = { veier: ['Intramuskulær bruk'], form: 'Injeksjonsvæske, oppløsning' };

// [regel-ID, positiv: [pasientendring, legemidler, forventet nivå], negative: [[pasientendring, legemidler], ...]]
const TILFELLER = [
  ['STOPPFrail-B1', [{}, [lm('C10AA01')], 'vurder'], [[{}, [lm('C10AX06')]], [{}, [lm('C09AA05')]]]],
  ['STOPPFrail-B2', [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C09AA05')], 'vurder'], [[{ klinisk: { sbtUnder130: 'nei' } }, [lm('C09AA05')]], [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C10AA01')]], [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C02KX01')]], [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C03XA01')]], [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C08CA06')]], [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C02AC02')]], [{ klinisk: { sbtUnder130: 'ja' } }, [lm('C09XX01')]]]],
  ['STOPPFrail-B3', [{ klinisk: { anginaSiste12mnd: 'nei' } }, [lm('C01DA14')], 'betinget'], [[{ klinisk: { anginaSiste12mnd: 'ja' } }, [lm('C01DA14')]], [{ klinisk: { anginaSiste12mnd: 'nei' }, diagnoser: { koronarsykdom: true } }, [lm('C01DA14')]], [{ klinisk: { anginaSiste12mnd: 'nei' } }, [lm('C01AA05')]]]],
  ['STOPPFrail-C1', [{}, [lm('B01AC04')], 'betinget'], [[{ diagnoser: { hjerneslagTia: true } }, [lm('B01AC04')]], [{ diagnoser: { koronarsykdom: true } }, [lm('B01AC06')]], [{}, [lm('B01AC11')]], [{}, [lm('B01AF02')]]]],
  ['STOPPFrail-C2', [{ diagnoser: { atrieflimmer: true } }, [lm('B01AC30')], 'betinget'], [[{}, [lm('B01AC06')]], [{ diagnoser: { atrieflimmer: true } }, [lm('B01AC04')]]]],
  ['STOPPFrail-D1', [{ diagnoser: { demens: 'mild' } }, [lm('N05AD01')], 'betinget'], [[{ diagnoser: { demens: 'nei' } }, [lm('N05AD01')]], [{ diagnoser: { demens: 'kognitiv_svikt' } }, [lm('N05AD01')]], [{ diagnoser: { demens: 'mild' } }, [lm('N05AN01')]], [{ diagnoser: { demens: 'mild' }, klinisk: { apsdNaa: 'ja' } }, [lm('N05AD01')]]]],
  ['STOPPFrail-D2', [{ diagnoser: { demens: 'moderat_alvorlig' } }, [lm('N06DX01')], 'betinget'], [[{ diagnoser: { demens: 'mild' } }, [lm('N06DX01')]], [{ diagnoser: { demens: 'moderat_alvorlig' } }, [lm('N06DA02')]]]],
  ['STOPPFrail-E1', [{}, [lm('A02BC02')], 'betinget'], [[{}, [lm('A02BA03')]]]],
  ['STOPPFrail-E2', [{}, [lm('A02BA03')], 'betinget'], [[{}, [lm('A02BC02')]]]],
  ['STOPPFrail-F1', [{}, [lm('R03DA04')], 'vurder'], [[{}, [lm('R03DC03')]], [{}, [lm('R03BB04')]]]],
  ['STOPPFrail-F2', [{}, [lm('R03DC03')], 'betinget'], [[{ diagnoser: { astma: true } }, [lm('R03DC03')]], [{}, [lm('R03DA04')]]]],
  ['STOPPFrail-G1', [{}, [lm('A12AA04')], 'betinget'], [[{}, [lm('A11CC05')]], [{}, [lm('A12BA01')]]]],
  ['STOPPFrail-G2', [{}, [lm('A11CC05')], 'vurder'], [[{}, [lm('A11CC03')]], [{}, [lm('A12AA04')]]]],
  ['STOPPFrail-G3', [{ diagnoser: { osteoporose: true } }, [lm('M05BA04')], 'vurder'], [[{ diagnoser: { osteoporose: true } }, [lm('G03XC01')]], [{ diagnoser: { osteoporose: true } }, [lm('M05BC01')]]]],
  ['STOPPFrail-G4', [{}, [lm('M01AE01')], 'betinget'], [[{}, [lm('M01AE01', { veier: ['Bruk på hud'] })]], [{}, [lm('M01AX05')]], [{}, [lm('N02BE01')]]]],
  ['STOPPFrail-G5', [{}, [lm('H02AB06')], 'betinget'], [[{}, [lm('H02AB04', inj)]], [{}, [lm('A07EA06')]]]],
  ['STOPPFrail-H1', [{ kjonn: 'mann', klinisk: { kateter: 'ja' } }, [lm('G04CA02')], 'vurder'], [[{ kjonn: 'kvinne', klinisk: { kateter: 'ja' } }, [lm('G04CA02')]], [{ kjonn: 'mann', klinisk: { kateter: 'nei' } }, [lm('G04CB01')]], [{ kjonn: 'mann', klinisk: { kateter: 'ja' } }, [lm('G04BD08')]], [{ kjonn: 'mann', klinisk: { kateter: 'ja' } }, [lm('C02CA06')]]]],
  ['STOPPFrail-H2', [{ klinisk: { vedvarendeInkontinens: 'ja' } }, [lm('G04BD12')], 'vurder'], [[{ klinisk: { vedvarendeInkontinens: 'nei' } }, [lm('G04BD08')]], [{ klinisk: { vedvarendeInkontinens: 'ja' } }, [lm('G04CA02')]], [{ klinisk: { vedvarendeInkontinens: 'ja' } }, [lm('G04BE03')]]]],
  ['STOPPFrail-I1', [{ hba1c: 48, diagnoser: { diabetes: true } }, [lm('A10BA02')], 'vurder'], [[{ hba1c: 48, diagnoser: { diabetes: true } }, [lm('C10AA01')]]]],
  ['STOPPFrail-J1', [{}, [lm('A11AA03')], 'betinget'], [[{}, [lm('A11CC05')]], [{}, [lm('B03BB01')]]]],
  ['STOPPFrail-J2', [{}, [lm('B03BB01')], 'betinget'], [[{}, [lm('B03BB01'), lm('L04AX03')]], [{}, [lm('B03BB01'), lm('L01BA01')]], [{}, [lm('B03BA01')]]]],
];

test('hver STOPPFrail-regel har testtilfeller', () => {
  assert.deepEqual(TILFELLER.map((t) => t[0]).sort(), REGLER.map((r) => r.id).sort());
});

for (const [id, [pe, pl, forventet], negative] of TILFELLER) {
  test(`${id}: utløses (${forventet})`, () => {
    assert.equal(niva(skropelig(pe), pl, id), forventet);
  });
  negative.forEach(([ne, nl], i) => {
    test(`${id}: utløses ikke, tilfelle ${i + 1}`, () => {
      assert.equal(niva(skropelig(ne), nl, id), null);
    });
  });
}

test('B2: blodtrykk ikke oppgitt gir betinget, og annen indikasjon nevnes', () => {
  const f = finn(kjor(skropelig({ diagnoser: { hjertesvikt: true } }), [lm('C03CA01')]).funn, 'STOPPFrail-B2');
  assert.equal(f.niva, 'betinget');
  assert.match(f.tekst, /hjertesvikt/);
});
test('B3: angina ikke oppgitt gir betinget', () => {
  assert.equal(niva(skropelig(), [lm('C01DA14')], 'STOPPFrail-B3'), 'betinget');
});
test('H1: kateter ikke oppgitt gir betinget', () => {
  assert.equal(niva(skropelig({ kjonn: 'mann' }), [lm('G04CA02')], 'STOPPFrail-H1'), 'betinget');
});
test('I1: HbA1c ikke oppgitt eller 58 og høyere gir betinget', () => {
  const d = { diagnoser: { diabetes: true } };
  assert.equal(niva(skropelig(d), [lm('A10BA02')], 'STOPPFrail-I1'), 'betinget');
  assert.equal(niva(skropelig({ ...d, hba1c: 58 }), [lm('A10BA02')], 'STOPPFrail-I1'), 'betinget');
  assert.equal(niva(skropelig({ ...d, hba1c: 57 }), [lm('A10BA02')], 'STOPPFrail-I1'), 'vurder');
});
test('I1: uten diabetesdiagnose gir aldri oppfylt, selv ved lav HbA1c', () => {
  const f = finn(kjor(skropelig({ hba1c: 38, diagnoser: { hjertesvikt: true } }), [lm('A10BK01')]).funn, 'STOPPFrail-I1');
  assert.equal(f.niva, 'betinget'); assert.match(f.tekst, /annen indikasjon/);
});
test('G3: uten osteoporosediagnose gir betinget med forbehold om annen indikasjon', () => {
  const f = finn(kjor(skropelig(), [lm('M05BX04')]).funn, 'STOPPFrail-G3');
  assert.equal(f.niva, 'betinget'); assert.match(f.tekst, /skjelettmetastaser/);
});
test('G3: romosozumab er med som merket utvidelse', () => {
  assert.equal(niva(skropelig({ diagnoser: { osteoporose: true } }), [lm('M05BX06')], 'STOPPFrail-G3'), 'vurder');
});
test('G2: bare kalsiumkombinasjon (A12AX) gir betinget, ren vitamin D gir oppfylt', () => {
  assert.equal(niva(skropelig(), [lm('A12AX')], 'STOPPFrail-G2'), 'betinget');
  assert.equal(niva(skropelig(), [lm('A12AX'), lm('A11CC05')], 'STOPPFrail-G2'), 'vurder');
});
test('G5: merknad om substitusjonsbehandling', () => {
  assert.match(finn(kjor(skropelig(), [lm('H02AB09')]).funn, 'STOPPFrail-G5').tekst, /binyrebarksvikt/);
});
test('D1: merknad om annen indikasjon', () => {
  assert.match(finn(kjor(skropelig({ diagnoser: { demens: 'mild' } }), [lm('N05AB04')]).funn, 'STOPPFrail-D1').tekst, /annen indikasjon/);
});
test('H1: doksazosin og H2: vibegron og tamsulosin med solifenacin', () => {
  assert.equal(niva(skropelig({ kjonn: 'mann', klinisk: { kateter: 'ja' } }), [lm('C02CA04')], 'STOPPFrail-H1'), 'vurder');
  assert.equal(niva(skropelig({ klinisk: { vedvarendeInkontinens: 'ja' } }), [lm('G04BD15')], 'STOPPFrail-H2'), 'vurder');
  assert.equal(niva(skropelig({ klinisk: { vedvarendeInkontinens: 'ja' } }), [lm('G04CA53')], 'STOPPFrail-H2'), 'vurder');
});
test('B1: PCSK9-hemmere er ikke med', () => {
  assert.equal(niva(skropelig(), [lm('C10AX13')], 'STOPPFrail-B1'), null);
});
test('inngang: aldersgrensen omtales som pilotens egen', () => {
  assert.match(kjor(skropelig({ alder: 60 }), []).funn[0].begrunnelse, /pilotens egen avgrensning/);
});
test('kalsium med vitamin D utløser både G1 og G2', () => {
  const i = ider(kjor(skropelig(), [lm('A12AX')]).funn);
  assert.ok(i.includes('STOPPFrail-G1') && i.includes('STOPPFrail-G2'));
});
test('inngang: under 65 år gir ingen STOPPFrail-vurdering', () => {
  const r = kjor(skropelig({ alder: 64 }), [lm('C10AA01')]);
  assert.equal(r.vurdert, false);
  assert.deepEqual(ider(r.funn), ['STOPPFrail-inngang']);
  assert.equal(r.funn[0].niva, 'mangler');
});
test('inngang: alder ikke oppgitt gir ingen vurdering', () => {
  assert.equal(kjor(skropelig({ alder: null }), [lm('C10AA01')]).vurdert, false);
});
for (const k of INNGANGSKRITERIER) {
  test(`inngang: mangler kriteriet ${k.id} gir ingen vurdering`, () => {
    const r = kjor(skropelig({ inngang: { [k.id]: false } }), [lm('C10AA01')]);
    assert.equal(r.vurdert, false);
    assert.deepEqual(ider(r.funn), ['STOPPFrail-inngang']);
  });
}
test('inngang oppfylt uten treff gir tom funnliste, og vurdert er sann', () => {
  const r = kjor(skropelig(), [lm('N02BE01')]);
  assert.equal(r.vurdert, true); assert.equal(r.funn.length, 0);
});
test('fritekstlegemiddel utløser ingen regel', () => {
  assert.equal(kjor(skropelig(), [lm('', { ukjent: true })]).funn.length, 0);
});
test('funn har regel-ID, utløsere, begrunnelse og kilde med lenke', () => {
  const alle = kjor(skropelig({ klinisk: { sbtUnder130: 'ja' } }), [lm('C10AA01'), lm('C09AA05')]).funn;
  assert.equal(alle.length, 2);
  for (const f of alle) {
    assert.ok(f.id.startsWith('STOPPFrail-'));
    assert.ok(f.utlosere.length > 0 && f.begrunnelse && f.tekst);
    assert.equal(f.kilde.url, 'https://doi.org/10.1093/ageing/afaa159');
  }
});
test('25 kriterier er dekket: 21 automatiske og 4 manuelle', () => {
  assert.equal(REGLER.length, 21); assert.equal(IKKE_AUTOMATISKE.length, 4);
});

test('G4 og G5: ved behov gir betinget funn med egen utløser', () => {
  for (const [id, atc] of [['STOPPFrail-G4', 'M01AE01'], ['STOPPFrail-G5', 'H02AB06']]) {
    const f = finn(kjor(skropelig(), [lm(atc, { fast: false, navn: 'Behovsmiddel' })]).funn, id);
    assert.ok(f, id);
    assert.equal(f.niva, 'betinget');
    assert.ok(f.utlosere.some((u) => /Ført som ved behov: Behovsmiddel/.test(u)));
    assert.ok(!f.utlosere.some((u) => /ført som fast/.test(u)));
  }
});

test('G5: munnsmeltende film med vei "Bruk i munnhulen" regnes som peroral', () => {
  const film = { form: 'Munnsmeltende film', veier: ['Bruk i munnhulen'] };
  assert.ok(finn(kjor(skropelig(), [lm('H02AB02', film)]).funn, 'STOPPFrail-G5'));
  // Lokal behandling i munnhulen (for eksempel munnpasta) regnes ikke som peroral.
  assert.ok(!finn(kjor(skropelig(), [lm('H02AB02', { form: 'Munnpasta', veier: ['Bruk i munnhulen'] })]).funn, 'STOPPFrail-G5'));
});
