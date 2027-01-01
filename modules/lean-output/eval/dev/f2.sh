#!/bin/sh
# Round F2: 10 runs with the batching line, 10 with the thinking line as well.
cd "$(dirname "$0")/.."; V=~/lean-eval/v
exec python3 run.py --set real --round f2 --model haiku --arms batch+400,think+400 --reps 2 --budget 1 --timeout 600 --parallel 5 --count 10 --plugins batch=$V/batch,think=$V/think
