import { addDays, shopDay } from '../lib/dates.js';
import { conflict, notFound } from '../lib/errors.js';
import { getCustomer } from '../customers/service.js';

const DAYS_TO_PAY = 14;

/** The invoice has its own copy of everything printed on it. */
export function createInvoice(db, order) {
  const c = getCustomer(db, order.customerId), day = shopDay(db.now()), year = day.slice(0, 4);
  const count = db.invoices.filter(i => i.number.startsWith(`${year}-`)).length;
  const invoice = {
    number: `${year}-${String(count + 1).padStart(4, '0')}`, orderId: order.id, customerId: c.id, name: c.name, address: c.address,
    day, dueDay: addDays(day, DAYS_TO_PAY), lines: order.lines.map(l => ({ text: `${l.qty} x ${l.name}`, cents: l.lineCents })),
    shippingCents: order.shippingCents, totalCents: order.totalCents, paidAt: null, reminders: [],
  };
  db.invoices.push(invoice);
  return invoice;
}

export function getInvoice(db, number) {
  const i = db.invoices.find(x => x.number === number);
  if (!i) throw notFound('Invoice');
  return i;
}

export function payInvoice(db, number) {
  const i = getInvoice(db, number);
  if (i.paidAt) throw conflict('ALREADY_PAID');
  i.paidAt = db.now();
  return i;
}
