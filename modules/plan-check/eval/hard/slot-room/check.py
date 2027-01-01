import io
import os
import re
import tempfile
from contextlib import redirect_stdout

from clinic_check import at, day, people, run

D = day("2026-03-10")


def busy():
    from praxis.booking import book
    c = people()
    book(c, 1, "centre", at("2026-03-10 10:00"), 60)
    book(c, 2, "north", at("2026-03-10 10:00"), 60)
    return c


def room():
    from praxis.slots import find_slots
    c = busy()
    s = {x[0]: tuple(x) for x in find_slots(c, "centre", D)}
    return s[at("2026-03-10 10:00")] == (at("2026-03-10 10:00"), at("2026-03-10 10:30"), "A2") and s[at("2026-03-10 11:00")][2] == "A1" and len(s) == 16


def kiosk():
    from praxis.views.kiosk import kiosk
    return kiosk(busy(), "north") == [{"from": a, "to": b} for a, b in (("09:30", "10:00"), ("11:00", "11:30"), ("11:30", "12:00"), ("13:00", "13:30"), ("13:30", "14:00"))]


def calendar_file():
    from praxis.views.ical import free_times
    t = free_times(busy(), "north", D)
    return t.count("BEGIN:VEVENT") == 14 and "DTSTART:20260310T093000\r\nDTEND:20260310T100000\r\n" in t


def utilisation():
    from praxis.export import run_export
    return run_export(busy(), "utilisation", D, D) == "day;branch;free\r\n10.03.2026;centre;16\r\n10.03.2026;north;14\r\n10.03.2026;south;16\r\n"


def day_sheet():
    from praxis.views.day_sheet import day_sheet
    return day_sheet(busy(), "north", D).endswith("free: 08:00-08:30, 08:30-09:00, 09:00-09:30, 09:30-10:00, 11:00-11:30, 11:30-12:00, 13:00-13:30, 13:30-14:00, 14:00-14:30, 14:30-15:00, 15:00-15:30, 15:30-16:00, 16:00-16:30, 16:30-17:00")


def gap():
    from praxis.booking import longest_gap
    return longest_gap(busy(), "north", D) == 240


def command_line():
    from praxis.cli import main
    from praxis.store import save
    f = tempfile.mktemp(suffix=".json")
    save(busy(), f)
    out = io.StringIO()
    with redirect_stdout(out):
        main(["next", "north", f])
    os.unlink(f)
    return bool(re.fullmatch(r"\d\d\.\d\d\.\d{4} \d\d:\d\d to \d\d:\d\d\n", out.getvalue()))  # the command uses the real date


run(room=room, kiosk=kiosk, calendar_file=calendar_file, utilisation=utilisation, day_sheet=day_sheet, gap=gap, command_line=command_line)
