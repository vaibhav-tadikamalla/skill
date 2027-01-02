#!/usr/bin/env bash
# Builds everything the final exam needs, from official releases. Linux, as root (each run gets its own mount room), Node 22+, Python 3.13, about 3 GB.
# EVAL_WORK=/root/evalwork bash setup.sh      Afterwards: python3 verify.py exam   (no model, must be all good)
set -eu
here=$(cd "$(dirname "$0")" && pwd); repo=$(dirname "$here"); W=${EVAL_WORK:-/root/evalwork}; mkdir -p "$W"/{dl,base,arms,rivals,node/fastify}
pack() { (cd "$W/dl" && f=$(npm pack "$1" --silent | tail -1) && mkdir -p "$2" && tar xf "$f" -C "$2" --strip-components=1); }
pypi() { # name version folder. The source file is only downloaded and unpacked: pip would also build it.
  url=$(curl -fsS "https://pypi.org/pypi/$1/$2/json" | python3 -c 'import json,sys; print(next(u["url"] for u in json.load(sys.stdin)["urls"] if u["packagetype"] == "sdist"))')
  curl -fsS "$url" -o "$W/dl/$3.tar.gz"; mkdir -p "$W/base/$3"; tar xf "$W/dl/$3.tar.gz" -C "$W/base/$3" --strip-components=1; }
pypi salt 3008.7 salt & pypi werkzeug 3.1.9 werkzeug & pypi sqlglot 30.41.0 sqlglot &
pypi django 6.1.4 django & pypi click 8.5.1 click & pypi marshmallow 4.4.0 marshmallow &  # only for the joining tests
pack core-js@3.52.0 "$W/base/corejs" & pack fastify@5.12.10 "$W/base/fastify" &
pack @dietrichgebert/ponytail@5.4.0 "$W/arms/ponytail" & wait
for p in "$W"/base/*; do [ -d "$p/.git" ] || (cd "$p" && git init -q && git add -A && git -c user.name=dev -c user.email=dev@example.com commit -qm initial); done
# fastify's own tests need its development packages. No install scripts are run.
cp "$W/base/fastify/package.json" "$W/node/fastify/"; cp "$here/fastify-lock.json" "$W/node/fastify/package-lock.json"; (cd "$W/node/fastify" && npm ci --ignore-scripts --no-audit --no-fund --silent) &
(cd "$W/rivals" && { [ -f package.json ] || npm init -y >/dev/null; } && npm i --ignore-scripts --no-audit --no-fund --silent @colbymchenry/codegraph@1.6.7) &
env() { python3 -m venv "$W/$1" && "$W/$1/bin/pip" -q install --disable-pip-version-check -r "$here/$2"; }
env venv requirements.txt & env venv-salt requirements-salt.txt & wait
# The sides. lean-output and thrifty come from this repository, at the commits named in FROZEN.md.
cp -r "$here/rival-codegraph" "$W/arms/codegraph"
# Ponytail: its own Claude Code hooks, skills and rules. Only the status band is left out: it never shows in `claude -p`.
(cd "$W/arms/ponytail" && mkdir -p .claude-plugin && cp hooks/claude-codex-hooks.json hooks/hooks.json && echo '{"name":"ponytail","version":"5.4.0","description":"Ponytail 5.4.0 from npm, whole plugin without the status band"}' >.claude-plugin/plugin.json && rm -rf .opencode .qoder .qoder-plugin README.md pi-extension skills/plugin.json)
mkdir -p "$W/arms/lean" "$W/arms/thrifty"; git -C "$repo" cat-file -e 6558b40 2>/dev/null || git -C "$repo" fetch -q origin module/lean-output
git -C "$repo" archive 6558b40:modules/lean-output .claude-plugin/plugin.json dist hooks package.json rules.md skills | tar x -C "$W/arms/lean"
git -C "$repo" archive b2e3707:plugin .claude-plugin hooks dist rules skills package.json LICENSE | tar x -C "$W/arms/thrifty"
echo "ready in $W"
