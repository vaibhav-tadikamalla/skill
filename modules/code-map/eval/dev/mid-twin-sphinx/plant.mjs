import { plant } from '../../plant.mjs'

const head = where => `            for domain in ${where}.sorted():
                for index_cls in domain.indices:
`
const name = `                    index_name = f'{domain.name}-{index_cls.name}'
`
const test = `                    if (
                        not isinstance(indices_config, bool)
                        and index_name not in indices_config
                    ):
                        continue
`
export const edits = [
  ['sphinx/writers/latex.py', head('self._domains') + name + test, head('self._domains')],
  ['sphinx/writers/texinfo.py', head('self._domains') + name + test, head('self._domains')],
  ['sphinx/builders/html/__init__.py', head('self.env.domains') + name + test, head('self.env.domains') + name],
]
export const solve = dir => { plant(dir, { edits }, true) }
