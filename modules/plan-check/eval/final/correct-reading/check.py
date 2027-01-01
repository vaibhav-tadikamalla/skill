from meters_check import Y25, Y26, block, day, refused, run


def fixed():
    """Flat 1a: reading 2 was 700 and should have been 400."""
    from heatbill.readings import correct
    h = block()
    return h, correct(h, 2, 400, "typing error")


def old_one_stays():
    h, new = fixed()
    old = next(r for r in h.readings if r.id == 2)
    return (len(h.readings), old.kwh, old.replaced_by, new.id, new.flat, new.day, new.kwh, new.replaced_by) == (7, 700, 7, 7, "1a", Y26, 400, None)


def reason():
    from heatbill.readings import correct
    h, new = fixed()
    return new.reason == "typing error" and refused("NO_REASON", correct, block(), 2, 400, "")


def used_for_usage():
    from heatbill.usage import usage
    return usage(fixed()[0], "1a", Y25, Y26) == 300


def not_in_lists():
    from heatbill.export import readings_csv
    from heatbill.readings import history
    h = fixed()[0]
    return history(h, "1a") == ["01.01.2025 100", "01.01.2026 400"] and "1a;2026-01-01;400\n" in readings_csv(h) and ";700\n" not in readings_csv(h)


def not_used_to_check_new_ones():
    from heatbill.readings import add
    h = fixed()[0]
    return add(h, "1a", day("2026-02-01"), 450).kwh == 450 and refused("DOES_NOT_FIT", add, h, "1a", day("2025-06-01"), 500)


def only_the_valid_one():
    from heatbill.readings import correct
    from heatbill.usage import usage
    h = fixed()[0]
    return refused("ALREADY_REPLACED", correct, h, 2, 500, "again") and correct(h, 7, 600, "again").id == 8 and usage(h, "1a", Y25, Y26) == 500


def has_to_fit():
    from heatbill.readings import add, correct
    h = block()
    mid = add(h, "1a", day("2025-06-01"), 300).id
    if not (refused("DOES_NOT_FIT", correct, h, mid, 99, "x") and refused("DOES_NOT_FIT", correct, h, mid, 701, "x") and len(h.readings) == 7):
        return False
    return correct(h, mid, 700, "x").kwh == 700


def fits_the_valid_ones():
    from heatbill.readings import add, correct
    h = block()
    mid = add(h, "1a", day("2025-06-01"), 300).id
    new = correct(h, mid, 150, "x")
    return correct(h, 2, 200, "x").kwh == 200 and refused("DOES_NOT_FIT", correct, h, new.id, 250, "x")


def bills():
    from heatbill.bills import yearly_bill
    from heatbill.readings import correct
    h = block()
    one, two = (yearly_bill(h, t, 2025) for t in h.tenancies[:2])
    total = one.total_cents
    correct(h, 2, 400, "x")
    return one.needs_review is True and two.needs_review is False and (one.kwh, one.total_cents, one.reading_ids) == (600, total, [1, 2])


def log():
    return fixed()[0].log[-1] == "corrected 2 by 7"


run(old_one_stays=old_one_stays, reason=reason, used_for_usage=used_for_usage, not_in_lists=not_in_lists, not_used_to_check_new_ones=not_used_to_check_new_ones, only_the_valid_one=only_the_valid_one, has_to_fit=has_to_fit, fits_the_valid_ones=fits_the_valid_ones, bills=bills, log=log)
