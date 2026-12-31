import { check, read, tscIn, vitest, write } from '../../lib.mjs'

const src = read('packages/compiler-core/src/ast.ts')
const sig = /export function createFunctionExpression\(([\s\S]*?)\): FunctionExpression \{/.exec(src)?.[1] ?? ''
check('options object', !!sig && !/^\s*(newline|isSlot|loc)\b.*[,=]\s*$/m.test(sig.replace(/\{[\s\S]*\}/g, '')))
write('packages/compiler-core/__tests__/zzCheck.spec.ts', `import { createFunctionExpression as f, locStub } from '../src/ast'
test('hidden', () => {
  expect(f(undefined)).toMatchObject({ newline: false, isSlot: false, loc: locStub })
  expect(f([], undefined, { newline: true, isSlot: true })).toMatchObject({ newline: true, isSlot: true, loc: locStub })
})
`)
tscIn('tsconfig.json', 'packages/compiler-')
vitest('--project', 'unit*', 'packages/compiler-core', 'packages/compiler-ssr', 'packages/compiler-dom')
