const errorKinds = {
  ER_LOCK_DEADLOCK: 'deadlock',
  ER_LOCK_WAIT_TIMEOUT: 'lockTimeout',
  ER_DUP_ENTRY: 'duplicate',
  ER_NO_REFERENCED_ROW_2: 'invalidReference',
  ER_ROW_IS_REFERENCED_2: 'referenced',
  ER_CHECK_CONSTRAINT_VIOLATED: 'constraint',
  ECONNREFUSED: 'connection',
  ETIMEDOUT: 'connection',
  PROTOCOL_CONNECTION_LOST: 'connection',
  DB_CONFLICT: 'conflict',
}
const transactions = new WeakSet()

export function requireTransaction(connection) {
  if (!transactions.has(connection)) throw new TypeError('This operation requires an active DAL transaction')
}

export function databaseErrorKind(error) {
  return errorKinds[error?.code] ?? 'database'
}

export function conflict(message) {
  return Object.assign(new Error(message), { code: 'DB_CONFLICT' })
}

export async function inTransaction(pool, work, { retries = 0, readOnly = false } = {}) {
  if (!Number.isInteger(retries) || retries < 0 || retries > 3) throw new RangeError('Invalid transaction retry count')
  for (let attempt = 0; ; attempt++) {
    const connection = await pool.getConnection()
    let phase = 'setup'
    let reusable = true
    try {
      await connection.query("SET SESSION time_zone = '+00:00'")
      await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
      await connection.query(readOnly ? 'START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY' : 'START TRANSACTION')
      phase = 'work'
      transactions.add(connection)
      const result = await work(connection)
      phase = 'commit'
      await connection.commit()
      return result
    } catch (error) {
      try {
        await connection.rollback()
      } catch {
        reusable = false
        connection.destroy()
      }
      const transient = ['deadlock', 'lockTimeout'].includes(databaseErrorKind(error))
      // Retry only an explicitly eligible callback after a confirmed rollback.
      if (phase !== 'work' || !transient || !reusable || attempt >= retries) throw error
    } finally {
      transactions.delete(connection)
      if (reusable) connection.release()
    }
    await new Promise(resolve => setTimeout(resolve, 20 * (attempt + 1)))
  }
}
