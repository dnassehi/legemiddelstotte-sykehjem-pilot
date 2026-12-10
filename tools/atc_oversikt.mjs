// Lister hvilke ATC-koder og virkestoffnavn i FEST hver regel faktisk treffer.
// Brukes ved manuell kontroll av ATC-koblingene. Kjør: node tools/atc_oversikt.mjs
import fs from 'node:fs';
import { REGLER } from '../app/js/regler/stoppfrail.js';
import { NYREREGLER } from '../app/js/regler/nyre.js';
import { FALLKLASSER } from '../app/js/regler/fallrisiko.js';

const kat = JSON.parse(fs.readFileSync(new URL('../app/data/legemidler.json', import.meta.url)));
const atc = new Map();
for (const r of kat.rader) if (r[3] && !atc.has(r[3])) atc.set(r[3], r[4]);
const treff = (prefikser, unntak = []) => [...atc.entries()]
  .filter(([k]) => prefikser.some((p) => k.startsWith(p)) && !unntak.some((u) => k.startsWith(u)))
  .sort().map(([k, n]) => `${k} ${n}`);

const linjer = [];
const skriv = (tittel, prefikser, unntak) => {
  linjer.push(`\n## ${tittel}`, `Prefikser: ${prefikser.join(', ')}${unntak && unntak.length ? ` (unntak: ${unntak.join(', ')})` : ''}`);
  const t = treff(prefikser, unntak);
  linjer.push(t.length ? t.map((x) => `- ${x}`).join('\n') : '- (ingen legemidler i FEST)');
};
for (const r of REGLER) skriv(`${r.id} ${r.tittel}`, r.atc, r.atcUnntak);
for (const r of NYREREGLER) skriv(`${r.id} ${r.virkestoff}`, r.atc);
for (const k of FALLKLASSER) skriv(`${k.id} ${k.navn}`, k.atc, k.unntak);
console.log(linjer.join('\n'));
