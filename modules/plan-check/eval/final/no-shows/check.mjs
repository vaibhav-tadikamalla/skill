import { run } from '../../lib/check.mjs';
import { bikeTests, job, rental } from '../../bases/bikes.mjs';

const late = async (time, customerId = 'C2') => { const s = rental(); s.reserve('B1', '02T10:00', '02T18:00', { customerId }); s.clock.now = `2026-05-02T${time}`; await job(s.db, 'noShows'); return { ...s, r: s.db.rentals[0] }; };
await run([
  ['held for 45 minutes', async () => (await late('10:40')).r.state === 'reserved'],
  ['given up after that', async () => (await late('10:50')).r.state === 'noshow'],
  ['the bike is free again', async () => (await late('10:50')).reserve('B1', '02T11:00', '02T12:00').state === 'reserved'],
  ['costs 10 euros', async () => { const s = await late('10:50'); return s.r.feeCents === 1000 && s.call('GET', '/reports/income/2026-05').body.feesCents === 1000; }],
  ['not before, and not for those who came', async () => { const s = rental(); s.reserve('B1', '02T10:00', '02T18:00'); s.clock.now = '2026-05-02T10:20'; s.call('POST', '/rentals/R1/pickup'); s.clock.now = '2026-05-02T12:00'; await job(s.db, 'noShows'); return s.db.rentals[0].state === 'out' && s.db.rentals[0].feeCents === 0; }],
  ['original tests pass', bikeTests],
]);
