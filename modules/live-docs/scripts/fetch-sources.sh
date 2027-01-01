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
get upstash/context7 98a38b71cfd5867f424f9f485d66212d86d90155
get arabold/docs-mcp-server 413607d8787e029528731e9399150aa3a9231ecf
get neuledge/context 99ba69e25644ba94e5d0b2e0c03d8df5c41544f7
get idosal/git-mcp c487a29895dcfcb5b672247e646426a56e2051c1
get AsyncFuncAI/deepwiki-open ae9300cac413ff3bdac963043859b299410a5f24
