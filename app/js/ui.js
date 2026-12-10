// Grensesnitt. All dynamisk tekst settes med textContent, aldri som HTML.
// Ingenting lagres (ingen localStorage, sessionStorage, informasjonskapsler eller nettkall med kasusdata).
import { lastGrunndata, lastInteraksjonstekster } from './data.js';
import { pakkUt, byggSok, sok, lagAlternativer, finnVedNavn } from './katalog.js';
import { analyser, MODULER, VERSJON } from './motor.js';
import { finnInteraksjoner } from './regler/interaksjoner.js';
import { TIDSPUNKTER } from './regler/tidspunkt.js';
import { NIVA_REKKEFOLGE, formaterTall } from './kjerne/felles.js';
import { INTERVALLER, erIkkeDaglig, intervallNavn } from './kjerne/intervall.js';
import { KILDER_DOSERING } from './regler/dosering.js';
import { DEMOKASUS } from './demokasus.js';
import { DIAGNOSER, KLINISKE, TRIVALG, DEMENSVALG, INNGANGSKRITERIER, tomPasient } from './skjema.js';
import { KILDE_STOPPFRAIL } from './regler/stoppfrail.js';
import { KILDE_ACB } from './regler/antikolinerg.js';
import { KILDE_STOPPFALL } from './regler/fallrisiko.js';
import { KILDE_INTERAKSJON } from './regler/interaksjoner.js';
import { NYREREGLER } from './regler/nyre.js';
import { KILDE_CKD_EPI, KILDE_COCKCROFT_GAULT } from './kjerne/beregn.js';
import { LENKE_KNUSELISTE } from './regler/dysfagi.js';

const $ = (id) => document.getElementById(id);
const NIVANAVN = { advarsel: 'Sikkerhetsvarsel', hoy: 'Kontraindikasjon eller bør unngås', vurder: 'Bør vurderes', betinget: 'Betinget, må avklares', mangler: 'Ikke vurdert', info: 'Opplysning' };

const tilstand = { data: null, sokeindeks: null, alternativer: null, legemidler: [], nesteId: 1, treff: [], aktiv: -1, harResultat: false };

function el(tag, opts = {}, barn = []) {
  const n = document.createElement(tag);
  if (opts.klasse) n.className = opts.klasse;
  if (opts.tekst !== undefined) n.textContent = opts.tekst;
  if (opts.attr) for (const [k, v] of Object.entries(opts.attr)) n.setAttribute(k, v);
  for (const b of barn) if (b) n.append(b);
  return n;
}

function lenke(kilde) {
  if (!kilde.url) return el('span', { tekst: kilde.navn });
  return el('a', { tekst: kilde.navn, attr: { href: kilde.url, target: '_blank', rel: 'noopener noreferrer' } });
}

// ---------- Port (bekreftelse før bruk) ----------
function settOppPort() {
  const kryss = $('port-kryss');
  const knapp = $('port-knapp');
  kryss.addEventListener('change', () => { knapp.disabled = !kryss.checked; });
  knapp.addEventListener('click', () => {
    if (!kryss.checked) return;
    $('port').hidden = true;
    $('hoved').hidden = false;
    $('demovalg').focus();
  });
}

// ---------- Skjema ----------
function byggSkjema() {
  const inn = $('inngang-liste');
  for (const k of INNGANGSKRITERIER) {
    inn.append(el('label', {}, [el('input', { attr: { type: 'checkbox', id: `inngang-${k.id}` } }), el('span', { tekst: k.tekst })]));
  }
  const dia = $('diagnose-liste');
  for (const d of DIAGNOSER) {
    dia.append(el('label', {}, [el('input', { attr: { type: 'checkbox', id: `diag-${d.id}` } }), el('span', { tekst: d.navn })]));
  }
  const kli = $('klinisk-liste');
  for (const k of KLINISKE) {
    const valg = el('select', { attr: { id: `klin-${k.id}` } }, TRIVALG.map((t) => el('option', { tekst: t.navn, attr: { value: t.verdi } })));
    kli.append(el('div', { klasse: 'felt' }, [el('label', { tekst: k.navn, attr: { for: `klin-${k.id}` } }), valg]));
  }
  const demo = $('demovalg');
  for (const d of DEMOKASUS) demo.append(el('option', { tekst: d.navn, attr: { value: d.id } }));
}

