import unittest

from praxis.waiting import accept, join, offer
from tests.helpers import at, clinic


class WaitingList(unittest.TestCase):
    def test_one_after_the_other(self):
        c = clinic()
        first = join(c, 1, "north")
        self.assertIs(offer(c, "north", at("2026-03-12 09:00")), first)
        accept(c, first)
        self.assertIsNone(offer(c, "north", at("2026-03-12 09:00")))

    def test_other_branch(self):
        c = clinic()
        join(c, 1, "south")
        self.assertIsNone(offer(c, "north", at("2026-03-12 09:00")))
