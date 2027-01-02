import unittest

from praxis.booking import book, first_free, longest_gap
from praxis.errors import Refused
from praxis.slots import find_slots
from tests.helpers import at, clinic


class Booking(unittest.TestCase):
    def test_rooms_fill_up(self):
        c = clinic()
        self.assertEqual(book(c, 1, "centre", at("2026-03-11 08:00")).room, "A1")
        self.assertEqual(book(c, 2, "centre", at("2026-03-11 08:00")).room, "A2")
        with self.assertRaises(Refused):
            book(c, 3, "centre", at("2026-03-11 08:00"))

    def test_slots(self):
        c = clinic()
        self.assertEqual(len(find_slots(c, "north", at("2026-03-11 00:00").date())), 16)
        book(c, 1, "north", at("2026-03-11 08:00"), 60)
        self.assertEqual(first_free(c, "north", at("2026-03-11 00:00").date())[0], at("2026-03-11 09:00"))

    def test_gap(self):
        c = clinic()
        book(c, 1, "north", at("2026-03-11 10:00"))
        self.assertEqual(longest_gap(c, "north", at("2026-03-11 00:00").date()), 240)
