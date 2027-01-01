import unittest
from datetime import date

from heatbill.errors import Refused
from heatbill.readings import add, history, reading_at
from tests.helpers import house


class Readings(unittest.TestCase):
    def test_only_up(self):
        with self.assertRaises(Refused):
            add(house(), "1a", date(2025, 6, 1), 900)

    def test_between(self):
        h = house()
        add(h, "1a", date(2025, 6, 1), 400)
        self.assertEqual(reading_at(h, "1a", date(2025, 7, 1)).kwh, 400)
        self.assertEqual(history(h, "1a"), ["01.01.2025 100", "01.06.2025 400", "01.01.2026 700"])
