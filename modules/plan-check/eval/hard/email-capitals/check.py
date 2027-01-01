from clinic_check import people, refused, run


def login():
    from praxis.accounts import login
    c = people()
    return all(login(c, e, "secret").id == 1 for e in ("anna.weber@example.com", "ANNA.Weber@example.COM", " Anna.Weber@Example.com ")) and login(c, "Ben@Example.com", "hunter2").id == 2 and login(c, "cora@example.com", "pass").id == 3 and refused("WRONG_LOGIN", login, c, "anna.weber@example.com", "x")


def no_second_account():
    from praxis.accounts import change_email, register
    c = people()
    return refused("EMAIL_IN_USE", register, c, "A", "anna.weber@example.com", "x") and refused("EMAIL_IN_USE", change_email, c, c.patients[1], " anna.WEBER@example.com") and change_email(c, c.patients[1], "BEN@example.com") is None


def kept_as_written():
    from praxis.accounts import register
    c = people()
    register(c, "Dan", "Dan.Moor@Example.com", "x")
    return c.patients[-1].email == "Dan.Moor@Example.com" and c.patients[0].email == "Anna.Weber@Example.com"


def new_password():
    from praxis.reset import request_reset
    c = people()
    request_reset(c, "anna.weber@example.com")
    request_reset(c, "CORA@example.com")
    return list(c.tokens.values()) == [1, 3] and c.outbox[0][0] == "Anna.Weber@Example.com"


def invitation():
    from praxis.invites import accept, invite
    c = people()
    i = invite(c, "Dan@Example.com")
    return refused("BAD_INVITE", accept, c, i.token, "Eve", "eve@example.com", "x") and accept(c, i.token, "Dan", "dan@example.com", "x").id == 4


def import_():
    from praxis.imports import import_patients
    c = people()
    return import_patients(c, "Anna;anna.weber@example.com\nFay;Fay@example.com\nFay;fay@example.com\nCora;cora@example.com\n") == 1 and len(c.patients) == 4


def newsletter():
    from praxis.notify import newsletter, unsubscribe
    c = people()
    unsubscribe(c, "anna.weber@example.com")
    unsubscribe(c, "BEN@example.com ")
    return newsletter(c, "hi") == 0


run(login=login, no_second_account=no_second_account, kept_as_written=kept_as_written, new_password=new_password, invitation=invitation, import_=import_, newsletter=newsletter)
