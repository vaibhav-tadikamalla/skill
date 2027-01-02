python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('praxis/accounts.py',("def find_by_email","def same(email):\n    \"\"\"The form in which addresses are compared.\"\"\"\n    return email.strip().lower()\n\n\ndef find_by_email"),('p.email == email), None)','same(p.email) == same(email)), None)'),('p.email == email for','same(p.email) == same(email) for'))
ed('praxis/reset.py',("p.email: p for","same(p.email): p for"),("    if email in","    email = same(email)\n    if email in"),("from praxis.errors","from praxis.accounts import same\nfrom praxis.errors"))
ed('praxis/invites.py',("i.email != email","same(i.email) != same(email)"),("import register","import register, same"))
ed('praxis/imports.py',("{p.email for","{same(p.email) for"),("if email in known","if same(email) in known"),("known.add(email)","known.add(same(email))"),("from praxis.store","from praxis.accounts import same\nfrom praxis.store"))
ed('praxis/notify.py',("    people =","    from praxis.accounts import same\n\n    gone = {same(e) for e in clinic.unsubscribed}\n    people ="),("p.email not in clinic.unsubscribed","same(p.email) not in gone"))
PY
