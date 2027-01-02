#!/bin/sh
# Puts the plugin versions of the final round in ~/lean-eval/v: old (commit 6558b40), short, quality, batch, edit, think, new (rules only), guard (quality + hook).
set -eu; cd "$(dirname "$0")/../.."; V=~/lean-eval/v; rm -rf "$V"; mkdir -p "$V"
git -C ../.. archive 6558b40 modules/lean-output/rules.md modules/lean-output/dist modules/lean-output/hooks modules/lean-output/skills modules/lean-output/.claude-plugin modules/lean-output/package.json | tar -x -C "$V" --strip-components=2 --one-top-level=old
for v in short quality batch edit think new guard; do cp -r "$V/old" "$V/$v"; cp "eval/dev/rules/$v.md" "$V/$v/rules.md" 2>/dev/null || cp eval/dev/rules/quality.md "$V/$v/rules.md"; done
git show 09cae65:modules/lean-output/dist/guard.js > "$V/guard/dist/guard.js"  # the hook is deleted, see FINAL.md
python3 - "$V/guard/hooks/hooks.json" <<'P'
import json,sys
j=json.load(open(sys.argv[1])); j["hooks"]["PreToolUse"]=[{"matcher":"Read|Bash","hooks":[{"type":"command","command":"node","args":["${CLAUDE_PLUGIN_ROOT}/dist/guard.js"],"timeout":5}]}]
json.dump(j,open(sys.argv[1],"w"),indent=2)
P
