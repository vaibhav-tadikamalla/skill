---
name: setup
description: Turn the shorter start-up skill list on or off, or show its status.
argument-hint: "[on|off|status]"
disable-model-invocation: true
allowed-tools: Bash(node *)
---

Run `node "${CLAUDE_PLUGIN_ROOT}/dist/setup.js" $ARGUMENTS` once (use `on` when no argument was given) and repeat its message to the user. Do nothing else.
