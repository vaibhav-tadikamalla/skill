#!/bin/sh
# Tests of hooks/mod.ts in Claude Code's own test room. It reads every *.test.ts of a plugin, so it gets a copy without the Node tests.
set -e; cd "$(dirname "$0")/.."; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
cp -r .claude-plugin hooks rules skills "$t/"; claude plugin test "$t"
