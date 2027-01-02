"""python3 -m heatbill overview house.json 2026"""
import sys

from heatbill.overview import overview
from heatbill.store import load


def main(args=None):
    args = sys.argv[1:] if args is None else args
    if len(args) == 3 and args[0] == "overview":
        print(overview(load(args[1]), int(args[2])))
        return 0
    print(__doc__, file=sys.stderr)
    return 2
