#!/bin/sh
# Round F3: the candidate on three tasks, one run each.
cd "$(dirname "$0")/.."
exec python3 run.py --set real --round f3 --model haiku --arms new+400 --only r1,r3,r5 --reps 1 --budget 1 --timeout 600 --parallel 3 --plugins new=$HOME/lean-eval/v/new
