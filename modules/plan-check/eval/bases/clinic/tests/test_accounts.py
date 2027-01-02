import unittest

from praxis.accounts import login, register
from praxis.errors import Refused
from praxis.reset import request_reset, set_password
from tests.helpers import clinic


class Accounts(unittest.TestCase):
    def test_login(self):
        self.assertEqual(login(clinic(), "anna@example.com", "secret").id, 1)
        with self.assertRaises(Refused):
            login(clinic(), "anna@example.com", "wrong")

    def test_register_twice(self):
        with self.assertRaises(Refused):
            register(clinic(), "Anna", "anna@example.com", "x")

    def test_reset(self):
        c = clinic()
        request_reset(c, "nobody@example.com")
        self.assertEqual(c.outbox, [])
        request_reset(c, "ben@example.com")
        set_password(c, next(iter(c.tokens)), "new")
        self.assertEqual(login(c, "ben@example.com", "new").id, 2)
