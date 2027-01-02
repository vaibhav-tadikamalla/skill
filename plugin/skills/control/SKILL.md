---
name: control
description: Thrifty status, profile, switch parts on or off, undo.
argument-hint: "[status|auto|standard|small|on [part]|off [part]|undo]"
disable-model-invocation: true
allowed-tools: Bash(node *)
---

Run `THRIFTY_DATA="${CLAUDE_PLUGIN_DATA}" node --disable-warning=ExperimentalWarning "${CLAUDE_PLUGIN_ROOT}/dist/thrifty.mjs" control $ARGUMENTS` once and repeat its output to the user as it is. Do nothing else.
