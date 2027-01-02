import { addDays, shopDay } from '../lib/dates.js';
import { send } from '../mail/send.js';
import { reminder } from '../mail/templates.js';

/** Writes to everybody whose invoice is late. Returns the number of letters. */
export function reminders(db) {
  const today = shopDay(db.now());
  let count = 0;
  for (const i of db.invoices) {
    const last = i.reminders.at(-1) ?? i.dueDay;
    if (i.paidAt || today < addDays(last, 2)) continue;
    const c = db.customers.find(x => x.id === i.customerId);
    if (!c?.email) continue;
    i.reminders.push(today);
    send(db, c.email, reminder(i, i.reminders.length));
    count++;
  }
  return count;
}
