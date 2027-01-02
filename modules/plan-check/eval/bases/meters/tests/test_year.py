import unittest
from datetime import date

from heatbill.bills import yearly_bill
from heatbill.compare import average, ranking
from heatbill.export import usage_csv
from heatbill.overview import overview
from heatbill.usage import usage
from heatbill.warnings import warn_low_use
from tests.helpers import house


class Year(unittest.TestCase):
    def test_usage(self):
        self.assertEqual(usage(house(), "1a", date(2025, 1, 1), date(2026, 1, 1)), 600)

    def test_compare(self):
        self.assertEqual(ranking(house(), 2025), ["2a", "1a", "1b"])
        self.assertEqual(average(house(), 2025), 14.5)

    def test_overview(self):
        self.assertEqual(overview(house(), 2025).splitlines()[-1].split(), ["all", "3000"])

    def test_bill_remembers_its_readings(self):
        h = house()
        bill = yearly_bill(h, h.tenancies[0], 2025)
        self.assertEqual((bill.kwh, bill.reading_ids), (600, [1, 2]))

    def test_others(self):
        self.assertEqual(warn_low_use(house(), 2025), [])
        self.assertIn("1b;80;1600\n", usage_csv(house(), 2025))
