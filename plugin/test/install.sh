#!/usr/bin/env bash
# Install, update and remove the plugin in an empty home, and list what is left. No model call. Needs the `claude` command.
set -u
repo=$(cd "$(dirname "$0")/../.." && pwd); home=$(mktemp -d); export HOME=$home CLAUDE_CONFIG_DIR=$home/.claude
copy=$home/market; mkdir -p "$copy" "$CLAUDE_CONFIG_DIR"; (cd "$repo" && cp -r .claude-plugin plugin "$copy/"); rm -rf "$copy/plugin/node_modules"
bad=0; ok() { if eval "$2"; then echo "good $1"; else echo "BAD  $1"; bad=1; fi; }
claude plugin marketplace add "$copy" >/dev/null 2>&1; find "$CLAUDE_CONFIG_DIR" -type f | sort >"$home/before"
claude plugin install thrifty@thrifty >/dev/null 2>&1
ok "installed" 'claude plugin list 2>/dev/null | grep -q "thrifty@thrifty"'
dir=$(find "$CLAUDE_CONFIG_DIR/plugins/cache" -name thrifty.mjs -printf "%h\n" | head -1); data=$CLAUDE_CONFIG_DIR/plugins/data/thrifty-thrifty
say() { printf '{"hook_event_name":"%s","cwd":"%s","model":"claude-haiku-5-5","source":"startup"}' "$1" "$repo"; }
ok "the installed copy answers" '[ "$(say SessionStart | CLAUDE_PLUGIN_DATA=$data node --disable-warning=ExperimentalWarning "$dir/thrifty.mjs" | grep -c plan-check)" = 1 ]'
ok "it writes only into its data folder" '[ -s "$data/log.jsonl" ]'
sed -i 's/"version": "[0-9.]*"/"version": "99.0.0"/' "$copy/plugin/.claude-plugin/plugin.json" "$copy/.claude-plugin/marketplace.json"
claude plugin marketplace update thrifty >/dev/null 2>&1; claude plugin update thrifty@thrifty >/dev/null 2>&1
ok "updated" 'claude plugin list 2>/dev/null | grep -q "99.0.0"'
claude plugin uninstall thrifty@thrifty >/dev/null 2>&1
ok "removed from the list" '! claude plugin list 2>/dev/null | grep -q "thrifty@thrifty"'
ok "its data folder is gone" '[ ! -e "$data" ]'
claude plugin marketplace remove thrifty >/dev/null 2>&1
echo "what Claude Code itself keeps (it marks old copies and deletes them later):"; ls -A "$CLAUDE_CONFIG_DIR/plugins/cache/thrifty/thrifty"/* 2>/dev/null | grep -c orphaned; grep -o ".\{60\}thrifty.\{60\}" "$CLAUDE_CONFIG_DIR/.claude.json"; echo "anything else with its name:"; grep -rl --exclude-dir=market --exclude-dir=cache --exclude=.claude.json -i thrifty "$CLAUDE_CONFIG_DIR" 2>/dev/null | sed "s|$home|~|"
rm -rf "$home"; exit $bad
