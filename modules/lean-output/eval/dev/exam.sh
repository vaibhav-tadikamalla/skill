#!/bin/sh
# The final exam, next batch of 10 runs. Run again until it says "round finished".
cd "$(dirname "$0")/.."; V=~/lean-eval/v
exec python3 run.py --set final --round exam2 --model sonnet --arms plain,old+400,new+400,ponytail --reps 2 --budget 3 --timeout 900 --parallel 5 --count 10 --plugins old=$V/old,new=$V/new
