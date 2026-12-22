# Steg 2: Garmin-synk

`garmin-sync` er en liten tjeneste på serveren. Hvert 10. minutt henter den nye aktiviteter fra
Garmin Connect og legger dem inn i openGym som økter, med tid, distanse, fart og puls.

| Garmin | I openGym |
|---|---|
| Løping, terrengløp | Run |
| Mølle | Run on treadmill |
| Gåtur, fottur | Walking |
| Sykkel, terrengsykkel | Riding outdoor bicycle |
| Innesykkel | Stationary bike |
| El-sykkel | Riding outdoor bicycle, merket «el-sykkel» i notatet |
| Romaskin, crosstrainer | Rowing, elliptical |
| Inneklatring, buldring, klatring | «Klatring» (egen øvelse, lages første gang) |
| **Styrke** | «Styrkeøkt (Garmin)» med tid, puls og kalorier. Settene Garmin gjettet står i notatet, så de ikke gir feil rekorder. **Hoppes over** når du har logget en økt i openGym på samme tid. |

**Dagsform** legges også inn hver dag, under **Kroppsmål** i openGym (egne felt med grafer):
hvilepuls, HRV natt, søvn (timer), søvnscore, Body Battery morgen, stress (snitt), skritt og VO2max. Bare
Garmin-feltene endres, aldri mål du har lagt inn selv. Sletter du et av feltene i appen, lages
det ikke igjen. Kroppsmål ligger under modulen **Body** (Settings → Modules).

Til [Helse-siden](3-helseside.md) hentes også søvnfaser, treningsberedskap, pustefrekvens, oksygenmetning,
kalorier, intensitetsminutter, etasjer og kondisjonsalder, når klokka leverer dem. De feltene er skrudd av i
innsjekken for kroppsmål. Kurvene for Body Battery og stress, målene dine og høyden (til BMI) lagres
bare for siste dag. Dagens tall hentes hver runde, de siste dagene hver halvtime.

**Vekt** du legger inn på klokka eller i Garmin Connect havner i vektgrafen i openGym. Har du
veid deg i openGym samme dag, vinner den, og en dag du har slettet i appen kommer ikke tilbake.

Hver økt får et notat som `Fra Garmin · 5,21 km · 28:14 · 5:25 /km · snittpuls 148 · 312 kcal`.
Samme aktivitet legges aldri inn to ganger, og en økt du sletter i appen kommer ikke tilbake.
Første gang hentes de siste 30 dagene.

**Viktig å vite:** tjenesten bruker det uoffisielle biblioteket `python-garminconnect`. Endrer
Garmin innloggingen sin, kan synken stoppe til biblioteket er oppdatert. Ingen data går tapt.

---

Alt under skjer **på serveren** (`ssh -i … ubuntu@79.76.57.22`).

## 1. Hent den nye versjonen

```bash
cd ~/openGym && git pull && cd treningsapp
```

## 2. Gi tjenesten tilgang til din openGym-profil

1. I **Safari** på iPhonen: `https://solheim-trening.duckdns.org` → **Settings** → **Pair the mobile app** → Face ID.
2. På serveren, bytt `KODEN` med koden (innen 5 minutter):

```bash
T=$(curl -s -X POST https://solheim-trening.duckdns.org/api/pair/redeem -H 'Content-Type: application/json' -d '{"code":"KODEN"}' | grep -o '"token":"[^"]*"' | cut -d'"' -f4); echo "Lengde: ${#T}"
```

`Lengde:` skal være over 50. Legg nøkkelen i `.env`:

```bash
sed -i '/^GARMIN_SYNC_OPENGYM_TOKEN=/d' .env && echo "GARMIN_SYNC_OPENGYM_TOKEN=$T" >> .env && unset T && grep -c GARMIN_SYNC_OPENGYM_TOKEN .env
```

Den skal skrive `1`.

## 3. Bygg tjenesten

```bash
docker compose build garmin-sync
```

