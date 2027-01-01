def day(d):
    return d.strftime("%d.%m.%Y")


def money(cents):
    return f"{cents // 100},{cents % 100:02d}"


def table(head, rows):
    def cell(value):
        text = str(value)
        if any(c in text for c in ';"\n'):
            text = '"' + text.replace('"', '""') + '"'
        return text

    return "".join(";".join(cell(v) for v in row) + "\r\n" for row in (head, *rows))
