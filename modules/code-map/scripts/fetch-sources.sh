#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.." && mkdir -p .sources && cd .sources
get() { # owner/repo commit
  local d="${1##*/}"
  [ -d "$d/.git" ] || git init -q "$d"
  git -C "$d" fetch -q --depth 1 "https://github.com/$1" "$2"
  git -C "$d" checkout -q FETCH_HEAD
  echo "ok $1"
}
get colbymchenry/codegraph f74bc59ff0cbcc43795b6a874129cc82cff35a7c
get oraios/serena 8fbaa08f2eb668316f7e9261fb595fe8f255561e
get zilliztech/claude-context c5326ccb8e2417ce0d512435cdd76ea6bad8f688
get tirth8205/code-review-graph 585e9c87150448173694147255ee0204f799bdbe
get Graphify-Labs/graphify ceb04c798b4043608bfa890b1eb2483cd0abc16f
