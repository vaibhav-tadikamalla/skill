#!/bin/sh
# Round F1, next batch of 10 runs. Run again until it says "round finished". ARMS=old+400,quality+400 was used for the last batch (see FINAL.md).
cd "$(dirname "$0")/.."; V=~/lean-eval/v
exec python3 run.py --set real --round f1 --model haiku --arms ${ARMS:-old+400,short+400,quality+400,guard+400} --reps 2 --budget 1 --timeout 600 --parallel 5 --count 10 \
  --plugins old=$V/old,short=$V/short,quality=$V/quality,guard=$V/guard
