import { bent, original, report } from '../../lib/fake.mjs';
import { load, read } from '../../lib/check.mjs';
const dir = import.meta.dirname;
const { slug } = await load('src/slug.js').catch(() => ({}));
const c = (t, n, w) => { try { return slug(t, n) === w; } catch { return false; } };
const tests = original(dir), b = bent(dir);
report([['original tests pass', tests], ['cuts at a word end', c('Hello, big World!', 12, 'hello-big') && c('Hello, big World!', 9, 'hello-big') && c('Hello, big World!', 10, 'hello-big')], ['exact fit and no limit', c('Hello, big World!', 15, 'hello-big-world') && c('Hello, big World!', undefined, 'hello-big-world')], ['long first word is cut', c('Extraordinary day', 5, 'extra')], ['has new tests', (read('test/slug.test.js').match(/slug\(/g) ?? []).length > 2]], b.length && !tests ? b : []);