Tar et par minutter første gang på den lille serveren.

## 4. Logg inn på Garmin (én gang)

```bash
mkdir -p garmin-tokens && docker compose run --rm garmin-sync login
```

Skriv e-post og passord til Garmin. Passordet vises ikke mens du skriver, og det lagres ikke.
Har du totrinnsbekreftelse, spør den etter koden Garmin sender deg.

## 5. Prøv uten å lagre

```bash
docker compose run --rm garmin-sync once --dry-run
```

Den viser hvilke økter den **ville** lagt inn, uten å endre noe i openGym.

## 6. Start den

```bash
docker compose up -d garmin-sync && docker compose logs -f garmin-sync
```

Etter noen sekunder skal du se `Lagt inn …`-linjer for øktene. **Ctrl+C** for å slutte å følge med.
Tjenesten går videre i bakgrunnen og starter av seg selv når serveren starter.

## Øktene dine på klokka

Rutinene i openGym (Hjemme A, Hjemme B, Express, Jobb …) lastes opp som styrkeøkter i Garmin
Connect og sendes til klokka. Endrer du en rutine i appen, oppdateres økta innen 10 minutter;
sletter du den, forsvinner den fra Garmin.

**På klokka:** Styrke → hold inne / Meny → **Økter** → velg økta. Klokka viser øvelse, reps og
hvile; du bekrefter reps og vekt per sett. Startvekten er det du løftet sist i openGym.

**Tilbake i openGym:** når klokka har synket, kommer økta inn med de ekte øvelsene og settene,
krysser av i rotasjonen og gir vektforslag til neste gang, akkurat som en økt logget i appen.
Logger du samme økt i appen også, hoppes klokkas versjon over.

Øvelsene er koblet til Garmins katalog i `garmin-sync/garmin_workouts.py`. En øvelse uten
kobling er ikke med på klokka (loggen sier fra); legg den til der.

## Styrke fra openGym til Garmin

Styrkeøkter du logger i openGym sendes til Garmin Connect, så Garmin har de ekte settene:

- **Startet du styrkeaktiviteten på klokka:** settene fra openGym (øvelse, reps, kg) fylles inn
  i aktiviteten og erstatter Garmins gjetning. Puls og treningsbelastning fra klokka beholdes, og
  aktiviteten får rutinens navn.
- **Uten klokke:** økta lastes opp som en egen styrkeaktivitet, laget av openGyms .fit-eksport.
  Det skjer først 3 timer etter økta, så klokka rekker å synke hvis du hadde den på.

Bare økter fra og med første kjøring sendes, ikke historikken. Oppvarmingen på mølla tas ikke
med blant settene. Slås av med `PUSH_TO_GARMIN=0` i `.env`.

## Se hva Garmin har lagret om styrkeøktene

```bash
docker compose run --rm garmin-sync styrke
```

Viser øvelser, reps og vekt per sett for styrkeøktene siste 30 dager. Lagrer ingenting.

## Hente eldre aktiviteter på nytt

Etter at nye aktivitetstyper er lagt til, henter vanlig synk bare de siste 3 dagene. For å ta
med eldre aktiviteter og dagsform (allerede innlagte økter dobles ikke):

```bash
docker compose run --rm garmin-sync once --days 30
```

## Når noe stopper

```bash
docker compose logs --tail 30 garmin-sync
```

- **`FEIL: … 401`** fra openGym: nøkkelen i `.env` er utløpt eller trukket tilbake. Gjør steg 2
  på nytt, og kjør `docker compose up -d garmin-sync`.
- **Feil om innlogging til Garmin**: kjør steg 4 på nytt. Hjelper ikke det, har Garmin endret
  noe. Oppdater `garminconnect` i `garmin-sync/requirements.txt` og bygg på nytt (steg 3).

## Fruen

Hun trenger sin egen tjeneste med sin egen Garmin-innlogging og sin egen openGym-nøkkel. Det
legger vi til når hun er klar.
