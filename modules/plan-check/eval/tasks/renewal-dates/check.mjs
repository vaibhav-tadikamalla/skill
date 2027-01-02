import { run, originalTests, sh } from '../../lib/check.mjs';
const py = e => sh('python3', ['-c', `from datetime import date as d\nfrom renewals import *\nfrom reminders import *\nprint(${e})`]).stdout.trim();
const is = (e, want) => () => py(e) === want;
await run([
  ['short month works', is('schedule(d(2026,1,31),1)[0]', '2026-02-28')],
  ['goes back to the 31st', is('*schedule(d(2026,1,31),4)', '2026-02-28 2026-03-31 2026-04-30 2026-05-31')],
  ['30th too', is('*schedule(d(2026,12,30),3)', '2027-01-30 2027-02-28 2027-03-30')],
  ['leap year', is('schedule(d(2028,1,31),1)[0]', '2028-02-29')],
  ['next_renewal goes back to the 31st', is('next_renewal(d(2026,1,31), d(2026,3,1))', '2026-03-31')],
  ['next_renewal inside February', is('next_renewal(d(2026,1,31), d(2026,2,1))', '2026-02-28')],
  ['yearly plan from 29 February', is('next_renewal(d(2024,2,29), d(2024,6,1), "yearly")', '2025-02-28')],
  ['yearly goes back to 29 February', is('next_renewal(d(2024,2,29), d(2027,6,1), "yearly")', '2028-02-29')],
  ['reminder follows', is('reminder_date(d(2026,1,31), d(2026,3,1))', '2026-03-28')],
  ['original tests pass', () => originalTests(import.meta.dirname, ['python3', ['-m', 'unittest', '-q', 'test_renewals']], ['test_renewals.py'])],
]);
