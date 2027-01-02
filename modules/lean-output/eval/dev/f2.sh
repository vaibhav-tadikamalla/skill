#!/bin/sh
# Round F2: batch; edit = batch + "no edit scripts"; think = batch + the thinking line. 10 runs each, think 5 (last batch: ARMS=batch+400,edit+400).
cd "$(dirname "$0")/.."; V=~/lean-eval/v
exec python3 run.py --set real --round f2 --model haiku --arms ${ARMS:-batch+400,edit+400,think+400} --reps 2 --budget 1 --timeout 600 --parallel 5 --count ${COUNT:-10} --plugins batch=$V/batch,edit=$V/edit,think=$V/think
