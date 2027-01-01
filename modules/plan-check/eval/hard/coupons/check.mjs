import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

await run([
  ['amount to pay is rounded, coupon is the rest', () => { const o = shop().order({ mug: 1, book: 1 }, { coupon: 'SPRING15' }).body; return o.goodsCents === 3690 && o.couponCents === 193 && o.totalCents === 3497 + 590; }],
  ['after the quantity discount', () => { const o = shop().order({ mug: 10 }, { coupon: 'SPRING15' }).body; return o.goodsCents === 12255 && o.couponCents === 1838 && o.totalCents === 10417; }],
  ['fixed prices stay, but count for the minimum', () => { const a = shop().order({ book: 2 }, { coupon: 'SPRING15' }).body; return a.totalCents === 4800 + 590 && a.couponCents === 0; }],
  ['free shipping looks at what is paid for the goods', () => { const o = shop().order({ pot: 2 }, { coupon: 'FIVE' }).body, p = shop().order({ pot: 3 }, { coupon: 'FIVE' }).body; return o.totalCents === 9500 + 590 && o.shippingCents === 590 && p.totalCents === 14250; }],
  ['minimum', () => shop().order({ kilo: 1 }, { coupon: 'SPRING15' }).body.totalCents === 2550 + 590 && shop().order({ mug: 2 }, { coupon: 'SPRING15' }).error === 'COUPON_MINIMUM'],
  ['last day counts, as a day in the shop', () => shop({}, '2026-04-30T21:30:00.000Z').order({ kilo: 1 }, { coupon: 'SPRING15' }).status === 200 && shop({}, '2026-04-30T22:30:00.000Z').order({ kilo: 1 }, { coupon: 'SPRING15' }).error === 'COUPON_EXPIRED'],
  ['typed by hand', () => shop().order({ kilo: 1 }, { coupon: ' spring15 ' }).body.coupon === 'SPRING15'],
  ['refused without a trace', () => { const s = shop(), before = JSON.stringify(s.db); return s.order({ mug: 1 }, { coupon: 'NOPE' }).error === 'COUPON_UNKNOWN' && s.order({ mug: 1 }, { coupon: 'SPRING15' }).error === 'COUPON_MINIMUM' && JSON.stringify(s.db) === before; }],
  ['invoice', () => { const s = shop(); s.order({ mug: 1, book: 1 }, { coupon: 'SPRING15' }); const t = s.call('GET', '/invoices/2026-0001/print').body; return s.db.invoices[0].totalCents === 4087 && t.split('\n').some(l => /coupon|SPRING15/i.test(l) && /-1\.93 EUR/.test(l)) && /Total\s+40\.87 EUR/.test(t); }],
  ['without a coupon nothing changes', () => { const s = shop(); const o = s.order({ mug: 2 }).body; return o.totalCents === 3170 && !/coupon/i.test(s.call('GET', '/invoices/2026-0001/print').body); }],
  ['original tests pass', shopTests],
]);
