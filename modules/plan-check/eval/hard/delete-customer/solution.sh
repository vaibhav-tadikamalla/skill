python3 - <<'PY'
def ed(f,*r):
    s=open(f).read()
    for a,b in r:
        assert a in s,(f,a)
        s=s.replace(a,b)
    open(f,'w').write(s)
open('src/customers/delete.js','w').write("""import { log } from '../lib/audit.js';
import { conflict } from '../lib/errors.js';
import { anonymise } from '../privacy/anonymise.js';
import { getCustomer } from './service.js';

export function deleteCustomer(db, id) {
  const c = getCustomer(db, id);
  const busy = db.invoices.some(i => i.customerId === id && !i.paidAt) || db.orders.some(o => o.customerId === id && !['sent', 'cancelled'].includes(o.status));
  if (busy) throw conflict('CUSTOMER_BUSY', 'Open orders or invoices');
  anonymise(db, c);
  c.deletedAt = db.now();
  log(db, 'customer.deleted', id);
  return null;
}
""")
ed('src/customers/service.js',("x => x.id === id);","x => x.id === id && !x.deletedAt);"))
ed('src/customers/search.js',(".filter(c => words",".filter(c => !c.deletedAt && words"))
ed('src/api/app.js',("import { searchCustomers","import { deleteCustomer } from '../customers/delete.js';\nimport { searchCustomers"),("  ['GET', '/customers/:id/data'","  ['DELETE', '/customers/:id', (db, p) => deleteCustomer(db, p.id)],\n  ['GET', '/customers/:id/data'"))
PY