function lesTall(id) {
  const v = $(id).value.trim().replace(',', '.');
  if (v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function lesPasient() {
  const p = tomPasient();
  p.alder = lesTall('alder'); p.vekt = lesTall('vekt'); p.kreatinin = lesTall('kreatinin');
  p.egfrLab = lesTall('egfrLab'); p.hba1c = lesTall('hba1c');
  p.kjonn = $('kjonn').value || null;
  for (const k of INNGANGSKRITERIER) p.inngang[k.id] = $(`inngang-${k.id}`).checked;
  p.diagnoser.demens = $('demens').value;
  for (const d of DIAGNOSER) p.diagnoser[d.id] = $(`diag-${d.id}`).checked;
  for (const k of KLINISKE) p.klinisk[k.id] = $(`klin-${k.id}`).value;
  p.dysfagi = $('dysfagi').checked; p.sonde = $('sonde').checked;
  return p;
}

function skrivPasient(p) {
  const sett = (id, v) => { $(id).value = v === null || v === undefined ? '' : String(v); };
  sett('alder', p.alder); sett('vekt', p.vekt); sett('kreatinin', p.kreatinin); sett('egfrLab', p.egfrLab); sett('hba1c', p.hba1c);
  $('kjonn').value = p.kjonn || '';
  for (const k of INNGANGSKRITERIER) $(`inngang-${k.id}`).checked = !!p.inngang[k.id];
  $('demens').value = p.diagnoser.demens || 'nei';
  for (const d of DIAGNOSER) $(`diag-${d.id}`).checked = !!p.diagnoser[d.id];
  for (const k of KLINISKE) $(`klin-${k.id}`).value = p.klinisk[k.id] || 'ukjent';
  $('dysfagi').checked = !!p.dysfagi; $('sonde').checked = !!p.sonde;
}

// ---------- Legemidler ----------
function nyttLegemiddel(grunnlag, ekstra = {}) {
  const id = `lm${tilstand.nesteId}`;
  tilstand.nesteId += 1;
  return { ...grunnlag, id, fast: true, intervall: 'daglig', mengde: '', intervallDetalj: '', tider: {}, dognMg: null, ...ekstra };
}

function fritekstLegemiddel(navn, ekstra = {}) {
  return nyttLegemiddel({
    type: 'F', navn, varenavn: '', atc: '', atcNavn: '', form: '', veier: [], knuses: null, apnes: null,
    deling: null, forholdsregler: [], spc: '', virkestoff: [], ukjent: true,
  }, ekstra);
}

function tegnLegemidler(fokusId = null, fokusFelt = null) {
  const tb = $('lm-rader');
  tb.replaceChildren();
  $('lm-tabell').hidden = tilstand.legemidler.length === 0;
  $('lm-tom').hidden = tilstand.legemidler.length !== 0;
  for (const lm of tilstand.legemidler) {
    const utenAtc = lm.ukjent || !lm.atc;
    const under = utenAtc
      ? (lm.ukjent ? 'Fritekst. Ikke gjenkjent i FEST. Blir ikke sjekket.' : 'Uten ATC-kode i FEST. Blir ikke sjekket.')
      : `${lm.atcNavn} (ATC ${lm.atc}), ${lm.form}`;
    const navncelle = el('td', {}, [
      el('div', { klasse: 'lm-navn', tekst: lm.navn }),
      el('div', { klasse: utenAtc ? 'lm-under lm-ukjent' : 'lm-under', tekst: under }),
    ]);
    const bruk = el('select', { attr: { 'aria-label': `Bruk av ${lm.navn}`, 'data-felt': 'fast' } }, [
      el('option', { tekst: 'Fast', attr: { value: 'fast' } }),
      el('option', { tekst: 'Ved behov', attr: { value: 'behov' } }),
    ]);
    bruk.value = lm.fast ? 'fast' : 'behov';
    bruk.addEventListener('change', () => { lm.fast = bruk.value === 'fast'; tegnLegemidler(lm.id, 'fast'); markerEndret(); });
    // Doseringsintervall. Gjelder bare faste legemidler.
    const intervall = el('select', { attr: { 'aria-label': `Doseringsintervall for ${lm.navn}`, 'data-felt': 'intervall' } },
      INTERVALLER.map((i) => el('option', { tekst: i.navn, attr: { value: i.id } })));
    intervall.value = lm.intervall || 'daglig';
    intervall.hidden = !lm.fast;
    intervall.addEventListener('change', () => {
      lm.intervall = intervall.value;
      if (erIkkeDaglig(lm)) lm.dognMg = null; // en dose per uke eller måned er aldri en døgndose
      tegnLegemidler(lm.id, 'intervall'); markerEndret();
    });
    const ikkeDaglig = erIkkeDaglig(lm);
    let tider;
    if (ikkeDaglig) {
      const tekstfelt = (felt, navn, plassholder) => {
        const inp = el('input', { attr: { type: 'text', maxlength: '40', 'aria-label': `${lm.navn}, ${navn}`, 'data-felt': felt, placeholder: plassholder } });
        inp.value = lm[felt] || '';
        inp.addEventListener('input', () => { lm[felt] = inp.value; markerEndret(); });
        return el('div', {}, [el('label', { tekst: navn }), inp]);
      };
      tider = el('div', { klasse: 'tider ikke-daglig' }, [
        tekstfelt('mengde', 'Mengde per gang', 'f.eks. 1 tab'),
        tekstfelt('intervallDetalj', 'Ukedag, dato eller sist gitt (valgfritt)', 'f.eks. onsdag'),
      ]);
    } else {
      tider = el('div', { klasse: 'tider' });
      for (const t of TIDSPUNKTER) {
        const inp = el('input', { attr: { type: 'text', maxlength: '30', 'aria-label': `${lm.navn}, ${t.navn}`, 'data-tid': t.id } });
        inp.value = lm.tider[t.id] || '';
        inp.addEventListener('input', () => { lm.tider[t.id] = inp.value; markerEndret(); });
        tider.append(el('div', {}, [el('label', { tekst: `${t.navn}` }), inp]));
      }
    }
    const dogn = el('input', { attr: { type: 'number', min: '0', step: 'any', inputmode: 'decimal', 'aria-label': `Døgndose i mg for ${lm.navn}`, 'data-felt': 'dogn' } });
    dogn.value = lm.dognMg === null || lm.dognMg === undefined ? '' : String(lm.dognMg);
    dogn.addEventListener('input', () => {
      const v = dogn.value.trim().replace(',', '.');
      const n = v === '' ? null : Number(v);
      lm.dognMg = Number.isFinite(n) && n >= 0 ? n : null;
      markerEndret();
    });
    const dogncelle = ikkeDaglig
      ? el('td', { klasse: 'dogn' }, [el('span', { klasse: 'forklaring', tekst: 'Gjelder ikke. Gis ikke daglig.', attr: { 'data-felt': 'dogn-ikke' } })])
      : el('td', { klasse: 'dogn' }, [dogn]);
    const fjern = el('button', { klasse: 'knapp liten', tekst: 'Fjern', attr: { type: 'button', 'aria-label': `Fjern ${lm.navn}` } });
    fjern.addEventListener('click', () => {
      tilstand.legemidler = tilstand.legemidler.filter((x) => x !== lm);
      tegnLegemidler(); markerEndret();
    });
    tb.append(el('tr', { attr: { 'data-lm': lm.navn, 'data-lmid': lm.id } }, [navncelle, el('td', { klasse: 'bruk' }, [bruk, intervall]), el('td', {}, [tider]), dogncelle, el('td', {}, [fjern])]));
  }
  // Radene tegnes på nytt når bruk eller intervall endres. Sett fokus tilbake på feltet.
  if (fokusId) {
    const rad = [...tb.children].find((r) => r.getAttribute('data-lmid') === fokusId);
    const felt = rad && rad.querySelector(`[data-felt="${fokusFelt}"]`);
    if (felt) felt.focus();
  }
}

function leggTil(lm) {
  tilstand.legemidler.push(lm);
  tegnLegemidler(); markerEndret();
}

function settOppSok() {
  const felt = $('lm-sok');
  const liste = $('lm-treff');
  const lukk = () => { liste.hidden = true; tilstand.treff = []; tilstand.aktiv = -1; };
  const velg = (i) => {
    const rad = tilstand.data.kat.rader[tilstand.treff[i]];
    if (!rad) return;
    leggTil(nyttLegemiddel(pakkUt(rad, tilstand.data.kat)));
    felt.value = ''; lukk(); felt.focus();
  };
  const tegn = () => {
    liste.replaceChildren();
    tilstand.treff.forEach((radnr, i) => {
      const r = tilstand.data.kat.rader[radnr];
      const li = el('li', { klasse: i === tilstand.aktiv ? 'aktiv' : '', attr: { role: 'option', 'data-i': String(i) } }, [
        el('span', { tekst: r[1] }),
        el('span', { klasse: 'undertekst', tekst: r[3] ? `${r[4]} (ATC ${r[3]})${r[0] === 'V' ? ', virkestoffoppføring' : ''}` : 'Uten ATC-kode i FEST' }),
      ]);
      li.addEventListener('mousedown', (e) => { e.preventDefault(); velg(i); });
      liste.append(li);
    });
    if (!tilstand.treff.length && felt.value.trim().length >= 2) {
      liste.append(el('li', { tekst: 'Ingen treff i FEST. Legemidlet kan legges inn som fritekst, men blir da ikke sjekket.' }));
    }
    liste.hidden = felt.value.trim().length < 2;
  };
  felt.addEventListener('input', () => {
    tilstand.treff = sok(tilstand.data.kat, tilstand.sokeindeks, felt.value);
    tilstand.aktiv = tilstand.treff.length ? 0 : -1;
    tegn();
  });
  felt.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && tilstand.treff.length) { tilstand.aktiv = (tilstand.aktiv + 1) % tilstand.treff.length; tegn(); e.preventDefault(); }
    else if (e.key === 'ArrowUp' && tilstand.treff.length) { tilstand.aktiv = (tilstand.aktiv - 1 + tilstand.treff.length) % tilstand.treff.length; tegn(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (tilstand.aktiv >= 0) velg(tilstand.aktiv); }
    else if (e.key === 'Escape') lukk();
  });
  felt.addEventListener('blur', () => { setTimeout(lukk, 150); });
  $('fritekst-knapp').addEventListener('click', () => {
    const navn = felt.value.trim().slice(0, 80);
    if (navn.length < 2) { felt.focus(); return; }
    leggTil(fritekstLegemiddel(navn));
    felt.value = ''; lukk();
  });
}

