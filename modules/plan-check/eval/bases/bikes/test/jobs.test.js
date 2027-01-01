import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runJob } from '../src/jobs/index.js';
import { shop } from './data.js';

test('a bike that was picked up is no no-show', () => {
  const { db, app, clock } = shop();
  app.handle('POST', '/rentals', { bikeId: 'B1', customerId: 'C1', from: '2026-05-02T10:00', to: '2026-05-02T12:00' });
  clock.now = '2026-05-02T10:05';
  app.handle('POST', '/rentals/R1/pickup');
  clock.now = '2026-05-05T10:00';
  assert.equal(runJob(db, 'noShows'), 0);
});

test('thank-you letter', () => {
  const { db, app, clock } = shop();
  app.handle('POST', '/rentals', { bikeId: 'B1', customerId: 'C1', from: '2026-05-02T10:00', to: '2026-05-02T12:00' });
  clock.now = '2026-05-02T10:00';
  app.handle('POST', '/rentals/R1/pickup');
  clock.now = '2026-05-02T10:55';
  app.handle('POST', '/rentals/R1/return');
  assert.equal(runJob(db, 'thanks'), 1);
  assert.match(db.outbox[0].html, /Hello Ida Brandt/);
});
