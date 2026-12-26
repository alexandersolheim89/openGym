# Treningsplaner

Planfiler som importeres i openGym: **Plan** → menyen øverst til høyre → **Import a plan file**.
Importen legger rutinene til ved siden av det du har, den overskriver ingenting.

## Hvilken plan skal jeg velge?

Kjør én plan om gangen.

| Plan | Sted | Økter | Tid per økt (anslag) | Passer når |
|---|---|---|---|---|
| Kombi jobb og hjemme | begge | 3 i uka | 35–45 min | du trener både på jobb og hjemme |
| Hjemme over- og underkropp | hjemme | 3–4 i uka | ca. 30 min | du vil trene ofte, men kort |
| Hjemme kort 20 min | hjemme | 2–3 i uka | 15–20 min | dårlig tid, eller på vei tilbake |
| Jobb over- og underkropp | jobb | 3–4 i uka | 30–40 min | du vil ha variasjon fra Jobb A–C |
| Helkropp garasjen | hjemme | 2–3 i uka | 45–50 min | helkropp og løping i samme økt |
| Jobbgym stang og manualer | jobb | 3 i uka | 45–55 min | helkropp med tunge stangløft |

De fire øverste har med et ferdig program. Etter importen: **Plan** → **Programmes** → velg
programmet → start. Da setter appen opp rekkefølgen selv og begynner rolig (RPE 6, altså rundt
4 reps igjen i hvert sett) før det øker. Når du avslutter programmet, får du tilbake planen du
hadde fra før. Vektene fyller du inn selv på første økt.

For øvelser med én arm eller ett bein teller appen begge sider samlet: 16–24 betyr 8–12 per side.

## helkropp-garasjen.opengym-plan.json

Helkropp for hjemmegarasjen (manualer 2,5–24 kg, benk, kettlebell 12 og 16 kg, mølle).
Mål: holde styrken, bygge muskler og god form, 2–3 økter i uka. Kjøres som rotasjon A → B.

| Helkropp A | | Helkropp B | |
|---|---|---|---|
| Goblet squat + enarms roing | 4 × 8–12 | Bulgarsk utfall + roing mot skråbenk | 3 × 8–12 / 10–12 |
| Benkpress + rumensk markløft | 3 × 8–12 | Skulderpress + kettlebell-swing | 3 × 8–12 / 15 |
| Sidehev + bicepscurl | 3 × 12–15 / 2 × 10–15 | Skråbenkpress + triceps | 3 × 10–12 / 2 × 10–15 |
| Mølle, rolig jogg sone 2 | 15 min | Mølle, intervaller 6 × 1/1 min | 15 min |

Alle styrkeøvelser bruker double progression: klarer du toppen av rep-intervallet i alle sett,
foreslår appen neste manual. Første økt setter utgangspunktet, så vektene fyller du inn selv.

## jobbgym-stang-manualer.opengym-plan.json

Helkropp for treningsrommet på jobb. Hovedøktene bruker **kun stang og manualer** (pluss benk og
halvt stativ). Maskinene på jobb ligger med som alternativer og en egen variasjonsøkt.
Mål: bli sterkere på grunnøvelsene og bygge muskler, 3 økter i uka på 45–55 min.
Kjøres som rotasjon A → B → C, så en uke du bare rekker to økter, fortsetter du der du slapp.

| Jobb A: Knebøy og benk | | Jobb B: Markløft og press | | Jobb C: Hofte og rygg | |
|---|---|---|---|---|---|
| Knebøy (stang) | 4 × 5 | Markløft (stang) | 3 × 5 | Rumensk markløft (stang) | 3 × 6–10 |
| Benkpress (stang) | 4 × 5 | Stående skulderpress (stang) | 4 × 6–8 | Benkpress manualer + roing stang | 3 × 8–12 |
| Enarms roing + sidehev (manualer) | 3 × 8–12 / 12–15 | Skråbenk + bakre skulder (manualer) | 3 × 8–12 / 12–15 | Bulgarsk utfall + tåhev (manualer) | 3 × 8–12 / 12–15 |
| Hammercurl (manualer) | 2 × 10–15 | Triceps over hodet (manual) | 2 × 10–15 | Curl + liggende triceps (stang) | 2 × 10–15 |

- **Tunge stangøvelser** (knebøy, benk, markløft) går på lineær progresjon: klarer du alle
  repsene, legger appen på 2,5 kg (5 kg i markløft) neste gang. Begynn lett nok til at du har
  2–3 reps igjen i hvert sett de første ukene.
- **Resten** går på double progression: klarer du toppen av rep-intervallet i alle sett, går
  du opp i vekt og starter nederst i intervallet igjen.
- Pausene står i appen (3 min på de tunge, 2 min på mellomtunge, 60–90 s på supersettene).
- Varm opp med 2–3 lette sett på første stangøvelse. Første økt setter utgangspunktet, så
  vektene fyller du inn selv.

### Korte økter (25–30 min)

For dager med dårlig tid. Samme øvelser som hovedøkta, færre sett, uten armene på slutten.
Bruk den korte versjonen i stedet for den vanlige og fortsett rotasjonen som før. Vektene
følger øvelsen, så progresjonen går videre.