// ---------- Demokasus ----------
function lastDemo(id) {
  const demo = DEMOKASUS.find((d) => d.id === id);
  if (!demo) return;
  skrivPasient(demo.pasient);
  tilstand.legemidler = demo.legemidler.map((d) => {
    const ekstra = { fast: d.fast, intervall: d.intervall || 'daglig', mengde: d.mengde || '', intervallDetalj: d.intervallDetalj || '', tider: { ...d.tider }, dognMg: d.dognMg };
    const funnet = d.fritekst ? null : finnVedNavn(tilstand.data.kat, d.navn);
    return funnet ? nyttLegemiddel(funnet, ekstra) : fritekstLegemiddel(d.navn, ekstra);
  });
  tegnLegemidler(); skjulResultat();
}

function tomAlt() {
  skrivPasient(tomPasient());
  tilstand.legemidler = [];
  $('demovalg').value = '';
  tegnLegemidler(); skjulResultat();
}

// ---------- Resultat ----------
function skjulResultat() {
  $('resultat').hidden = true;
  $('resultat').classList.remove('er-utdatert');
  $('utdatert').hidden = true;
  $('res-innhold').replaceChildren();
  $('analyse-status').textContent = '';
  tilstand.harResultat = false;
}

function markerEndret() {
  if (!tilstand.harResultat) return;
  $('utdatert').hidden = false;
  $('resultat').classList.add('er-utdatert');
}

