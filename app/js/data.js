// Henter de statiske datafilene. Eneste sted i appen som gjør nettkall, og bare
// mot relative stier under samme mappe.
import { bolkerFor } from './regler/interaksjoner.js';

async function hentJson(sti) {
  const svar = await fetch(sti, { credentials: 'omit', cache: 'no-cache' });
  if (!svar.ok) throw new Error(`Kunne ikke hente ${sti} (HTTP ${svar.status})`);
  return svar.json();
}

export async function lastGrunndata() {
  const [meta, kat, indeks, acb] = await Promise.all([
    hentJson('data/fest-meta.json'),
    hentJson('data/legemidler.json'),
    hentJson('data/interaksjoner-indeks.json'),
    hentJson('data/acb.json'),
  ]);
  if (!Array.isArray(kat.rader) || !Array.isArray(indeks.rader) || !Array.isArray(acb.poster)) {
    throw new Error('Datafilene har uventet format');
  }
  return { meta, kat, indeks, acb };
}

const bolklager = new Map();

/** Henter tekst for de oppgitte interaksjonsnumrene. Returnerer oppslag nr -> tekstpost. */
export async function lastInteraksjonstekster(numre, meta) {
  const ut = {};
  const bolker = bolkerFor(numre, meta.bolkstorrelse);
  await Promise.all(bolker.map(async (b) => {
    if (!bolklager.has(b)) {
      const navn = `data/interaksjoner-tekst-${String(b).padStart(2, '0')}.json`;
      bolklager.set(b, await hentJson(navn));
    }
  }));
  for (const n of numre) {
    const bolk = bolklager.get(Math.floor(n / meta.bolkstorrelse));
    const post = bolk ? bolk[n % meta.bolkstorrelse] : null;
    if (post) ut[n] = post;
  }
  return ut;
}
