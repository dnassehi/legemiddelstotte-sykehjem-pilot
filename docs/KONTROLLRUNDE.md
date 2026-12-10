# Uavhengig kontrollrunde av regelinnholdet

Dato: 10.12.2026. Utført før publisering.

## Hvordan kontrollen ble gjort

Regelinnholdet ble skrevet av én KI-agent (Claude Fable 5.2). En annen, nystartet agent fikk deretter i oppdrag å finne feil. Den fikk regelfilene og kildetekstene, men ikke utviklerens vurderinger eller konklusjoner. Den hadde ikke lov til å endre filer.

Kontrollen sammenholdt:

- alle 25 STOPPFrail-kriterier og de tre inngangskriteriene med originalartikkelen (Curtin 2021, tabell 2)
- alle nyregrenser med tekstuttrekk av de elleve preparatomtalene
- CKD-EPI 2009 og Cockcroft-Gault med formlene i preparatomtalene, med kontrollregning
- de 14 STOPPFall-klassene med artikkelen
- alle legemidler med skår 2 og 3, og over 30 stikkprøver ellers, med tabellene i Kiesel 2018
- en liste over hvilke virkestoff i FEST hver regel faktisk treffer (`node tools/atc_oversikt.mjs`)

Dette er en maskinell kontroll. Den erstatter ikke gjennomgang ved kliniker.

## Feil som ble funnet og rettet

| Nr. | Funn | Retting |
|---|---|---|
| 1 | Dimenhydrinat (skår 3) ble aldri truffet, fordi artikkelen bruker en tysk ATC-kode | ATC R06AA11 lagt til som merket tillegg |
| 2 | Edoksaban: kreatininclearance mellom 50 og 51 ga råd om 30 mg, mens preparatomtalen gir 60 mg over 50 | Øvre grense endret til og med 50 |
| 3 | Dabigatran: samme grensefeil | Øvre grense endret til og med 50 |
| 4 | STOPPFrail I1 ga "oppfylt" for antidiabetika brukt på annen indikasjon enn diabetes | Krever nå at diabetes er krysset av, ellers betinget med merknad |
| 5 | STOPPFrail G3 ga "oppfylt" for bisfosfonater og denosumab brukt ved kreft, og romosozumab manglet | Krever nå osteoporose krysset av, ellers betinget. Romosozumab lagt til som merket utvidelse |
| 6 | STOPPFrail B2 traff legemidler som ikke er blodtrykksbehandling (midler mot pulmonal hypertensjon, tolvaptan, nimodipin, guanfacin med flere) | Unntaksliste lagt inn |
| 7 | Aldersgrensen 65 år ble framstilt som del av STOPPFrail versjon 2 | Omtales nå som pilotens egen avgrensning |
| 8 | Begrunnelsen for B1 tilla artikkelen en formulering den ikke har | Omskrevet i tråd med artikkelen |
| 9 | J3 hadde tillegget "utenom vitaminer", og J1 hadde "påvist", som ikke står i kilden | Fjernet |
| 10 | H2 manglet vibegron og kombinasjonen tamsulosin og solifenacin | Lagt til. Vibegron er merket som utvidelse |
| 11 | Kombinasjonspreparater med metformin eller sitagliptin ga ingen nyrevarsel | Gir nå synlig funn om at nyrefunksjon ikke er vurdert |
| 12 | Fallklassen diuretika manglet trippelkombinasjoner med tiazid | ATC-koder lagt til |
| 13 | Depot- og enterogranulat ble vist som opplysning i stedet for "bør vurderes" ved svelgevansker | Rekkefølgen i logikken rettet |

Alle rettelser er dekket av nye eller endrede enhetstester.

## Tvilstilfeller som ble fulgt opp

- Rivaroksaban: kilden var preparatomtalen for 2,5 mg, som ikke har doserådet for atrieflimmer. Preparatomtalen for 20 mg er hentet inn, og regelen har nå 15 mg ved kreatininclearance 15 til 49 ml/min ved atrieflimmer.
- Edoksaban: vektkriteriet (60 kg eller mindre) er lagt til som egen regel. P-gp-hemmere nevnes i teksten, men sjekkes ikke.
- Apiksaban og rivaroksaban ved kreatininclearance 15 til 29 ml/min: nivået "bør vurderes" beholdes også når dosen er lav, fordi preparatomtalen ber om forsiktighet.
- B3 (antianginøse midler): er nå alltid betinget, fordi manglende avkrysning for koronarsykdom ikke betyr at den er utelukket.
- G5 (kortikosteroider): merknad om substitusjonsbehandling ved binyrebarksvikt.
- D1 (antipsykotika): merknad om annen indikasjon.
- G1 (kalsium): merknad om annen indikasjon, for eksempel fosfatbinder.
- G2 (vitamin D): betinget når eneste treff er en kalsiumkombinasjon som ikke sikkert inneholder vitamin D.
- C2: kombinasjonen acetylsalisylsyre og dipyridamol lagt til.
- H1: doksazosin lagt til.
- Fallrisiko: sederende antihistamin cyproheptadin og opioidholdige hostemidler lagt til, tolvaptan og guanfacin tatt ut. Teksten sier nå at STOPPFall er laget for eldre med høy fallrisiko.
- eGFR-regler: begrunnelsen opplyser at piloten bruker eGFR normalisert til 1,73 m².

