import test from 'node:test';
import assert from 'node:assert/strict';
import { ckdEpi2009, cockcroftGault, nyrefunksjon } from '../../app/js/kjerne/beregn.js';

const naer = (a, b, tol = 0.6) => assert.ok(Math.abs(a - b) <= tol, `${a} er ikke nær ${b}`);

test('CKD-EPI 2009: kvinne 86 år, kreatinin 110 gir ca. 39', () => {
  // 141 x 1,018 x (1,2443/0,7)^-1,209 x 0,993^86 = 39,1 (regnet for hånd)
  naer(ckdEpi2009(110, 86, 'kvinne'), 39.1);
});
test('CKD-EPI 2009: mann 70 år, kreatinin 80 gir ca. 86', () => {
  // 141 x (0,905/0,9)^-1,209 x 0,993^70 = 85,7
  naer(ckdEpi2009(80, 70, 'mann'), 85.7);
});
test('CKD-EPI 2009: lav kreatinin bruker alfa-eksponenten', () => {
  // kvinne 50 år, kreatinin 53 (0,6 mg/dl): 141 x 1,018 x (0,6/0,7)^-0,329 x 0,993^50 = 106,2
  naer(ckdEpi2009(53, 50, 'kvinne'), 106.2, 0.8);
});
test('CKD-EPI 2009: manglende eller ugyldige verdier gir null', () => {
  assert.equal(ckdEpi2009(null, 80, 'mann'), null);
  assert.equal(ckdEpi2009(100, null, 'mann'), null);
  assert.equal(ckdEpi2009(100, 80, null), null);
  assert.equal(ckdEpi2009(0, 80, 'mann'), null);
  assert.equal(ckdEpi2009(NaN, 80, 'mann'), null);
});
test('Cockcroft-Gault: kvinne 86 år, 52 kg, kreatinin 110 gir ca. 26,7', () => {
  // 1,23 x 54 x 52 / 110 x 0,85 = 26,69
  naer(cockcroftGault(110, 86, 52, 'kvinne'), 26.69, 0.05);
});
test('Cockcroft-Gault: mann uten kjønnsfaktor', () => {
  naer(cockcroftGault(100, 80, 70, 'mann'), 51.66, 0.05);
});
test('Cockcroft-Gault: mangler vekt gir null', () => {
  assert.equal(cockcroftGault(100, 80, null, 'mann'), null);
  assert.equal(cockcroftGault(100, 80, 0, 'mann'), null);
});
test('nyrefunksjon: oppgitt eGFR foretrekkes foran beregnet', () => {
  const nf = nyrefunksjon({ alder: 86, kjonn: 'kvinne', kreatinin: 110, egfrLab: 55, vekt: 52 });
  assert.equal(nf.egfr, 55); assert.equal(nf.egfrKilde, 'oppgitt');
  naer(nf.egfrBeregnet, 39.1); naer(nf.crcl, 26.69, 0.05);
});
test('nyrefunksjon: lister hva som mangler', () => {
  const nf = nyrefunksjon({ alder: 86, kjonn: null, kreatinin: null, egfrLab: null, vekt: null });
  assert.equal(nf.egfr, null); assert.equal(nf.crcl, null);
  assert.deepEqual(nf.manglerEgfr, ['serumkreatinin eller eGFR', 'kjønn']);
  assert.deepEqual(nf.manglerCrcl, ['serumkreatinin', 'vekt', 'kjønn']);
});