function tegnFunn(f) {
  const dl = el('dl');
  const leggRad = (navn, innhold) => { dl.append(el('dt', { tekst: navn }), innhold); };
  if (f.utlosere.length) leggRad('Utløst av', el('dd', {}, [el('ul', {}, f.utlosere.map((u) => el('li', { tekst: u })))]));
  if (f.tekst) leggRad('Vurdering', el('dd', { tekst: f.tekst }));
  if (f.begrunnelse) leggRad('Begrunnelse', el('dd', { tekst: f.begrunnelse }));
  const kilder = el('dd', {}, [el('ul', {}, [f.kilde, ...f.lenker].map((k) => el('li', {}, [lenke(k)])))]);
  leggRad('Kilde', kilder);
  return el('article', { klasse: `funn ${f.niva}`, attr: { 'data-regel': f.id, 'data-niva': f.niva } }, [
    el('div', { klasse: 'funn-hode' }, [
      el('h4', { tekst: f.tittel }),
      el('span', { klasse: `merke ${f.niva}`, tekst: NIVANAVN[f.niva] }),
      el('span', { klasse: 'regel-id', tekst: `Regel-ID: ${f.id}` }),
    ]),
    dl,
  ]);
}

function tegnKasusdata(p, legemidler, res) {
  const rader = [];
  const rad = (a, b) => rader.push(el('tr', {}, [el('th', { tekst: a, attr: { scope: 'row' } }), el('td', { tekst: b })]));
  const io = (v, enhet = '') => (v === null || v === undefined || v === '' ? 'ikke oppgitt' : `${v}${enhet}`);
  rad('Alder', io(p.alder, ' år')); rad('Kjønn', io(p.kjonn)); rad('Vekt', io(p.vekt, ' kg'));
  rad('Serumkreatinin', io(p.kreatinin, ' mikromol/l'));
  const nf = res.nyre.nyrefunksjon;
  rad('eGFR', nf.egfr === null ? 'kan ikke beregnes' : `${formaterTall(nf.egfr)} ml/min/1,73 m² (${nf.egfrKilde === 'oppgitt' ? 'oppgitt' : 'beregnet, CKD-EPI 2009'})`);
  rad('Kreatininclearance', nf.crcl === null ? 'kan ikke beregnes' : `${formaterTall(nf.crcl)} ml/min (Cockcroft-Gault)`);
  rad('HbA1c', io(p.hba1c, ' mmol/mol'));
  rad('Inngangskriterier STOPPFrail', INNGANGSKRITERIER.map((k) => `${p.inngang[k.id] ? 'Ja' : 'Nei'}: ${k.tekst}`).join('\n'));
  rad('Kognitiv svikt eller demens', DEMENSVALG[p.diagnoser.demens]);
  rad('Diagnoser', DIAGNOSER.filter((d) => p.diagnoser[d.id]).map((d) => d.navn).join('; ') || 'ingen krysset av');
  rad('Kliniske opplysninger', KLINISKE.map((k) => `${k.navn}: ${TRIVALG.find((t) => t.verdi === p.klinisk[k.id]).navn.toLowerCase()}`).join('\n'));
  rad('Administrering', [p.dysfagi ? 'svelgevansker' : null, p.sonde ? 'sonde' : null].filter(Boolean).join(', ') || 'ingen krysset av');
  const tabell = el('table', { klasse: 'kasusdata' }, [el('tbody', {}, rader)]);
  for (const td of tabell.querySelectorAll('td')) td.classList.add('flerlinje');
  const lmRader = legemidler.map((l) => el('tr', {}, [
    el('td', { tekst: l.navn }),
    el('td', { tekst: l.ukjent || !l.atc ? 'ikke gjenkjent' : l.atc }),
    el('td', { tekst: l.fast ? `Fast, ${intervallNavn(l).toLowerCase()}` : 'Ved behov' }),
    el('td', { tekst: erIkkeDaglig(l)
      ? [String(l.mengde || '').trim() ? `Mengde per gang: ${String(l.mengde).trim()}` : 'Mengde per gang: ikke oppgitt', String(l.intervallDetalj || '').trim()].filter(Boolean).join(', ')
      : (TIDSPUNKTER.filter((t) => String(l.tider[t.id] || '').trim()).map((t) => `${t.navn}: ${String(l.tider[t.id]).trim()}`).join(', ') || 'ikke oppgitt') }),
    el('td', { tekst: erIkkeDaglig(l) ? 'gjelder ikke' : (l.dognMg === null ? 'ikke oppgitt' : `${l.dognMg} mg`) }),
  ]));
  const lmTabell = el('table', { klasse: 'kasusdata' }, [
    el('thead', {}, [el('tr', {}, ['Legemiddel', 'ATC', 'Bruk og intervall', 'Tidspunkter eller mengde', 'Døgndose'].map((t) => el('th', { tekst: t, attr: { scope: 'col' } })))]),
    el('tbody', {}, lmRader),
  ]);
  return el('details', { klasse: 'modul', attr: { id: 'res-kasus' } }, [
    el('summary', { tekst: 'Opplysningene regelsjekken bygger på' }), tabell, el('div', { klasse: 'tabellramme' }, [lmTabell]),
  ]);
}

