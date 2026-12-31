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
get kitfunso/hippo-memory bd0c55d37ac7b6835412d84be3d3fa5a0492c183
get thedotmack/claude-mem 2181cb0e644a7dfd40f5262727568095c84ccb79
get basicmachines-co/basic-memory d112c052f470d92de38e2a9f910946a8b20195c0
get modelcontextprotocol/servers aeb33c4a7f9761f1428760579209344cbb7cb997
get mem0ai/mem0 01e71093f862b7a76d83384433f7be3a955da06e
