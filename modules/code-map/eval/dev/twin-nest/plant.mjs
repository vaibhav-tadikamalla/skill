import { plant } from '../../plant.mjs'

const f = t => `packages/microservices/server/server-${t}.ts`, spec = t => `packages/microservices/test/server/server-${t}.spec.ts`
export const edits = [
  [f('redis'), `        id: (packet as IncomingRequest).id,\n        status,\n        err: NO_MESSAGE_HANDLER`, `        status,\n        err: NO_MESSAGE_HANDLER`],
  [f('tcp'), `        id: (packet as IncomingRequest).id,\n        status,\n        err: NO_MESSAGE_HANDLER`, `        status,\n        err: NO_MESSAGE_HANDLER`],
  [f('rmq'), `        id: (packet as IncomingRequest).id,\n        err: NO_MESSAGE_HANDLER`, `        err: NO_MESSAGE_HANDLER`],
]
export const drop = [
  [spec('redis'), 'should publish NO_MESSAGE_HANDLER if pattern not exists'],
  [spec('tcp'), 'should send NO_MESSAGE_HANDLER error if key does not'],
  [spec('tcp'), 'should send NO_MESSAGE_HANDLER error if pattern is too deeply'],
  [spec('rmq'), 'should negative acknowledge if message does not exists'],
  [spec('rmq'), 'should not negative acknowledge if key does not exists'],
  [spec('rmq'), 'should send NO_MESSAGE_HANDLER error if key does not'],
  [spec('rmq'), 'should send NO_MESSAGE_HANDLER error if pattern is too deeply'],
  [spec('rmq'), 'should still answer a request no handler matches'],
  [spec('rmq'), 'should answer a request for an unknown pattern whose id is at the limit'],
]
export const solve = dir => { plant(dir, { edits }, true) }
