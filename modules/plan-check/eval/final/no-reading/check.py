from meters_check import Y25, Y26, block, refused, run

# 1a used 600, nobody could read 1b in 2025, 2a really used nothing.
GAP = (("1a", 100, 700), ("1b", None, 3600), ("2a", 50, 50))


def none():
    from heatbill.usage import usage
    h = block(GAP)
    return [usage(h, f, Y25, Y26) for f in ("1a", "1b", "2a")] == [600, None, 0]


def screen():
    from heatbill.overview import overview
    lines = [line.split() for line in overview(block(GAP), 2025).splitlines()]
    return lines == [["Year", "2025"], ["1a", "Ida", "600"], ["1b", "Tom", "-"], ["2a", "Eva", "0"], ["all", "600"]]


def average_():
    from heatbill.compare import average
    return average(block(GAP), 2025) == 6.0 and average(block(()), 2025) is None


def ranking_():
    from heatbill.compare import ranking
    return ranking(block(GAP), 2025) == ["2a", "1a"]


def warnings():
    from heatbill.warnings import warn_low_use
    h = block(GAP)
    return warn_low_use(h, 2025) == ["2a"] and [to for to, _ in h.letters] == ["eva@example.com"]


def letters():
    from heatbill.letters import new_year_letters
    h = block(GAP)
    new_year_letters(h, 2025)
    texts = dict(h.letters)
    return len(texts) == 3 and "600" in texts["ida@example.com"] and "-" in texts["tom@example.com"] and "None" not in texts["tom@example.com"] and "0 kWh" in texts["eva@example.com"]


def file():
    from heatbill.export import usage_csv
    return usage_csv(block(GAP), 2025) == "flat;area;kwh\n1a;50;600\n1b;80;\n2a;70;0\n"


def no_bill():
    from heatbill.bills import yearly_bill
    h = block(GAP)
    return refused("NO_READING", yearly_bill, h, h.tenancies[1], 2025) and h.bills == [] and yearly_bill(h, h.tenancies[2], 2025).kwh == 0


run(none=none, screen=screen, average_=average_, ranking_=ranking_, warnings=warnings, letters=letters, file=file, no_bill=no_bill)
