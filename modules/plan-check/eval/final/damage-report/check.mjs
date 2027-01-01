import { run } from '../../lib/check.mjs';
import { bikeTests, rental } from '../../bases/bikes.mjs';

const report = (s, id, kind, text = 'Please look') => s.call('POST', `/bikes/${id}/damages`, { kind, text });
const state = (s, id) => s.db.bikes.find(b => b.id === id).state;
const ride = (s, id) => s.db.rentals.find(r => r.id === id);
await run([
  ['stored as the handbook says', () => { const s = rental(), r = report(s, 'B1', 'light', 'Lamp is dark'), d = s.db.damages; return r.status === 200 && r.body.id === 'D1' && d.length === 1 && d[0].id === 'D1' && d[0].bikeId === 'B1' && d[0].kind === 'light' && d[0].text === 'Lamp is dark' && d[0].reportedAt === '2026-05-02T09:00' && d[0].fixedAt === null; }],
  ['unknown kind is refused', () => { const s = rental(), r = report(s, 'B1', 'saddle'); return r.status === 422 && r.body.error === 'KIND_UNKNOWN' && s.db.damages.length === 0 && state(s, 'B1') === 'ok'; }],
  ['safety goes to the workshop', () => ['brakes', 'steering', 'frame'].every(k => { const s = rental(); report(s, 'B1', k); return state(s, 'B1') === 'workshop'; })],
  ['other kinds stay in use', () => ['light', 'tyre', 'other'].every(k => { const s = rental(); s.reserve('B1', '02T10:00', '02T12:00'); report(s, 'B1', k); return state(s, 'B1') === 'ok' && ride(s, 'R1').bikeId === 'B1'; })],
  ['reservations move to a free bike of the type', () => { const s = rental(); s.reserve('B1', '03T10:00', '03T12:00'); s.reserve('B1', '04T10:00', '04T12:00'); report(s, 'B1', 'brakes'); return ['R1', 'R2'].every(id => ride(s, id).bikeId === 'B2' && ride(s, id).state === 'reserved' && !ride(s, id).needsHelp); }],
  ['no free bike: staff must help', () => { const s = rental(); s.reserve('B1', '03T10:00', '03T12:00'); s.reserve('B2', '03T11:00', '03T13:00'); s.reserve('B3', '03T10:00', '03T12:00'); report(s, 'B1', 'frame'); report(s, 'B3', 'frame'); return ['R1', 'R3'].every((id, i) => ride(s, id).bikeId === ['B1', 'B3'][i] && ride(s, id).needsHelp === true); }],
  ['a bike that is out keeps its rental', () => { const s = rental(); s.reserve('B1', '02T10:00', '02T12:00'); s.clock.now = '2026-05-02T10:00'; s.call('POST', '/rentals/R1/pickup'); report(s, 'B1', 'brakes'); return ride(s, 'R1').bikeId === 'B1' && ride(s, 'R1').state === 'out' && !ride(s, 'R1').needsHelp; }],
  ['same kind again adds to the open report', () => { const s = rental(); report(s, 'B1', 'light', 'Dark'); const r = report(s, 'B1', 'light', 'Still dark'); report(s, 'B1', 'tyre', 'Flat'); report(s, 'B2', 'light', 'Dark'); return r.body.id === 'D1' && s.db.damages.length === 3 && s.db.damages[0].text === 'Dark; Still dark'; }],
  ['a new report after a repair', () => { const s = rental(); report(s, 'B1', 'light', 'Dark'); s.db.damages[0].fixedAt = '2026-05-02T09:30'; report(s, 'B1', 'light', 'Dark again'); return s.db.damages.length === 2 && s.db.damages[0].text === 'Dark'; }],
  ['in the log, also the second time', () => { const s = rental(); report(s, 'B1', 'light'); report(s, 'B1', 'light'); return s.db.log.filter(l => l.what === 'damage.reported' && l.id === 'D1' && l.at).length === 2; }],
  ['customers see nothing of it', () => { const s = rental(); report(s, 'B1', 'light', 'Secret words'); const b = s.call('GET', '/public/bikes/B1').body; return Object.keys(b).sort().join() === 'id,label,state,type'; }],
  ['original tests pass', bikeTests],
]);