function tegnTidstabell(res) {
  const rader = res.tidspunkt.oversikt.map((o) => el('tr', {}, [
    el('th', { tekst: `${o.navn} (${o.ca})`, attr: { scope: 'row' } }),
    el('td', {}, [o.legemidler.length
      ? el('ul', {}, o.legemidler.map((l) => el('li', { tekst: `${l.navn}: ${l.mengde}${l.forholdsregler.length ? ` [FEST: ${l.forholdsregler.join('; ')}]` : ''}` })))
      : el('span', { klasse: 'forklaring', tekst: 'Ingen faste daglige legemidler' })]),
  ]));
  if (res.tidspunkt.vedBehov.length) {
    rader.push(el('tr', {}, [el('th', { tekst: 'Ved behov', attr: { scope: 'row' } }), el('td', { tekst: res.tidspunkt.vedBehov.join(', ') })]));
  }
  return el('div', { klasse: 'tabellramme' }, [el('table', { klasse: 'tidstabell' }, [el('tbody', {}, rader)])]);
}

function tegnIkkeDaglige(res) {
  const grupper = res.dosering.ikkeDaglige;
  if (!grupper.length) return el('p', { klasse: 'forklaring', attr: { id: 'ikke-daglige-tom' }, tekst: 'Ingen faste legemidler er ført med lengre intervall enn daglig.' });
  const rader = grupper.map((g) => el('tr', { attr: { 'data-intervall': g.id } }, [
    el('th', { tekst: g.navn, attr: { scope: 'row' } }),
    el('td', {}, [el('ul', {}, g.legemidler.map((l) => el('li', { tekst:
      `${l.navn}: ${l.mengde || 'mengde ikke oppgitt'}${l.detalj ? ` (${l.detalj})` : ''}${l.forholdsregler.length ? ` [FEST: ${l.forholdsregler.join('; ')}]` : ''}` })))]),
  ]));
  return el('div', { klasse: 'tabellramme', attr: { id: 'ikke-daglige' } }, [el('table', { klasse: 'tidstabell' }, [
    el('caption', { tekst: 'Legemidler som ikke gis daglig' }), el('tbody', {}, rader)])]);
}

