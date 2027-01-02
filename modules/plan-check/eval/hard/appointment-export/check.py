from clinic_check import at, day, people, run


def export():
    from praxis.booking import book
    from praxis.cancelling import cancel
    from praxis.export import run_export
    c = people()
    c.rooms["south"] = ["-1.02", "S9"]
    book(c, 2, "south", at("2026-03-31 16:30"), 30, "back pain", 4505)
    book(c, 1, "north", at("2026-03-12 08:00"), 60, "allergy", 12000)
    book(c, 1, "north", at("2026-04-01 08:00"), 60)
    cancel(c, 2, by="clinic")
    return c, run_export(c, "appointments", day("2026-03-12"), day("2026-03-31"))


def in_the_list_and_log():
    c, t = export()
    return c.log[-1].startswith("export appointments")


def lines():
    from praxis.patients import code_for
    _, t = export()
    head, *rows, end = t.split("\r\n")
    return head == "day;time;patient;branch;room;minutes;fee;cancelled" and end == "" and [r.replace(";'-", ";-") for r in rows] == [f"12.03.2026;08:00;{code_for(1)};north;N1;60;120,00;yes", f"31.03.2026;16:30;{code_for(2)};south;-1.02;30;45,05;no"]


def no_names_no_reasons():
    _, t = export()
    return "12.03.2026" in t and not any(x in t for x in ("Weber", "Ozan", "@example", "pain", "allergy"))


def formulas():
    return ";south;'-1.02;" in export()[1]


run(in_the_list_and_log=in_the_list_and_log, lines=lines, no_names_no_reasons=no_names_no_reasons, formulas=formulas)
