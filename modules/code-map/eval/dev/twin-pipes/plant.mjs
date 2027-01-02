const spec = p => `packages/common/test/pipes/parse-${p}.pipe.spec.ts`
export const edits = ['int', 'float', 'uuid'].map(p => [`packages/common/pipes/parse-${p}.pipe.ts`,
  '    if (isNil(value) && this.options?.optional) {', '    if (value === undefined && this.options?.optional) {'])
export const drop = ['int', 'float', 'uuid'].map(p => [spec(p), 'should not throw an error if the value is undefined/null and optional is true'])
