#!/usr/bin/env bash
# Release-gate THP Members: ALLES moet slagen vóór een push naar main.
# test/release-gate.sh [base-url]   (standaard lokaal op :8811; start zelf een server als die er niet is)
set -euo pipefail
cd "$(dirname "$0")/.."
export NODE_PATH=${NODE_PATH:-/workspace/thp/node_modules}
BASE=${1:-http://localhost:8811/}
if [[ "$BASE" == http://localhost:8811/ ]] && ! curl -fs -o /dev/null "$BASE"; then python3 -m http.server 8811 >/dev/null 2>&1 & sleep 1; fi
for f in *.js academy/*.js tools/*.js widget/*.js test/*.js; do node --check "$f"; done
echo "· THP Tools";            node test/tools-test.js
echo "· Eigen rijen (admin ziet geen habits van anderen)"; node test/own-test.js | tail -1
echo "· Kaarten v2 (THP Academy › THP Tools)"; node test/cards-test.js | tail -1
echo "· Alleen Brand Kit-kleuren in tools/* en academy/*"; node test/brandkit-colors-test.js | tail -1
echo "· Pijlers zonder Apparel (nieuwe items), oude waarde blijft"; node test/pillar-test.js | tail -1
echo "· Geen zichtbare versielabels"; node test/novis-test.js
echo "· Compacte THP Tools (lijstrijen, tikvlakken, CRUD 7 tools)"; node test/compact-test.js | tail -1
W=/workspace/thp-member-widget
if [[ -d $W ]]; then echo "· THP Widget";  (cd $W && node test/run.mjs | tail -1 && node test/app-integration.mjs "$OLDPWD" | tail -1); fi
RLS=/workspace/thp-members/supabase/tests/run.sh   # van THP Database (niet aanpassen)
if [[ -n "${SUPABASE_DB_URL:-}" && -x $RLS ]]; then echo "· RLS (THP Database)"; (cd "$(dirname $RLS)" && ./run.sh)
else echo "⚠ RLS-tests overgeslagen: SUPABASE_DB_URL niet gezet (of $RLS ontbreekt). Draai ze apart (zie tests/README.md)."; fi
echo "· Statusbalk / geen witte rand"; node test/strip-test.js | tail -1
echo "· Feed (leader) + Chat (lid ↔ leader)"; node test/feed-test.js | tail -1
echo "· Push-deeplinks + taal"; node test/notif-test.js | tail -1
echo "· Geen linkvoorbeeld/tooltip (iOS)"; node test/nolink-test.js | tail -1
echo "· Courses";             node test/course-test.js | tail -1
echo "· Courses 5 weken (draft-SQL lokaal gesimuleerd)"; node test/courses5-test.js | tail -1
echo "· Kader en linkroutes (kb_docs, pijlers, THP Tools-routes)"; node test/kader-test.js | tail -1
echo "· Movement (hub, events, community, opslag, Voortgang)"; node test/movement-test.js | tail -1
echo "· Geen middot of pijl in de schermen"; node test/nosymbols-test.js | tail -3
echo "· Alle 14 live lessen: geen foto, echte koppen, geen # of route"; node test/lessons-live-test.js | tail -2
echo "· Daily Pulse en Daily Reflection chronologisch"; node test/pulse-test.js | tail -1
echo "· Alleen de vier Brand Kit-kleuren"; node test/colors-test.js | tail -2
echo "· Sign-up gate (goedgekeurde aanvraag, P0001, bestaande login)"; node test/signup-test.js | tail -1
echo "· Apparel is mode en merchandise, geen pijler"; node test/apparel-test.js | tail -1
echo "· THP Lifestyle";       node test/lifestyle-test.js "$BASE"
# Ingelogde smoke alleen met een geldige sessie (access token nog >2 min geldig); anders overslaan met waarschuwing.
# Nooit zelf login-links/OTP aanvragen. Ingelogde dekking komt verder uit de gemockte tests (lifestyle-test, tools-test).
STATE=${THPM_STATE:-/workspace/members-test/state.json}
if node -e 'const s=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));const o=(s.origins||[]).flatMap(x=>x.localStorage||[]).find(x=>x.name==="thpm-auth");const t=o&&JSON.parse(o.value);process.exit(t&&t.expires_at*1000>Date.now()+120000?0:1)' "$STATE" 2>/dev/null; then
  echo "· smoke (ingelogd)";    node test/smoke.js "$BASE"
else
  echo "⚠ ingelogde smoke overgeslagen: geen geldige sessie in $STATE"
fi
echo "· smoke (uitgelogd)";     SMOKE_ANON=1 node test/smoke.js "$BASE"
echo "RELEASE GATE OK"
