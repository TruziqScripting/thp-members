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
W=/workspace/thp-member-widget
if [[ -d $W ]]; then echo "· THP Widget";  (cd $W && node test/run.mjs | tail -1 && node test/app-integration.mjs "$OLDPWD" | tail -1); fi
RLS=/workspace/thp-members/supabase/tests/run.sh   # van THP Database (niet aanpassen)
if [[ -n "${SUPABASE_DB_URL:-}" && -x $RLS ]]; then echo "· RLS (THP Database)"; (cd "$(dirname $RLS)" && ./run.sh)
else echo "⚠ RLS-tests overgeslagen: SUPABASE_DB_URL niet gezet (of $RLS ontbreekt). Draai ze apart (zie tests/README.md)."; fi
echo "· THP Lifestyle";       node test/lifestyle-test.js "$BASE"
echo "· smoke";                node test/smoke.js "$BASE"
echo "RELEASE GATE OK"