## Tvilstilfeller som står igjen

Disse er ikke endret og er ført opp under kjente mangler i README:

- Nyere lipidsenkende midler (PCSK9-hemmere, bempedoinsyre, inklisiran) og omega-3 er ikke med i B1, fordi kriteriet ikke navngir dem.
- Dabigatran: verapamil og alder 75 til 80 år sjekkes ikke.
- Gabapentin ved kreatininclearance under 15 ml/min: preparatomtalen krever proporsjonal reduksjon, som dosekontrollen ikke fanger.
- B-vitaminkombinasjoner regnes ikke som multivitamin i J1.
- F2 utløses for alle uten astma, også uten KOLS.
- Antikolinerg skala: kombinasjonspreparater får skåren til ett virkestoff. Inhalasjonskombinasjoner med antikolinergika er ikke med. Deksklorfeniramin er ikke i skalaen.
- Preparatomtalen for nitrofurantoin er ikke helt konsistent mellom pkt. 4.2 og 4.3. Piloten bruker den strengeste grensen (pkt. 4.3).

## Kontrollert uten avvik

Ordlyd og logikk for STOPPFrail A1 til A3, B2, C1, C2, D1, D2, E1, E2, F1, F2, G1, G2, G4, G5, H1, I1 (tekst), J1 og J2. Nyregrensene for metformin, nitrofurantoin, alendronat, sitagliptin, apiksaban, memantin, pregabalin og gabapentin. Begge nyreformlene. Alle 14 STOPPFall-klasser. Alle skår 2 og 3 i den antikolinerge skalaen og antall per skår.

## Andre kontrollrunde (10.12.2026, etter publisering)

En ny agent (Claude Fable 5.2) gikk gjennom regelinnholdet på nytt uten å bygge på den første kontrollens konklusjoner. Den leste regelfilene linje for linje mot kildetekstene og kjørte egne scenarier mot hele FEST-uttrekket.

Kontrollert uten avvik:

- alle 25 STOPPFrail-kriterier og de tre inngangskriteriene mot tabell 2 i Curtin 2021, og ATC-koblingene for hver regel
- alle grenser og doser i de elleve nyrereglene og de tre tilleggsreglene mot preparatomtalene
- CKD-EPI 2009 og Cockcroft-Gault, regnet etter for hånd på fire eksempler
- de 14 STOPPFall-klassene og terskelen i den antikolinerge skalaen, med stikkprøve av ti skår
- at tom legemiddelliste, fritekstlegemiddel, manglende alder, vekt, kreatinin og eGFR, og kombinasjonspreparater gir synlig varsel
- at alle kildelenker i reglene svarer

Funn som er rettet:

1. STOPPFrail G5 fanget ikke deksametason munnsmeltende film (seks oppføringer i FEST), fordi FEST fører formen med administrasjonsveien "Bruk i munnhulen" og regelen krevde "Oral bruk". G4 og G5 regner nå munnsmeltende film, smeltetablett og lyofilisattablett som peroral bruk. Lokal behandling i munnhulen utløser fortsatt ikke regelen.
2. STOPPFrail G4 og G5 var tause for NSAID og kortikosteroider ført som ved behov. Kriteriene gjelder regelmessig bruk, men piloten vet ikke hvor ofte et behovslegemiddel gis. De gir nå betinget funn med egen utløsertekst som ber legen kontrollere faktisk bruk.

Begge rettelsene er dekket av nye enhetstester, og kombinasjonspreparat og munnsmeltende film er dekket av en ny ende-til-ende-test.

Vurdert og ikke endret:

- Dabigatran uten oppgitt alder gir ikke eget funn om alderskriteriet. Uten alder kan kreatininclearance ikke beregnes, så funnet "nyrefunksjon kan ikke vurderes" vises uansett med alder oppført som manglende.
- Oppføringer i FEST uten ATC-kode (253 stykker) behandles som fritekst og gir varselet "ikke sjekket mot noen regel".

