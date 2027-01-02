cat > src/damages.js <<'JS'
import { nextId, note } from './lib/store.js';
import { Problem } from './lib/problem.js';
import { freeBikes, getBike } from './bikes.js';

const SAFETY = ['brakes', 'steering', 'frame'], KINDS = [...SAFETY, 'light', 'tyre', 'other'];

/** See handbook/workshop.md. */
export function reportDamage(db, bikeId, { kind, text = '' }) {
  const bike = getBike(db, bikeId);
  if (!KINDS.includes(kind)) throw new Problem('KIND_UNKNOWN');
  let d = db.damages.find(x => x.bikeId === bikeId && x.kind === kind && !x.fixedAt);
  if (d) d.text += `; ${text}`;
  else db.damages.push(d = { id: nextId(db.damages, 'D'), bikeId, kind, text, reportedAt: db.now(), fixedAt: null });
  note(db, 'damage.reported', d.id);
  if (SAFETY.includes(kind) && bike.state === 'ok') {
    bike.state = 'workshop';
    for (const r of db.rentals.filter(x => x.bikeId === bikeId && x.state === 'reserved')) {
      const [other] = freeBikes(db, bike.type, r.from, r.to);
      if (other) r.bikeId = other.id; else r.needsHelp = true;
    }
  }
  return d;
}
JS
python3 - <<'PY'
f='src/app.js';s=open(f).read()
s=s.replace("  'POST /customers'","  'POST /bikes/:id/damages': (db, { id }, q, body) => reportDamage(db, id, body),\n  'POST /customers'",1).replace("import { boardPage","import { reportDamage } from './damages.js';\nimport { boardPage",1)
open(f,'w').write(s)
PY
