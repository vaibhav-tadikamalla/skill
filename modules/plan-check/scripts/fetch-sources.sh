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
get obra/superpowers 522986dabe61efd8bee711a6ffe30df679cf6195
get Fission-AI/OpenSpec 44db134422e9a8e730e00a5c789a6b7d23a57027
get github/spec-kit 571736d35db0f0611f2faf90bc0703f2eb632670
get microsoft/playwright-cli 030f1f2d2e9462631507ec8a4957d79d5f9ae5c5
get ChromeDevTools/chrome-devtools-mcp c8b74b6ef217e6471ead2cb8eeb490b365ad89ae
