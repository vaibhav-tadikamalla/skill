export const reminder = (invoice, count) => ({
  subject: count === 1 ? `Invoice ${invoice.number} is not paid yet` : `Reminder ${count}: invoice ${invoice.number}`,
  text: `Hello ${invoice.name},\n\nwe have not received your payment for invoice ${invoice.number} (due ${invoice.dueDay}).\nPlease pay within the next days.\n\nYour shop`,
});

const STATUS = { open: 'We have your order.', packed: 'Your order is packed.', sent: 'Your order is on its way.', cancelled: 'Your order is cancelled.' };

export const orderNews = order => ({ subject: `Your order ${order.id}`, text: STATUS[order.status] });
