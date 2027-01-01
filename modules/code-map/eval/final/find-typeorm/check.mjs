import { check } from '../../lib.mjs'
import { load } from '../bundle.mjs'

const now = Date.now()
// The database may hand numbers back as text; Redis does not.
for (const [name, file, forms] of [['DbQueryResultCache', 'cache/DbQueryResultCache.ts', [x => x, String]], ['RedisQueryResultCache', 'cache/RedisQueryResultCache.ts', [x => x]]]) {
  const c = Object.create((await load(file))[name].prototype)
  for (const form of forms) {
    check(`${name}: old`, c.isExpired({ time: form(now - 1500), duration: form(1000) }) === true)
    check(`${name}: fresh`, c.isExpired({ time: form(now - 200), duration: form(1000) }) === false)
    check(`${name}: long`, c.isExpired({ time: form(now - 50000), duration: form(60000) }) === false)
  }
}
