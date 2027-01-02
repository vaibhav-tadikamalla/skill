import { restore, sh } from '../../lib.mjs'

const specs = ['redis', 'tcp', 'rmq', 'nats', 'mqtt', 'kafka'].map(t => `packages/microservices/test/server/server-${t}.spec.ts`)
restore(...specs)
sh('node_modules/.bin/vitest', 'run', ...specs)
