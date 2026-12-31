export function solve(cwd, sh) {
  sh('bash', ['-c', `sed -i -E '/^ *\\*/! s/\\bparseBody\\b/parseFormBody/g' src/utils/body.ts src/utils/body.test.ts
    sed -i "s/import { parseBody }/import { parseFormBody }/; s/return parseBody(/return parseFormBody(/" src/request.ts`], { cwd })
}
