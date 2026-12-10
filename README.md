# Legemiddelstøtte sykehjem, pilot

> **PILOT. Ikke til klinisk bruk.** Dette er ikke CE-merket medisinsk utstyr. Ikke legg inn personopplysninger. Bruk kun konstruerte kasus.

Regelbasert gjennomgang av legemiddellisten til konstruerte sykehjemskasus. Piloten er laget for å vise hvordan et slikt verktøy kan bygges åpent og etterprøvbart, som grunnlag for faglig og teknisk diskusjon, blant annet med HelseVest IKT.

- Publisert pilot: https://nassehi.no/legemiddelpilot/ (ikke indeksert av søkemotorer)
- Bestiller og faglig kontakt: Damoun Nassehi, allmennlege og førsteamanuensis
- Kode, regelutkast og dokumentasjon er laget med KI (Claude Fable 5.2, Anthropic) i desember 2026. **Innholdet er ikke klinisk kvalitetssikret.**

## 1. Formål

Sykehjemspasienter med kort forventet levetid bruker ofte mange legemidler. Piloten undersøker om en ren regelmotor, uten språkmodell, kan gi legen en ryddig og kildebelagt oversikt før en legemiddelgjennomgang:

1. **Legemiddelgjennomgang:** STOPPFrail versjon 2, interaksjoner fra FEST, nyrefunksjon mot preparatomtale, antikolinerg belastning og legemidler som kan øke fallrisiko.
2. **Administrasjonstidspunkter og doseringsintervall:** oversikt over når legemidlene gis, og forsiktige merknader om samling. Legemidler som gis ukentlig, månedlig eller sjeldnere, har eget intervall og egen oversikt. Noen få sikkerhetsvarsler er knyttet til intervall og seponering. Ingen forslag om doseendring.
3. **Administrering ved svelgevansker:** det FEST oppgir om knusing, åpning og deling, med henvisning til Knuse-/delelisten ved Oslo universitetssykehus for resten.

Hvert funn viser regel-ID, hvilke opplysninger som utløste regelen, begrunnelse og kilde med lenke. Rapporten sier alltid hva som ikke er sjekket.

## 2. Status og begrensninger

| | |
|---|---|
| Status | Teknisk pilot, versjon 0.2.0-pilot |
| Klinisk bruk | Nei. Skal ikke brukes i behandling av pasienter |
| Regulatorisk | Ikke CE-merket. Ingen samsvarsvurdering er gjort |
| Personopplysninger | Skal ikke legges inn. Piloten har ingen felt for navn eller fødselsnummer |
| Kvalitetssikring | Regler kontrollert mot kildene av KI i to runder, se [docs/KONTROLLRUNDE.md](docs/KONTROLLRUNDE.md). Ingen kliniker har godkjent innholdet |
| Datagrunnlag | FEST-uttrekk datert 24.11.2026. Oppdateres ikke automatisk |

Viktigste begrensninger:

- Piloten finner bare det reglene dekker. **Fravær av funn betyr ikke at legemiddellisten er trygg.**
- Reglene bygger på ATC-kode. Dose, styrke, administrasjonsvei, varighet og indikasjon vurderes i liten grad. Kriterier som avhenger av varighet eller indikasjon vises derfor som "betinget".
- Nyrefunksjon er bare sjekket for elleve virkestoff (se regelkatalogen).
- Den antikolinerge skalaen er utviklet for Tyskland og dekker ikke alle norske legemidler.
- Underbehandling (START), leverfunksjon, QT-tid, elektrolytter og allergier er ikke dekket.
- Legemidler lagt inn som fritekst, og preparater uten ATC-kode i FEST, blir ikke sjekket. De varsles tydelig.

