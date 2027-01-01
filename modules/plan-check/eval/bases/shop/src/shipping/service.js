import { log } from '../lib/audit.js';
import { AppError } from '../lib/errors.js';
import { getOrder } from '../orders/service.js';

/** Sends one parcel. The order counts as sent with the last one. */
export function sendParcel(db, orderId, { last = true } = {}) {
  const order = getOrder(db, orderId);
  if (order.status !== 'packed' && order.status !== 'open') throw new AppError('ORDER_NOT_READY');
  order.parcels.push({ sentAt: db.now(), deliveredAt: null });
  if (last) order.status = 'sent';
  log(db, 'order.parcel', orderId);
  return order;
}

export function parcelArrived(db, orderId, index) {
  const parcel = getOrder(db, orderId).parcels[index];
  if (!parcel) throw new AppError('PARCEL_UNKNOWN');
  parcel.deliveredAt = db.now();
}
