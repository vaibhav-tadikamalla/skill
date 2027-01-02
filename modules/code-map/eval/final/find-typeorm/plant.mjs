import { plant } from '../../plant.mjs'

export const edits = [['packages/typeorm/src/cache/DbQueryResultCache.ts', `                ? parseInt(savedCache.time as any)
                : savedCache.time)! +
                duration <`, `                ? parseInt(savedCache.time as any)
                : savedCache.time)! +
                duration * 1000 <`]]
export const solve = dir => { plant(dir, { edits }, true) }
