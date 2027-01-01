import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function solve(cwd) {
  const edit = (f, pairs) => { const p = join(cwd, 'packages/typeorm/src', f); let s = readFileSync(p, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(a); s = s.replace(a, b) } writeFileSync(p, s) }
  edit('util/DateUtils.ts', [[`        mixedDate: Date | string,
        toUtc: boolean = false,
        useMilliseconds = true,
    ): Date {`, `        mixedDate: Date | string,
        {
            toUtc = false,
            useMilliseconds = true,
        }: { toUtc?: boolean; useMilliseconds?: boolean } = {},
    ): Date {`]])
  edit('driver/sqlserver/SqlServerDriver.ts', [['mixedDateToDate(value, columnMetadata.utc)', 'mixedDateToDate(value, {\n                toUtc: columnMetadata.utc,\n            })'],
    ['mixedDateToDate(value, false, false)', 'mixedDateToDate(value, {\n                useMilliseconds: false,\n            })'], ['mixedDateToDate(value, false, true)', 'mixedDateToDate(value)']])
}
