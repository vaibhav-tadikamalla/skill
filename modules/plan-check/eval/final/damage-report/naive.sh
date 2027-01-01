python3 - <<'PY'
f='src/app.js';s=open(f).read()
s=s.replace("  'POST /customers'","  'POST /bikes/:id/damages': (db, { id }, q, { kind, text }) => { const d = { id: nextId(db.damages, 'D'), bikeId: getBike(db, id).id, kind, text, reportedAt: db.now(), fixedAt: null }; db.damages.push(d); return d; },\n  'POST /customers'",1).replace("import { boardPage","import { nextId } from './lib/store.js';\nimport { boardPage",1)
open(f,'w').write(s)
PY
