import assert from 'node:assert/strict'
import { createDatabasePool } from '../config/db.js'
import { academicRepository } from '../repositories/academic.js'
import { reportRepository } from '../repositories/reports.js'
import { localPool } from './local.js'
import { normalizeTableDefinition, schemaFingerprint } from './migrate.js'

const name = process.argv[2]
if (!/^tssis_restore_[0-9]{8,14}$/u.test(name ?? '')) throw new Error('Expected a dedicated restore schema')
const source = localPool('test', 'migration')
const restored = createDatabasePool({
  DB_HOST: '127.0.0.1', DB_PORT: process.env.TS_MYSQL_PORT || '33326',
  DB_NAME: name, DB_USER: 'tssis_test_migrate', DB_PASSWORD: process.env.TS_MYSQL_TEST_MIGRATION_PASSWORD,
})

try {
  const inventory = db => db.query(`SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME`).then(([rows]) => rows)
  const objects = await inventory(source)
  assert.deepEqual(await inventory(restored), objects)
  const counts = {}
  for (const { TABLE_NAME: table } of objects) {
    if (!/^[A-Z_]+$/u.test(table)) throw new Error('Unexpected object')
    const [[left]] = await source.query(`SELECT COUNT(*) AS count FROM ${table}`)
    const [[right]] = await restored.query(`SELECT COUNT(*) AS count FROM ${table}`)
    assert.equal(right.count, left.count, table)
    counts[table] = left.count
    const [[original]] = await source.query('SHOW CREATE TABLE ' + table)
    const [[copy]] = await restored.query('SHOW CREATE TABLE ' + table)
    assert.equal(normalizeTableDefinition(copy['Create Table']), normalizeTableDefinition(original['Create Table']), table)
  }
  const [[journal]] = await restored.query('SELECT schema_hash FROM SCHEMA_MIGRATIONS ORDER BY version DESC LIMIT 1')
  assert.equal(await schemaFingerprint(restored), journal.schema_hash)
  const metadata = db => db.query(`SELECT TABLE_NAME,COLUMN_NAME,COLLATION_NAME,CHARACTER_SET_NAME FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME,ORDINAL_POSITION`).then(([rows]) => rows)
  assert.deepEqual(await metadata(restored), await metadata(source))
  const [references] = await restored.query(`SELECT TABLE_NAME AS child,COLUMN_NAME AS childColumn,
    CONSTRAINT_NAME AS name,REFERENCED_TABLE_NAME AS parent,REFERENCED_COLUMN_NAME AS parentColumn
    FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL
    ORDER BY TABLE_NAME,CONSTRAINT_NAME,ORDINAL_POSITION`)
  const identifier = name => {
    if (!/^[a-z][a-z0-9_]*$/iu.test(name)) throw new TypeError('Unexpected FK identifier')
    return '`' + name + '`'
  }
  const foreignKeys = Map.groupBy(references, row => row.child + ':' + row.name)
  for (const [name, fields] of foreignKeys) {
    const { child, parent, parentColumn } = fields[0]
    const pairs = fields.map(field => `p.${identifier(field.parentColumn)}=c.${identifier(field.childColumn)}`).join(' AND ')
    const present = fields.map(field => `c.${identifier(field.childColumn)} IS NOT NULL`).join(' AND ')
    const [[row]] = await restored.query(`SELECT COUNT(*) AS orphans FROM ${identifier(child)} c
      LEFT JOIN ${identifier(parent)} p ON ${pairs} WHERE ${present} AND p.${identifier(parentColumn)} IS NULL`)
    assert.equal(row.orphans, 0, name)
  }
  const [[grade]] = await source.query('SELECT MaHocSinh,MaHocKy FROM CTBANGDIEMMON ORDER BY MaBangDiem,MaHocSinh LIMIT 1')
  assert.ok(grade)
  const results = db => academicRepository(db).results(grade.MaHocSinh, grade.MaHocKy)
  assert.deepEqual(await results(restored), await results(source))
  const [[subject]] = await source.query('SELECT MaBaoCaoTKMon AS id FROM BAOCAOTKMON ORDER BY MaBaoCaoTKMon LIMIT 1')
  assert.ok(subject)
  const report = db => reportRepository(db).readSnapshot('subject', subject.id)
  assert.deepEqual(await report(restored), await report(source))
  const [[semester]] = await source.query('SELECT MaBaoCaoTKHocKy AS id FROM BAOCAOTKHOCKY ORDER BY MaBaoCaoTKHocKy LIMIT 1')
  assert.ok(semester)
  const termReport = db => reportRepository(db).readSnapshot('semester', semester.id)
  assert.deepEqual(await termReport(restored), await termReport(source))
  const [[{ orphans }]] = await restored.query(`SELECT COUNT(*) AS orphans FROM CTBANGDIEMMON g
    LEFT JOIN BANGDIEM b ON b.MaBangDiem=g.MaBangDiem AND b.MaHocKy=g.MaHocKy AND b.MaLop=g.MaLop
    LEFT JOIN XEPLOP e ON e.MaHocSinh=g.MaHocSinh AND e.MaHocKy=g.MaHocKy AND e.MaLop=g.MaLop
    WHERE b.MaBangDiem IS NULL OR e.MaHocSinh IS NULL`)
  assert.equal(orphans, 0)
  console.log('Restored independently:', name, counts, 'Foreign keys verified:', foreignKeys.size)
} finally {
  await Promise.all([source.end(), restored.end()])
}
