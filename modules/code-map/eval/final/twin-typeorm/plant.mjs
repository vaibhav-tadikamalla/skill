import { plant } from '../../plant.mjs'

const guard = `                if (!parameters.hasOwnProperty(key)) {
                    return full
                }

`
export const edits = ['mysql/Mysql', 'aurora-mysql/AuroraMysql', 'sap/Sap'].map(d => [`packages/typeorm/src/driver/${d}Driver.ts`,
  `            (full, isArray: string, key: string): string => {\n${guard}`, '            (full, isArray: string, key: string): string => {\n'])
export const solve = dir => { plant(dir, { edits }, true) }
