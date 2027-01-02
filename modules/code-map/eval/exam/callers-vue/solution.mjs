import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function solve(cwd) {
  const edit = (file, ...pairs) => {
    const p = join(cwd, 'packages', file)
    let s = readFileSync(p, 'utf8')
    for (const [from, to] of pairs) { if (!s.includes(from)) throw new Error(`${file}: ${from}`); s = s.replace(from, () => to) }
    writeFileSync(p, s)
  }
  edit('compiler-core/src/ast.ts', [`  newline: boolean = false,
  isSlot: boolean = false,
  loc: SourceLocation = locStub,
): FunctionExpression {`, `  {
    newline = false,
    isSlot = false,
    loc = locStub,
  }: { newline?: boolean; isSlot?: boolean; loc?: SourceLocation } = {},
): FunctionExpression {`])
  edit('compiler-core/src/transforms/vFor.ts', ['true /* force newline */', '{ newline: true }'])
  edit('compiler-core/src/transforms/vSlot.ts', [`false /* newline */,
    true /* isSlot */,
    children.length ? children[0].loc : loc,`, '{ isSlot: true, loc: children.length ? children[0].loc : loc },'], ['true /* force newline */', '{ newline: true }'])
  edit('compiler-core/src/transforms/transformSlotOutlet.ts', ['children, false, false, loc)', 'children, { loc })'])
  edit('compiler-ssr/src/transforms/ssrTransformComponent.ts', [`true, // newline
        true, // isSlot
        loc,`, '{ newline: true, isSlot: true, loc },'])
  edit('compiler-ssr/src/transforms/ssrTransformSuspense.ts', [`true, // newline
            false, // suspense slots are not treated as normal slots
            loc,`, '{ newline: true, loc },'])
  edit('compiler-ssr/src/transforms/ssrTransformTeleport.ts', [`true, // newline
    false, // isSlot
    node.loc,`, '{ newline: true, loc: node.loc },'])
}
