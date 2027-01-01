import { AppError, notFound } from '../lib/errors.js';
import { createCustomer, getCustomer, updateCustomer } from '../customers/service.js';
import { searchCustomers } from '../customers/search.js';
import { accountingExport } from '../exports/accounting.js';
import { customersExport } from '../exports/customers.js';
import { newsletterExport } from '../exports/newsletter.js';
import { getInvoice, payInvoice } from '../invoices/service.js';
import { renderInvoice } from '../invoices/render.js';
import { packingBoard } from '../orders/board.js';
import { cancelOrder, getOrder, listOrders, packOrder, placeOrder } from '../orders/service.js';
import { personalData } from '../privacy/data.js';
import { bestsellers } from '../reports/bestsellers.js';
import { dailyReport } from '../reports/daily.js';
import { monthlyReport } from '../reports/monthly.js';
import { returnRate } from '../reports/returnRate.js';
import { waitingOrders } from '../reports/waiting.js';
import { announceReturn } from '../returns/service.js';
import { parcelArrived, sendParcel } from '../shipping/service.js';
import { partnerCreate, partnerList, partnerOrder } from './partner.js';

const routes = [
  ['GET', '/customers', (db, _, q) => searchCustomers(db, q.text)],
  ['POST', '/customers', (db, _, q, body) => createCustomer(db, body)],
  ['GET', '/customers/:id', (db, p) => getCustomer(db, p.id)],
  ['PATCH', '/customers/:id', (db, p, q, body) => updateCustomer(db, p.id, body)],
  ['GET', '/customers/:id/data', (db, p) => personalData(db, p.id)],
  ['GET', '/orders', (db, _, q) => listOrders(db, q)],
  ['POST', '/orders', (db, _, q, body) => placeOrder(db, body)],
  ['GET', '/orders/waiting', db => waitingOrders(db)],
  ['GET', '/orders/board', db => packingBoard(db)],
  ['GET', '/orders/:id', (db, p) => getOrder(db, p.id)],
  ['POST', '/orders/:id/pack', (db, p) => packOrder(db, p.id)],
  ['POST', '/orders/:id/cancel', (db, p) => cancelOrder(db, p.id)],
  ['POST', '/orders/:id/parcels', (db, p, q, body) => sendParcel(db, p.id, body)],
  ['POST', '/orders/:id/parcels/:n/arrived', (db, p) => parcelArrived(db, p.id, Number(p.n))],
  ['POST', '/orders/:id/returns', (db, p, q, body) => announceReturn(db, p.id, body.items)],
  ['GET', '/invoices/:number', (db, p) => getInvoice(db, p.number)],
  ['GET', '/invoices/:number/print', (db, p) => renderInvoice(getInvoice(db, p.number))],
  ['POST', '/invoices/:number/pay', (db, p) => payInvoice(db, p.number)],
  ['GET', '/reports/daily/:day', (db, p) => dailyReport(db, p.day)],
  ['GET', '/reports/monthly/:month', (db, p) => monthlyReport(db, p.month)],
  ['GET', '/reports/bestsellers', (db, _, q) => bestsellers(db, q.from, q.to)],
  ['GET', '/reports/returns/:year', (db, p) => returnRate(db, p.year)],
  ['GET', '/exports/accounting/:month', (db, p) => accountingExport(db, p.month)],
  ['GET', '/exports/customers', db => customersExport(db)],
  ['GET', '/exports/newsletter', db => newsletterExport(db)],
  ['GET', '/partner/orders', (db, _, q) => partnerList(db, q)],
  ['POST', '/partner/orders', (db, _, q, body) => partnerCreate(db, body)],
  ['GET', '/partner/orders/:id', (db, p) => partnerOrder(getOrder(db, p.id))],
].map(([method, path, run]) => ({ method, parts: path.split('/'), run }));

function match(route, method, parts) {
  if (route.method !== method || route.parts.length !== parts.length) return null;
  const params = {};
  return route.parts.every((r, i) => r.startsWith(':') ? (params[r.slice(1)] = decodeURIComponent(parts[i])) : r === parts[i]) ? params : null;
}

export function createApp(db) {
  return {
    handle(method, url, body = {}) {
      const { pathname, searchParams } = new URL(url, 'http://localhost');
      try {
        for (const route of routes) {
          const params = match(route, method, pathname.split('/'));
          if (params) return { status: 200, body: structuredClone(route.run(db, params, Object.fromEntries(searchParams), body) ?? null) };
        }
        throw notFound('Page');
      } catch (e) {
        if (!(e instanceof AppError)) throw e;
        return { status: e.status, body: { error: e.code, message: e.message } };
      }
    },
  };
}
