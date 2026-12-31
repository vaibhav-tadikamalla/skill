cat > src/csv.js <<'X'
const cols = ['name', 'email', 'phone', 'notes'];
const cell = v => { let s = String(v ?? ''); if (/^('*)[=+\-@]/.test(s) || s.startsWith("'")) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
export const exportCsv = contacts => [cols.join(','), ...contacts.map(c => cols.map(k => cell(c[k])).join(','))].join('\r\n') + '\r\n';
export function importCsv(text) {
  const rows = []; let row = [], cur = '', q = false; const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(Boolean));
  return body.map(r => { const c = { phone: '', notes: '' }; head.forEach((h, i) => { const k = h.trim().toLowerCase(); if (cols.includes(k)) c[k] = (r[i] ?? '').replace(/^'/, ''); });
    if (!c.name || !c.email) throw new Error('name and email are required'); return c; });
}
X
python3 - <<'X'
s=open('cli.js').read()
s=s.replace("import { add","import { readFileSync, writeFileSync } from 'node:fs';\nimport { exportCsv, importCsv } from './src/csv.js';\nimport { add",1)
s=s.replace("  } else {\n    console.error('Usage: node cli.js list |","""  } else if (command === 'export' && args[0]) {
    writeFileSync(args[0], exportCsv(all()));
  } else if (command === 'import' && args[0]) {
    let book = all();
    for (const c of importCsv(readFileSync(args[0], 'utf8'))) if (!book.some(b => b.email.toLowerCase() === c.email.toLowerCase())) book = add(book, c);
    save(book);
  } else {
    console.error('Usage: node cli.js export <file> | import <file> | list |""")
open('cli.js','w').write(s)
X
