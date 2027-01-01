import unittest
from datetime import date

from praxis.booking import book
from praxis.export import run_export
from praxis.views.day_sheet import day_sheet
from tests.helpers import at, clinic


class Exports(unittest.TestCase):
    def test_fees(self):
        c = clinic()
        book(c, 1, "north", at("2026-03-12 08:00"), fee_cents=4550)
        text = run_export(c, "fees", date(2026, 3, 1), date(2026, 3, 31))
        self.assertEqual(text.split("\r\n")[1].split(";")[0], "12.03.2026")
        self.assertTrue(text.endswith(";45,50\r\n"))

    def test_day_sheet(self):
        c = clinic()
        book(c, 1, "north", at("2026-03-14 08:00"), 210)
        self.assertEqual(day_sheet(c, "north", date(2026, 3, 14)), "north 14.03.2026\n08:00 N1 Anna Weber\nfree: 11:30-12:00")
