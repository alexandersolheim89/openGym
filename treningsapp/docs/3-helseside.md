# Steg 4: Helsesiden

Siden **Health** samler dagsformen fra Garmin og treningen i openGym:

- **Dagens råd** ut fra søvn, HRV, hvilepuls, Body Battery og gårsdagens stress, sammenlignet med ditt eget snitt de
  siste fire ukene. Det trengs minst sju dager med tall før siden har noe å sammenligne med.
- **Dagen i detalj:** søvnfasene i natt, Body Battery og stress gjennom dagen, puls, kalorier, og skritt,
  etasjer og intensitetsminutter mot målene dine i Garmin.
- **Alle Garmin-tallene** med det som er vanlig for deg. Trykk på et tall for å se grafen.
- **Trening siste 7 dager** mot en vanlig uke, i økter og minutter, med aktive dager og løpte kilometer.
- **Musklene** som ikke er restituert ennå, og når de er klare.
- **Når det sist kom tall fra Garmin.** Står det en advarsel der, har klokka ikke synket, eller så
  har `garmin-sync` stoppet.

Du finner den under **Stats → Body → More → Health**, og som et kort på forsiden de dagene det har
kommet tall. Siden bruker tallene `garmin-sync` legger inn, så den må kjøre
([2-garmin-sync.md](2-garmin-sync.md)). Den er ikke en medisinsk vurdering.

**Siden vises bare på nettadressen din**, ikke i openGym-appen fra App Store.

## 1. Bygg vår versjon på GitHub (én gang)

1. Åpne [Actions](https://github.com/alexandersolheim89/openGym/actions) og trykk **I understand
   my workflows, go ahead and enable them**.
2. Velg **Publish Docker images** → **Run workflow** → **Run workflow**. Vent til den er grønn.

Etterpå bygges den på nytt av seg selv hver gang noe endres i `main`.

## 2. Bytt nettsiden på serveren

Enklest er å la GitHub gjøre dette og steg 3: [4-utlegging.md](4-utlegging.md). For hånd på serveren:

```bash
cd ~/openGym && git pull && cd treningsapp
echo 'OPENGYM_WEB_IMAGE=ghcr.io/alexandersolheim89/opengym-web:edge' >> .env
sed -i 's/^SYNC_INTERVAL_MIN=30$/SYNC_INTERVAL_MIN=10/' .env
docker compose pull web && docker compose up -d --build web garmin-sync
```

Får du `denied` på `pull`, er pakken privat: åpne den under **Packages** på GitHub-profilen din →
**Package settings** → **Change visibility** → **Public**.

## 3. Sjekk at Garmin-synken kjører

```bash
docker compose ps garmin-sync && docker compose logs --tail 20 garmin-sync
```

Den skal stå som `Up`, og loggen skal ikke ha linjer med `FEIL`. Mangler den, følg
[2-garmin-sync.md](2-garmin-sync.md).

## 4. Legg den på hjemskjermen

Åpne nettadressen i Safari → **Del** → **Legg til på Hjem-skjerm**.

## Tilbake til utviklerens versjon

Slett linjen `OPENGYM_WEB_IMAGE` i `.env` og kjør `docker compose up -d web`. Ingen data endres.
