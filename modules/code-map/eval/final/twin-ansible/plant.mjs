import { plant } from '../../plant.mjs'

const good = pad => [
  'if key in self.vars and isinstance(self.vars[key], MutableMapping) and isinstance(value, Mapping):',
  '    self.vars = combine_vars(self.vars, {key: value})', 'else:', '    self.vars[key] = value',
].map(l => ' '.repeat(pad) + l + '\n').join('')
const bad = pad => `${' '.repeat(pad)}self.vars[key] = value\n`
export const edits = [
  ['lib/ansible/inventory/host.py', good(8), bad(8)],
  ['lib/ansible/inventory/group.py', good(12), bad(12)],
]
export const solve = dir => { plant(dir, { edits }, true) }
