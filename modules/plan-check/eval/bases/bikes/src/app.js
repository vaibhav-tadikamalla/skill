import { Problem } from './lib/problem.js';
import { freeBikes, getBike, publicBike } from './bikes.js';
import { addCustomer, getCustomer } from './customers.js';
import { boardPage } from './pages/board.js';
import { customerPage } from './pages/customer.js';
import { membersPage } from './pages/members.js';
import { receiptPage } from './pages/receipt.js';
import { bringBack, cancel, getRental, pickUp, reserve } from './rentals.js';
import { income, usage } from './reports.js';

const routes = {
  'GET /public/bikes': (db, _, q) => freeBikes(db, q.type, q.from, q.to).map(publicBike),
  'GET /public/bikes/:id': (db, { id }) => publicBike(getBike(db, id)),
  'GET /bikes/:id': (db, { id }) => getBike(db, id),
  'POST /customers': (db, _, q, body) => addCustomer(db, body),
  'GET /customers/:id': (db, { id }) => getCustomer(db, id),
  'POST /rentals': (db, _, q, body) => reserve(db, body),
  'GET /rentals/:id': (db, { id }) => getRental(db, id),
  'POST /rentals/:id/pickup': (db, { id }) => pickUp(db, id),
  'POST /rentals/:id/return': (db, { id }) => bringBack(db, id),
  'POST /rentals/:id/cancel': (db, { id }) => cancel(db, id),
  'GET /reports/income/:month': (db, { month }) => income(db, month),
  'GET /reports/usage': db => usage(db),
  'GET /pages/board': db => boardPage(db),
  'GET /pages/members': db => membersPage(db),
  'GET /pages/customers/:id': (db, { id }) => customerPage(db, getCustomer(db, id)),
  'GET /pages/receipts/:id': (db, { id }) => receiptPage(db, getRental(db, id)),
};

function find(method, path) {
  for (const [key, run] of Object.entries(routes)) {
    const [m, pattern] = key.split(' '), names = [];
    const found = m === method && path.match(new RegExp(`^${pattern.replace(/:(\w+)/g, (_, n) => (names.push(n), '([^/]+)'))}$`));
    if (found) return { run, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(found[i + 1])])) };
  }
  throw new Problem('NO_PAGE', 404);
}

export const createApp = db => ({
  handle(method, url, body = {}) {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    try {
      const { run, params } = find(method, pathname);
      return { status: 200, body: structuredClone(run(db, params, Object.fromEntries(searchParams), body)) };
    } catch (e) {
      if (!(e instanceof Problem)) throw e;
      return { status: e.status, body: { error: e.code } };
    }
  },
});