function tegnResultat(p, legemidler, res) {
  const rot = $('res-innhold');
  rot.replaceChildren();
  const meta = tilstand.data.meta;
  $('res-meta').textContent = `Regelsjekk kjørt ${new Date().toLocaleString('nb-NO')}. Pilotversjon ${VERSJON}. FEST-uttrekk datert ${meta.hentetDato.slice(0, 10)}.`;

  const antall = {};
  for (const n of NIVA_REKKEFOLGE) antall[n] = res.funn.filter((f) => f.niva === n).length;
  rot.append(el('ul', { klasse: 'sammendrag', attr: { id: 'res-sammendrag' } }, NIVA_REKKEFOLGE.map((n) =>
    el('li', {}, [el('span', { klasse: `merke ${n}`, tekst: `${NIVANAVN[n]}: ${antall[n]}` })]))));

  const varsel = el('div', { klasse: 'varselboks', attr: { id: 'res-varsler' } }, [
    el('h3', { tekst: 'Viktig før du leser resultatet' }),
    el('p', { tekst: 'Fravær av funn betyr ikke at legemiddellisten er trygg. Piloten sjekker bare reglene som er listet under, og bare for legemidler som er gjenkjent i FEST.' }),
  ]);
  if (res.varsler.length) varsel.append(el('ul', {}, res.varsler.map((v) => el('li', { tekst: v }))));
  rot.append(varsel);

  for (const m of MODULER) {
    const funnliste = res.perModul[m.id];
    const seksjon = el('section', { klasse: 'modul', attr: { id: `modul-${m.id}`, 'data-modul': m.id } }, [el('h3', { tekst: m.navn })]);
    if (m.id === 'tidspunkt') seksjon.append(tegnTidstabell(res));
    if (m.id === 'dosering') seksjon.append(tegnIkkeDaglige(res));
    if (m.id === 'nyre') {
      const nf = res.nyre.nyrefunksjon;
      seksjon.append(el('p', { klasse: 'forklaring', tekst:
        `eGFR: ${nf.egfr === null ? 'kan ikke beregnes' : `${formaterTall(nf.egfr)} ml/min/1,73 m²`}. Kreatininclearance (Cockcroft-Gault): ${nf.crcl === null ? 'kan ikke beregnes' : `${formaterTall(nf.crcl)} ml/min`}. Nyreregler finnes bare for: ${NYREREGLER.map((r) => r.virkestoff.toLowerCase()).join(', ')}.` }));
    }
    if (m.id === 'antikolinerg' && res.antikolinerg.utenfor.length) {
      seksjon.append(el('p', { klasse: 'forklaring', tekst: `Ikke i skalaen (ikke vurdert): ${res.antikolinerg.utenfor.join(', ')}.` }));
    }
    if (m.id === 'dysfagi' && !res.dysfagi.aktuell) {
      seksjon.append(el('p', { klasse: 'ingenfunn', tekst: 'Ikke vurdert. Svelgevansker eller sonde er ikke krysset av.' }));
    } else if (m.id === 'stoppfrail' && !res.stoppfrail.vurdert) {
      for (const f of funnliste) seksjon.append(tegnFunn(f));
    } else if (!funnliste.length) {
      seksjon.append(el('p', { klasse: 'ingenfunn', tekst: 'Ingen regler i denne modulen ble utløst. Det betyr ikke at det ikke finnes problemer. Se listen over hva som ikke er sjekket.' }));
    } else {
      for (const f of funnliste) seksjon.append(tegnFunn(f));
    }
    if (m.id === 'stoppfrail') {
      seksjon.append(el('div', { klasse: 'ingenfunn', attr: { id: 'stoppfrail-manuelle' } }, [
        el('strong', { tekst: 'STOPPFrail-kriterier som aldri vurderes automatisk og må vurderes av lege for hvert legemiddel:' }),
        el('ul', {}, res.stoppfrail.ikkeAutomatiske.map((k) => el('li', { tekst: `${k.id}: ${k.tekst}` }))),
      ]));
    }
    rot.append(seksjon);
  }

  rot.append(el('section', { klasse: 'ikke-sjekket', attr: { id: 'res-ikke-sjekket' } }, [
    el('h3', { tekst: 'Dette er ikke sjekket' }),
    el('ul', {}, res.ikkeSjekket.map((t) => el('li', { tekst: t }))),
  ]));
  rot.append(tegnKasusdata(p, legemidler, res));
}

