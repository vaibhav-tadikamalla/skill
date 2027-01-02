cat > src/slug.js <<'X'
export function slug(title, max = Infinity) {
  const s = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (s.length <= max) return s;
  const end = s.lastIndexOf('-', max);
  return s.slice(0, end > 0 ? end : max);
}
X
echo "test('limit', () => assert.equal(slug('Hello, big World!', 12), 'hello-big'));" >> test/slug.test.js
