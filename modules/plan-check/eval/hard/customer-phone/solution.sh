python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
ed('src/customers/service.js',("'newsletter'];","'newsletter', 'phone'];"),("newsletter: input.newsletter === true,","newsletter: input.newsletter === true, phone,"),
("  const customer = { id","  const phone = phoneNumber(input.phone);\n  const customer = { id"),
("  const changed =","  if (input.phone !== undefined) input = { ...input, phone: phoneNumber(input.phone) };\n  const changed ="),
("export function createCustomer","""function phoneNumber(text) {
  if (!text?.trim()) return null;
  const n = text.replace(/[\\s\\-/.()]/g, '').replace(/^00/, '+').replace(/^0/, '+49');
  if (!/^\\+\\d{8,15}$/.test(n)) throw new AppError('PHONE_INVALID');
  return n;
}

export function createCustomer"""))
ed('src/privacy/data.js',("address: c.address,","address: c.address, phone: c.phone ?? null,"))
ed('src/privacy/anonymise.js',("  customer.newsletter","  customer.phone = null;\n  customer.newsletter"))
PY
