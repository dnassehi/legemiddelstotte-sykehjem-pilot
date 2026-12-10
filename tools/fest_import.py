#!/usr/bin/env python3
"""FEST-import for Legemiddelstøtte sykehjem, pilot.

Leser et fullt FEST-uttrekk (M30, filter=Rekvirent) fra DMPs åpne webtjeneste og
skriver de statiske JSON-filene appen bruker:

  app/data/fest-meta.json              versjon, tellinger, lisens
  app/data/legemidler.json             legemiddelliste (merkevare og virkestoff)
  app/data/interaksjoner-indeks.json   ATC-grupper og relevans per interaksjon, og
                                       ATC-koder DMP ikke har vurdert for interaksjoner
  app/data/interaksjoner-tekst-NN.json tekst (konsekvens, håndtering) i bolker

Bare standardbiblioteket brukes. Ingen opplysninger fra FEST omskrives; tekstfelt
kopieres uendret. Oppføringer som ikke har status "A" (aktiv) hoppes over.

Bruk:
  python3 tools/fest_import.py --last-ned      # henter FEST og bygger
  python3 tools/fest_import.py                 # bygger fra data/raw/fest_m30.xml
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
RAA_XML = ROT / "data" / "raw" / "fest_m30.xml"
UT_MAPPE = ROT / "app" / "data"

FEST_URL = "https://fest.legemiddelverket.no/Fest/FestService250.svc"
SOAP_FORESPORSEL = """<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:wsa="http://www.w3.org/2005/08/addressing" xmlns:tns="http://www.slv.no/20131008/">
  <soap:Header>
    <wsa:Action>http://www.slv.no/20131008/FestService250/GetM30</wsa:Action>
    <wsa:To>https://fest.legemiddelverket.no/Fest/FestService250.svc</wsa:To>
  </soap:Header>
  <soap:Body>
    <tns:GetM30>
      <tns:filter>Rekvirent</tns:filter>
    </tns:GetM30>
  </soap:Body>
