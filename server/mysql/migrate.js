import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import mysql from 'mysql2'
import { pathToFileURL } from 'node:url'
import pool from '../config/db.js'

const history = 'SCHEMA_MIGRATIONS'
const migrationDirectory = new URL('../migrations/', import.meta.url)
const sha = value => createHash('sha256').update(value).digest('hex')

export function normalizeTableDefinition(ddl) {
  const defaults = ddl.match(/DEFAULT CHARSET=(\w+) COLLATE=(\w+)/u)
  if (defaults) ddl = ddl.replaceAll(` CHARACTER SET ${defaults[1]} COLLATE ${defaults[2]}`, ` COLLATE ${defaults[2]}`)
  return ddl.replace(/ AUTO_INCREMENT=\d+/gu, '')
}

export async function statements(connection, source) {
  // Project migration files contain ordinary statements, one semicolon at the end of a line.
  for (const sql of source.split(/;[\t ]*(?:\r?\n|$)/u).map(part => part.trim()).filter(Boolean)) {
    await connection.query(sql)
  }
}

async function tables(connection) {
  const [rows] = await connection.execute(
    'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY BINARY TABLE_NAME',
  )
  return rows.map(row => row.name)
}

export async function schemaFingerprint(connection) {
  const definitions = []
  for (const name of await tables(connection)) {
    if (name === history) continue
    const [[row]] = await connection.query('SHOW CREATE TABLE ' + mysql.escapeId(name))
    const ddl = row['Create Table']
    if (!ddl) throw new Error('Unexpected object in managed schema')
    definitions.push(normalizeTableDefinition(ddl))
  }
  return sha(definitions.join('\n'))
}

export async function migrate(db, expectedDatabase, { directory = migrationDirectory } = {}) {
  if (!/^tssis_(dev|test)$/u.test(expectedDatabase ?? '')) throw new Error('Migration requires explicit tssis_dev or tssis_test target')
  const connection = await db.getConnection()
  const lockName = 'tssis:migrate:' + expectedDatabase
  let locked = false
  try {
    const [[server]] = await connection.query('SELECT DATABASE() AS name, VERSION() AS version')
    if (server.name !== expectedDatabase || !/^8\.4\./u.test(server.version)) throw new Error('Unexpected database or MySQL version')
    const [[result]] = await connection.execute('SELECT GET_LOCK(?, 5) AS acquired', [lockName])
    if (result.acquired !== 1) throw new Error('Could not lock migrations')
    locked = true

    const present = await tables(connection)
    if (!present.includes(history)) {
      if (present.length) throw new Error('Unmanaged schema: historical migration requires approved mapping and backup')
      await connection.query(`CREATE TABLE SCHEMA_MIGRATIONS (
        version VARCHAR(120) PRIMARY KEY, checksum CHAR(64) NOT NULL, schema_hash CHAR(64) NULL,
        applied_at DATETIME(6) NULL
      ) ENGINE=InnoDB`)
    }
    const names = (await readdir(directory)).filter(name => /^\d{3}_[a-z_]+\.sql$/u.test(name)).sort()
    if (!names.length || new Set(names.map(name => name.slice(0, 3))).size !== names.length) throw new Error('Invalid migration sequence')
    const [records] = await connection.query('SELECT version, checksum, schema_hash FROM SCHEMA_MIGRATIONS ORDER BY version')
    for (const [index, record] of records.entries()) {
      if (record.version !== names[index] || !record.schema_hash) throw new Error('Migration order or dirty migration')
      if (record.checksum !== sha(await readFile(new URL(record.version, directory)))) throw new Error('Migration checksum mismatch')
    }
    const expected = records.at(-1)?.schema_hash ?? sha('')
    if (expected !== await schemaFingerprint(connection)) throw new Error('Schema drift detected')
    for (const name of names.slice(records.length)) {
      const sql = (await readFile(new URL(name, directory), 'utf8')).replace(/^\uFEFF/u, '')
      await connection.execute('INSERT INTO SCHEMA_MIGRATIONS (version, checksum) VALUES (?, ?)',
        [name, sha(await readFile(new URL(name, directory)))])
      await statements(connection, sql)
      await connection.execute('UPDATE SCHEMA_MIGRATIONS SET schema_hash=?, applied_at=UTC_TIMESTAMP(6) WHERE version=?',
        [await schemaFingerprint(connection), name])
    }
    return { database: server.name, version: server.version, applied: names.length - records.length }
  } finally {
    if (locked) {
      try { await connection.execute('SELECT RELEASE_LOCK(?)', [lockName]) }
      catch { connection.destroy() }
    }
    connection.release()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log(await migrate(pool, process.env.MIGRATION_ALLOW_DATABASE)) }
  catch (error) { console.error('Migration stopped:', error.code ?? error.message); process.exitCode = 1 }
  finally { await pool.end() }
}
