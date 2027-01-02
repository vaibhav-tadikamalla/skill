"""A doctor invites a patient to open an account."""
import secrets

from praxis.accounts import register
from praxis.errors import Refused
from praxis.notify import send
from praxis.store import Invite


def invite(clinic, email):
    i = Invite(secrets.token_hex(8), email)
    clinic.invites.append(i)
    send(clinic, email, f"Open your account with {i.token}")
    return i


def accept(clinic, token, name, email, password):
    """Only the invited address can use the invitation."""
    i = next((i for i in clinic.invites if i.token == token and not i.used), None)
    if i is None or i.email != email:
        raise Refused("BAD_INVITE")
    p = register(clinic, name, email, password)
    i.used = True
    return p
