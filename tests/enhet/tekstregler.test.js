// Kontrollerer faste krav til tekst og sikkerhet i kildekoden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rot = new URL('../../', import.meta.url).pathname;
function filer(mappe, endelser, ut = []) {
  for (const f of fs.readdirSync(mappe, { withFileTypes: true })) {
    const sti = path.join(mappe, f.name);
    if (f.isDirectory()) { if (!['node_modules', '.git', 'raw', 'data'].includes(f.name)) filer(sti, endelser, ut); }
    else if (endelser.some((e) => f.name.endsWith(e))) ut.push(sti);
  }
  return ut;
}
const egne = [...filer(path.join(rot, 'app'), ['.js', '.html', '.css']), ...filer(path.join(rot, 'tools'), ['.py', '.json', '.mjs']), ...filer(path.join(rot, 'docs'), ['.md']), ...['README.md', 'RAPPORT.md'].map((f) => path.join(rot, f)).filter((f) => fs.existsSync(f))];

test('ingen tankestreker i egen tekst', () => {
  for (const f of egne) {
    const t = fs.readFileSync(f, 'utf8');
    assert.ok(!/[–—]/.test(t), `tankestrek i ${f}`);
  }
});
test('ingen emojier i egen tekst', () => {
  for (const f of egne) {
    const t = fs.readFileSync(f, 'utf8');
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t), `emoji i ${f}`);
  }
});
test('appen bruker ikke lagring, eksterne adresser i kode eller innerHTML', () => {
  for (const f of filer(path.join(rot, 'app', 'js'), ['.js'])) {
    const t = fs.readFileSync(f, 'utf8');
    const kode = t.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    for (const forbudt of ['localStorage.', 'sessionStorage.', 'document.cookie', 'indexedDB', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'eval(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket']) {
      assert.ok(!kode.includes(forbudt), `${forbudt} i ${f}`);
    }
    if (!f.endsWith('data.js')) assert.ok(!/\bfetch\(/.test(kode), `fetch utenfor data.js: ${f}`);
  }
  const data = fs.readFileSync(path.join(rot, 'app', 'js', 'data.js'), 'utf8');
  for (const m of data.matchAll(/hentJson\(([^)]*)\)/g)) assert.ok(/^(sti|navn|'data\/[a-z-]+\.json')$/.test(m[1].trim()), `uventet henting: ${m[1]}`);
});
test('index.html: noindex, stram CSP, ingen eksterne ressurser, ingen innebygd skript eller stil', () => {
  const h = fs.readFileSync(path.join(rot, 'app', 'index.html'), 'utf8');
  assert.match(h, /<meta name="robots" content="noindex/);
  assert.match(h, /default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'/);
  assert.ok(!/(src|href)="https?:/.test(h), 'ekstern ressurs');
  assert.ok(!/<script(?![^>]*src=)/.test(h), 'innebygd skript');
  assert.ok(!/<style|style="/.test(h), 'innebygd stil');
  assert.ok(!/\son[a-z]+="/.test(h), 'innebygd hendelseshåndterer');
  for (const krav of ['PILOT', 'Ikke til klinisk bruk', 'ikke CE-merket medisinsk utstyr', 'Ikke legg inn personopplysninger', 'konstruerte kasus']) {
    assert.ok(h.includes(krav), `mangler "${krav}"`);
  }
  assert.ok((h.match(/Ikke til klinisk bruk/g) || []).length >= 4, 'banneret skal stå i toppbanner, port og rapport');
});
