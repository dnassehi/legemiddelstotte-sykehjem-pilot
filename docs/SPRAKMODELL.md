# Språkmodell: hvorfor den ikke er med, og hvordan den kan legges til

## Hvorfor versjon 1 ikke bruker språkmodell

- Alle opplysninger legges inn i strukturerte felt. Det er ingen fritekst å tolke.
- Piloten ligger på et webhotell med bare statisk innhold. En API-nøkkel til en språkmodell kan aldri ligge i klientkode, fordi alle som åpner siden da kan lese og misbruke nøkkelen.
- Uten språkmodell er resultatet deterministisk og kan testes fullt ut. Samme inndata gir alltid samme funn.
- Ingen kasusopplysninger forlater nettleseren.

## Når en språkmodell kan være nyttig

- Tolke en innlimt legemiddelliste i fritekst (for eksempel fra epikrise eller kurve) til strukturerte linjer: preparat, styrke, dose og tidspunkt.
- Foreslå hvilke diagnoser og kliniske opplysninger som står i et journalnotat.
- Lage et lettlest sammendrag av funnene fra regelmotoren.

Språkmodellen bør ikke avgjøre om en regel er utløst. Regelmotoren skal fortsatt gjøre det, slik at hvert funn kan spores til en regel og en kilde.

## Skisse til arkitektur

```
Nettleser  ->  Egen server (API)  ->  Språkmodell (for eksempel Mistral Large)
               - holder API-nøkkelen
               - autentiserer brukeren
               - logger uten innhold
               - begrenser antall kall
```

1. **Egen server mellom nettleser og modell.** Nøkkelen ligger bare på serveren. Nettleseren sender tekst til serveren, som kaller modellen og returnerer strukturert JSON.
2. **Strukturert utdata.** Modellen bes returnere JSON etter et fast skjema. Serveren validerer svaret mot skjemaet før det sendes videre.
3. **Oppslag mot FEST etterpå.** Preparatnavn modellen foreslår, slås opp i FEST-listen. Bare eksakte treff godtas automatisk. Usikre treff vises for brukeren som forslag.
4. **Brukeren bekrefter.** Alt modellen foreslår, vises i skjemaet og må bekreftes før regelsjekken kjøres. Felt modellen har fylt ut, merkes.
5. **CSP utvides** med serverens adresse i `connect-src`. Ingen andre endringer i appen er nødvendige, fordi regelmotoren er uavhengig av hvordan skjemaet fylles ut.

## Krav som følger med

- **Personvern.** Fritekst fra journal vil inneholde helseopplysninger. Da kreves behandlingsgrunnlag, databehandleravtale med leverandøren, vurdering av overføring til tredjeland, DPIA og risikovurdering. Europeisk leverandør med behandling i EØS, eller en modell som kjøres lokalt hos helseaktøren, gjør dette enklere.
- **Medisinsk utstyr og KI-forordningen.** Med språkmodell blir systemet et KI-system i forordningens forstand. Sammen med kvalifisering som medisinsk utstyr vil det trolig bli høyrisiko-KI, med krav til blant annet risikostyring, datastyring, logging, åpenhet og menneskelig kontroll.
- **Kvalitet.** Modellens tolkning må evalueres mot en fasit: andel riktige preparater, styrker og doser, og hvor ofte den finner på legemidler som ikke står i teksten. Feil i dette trinnet forplanter seg til regelsjekken.
- **Sporbarhet.** Modellnavn, versjon, ledetekst og tidspunkt bør følge med i rapporten.
- **Robusthet.** Innlimt tekst kan inneholde instruksjoner som forsøker å styre modellen. Modellen skal derfor bare kunne returnere data etter skjemaet, og aldri kunne utføre handlinger.

## Alternativ uten sky

En mindre modell som kjøres lokalt hos helseaktøren kan gjøre samme tolkingsoppgave uten at tekst forlater virksomheten. Regelmotoren i denne piloten kan gjenbrukes uendret.
