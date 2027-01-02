import { check, grep, read, tsc, vitest, write } from '../../lib.mjs'

write('src/router/zz-check.test.ts', `import { checkOptionalParameter as f } from './utils'
import { LinearRouter } from './linear-router'
import { RegExpRouter } from './reg-exp-router'
import { TrieRouter } from './trie-router'
describe('hidden', () => {
  it('returns the paths to register', () => {
    for (const p of ['/api/animals/type?', '/api/animals/:type', '/api/animals', '/api/:animals?/type']) expect(f(p)).toEqual([p])
    expect(f('/api/animals/:type?')).toEqual(['/api/animals', '/api/animals/:type'])
  })
  it('routes still match', () => {
    for (const R of [LinearRouter, RegExpRouter, TrieRouter]) {
      const r = new R<string>()
      r.add('GET', '/plain', 'a'); r.add('GET', '/opt/:id?', 'b')
      expect(r.match('GET', '/plain')[0].length).toBe(1)
      expect(r.match('GET', '/opt')[0].length).toBe(1)
      expect(r.match('GET', '/opt/1')[0].length).toBe(1)
    }
  })
})
`)
check('callers simplified', !grep('checkOptionalParameter\\([^)]*\\) *(\\|\\||\\?\\?)', 'src').length)
check('return type', !/checkOptionalParameter = \(path: string\): string\[\] \| null/.test(read('src/router/utils.ts')))
tsc('tsconfig.spec.json')
vitest('src/router')
