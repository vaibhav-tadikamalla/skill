import unittest

from praxis.booking import book
from praxis.cancelling import cancel
from praxis.errors import Refused
from tests.helpers import at, clinic


class Cancelling(unittest.TestCase):
    def test_room_is_free_again(self):
        c = clinic()
        a = book(c, 1, "north", at("2026-03-19 08:00"))
        cancel(c, a.id)
        self.assertEqual(book(c, 2, "north", at("2026-03-19 08:00")).room, "N1")

    def test_only_once(self):
        c = clinic()
        a = book(c, 1, "north", at("2026-03-19 08:00"))
        cancel(c, a.id)
        with self.assertRaises(Refused):
            cancel(c, a.id)