Fullstendig liste: [docs/REGELKATALOG.md](docs/REGELKATALOG.md), avsnitt 8, og [avsnitt 9](#9-kjente-mangler) under.

## 3. Arkitektur

```
Nettleser
  index.html + css/stil.css
  js/ui.js ............... skjema, søk, visning, utskrift
  js/motor.js ............ kjører alle regelmoduler og samler funn
  js/regler/*.js ......... én modul per regelsett (rene funksjoner)
  js/kjerne/intervall.js . doseringsintervall og vern mot at ukedose leses som døgndose
  js/kjerne/*.js ......... nyreberegning og felles hjelpere
  js/katalog.js .......... søk og utpakking av FEST-data
  js/data.js ............. eneste sted med nettkall (egne JSON-filer)
  data/*.json ............ FEST-uttrekk og antikolinerg skala

Byggetid (utviklermaskin)
  tools/fest_import.py ... FEST M30 (XML) -> app/data/*.json
  tools/bygg_acb.py ...... Kiesel 2018 (XML) -> app/data/acb.json
  tools/lag_regelkatalog.mjs -> docs/REGELKATALOG.md
```

Sentrale valg:

- **Ren statisk app.** HTML, JavaScript (ES-moduler) og JSON. Ingen server, ingen database, ingen innlogging, ingen byggekjede og ingen tredjepartsbiblioteker i appen.
- **Ingen språkmodell.** Alle opplysninger legges inn i strukturerte felt, så det er ikke behov for tekstanalyse. Resultatet er deterministisk: samme inndata gir samme funn.
- **Ingen data forlater nettleseren.** Appen henter bare sine egne statiske filer. Den bruker ikke localStorage, sessionStorage, informasjonskapsler eller analyseverktøy. Kasuset forsvinner når fanen lukkes.
- **Stram Content Security Policy:** `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'`. Ingen innebygde skript eller stiler. All dynamisk tekst settes med `textContent`.
- **Regler som data og rene funksjoner.** Regeldefinisjonene ligger samlet per modul, og regelkatalogen genereres fra koden.
- **Synlig usikkerhet.** Manglende opplysninger gir egne funn på nivået "ikke vurdert". Hvis opplysninger endres etter kjøring, merkes resultatet som utdatert.
- **Bekreftelse før bruk** og fast banner på alle visninger og i utskrift.

Interaksjonsdata lastes i to trinn: en indeks med ATC-grupper (ca. 1,3 MB) ved oppstart, og tekstene i bolker på 400 interaksjoner ved behov.

### Hvis en språkmodell skal legges til senere

Se [docs/SPRAKMODELL.md](docs/SPRAKMODELL.md). Kort oppsummert: en API-nøkkel kan aldri ligge i klientkode, så tekstanalyse krever en server mellom nettleser og modell. Språkmodellen bør bare brukes til å foreslå strukturerte inndata som brukeren bekrefter, mens regelmotoren fortsatt avgjør funnene.

## 4. Datakilder, lisens og versjon

| Kilde | Brukes til | Lisens | Versjon |
|---|---|---|---|
| FEST (Forskrivnings- og ekspedisjonsstøtte), Direktoratet for medisinske produkter (DMP). Åpen SOAP-tjeneste `GetM30`, filter `Rekvirent` | Legemiddelliste, ATC, legemiddelform, knusing/deling, forholdsregler ved inntak, lenke til preparatomtale, interaksjoner | Norsk lisens for offentlige data (NLOD) 2.0, slik datasettet er registrert på data.norge.no | Uttrekk datert 24.11.2026 |
| Curtin D, Gallagher P, O'Mahony D. STOPPFrail version 2. Age Ageing 2021;50(2):465-471. doi:10.1093/ageing/afaa159 | STOPPFrail-kriteriene og inngangskriteriene | Opphavsrettslig beskyttet (Oxford University Press). Kriteriene er gjengitt med egne ord, originalteksten er ikke kopiert | Versjon 2 |
| Preparatomtaler (SPC) fra DMP og EMA for elleve virkestoff | Nyrefunksjonsgrenser | Offentlige dokumenter. Bare enkeltgrenser er gjengitt, med lenke | Lastet ned 10.12.2026 |
| Kiesel EK, Hopf YM, Drey M. BMC Geriatr 2018;18:239. doi:10.1186/s12877-018-0929-6 | Antikolinerg skår | CC BY 4.0. Fulltekst-XML ligger i `data/kilder/` | 2018 |
| Seppala LJ et al. STOPPFall. Age Ageing 2021;50(4):1189-1199. doi:10.1093/ageing/afaa249 | Legemiddelklasser som kan øke fallrisiko | CC BY-NC-ND 4.0. Klassene er gjengitt med egne ord, artikkelen er ikke kopiert | 2021 |
| Levey AS et al. Ann Intern Med 2009;150:604-612 | CKD-EPI 2009-formelen | Formel | 2009 |
| Knuse-/delelisten, Oslo universitetssykehus (eHåndbok, dok. 10301) | Bare lenket til. Ikke kopiert | | |

Attribusjon for FEST: *Inneholder data under Norsk lisens for offentlige data (NLOD) tilgjengeliggjort av Direktoratet for medisinske produkter.*

Lisensopplysningen for FEST er hentet fra Felles datakatalog (data.norge.no), der metadata sist ble endret i 2020. DMPs egne sider oppgir ingen lisens. Vilkårene bør bekreftes med DMP (fest@dmp.no) før eventuell videre bruk.

Ikke brukt: Norsk legemiddelhåndbok, Felleskatalogen, interaksjoner.no og Knuse-/delelistens innhold. Ingen tekst er kopiert derfra.

## 5. Regelkatalog

Fullstendig katalog med regel-ID, regeltekst, ATC-kobling og kilde: **[docs/REGELKATALOG.md](docs/REGELKATALOG.md)**.

| Modul | Antall regler | Kilde |
|---|---|---|
| STOPPFrail versjon 2 | 21 automatiske og 4 som alltid overlates til legen (alle 25 kriterier er omtalt) | Curtin 2021 |
| Interaksjoner | 11 159 interaksjoner i FEST, vises uendret | DMP via FEST |
| Nyrefunksjon | 11 virkestoff, 26 doseintervaller og 3 tilleggsregler | Preparatomtaler |
| Antikolinerg belastning | 184 ATC-koder: 151 legemidler fra artikkelen med skår 1 til 3, 22 med skår 0, og 11 egne ATC-tillegg for samme virkestoff | Kiesel 2018 |
| Fallrisiko | 14 legemiddelklasser | STOPPFall |
| Doseringsintervall og sikkerhetsvarsler | 7 kildebelagte regler, oversikt og 1 rimelighetskontroll | Preparatomtaler, Norsk legemiddelhåndbok |
| Administrasjonstidspunkter | 6 regeltyper | FEST |
| Svelgevansker | 2 regeltyper | FEST |

Koblingen fra kriterier og klasser til ATC-koder er pilotens egen og er ikke hentet fra kildene. `node tools/atc_oversikt.mjs` lister nøyaktig hvilke virkestoff i FEST hver regel treffer.

### Doseringsintervall (versjon 0.2.0)

Hvert faste legemiddel har et doseringsintervall: daglig (standard), hver 3. dag, ukentlig, hver 2. uke, månedlig, hver 3. måned, hver 6. måned eller årlig. For legemidler som ikke gis daglig, erstattes klokkeslettfeltene av "mengde per gang" og et valgfritt fritekstfelt for ukedag, dato eller sist gitt.

- Ikke-daglige legemidler telles ikke i daglige administrasjonstidspunkter. De vises i egen oversikt, gruppert per intervall.
- STOPPFrail, interaksjoner, nyrefunksjon, antikolinerg belastning og fallrisiko slår ut som før.
- Døgndosefeltet finnes bare for daglige legemidler. En dose per uke eller måned sammenlignes aldri med en grense per døgn.
- Nytt nivå `advarsel` (sikkerhetsvarsel) sorteres først og løftes til varselboksen øverst i resultatet. Det brukes for denosumab (økt bruddrisiko ved seponering uten oppfølgende behandling), metotreksat ført hyppigere enn ukentlig, og alendronat 70 mg ført hyppigere enn ukentlig.
- Fentanylplaster og buprenorfinplaster (5 til 30 mikrogram per time) med annet intervall enn preparatomtalen, denosumab 60 mg med annet intervall enn hver 6. måned, og teriparatid uten plan for oppfølgende behandling, gir funn på nivå `vurder`.
- Depotinjeksjon, implantat eller depotplaster ført daglig gir en rimelighetskontroll på nivå `betinget`.

Begrensninger: Piloten kjenner ikke riktig intervall for legemidler flest, og standardvalget er daglig. Et legemiddel som ved en feil blir stående som daglig, fanges bare av reglene over. Piloten holder ikke rede på datoer eller når neste dose skal gis. Preparatomtalen for Prolia som er brukt, omtaler økt risiko for frakturer etter seponering uten å nevne multiple vertebrale frakturer uttrykkelig, og varselteksten går ikke lenger enn kildene.

## 6. Testing

| Type | Fil | Innhold |
|---|---|---|
| Enhetstester, regler | `tests/enhet/*.test.js` | Positivt og negativt tilfelle for hver STOPPFrail-regel, hver nyreregel og hver fallklasse. Grenseverdier, manglende data, fritekst, antikolinerg sum, interaksjonssøk, tidspunkter, svelgevansker, motor og demokasus |
| Enhetstester, tekst og sikkerhet | `tests/enhet/tekstregler.test.js` | CSP, noindex, banner, ingen lagring, ingen eksterne adresser, ingen `innerHTML` |
| Enhetstester, import | `tests/fest/test_fest_import.py` | FEST-import mot en liten konstruert XML-fil, bygging av antikolinerg skala, samsvar mellom genererte filer |
| Enhetstester, doseringsintervall | `tests/enhet/dosering.test.js` | Intervallmodellen, at aktuelle preparater kan velges fra FEST-listen, at ikke-daglige legemidler holdes utenfor døgnoversikten, at øvrige moduler fortsatt slår ut, at ukedoser aldri sammenlignes med døgngrenser, og alle sikkerhetsvarsler |
| Ende-til-ende | `tests/e2e/test_e2e.py` | 20 tester i headless Chromium: bekreftelse før bruk, banner, demokasus, søk, fritekst, kombinasjonspreparat, utdatert resultat, utskrift, ingen lagring og ingen eksterne kall, mobilbredde, valg av doseringsintervall og sikkerhetsvarsler |

```bash
node --test "tests/enhet/*.test.js"                 # krever Node 20 eller nyere
python3 -m unittest discover -s tests/fest -v       # krever Python 3.10 eller nyere
python3 tests/e2e/test_e2e.py                       # krever playwright og chromium
BASE_URL=https://nassehi.no/legemiddelpilot/ python3 tests/e2e/test_e2e.py   # mot publisert side
```

Regelinnholdet er i tillegg kontrollert mot kildetekstene i en egen, uavhengig gjennomgang gjort av en KI-agent som ikke hadde tilgang til utviklerens vurderinger. Den fant 13 feil, som alle er rettet, og en rekke tvilstilfeller som er fulgt opp eller ført opp under kjente mangler. Se [docs/KONTROLLRUNDE.md](docs/KONTROLLRUNDE.md). Dette erstatter ikke klinisk fagfellevurdering.

## 7. Kjøre lokalt

```bash
git clone https://github.com/dnassehi/legemiddelstotte-sykehjem-pilot.git
cd legemiddelstotte-sykehjem-pilot
python3 -m http.server 8080 --bind 127.0.0.1 --directory app
# åpne http://127.0.0.1:8080/
```

Appen må serveres over HTTP fordi ES-moduler ikke lastes fra `file://`.

Oppdatere datagrunnlaget:

```bash
python3 tools/fest_import.py --last-ned   # henter ca. 90 MB fra DMP og bygger app/data/
python3 tools/bygg_acb.py                 # bygger antikolinerg skala fra data/kilder/
node tools/lag_regelkatalog.mjs           # oppdaterer docs/REGELKATALOG.md
```

Kjør alle tester etter oppdatering. Demokasusene viser til eksakte preparatnavn i FEST og kan måtte justeres når FEST endres.

Publisering er en ren filkopi av mappen `app/` til en statisk webserver.

## 8. Demokasus

Fire konstruerte kasus følger med (`app/js/demokasus.js`). Ingen bygger på virkelige personer.

- **A:** kvinne 89 år, moderat til alvorlig demens, tolv faste legemidler. Viser STOPPFrail, antikolinerg belastning og tidspunkter.
- **B:** mann 84 år, atrieflimmer, diabetes, permanent kateter og svelgevansker, nedsatt nyrefunksjon. Viser nyreregler og administrering ved svelgevansker.
- **C:** kvinne 78 år utenfor STOPPFrail-målgruppen, ufullstendige opplysninger, sonde og et naturmiddel i fritekst. Viser hvordan manglende data og ukjente legemidler varsles.
- **D:** kvinne 86 år med legemidler som ikke gis daglig: denosumab hver 6. måned, metotreksat, buprenorfinplaster, semaglutid og kolekalsiferol ukentlig, vitamin B12 hver 3. måned. Viser egen oversikt og sikkerhetsvarselet for denosumab.

## 9. Kjente mangler

Faglig:

- Ingen kliniker har gått gjennom regeltekstene eller ATC-koblingene.
- STOPPFrail E1 og E2 (syrehemmere), G4 og G5 (NSAID og kortikosteroider), D1 (antipsykotika) og J2 (folsyre) avhenger av dose eller varighet, som piloten ikke registrerer. De vises alltid som betinget. G4 og G5 tar også med legemidler ført som ved behov, fordi piloten ikke vet hvor ofte de gis, og perorale former som FEST fører med administrasjonsveien "Bruk i munnhulen" (munnsmeltende film, smeltetablett).
- STOPPFrail C1 (platehemmere) kan ikke skille primær- fra sekundærforebygging sikkert ut fra tre avkrysningsdiagnoser. B3 (antianginøse midler) er alltid betinget av samme grunn.
- Aldersgrensen 65 år for STOPPFrail er pilotens egen. Artikkelen oppgir ingen alder.
- STOPPFrail B1 omfatter ikke PCSK9-hemmere, bempedoinsyre, inklisiran og omega-3. J1 omfatter ikke rene B-vitaminkombinasjoner. Romosozumab (G3) og vibegron (H2) er tatt med som merkede utvidelser.
- En avkrysset diagnose brukes som indikasjon. Piloten vet ikke hvilken indikasjon det enkelte legemidlet faktisk er gitt på.
- Nyrereglene dekker elleve virkestoff. Utelatt fordi preparatomtalen ikke har tallgrense eller fordi doseringen er for sammensatt for en enkel regel: blant annet metenamin, spironolakton, NSAID, digoksin, litium, allopurinol, metotreksat, SGLT2-hemmere, opioider og antibiotika. Kombinasjonspreparater med virkestoffene i nyrereglene vurderes ikke, men får et synlig varsel.
- Nyrereglene for antikoagulantia dekker ikke alle dosekriterier: P-gp-hemmere (edoksaban), verapamil og alder 75 til 80 år (dabigatran) sjekkes ikke. Rådene for rivaroksaban gjelder atrieflimmer. Andre indikasjoner har egne råd.
- For gabapentin ved kreatininclearance under 15 ml/min krever preparatomtalen proporsjonal dosereduksjon, som dosekontrollen ikke fanger.
- Preparatomtalene bruker dels GFR, dels kreatininclearance. Piloten bruker eGFR (ml/min/1,73 m²) der preparatomtalen sier GFR, uten omregning til absolutt GFR. Hos små, skrøpelige pasienter kan dette overvurdere nyrefunksjonen.
- Cockcroft-Gault beregnes med faktisk kroppsvekt.
- Dosegrenser sammenlignes bare med døgndose i mg som brukeren selv fører inn.
- Den antikolinerge skalaen gir enkelte legemidler lavere skår enn andre skalaer (for eksempel prometazin med skår 1). Kombinasjonspreparater får skåren til ett virkestoff, og inhalasjonskombinasjoner med antikolinergika er ikke med.
- STOPPFall er laget for eldre med høy fallrisiko. Piloten registrerer ikke fallhistorikk og viser fallrisikofunnet for alle.
- Interaksjoner kobles på ATC-kode uten hensyn til administrasjonsvei. Et øyedråpepreparat kan gi treff ment for systemisk bruk. Situasjonskriteriet fra FEST vises i funnet.
- Seponering av enkelte legemidler krever særskilt plan (for eksempel nedtrapping, eller oppfølging etter denosumab). Piloten gir ingen seponeringsveiledning.

Teknisk:

- FEST-uttrekket oppdateres manuelt. Appen viser datoen, men varsler ikke når uttrekket er gammelt.
- Sikkerhetshoder (CSP, `X-Content-Type-Options`, `frame-ancestors`) er satt som meta-element fordi dagens webhotell ikke gir kontroll over HTTP-hoder. Ved drift hos en helseaktør bør de settes i webserveren.
- Webhotellet komprimerer ikke JSON-filene. Første innlasting henter derfor ca. 2,8 MB legemiddeldata.
- Ingen formell tilgjengelighetstest (WCAG) er gjort.
- Ingen versjonering av regelsett utover Git-historikken.

## 10. Regelverk: MDR, KI-forordningen og personvern

Dette avsnittet er en foreløpig orientering og er ikke juridisk rådgivning. Spørsmålene må avklares med DMP, personvernombud og jurist før noe tas i bruk.

**Medisinsk utstyr (MDR, forordning (EU) 2017/745).** Programvare som gir informasjon som brukes til å ta beslutninger om behandling av enkeltpasienter, vil trolig regnes som medisinsk utstyr. Etter klassifiseringsregel 11 havner slik programvare normalt i klasse IIa eller høyere, avhengig av hvor alvorlige følger en feil kan få. Et verktøy av denne typen må derfor påregnes å kreve samsvarsvurdering med teknisk kontrollorgan, kvalitetssystem, klinisk evaluering og CE-merking før klinisk bruk. Helseinstitusjoners egentilvirkning (artikkel 5 nr. 5) kan være en mulig vei, men har egne vilkår. Piloten er merket som ikke til klinisk bruk, brukes bare med konstruerte kasus, og er etter vår forståelse ikke tatt i bruk som medisinsk utstyr. Den som eventuelt viderefører arbeidet, må gjøre sin egen kvalifisering og klassifisering.

**KI-forordningen (forordning (EU) 2024/1689).** Piloten er regelbasert og bruker ikke maskinlæring i drift. Om et rent regelbasert system omfattes av forordningens definisjon av KI-system, må vurderes konkret. Dersom en senere versjon tar i bruk en språkmodell og samtidig er medisinsk utstyr som krever tredjepartsvurdering, vil den trolig regnes som høyrisiko-KI. At koden og regelutkastene er laget med hjelp av KI, er et forhold ved utviklingen som bør dokumenteres og håndteres i kvalitetssystemet.

**Personvern.** Piloten behandler ingen opplysninger på server, og brukeren blir bedt om ikke å legge inn personopplysninger. Alder, kjønn, diagnoser og legemidler for en virkelig person vil likevel være helseopplysninger selv uten navn. Ved bruk på virkelige pasienter gjelder personvernforordningen, pasientjournalloven og Normen, og det må blant annet gjøres personvernkonsekvensvurdering (DPIA), risikovurdering og avklaring av behandlingsansvar. Kobling mot journal- eller kurvesystem vil kreve integrasjon og tilgangsstyring som ligger utenfor piloten.

## 11. Veien videre

1. Klinisk gjennomgang av regelkatalogen og ATC-koblingene ved geriater, klinisk farmakolog og farmasøyt.
2. Avklaring med DMP om kvalifisering som medisinsk utstyr og om vilkår for bruk av FEST.
3. Utprøving på konstruerte og deretter anonymiserte kasus, med måling av treffsikkerhet og varslingsbelastning.
4. Utvidelse av regelsettet: flere nyreregler, varighet og indikasjon som strukturerte felt, START-kriterier, QT-forlengelse.
5. Automatisk oppdatering av FEST med versjonsmerking og regresjonstester. Vurdere DMPs FHIR-tjeneste (SAFEST) som kilde.
6. Vurdere strukturert import av legemiddelliste (for eksempel fra kurve, PLL eller FHIR MedicationStatement) i stedet for manuell innlegging.
7. Eventuell språkmodell bak server for tolking av fritekst, med regelmotoren som fasit.
8. Brukertesting med sykehjemsleger og sykepleiere.

## 12. Om bruken av KI

All kode, alle regelutkast, testene og denne dokumentasjonen er skrevet av en KI-modell (Claude Fable 5.2, Anthropic) etter bestilling og føringer fra Damoun Nassehi. Modellen har hentet kildene, formulert reglene, skrevet testene og gjort en uavhengig kontrollrunde med en egen agent. Ingen del av innholdet er klinisk kvalitetssikret av mennesker. Feil kan forekomme i regeltekst, grenser, ATC-koblinger og kode.

## 13. Mappestruktur

```
app/            den statiske appen (det som publiseres)
  data/         genererte datafiler (FEST, antikolinerg skala)
  js/regler/    regelmoduler
data/kilder/    kildefil med åpen lisens (Kiesel 2018)
docs/           regelkatalog, kontrollrunde og notat om språkmodell
tests/          enhetstester, importtester og ende-til-ende-tester
tools/          import- og byggeskript
```

Opphavsrett til koden: Damoun Nassehi. Repoet er privat, og det er ikke valgt lisens for koden ennå.
