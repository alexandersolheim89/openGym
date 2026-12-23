# Treningsapp

Treningsappen vår: [openGym](https://github.com/DuarteSantos8/openGym) på vår egen gratis server,
koblet mot Garmin Venu 4 og iPhone.

Det meste vårt ligger i denne mappen. Helsesiden og noen andre endringer ligger i `frontend/`, så
*Sync fork* på GitHub kan gi konflikter som må løses først.

## Mål

1. **All treningsdata på ett sted.** Styrkeøkter, løp, gåturer og sykkel fra Garmin havner i openGym,
   for oss begge.
2. **Bygg økta i appen og logg den på klokka.** En økt laget i openGym dukker opp som styrkeøkt på
   Venu 4. Det du logger på klokka (sett, repetisjoner, vekt, puls) kommer tilbake i openGym.

## Hvordan det henger sammen

```
 iPhone (openGym-appen) ─┐
                         ▼
 ┌──────────── Oracle Cloud (gratis), docker compose ────────────┐
 │ caddy (HTTPS) → web (openGym) → api (openGym) → data/          │
 │                                     ▲                          │
 │                                     │ /api/data                │
 │                 garmin-sync  ◄──────┘          (steg 2)        │
 └──────────────────────┬─────────────────────────────────────────┘
                        │ python-garminconnect (uoffisielt)
                        ▼
                 Garmin Connect ◄──► Venu 4
```

openGym kjører fra de ferdige imagene til utvikleren, bortsett fra nettsiden når
`OPENGYM_WEB_IMAGE` er satt: da er den bygd fra denne forken, med helsesiden.

## Status

- [ ] **Steg 1: server og openGym.** Se [docs/1-server-oracle.md](docs/1-server-oracle.md).
- [ ] **Steg 2: Garmin → openGym.** `garmin-sync` henter løp, gåturer, sykkel og annen kondisjon
      med tid, distanse og puls inn i openGym. Se [docs/2-garmin-sync.md](docs/2-garmin-sync.md).
- [ ] **Steg 3: openGym → Garmin.** Rutiner fra openGym lastes opp som styrkeøkter i Garmin Connect
      og legges i kalenderen, så de ligger klare på klokka. Krever en tabell som kobler
      openGym-øvelser til Garmin-øvelser.
- [ ] **Steg 4: Helsesiden.** Dagsform fra Garmin og treningen samlet på én side. Se
      [docs/3-helseside.md](docs/3-helseside.md).
- [ ] **Steg 5:** Oppdatere serveren fra GitHub, uten Terminal: [docs/4-utlegging.md](docs/4-utlegging.md).
- [ ] **Senere:** openGym sin egen klokkeapp for Venu 4 (`frontend/garmin` hos openGym). Den
      venter på at koblingen mot klokka blir ferdig i iPhone-appen.

## Ting å vite

- **Passkeys er låst til domenet.** Bytt aldri `RP_ID` etter at profilene er laget.
- **Dobbelttelling:** Garmin skriver økta til Apple Helse. Ikke slå på openGyms eksport av økter
  til Apple Helse, ellers telles kaloriene to ganger.
- **Garmin-koblingen er uoffisiell** (python-garminconnect). Den kan slutte å virke når Garmin
  endrer innloggingen. Da stopper synken til biblioteket er oppdatert. Ingen data går tapt.
- **Backup:** `data/` krypteres og lastes opp til Google Drive hver natt (`scripts/backup.sh`).
