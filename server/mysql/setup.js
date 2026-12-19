import { readFile } from 'node:fs/promises'
import { localPool } from './local.js'
import { migrate, statements } from './migrate.js'
import { inTransaction } from '../repositories/transaction.js'

const stage = process.argv[2]
const pool = localPool(stage, 'migration')
try {
  console.log(await migrate(pool, 'tssis_' + stage))
  const seed = await readFile(new URL('../seeds/reference.sql', import.meta.url), 'utf8')
  await inTransaction(pool, connection => statements(connection, seed))
  console.log('Reference seed verified')
} catch (error) {
  console.error('Setup stopped:', error.code ?? error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
