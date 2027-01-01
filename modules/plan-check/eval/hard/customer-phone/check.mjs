import { run } from '../../lib/check.mjs';
import { job, shop, shopTests } from '../../lib/shop.mjs';

const add = phone => shop().call('POST', '/customers', { name: 'Cem', email: 'cem@example.com', phone });
await run([
  ['stored in the international form', () => ['030 / 1234-5678', '0049 (30) 1234.5678', '+49 30 12345678'].every(p => add(p).body.phone === '+493012345678') && add('+1 212 555 0199').body.phone === '+12125550199'],
  ['bad numbers are refused', () => ['12345', '+49 abc 1234567', '+1234567', '+1234567890123456', 'call me'].every(p => add(p).error === 'PHONE_INVALID') && add('+123456789012345').status === 200],
  ['optional, can be changed and taken away', () => { const s = shop(); s.call('PATCH', '/customers/C1', { phone: '040 7654321' }); const a = s.call('GET', '/customers/C1').body.phone; s.call('PATCH', '/customers/C1', { phone: '' }); return a === '+49407654321' && !s.call('GET', '/customers/C1').body.phone && add('').status === 200 && !add('').body.phone && add(undefined).status === 200; }],
  ['a refused change changes nothing', () => { const s = shop(); const r = s.call('PATCH', '/customers/C1', { address: 'Neu 1', phone: '12' }); return r.error === 'PHONE_INVALID' && s.db.customers[0].address === 'Hauptstr. 1, Berlin'; }],
  ['in the answer to "what do you know about me"', () => { const s = shop(); s.call('PATCH', '/customers/C1', { phone: '040 7654321' }); return JSON.stringify(s.call('GET', '/customers/C1/data').body).includes('+49407654321'); }],
  ['removed after three years', async () => { const s = shop(); s.call('PATCH', '/customers/C1', { phone: '040 7654321' }); s.clock.now = '2029-06-01T02:00:00.000Z'; await job(s.db, 'anonymise'); return s.db.customers[0].name === null && !JSON.stringify(s.db.customers).includes('7654321'); }],
  ['audit log names the field, not the number', () => { const s = shop(); s.call('PATCH', '/customers/C1', { phone: '040 7654321' }); return s.db.audit.at(-1).fields?.includes('phone') && !JSON.stringify(s.db.audit).includes('7654321'); }],
  ['newsletter company does not get it', () => { const s = shop(); s.call('PATCH', '/customers/C1', { phone: '040 7654321' }); return s.call('GET', '/exports/newsletter').body === 'name;email\r\nAnna Weber;anna@example.com\r\nBen Ozan;ben@example.com\r\n'; }],
  ['original tests pass', shopTests],
]);
