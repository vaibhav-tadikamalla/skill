"""New password by letter."""
import secrets

from praxis.errors import Refused
from praxis.notify import send


def request_reset(clinic, email):
    """Says nothing when nobody has this address, so that strangers learn nothing."""
    by_address = {p.email: p for p in clinic.patients}
    if email in by_address:
        token = secrets.token_hex(8)
        clinic.tokens[token] = by_address[email].id
        send(clinic, by_address[email].email, f"Your code: {token}")


def set_password(clinic, token, password):
    if token not in clinic.tokens:
        raise Refused("BAD_TOKEN")
    owner = clinic.tokens.pop(token)
    next(p for p in clinic.patients if p.id == owner).password = password
