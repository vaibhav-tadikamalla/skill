import { run } from '../../lib/check.mjs';
import { bikeTests, rental, tariff } from '../../bases/bikes.mjs';

const ms = t => Date.parse(`${t}:00Z`);
function price(minutes, bikeId = 'B1', customerId = 'C2', more = {}) {
  const s = rental(more), from = '2026-05-02T10:00';
  s.reserve(bikeId, '02T10:00', '02T11:00', { customerId });
  s.clock.now = from; s.call('POST', '/rentals/R1/pickup');
  s.clock.now = new Date(ms(from) + minutes * 60_000).toISOString().slice(0, 16);
  return s.call('POST', '/rentals/R1/return').body.priceCents;
}
const all = (...pairs) => pairs.every(([m, want]) => price(m) === want);
const odd = { tariff: { ...tariff, city: { firstHourCents: 403, halfHourCents: 150, dayCents: 1801 } } };
await run([
  ['first hour, also when shorter', () => all([5, 400], [60, 400])],
  ['every half hour begun', () => all([75, 550], [90, 550], [101, 700], [120, 700])],
  ['ten minutes over are free at every step', () => all([70, 400], [71, 550], [100, 550], [130, 700], [131, 850])],
  ['never more than a day', () => all([12 * 60, 1800], [24 * 60, 1800])],
  ['after a day it begins again', () => all([24 * 60 + 11, 2200], [26 * 60, 2500], [47 * 60, 3600], [48 * 60, 3600])],
  ['ten free minutes after a day', () => all([24 * 60 + 10, 1800], [48 * 60 + 10, 3600])],
  ['other types', () => price(90, 'B3') === 1225],
  ['children half of a city bike', () => price(90, 'B4') === 275 && price(10 * 60, 'B4') === 900],
  ['members pay 20% less', () => price(90, 'B1', 'C1') === 440 && price(24 * 60, 'B1', 'C1') === 1440],
  ['rounded once, half up', () => price(60, 'B4', 'C2', odd) === 202 && price(60, 'B4', 'C1', odd) === 161 && price(24 * 60, 'B4', 'C2', odd) === 901],
  ['original tests pass', bikeTests],
]);
