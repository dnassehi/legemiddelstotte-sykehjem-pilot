"""Enhetstester for tools/fest_import.py og tools/bygg_acb.py.

Kjør: python3 -m unittest discover -s tests/fest -v
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROT / "tools"))
import fest_import  # noqa: E402
import bygg_acb  # noqa: E402

FIXTUR = Path(__file__).parent / "fixture_m30.xml"


class LesFest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fest = fest_import.les_fest(FIXTUR)
        cls.res = fest_import.bygg(cls.fest)

    def test_hentet_dato(self):
        self.assertEqual(self.fest["hentetDato"], "2026-01-02T03:04:05")
        self.assertEqual(self.res["meta"]["hentetDato"], "2026-01-02T03:04:05")

    def test_inaktive_hoppes_over(self):
        navn = [l["navn"] for l in self.fest["legemidler"]]
        self.assertNotIn("Utgått tab 400 mg", navn)
        self.assertEqual(self.fest["hoppet"]["inaktive"], 2)
        self.assertEqual(len(self.fest["interaksjoner"]), 2)

    def test_merkevare_og_virkestoff(self):
        typer = {l["navn"]: l["type"] for l in self.fest["legemidler"]}
        self.assertEqual(typer["Testvarin tab 2,5 mg"], "M")
        self.assertEqual(typer["Ibuprofen tab 400 mg"], "V")

    def test_virkestoffnavn_slaas_opp(self):
        forste = self.fest["legemidler"][0]
        self.assertEqual(forste["virkestoff"], ["Warfarin"])

    def test_administrering_leses(self):
        forste = self.fest["legemidler"][0]
        self.assertEqual(forste["veier"], ["Oral bruk"])
        self.assertEqual(forste["knuses"], "ja")
        self.assertEqual(forste["deling"], "delbar_2")
        self.assertEqual(forste["forholdsregler"], ["Tas til samme tid hver dag"])
        self.assertTrue(forste["spc"].endswith("00-0001.pdf"))

    def test_ukjent_knusekode_blir_ukjent(self):
        aprofen = [l for l in self.fest["legemidler"] if l["navn"].startswith("Aprofen")][0]
        self.assertEqual(aprofen["knuses"], "ukjent")
        self.assertIsNone(aprofen["deling"])

    def test_like_oppforinger_slaas_sammen_og_motstrid_merkes(self):
        rader = self.res["legemidler"]["rader"]
        test = [r for r in rader if r[1] == "Testvarin tab 2,5 mg"]
        self.assertEqual(len(test), 1)
        skjema = self.res["legemidler"]["skjema"]
        post = dict(zip(skjema, test[0]))
        self.assertEqual(post["knuses"], "motstridende")
        self.assertEqual(post["deling"], "delbar_2")
        regler = [self.res["legemidler"]["forholdsregler"][i] for i in post["forholdsregler"]]
        self.assertEqual(sorted(regler), ["Svelges hel", "Tas til samme tid hver dag"])
        self.assertEqual(post["spc"], "00-0001.pdf")

    def test_antall_legemidler(self):
        self.assertEqual(self.res["meta"]["antallLegemidler"], 3)

    def test_interaksjon_tekst_uendret(self):
        tekst = {t["festId"]: t for t in self.res["tekster"]}
        self.assertEqual(tekst["ID_INT_B"]["konsekvens"], "Økt blødningsrisiko & mer.")
        self.assertEqual(tekst["ID_INT_B"]["handtering"], "Unngå kombinasjonen.")
        self.assertEqual(tekst["ID_INT_B"]["kildegrunnlag"], "Interaksjonsstudier")
        self.assertEqual(tekst["ID_INT_A"]["situasjon"], "Gjelder peroral bruk.")

    def test_interaksjonsindeks_og_tekst_har_samme_rekkefolge(self):
        rader = self.res["indeks"]["rader"]
        self.assertEqual([r[0] for r in rader], [0, 1])
        self.assertEqual(self.res["tekster"][0]["festId"], "ID_INT_A")
        self.assertEqual(self.res["tekster"][1]["festId"], "ID_INT_B")
        self.assertEqual(rader[1][1], "1")
        self.assertEqual(rader[1][2], ["B01AA03"])
        self.assertEqual(rader[1][3], ["M01AE01", "M01A"])  # duplikat fjernet
        self.assertEqual(rader[1][5], "NSAID")
        self.assertEqual(rader[1][4], "Warfarin")

    def test_substans_uten_atc_telles(self):
        self.assertEqual(self.res["indeks"]["rader"][0][3], [])
        self.assertEqual(self.res["meta"]["antallInteraksjonsgrupperUtenAtc"], 1)

    def test_ikke_vurdert(self):
        self.assertEqual(self.res["indeks"]["ikkeVurdert"], [["N05CM11", "Bromider"]])
        self.assertEqual(self.fest["hoppet"]["ufullstendige"], 0)

    def test_lisens_i_meta(self):
        self.assertIn("NLOD", self.res["meta"]["lisens"])

    def test_skriv_lager_filer_og_bolker(self):
        with tempfile.TemporaryDirectory() as d:
            ut = Path(d)
            (ut / "interaksjoner-tekst-99.json").write_text("[]")
            fest_import.skriv(self.res, ut)
            navn = sorted(p.name for p in ut.iterdir())
            self.assertEqual(navn, ["fest-meta.json", "interaksjoner-indeks.json",
                                    "interaksjoner-tekst-00.json", "legemidler.json"])
            tekst = json.loads((ut / "interaksjoner-tekst-00.json").read_text(encoding="utf-8"))
            self.assertEqual(len(tekst), 2)

    def test_feilkode_stopper_import(self):
        with tempfile.TemporaryDirectory() as d:
            sti = Path(d) / "feil.xml"
            sti.write_text(FIXTUR.read_text(encoding="utf-8").replace('Returkode V="1"', 'Returkode V="0"'), encoding="utf-8")
            with self.assertRaises(fest_import.FestFeil):
                fest_import.les_fest(sti)

    def test_manglende_dato_stopper_import(self):
        with tempfile.TemporaryDirectory() as d:
            sti = Path(d) / "feil.xml"
            tekst = FIXTUR.read_text(encoding="utf-8")
            a, b = tekst.index("<HentetDato"), tekst.index("</HentetDato>") + len("</HentetDato>")
            sti.write_text(tekst[:a] + tekst[b:], encoding="utf-8")
            with self.assertRaises(fest_import.FestFeil):
                fest_import.les_fest(sti)


class Acb(unittest.TestCase):
    def test_bygg_stemmer_med_tabell_4(self):
        data = bygg_acb.bygg()
        self.assertEqual(data["antallPerSkaar"], {0: 22, 1: 104, 2: 18, 3: 29})
        self.assertEqual(data["lisens"], "CC BY 4.0")

    def test_publisert_fil_er_lik_ny_bygging(self):
        fil = json.loads((ROT / "app" / "data" / "acb.json").read_text(encoding="utf-8"))
        self.assertEqual(fil, json.loads(json.dumps(bygg_acb.bygg())))

    def test_atc_koder_er_unike(self):
        atc = [p["atc"] for p in bygg_acb.bygg()["poster"]]
        self.assertEqual(len(atc), len(set(atc)))


class PublisertFest(unittest.TestCase):
    """Kontroll av de genererte filene i app/data (hoppes over hvis de mangler)."""

    def setUp(self):
        self.mappe = ROT / "app" / "data"
        if not (self.mappe / "fest-meta.json").exists():
            self.skipTest("app/data er ikke bygget")

    def test_samsvar_mellom_meta_indeks_og_tekst(self):
        meta = json.loads((self.mappe / "fest-meta.json").read_text(encoding="utf-8"))
        indeks = json.loads((self.mappe / "interaksjoner-indeks.json").read_text(encoding="utf-8"))
        self.assertEqual(len(indeks["rader"]), meta["antallInteraksjoner"])
        self.assertEqual([r[0] for r in indeks["rader"]], list(range(meta["antallInteraksjoner"])))
        antall = 0
        for b in range(meta["antallTekstbolker"]):
            antall += len(json.loads((self.mappe / f"interaksjoner-tekst-{b:02d}.json").read_text(encoding="utf-8")))
        self.assertEqual(antall, meta["antallInteraksjoner"])
        self.assertGreater(meta["antallLegemidler"], 5000)
        self.assertGreater(meta["antallInteraksjoner"], 5000)


if __name__ == "__main__":
    unittest.main()
