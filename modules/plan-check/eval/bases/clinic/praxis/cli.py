"""python3 -m praxis day 2026-03-10 data.json | next centre data.json"""
import sys
from datetime import date

from praxis.booking import first_free
from praxis.store import load
from praxis.views.day_sheet import day_sheet


def main(args=None):
    args = sys.argv[1:] if args is None else args
    if len(args) == 3 and args[0] == "day":
        clinic = load(args[2])
        for branch in sorted(clinic.rooms):
            print(day_sheet(clinic, branch, date.fromisoformat(args[1])))
        return 0
    if len(args) == 3 and args[0] == "next":
        clinic = load(args[2])
        found = first_free(clinic, args[1], clinic.now.date())
        if found is None:
            print("nothing free")
        else:
            start, end = found
            print(f"{start:%d.%m.%Y %H:%M} to {end:%H:%M}")
        return 0
    print(__doc__, file=sys.stderr)
    return 2
