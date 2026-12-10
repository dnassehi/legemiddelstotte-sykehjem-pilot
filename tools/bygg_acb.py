#!/usr/bin/env python3
"""Bygger app/data/acb.json fra tabellene i Kiesel et al. 2018 (CC BY 4.0).

Kilde: Kiesel EK, Hopf YM, Drey M. An anticholinergic burden score for German
prescribers: score development. BMC Geriatr 2018;18:239.
doi:10.1186/s12877-018-0929-6. Fulltekst-XML fra Europe PMC (PMC6180424) ligger
i data/kilder/.

Skårene leses direkte fra tabell 1, 2 og 3 i artikkelen. Tabell 4 (samlet
oversikt) brukes som kontroll: antall legemidler per skår må stemme.

Egne tillegg (ikke fra artikkelen) ligger i tools/acb_alias.json: andre
ATC-koder for samme virkestoff, slik at norske preparater treffer. Hvert tillegg
er merket med "egetTillegg": true i resultatet.
"""
from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
KILDE = ROT / "data" / "kilder" / "kiesel2018_PMC6180424.xml"
ALIAS = ROT / "tools" / "acb_alias.json"
UT = ROT / "app" / "data" / "acb.json"

OVERSKRIFT = re.compile(r"ACB score (\d)")
ATC = re.compile(r"^[A-Z]\d{2}[A-Z]{2}\d{2}$")
# Åpenbare trykkfeil i artikkelens ATC-koder, rettet mot WHO ATC-indeks.
ATC_RETTELSER = {"B01FAF02": "B01AF02"}


def _celler(rad: str) -> list[str]:
    return [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", c))).strip()
            for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", rad, flags=re.S)]


def les_tabeller(xml: str) -> list[dict]:
    poster = []
    tabeller = re.findall(r"<table-wrap .*?</table-wrap>", xml, flags=re.S)
    for nr, tabell in enumerate(tabeller[:3], start=1):
        skaar = None
        for rad in re.findall(r"<tr.*?</tr>", tabell, flags=re.S):
            c = _celler(rad)
            if not c:
                continue
            m = OVERSKRIFT.search(c[0])
            if m and len(c) == 1:
                skaar = int(m.group(1))
                continue
            if len(c) < 2 or c[0] == "Drug":
                continue
            if skaar is None:
                raise ValueError(f"Rad uten skåroverskrift i tabell {nr}: {c}")
            atc = c[1].replace(" ", "")
            atc = ATC_RETTELSER.get(atc, atc)
            if not ATC.match(atc):
                raise ValueError(f"Ugyldig ATC-kode i tabell {nr}: {c}")
            poster.append({"navn": c[0], "atc": atc, "skaar": skaar, "tabell": nr})
    return poster


def les_tabell4(xml: str) -> dict[int, int]:
    """Teller legemidler per skår i tabell 4 (navn skilt med <p> eller linjeskift)."""
    tabell = re.findall(r"<table-wrap .*?</table-wrap>", xml, flags=re.S)[3]
    rader = re.findall(r"<tr.*?</tr>", tabell, flags=re.S)
    celler = re.findall(r"<td[^>]*>(.*?)</td>", rader[-1], flags=re.S)
    ant = []
    for c in celler:
        deler = [d for d in re.split(r"<break\s*/>|</p>|<p>", c) if re.sub(r"<[^>]+>", "", d).strip()]
        ant.append(len(deler))
    # tre første celler er skår 1 (tre kolonner), deretter skår 2 og skår 3
    return {1: sum(ant[:-2]), 2: ant[-2], 3: ant[-1]}


def bygg() -> dict:
    xml = KILDE.read_text(encoding="utf-8")
    poster = les_tabeller(xml)
    navn = [p["navn"] for p in poster]
    if len(set(navn)) != len(navn):
        raise ValueError("Samme legemiddel forekommer flere ganger i tabellene")
    per_skaar = {s: sum(1 for p in poster if p["skaar"] == s) for s in (0, 1, 2, 3)}
    kontroll = les_tabell4(xml)
    for s in (1, 2, 3):
        if kontroll[s] != per_skaar[s]:
            raise ValueError(f"Avvik mot tabell 4 for skår {s}: {kontroll[s]} mot {per_skaar[s]}")
    alias = json.loads(ALIAS.read_text(encoding="utf-8"))
    etter_navn = {p["navn"]: p for p in poster}
    brukte = {p["atc"] for p in poster}
    for a in alias["tillegg"]:
        if a["sammeSom"] not in etter_navn:
            raise ValueError(f"Alias viser til ukjent legemiddel: {a['sammeSom']}")
        if a["atc"] in brukte:
            raise ValueError(f"Alias-ATC finnes allerede: {a['atc']}")
        brukte.add(a["atc"])
        kilde = etter_navn[a["sammeSom"]]
        poster.append({"navn": kilde["navn"], "atc": a["atc"], "skaar": kilde["skaar"],
                       "tabell": kilde["tabell"], "egetTillegg": True,
                       "begrunnelse": a["begrunnelse"]})
    return {
        "kilde": "Kiesel EK, Hopf YM, Drey M. An anticholinergic burden score for German prescribers: score development. BMC Geriatr 2018;18:239.",
        "doi": "10.1186/s12877-018-0929-6",
        "url": "https://doi.org/10.1186/s12877-018-0929-6",
        "lisens": "CC BY 4.0",
        "antallPerSkaar": per_skaar,
        "poster": sorted(poster, key=lambda p: (p["atc"], p["navn"])),
    }


def main() -> int:
    data = bygg()
    UT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(data["antallPerSkaar"], len(data["poster"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
