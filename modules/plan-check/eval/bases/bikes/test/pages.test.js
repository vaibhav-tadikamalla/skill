import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './data.js';

test('board and members', () => {
  const { app } = shop();
  app.handle('POST', '/rentals', { bikeId: 'B1', customerId: 'C2', from: '2026-05-02T10:00', to: '2026-05-02T12:00', wish: 'high saddle' });
  assert.match(app.handle('GET', '/pages/board').body, /<td>10:00<\/td><td>Tom Lee<\/td><td>B1<\/td><td>high saddle<\/td>/);
  assert.match(app.handle('GET', '/pages/members').body, /<li>Ida Brandt, Kiel<\/li>/);
});
