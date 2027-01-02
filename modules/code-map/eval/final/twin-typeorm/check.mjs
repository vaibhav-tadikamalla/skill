import { check } from '../../lib.mjs'
import { load } from '../bundle.mjs'

const drivers = { MysqlDriver: 'mysql', AuroraMysqlDriver: 'aurora-mysql', SapDriver: 'sap', OracleDriver: 'oracle', PostgresDriver: 'postgres', CockroachDriver: 'cockroachdb', SqlServerDriver: 'sqlserver' }
for (const [name, folder] of Object.entries(drivers)) {
  const { [name]: Driver } = await load(`driver/${folder}/${name}.ts`)
  const d = Object.create(Driver.prototype)
  d.parametersPrefix = { PostgresDriver: '$', CockroachDriver: '$', SqlServerDriver: '@', OracleDriver: ':' }[name]
  const [sql, values] = d.escapeQueryWithParameters("start > '10:30:00' AND id = :id AND n IN (:...ns) AND f = :f", { id: 1, ns: [5, 6], f: () => 'NOW()' })
  check(`${name}: text stays: ${sql}`, sql.startsWith("start > '10:30:00' AND id = ") && sql.endsWith(' AND f = NOW()') && !/:id|:\.\.\./.test(sql))
  check(`${name}: values ${JSON.stringify(values)}`, JSON.stringify(values) === '[1,5,6]')
}
