#!/usr/bin/env bash
# Kjøres på serveren av .github/workflows/deploy-server.yml: «sjekk» leser bare, «legg-ut» oppdaterer.
# Utskriften havner i en offentlig logg: aldri .env, logglinjer fra tjenestene eller tall fra Garmin.
set -euo pipefail

main() {
  local oppgave=${1:-sjekk}
  cd "$HOME/openGym/treningsapp"
  if [ "$oppgave" = legg-ut ]; then legg_ut; fi
  sjekk
}

legg_ut() {
  echo "== Henter siste versjon"
  git pull --ff-only --quiet origin main || { echo "FEIL: serveren har egne endringer i openGym-mappen, så den kan ikke oppdateres automatisk"; exit 1; }
  # .env: bare de to linjene som gjelder helsesiden. En kopi av den forrige blir liggende ved siden av.
  grep -q '^OPENGYM_WEB_IMAGE=' .env || (umask 077; cp .env .env.forrige)
  sed -i 's/^SYNC_INTERVAL_MIN=30$/SYNC_INTERVAL_MIN=10/' .env
  if ! grep -q '^OPENGYM_WEB_IMAGE=' .env; then
    [ -z "$(tail -c1 .env)" ] || echo >> .env
    echo 'OPENGYM_WEB_IMAGE=ghcr.io/alexandersolheim89/opengym-web:edge' >> .env
  fi
  echo "== Starter nettsiden og garmin-sync"
  docker compose pull --quiet web > /dev/null 2>&1 || { echo "FEIL: fikk ikke hentet nettsiden"; exit 1; }
  docker compose build --quiet garmin-sync > /dev/null 2>&1 || { echo "FEIL: fikk ikke bygd garmin-sync"; exit 1; }
  docker compose up -d web garmin-sync > /dev/null 2>&1 || { echo "FEIL: fikk ikke startet tjenestene"; exit 1; }
  sleep 90   # første synk etter en oppdatering henter 30 dager
}

sjekk() {
  echo "== Versjon"
  git log -1 --format='openGym-mappen: %h %cs'
  echo "Egne endringer på serveren: $(git status --porcelain --untracked-files=no | wc -l)"
  echo "Nettside: $(grep '^OPENGYM_WEB_IMAGE=' .env | cut -d= -f2- || true)"
  echo "== Tjenester"
  docker compose ps --all --format '{{.Service}}: {{.State}}'
  echo "Ledig disk: $(df -h --output=avail / | tail -1 | tr -d ' ')"
  local domene; domene=$(sed -n 's/^DOMAIN=//p' .env | tr -d "\"'")
  echo "Nettadressen svarer: $(curl -s -o /dev/null -m 15 -w '%{http_code}' "https://$domene/api/health" || true)"
  echo "== Garmin-synk"
  echo "Nøkkel til openGym er lagt inn: $(grep -qE '^GARMIN_SYNC_OPENGYM_TOKEN=.{20}' .env && echo ja || echo nei)"
  if ! docker compose exec -T garmin-sync true < /dev/null 2> /dev/null; then echo "Kjører ikke"; return; fi
  docker compose exec -T garmin-sync python - 2> /dev/null <<'PY' || echo "Fikk ikke lest tilstanden"
import json, os
d = os.environ.get("GARMIN_TOKENS", "/tokens")
print("Innlogget på Garmin:", "ja" if any(f != "sync-state.json" for f in os.listdir(d)) else "nei")
try:
    s = json.load(open(os.path.join(d, "sync-state.json")))
except (OSError, ValueError):
    s = {}
print("Sist fullført:", s.get("last_ok") or "aldri")
print("Historikk til helsesiden hentet:", "ja" if s.get("health_version") else "nei")
PY
  local logg; logg=$(docker compose logs --no-log-prefix --since 24h garmin-sync 2> /dev/null || true)
  echo "Feil siste døgn: $(grep -c 'FEIL' <<< "$logg" || true)"
  # Bare hva slags feil den siste er, ikke teksten.
  case "$(grep 'FEIL' <<< "$logg" | tail -1 || true)" in
    "") ;;
    *429*|*"Too Many"*) echo "Siste feil: Garmin ber oss vente (for mange forespørsler)" ;;
    *TOKEN*) echo "Siste feil: nøkkelen til openGym mangler" ;;
    *"openGym svarte"*) echo "Siste feil: openGym avviste synken" ;;
    *ogin*|*401*|*uthent*|*oken*) echo "Siste feil: innloggingen på Garmin er utløpt" ;;
    *) echo "Siste feil: annet" ;;
  esac
}

main "$@"
