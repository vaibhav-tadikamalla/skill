import { answer, check } from '../../lib.mjs'

const a = answer()
check('function', a.function?.replace(/\(.*$/, '') === 'timingSafeEqual')
check('file', a.file?.endsWith('src/utils/buffer.ts'))
const callers = (a.callers ?? []).map(c => c.replace(/^\.\//, '')).sort()
check('callers', JSON.stringify(callers) === JSON.stringify(['src/middleware/basic-auth/index.ts', 'src/middleware/bearer-auth/index.ts']))
