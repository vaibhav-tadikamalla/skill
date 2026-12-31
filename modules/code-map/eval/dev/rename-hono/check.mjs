import { check, grep, read, tsc, vitest } from '../../lib.mjs'

check('new name defined', /export const parseFormBody\b/.test(read('src/utils/body.ts')))
check('old helper gone', !/\bparseBody\b/.test(read('src/utils/body.ts').replace(/^\s*(\*|\/\/).*$/gm, '')))
check('method kept', /async parseBody\(/.test(read('src/request.ts')))
check('no leftover import', !grep('import .*\\bparseBody\\b', 'src').length)
tsc('tsconfig.spec.json')
vitest('src/utils/body.test.ts', 'src/request.test.ts')
