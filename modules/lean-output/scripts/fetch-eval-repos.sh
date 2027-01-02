#!/usr/bin/env bash
# Real projects for eval/real. Fixed commits, never committed here. Package install scripts are not run.
set -euo pipefail
cd "$(dirname "$0")/.." && mkdir -p .sources/real && cd .sources/real
get() {
  local d="${1##*/}"
  [ -d "$d/.git" ] || git init -q "$d"
  git -C "$d" fetch -q --depth 1 "https://github.com/$1" "$2"
  git -C "$d" checkout -qf FETCH_HEAD
  echo "ok $1"
}
get pallets/click fb0a8e1a6283e5267478120a6cc0a01909fff3b0
get tj/commander.js 6d7d1143f1a681dae2116f216cf255212a6208f8
get marshmallow-code/marshmallow af53a62edab7ae500662c3fcd0d624c8cb1dbfca
get expressjs/express 2b40687138943154feb41dbf378b3c795db54c72
[ -d express/node_modules ] || (cd express && npm install --ignore-scripts --no-audit --no-fund --silent)
python3 -c "import simplejson" 2>/dev/null || echo "marshmallow's tests need: pip install simplejson"
[ -d commander.js/node_modules ] || (cd commander.js && npm ci --ignore-scripts --no-audit --no-fund --silent)
