import { euro } from '../lib/money.js';

const row = (text, cents) => `${text.padEnd(40)}${euro(cents).padStart(14)}`;

export const renderInvoice = i => [
  `Invoice ${i.number}`, i.name, i.address, `Date ${i.day}, please pay by ${i.dueDay}`, '',
  ...i.lines.map(l => row(l.text, l.cents)), row('Shipping', i.shippingCents), row('Total', i.totalCents),
].join('\n');
