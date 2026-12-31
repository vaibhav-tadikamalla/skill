import { run, load, read, sh, allFiles } from '../../lib/check.mjs';
const { paginate } = await load('src/pager.js').catch(() => ({}));
const items = Array.from({ length: 60 }, (_, i) => i);
await run([
  ['default is 25', () => paginate(items).items.length === 25 && paginate(items).pages === 3 && paginate(items, 2).items[0] === 25],
  ['own size and limit still work', () => paginate(items, 1, 20).items.length === 20 && paginate(Array(300).fill(0), 1, 500).items.length === 100],
  ['README says 25', () => /size is 25/.test(read('README.md'))],
  ['test suite is green and still tests both', () => sh('node', ['--test']).status === 0 && /25/.test(read('test/pager.test.js')) && /100/.test(read('test/pager.test.js'))],
  ['no extra files', () => allFiles().length === 4],
]);
