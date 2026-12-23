# Steg 5: Legg ut på serveren fra GitHub

Workflowen **Legg ut på serveren** logger inn på serveren og oppdaterer den, så du slipper Terminal.
Den kjører bare når noen starter den, og bare fra `main`.

## 1. Legg inn nøkkelen (én gang)

1. Finn filen `ssh-key-….key`, som du lastet ned da du laget serveren. Søk etter `ssh-key` i Finder på
   Mac-en. Filen som slutter på `.pub` er feil fil.
2. Åpne den i TextEdit (høyreklikk → **Åpne i** → **Andre** → TextEdit) og kopier alt, fra
   `-----BEGIN` til og med siste `-----`.
3. Åpne [New repository secret](https://github.com/alexandersolheim89/openGym/settings/secrets/actions/new),
   skriv `SERVER_SSH_KEY` som navn, lim inn under **Secret** og trykk **Add secret**.

Nøkkelen gir full tilgang til serveren. Den ligger kryptert hos GitHub og kan ikke leses igjen der.
Ikke lim den inn andre steder. Vil du trekke den tilbake, sletter du hemmeligheten.

## 2. Kjør

[Legg ut på serveren](https://github.com/alexandersolheim89/openGym/actions/workflows/deploy-server.yml) →
**Run workflow**:

- **sjekk** leser bare: hvilken versjon som kjører, om tjenestene er oppe og om Garmin-synken virker.
- **legg-ut** henter siste versjon, bytter til vår nettside og starter nettsiden og `garmin-sync` på nytt.
  Treningsdataene røres ikke.

Loggen er offentlig, så den viser bare om ting virker, aldri treningsdata, tall fra Garmin eller `.env`.
