// Leser og pakker ut FEST-dataene som tools/fest_import.py har laget.
// Ingen nettkall her. Henting skjer i data.js slik at denne modulen kan testes i Node.

/** Gjør en kompakt rad om til et legemiddelobjekt. */
export function pakkUt(rad, kat) {
  const [type, navn, varenavn, atc, atcNavn, form, veier, knuses, apnes, deling, forholdsregler, spc, virkestoff] = rad;
  return {
    type, navn, varenavn, atc, atcNavn,
    form: kat.former[form] || '',
    veier: veier.map((i) => kat.veier[i]),
    knuses, apnes, deling,
    forholdsregler: forholdsregler.map((i) => kat.forholdsregler[i]),
    spc: spc ? (spc.startsWith('http') ? spc : kat.spcPrefiks + spc) : '',
    virkestoff,
    ukjent: false,
  };
}

export function normaliser(tekst) {
  return String(tekst || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/å/g, 'a');
}

/** Bygger søkeindeks: én normalisert søkestreng per rad. */
export function byggSok(kat) {
  return kat.rader.map((r) => normaliser(`${r[1]} ${r[4]} ${(r[12] || []).join(' ')} ${r[3]}`));
}

/**
 * Søk i legemiddellisten. Alle ord må finnes. Treff som starter med søketeksten
 * kommer først. Returnerer radindekser.
 */
export function sok(kat, sokeindeks, tekst, maks = 40) {
  const q = normaliser(tekst).trim();
  if (q.length < 2) return [];
  const ord = q.split(/\s+/);
  const forst = [];
  const andre = [];
  for (let i = 0; i < sokeindeks.length; i += 1) {
    const s = sokeindeks[i];
    if (!ord.every((o) => s.includes(o))) continue;
    if (s.startsWith(q)) forst.push(i); else andre.push(i);
    if (forst.length >= maks) break;
  }
  return [...forst, ...andre].slice(0, maks);
}

/** Andre legemiddelformer i FEST med samme ATC-kode (til dysfagimodulen). */
export function lagAlternativer(kat) {
  const perAtc = new Map();
  for (const r of kat.rader) {
    if (!r[3]) continue;
    if (!perAtc.has(r[3])) perAtc.set(r[3], new Set());
    const form = kat.former[r[5]] || '';
    if (form) perAtc.get(r[3]).add(form);
  }
  return (atc, form) => {
    const sett = perAtc.get(atc);
    if (!sett) return [];
    return [...sett].filter((f) => f !== form).sort((a, b) => a.localeCompare(b, 'nb'));
  };
}

/** Finner første rad med gitt navn (brukes av demokasus og tester). */
export function finnVedNavn(kat, navn) {
  const rad = kat.rader.find((r) => r[1] === navn);
  return rad ? pakkUt(rad, kat) : null;
}
