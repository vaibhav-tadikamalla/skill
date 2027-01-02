"""Free times as a calendar file, for the web page."""
from praxis.slots import find_slots


def free_times(clinic, branch, day):
    out = ["BEGIN:VCALENDAR", "VERSION:2.0"]
    for slot in find_slots(clinic, branch, day):
        begin, end = (t.strftime("%Y%m%dT%H%M%S") for t in slot)
        out += ["BEGIN:VEVENT", f"DTSTART:{begin}", f"DTEND:{end}", "SUMMARY:free", "END:VEVENT"]
    return "\r\n".join(out + ["END:VCALENDAR", ""])
