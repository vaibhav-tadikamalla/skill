import { writeFileSync, rmSync } from 'node:fs'
import { restore, sh } from '../../lib.mjs'

const names = ['int', 'float', 'uuid', 'bool', 'enum', 'array', 'date'], specs = names.map(p => `packages/common/test/pipes/parse-${p}.pipe.spec.ts`)
restore(...specs)
const extra = 'packages/common/test/pipes/hidden.spec.ts'
writeFileSync(extra, `import * as c from '../../index.js'
const make = { ParseIntPipe: o => new c.ParseIntPipe(o), ParseFloatPipe: o => new c.ParseFloatPipe(o), ParseUUIDPipe: o => new c.ParseUUIDPipe(o), ParseBoolPipe: o => new c.ParseBoolPipe(o), ParseEnumPipe: o => new c.ParseEnumPipe({ A: 'a' }, o), ParseArrayPipe: o => new c.ParseArrayPipe(o) }
for (const [name, pipe] of Object.entries(make)) for (const v of [undefined, null]) it(name + ' ' + v, async () => {
  expect(await pipe({ optional: true }).transform(v, {} as any)).toBe(v)
  await expect((async () => pipe({}).transform(v, {} as any))()).rejects.toThrow()
})
`)
try { sh('node_modules/.bin/vitest', 'run', ...specs, extra) } finally { rmSync(extra, { force: true }) }