</soap:Envelope>
"""

SPC_PREFIKS = "https://produktinformasjon.legemiddelsok.no/preparatomtaler/"
BOLKSTORRELSE = 400  # interaksjoner per tekstfil

# Koder i FEST (kodeverk 7479 m.fl.). Verdier vi ikke kjenner behandles som ukjent.
KNUSE_KODER = {"1": "ja", "2": "nei", "9": "ukjent"}
DELING_KODER = {"0": "ikke_spesifisert", "1": "ikke_delbar", "2": "delbar_2", "4": "delbar_4"}


class FestFeil(Exception):
    """Feil i FEST-uttrekket som gjør at import må stoppe."""


def _t(el) -> str:
    return el.tag.rsplit("}", 1)[-1]


def _barn(el, navn):
    return [b for b in el if _t(b) == navn]


def _forste(el, navn):
    for b in el:
        if _t(b) == navn:
            return b
    return None


def _tekst(el, navn) -> str:
    b = _forste(el, navn)
    return (b.text or "").strip() if b is not None else ""


def last_ned(mal: Path = RAA_XML) -> None:
    mal.parent.mkdir(parents=True, exist_ok=True)
    foresporsel = mal.parent / "_soap_foresporsel.xml"
    foresporsel.write_text(SOAP_FORESPORSEL, encoding="utf-8")
    res = subprocess.run(
        ["curl", "-sS", "-X", "POST", FEST_URL,
         "-H", "Content-Type: application/soap+xml; charset=utf-8",
         "--data-binary", f"@{foresporsel}", "-o", str(mal),
         "-w", "%{http_code}", "--max-time", "600"],
        capture_output=True, text=True,
    )
    if res.stdout.strip() != "200":
        raise FestFeil(f"Nedlasting feilet, HTTP {res.stdout.strip()}: {res.stderr}")


def _administrering(lm) -> dict:
    """Henter administreringsopplysninger fra AdministreringLegemiddel."""
    ut = {"veier": [], "knuses": None, "apnes": None, "deling": None, "forholdsregler": []}
    adm = _forste(lm, "AdministreringLegemiddel")
    if adm is None:
        return ut
    for b in adm:
        navn = _t(b)
        if navn == "Administrasjonsvei":
            ut["veier"].append(b.get("DN") or "")
        elif navn == "KanKnuses":
            ut["knuses"] = KNUSE_KODER.get(b.get("V"), "ukjent")
        elif navn == "KanApnes":
            ut["apnes"] = KNUSE_KODER.get(b.get("V"), "ukjent")
        elif navn == "Deling":
            ut["deling"] = DELING_KODER.get(b.get("V"), "ikke_spesifisert")
        elif navn == "ForhandsregelInntak":
            dn = b.get("DN") or ""
            if dn and dn not in ut["forholdsregler"]:
                ut["forholdsregler"].append(dn)
    return ut


def _legemiddel(lm, type_kode: str) -> dict | None:
    atc = _forste(lm, "Atc")
    navn = _tekst(lm, "NavnFormStyrke")
    if not navn:
        return None
    form = _forste(lm, "LegemiddelformKort")
    spc = ""
    for avsnitt in _barn(lm, "Preparatomtaleavsnitt"):
        lenke = _forste(avsnitt, "Lenke")
        if lenke is not None:
            www = _forste(lenke, "Www")
            if www is not None and www.get("V"):
                spc = www.get("V")
                break
    post = {
        "type": type_kode,
        "navn": navn,
        "varenavn": _tekst(lm, "Varenavn"),
        "atc": atc.get("V") if atc is not None else "",
        "atcNavn": atc.get("DN") if atc is not None else "",
        "form": form.get("DN") if form is not None else "",
        "spc": spc,
        "virkestoffRef": [
            _tekst(s, "RefVirkestoffMedStyrke") for s in _barn(lm, "SortertVirkestoffMedStyrke")
        ],
    }
    post.update(_administrering(lm))
    return post


def _interaksjon(ia) -> dict | None:
    rel = _forste(ia, "Relevans")
    grupper = []
    for sg in _barn(ia, "Substansgruppe"):
        atcer, navn = [], []
        for s in _barn(sg, "Substans"):
            a = _forste(s, "Atc")
            if a is not None and a.get("V"):
                if a.get("V") not in atcer:
                    atcer.append(a.get("V"))
            n = _tekst(s, "Substans")
            if n and n not in navn:
                navn.append(n)
        gruppenavn = _tekst(sg, "Navn")
        if not gruppenavn:
            gruppenavn = ", ".join(navn[:3]) + (" m.fl." if len(navn) > 3 else "")
        grupper.append({"navn": gruppenavn, "atc": atcer, "antallUtenAtc": 0})
        grupper[-1]["antallUtenAtc"] = sum(
            1 for s in _barn(sg, "Substans") if _forste(s, "Atc") is None
        )
    if rel is None or len(grupper) != 2:
        return None
    kg = _forste(ia, "Kildegrunnlag")
    return {
        "festId": _tekst(ia, "Id"),
        "relevans": rel.get("V"),
        "relevansTekst": rel.get("DN") or "",
        "konsekvens": _tekst(ia, "KliniskKonsekvens"),
        "handtering": _tekst(ia, "Handtering"),
        "situasjon": _tekst(ia, "Situasjonskriterium"),
        "kildegrunnlag": kg.get("DN") if kg is not None else "",
        "grupper": grupper,
    }


def les_fest(xml_sti: Path) -> dict:
    """Leser FEST-XML og returnerer en strukturert, ukomprimert representasjon."""
    hentet = None
    returkode = None
    legemidler: list[dict] = []
    interaksjoner: list[dict] = []
    virkestoff_navn: dict[str, str] = {}          # Virkestoff-Id -> navn
    vms: dict[str, dict] = {}                     # VirkestoffMedStyrke-Id -> {ref, styrke}
    hoppet = {"inaktive": 0, "ufullstendige": 0}
    ikke_vurdert: list[list[str]] = []            # ATC-koder DMP ikke har vurdert for interaksjoner

    for _hendelse, el in ET.iterparse(str(xml_sti), events=("end",)):
        navn = _t(el)
        if navn == "HentetDato" and hentet is None:
            hentet = (el.text or "").strip()
        elif navn == "Returkode":
            returkode = el.get("V")
        elif navn.startswith("Oppf"):
            status = _forste(el, "Status")
            aktiv = status is not None and status.get("V") == "A"
            if navn in ("OppfLegemiddelMerkevare", "OppfLegemiddelVirkestoff"):
                if not aktiv:
                    hoppet["inaktive"] += 1
                else:
                    indre = _forste(el, navn[4:])
                    post = _legemiddel(indre, "M" if navn.endswith("Merkevare") else "V") if indre is not None else None
                    if post is None:
                        hoppet["ufullstendige"] += 1
                    else:
                        legemidler.append(post)
            elif navn == "OppfInteraksjon":
                if not aktiv:
                    hoppet["inaktive"] += 1
                else:
                    indre = _forste(el, "Interaksjon")
                    ikke = _forste(el, "InteraksjonIkkeVurdert")
                    post = _interaksjon(indre) if indre is not None else None
                    if post is not None:
                        interaksjoner.append(post)
                    elif ikke is not None and _forste(ikke, "Atc") is not None:
                        a = _forste(ikke, "Atc")
                        ikke_vurdert.append([a.get("V"), a.get("DN") or ""])
                    else:
                        hoppet["ufullstendige"] += 1
            elif navn == "OppfVirkestoff" and aktiv:
                v = _forste(el, "Virkestoff")
                if v is not None:
                    virkestoff_navn[_tekst(v, "Id")] = _tekst(v, "Navn")
                m = _forste(el, "VirkestoffMedStyrke")
                if m is not None:
                    styrke = _forste(m, "Styrke")
                    vms[_tekst(m, "Id")] = {
                        "ref": _tekst(m, "RefVirkestoff"),
                        "styrke": (f"{styrke.get('V')} {styrke.get('U')}" if styrke is not None else ""),
                    }
            el.clear()

    if returkode is not None and returkode != "1":
        raise FestFeil(f"FEST returnerte feilkode {returkode}")
    if not hentet:
        raise FestFeil("Fant ikke HentetDato i FEST-uttrekket")

    for lm in legemidler:
        navn = []
        for ref in lm.pop("virkestoffRef"):
            m = vms.get(ref)
            if m and virkestoff_navn.get(m["ref"]):
                n = virkestoff_navn[m["ref"]]
                if n not in navn:
                    navn.append(n)
        lm["virkestoff"] = navn

    return {"hentetDato": hentet, "legemidler": legemidler,
            "interaksjoner": interaksjoner, "ikkeVurdert": sorted(ikke_vurdert),
            "hoppet": hoppet}


def _slaa_sammen(legemidler: list[dict]) -> list[dict]:
    """Slår sammen oppføringer med samme navn/form/styrke og ATC (parallellimport m.m.).

    Hvis opplysninger om knusing, åpning eller deling er motstridende mellom
    oppføringene, settes verdien til "motstridende" slik at appen kan vise det.
    """
    sett: dict[tuple, dict] = {}
    for lm in legemidler:
        nokkel = (lm["type"], lm["navn"], lm["atc"])
        if nokkel not in sett:
            sett[nokkel] = dict(lm)
            continue
        mal = sett[nokkel]
        for felt in ("knuses", "apnes", "deling"):
            a, b = mal[felt], lm[felt]
            if a is None:
                mal[felt] = b
            elif b is not None and a != b:
                mal[felt] = "motstridende"
        for f in lm["forholdsregler"]:
            if f not in mal["forholdsregler"]:
                mal["forholdsregler"] = mal["forholdsregler"] + [f]
        for v in lm["veier"]:
            if v not in mal["veier"]:
                mal["veier"] = mal["veier"] + [v]
        if not mal["spc"]:
            mal["spc"] = lm["spc"]
    return sorted(sett.values(), key=lambda x: (x["navn"].lower(), x["atc"], x["type"]))


def bygg(fest: dict) -> dict:
    """Lager de kompakte strukturene som skrives til JSON."""
    legemidler = _slaa_sammen(fest["legemidler"])
    former: list[str] = []
    veier: list[str] = []
    forholdsregler: list[str] = []

    def idx(liste, verdi):
        if verdi not in liste:
            liste.append(verdi)
        return liste.index(verdi)

    rader = []
    for lm in legemidler:
        spc = lm["spc"]
        if spc.startswith(SPC_PREFIKS):
            spc = spc[len(SPC_PREFIKS):]
        rader.append([
            lm["type"], lm["navn"], lm["varenavn"], lm["atc"], lm["atcNavn"],
            idx(former, lm["form"]),
            [idx(veier, v) for v in lm["veier"]],
            lm["knuses"], lm["apnes"], lm["deling"],
            [idx(forholdsregler, f) for f in lm["forholdsregler"]],
            spc,
            lm["virkestoff"],
        ])

    indeks = []
    tekster = []
    for i, ia in enumerate(sorted(fest["interaksjoner"], key=lambda x: x["festId"])):
        g1, g2 = ia["grupper"]
        indeks.append([i, ia["relevans"], g1["atc"], g2["atc"], g1["navn"], g2["navn"]])
        tekster.append({
            "festId": ia["festId"], "relevansTekst": ia["relevansTekst"],
            "konsekvens": ia["konsekvens"], "handtering": ia["handtering"],
            "situasjon": ia["situasjon"], "kildegrunnlag": ia["kildegrunnlag"],
        })
    uten_atc = sum(1 for ia in fest["interaksjoner"]
                   for g in ia["grupper"] if not g["atc"])

    meta = {
        "kilde": "FEST (Forskrivnings- og ekspedisjonsstøtte), Direktoratet for medisinske produkter",
        "tjeneste": FEST_URL + " (GetM30, filter=Rekvirent)",
        "hentetDato": fest["hentetDato"],
        "generert": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "lisens": "Norsk lisens for offentlige data (NLOD) 2.0",
        "lisensUrl": "https://data.norge.no/nlod/no/2.0",
        "antallLegemidler": len(rader),
        "antallInteraksjoner": len(indeks),
        "antallInteraksjonsgrupperUtenAtc": uten_atc,
        "antallAtcIkkeVurdertForInteraksjoner": len(fest.get("ikkeVurdert", [])),
        "bolkstorrelse": BOLKSTORRELSE,
        "antallTekstbolker": (len(tekster) + BOLKSTORRELSE - 1) // BOLKSTORRELSE,
        "hoppetOver": fest["hoppet"],
    }
    return {
        "meta": meta,
        "legemidler": {
            "skjema": ["type", "navn", "varenavn", "atc", "atcNavn", "form", "veier",
                       "knuses", "apnes", "deling", "forholdsregler", "spc", "virkestoff"],
            "spcPrefiks": SPC_PREFIKS,
            "former": former, "veier": veier, "forholdsregler": forholdsregler,
            "rader": rader,
        },
        "indeks": {"skjema": ["nr", "relevans", "atcGruppe1", "atcGruppe2", "navn1", "navn2"],
                   "ikkeVurdert": fest.get("ikkeVurdert", []),
                   "rader": indeks},
        "tekster": tekster,
    }


def skriv(resultat: dict, ut: Path = UT_MAPPE) -> None:
    ut.mkdir(parents=True, exist_ok=True)
    for gammel in ut.glob("interaksjoner-tekst-*.json"):
        gammel.unlink()

    def dump(navn, data):
        (ut / navn).write_text(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    dump("fest-meta.json", resultat["meta"])
    dump("legemidler.json", resultat["legemidler"])
    dump("interaksjoner-indeks.json", resultat["indeks"])
    tekster = resultat["tekster"]
    for b in range(0, len(tekster), BOLKSTORRELSE):
        dump(f"interaksjoner-tekst-{b // BOLKSTORRELSE:02d}.json", tekster[b:b + BOLKSTORRELSE])


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--last-ned", action="store_true", help="hent nytt uttrekk fra DMP først")
    p.add_argument("--xml", type=Path, default=RAA_XML)
    p.add_argument("--ut", type=Path, default=UT_MAPPE)
    a = p.parse_args(argv)
    if a.last_ned:
        last_ned(a.xml)
    if not a.xml.exists():
        print(f"Mangler {a.xml}. Kjør med --last-ned.", file=sys.stderr)
        return 1
    fest = les_fest(a.xml)
    resultat = bygg(fest)
    if resultat["meta"]["antallLegemidler"] < 1000 or resultat["meta"]["antallInteraksjoner"] < 1000:
        if a.xml == RAA_XML:
            raise FestFeil("Uventet få oppføringer i FEST-uttrekket, skriver ikke filer")
    skriv(resultat, a.ut)
    print(json.dumps(resultat["meta"], ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