| Jobb A kort | | Jobb B kort | | Jobb C kort | |
|---|---|---|---|---|---|
| Knebøy (stang) | 3 × 5 | Markløft (stang) | 2 × 5 | Rumensk markløft (stang) | 3 × 6–10 |
| Benkpress (stang) | 3 × 5 | Stående skulderpress (stang) | 3 × 6–8 | Benkpress manualer + roing stang | 3 × 8–12 |
| Enarms roing + sidehev | 2 × 8–12 / 12–15 | Skråbenk + bakre skulder | 2 × 8–12 / 12–15 | | |

### Maskiner

- **Alternativer i hovedøktene:** er stativet eller benken opptatt, kan du bytte øvelsen i økta.
  Knebøy og bulgarsk utfall → sittende beinpress, stangroing og enarms roing → kabelroing,
  rumensk markløft → lårcurl, sidehev → sidehev i kabel, triceps → triceps-pushdown i kabel.
- **Jobb M: Maskiner** (ca. 35 min) er en egen variasjonsøkt, for eksempel som fjerde økt eller
  når du trenger en roligere uke: nedtrekk + beinpress, kabelroing + lårcurl, leggspark + triceps.
  Nedtrekk er den eneste vertikale draøvelsen i planen, så den er fin å ta med av og til.

## kombi-jobb-hjemme.opengym-plan.json

Tre helkroppsøkter: de tunge stangløftene på jobb, manualer og mølle hjemme. Programmet varer i
6 uker (den siste er lett) og legger øktene på mandag, torsdag og lørdag.

| Kombi 1 (jobb), mandag | | Kombi 2 (jobb), torsdag | | Kombi 3 (hjemme), lørdag | |
|---|---|---|---|---|---|
| Knebøy (stang) | 3 × 5 | Markløft (stang) | 3 × 5 | Bulgarsk utfall + roing mot skråbenk | 3 × 8–12 per bein / 10–12 |
| Benkpress (stang) | 3 × 5 | Stående skulderpress (stang) | 3 × 6–8 | Skråbenk + rumensk markløft | 3 × 8–12 |
| Roing (stang) | 3 × 8–12 | Benkpress + enarms roing (manualer) | 3 × 8–12 | Bakre skulder + triceps | 2 × 12–15 / 10–15 |
| Sidehev + hammercurl | 2 × 12–15 / 10–15 | Planke | 2 × 40 s | Mølle, rolig sone 2 | 15 min |

## hjemme-over-under.opengym-plan.json

Manualer, benk og kettlebell. Rotasjon: overkropp 1 → underkropp 1 → overkropp 2 → underkropp 2.
Programmet varer i 6 uker, den siste er lett.

| Overkropp 1 | | Underkropp 1 | | Overkropp 2 | | Underkropp 2 | |
|---|---|---|---|---|---|---|---|
| Benkpress + enarms roing | 3 × 8–12 | Goblet squat + rumensk markløft | 3 × 10–15 / 8–12 | Skråbenk + roing mot skråbenk | 3 × 8–12 / 10–12 | Bulgarsk utfall + kettlebell-swing | 3 × 8–12 per bein / 15 |
| Skulderpress + bakre skulder | 3 × 8–12 / 12–15 | Utfall bakover + tåhev | 3 × 8–12 per bein / 12–20 | Sidehev + pullover | 3 × 12–15 / 10–12 | Markløft på ett bein + tåhev på ett bein | 3 × 8–12 / 10–15 per bein |
| Curl + triceps | 2 × 10–15 | Planke | 3 × 30 s | Hammercurl + push-ups | 2 × 10–15 / 12 | Sideplanke | 2 × 25 s per side |

## hjemme-kort-20min.opengym-plan.json

For travle dager, eller som en myk start etter en pause. Rotasjon 1 → 2 → 3, programmet varer i
4 uker.

| Kort 1: Kettlebell | | Kort 2: Manualer | | Kort 3: Uten utstyr | |
|---|---|---|---|---|---|
| Goblet squat + enarms roing + swing | 3 × 12 / 10 per arm / 15 | Benkpress + roing | 3 × 8–12 | Knebøy + push-ups + seteløft + planke | 3 × 15 / 10 / 15 / 30 s |
| Dead bug | 2 × 10 | Rumensk markløft + skulderpress | 3 × 8–12 | | |

## jobb-over-under.opengym-plan.json

Kun stang og manualer (pluss benk og halvt stativ). Rotasjon: overkropp 1 → underkropp 1 →
overkropp 2 → underkropp 2. Programmet varer i 6 uker, den siste er lett.

| Overkropp 1 | | Underkropp 1 | | Overkropp 2 | | Underkropp 2 | |
|---|---|---|---|---|---|---|---|
| Benkpress (stang) | 3 × 5 | Knebøy (stang) | 3 × 5 | Stående skulderpress (stang) | 3 × 6–8 | Markløft (stang) | 3 × 5 |
| Pendlay-roing (stang) | 3 × 6–8 | Rumensk markløft (stang) | 3 × 6–10 | Skråbenk (manualer) + roing (stang) | 3 × 8–12 | Frontbøy (stang) | 3 × 6–8 |
| Skulderpress + bakre skulder (manualer) | 3 × 8–12 / 12–15 | Utfall bakover + tåhev (manualer) | 2 × 8–12 per bein / 12–15 | Sidehev (manualer) | 3 × 12–15 | Hip thrust (stang) | 3 × 8–12 |
| Hammercurl + triceps (manualer) | 2 × 10–15 | Planke | 2 × 40 s | Curl + liggende triceps (stang) | 2 × 10–15 | Sideplanke | 2 × 30 s per side |
