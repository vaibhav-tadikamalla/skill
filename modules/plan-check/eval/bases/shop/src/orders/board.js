// The screen on the wall of the packing room.
const COLUMNS = { open: 'To pack', packed: 'To send', sent: 'On the way' };

export function packingBoard(db) {
  return Object.entries(COLUMNS).map(([status, title]) => ({ title, orders: db.orders.filter(o => o.status === status).map(o => o.id) }));
}