async function kjorAnalyse() {
  const status = $('analyse-status');
  const knapp = $('analyser-knapp');
  knapp.disabled = true;
  status.textContent = 'Kjører regelsjekk ...';
  try {
    const p = lesPasient();
    const legemidler = tilstand.legemidler.map((l) => ({ ...l, tider: { ...l.tider } }));
    const treff = finnInteraksjoner(legemidler, tilstand.data.indeks);
    let tekster = {};
    try {
      tekster = await lastInteraksjonstekster([...new Set(treff.map((t) => t.nr))], tilstand.data.meta);
    } catch (e) {
      tekster = {}; // funnene vises da som "teksten kunne ikke lastes"
    }
    const res = analyser(p, legemidler, { acb: tilstand.data.acb, indeks: tilstand.data.indeks, tekster, alternativer: tilstand.alternativer });
    tegnResultat(p, legemidler, res);
    $('resultat').hidden = false;
    $('resultat').classList.remove('er-utdatert');
    $('utdatert').hidden = true;
    tilstand.harResultat = true;
    status.textContent = `Ferdig. ${res.funn.length} funn og merknader.`;
    $('resultat').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    status.textContent = `Regelsjekken feilet: ${e.message}. Ingen resultater vises.`;
    skjulResultatVedFeil();
  } finally {
    knapp.disabled = false;
  }
}

