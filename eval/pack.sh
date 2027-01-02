#!/bin/sh
# Copies the plugin as it is now into an arm folder: pack.sh NAME
set -e; here=$(cd "$(dirname "$0")/.." && pwd); to=/root/evalwork/arms/$1
(cd "$here/plugin" && node scripts/build.mjs); rm -rf "$to"; mkdir -p "$to"
cd "$here/plugin" && cp -r .claude-plugin hooks skills rules dist "$to/"; rm -f "$to"/hooks/*.test.ts
