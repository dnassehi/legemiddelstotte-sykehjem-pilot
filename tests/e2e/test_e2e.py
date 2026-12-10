"""Ende-til-ende-tester i headless Chromium (Playwright).

Kjør lokalt (starter egen statisk server):
    python3 tests/e2e/test_e2e.py
Mot publisert side:
    BASE_URL=https://nassehi.no/legemiddelpilot/ python3 tests/e2e/test_e2e.py

Krever: pip install playwright && playwright install chromium
"""
import functools
import http.server
import os
import sys
import threading
import unittest
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROT = Path(__file__).resolve().parent.parent.parent
BASE_URL = os.environ.get("BASE_URL")
BANNER = ["PILOT", "Ikke til klinisk bruk", "ikke CE-merket medisinsk utstyr", "Ikke legg inn personopplysninger", "konstruerte kasus"]


class Stille(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class E2E(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = None
        if BASE_URL:
            cls.url = BASE_URL if BASE_URL.endswith("/") else BASE_URL + "/"
        else:
            handler = functools.partial(Stille, directory=str(ROT / "app"))
            cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
            threading.Thread(target=cls.server.serve_forever, daemon=True).start()
            cls.url = f"http://127.0.0.1:{cls.server.server_address[1]}/"
        cls.vert = urlparse(cls.url).netloc
        cls.pw = sync_playwright().start()
        cls.nettleser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.nettleser.close()
        cls.pw.stop()
        if cls.server:
            cls.server.shutdown()

    def setUp(self):
        self.kontekst = self.nettleser.new_context(viewport={"width": 1300, "height": 900}, locale="nb-NO")
        self.side = self.kontekst.new_page()
        self.feil = []
        self.foresporsler = []
        self.side.on("pageerror", lambda e: self.feil.append(str(e)))
        self.side.on("console", lambda m: self.feil.append(m.text) if m.type == "error" else None)
        self.side.on("request", lambda r: self.foresporsler.append(r))
        self.side.goto(self.url)
        self.side.wait_for_selector("html[data-klar='ja']", timeout=30000)

    def tearDown(self):
        self.kontekst.close()

    # hjelpere
    def aapne(self):
        self.side.check("#port-kryss")
        self.side.click("#port-knapp")

    def kjor(self):
        self.side.click("#analyser-knapp")
        self.side.wait_for_selector("#res-sammendrag")

    def regler(self):
        return [a.get_attribute("data-regel") for a in self.side.query_selector_all("article.funn")]

    def legg_til(self, sok, navn):
        self.side.fill("#lm-sok", sok)
        self.side.locator("#lm-treff li", has_text=navn).first.dispatch_event("mousedown")
        self.side.wait_for_selector(f"tr[data-lm='{navn}']")

    # tester
    def test_01_port_sperrer_til_bekreftelse(self):
        s = self.side
        self.assertTrue(s.is_visible("#port"))
        self.assertFalse(s.is_visible("#hoved"))
        self.assertTrue(s.is_disabled("#port-knapp"))
        tekst = s.inner_text("#port")
        for krav in ["Ikke til klinisk bruk", "ikke CE-merket medisinsk utstyr", "Ikke legg inn personopplysninger", "konstruerte kasus", "Claude Fable 5.2"]:
            self.assertIn(krav, tekst)
        self.aapne()
        self.assertFalse(s.is_visible("#port"))
        self.assertTrue(s.is_visible("#hoved"))

    def test_02_banner_alltid_synlig(self):
        s = self.side
        banner = s.inner_text("#pilotbanner")
        for krav in BANNER:
            self.assertIn(krav, banner)
        self.assertTrue(s.is_visible("#pilotbanner"))
        self.aapne()
        s.select_option("#demovalg", "demo-a")
        self.kjor()
        s.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        boks = s.locator("#pilotbanner").bounding_box()
        self.assertLessEqual(abs(boks["y"]), 1, "banneret skal stå øverst i vinduet også etter rulling")
        for b in s.locator("#resultat .rapport-banner").all():
            self.assertIn("Ikke til klinisk bruk", b.inner_text())
        self.assertEqual(s.locator("#resultat .rapport-banner").count(), 2)

    def test_03_noindex_og_csp(self):
        s = self.side
        self.assertIn("noindex", s.get_attribute("meta[name=robots]", "content"))
        csp = s.get_attribute("meta[http-equiv='Content-Security-Policy']", "content")
        self.assertIn("default-src 'none'", csp)
        self.assertIn("connect-src 'self'", csp)

    def test_04_demokasus_a(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-a")
        self.assertEqual(self.side.locator("#lm-rader tr").count(), 12)
        self.kjor()
        r = self.regler()
        for forventet in ["STOPPFrail-B1", "STOPPFrail-B2", "STOPPFrail-D1", "STOPPFrail-D2", "STOPPFrail-G3", "STOPPFrail-H2", "NYRE-memantin", "ACB-sum", "FALL-oversikt", "TID-oversikt"]:
            self.assertIn(forventet, r)
        self.assertTrue(any(x.startswith("INT-") for x in r))
        self.assertIn("Dette er ikke sjekket", self.side.inner_text("#res-ikke-sjekket"))
        self.assertIn("Fravær av funn betyr ikke", self.side.inner_text("#res-varsler"))
        self.assertIn("STOPPFrail-A2", self.side.inner_text("#stoppfrail-manuelle"))
        funn = self.side.locator("article.funn[data-regel='STOPPFrail-B1']")
        tekst = funn.inner_text()
        for del_ in ["Regel-ID: STOPPFrail-B1", "Utløst av", "Simvastatin Bluefish tab 20 mg (ATC C10AA01)", "Begrunnelse", "Kilde"]:
            self.assertIn(del_, tekst)
        self.assertEqual(funn.locator("a").first.get_attribute("href"), "https://doi.org/10.1093/ageing/afaa159")
        self.assertEqual(self.feil, [])

    def test_05_demokasus_b_nyre_og_dysfagi(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-b")
        self.kjor()
        r = self.regler()
        for forventet in ["NYRE-metformin", "NYRE-sitagliptin", "NYRE-apiksaban", "NYRE-pregabalin", "STOPPFrail-H1", "STOPPFrail-I1"]:
            self.assertIn(forventet, r)
        self.assertTrue(any(x.startswith("DYS-") for x in r))
        met = self.side.locator("article.funn[data-regel='NYRE-metformin']").inner_text()
        self.assertIn("1000 mg", met)
        self.assertIn("høyere enn grensen", met)
        self.assertIn("Kreatininclearance (Cockcroft-Gault): 25 ml/min", self.side.inner_text("#modul-nyre"))
        self.assertEqual(self.feil, [])

    def test_06_demokasus_c_mangler_og_fritekst(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-c")
        self.kjor()
        r = self.regler()
        self.assertIn("STOPPFrail-inngang", r)
        self.assertFalse(any(x.startswith("STOPPFrail-") and x != "STOPPFrail-inngang" for x in r))
        self.assertIn("DYS-sonde", r)
        self.assertIn("NYRE-nitrofurantoin-mangler", r)
        varsler = self.side.inner_text("#res-varsler")
        self.assertIn("Johannesurt (naturmiddel)", varsler)
        self.assertIn("IKKE sjekket", varsler)
        self.assertIn("STOPPFrail er ikke vurdert", varsler)
        hoy = self.side.locator("article.funn[data-niva='hoy']")
        self.assertGreaterEqual(hoy.count(), 1, "warfarin og ibuprofen skal gi interaksjon som bør unngås")
        self.assertIn("Klinisk konsekvens:", hoy.first.inner_text())

    def test_07_tomt_kasus_gir_varsler_ikke_alt_trygt(self):
        self.aapne()
        self.kjor()
        varsler = self.side.inner_text("#res-varsler")
        self.assertIn("Ingen legemidler er lagt inn", varsler)
        self.assertIn("eGFR mangler", varsler)
        hele = self.side.inner_text("#resultat").lower()
        for forbudt in ["alt er trygt", "ingen problemer funnet", "ingen funn. listen", "alt i orden"]:
            self.assertNotIn(forbudt, hele)
        self.assertIn("betyr ikke at det ikke finnes problemer", hele)

    def test_08_sok_legg_til_og_fjern(self):
        self.aapne()
        self.legg_til("marev", "Marevan tab 2,5 mg")
        self.legg_til("ibuprofen", "Ibux tab 400 mg")
        self.assertEqual(self.side.locator("#lm-rader tr").count(), 2)
        self.kjor()
        self.assertTrue(any(x.startswith("INT-") for x in self.regler()))
        self.side.click("tr[data-lm='Ibux tab 400 mg'] button")
        self.assertEqual(self.side.locator("#lm-rader tr").count(), 1)
        self.assertTrue(self.side.is_visible("#utdatert"))

    def test_09_fritekst_merkes_tydelig(self):
        self.aapne()
        self.side.fill("#lm-sok", "Hjemmelaget mikstur")
        self.side.click("#fritekst-knapp")
        self.assertIn("Blir ikke sjekket", self.side.inner_text("#lm-rader"))
        self.kjor()
        self.assertIn("Hjemmelaget mikstur", self.side.inner_text("#res-varsler"))

    def test_10_endring_etter_analyse_merker_resultatet_utdatert(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-a")
        self.kjor()
        self.assertFalse(self.side.is_visible("#utdatert"))
        self.side.fill("#alder", "70")
        self.assertTrue(self.side.is_visible("#utdatert"))
        self.kjor()
        self.assertFalse(self.side.is_visible("#utdatert"))

    def test_11_tom_skjema_fjerner_resultat(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-a")
        self.kjor()
        self.side.click("#tom-knapp")
        self.assertFalse(self.side.is_visible("#resultat"))
        self.assertEqual(self.side.locator("#lm-rader tr").count(), 0)
        self.assertEqual(self.side.input_value("#alder"), "")

    def test_12_ingen_lagring_og_ingen_eksterne_kall(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-b")
        self.kjor()
        lagring = self.side.evaluate("[localStorage.length, sessionStorage.length, document.cookie.length]")
        self.assertEqual(lagring, [0, 0, 0])
        for r in self.foresporsler:
            self.assertEqual(urlparse(r.url).netloc, self.vert, f"eksternt kall: {r.url}")
            self.assertEqual(r.method, "GET")
            self.assertIsNone(r.post_data)
            self.assertNotIn("?", r.url, "ingen kasusdata i adresser")

    def test_13_utskrift_har_banner_og_skjuler_skjema(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-a")
        self.kjor()
        self.side.emulate_media(media="print")
        self.assertTrue(self.side.is_visible("#pilotbanner"))
        self.assertTrue(self.side.locator("#resultat .rapport-banner").first.is_visible())
        self.assertFalse(self.side.is_visible("#skjema"))
        self.assertFalse(self.side.is_visible("#skriv-ut"))
        self.assertTrue(self.side.is_visible("#res-ikke-sjekket"))
        pdf = self.side.pdf()
        self.assertGreater(len(pdf), 20000)

    def test_14_utskrift_uten_bekreftelse_viser_fortsatt_banner(self):
        self.side.emulate_media(media="print")
        self.assertTrue(self.side.is_visible("#pilotbanner"))

    def test_15_mobilbredde_fungerer(self):
        self.side.set_viewport_size({"width": 390, "height": 800})
        self.aapne()
        self.side.select_option("#demovalg", "demo-b")
        self.kjor()
        self.assertTrue(self.side.is_visible("#pilotbanner"))
        bredde = self.side.evaluate("document.documentElement.scrollWidth")
        self.assertLessEqual(bredde, 395, "siden skal ikke rulle sidelengs på mobil")

    def test_16_kombinasjonspreparat_og_munnsmeltende_film(self):
        # Falsk trygghet: kombinasjonspreparat skal gi synlig varsel i nyremodulen,
        # og systemisk kortikosteroid som film i munnen skal fanges av STOPPFrail G5.
        self.aapne()
        self.side.select_option("#demovalg", "demo-a")
        self.legg_til("janumet", "Janumet tab 50 mg/1000 mg")
        self.legg_til("zeqmelit", "Zeqmelit munnsmeltende film 4 mg")
        self.kjor()
        r = self.regler()
        self.assertIn("NYRE-kombinasjon-A10BD07", r)
        self.assertIn("STOPPFrail-G5", r)
        kombi = self.side.locator("article.funn[data-regel='NYRE-kombinasjon-A10BD07']").inner_text()
        self.assertIn("ikke vurdert", kombi)
        self.assertIn("ikke dekket av nyrereglene", self.side.inner_text("#res-varsler"))

    def rad(self, navn):
        return self.side.locator(f"tr[data-lm='{navn}']")

    def test_17_intervall_kan_velges_og_skjuler_dognfelt(self):
        self.aapne()
        self.legg_til("alendronat sandoz", "Alendronat Sandoz tab 70 mg")
        rad = self.rad("Alendronat Sandoz tab 70 mg")
        valg = rad.locator("select[data-felt='intervall']")
        self.assertEqual(valg.locator("option").all_inner_texts(),
                         ["Daglig", "Hver 3. dag", "Ukentlig", "Hver 2. uke", "Månedlig", "Hver 3. måned", "Hver 6. måned", "Årlig"])
        self.assertEqual(rad.locator("input[data-tid]").count(), 5)
        valg.select_option("uke")
        rad = self.rad("Alendronat Sandoz tab 70 mg")
        self.assertEqual(rad.locator("input[data-tid]").count(), 0)
        self.assertEqual(rad.locator("input[data-felt='dogn']").count(), 0)
        self.assertIn("Gjelder ikke", rad.inner_text())
        rad.locator("input[data-felt='mengde']").fill("1 tab")
        rad.locator("input[data-felt='intervallDetalj']").fill("mandag")
        self.legg_til("selo-zok", "Selo-Zok depottab 50 mg")
        self.rad("Selo-Zok depottab 50 mg").locator("input[data-tid='morgen']").fill("1 tab")
        self.kjor()
        r = self.regler()
        self.assertIn("DOS-oversikt", r)
        self.assertFalse(any(x.startswith("TID-mangler") for x in r))
        self.assertFalse(any(x.startswith("DOS-alendronat70") for x in r))
        self.assertTrue(any(x.startswith("TID-adskilt-ikkedaglig") for x in r))
        egen = self.side.inner_text("#ikke-daglige")
        self.assertIn("Ukentlig", egen)
        self.assertIn("Alendronat Sandoz tab 70 mg: 1 tab (mandag)", egen)
        dogn = self.side.inner_text("#modul-tidspunkt table.tidstabell")
        self.assertNotIn("Alendronat", dogn)
        self.assertIn("Selo-Zok", dogn)
        self.assertIn("1 tidspunkter per døgn", self.side.inner_text("article.funn[data-regel='TID-oversikt']"))
        # Ved behov har ikke intervall.
        self.rad("Alendronat Sandoz tab 70 mg").locator("select[data-felt='fast']").select_option("behov")
        self.assertFalse(self.rad("Alendronat Sandoz tab 70 mg").locator("select[data-felt='intervall']").is_visible())
        self.assertEqual(self.feil, [])

    def test_18_metotreksat_daglig_gir_sikkerhetsvarsel(self):
        self.aapne()
        self.legg_til("methotrexate orion", "Methotrexate Orion tab 2,5 mg")
        self.rad("Methotrexate Orion tab 2,5 mg").locator("input[data-tid='morgen']").fill("1 tab")
        self.kjor()
        varsel = self.side.locator("article.funn[data-niva='advarsel']")
        self.assertEqual(varsel.count(), 1)
        tekst = varsel.inner_text()
        for del_ in ["Sikkerhetsvarsel", "Metotreksat er ikke ført som ukentlig dosering", "kun gis én gang i uken", "dødsfall", "Preparatomtale Methotrexate Orion"]:
            self.assertIn(del_, tekst)
        self.assertIn("Sikkerhetsvarsel: Metotreksat", self.side.inner_text("#res-varsler"))
        self.assertIn("Sikkerhetsvarsel: 1", self.side.inner_text("#res-sammendrag"))
        # Første funn på siden er sikkerhetsvarselet.
        self.assertEqual(self.side.locator("article.funn").first.get_attribute("data-niva"), "advarsel")
        # Rett intervallet: resultatet merkes utdatert, og ny kjøring gir ikke varsel.
        self.rad("Methotrexate Orion tab 2,5 mg").locator("select[data-felt='intervall']").select_option("uke")
        self.assertTrue(self.side.locator("#utdatert").is_visible())
        self.kjor()
        self.side.wait_for_function("document.querySelector('#utdatert').hidden")
        self.assertEqual(self.side.locator("article.funn[data-niva='advarsel']").count(), 0)
        self.assertIn("Sikkerhetsvarsel: 0", self.side.inner_text("#res-sammendrag"))
        self.assertEqual(self.feil, [])

    def test_19_demokasus_d_denosumab_og_egen_oversikt(self):
        self.aapne()
        self.side.select_option("#demovalg", "demo-d")
        self.assertEqual(self.side.locator("#lm-rader tr").count(), 8)
        self.assertEqual(self.rad("Prolia inj, oppl 60 mg").locator("select[data-felt='intervall']").input_value(), "mnd6")
        self.kjor()
        r = self.regler()
        for forventet in ["DOS-oversikt", "STOPPFrail-G3", "STOPPFrail-G2", "STOPPFrail-I1", "FALL-oversikt", "TID-oversikt"]:
            self.assertIn(forventet, r)
        self.assertNotIn("STOPPFrail-J2", r)
        varsel = self.side.locator("article.funn[data-niva='advarsel']")
        self.assertEqual(varsel.count(), 1)
        tekst = varsel.inner_text()
        for del_ in ["Denosumab", "skal ikke seponeres", "rebound", "STOPPFrail-G3", "Preparatomtale Prolia", "Norsk legemiddelhåndbok"]:
            self.assertIn(del_, tekst)
        self.assertIn("DOS-denosumab-seponering", self.side.locator("article.funn[data-regel='STOPPFrail-G3']").inner_text())
        egen = self.side.inner_text("#ikke-daglige")
        for del_ in ["Ukentlig", "Hver 3. måned", "Hver 6. måned", "Prolia", "Methotrexate Orion", "Norspan", "Ozempic", "Benferol", "Vitamin B12"]:
            self.assertIn(del_, egen)
        dogn = self.side.inner_text("#modul-tidspunkt table.tidstabell")
        for del_ in ["Prolia", "Methotrexate", "Norspan", "Ozempic"]:
            self.assertNotIn(del_, dogn)
        self.assertIn("Fast, hver 6. måned", self.side.locator("#res-kasus").text_content())
        self.assertEqual(self.feil, [])

    def test_20_aktuelle_preparater_kan_velges_fra_listen(self):
        self.aapne()
        for sok, navn in [("prolia", "Prolia inj, oppl 60 mg"), ("aclasta", "Aclasta inf, oppl 5 mg/100 ml"),
                          ("ozempic", "Ozempic inj, oppl 0,5 mg"), ("norspan", "Norspan depotplaster 10 mikrog/time"),
                          ("durogesic", "Durogesic depotplaster 25 mikrog/time"), ("vitamin b12 depot", "Vitamin B12 depot Orifarm inj, oppl 1 mg/ml"),
                          ("benferol", "Benferol kaps 5600 IU"), ("xeplion", "Xeplion"), ("methotrexate", "Methotrexate Orion tab 2,5 mg")]:
            self.side.fill("#lm-sok", sok)
            self.side.locator("#lm-treff li", has_text=navn).first.dispatch_event("mousedown")
        self.assertEqual(self.side.locator("#lm-rader tr").count(), 9)
        self.assertEqual(self.side.locator("#lm-rader .lm-ukjent").count(), 0)
        # Depotinjeksjon ført daglig gir rimelighetskontroll, fentanylplaster ført daglig gir merknad.
        self.kjor()
        r = self.regler()
        self.assertTrue(any(x.startswith("DOS-depotform-daglig") for x in r))
        self.assertTrue(any(x.startswith("DOS-fentanylplaster-intervall") for x in r))
        self.assertTrue(any(x.startswith("DOS-denosumab-seponering") for x in r))
        self.assertEqual(self.feil, [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
