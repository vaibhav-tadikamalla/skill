import unittest
from datetime import date

from heatbill.sharing import share
from tests.helpers import house


class Sharing(unittest.TestCase):
    def test_nothing_gets_lost(self):
        parts = share(house(), 300000, date(2025, 1, 1), date(2026, 1, 1))
        self.assertEqual(sum(parts.values()), 300000)
        self.assertNotIn("K1", parts)
