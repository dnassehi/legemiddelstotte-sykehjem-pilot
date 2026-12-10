# Regelkatalog

Pilotversjon 0.2.0-pilot. Filen er generert av `tools/lag_regelkatalog.mjs` fra regeldefinisjonene i `app/js/regler/`. Ikke rediger den for hånd.

Ingen av reglene er klinisk kvalitetssikret. Regeltekstene er laget med KI (Claude Fable 5.2) og kontrollert mot kildene av KI. De må gjennomgås av fagpersoner før eventuell videre bruk.

Nivåer i appen: `advarsel` (sikkerhetsvarsel: feil doseringsintervall eller seponering uten plan kan gi alvorlig skade), `hoy` (kontraindikasjon i preparatomtale, eller interaksjon klassifisert som "bør unngås"), `vurder` (kriterium oppfylt), `betinget` (legemidlet er i målgruppen, men vilkår må avklares av lege), `mangler` (kunne ikke vurderes), `info` (opplysning).

## 1. STOPPFrail versjon 2

Kilde: [Curtin D, Gallagher P, O'Mahony D. STOPPFrail version 2. Age Ageing 2021;50(2):465-471](https://doi.org/10.1093/ageing/afaa159). Artikkelen er opphavsrettslig beskyttet (Oxford University Press, alle rettigheter forbeholdt). Kriteriene er derfor gjengitt med egne ord på norsk, og originalteksten er ikke kopiert. Koblingen fra kriterium til ATC-koder er pilotens egen operasjonalisering.

Modulen kjøres bare når alle tre inngangskriteriene er bekreftet og alder er 65 år eller mer. Aldersgrensen er pilotens egen avgrensning. Artikkelen omtaler målgruppen som eldre uten å oppgi alder.

1. Avhengig av hjelp til daglige gjøremål (påkledning, vask, forflytning, gange) og/eller alvorlig kronisk sykdom og/eller terminal sykdom.
2. Alvorlig, irreversibel skrøpelighet, det vil si høy risiko for akutte medisinske komplikasjoner og klinisk forverring.
3. Ansvarlig lege ville ikke bli overrasket om pasienten døde i løpet av de neste 12 månedene.

### Kriterier som vurderes automatisk

#### STOPPFrail-B1: Lipidsenkende legemidler

- Kriterium (egne ord): Lipidsenkende behandling (statiner, ezetimib, gallesyrebindere, fibrater, nikotinsyre, lomitapid og acipimox) er oppført som mulig uhensiktsmessig i denne pasientgruppen.
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen. Artikkelen omtaler generelt legemidler som kan være uhensiktsmessige eller gi ubetydelig nytte når forventet levetid er redusert.
- Utløses av ATC: `C10AA`, `C10AB`, `C10AC`, `C10AD`, `C10AX09`, `C10AX12`, `C10B` (Statiner, fibrater, gallesyrebindere, nikotinsyre/acipimox, ezetimib, lomitapid og kombinasjoner. Nyere lipidsenkende midler som ikke er navngitt i kriteriet (PCSK9-hemmere, bempedoinsyre, inklisiran) og omega-3 er ikke tatt med)

#### STOPPFrail-B2: Blodtrykkssenkende legemidler ved lavt systolisk blodtrykk

- Kriterium (egne ord): Reduser forsiktig eller seponer blodtrykkssenkende legemidler ved vedvarende systolisk blodtrykk under 130 mmHg. Et passende mål for systolisk blodtrykk hos skrøpelige eldre er 130 til 160 mmHg. Vurder først om legemidlet også behandler andre tilstander, for eksempel betablokker for frekvenskontroll ved atrieflimmer eller diuretika ved symptomatisk hjertesvikt.
- Begrunnelse: Nytt kriterium i versjon 2. Artikkelen viser til europeiske og kanadiske anbefalinger og til studier som antyder dårligere utfall ved intensiv blodtrykkskontroll hos skrøpelige eldre.
- Utløses av ATC: `C02`, `C03`, `C07`, `C08`, `C09`, unntatt `C02KX`, `C02KB`, `C03XA`, `C09XX`, `C08CA06`, `C02AC02` (Antihypertensiva, diuretika, betablokkere, kalsiumantagonister og midler med virkning på renin-angiotensinsystemet. Unntatt er midler med annen hovedindikasjon: midler mot pulmonal hypertensjon, metirosin, vasopressinantagonister, sparsentan, nimodipin og guanfacin)

#### STOPPFrail-B3: Antianginøse legemidler

- Kriterium (egne ord): Ingen av disse legemidlene (nitrater, nikorandil, ranolazin) er vist å redusere kardiovaskulær død eller hjerteinfarkt. Forsøk forsiktig nedtrapping og seponering hos pasienter som ikke har hatt anginasymptomer de siste 12 månedene OG som ikke har påvist eller objektivt dokumentert koronarsykdom.
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `C01DA`, `C01DX16`, `C01EB18` (Nitrater, nikorandil og ranolazin)

#### STOPPFrail-C1: Platehemmere som primærforebygging

- Kriterium (egne ord): Platehemmere har ingen dokumentert nytte som primærforebygging av hjerte- og karsykdom (til forskjell fra sekundærforebygging).
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `B01AC04`, `B01AC05`, `B01AC06`, `B01AC07`, `B01AC22`, `B01AC24`, `B01AC30`, `B01AC56` (Klopidogrel, tiklopidin, acetylsalisylsyre, dipyridamol, prasugrel, tikagrelor og kombinasjoner)

#### STOPPFrail-C2: Acetylsalisylsyre som slagforebygging ved atrieflimmer

- Kriterium (egne ord): Acetylsalisylsyre har liten eller ingen plass som slagforebygging hos skrøpelige eldre med atrieflimmer som ikke er kandidater for antikoagulasjon, og kan gi betydelig økt blødningsrisiko.
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `B01AC06`, `B01AC30`, `B01AC56` (Acetylsalisylsyre og kombinasjoner med acetylsalisylsyre)

#### STOPPFrail-D1: Antipsykotika ved demens

- Kriterium (egne ord): Forsøk dosereduksjon og seponering av antipsykotika hos pasienter med demens når legemidlet er brukt i mer enn 12 uker og pasienten ikke har aktuelle atferdsmessige og psykologiske symptomer ved demens (APSD).
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen.
- Utløses av ATC: `N05A`, unntatt `N05AN` (Antipsykotika (N05A) unntatt litium)

#### STOPPFrail-D2: Memantin ved moderat til alvorlig demens

- Kriterium (egne ord): Seponer memantin og observer hos pasienter med moderat til alvorlig demens, med mindre memantin tydelig har bedret atferdsmessige og psykologiske symptomer ved demens (APSD).
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen.
- Utløses av ATC: `N06DX01`, `N06DA52` (Memantin, og donepezil og memantin i kombinasjon)

#### STOPPFrail-E1: Protonpumpehemmere i full dose over tid

- Kriterium (egne ord): Reduser dosen av protonpumpehemmer når full terapeutisk dose er brukt i 8 uker eller mer, med mindre pasienten har vedvarende dyspeptiske plager på lavere vedlikeholdsdose.
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen.
- Utløses av ATC: `A02BC` (Protonpumpehemmere)

#### STOPPFrail-E2: H2-blokkere i full dose over tid

- Kriterium (egne ord): Reduser dosen av H2-blokker når full terapeutisk dose er brukt i 8 uker eller mer, med mindre pasienten har vedvarende dyspeptiske plager på lavere vedlikeholdsdose.
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen.
- Utløses av ATC: `A02BA` (H2-reseptorantagonister)

#### STOPPFrail-F1: Teofyllin og aminofyllin

- Kriterium (egne ord): Teofyllin og aminofyllin er oppført som mulig uhensiktsmessige.
- Begrunnelse: Smalt terapeutisk vindu, tvilsom nytte, behov for serumkonsentrasjonsmålinger og interaksjoner med mange vanlige legemidler, noe som øker risikoen for bivirkninger.
- Utløses av ATC: `R03DA04`, `R03DA05` (Teofyllin og aminofyllin)

#### STOPPFrail-F2: Leukotrienantagonister uten astma

- Kriterium (egne ord): Leukotrienantagonister (montelukast, zafirlukast) har ingen dokumentert plass ved kronisk obstruktiv lungesykdom. Indikasjonen er kun astma.
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `R03DC01`, `R03DC03` (Zafirlukast og montelukast)

#### STOPPFrail-G1: Kalsiumtilskudd

- Kriterium (egne ord): Kalsiumtilskudd gir neppe nytte på kort sikt, med mindre det foreligger påvist symptomatisk hypokalsemi.
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `A12AA`, `A12AX` (Kalsium, og kalsium i kombinasjon med vitamin D eller andre midler)

#### STOPPFrail-G2: Vitamin D

- Kriterium (egne ord): Vitamin D (ergokalsiferol og kolekalsiferol) er oppført som mulig uhensiktsmessig.
- Begrunnelse: Det mangler klar dokumentasjon for at vitamin D forebygger fall, brudd, hjerte- og karhendelser eller kreft. Nytt kriterium i versjon 2.
- Utløses av ATC: `A11CC01`, `A11CC05`, `A12AX` (Ergokalsiferol, kolekalsiferol, og kalsium i kombinasjon med vitamin D)

#### STOPPFrail-G3: Legemidler mot osteoporose

- Kriterium (egne ord): Antiresorptive og beinoppbyggende legemidler mot osteoporose (bisfosfonater, strontium, teriparatid, denosumab) er oppført som mulig uhensiktsmessige.
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen.
- Utløses av ATC: `M05BA`, `M05BB`, `M05BX03`, `M05BX53`, `M05BX04`, `M05BX06`, `H05AA02` (Bisfosfonater og kombinasjoner, strontiumranelat, denosumab og teriparatid. Romosozumab er pilotens utvidelse (beinoppbyggende middel som ikke er navngitt i kriteriet))

#### STOPPFrail-G4: Perorale NSAID over tid

- Kriterium (egne ord): Langvarig bruk av perorale NSAID er oppført som mulig uhensiktsmessig.
- Begrunnelse: Økt risiko for bivirkninger (magesår, blødning, forverret hjertesvikt) ved regelmessig bruk i 2 måneder eller mer.
- Utløses av ATC: `M01AA`, `M01AB`, `M01AC`, `M01AE`, `M01AG`, `M01AH` (Perorale NSAID (butylpyrazolidiner, eddiksyrederivater, oksikamer, propionsyrederivater, fenamater og koksiber), både faste og ved behov)
- Tilleggsvilkår per legemiddel: peroral administrasjonsvei og ført som fast behandling

#### STOPPFrail-G5: Perorale kortikosteroider over tid

- Kriterium (egne ord): Langvarig bruk av perorale kortikosteroider er oppført som mulig uhensiktsmessig. Vurder forsiktig dosereduksjon og seponering.
- Begrunnelse: Økt risiko for alvorlige bivirkninger (lavenergibrudd, proksimal myopati, magesår) ved regelmessig bruk i 2 måneder eller mer.
- Utløses av ATC: `H02AB` (Glukokortikoider til systemisk bruk i peroral form, inkludert munnsmeltende film, både faste og ved behov)
- Tilleggsvilkår per legemiddel: peroral administrasjonsvei og ført som fast behandling

#### STOPPFrail-H1: Prostatamidler hos menn med permanent kateter

- Kriterium (egne ord): Legemidler mot benign prostatahyperplasi (5-alfa-reduktasehemmere og alfablokkere) gir ingen nytte hos menn med langvarig blærekateter.
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `G04CA`, `G04CB`, `C02CA04` (Alfablokkere og 5-alfa-reduktasehemmere ved benign prostatahyperplasi. Doksazosin (C02CA04) er tatt med fordi det også brukes ved prostataplager)

#### STOPPFrail-H2: Midler mot overaktiv blære ved vedvarende inkontinens

- Kriterium (egne ord): Legemidler mot overaktiv blære (muskarinantagonister og mirabegron) gir ingen nytte ved vedvarende, irreversibel urininkontinens, med mindre det er klar sykehistorie med smertefull detrusoroveraktivitet.
- Begrunnelse: Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `G04BD02`, `G04BD04`, `G04BD06`, `G04BD07`, `G04BD08`, `G04BD09`, `G04BD10`, `G04BD11`, `G04BD12`, `G04BD15`, `G04CA53` (Muskarinantagonister (flavoksat, oksybutynin, propiverin, tolterodin, solifenacin, trospium, darifenacin, fesoterodin), mirabegron, og tamsulosin i kombinasjon med solifenacin. Vibegron er pilotens utvidelse (samme legemiddelklasse som mirabegron, ikke navngitt i kriteriet))

#### STOPPFrail-I1: Antidiabetika

- Kriterium (egne ord): Reduser intensiteten i diabetesbehandlingen. Unngå HbA1c-mål. HbA1c under 7,5 % (58 mmol/mol) er forbundet med netto skade i denne pasientgruppen. Målet er å begrense symptomer på hyperglykemi, som uttalt tørste og polyuri.
- Begrunnelse: Nytt kriterium i versjon 2. Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `A10` (Alle antidiabetika, inkludert insulin)

#### STOPPFrail-J1: Multivitaminpreparater

- Kriterium (egne ord): Seponer multivitaminpreparater som gis forebyggende uten at det behandles vitaminmangel.
- Begrunnelse: Kriteriet står uten egen begrunnelse i tabellen.
- Utløses av ATC: `A11A`, `A11B`, `A11J` (Multivitaminer med og uten mineraler, og andre vitaminkombinasjoner. Rene B-vitaminkombinasjoner (A11E) er ikke tatt med)

#### STOPPFrail-J2: Folsyre etter fullført kur

- Kriterium (egne ord): Seponer folsyre når behandlingskuren er fullført. Vanlig varighet er 1 til 4 måneder, med mindre det foreligger malabsorpsjon, underernæring eller samtidig bruk av metotreksat.
- Begrunnelse: Nytt kriterium i versjon 2. Begrunnelsen er gitt i kriteriet.
- Utløses av ATC: `B03BB` (Folsyre og derivater)

Pasientvilkårene for hver regel (for eksempel blodtrykk, diagnoser og kateter) står i funksjonen `vilkar` i `app/js/regler/stoppfrail.js` og er dekket av enhetstester i `tests/enhet/stoppfrail.test.js`.

### Kriterier som aldri vurderes automatisk

Disse vises alltid som en påminnelse til legen:

- STOPPFrail-A1: Legemidler som pasienten over tid ikke klarer å ta eller ikke tåler, selv etter god informasjon og vurdering av alle egnede formuleringer.
- STOPPFrail-A2: Legemidler uten klar klinisk indikasjon.
- STOPPFrail-A3: Legemidler mot symptomer som nå har gått over, for eksempel smerte, kvalme, svimmelhet eller kløe.
- STOPPFrail-J3: Næringstilskudd som gis forebyggende uten at det behandles underernæring.

## 2. Interaksjoner

Kilde: [DMPs interaksjonsdata, distribuert i FEST (NLOD 2.0)](https://www.dmp.no/bivirkninger-og-sikkerhet/interaksjonsdata-fra-dmp). FEST-uttrekk datert 2026-11-24 med 11159 interaksjoner.

- Regel-ID: `INT-<første åtte tegn i FEST-ID>`.
- Alle par av legemidler med ulik ATC-kode sjekkes. En substansgruppe i FEST kan være angitt på et høyere ATC-nivå, derfor sammenlignes det med prefiks.
- Relevans "Bør unngås" gir nivå `hoy`, "Forholdsregler bør tas" gir `vurder`, "Ingen tiltak nødvendig" gir `info`.
- Klinisk konsekvens, situasjonskriterium og håndtering vises uendret fra FEST.
- 459 ATC-koder er merket "interaksjon ikke vurdert" i FEST. Legemidler med nøyaktig en slik kode får et eget varsel.
- 176 substansgrupper i FEST mangler ATC-kode (for eksempel prikkperikum) og kan ikke treffes.

## 3. Nyrefunksjon og dosering

Bare grenser som er kontrollert mot en navngitt, offentlig preparatomtale er tatt med. Verdiene sammenlignes uten avrunding. Intervallet står i hver rad. Der preparatomtalen skriver for eksempel "15 til 50 ml/min" og omtaler verdier over 50 for seg, er 50 med i intervallet og 50,1 utenfor.

Preparatomtalene som oppgir GFR, bruker ml/min. Piloten bruker eGFR normalisert til 1,73 m² uten omregning.

- eGFR: oppgitt laboratorieverdi brukes hvis den finnes. Ellers beregnes [Levey AS et al. A new equation to estimate glomerular filtration rate. Ann Intern Med 2009;150:604-612 (CKD-EPI 2009, uten etnisitetsfaktor)](https://doi.org/10.7326/0003-4819-150-9-200905050-00006).
- Kreatininclearance: [Cockcroft-Gault-formelen slik den er gjengitt i preparatomtalen for Lixiana (edoksaban), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/lixiana-epar-product-information_no.pdf). Faktisk kroppsvekt brukes.

| Regel-ID | Virkestoff (ATC) | Mål | Intervall (ml/min) | Nivå | Regeltekst | Kilde |
|---|---|---|---|---|---|---|
| NYRE-metformin | Metformin (A10BA02) | eGFR | under 30 | hoy | Metformin er kontraindisert ved GFR under 30 ml/min. | [Preparatomtale Glucophage (metformin), pkt. 4.2 og 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2001-01628.pdf) |
| NYRE-metformin | Metformin (A10BA02) | eGFR | fra 30 til under 45 | vurder | Ved GFR 30 til 44 ml/min er maksimal døgndose 1000 mg, fordelt på 2 til 3 doser. Døgndose sammenlignes med 1000 mg. | [Preparatomtale Glucophage (metformin), pkt. 4.2 og 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2001-01628.pdf) |
| NYRE-metformin | Metformin (A10BA02) | eGFR | fra 45 til under 60 | vurder | Ved GFR 45 til 59 ml/min er maksimal døgndose 2000 mg, fordelt på 2 til 3 doser. Døgndose sammenlignes med 2000 mg. | [Preparatomtale Glucophage (metformin), pkt. 4.2 og 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2001-01628.pdf) |
| NYRE-nitrofurantoin | Nitrofurantoin (J01XE01) | eGFR | under 45 | hoy | Nitrofurantoin er kontraindisert ved eGFR under 45 ml/min. Preparatomtalen åpner for forsiktig korttidsbruk ved eGFR 30 til 44 ml/min i enkelte tilfeller av ukomplisert nedre urinveisinfeksjon med resistente bakterier, når fordelene oppveier risikoen. | [Preparatomtale Furadantin (nitrofurantoin), pkt. 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/0000-03741.pdf) |
| NYRE-alendronat | Alendronat (M05BA04) | eGFR | under 35 | vurder | Alendronat anbefales ikke ved GFR under 35 ml/min, på grunn av manglende erfaring. | [Preparatomtale Alendronat Bluefish 70 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/08-5760.pdf) |
| NYRE-sitagliptin | Sitagliptin (A10BH01) | eGFR | under 30 | vurder | Ved GFR under 30 ml/min er dosen 25 mg én gang daglig. Døgndose sammenlignes med 25 mg. | [Preparatomtale Sitagliptin Glenmark, pkt. 4.2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/20-13482.pdf) |
| NYRE-sitagliptin | Sitagliptin (A10BH01) | eGFR | fra 30 til under 45 | vurder | Ved GFR 30 til 44 ml/min er dosen 50 mg én gang daglig. Døgndose sammenlignes med 50 mg. | [Preparatomtale Sitagliptin Glenmark, pkt. 4.2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/20-13482.pdf) |
| NYRE-dabigatran | Dabigatran (B01AE07) | CrCl | under 30 | hoy | Dabigatran er kontraindisert ved kreatininclearance under 30 ml/min. | [Preparatomtale Dabigatran etexilate Medical Valley 110 mg, pkt. 4.2 og 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/21-14404.pdf) |
| NYRE-dabigatran | Dabigatran (B01AE07) | CrCl | fra 30 til og med 50 | vurder | Ved kreatininclearance 30 til 50 ml/min bør dosereduksjon vurderes ut fra individuell risiko for tromboembolisme og blødning (indikasjonene atrieflimmer og DVT/LE). | [Preparatomtale Dabigatran etexilate Medical Valley 110 mg, pkt. 4.2 og 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/21-14404.pdf) |
| NYRE-apiksaban | Apiksaban (B01AF02) | CrCl | under 15 | vurder | Apiksaban anbefales ikke ved kreatininclearance under 15 ml/min eller hos pasienter i dialyse, fordi klinisk erfaring mangler. | [Preparatomtale Apixaban Medical Valley 2,5 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/23-15363.pdf) |
| NYRE-apiksaban | Apiksaban (B01AF02) | CrCl | fra 15 til under 30 | vurder | Ved kreatininclearance 15 til 29 ml/min skal pasienter med ikke-valvulær atrieflimmer ha 2,5 mg to ganger daglig. Ved andre indikasjoner skal apiksaban brukes med forsiktighet. Døgndose sammenlignes med 5 mg (ved ikke-valvulær atrieflimmer). | [Preparatomtale Apixaban Medical Valley 2,5 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/23-15363.pdf) |
| NYRE-rivaroksaban | Rivaroksaban (B01AF01) | CrCl | under 15 | vurder | Rivaroksaban anbefales ikke ved kreatininclearance under 15 ml/min. | [Preparatomtale Rivaroxaban Sandoz 20 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/16-11361.pdf) |
| NYRE-rivaroksaban | Rivaroksaban (B01AF01) | CrCl | fra 15 til under 30 | vurder | Ved kreatininclearance 15 til 29 ml/min skal rivaroksaban brukes med forsiktighet, fordi plasmakonsentrasjonen kan være betydelig økt. Ved ikke-klaffeassosiert atrieflimmer er anbefalt dose 15 mg én gang daglig. Ved andre indikasjoner og styrker gjelder egne råd. Se preparatomtalen for den aktuelle styrken. Døgndose sammenlignes med 15 mg (ved ikke-klaffeassosiert atrieflimmer). | [Preparatomtale Rivaroxaban Sandoz 20 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/16-11361.pdf) |
| NYRE-rivaroksaban | Rivaroksaban (B01AF01) | CrCl | fra 30 til under 50 | vurder | Ved kreatininclearance 30 til 49 ml/min er anbefalt dose ved ikke-klaffeassosiert atrieflimmer 15 mg én gang daglig. Ved behandling og forebygging av DVT og LE gjelder egne råd, og for 10 mg og 2,5 mg er dosejustering ikke nødvendig. Se preparatomtalen for den aktuelle styrken. Døgndose sammenlignes med 15 mg (ved ikke-klaffeassosiert atrieflimmer). | [Preparatomtale Rivaroxaban Sandoz 20 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/16-11361.pdf) |
| NYRE-edoksaban | Edoksaban (B01AF03) | CrCl | under 15 | vurder | Edoksaban anbefales ikke ved kreatininclearance under 15 ml/min eller i dialyse. | [Preparatomtale Lixiana (edoksaban), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/lixiana-epar-product-information_no.pdf) |
| NYRE-edoksaban | Edoksaban (B01AF03) | CrCl | fra 15 til og med 50 | vurder | Ved kreatininclearance 15 til 50 ml/min er anbefalt dose 30 mg én gang daglig (atrieflimmer og venøs tromboembolisme). Døgndose sammenlignes med 30 mg. | [Preparatomtale Lixiana (edoksaban), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/lixiana-epar-product-information_no.pdf) |
| NYRE-memantin | Memantin (N06DX01) | CrCl | under 5 | mangler | Preparatomtalen gir doseråd for kreatininclearance 5 til 29 ml/min. Lavere verdier er ikke omtalt i doseringsrådet. | [Preparatomtale Ebixa (memantin), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/ebixa-epar-product-information_no.pdf) |
| NYRE-memantin | Memantin (N06DX01) | CrCl | fra 5 til under 30 | vurder | Ved kreatininclearance 5 til 29 ml/min bør døgndosen være 10 mg. Døgndose sammenlignes med 10 mg. | [Preparatomtale Ebixa (memantin), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/ebixa-epar-product-information_no.pdf) |
| NYRE-memantin | Memantin (N06DX01) | CrCl | fra 30 til under 50 | vurder | Ved kreatininclearance 30 til 49 ml/min bør døgndosen være 10 mg. Dersom dette tolereres godt i minst 7 dager, kan dosen økes til 20 mg per dag etter vanlig opptrappingsplan. Døgndose sammenlignes med 20 mg. | [Preparatomtale Ebixa (memantin), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/ebixa-epar-product-information_no.pdf) |
| NYRE-pregabalin | Pregabalin (N02BF02, N03AX16) | CrCl | under 15 | vurder | Ved kreatininclearance under 15 ml/min er maksimal døgndose 75 mg, gitt én gang daglig. Døgndose sammenlignes med 75 mg. | [Preparatomtale Lyrica (pregabalin), pkt. 4.2, tabell 1](https://www.ema.europa.eu/no/documents/product-information/lyrica-epar-product-information_no.pdf) |
| NYRE-pregabalin | Pregabalin (N02BF02, N03AX16) | CrCl | fra 15 til under 30 | vurder | Ved kreatininclearance 15 til 29 ml/min er maksimal døgndose 150 mg, gitt én eller to ganger daglig. Døgndose sammenlignes med 150 mg. | [Preparatomtale Lyrica (pregabalin), pkt. 4.2, tabell 1](https://www.ema.europa.eu/no/documents/product-information/lyrica-epar-product-information_no.pdf) |
| NYRE-pregabalin | Pregabalin (N02BF02, N03AX16) | CrCl | fra 30 til under 60 | vurder | Ved kreatininclearance 30 til 59 ml/min er maksimal døgndose 300 mg, fordelt på to eller tre doser. Døgndose sammenlignes med 300 mg. | [Preparatomtale Lyrica (pregabalin), pkt. 4.2, tabell 1](https://www.ema.europa.eu/no/documents/product-information/lyrica-epar-product-information_no.pdf) |
| NYRE-gabapentin | Gabapentin (N02BF01, N03AX12) | CrCl | under 15 | vurder | Ved kreatininclearance under 15 ml/min er døgndosen 150 til 300 mg, og dosen bør reduseres i forhold til clearance. Døgndose sammenlignes med 300 mg. | [Preparatomtale Neurontin (gabapentin), pkt. 4.2, tabell 2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2000-02995.pdf) |
| NYRE-gabapentin | Gabapentin (N02BF01, N03AX12) | CrCl | fra 15 til under 30 | vurder | Ved kreatininclearance 15 til 29 ml/min er døgndosen 150 til 600 mg. Døgndose sammenlignes med 600 mg. | [Preparatomtale Neurontin (gabapentin), pkt. 4.2, tabell 2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2000-02995.pdf) |
| NYRE-gabapentin | Gabapentin (N02BF01, N03AX12) | CrCl | fra 30 til under 50 | vurder | Ved kreatininclearance 30 til 49 ml/min er døgndosen 300 til 900 mg. Døgndose sammenlignes med 900 mg. | [Preparatomtale Neurontin (gabapentin), pkt. 4.2, tabell 2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2000-02995.pdf) |
| NYRE-gabapentin | Gabapentin (N02BF01, N03AX12) | CrCl | fra 50 til under 80 | vurder | Ved kreatininclearance 50 til 79 ml/min er døgndosen 600 til 1800 mg. Døgndose sammenlignes med 1800 mg. | [Preparatomtale Neurontin (gabapentin), pkt. 4.2, tabell 2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/2000-02995.pdf) |
| NYRE-apiksaban-dosekriterier | Apiksaban | alder, vekt, kreatinin | | vurder | Ved ikke-valvulær atrieflimmer er anbefalt dose 2,5 mg to ganger daglig når minst to av disse er oppfylt: alder 80 år eller mer, kroppsvekt 60 kg eller mindre, serumkreatinin 133 mikromol/l eller mer. | [Preparatomtale Apixaban Medical Valley 2,5 mg, pkt. 4.2 og 4.4](https://produktinformasjon.legemiddelsok.no/preparatomtaler/23-15363.pdf) |
| NYRE-dabigatran-alder | Dabigatran | alder | | vurder | Hos pasienter på 80 år eller mer anbefaler preparatomtalen redusert dose, 110 mg to ganger daglig (indikasjonene atrieflimmer og DVT/LE). Det samme gjelder ved samtidig bruk av verapamil, og dosereduksjon bør vurderes i alderen 75 til 80 år. Disse to forholdene sjekker piloten ikke. | [Preparatomtale Dabigatran etexilate Medical Valley 110 mg, pkt. 4.2 og 4.3](https://produktinformasjon.legemiddelsok.no/preparatomtaler/21-14404.pdf) |
| NYRE-edoksaban-vekt | Edoksaban | vekt | | vurder | Ved atrieflimmer og venøs tromboembolisme er anbefalt dose 30 mg én gang daglig hos pasienter med kroppsvekt 60 kg eller mindre. Det samme gjelder ved samtidig bruk av P-gp-hemmerne ciklosporin, dronedaron, erytromycin eller ketokonazol, som piloten ikke sjekker. | [Preparatomtale Lixiana (edoksaban), pkt. 4.2](https://www.ema.europa.eu/no/documents/product-information/lixiana-epar-product-information_no.pdf) |

Kombinasjonspreparater der ATC-navnet i FEST inneholder ett av virkestoffene over (for eksempel metformin og sitagliptin), får funnet `NYRE-kombinasjon-<ATC>` på nivå `mangler`. Grensene for enkeltpreparatet brukes ikke på kombinasjoner.

Når oppgitt døgndose er innenfor grensen, vises funnet som `info`. Unntak er apiksaban og rivaroksaban ved kreatininclearance 15 til 29 ml/min, der nivået `vurder` beholdes fordi preparatomtalen ber om forsiktighet uansett dose.

## 4. Antikolinerg belastning

Kilde: [Kiesel EK, Hopf YM, Drey M. An anticholinergic burden score for German prescribers: score development. BMC Geriatr 2018;18:239 (CC BY 4.0)](https://doi.org/10.1186/s12877-018-0929-6). Skårene er lest maskinelt fra artikkelens tabell 1 til 3 (`tools/bygg_acb.py`) og kontrollert mot tabell 4.

- Antall legemidler i skalaen: skår 1: 104, skår 2: 18, skår 3: 29, vurdert til skår 0: 22.
- Regel-ID `ACB-sum`: nivå `vurder` når summen er 3 eller høyere, eller ett legemiddel har skår 3. Ellers `info`.
- Legemidler som ikke står i skalaen telles for seg og vises som ikke vurdert. Det er ikke det samme som skår 0.
- Egne tillegg (andre ATC-koder for samme virkestoff, skåren arves uendret):

  - `H02AB06` regnes som Prednisolone (skår 1). Artikkelen oppgir A07EA01. Systemisk prednisolon har ATC H02AB06.
  - `H02AB07` regnes som Prednisone (skår 1). Artikkelen oppgir A07EA03. Systemisk prednison har ATC H02AB07.
  - `L01BA01` regnes som Methotrexate (skår 1). Artikkelen oppgir L04AX03. Metotreksat har også ATC L01BA01.
  - `N02AA55` regnes som Oxycodone (skår 1). Oksykodon i kombinasjon med nalokson har ATC N02AA55.
  - `N02AJ06` regnes som Codeine (skår 1). Artikkelen oppgir R05DA04. Kodein i kombinasjon med paracetamol har ATC N02AJ06.
  - `N02AJ13` regnes som Tramadol (skår 2). Tramadol i kombinasjon med paracetamol har ATC N02AJ13.
  - `N04BA02` regnes som Levodopa (skår 1). Artikkelen oppgir N04BA01. Levodopa med dekarboksylasehemmer har ATC N04BA02.
  - `N04BA03` regnes som Levodopa (skår 1). Levodopa med dekarboksylasehemmer og COMT-hemmer har ATC N04BA03.
  - `N05CM05` regnes som Scopolamine (skår 3). Artikkelen oppgir A04AD01. Skopolamin har også ATC N05CM05.
  - `R06AA02` regnes som Diphenhydramine (skår 3). Artikkelen oppgir A04AB05. Difenhydramin har også ATC R06AA02.
  - `R06AA11` regnes som Dimenhydrinate (skår 3). Artikkelen oppgir A04AB02 (tysk ATC-kode). Dimenhydrinat har WHO-kode R06AA11.

## 5. Fallrisiko

Kilde: [Seppala LJ et al. STOPPFall. Age Ageing 2021;50(4):1189-1199](https://doi.org/10.1093/ageing/afaa249) (CC BY-NC-ND 4.0). Klassene er gjengitt med egne ord. ATC-koblingen er pilotens egen. STOPPFall er laget for eldre med høy fallrisiko. Piloten registrerer ikke fallhistorikk og viser funnet for alle.

| Regel-ID | Klasse | ATC-prefikser | Unntak |
|---|---|---|---|
| FALL-benzodiazepiner | Benzodiazepiner | N05BA, N05CD, N03AE |  |
| FALL-z-hypnotika | Benzodiazepinlignende legemidler | N05CF |  |
| FALL-antipsykotika | Antipsykotika | N05A | N05AN |
| FALL-opioider | Opioider | N02A, N07BC, R05DA01, R05DA03, R05DA04 |  |
| FALL-antidepressiva | Antidepressiva | N06A, N06CA |  |
| FALL-antiepileptika | Antiepileptika | N03A, N02BF | N03AE |
| FALL-diuretika | Diuretika | C03, C07B, C07C, C08G, C09BA, C09BX01, C09DA, C09DX01, C09DX03, C09XA52 | C03XA |
| FALL-alfablokker-bt | Alfablokkere brukt som blodtrykksmiddel | C02CA |  |
| FALL-alfablokker-prostata | Alfablokkere ved prostatahyperplasi | G04CA |  |
| FALL-sentralt-virkende | Sentralt virkende antihypertensiva | C02A | C02AC02 |
| FALL-antihistaminer | Sederende antihistaminer | R06AA, R06AB, R06AD, R06AE03, R06AE05, R06AX02, N05BB01 |  |
| FALL-vasodilatorer | Vasodilatorer ved hjertesykdom | C01D |  |
| FALL-blaere | Legemidler mot overaktiv blære og urgeinkontinens | G04BD |  |
| FALL-antikolinerge | Antikolinerge legemidler (skår 3 i Kiesel 2018) | fra antikolinerg skala | |

Alle treff samles i ett funn, `FALL-oversikt`, med nivå `vurder`.

## 6. Administrasjonstidspunkter

Kilde: forholdsregler ved inntak i FEST. Modulen foreslår aldri doseendring.

- `TID-oversikt` (`info`): antall tidspunkter per døgn med faste legemidler som gis daglig. Legemidler med lengre intervall telles ikke med, men nevnes i funnet.
- `TID-adskilt-ikkedaglig-*` (`vurder`): legemiddel som ikke gis daglig, der FEST angir at det skal tas adskilt fra andre legemidler.
- `TID-mangler-*` (`mangler`): fast daglig legemiddel uten tidspunkt.
- `TID-sengetid-*` (`vurder`): FEST angir sengetid, men legemidlet er bare ført på morgen, formiddag eller ettermiddag.
- `TID-adskilt-*` (`vurder`): FEST angir at legemidlet skal tas adskilt fra andre legemidler, og det er ført på samme tidspunkt som andre.
- `TID-samling-*` (`betinget`): et tidspunkt har bare ett eller to faste legemidler, som bare gis på dette tidspunktet, og FEST angir ingen forholdsregel knyttet til tidspunkt eller måltid. Legen kan vurdere samling med en annen runde.

## 7. Administrering ved svelgevansker

Kilde: feltene KanKnuses, KanApnes, Deling, ForhandsregelInntak og legemiddelform i FEST. Piloten har ingen egne vurderinger av knusing. Knuse-/delelisten (Oslo universitetssykehus) er ikke kopiert, det lenkes til den.

- `DYS-*` per peroralt legemiddel: `vurder` når FEST sier at legemidlet ikke kan knuses, skal svelges helt, eller formen er depot eller entero. `info` når FEST sier at det kan knuses. `mangler` når FEST ikke har sikker opplysning.
- `DYS-sonde` (`mangler`): vises alltid når sonde er krysset av, fordi FEST ikke har opplysninger om sondeadministrering.

## 8. Dette sjekkes ikke

Listen vises i alle rapporter:

- Indikasjon for hvert enkelt legemiddel, og om behandlingen fortsatt er ønsket av pasienten.
- Underbehandling og manglende legemidler (for eksempel START-kriteriene).
- Om doseringsintervallet er riktig, utover de få kontrollene i regelkatalogen. Doser som gis per uke, måned eller sjeldnere, sammenlignes ikke med noen grense, og piloten holder ikke rede på når neste dose skal gis.
- Dosering utover de få nyrefunksjonsreglene som er listet i regelkatalogen. Vanlig dosering, maksimaldoser og doser tilpasset alder eller leverfunksjon er ikke sjekket.
- Leverfunksjon, elektrolytter, QT-tid, blodtrykk, puls, blodsukker og andre målinger, utover feltene i skjemaet.
- Allergier, tidligere bivirkninger og legemidler pasienten ikke har tålt.
- Varighet av behandling. Kriterier som avhenger av varighet vises derfor som betinget.
- Naturmidler, kosttilskudd og næringsdrikker som ikke er valgt fra FEST-listen.
- Interaksjoner med mat, alkohol og tobakk, og interaksjoner for virkestoff uten ATC-kode i FEST (for eksempel prikkperikum).
- Kombinasjonspreparater er bare dekket av regler som uttrykkelig nevner ATC-koden for kombinasjonen.
- Praktisk gjennomføring av knusing, deling og sondeadministrering.

## 9. Doseringsintervall og sikkerhetsvarsler

Hvert faste legemiddel har et doseringsintervall: daglig, hver 3. dag, ukentlig, hver 2. uke, månedlig, hver 3. måned, hver 6. måned, årlig. Standardvalget er daglig. Legemidler ved behov har ikke intervall.

- Legemidler som ikke gis daglig, telles ikke i de daglige administrasjonstidspunktene. De vises i egen oversikt (`DOS-oversikt`, nivå `info`), gruppert per intervall.
- STOPPFrail, interaksjoner, nyrefunksjon, antikolinerg belastning og fallrisiko vurderes uavhengig av intervall.
- Døgndosefeltet gjelder bare daglige legemidler. For legemidler med lengre intervall sammenlignes dosen aldri med en grense per døgn, og nyrefunnet sier uttrykkelig at sammenligningen ikke er gjort.
- Piloten kjenner ikke riktig intervall for legemidler flest. Bare reglene under er kontrollert mot en navngitt kilde.

| Regel-ID | Legemidler (ATC) | Når | Begrunnelse | Kilde |
|---|---|---|---|---|
| DOS-denosumab-seponering-* | Denosumab, alle styrker (M05BX04) | Vises alltid når denosumab står i legemiddellisten. Nivå `advarsel`. | Preparatomtalen for Prolia, pkt. 4.4: etter seponering av denosumab forventes reduksjon i beinmineraltetthet, noe som medfører økt risiko for frakturer. Det anbefales å overvåke beinmineraltettheten, og alternativ behandling bør vurderes i henhold til kliniske retningslinjer. Norsk legemiddelhåndbok: denosumab bør enten brukes livet ut, eller en bør behandle med et bisfosfonat rett etter avsluttet denosumab-behandling. | [Preparatomtale Prolia (denosumab), pkt. 4.2 og 4.4, avsnittet "Seponering av behandling"](https://www.ema.europa.eu/no/documents/product-information/prolia-epar-product-information_no.pdf). [Norsk legemiddelhåndbok, kapittel Osteoporose (revidert 01.10.2020)](https://www.legemiddelhandboka.no/muskel-og-skjelettsykdommer/osteoporose) |
| DOS-denosumab-intervall-* | Denosumab der navnet i FEST inneholder 60 mg (M05BX04) | Fast denosumab 60 mg ført med annet intervall enn hver 6. måned. Nivå `vurder`. | Preparatomtalen for Prolia, pkt. 4.2: anbefalt dose er 60 mg som én subkutan injeksjon én gang hver 6. måned. | [Preparatomtale Prolia (denosumab), pkt. 4.2 og 4.4, avsnittet "Seponering av behandling"](https://www.ema.europa.eu/no/documents/product-information/prolia-epar-product-information_no.pdf) |
| DOS-teriparatid-seponering-* | Teriparatid (H05AA02) | Vises alltid når teriparatid står i legemiddellisten. Nivå `vurder`. | Norsk legemiddelhåndbok: beinmassen faller raskt etter avsluttet behandling med teriparatid, og teriparatidbehandling bør etterfølges av behandling med resorpsjonshemmer. | [Norsk legemiddelhåndbok, kapittel Osteoporose (revidert 01.10.2020)](https://www.legemiddelhandboka.no/muskel-og-skjelettsykdommer/osteoporose) |
| DOS-metotreksat-daglig-* | Metotreksat som immunsuppressivt middel (tabletter, mikstur og injeksjon). Metotreksat i kreftbehandling (L01BA01) er ikke dekket (L04AX03) | Fast metotreksat ført daglig eller hver 3. dag gir nivå `advarsel`. Metotreksat ført som ved behov gir nivå `vurder`. | Preparatomtalen, pkt. 4.2: ved revmatiske lidelser, psoriasis og psoriasisartritt skal metotreksat kun brukes én gang i uken. Feildosering kan føre til alvorlige bivirkninger, inkludert dødsfall. Pkt. 4.9: det er rapportert overdoser, noen ganger fatale, på grunn av feilaktig daglig inntak i stedet for ukentlig inntak. | [Preparatomtale Methotrexate Orion 2,5 mg tabletter, pkt. 4.2 og 4.9](https://produktinformasjon.legemiddelsok.no/preparatomtaler/15-10793.pdf) |
| DOS-alendronat70-daglig-* | Alendronat der navnet i FEST inneholder 70 mg (M05BA04) | Fast alendronat 70 mg ført daglig eller hver 3. dag. Nivå `advarsel`. | Preparatomtalen, pkt. 4.2: anbefalt dosering er én 70 mg tablett én gang i uken. | [Preparatomtale Alendronat Bluefish 70 mg, pkt. 4.2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/08-5760.pdf) |
| DOS-fentanylplaster-intervall-* | Fentanyl med legemiddelform depotplaster (N02AB03) | Fast fentanylplaster ført med annet intervall enn hver 3. dag. Nivå `vurder`. | Preparatomtalen, pkt. 4.2: plasteret bør skiftes hver 72. time. Pkt. 5.2: en farmakokinetisk modell tyder på at serumkonsentrasjonen av fentanyl kan øke dersom nytt plaster settes på etter 24 timer i stedet for etter 72 timer. | [Preparatomtale Fentanyl ratiopharm depotplaster, pkt. 4.2 og 5.2](https://produktinformasjon.legemiddelsok.no/preparatomtaler/06-3939.pdf) |
| DOS-buprenorfinplaster-intervall-* | Buprenorfin depotplaster med 5 til 30 mikrogram per time. Sterkere plaster har annet intervall og er ikke dekket (N02AE01) | Fast buprenorfinplaster (5 til 30 mikrogram per time) ført med annet intervall enn ukentlig. Nivå `vurder`. | Preparatomtalen, pkt. 4.2: plasteret bør administreres hver 7. dag og skal sitte på kontinuerlig i 7 dager. | [Preparatomtale Bugnanto depotplaster (buprenorfin), pkt. 4.2. Samme intervall i preparatomtalen for Norspan](https://produktinformasjon.legemiddelsok.no/preparatomtaler/13-9923.pdf) |

- `DOS-depotform-daglig-*` (`betinget`): depotinjeksjon, implantat eller depotplaster ført med daglig dosering. Dette er en rimelighetskontroll som bare bygger på legemiddelform og preparatnavn i FEST, ikke på preparatomtalen.
- STOPPFrail-G3 viser til `DOS-denosumab-seponering` når denosumab er blant legemidlene som utløser kriteriet.
- Preparatomtalen for Prolia som er brukt (hentet desember 2026) omtaler økt risiko for frakturer etter seponering, men nevner ikke multiple vertebrale frakturer uttrykkelig. Varselteksten går ikke lenger enn kildene.