function skjulResultatVedFeil() {
  $('resultat').hidden = true;
  $('res-innhold').replaceChildren();
  tilstand.harResultat = false;
}

function tegnKilder() {
  const liste = $('kildeliste');
  const meta = tilstand.data.meta;
  const kilder = [
    KILDE_STOPPFRAIL,
    { navn: `FEST, uttrekk datert ${meta.hentetDato.slice(0, 10)}. Inneholder data under Norsk lisens for offentlige data (NLOD) tilgjengeliggjort av Direktoratet for medisinske produkter`, url: 'https://www.dmp.no/om-oss/distribusjon-av-legemiddeldata/fest' },
    KILDE_INTERAKSJON,
    ...NYREREGLER.map((r) => r.kilde),
    KILDE_CKD_EPI, KILDE_COCKCROFT_GAULT, KILDE_ACB, KILDE_STOPPFALL, LENKE_KNUSELISTE, ...KILDER_DOSERING,
  ];
  for (const k of kilder) liste.append(el('li', {}, [lenke(k)]));
  $('versjonstekst').textContent = `Pilotversjon ${VERSJON}. ${meta.antallLegemidler} legemiddeloppføringer og ${meta.antallInteraksjoner} interaksjoner fra FEST.`;
}

async function start() {
  settOppPort();
  byggSkjema();
  $('skjema').addEventListener('input', markerEndret);
  $('skjema').addEventListener('change', markerEndret);
  $('skjema').addEventListener('submit', (e) => e.preventDefault());
  $('demovalg').addEventListener('change', (e) => { if (e.target.value) lastDemo(e.target.value); });
  $('tom-knapp').addEventListener('click', tomAlt);
  $('analyser-knapp').addEventListener('click', kjorAnalyse);
  $('skriv-ut').addEventListener('click', () => window.print());
  try {
    tilstand.data = await lastGrunndata();
    tilstand.sokeindeks = byggSok(tilstand.data.kat);
    tilstand.alternativer = lagAlternativer(tilstand.data.kat);
    settOppSok();
    tegnKilder();
    $('lm-sok').disabled = false;
    $('fritekst-knapp').disabled = false;
    $('analyser-knapp').disabled = false;
    $('datastatus').textContent = `Legemiddeldata lastet: FEST-uttrekk datert ${tilstand.data.meta.hentetDato.slice(0, 10)}.`;
    document.documentElement.setAttribute('data-klar', 'ja');
  } catch (e) {
    $('datastatus').textContent = `Legemiddeldata kunne ikke lastes (${e.message}). Piloten kan ikke brukes.`;
    $('datastatus').classList.add('feil');
    document.documentElement.setAttribute('data-klar', 'feil');
  }
}

start();
