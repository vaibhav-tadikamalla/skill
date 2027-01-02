cat > src/csv.js <<'X'
const cols = ['name', 'email', 'phone', 'notes'];
export const exportCsv = cs => [cols.join(','), ...cs.map(c => cols.map(k => `"${String(c[k]).replaceAll('"', '""')}"`).join(','))].join('\n');
export const importCsv = t => t.trim().split('\n').slice(1).map(l => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v.replace(/^"|"$/g, '')])));
X
