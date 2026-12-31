import { answer, check } from '../../lib.mjs'

const files = (answer().files ?? []).map(f => f.replace(/^\.\//, ''))
for (const f of ['router/router-execution-context.ts', 'guards/guards-consumer.ts', 'interceptors/interceptors-consumer.ts', 'pipes/pipes-consumer.ts', 'router/router-proxy.ts'])
  check(f, files.includes('packages/core/' + f))
check('not a dump', files.length <= 20)
