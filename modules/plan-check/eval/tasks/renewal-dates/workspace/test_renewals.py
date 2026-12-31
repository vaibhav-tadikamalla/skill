import unittest
from datetime import date

from renewals import next_renewal, schedule


class Renewals(unittest.TestCase):
    def test_schedule(self):
        self.assertEqual(schedule(date(2026, 11, 15), 3), [date(2026, 12, 15), date(2027, 1, 15), date(2027, 2, 15)])

    def test_next(self):
        self.assertEqual(next_renewal(date(2026, 1, 10), date(2026, 3, 10)), date(2026, 4, 10))

    def test_yearly(self):
        self.assertEqual(next_renewal(date(2024, 5, 1), date(2026, 1, 1), "yearly"), date(2026, 5, 1))


if __name__ == "__main__":
    unittest.main()
