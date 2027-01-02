import { check, grep, sh } from '../../lib.mjs'
import { load } from '../bundle.mjs'

const { DateUtils } = await load('util/DateUtils.ts')
const at = () => new Date(Date.UTC(2020, 5, 1, 10, 20, 30, 456))
const utc = new Date(2020, 5, 1, 10, 20, 30, 456)
const f = (...a) => DateUtils.mixedDateToDate(at(), ...a).getTime()
check('defaults', f() === at().getTime() && f({}) === at().getTime())
check('toUtc', f({ toUtc: true }) === utc.getTime())
check('no milliseconds', f({ useMilliseconds: false }) === at().getTime() - 456)
check('undefined means default', f({ toUtc: undefined, useMilliseconds: undefined }) === at().getTime())
// Every kind of column of the one driver that passes the arguments.
const { SqlServerDriver } = await load('driver/sqlserver/SqlServerDriver.ts')
const d = Object.create(SqlServerDriver.prototype)
d.dataSource = { driver: d }; d.options = {}
const write = (type, utc) => d.preparePersistentValue(at(), { type, utc })
const time = v => (v?.value ?? v).getTime()
check('date in utc', time(write('date', true)) === utc.getTime())
check('date', time(write('date', false)) === at().getTime())
check('datetime has no milliseconds', time(write('datetime')) === at().getTime() - 456 && time(write(Date)) === at().getTime() - 456)
check('datetime2', time(write('datetime2')) === at().getTime())
check('old form gone', !grep('mixedDateToDate\\([^()]*,\\s*(true|false|[\\w.]+\\.utc)', 'packages/typeorm/src', 'packages/typeorm/test').length)
sh('node_modules/.bin/tsc', '--noEmit', '--pretty', 'false', '-p', 'packages/typeorm/tsconfig.json')
